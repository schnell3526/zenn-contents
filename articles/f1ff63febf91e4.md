---
title: "Kubernetes のネットワークを、層と制御で読み解く"
emoji: "🧱"
type: "tech" # tech: 技術記事 / idea: アイデア
topics: ["kubernetes", "network", "security", "cilium", "osi"]
published: false
---

<!--
骨子。各章の「書くこと」は箇条書きのメモで、本文は前 2 本と同じく文章で書く。
シリーズ:
  1. 触って学ぶ OSI 参照モデル (b6e0a66d0189b1)
  2. Network Namespace だけで安全な実行環境を作れるのか？ (aabe92e8c4a2db)
  3. この記事

ハンズオンの軸 (1 つのクラスタの上で、層を上がると区別できるものが増える様子を順に見せる):
  0. 「K8s とはなんなのか？」(f5be17d95209ce) の kubeadm + Flannel の 3 台クラスタから始める
  1. Flannel のまま NetworkPolicy を書く → 効かない (書けるのに効かない)
  2. CNI を Cilium に入れ替える → L3/L4 の NetworkPolicy が効く
  3. 同じ Cilium で L7 のポリシーと toFQDNs を足す → 区別できるものが増える
  4. Hubble で、どの層の、どのポリシーで止まったかを見る
Istio の ambient モードは、L5/L6 と L7 の章で記述と図だけにする。

公開前に版と状況を確かめるもの (執筆者の記憶ベースの項目):
  - Cilium の版と、kube-proxy replacement / L7 ポリシー / toFQDNs / Hubble の手順
  - Istio ambient (ztunnel と waypoint) の状況。GA の版、waypoint なしで L7 の条件を書いたときの扱い
  - ingress-nginx の開発終了の時期と、Gateway API の版
  - AdminNetworkPolicy の名前と段階 (alpha のまま改名されつつあったはず)
  - kube-proxy の nftables モードの段階
  - AWS VPC CNI の NetworkPolicy 対応、EKS Pod Identity、EKS の IMDS の既定値
-->

# はじめに

<!--
書くこと:
- シリーズ 3 本目。前編の軸「制御は、その層が区別できるものでしか書けない」を Kubernetes に当てはめる
- 問い: 「ある Pod から別の Pod や外への通信は、どの層の、どの制御で止まるのか。止まらないのはどこか」
- 先に答え: K8s は区別に使うものを IP から label、さらに身元 (ServiceAccount と証明書) へと置き換えていく。ただし、置き換えた先を実際に区別しているのは実装 (CNI、kube-proxy、メッシュ) で、実装がなければ制御は書けても効かない
- この記事では CNI に Cilium を使う。1 つの実装が L3 から L7 までの制御を持つので、「同じ実装の中で、どの層の制御を使うか」を比べられる
-->

# 前提

<!--
書くこと:
- 前編 2 本へのリンク。層ごとに区別できるものの表を再掲
- 「K8s とはなんなのか？」へのリンク。K8s は契約で、Pod 間ネットワークは CNI が埋める、という話を前提にする。ハンズオンはその記事のクラスタから始める
- 扱わないもの: 各 CNI の実装の細部、マルチクラスタ (Cilium ClusterMesh など)、IPv6 の詳細、Windows ノード
- 扱わないもの (前編と同じ理由): Multus、SR-IOV、EFA のような、Pod に別の NIC を足す構成や IP を使わない通信。機械学習基盤では重要だが、カーネルのネットワークスタックを通らない部分があり、この記事の制御の話とは前提が異なる
-->

# Pod のネットワークの正体

<!--
書くこと:
- Pod 1 つ = network namespace 1 つ (pause コンテナが持つ)。Pod の中のコンテナは同じ 1 式を共有するので localhost で話せる
- Pod とノードは veth でつながる。続編で作った jail と同じ形
- K8s のネットワークモデル (契約): 全 Pod が固有の IP を持ち、NAT なしで互いに届く。中身をどう作るかは CNI の仕事
- hostNetwork: true の Pod は、ノードの 1 式をそのまま使う (箱を作らない)。「穴」の章の伏線

図: ノード 1 台の中の Pod の箱 (netns) と veth、ノードの 1 式 (続編の netns-stack と同じ描き方)
ハンズオン: crictl inspectp で Pod の netns のパスを見る → nsenter で Pod の中から ip addr / ip route を見る。ノード側の veth の相手を確かめる
-->

# L2/L3: Pod から Pod へ届ける

<!--
書くこと:
- 同じノードの Pod 間: bridge (Flannel の cni0) か、ルーティング (Cilium は veth と eBPF で直接つなぐ) で届く。前編の L2 のスイッチ、L3 のルーターと同じ
- ノードをまたぐ Pod 間の作り方:
  - オーバーレイ: Flannel や Cilium の VXLAN。Pod のパケットを UDP に包んでノード間で運ぶ (カプセル化の実例。前編の図につなげる)
  - ルーティング: Calico の BGP や Cilium の native routing。ノードが Pod CIDR の経路を交換する
  - クラウドの VPC に直接載せる: AWS VPC CNI は Pod に VPC の IP を割り当てる。前編の「AWS では L2 はどこへ行ったか」のコラムとつなげる
- 区別できるものは Pod の IP。ただし Pod の IP は作り直すたびに変わるので、IP で書く制御は長持ちしない → 次の章へ

図: ノード 2 台、Pod 2 つずつ。VXLAN でノード間を運ぶときのカプセル化 (外側の IP/UDP と内側の Pod の IP)
ハンズオン (Flannel のクラスタで): w1 と w2 の Pod 間で ping し、ノードの eth0 で tcpdump すると UDP 8472 (VXLAN) に包まれて見える。ip route で Pod CIDR の経路が flannel.1 を向いていることを見る
-->

# L3/L4 の制御: NetworkPolicy

<!--
書くこと:
- NetworkPolicy は L3/L4 の制御。区別できるのは「どの Pod (podSelector / namespaceSelector)、どの IP 範囲 (ipBlock)、どのポート」
- IP の代わりに label で相手を指す。label → IP の対応を追いかけてルールに落とすのは CNI の仕事
  - Cilium は label の組から「identity」(数値) を作り、パケットにその identity を対応づけて eBPF で判定する。IP の一覧を展開する iptables 方式との違い
- 既定は全許可。Pod を 1 つでも選ぶポリシーができると、その Pod はポリシーで許したものだけになる。default deny を自分で置く必要がある
- L7 (path や method) も、DNS の名前も書けない。それは CNI の独自拡張 (CiliumNetworkPolicy) の役目 → L7 の章へ
- egress を絞るときは、CoreDNS (UDP/TCP 53) への通信を許すのを忘れると名前解決ごと止まる
- 最大の穴: NetworkPolicy は契約で、実装するのは CNI。Flannel は NetworkPolicy を実装しないので、書いても何も起きない (エラーにもならない)

図: NetworkPolicy の YAML のどの欄が、どの層の何を区別しているか
ハンズオン:
  1. Flannel のまま default deny を書く → 通信が止まらないことを確かめる (制御が「書けるのに効かない」)
  2. CNI を Cilium に入れ替える (Cilium CLI か Helm。kube-proxy replacement は次の章で使うので、ここで有効にするかを決める)
  3. 同じ default deny を書く → 止まる。許可を label で足す → 通る
  4. cilium identity list と cilium endpoint list で、label が identity になり、Pod に対応づいている様子を見る

TODO: Flannel から Cilium への入れ替えは、既存クラスタで Flannel を消して入れる手順と、クラスタを作り直す手順のどちらが素直か、実機で決める。Pod の再作成が必要になるはず
-->

# L4: Service と kube-proxy

<!--
書くこと:
- Service の ClusterIP は、どのインターフェースにも付いていない仮想の IP
- kube-proxy は、ClusterIP:port 宛ての通信を、裏の Pod の IP:port に書き換える (DNAT)。続編の REDIRECT と同じく、PREROUTING / OUTPUT の nat で起きる
- kube-proxy のモード: iptables、IPVS、nftables (iptables の後継)
- Cilium の kube-proxy replacement: 同じ書き換えを eBPF で、ソケットの connect の時点で行う (パケットが netfilter を通る前に宛先が決まる)。iptables のチェーンには何も現れない
- NodePort / LoadBalancer は、外からの入口をノードのポートや外部の LB に作る
- 区別できるものは L4 の宛先 (IP とポート) まで。Service は振り分けるだけで、誰からの通信かは見ていない

図: Pod → ClusterIP → (DNAT) → 裏の Pod。netfilter の通り道の図に kube-proxy のチェーンを重ねたものと、eBPF で connect 時に書き換えるものの対比
ハンズオン:
  - kube-proxy (iptables モード) のノードで iptables -t nat -L KUBE-SERVICES を見て、ClusterIP から KUBE-SVC-xxx、KUBE-SEP-xxx (Pod の IP) へたどる。conntrack -L で書き換えの記録を見る
  - Cilium の kube-proxy replacement に切り替えた後、同じ iptables のチェーンが空で、cilium service list に同じ対応が載っていることを見る

TODO: NetworkPolicy が DNAT の前と後のどちらの宛先で評価されるか (多くの実装で後、つまり Pod の IP) を実機で確かめる
-->

# DNS: CoreDNS

<!--
書くこと:
- Pod の /etc/resolv.conf は CoreDNS の ClusterIP を指す。search ドメインと ndots:5 のせいで、外の名前でも何度も問い合わせが飛ぶ
- CoreDNS は Pod なので、L3/L4 の制御 (NetworkPolicy) の対象にもなる
- 続編の DNS の話: CoreDNS は外の名前も解決して外へ問い合わせる → Pod の egress を絞っても、DNS は CoreDNS 経由で外へ出る道として残る
- NodeLocal DNSCache で、ノードごとに DNS のキャッシュを置く構成もある (一言触れる)

ハンズオン: Pod から nslookup して、CoreDNS のログ (log プラグイン) に問い合わせが残るのを見る。egress を default deny (DNS だけ許可) にしても外の名前が引けることを確かめる → L7 の章で toFQDNs と DNS のポリシーで絞る
-->

# L5/L6: サービスメッシュの mTLS

<!--
書くこと:
- サービスメッシュは、Pod 間の通信を自動で mTLS にする。区別できるものが「IP」から「証明書に書かれた身元」(SPIFFE ID、つまり namespace と ServiceAccount) に変わる。Pod の IP が変わっても身元は変わらない
- 前編の L5/L6 の話 (両端が証明書で相手を確かめる) が、クラスタ全体で自動化されたもの
- 置き方の違い:
  - サイドカー (Istio の従来の構成、Linkerd): 各 Pod にプロキシを足す
  - Istio の ambient モード: ノードごとの ztunnel が L4 と mTLS だけを受け持つ。L7 は必要なときだけ waypoint を置く (次の章)
  - Cilium の mutual authentication: Cilium の中で身元を確かめる方式もある (触れる程度)
- 途中から見えるものは減る: ノードの tcpdump から中身は見えない

サイドカーと ambient の違い (この章の中心。層と制御の軸で比べる):
- 一言で: サイドカーは全 Pod に L7 のプロキシを常に置く。ambient は L4 (mTLS) をノード単位で全員に提供し、L7 は必要な宛先にだけ足す。ambient は、プロキシを層ごとに分けたもの
- 比較の表に入れる項目:
  - プロキシの置き場所: 各 Pod の中の Envoy / ノードごとの ztunnel (DaemonSet) と、必要な宛先だけの waypoint (Envoy の Deployment)
  - 担当する層: 1 つの Envoy が L4〜L7 / ztunnel が L4 と mTLS、waypoint が L7
  - 通信の引き込み: Pod の netns の iptables で同じ Pod の Envoy へ / istio-cni が Pod の netns からノードの ztunnel へ (続編の REDIRECT と同じ発想)
  - メッシュへの入れ方: サイドカーの注入 (Pod の再作成が要る) / namespace のラベル (再作成は不要)
  - ノード間の通信: Envoy どうしの mTLS / ztunnel どうしの mTLS (HBONE: mTLS の上で HTTP CONNECT を使うトンネル)
- 区別できるものの違い:
  - サイドカー: どの通信も両端の Envoy を通るので、常に L7 まで区別できる。そのかわり、L4 で足りる Pod にも L7 のプロキシが付き、Pod ごとに CPU とメモリを使い、通信のたびに HTTP を読む
  - ambient: 何もしなければ ztunnel まで。AuthorizationPolicy で区別できるのは「どの身元 (ServiceAccount) から、どのポートへ」まで。method や path で書きたい宛先にだけ waypoint を置く。「区別したいものに合わせて、置く制御の層を選ぶ」設計
- waypoint なしで L7 の条件を書いたとき: ztunnel は判断できない。安全側に倒して拒否する扱いだったはず (要確認)。Flannel と NetworkPolicy の「書いたのに、その層の実装がない」と同じ構図として書く
- L7 を判断する場所: サイドカーは送る側と受ける側の両方で判断できる。ambient は受ける側に置いた waypoint で判断し、waypoint を通るぶん中継が 1 つ増える
- プロキシとアプリの距離 (制御プレーンの章への伏線): サイドカーはアプリと同じ netns に同居するので、アプリが CAP_NET_ADMIN を持つと Pod の iptables を書き換えて Envoy を迂回できる。ztunnel は Pod の外 (ノード) にいるので手を出しにくい
- ztunnel が持つもの: ノード上の全 Pod の証明書を 1 つのプロセスが扱う。そのノード上の複数のアプリの身元を預かる、という集中のトレードオフ

TODO: ambient が GA になった版 (1.24 と記憶)、waypoint なしで L7 の条件を書いたときの扱い、HBONE のポート番号を、書く時点の公式ドキュメントで確かめる

図: サイドカーと ambient を左右に並べる。左は Pod ごとの Envoy (L4〜L7)、右はノードの ztunnel (L4) と、一部の宛先にだけ付く waypoint (L7)
図: Istio ambient の構成。Pod A → ztunnel (ノード 1) → mTLS → ztunnel (ノード 2) → Pod B。証明書の発行元 (メッシュの CA) と、そこに書かれた身元
ハンズオン: なし (記述と図だけ)。前編の L5/L6 の実験 (証明書で相手を確かめる) を参照する
-->

# L7: Gateway API、Cilium の L7 ポリシー、メッシュの認可

<!--
書くこと:
- 入口 (north-south): Gateway API。HTTPRoute で host と path を書く L7 のプロキシで、TLS を終端する (前編の L7 のプロキシと同じ形)
  - Ingress の後継。Ingress の代表的な実装だった ingress-nginx の開発終了も一言 (時期は公式のお知らせで確認)
  - Cilium も Gateway API を実装している
- 内側 (east-west):
  - Cilium の L7 ポリシー: CiliumNetworkPolicy に HTTP の method と path を書く。L7 の判定は、Cilium がノードに置く Envoy が受け持つ (透過的に引き込む。続編の REDIRECT と同じ発想)
  - Istio ambient の waypoint: L7 の制御が必要な宛先にだけ置き、身元 × method × path で AuthorizationPolicy を書く。「L7 の制御が欲しいときだけ L7 の部品を足す」設計
- 出口 (egress):
  - Cilium の toFQDNs: DNS の答えを覗いて、名前で egress を許可する。L3 の制御に DNS の情報を足したもの (中身の HTTP を見ているわけではない)
  - egress gateway (Cilium、Istio): 出口の通信を決まったノードや Pod に集める。続編の「出口を絞る」の K8s 版
- 限界は前編と同じ: 許可した道に載せたデータは判断できない。引き込まれない通信には効かない

図: 外 → Gateway (L7) → Service → Pod、Pod → Pod (Cilium の L7 ポリシー / waypoint)、Pod → 外 (toFQDNs / egress gateway) の 3 方向
ハンズオン:
  1. CiliumNetworkPolicy で GET /api/* だけを許す → POST や /admin が 403 になる (前編の L7 の実験と同じ結果を、K8s の上で)
  2. toFQDNs で example.com だけを許す → 他の名前の宛先には届かない。DNS の章で残った穴を塞ぐ
-->

# Hubble: どの層の、どの制御で止まったかを見る

<!--
書くこと:
- Hubble は Cilium の通信を記録して見せる仕組み。止まった通信について、どのポリシーで、L3/L4 で止まったのか L7 で止まったのかが見える
- 前編からずっと、iptables のカウンタや tcpdump で「止まった」を確かめてきた。Hubble は、それを層ごとの理由つきで見せてくれる道具
- 可観測性も「区別できるものでしか書けない」: L7 の可視化は L7 のポリシーを置いた (Envoy を通した) 通信だけ

ハンズオン: ここまでの実験を hubble observe で見直す。DROPPED (Policy denied) と、L7 の 403 の記録を並べる
-->

# Kubernetes で残りやすい穴

<!--
書くこと (続編の「足りないところ」の K8s 版):
- NetworkPolicy を実装しない CNI: 書けるのに効かない (ハンズオン 1 で確かめた)
- default deny がない: 既定は全許可
- hostNetwork: true の Pod: ノードの 1 式をそのまま使うので、Pod 単位の制御から外れる
- ノードの上のもの: kubelet (10250)、ノードで動くデーモン、クラウドのメタデータサービス (AWS の IMDS 169.254.169.254。ノードの IAM ロールの認証情報が取れる)
  - Pod に権限を渡すなら EKS Pod Identity や IRSA を使い、IMDS には届かないようにする
- hostPath でマウントした unix socket (containerd.sock など): 続編の実験 4 と同じく、ネットワークを通らない
- kube-apiserver: Pod には ServiceAccount のトークンが自動でマウントされ、API を呼べる。RBAC で何ができるか次第
- 特権 (privileged、CAP_NET_ADMIN): ノードの iptables や eBPF のプログラムを書き換えられる
- DNS: CoreDNS 経由で外へ出る道 (toFQDNs で絞れる)

ネットワークの外の制御で塞ぐもの:
- Pod Security Admission (組み込み): restricted のレベルで hostNetwork、privileged、hostPath を禁止する。ネットワークの制御では塞げない穴を、別の制御で塞ぐ例

ハンズオン案:
  - hostNetwork の Pod からは、NetworkPolicy で止めたはずの通信が通ることを確かめる。Hubble にも Pod としては現れない
  - namespace に restricted のラベルを付けると、hostNetwork の Pod が作れなくなることを確かめる
  - Pod から 169.254.169.254 に届くか (EKS の場合。kubeadm の Lima 環境では再現できないので記述のみ)

TODO: IMDS は EKS での既定値 (IMDSv2 の hop limit など) を公式ドキュメントで確認してから書く
-->

# 制御プレーンとデータプレーン

<!--
書くこと:
- 制御プレーン: kube-apiserver に書かれた NetworkPolicy / Service / Gateway / メッシュの設定と、それを読んでノードのルールを書き換えるエージェント (kube-proxy、cilium-agent、istiod)
- データプレーン: ノードの iptables / eBPF、ztunnel や Envoy
- 制御は「誰が NetworkPolicy を書き換えられるか」(RBAC) と「誰がノードのルールを直接書き換えられるか」(特権 Pod) で崩れる
- NetworkPolicy は namespace ごとに利用者が書くもので、管理者が上から強制する層がない。それを補うのが AdminNetworkPolicy (SIG Network。段階と名前は書く時点で確認)。Cilium や Calico には、クラスタ全体に効く独自のポリシー (CiliumClusterwideNetworkPolicy、GlobalNetworkPolicy) もある
- 続編の結論「jail の中から制御プレーンに手が届かないこと」の K8s 版: Pod から kube-apiserver とノードに手が届かないこと

図: kube-apiserver → (watch) → kube-proxy / cilium-agent / istiod → ノードの iptables / eBPF / ztunnel → Pod の通信。誰がどの設定を書けるか (利用者、管理者) を重ねる
-->

# まとめ

<!--
書くこと:
- K8s は、区別に使うものを IP から label (Cilium の identity)、さらに身元 (ServiceAccount と証明書) へと置き換えていく
- それでも「制御は、その層が区別できるものでしか書けない」は変わらない。そして、書いた制御を実際に区別するのは実装 (CNI、kube-proxy、メッシュ)
- 同じ Cilium の中でも、L3/L4 のポリシー、toFQDNs、L7 のポリシーで区別できるものが違う。どの層の制御を使っているかを意識する
- 問い: 「この Pod の通信は、どの層の、どの実装が見分けているか」
-->

# 参考

<!-- TODO: 書くときに、版を確かめてリンクを足す -->

- 触って学ぶ OSI 参照モデル
- Network Namespace だけで安全な実行環境を作れるのか？
- K8s とはなんなのか？
- Kubernetes のドキュメント: Cluster Networking、Network Policies、Service、Virtual IPs and Service Proxies、DNS for Services and Pods、Pod Security Admission
- Gateway API、Network Policy API (AdminNetworkPolicy)
- Cilium のドキュメント: Network Policy、L7 Policy、DNS-based Policy (toFQDNs)、kube-proxy replacement、Hubble、Egress Gateway
- Istio のドキュメント: ambient モード (ztunnel、waypoint)
- 余裕があれば: Calico (BGP、GlobalNetworkPolicy)、AWS VPC CNI、kube-proxy の nftables モード、NodeLocal DNSCache、EKS Pod Identity
