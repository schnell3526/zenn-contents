---
title: "Kubernetes のネットワークを、層と制御で読み解く"
emoji: "🧱"
type: "tech" # tech: 技術記事 / idea: アイデア
topics: ["kubernetes", "network", "security", "cni", "osi"]
published: false
---

<!--
骨子。各章の「書くこと」は箇条書きのメモで、本文は前 2 本と同じく文章で書く。
シリーズ:
  1. 触って学ぶ OSI 参照モデル (b6e0a66d0189b1)
  2. Network Namespace だけで安全な実行環境を作れるのか？ (aabe92e8c4a2db)
  3. この記事
ハンズオンは「K8s とはなんなのか？」(f5be17d95209ce) で作った kubeadm + Flannel の 3 台クラスタを使い回す想定。
-->

# はじめに

<!--
書くこと:
- シリーズ 3 本目。前編の軸「制御は、その層が区別できるものでしか書けない」を Kubernetes に当てはめる
- 問い: 「ある Pod から別の Pod や外への通信は、どの層の、どの制御で止まるのか。止まらないのはどこか」
- 先に答え: K8s は層ごとに「区別に使うもの」を IP から label や ServiceAccount (身元) に置き換えていく。ただし、置き換えた先を実際に区別しているのは CNI や mesh などの実装で、実装がなければ制御は書けても効かない
-->

# 前提

<!--
書くこと:
- 前編 2 本へのリンク。層ごとに区別できるものの表を再掲
- 「K8s とはなんなのか？」へのリンク。K8s は契約で、Pod 間ネットワークは CNI が埋める、という話を前提にする
- 扱わないもの: 各 CNI の実装の細部、マルチクラスタ、IPv6 の詳細、Windows ノード
-->

# Pod のネットワークの正体

<!--
書くこと:
- Pod 1 つ = network namespace 1 つ (pause コンテナが持つ)。Pod の中のコンテナは同じ 1 式を共有するので localhost で話せる
- Pod とノードは veth でつながる。続編で作った jail と同じ形
- K8s のネットワークモデル (契約): 全 Pod が固有の IP を持ち、NAT なしで互いに届く。中身をどう作るかは CNI の仕事
- hostNetwork: true の Pod は、ノードの 1 式をそのまま使う (箱を作らない)。後の「穴」の章の伏線

図: ノード 1 台の中の Pod の箱 (netns) と veth、ノードの 1 式 (続編の netns-stack と同じ描き方)
ハンズオン: crictl inspectp で Pod の netns のパスを見る → nsenter で Pod の中から ip addr / ip route を見る。ノード側の veth の相手を確かめる
-->

# L2/L3: Pod から Pod へ届ける

<!--
書くこと:
- 同じノードの Pod 間: bridge (cni0) かルーティングで届く。前編の L2 のスイッチ、L3 のルーターと同じ
- ノードをまたぐ Pod 間: 2 つの作り方
  - オーバーレイ: Flannel の VXLAN。Pod の L2 フレームを UDP に包んでノード間で運ぶ (カプセル化の実例。前編の図につなげる)
  - ルーティング: Calico の BGP など。ノードが Pod CIDR の経路を交換する
  - クラウドの VPC に直接載せる: AWS VPC CNI は Pod に VPC の IP を割り当てる。前編の「AWS では L2 はどこへ行ったか」のコラムとつなげる
- 区別できるものは Pod の IP。ただし Pod の IP は作り直すたびに変わるので、IP で書く制御は長持ちしない → 次の章へ

図: ノード 2 台、Pod 2 つずつ。VXLAN でノード間を運ぶときのカプセル化 (外側の IP/UDP と内側の Pod の IP)
ハンズオン: w1 と w2 の Pod 間で ping し、ノードの eth0 で tcpdump すると UDP 8472 (VXLAN) に包まれて見える。ip route で Pod CIDR の経路が flannel.1 を向いていることを見る
-->

# L3/L4 の制御: NetworkPolicy

<!--
書くこと:
- NetworkPolicy は L3/L4 の制御。区別できるのは「どの Pod (podSelector / namespaceSelector)、どの IP 範囲 (ipBlock)、どのポート」
- IP の代わりに label で相手を指す。label → IP の対応を追いかけてルールに落とすのは CNI の仕事
- 既定は全許可。Pod を 1 つでも選ぶポリシーができると、その Pod はポリシーで許したものだけになる。default deny を自分で置く必要がある
- L7 (path や method) は書けない。DNS の名前でも書けない (FQDN で書くのは Cilium などの独自拡張)
- egress を絞るときは、CoreDNS (UDP/TCP 53) への通信を許すのを忘れると名前解決ごと止まる
- 最大の穴: NetworkPolicy は契約で、実装するのは CNI。Flannel は NetworkPolicy を実装しないので、書いても何も起きない (エラーにもならない)

図: NetworkPolicy の YAML のどの欄が、どの層の何を区別しているか
ハンズオン:
  1. Flannel のまま default deny を書く → 通信が止まらないことを確かめる (制御が「書けるのに効かない」)
  2. NetworkPolicy を実装する CNI (Calico か Cilium) に入れ替えて同じことをする → 止まる
  3. label で許可したときに、ノードの iptables (または eBPF のマップ) に Pod の IP が展開されている様子を見る

TODO: Flannel から Calico/Cilium への入れ替え手順は、クラスタを作り直す方が素直かもしれない。実機で決める
-->

# L4: Service と kube-proxy

<!--
書くこと:
- Service の ClusterIP は、どのインターフェースにも付いていない仮想の IP
- kube-proxy は、ClusterIP:port 宛ての通信を、裏の Pod の IP:port に書き換える (DNAT)。続編の REDIRECT と同じく、PREROUTING / OUTPUT の nat で起きる
- iptables モード / IPVS モード / nftables モード、eBPF で置き換える CNI (Cilium の kube-proxy replacement)
- NodePort / LoadBalancer は、外からの入口をノードのポートや外部の LB に作る
- 区別できるものは L4 の宛先 (IP とポート) まで。Service は振り分けるだけで、誰からの通信かは見ていない

図: Pod → ClusterIP → (DNAT) → 裏の Pod。netfilter の通り道の図に kube-proxy のチェーンを重ねる
ハンズオン: ノードで iptables -t nat -L KUBE-SERVICES を見て、ClusterIP から KUBE-SVC-xxx、KUBE-SEP-xxx (Pod の IP) へたどる。conntrack -L で書き換えの記録を見る

TODO: NetworkPolicy が DNAT の前と後のどちらの宛先で評価されるか (多くの実装で後、つまり Pod の IP) を実機で確かめる
-->

# DNS: CoreDNS

<!--
書くこと:
- Pod の /etc/resolv.conf は CoreDNS の ClusterIP を指す。search ドメインと ndots:5 のせいで、外の名前でも何度も問い合わせが飛ぶ
- CoreDNS は Pod なので、L3/L4 の制御 (NetworkPolicy) の対象にもなる
- 続編の DNS の話: CoreDNS は外の名前も解決して外へ問い合わせる → Pod の egress を絞っても、DNS は CoreDNS 経由で外へ出る道として残る

ハンズオン: Pod から nslookup して、CoreDNS のログ (log プラグイン) に問い合わせが残るのを見る。egress を default deny にしても外の名前が引けることを確かめる
-->

# L5/L6: サービスメッシュの mTLS

<!--
書くこと:
- Istio や Linkerd は、各 Pod にプロキシを置く (サイドカー、または ambient / ノード単位のプロキシ) か、ノードに置いて、Pod 間の通信を mTLS にする
- 区別できるものが「IP」から「証明書に書かれた身元」(SPIFFE ID、つまり namespace と ServiceAccount) に変わる。Pod の IP が変わっても身元は変わらない
- 前編の L5/L6 の話 (両端が証明書で相手を確かめる) が、クラスタ全体で自動化されたもの
- 途中から見えるものは減る: NetworkPolicy や tcpdump から中身は見えない

図: Pod A のプロキシ → mTLS → Pod B のプロキシ。証明書の発行元 (mesh の CA) と、そこに書かれた身元
ハンズオン案: Linkerd か Istio を入れて、Pod 間の通信がノードの tcpdump で暗号化されて見えることを確かめる (前編の L5/L6 の実験と対比)

TODO: ハンズオンに含めるか、記述だけにするかは、手順の長さを見て決める
-->

# L7: Ingress / Gateway API とメッシュの認可

<!--
書くこと:
- 入口 (north-south): Ingress と Gateway API。host と path で振り分ける L7 のプロキシで、TLS を終端する (前編の L7 のプロキシと同じ形)
- 内側 (east-west): メッシュの認可 (Istio の AuthorizationPolicy など) は、身元 × method × path で許可を書ける
- 出口 (egress): egress gateway やプロキシで外への通信を L7 で絞る。続編の隔離ツールの話につながる
- 限界は前編と同じ: 許可した道に載せたデータは判断できない。メッシュを通らない通信には効かない

図: 外 → Gateway (L7) → Service → Pod、Pod → Pod (mesh の L7 認可)、Pod → egress (L7) の 3 方向
-->

# Kubernetes で残りやすい穴

<!--
書くこと (続編の「足りないところ」の K8s 版):
- NetworkPolicy を実装しない CNI: 書けるのに効かない
- default deny がない: 既定は全許可
- hostNetwork: true の Pod: ノードの 1 式をそのまま使うので、Pod 単位の制御から外れる
- ノードの上のもの: kubelet (10250)、ノードで動くデーモン、クラウドのメタデータサービス (AWS の IMDS 169.254.169.254。ノードの IAM ロールの認証情報が取れる)
- hostPath でマウントした unix socket (containerd.sock など): 続編の実験 4 と同じく、ネットワークを通らない
- kube-apiserver: Pod には ServiceAccount のトークンが自動でマウントされ、API を呼べる。RBAC で何ができるか次第
- 特権 (privileged、CAP_NET_ADMIN): ノードの iptables を書き換えられる
- DNS: CoreDNS 経由で外へ出る道

ハンズオン案:
  - hostNetwork の Pod からは、NetworkPolicy で止めたはずの通信が通ることを確かめる
  - Pod から 169.254.169.254 に届くか (EKS の場合。kubeadm の Lima 環境では再現できないので記述のみ)

TODO: IMDS は EKS での既定値 (IMDSv2 の hop limit など) を公式ドキュメントで確認してから書く
-->

# 制御プレーンとデータプレーン

<!--
書くこと:
- 制御プレーン: kube-apiserver に書かれた NetworkPolicy / Service / メッシュの設定と、それを読んでノードのルールを書き換えるエージェント (kube-proxy、CNI の agent、mesh の control plane)
- データプレーン: ノードの iptables / eBPF、各 Pod のプロキシ
- 制御は「誰が NetworkPolicy を書き換えられるか」(RBAC) と「誰がノードのルールを直接書き換えられるか」(特権 Pod) で崩れる
- 続編の結論「jail の中から制御プレーンに手が届かないこと」の K8s 版: Pod から kube-apiserver とノードに手が届かないこと

図: kube-apiserver → (watch) → kube-proxy / CNI agent → ノードの iptables / eBPF → Pod の通信
-->

# まとめ

<!--
書くこと:
- K8s は、区別に使うものを IP から label、さらに身元 (ServiceAccount と証明書) へと置き換えていく
- それでも「制御は、その層が区別できるものでしか書けない」は変わらない。そして、書いた制御を実際に区別するのは実装 (CNI、kube-proxy、mesh)
- 問い: 「この Pod の通信は、どの層の、どの実装が見分けているか」
-->

# 参考

<!-- TODO: 書くときに、版を確かめてリンクを足す -->

- 触って学ぶ OSI 参照モデル
- Network Namespace だけで安全な実行環境を作れるのか？
- K8s とはなんなのか？
- Kubernetes のドキュメント: Cluster Networking、Network Policies、Service、Virtual IPs and Service Proxies、DNS for Services and Pods、Gateway API
- 各 CNI (Flannel、Calico、Cilium) とメッシュ (Istio、Linkerd) のドキュメント
