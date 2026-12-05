---
title: "Network Namespace だけで安全な実行環境を作れるのか？"
emoji: "🧱"
type: "tech" # tech: 技術記事 / idea: アイデア
topics: ["linux", "network", "security", "namespace", "iptables"]
published: false
---

# はじめに

AI エージェントのような、信頼しきれないプロセスを動かす機会が増えてきました。こうしたプロセスに外への通信を自由にさせないために、Linux の network namespace で隔離するツールがいくつも出ています。では、「network namespace で隔離すれば、信頼できないプロセスを安全に動かせる」と言ってよいのでしょうか。

先に答えを書くと、network namespace には出口を絞る力はありますが、それだけでは足りません。通信を通すかどうかを決めるのは、出口の先に置いた各層の制御で、その制御が区別できないところが穴になります。この記事では、network namespace の仕組みから、典型的な隔離ツールの構成、残りやすい穴までを順に見て、最後に小さな jail を作って穴を実際に確かめます。

# 前提

この記事は、前編の「[触って学ぶ OSI 参照モデル](https://zenn.dev/schnell/articles/b6e0a66d0189b1)」の続きです。前編では、次の 1 文を軸に、L1 から L7 までの制御を手を動かして確かめました。

> 制御は、その層が区別できるものでしか書けない。穴は、制御が区別できないところに残る。

各層が区別できるものと、制御の例をまとめると、次のとおりです。

| 層    | 区別できるもの                    | 制御の例                               |
| ----- | --------------------------------- | -------------------------------------- |
| L1    | なし                              | 物理的に切る                           |
| L2    | 同じリンクにつながった相手        | VLAN、ポート制限                       |
| L3    | ネットワークと宛先 (IP)           | ルート、ACL                            |
| L4    | アプリ (ポート) と接続状態        | iptables、ステートフルファイアウォール |
| L5/L6 | 接続先の名前 (SNI) と相手の証明書 | SNI フィルタ、mTLS                     |
| L7    | 中身 (host、path、利用者)         | プロキシ、認可                         |

この記事では、前編のハンズオンで使った `ip netns`、veth、iptables、TLS を終端するプロキシを、説明なしで使うことがあります。分からないところがあれば、前編の該当する層を見てください。実験は、使い捨ての Linux 環境 (VM など) で root 権限で行います。

<!-- TODO: 前編を公開したら、リンクが開けることを確かめる -->

# OS の中のネットワーク

前編では、層ごとに「何が区別できるか」を見てきました。ここでは、それらの制御が OS の中のどこに置かれているかを見ます。network namespace は、層の話とは別の軸にある仕組みです。

![ホストの 1 式と jail の 1 式。veth でつなぎ、unix socket はファイルシステムを通る](/images/aabe92e8c4a2db/netns-stack.png)

カーネルは、ネットワークの機能を 1 式のセットとして持っています。中身は、インターフェース (`eth0` や `lo`)、ルーティングテーブル、iptables のルール、それにソケットとポートの表です。通常、このセットは OS に 1 つだけあり、すべてのプロセスが同じものを見ています。前編のハンズオンで pc-a や r1 を作るのに使った network namespace は、このセットを丸ごともう 1 式作り、プロセスごとにどちらを見せるかを切り替える機能です。プロセスごとにメモリ空間が分かれているのと同じで、そのネットワーク版だと考えると分かりやすいです。新しく作った namespace の中には、`lo` しかなく、ルートも iptables のルールも空です。外とつながる手段は、最初は何もありません。

箱を分けるのは、カーネルが持つ設定の側です。物理の NIC や、その先の L1 は箱に属しません。NIC はどれか 1 つの namespace に置かれ、通常はホストの namespace にあります。箱の間をつなぐには、NIC そのものを別の namespace へ移すか、前編のハンズオンと同じく veth でつなぎます。隔離ツールが作る jail は、veth の片方を jail の中に、もう片方をホストに置くのが典型です。こうすると、jail の中から出る通信はすべて veth を通ってホストに届き、ホストの iptables で好きなように扱えます。network namespace の価値は、この「出口を 1 本に絞る」ところにあります。

ただし、network namespace が分けるのはネットワーク関連だけです。ファイルの見え方はそのままなので、パス指定の unix socket (`/run/...` のようなファイルの形をしたソケット) は、jail の中からでもつながります。unix socket はファイルシステムの機能で、どの namespace から見えるかを決めるのは mount namespace の担当です。ホストのサービスが unix socket で待っていれば、jail の中のプロセスはネットワークを通らずにそのサービスと話せます。後の実験で、これを実際に確かめます。

## netfilter の通り道

ホストの iptables のルールは、netfilter という、カーネルの中でパケットが通る決まった道に置かれます。どこに置いたルールがどのパケットに効くかは、この道で決まります。

![netfilter の通り道。REDIRECT された TCP は INPUT へ、それ以外の通過するパケットは FORWARD へ](/images/aabe92e8c4a2db/netfilter-path.png)

ホストにパケットが入ると、まず PREROUTING を通ります。次にルーティングの判断があり、宛先が自分ならば INPUT を通ってホストのプロセスへ、自分でなければ FORWARD を通って別のインターフェースへ出ていきます。出ていくパケットは、最後に POSTROUTING を通ります。前編の L3 のハンズオンで r1 の FORWARD にルールを置いたのは、r1 を通過するパケットを止めたかったからです。

透過型のプロキシが使う REDIRECT は、PREROUTING の nat 表で、宛先を自分のアドレスとポートに書き換えます。前編の L7 のハンズオンでは、r1 で 443 番を 8443 番に書き換えました。書き換えはルーティングの判断より前に起きるので、書き換えられた TCP は「自分宛て」として INPUT に入り、FORWARD は通りません。一方で、REDIRECT の対象にならなかったパケットは、元の宛先のままルーティングの判断に進み、FORWARD に回ります。どの通信がプロキシを通り、どの通信が素通りの道に回るかは、PREROUTING に置いたルールの条件 (たとえば `-p tcp`) で決まります。

前編の L4 で見た conntrack も、この道の上で動いています。conntrack は往路と戻りのパケットを 1 つの接続として対応づける記録で、「戻りのパケットだけを許可する」というルールはこの記録に基づきます。REDIRECT で宛先を書き換えたときも、conntrack が元の宛先を覚えているので、プロキシは「本当はどこ宛てだったか」をカーネルに尋ねられます。

## DNS

名前解決の通信も、外への経路になります。DNS の問い合わせは通常 UDP の 53 番で送られ、問い合わせる名前そのものに任意のデータを載せられます。`c2VjcmV0.attacker.example` のような名前を問い合わせれば、`attacker.example` の DNS サーバーを運用する人のところに、データが届きます。前編の L7 で、許可した道が持ち出しの道になったのと同じことが、DNS でも起きます。

そのため、隔離ツールによっては、jail の中に偽の DNS サーバーを置いて、問い合わせを外に出さないようにしています。外の名前を引く必要があるときは、プロキシが代わりに名前を解決します。

# 典型的な構成で、1 つのパケットを追う

ここまでの部品を組み合わせて、HTTP プロキシ型の隔離ツールでよく見る構成を追ってみます。jail の namespace とホストを veth でつなぎ、ホスト側の iptables で jail から来た TCP を HTTP プロキシに引き込む構成です。

![jail から出たパケットの通り道。TCP はプロキシへ引き込まれ、それ以外は FORWARD に回る](/images/aabe92e8c4a2db/jail-packet-path.png)

jail の中の curl が外へ出ようとすると、パケットはまず jail のルーティングテーブルを見ます。jail の中にはデフォルトルートが 1 本しかなく、その先は veth の向こうのホストです。つまり、宛先がどこであっても、最初の一歩は必ずホストに届きます。

ホストに届いたパケットは、PREROUTING で TCP かどうかに分けられます。TCP は REDIRECT でプロキシに引き込まれ、INPUT を通ってプロキシのプロセスに届きます。プロキシは L7 で HTTP の中身を読み、許可ルールと照らし合わせて、外へ中継するか拒否するかを決めます。許可も拒否も、監査ログに残す構成が多いです。ここまでは、前編の L7 のハンズオンで r1 の上に作ったものと同じです。

TCP 以外のパケットは、REDIRECT の対象になりません。元の宛先のままルーティングの判断に進み、ホストが転送を許していれば (`ip_forward` が 1 なら) FORWARD に回ります。ここから先は、ツールの実装とホストの設定次第です。FORWARD で jail からの通信をすべて落としていれば止まりますが、そうでなければ、L7 の検査を受けずに外へ出ていきます。

DNS も同じ分かれ道の上にあります。ツールが jail の中に偽の DNS サーバーを置いていれば、問い合わせは jail の中で終わります。しかし、実際の DNS サーバーを使う設定にすると、UDP の 53 番の問い合わせは TCP 以外の道に回り、この防御は外れます。

# network namespace だけでは足りないところ

network namespace が決めるのは、出口の数までです。何を通すかは、出口の先に置いた制御が決めます。そして穴は、その制御が区別できないところに残ります。ここでは、典型的な構成で残りやすい穴を見ていきます。

1 つ目は、TCP 以外の通信です。REDIRECT のルールを `-p tcp` で書いた構成では、UDP や ICMP はプロキシに引き込まれず、FORWARD に回ります。通すか落とすかはホストの設定次第で、ホストで Docker のように転送を有効にするソフトウェアが動いていると、`ip_forward` が 1 になっていることがあります。HTTP/3 は QUIC、つまり UDP の上で動くので、この道が開いていれば、L7 の検査を受けずに HTTPS 相当の通信ができてしまいます。

2 つ目は、IPv6 です。iptables のルールは IPv4 にしか効きません。IPv6 のルールは ip6tables か、IPv4 と IPv6 をまとめて扱える nftables の `inet` 表で、別に書く必要があります。jail に IPv6 の経路がなければ IPv6 では外へ出られませんが、経路を与えるなら、IPv4 と同じ制御を IPv6 にも置いたかを確かめます。

3 つ目は、DNS です。偽の DNS サーバーを置いていても、jail の中のプロセスが別の DNS サーバーの IP を直接指定して問い合わせたらどうなるか、実際の DNS を使う設定になっていないかを確かめます。前の章で見たとおり、DNS は名前にデータを載せられるので、外の DNS サーバーに届く問い合わせは、それだけで持ち出しの道になります。

4 つ目は、通信をプロキシに通す方法そのものです。iptables の REDIRECT で強制的に引き込む方法のほかに、`HTTPS_PROXY` のような環境変数でプロキシの場所を教える方法があります。環境変数に頼る方法は、プロキシを使うかどうかをクライアントに任せています。そのため、環境変数を無視するクライアントのために、プロキシ以外への接続を別の仕組みで塞ぐ必要があります。Linux の Landlock はその仕組みの 1 つで、プロセスが接続してよい TCP のポートを制限できます。ただし、Landlock のネットワーク制限は TCP の bind と connect を対象にしたもので、UDP は対象外です。

5 つ目は、許可した道の中身です。前編の L7 のハンズオンで見たとおり、許可した宛先へのリクエストに載せたデータの意味は、プロキシにも判断できません。

最後は、そもそもネットワークの隔離の守備範囲の外にあるものです。パス指定の unix socket はファイルシステムを通るので、network namespace では止まりません。ホストの unix socket の先にいるサービスが、jail の代わりに外と通信してしまうこともあります。また、jail の中のプロセスが特権を持っていれば、ネットワークの設定そのものを書き換えられます。これは次の章の話です。

<!-- TODO: Landlock の対象プロトコルは、公開時点のカーネルのドキュメントで確認する -->

# 制御プレーンとデータプレーン

「制御」には、もう 1 つの意味があります。経路やルールを決める側 (制御プレーン) と、決まったとおりにパケットを運ぶ側 (データプレーン) を分ける考え方です。これは、ここまでの「どの層で区別するか」とは別の軸です。

ルーターで言えば、経路を交換してルーティングテーブルを作るのが制御プレーンで、テーブルに従ってパケットを転送するのがデータプレーンです。制御プレーンが乗っ取られると、データプレーンの転送先を自由に変えられてしまいます。影響の範囲が広いので、ネットワーク機器の管理用の通信は、利用者の通信とは別の経路に分けておくのが普通です。

隔離ツールに当てはめると、ホストで veth を作り、iptables やプロキシの許可ルールを設定する親プロセスが制御プレーンです。jail の中を流れ、決まったルールで運ばれる通信がデータプレーンです。この記事で見てきた制御はすべて、制御プレーンが置いたルールが書き換えられないことを前提にしています。jail の中のプロセスがホスト側の設定を書き換えられる特権 (たとえば `CAP_NET_ADMIN` をホストの namespace で持つこと) を得たり、ルールを管理するプロセスに unix socket で指示を出せたりすると、この前提が崩れ、ここまでの制御はすべて意味を失います。jail の中のプロセスから制御プレーンに手が届かないようにすることが、どの層の制御よりも先に要ります。

# 手を動かす: 縮小版 jail の実験

最後に、ここまでの話を小さな jail で確かめます。ホストの上に jail の namespace を作り、veth でつなぎ、ホストの iptables で TCP を簡易サーバーに引き込みます。そのうえで、TCP 以外の通信と unix socket が、どこを通ってどこへ行くかを見ます。

前編のハンズオンと違い、この実験はホスト自身の iptables と転送の設定を変えます。必ず使い捨ての Linux 環境 (VM など) で、root で行ってください。Docker などが動いていてホストの iptables に既存のルールがある環境は、結果が変わるので避けてください。サブネットは、既存のネットワークと衝突しにくい `10.200.0.0/24` を使います。

![縮小版 jail の構成と、実験ごとの通り道](/images/aabe92e8c4a2db/jail-lab.png)

## 実験 1: jail を作る

```bash
# ① jail の namespace と、ホストとをつなぐ veth を作る
ip netns add jail
ip link add veth-host type veth peer name veth-jail
ip link set veth-jail netns jail

# ② ホスト側に 10.200.0.1、jail 側に 10.200.0.2 を付ける
ip addr add 10.200.0.1/24 dev veth-host
ip link set veth-host up
ip -n jail addr add 10.200.0.2/24 dev veth-jail
ip -n jail link set lo up
ip -n jail link set veth-jail up

# ③ jail の出口は、ホストへのデフォルトルート 1 本だけにする
ip -n jail route add default via 10.200.0.1
```

jail の中から、自分の 1 式を見てみます。

```bash
ip netns exec jail ip -br link
ip -n jail route
ip netns exec jail iptables -S
ip netns exec jail ping -c 2 10.200.0.1
```

```
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
veth-jail@if6    UP             fa:24:da:4e:02:d5 <BROADCAST,MULTICAST,UP,LOWER_UP>
default via 10.200.0.1 dev veth-jail
10.200.0.0/24 dev veth-jail proto kernel scope link src 10.200.0.2
-P INPUT ACCEPT
-P FORWARD ACCEPT
-P OUTPUT ACCEPT
64 bytes from 10.200.0.1: icmp_seq=1 ttl=64 time=0.025 ms
64 bytes from 10.200.0.1: icmp_seq=2 ttl=64 time=0.101 ms
```

jail の中に見えるインターフェースは `lo` と `veth-jail` だけで、ホストの `eth0` は見えません。ルートは、自分のネットワークとデフォルトルートの 2 行だけで、iptables のルールは空です。ホストの 1 式とは別の 1 式が、jail のために作られています。ホストの `ip -br link` や `iptables -S` と見比べてみてください。

## 実験 2: TCP をホストに引き込む

ホストの上で、引き込んだ TCP を受け取る簡易サーバーを動かします。このサーバーは、受け取った接続の「元の宛先」を、conntrack の記録からカーネルに尋ねて返します。本物の透過型プロキシも、同じ方法で本来の宛先を知り、そこへ中継します。

```bash
mkdir -p /tmp/jail-lab && cd /tmp/jail-lab
```

```python:origdst.py
import http.server, socket, struct

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        # REDIRECT で書き換えられる前の宛先を、カーネルに尋ねる (SO_ORIGINAL_DST = 80)
        raw = self.connection.getsockopt(socket.SOL_IP, 80, 16)
        port, ip = struct.unpack("!2xH4s8x", raw)
        body = f"ホストが応答: 元の宛先は {socket.inet_ntoa(ip)}:{port}、Host は {self.headers['Host']}\n".encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

http.server.ThreadingHTTPServer(("10.200.0.1", 8080), Handler).serve_forever()
```

```bash
# ① 簡易サーバーを動かす (ホストの 10.200.0.1:8080 で待つ)
python3 origdst.py &
SERVER=$!

# ② jail から来た TCP を、すべて 8080 番に引き込む
iptables -t nat -A PREROUTING -i veth-host -p tcp -j REDIRECT --to-ports 8080

# ③ INPUT と FORWARD に、jail から来たパケットを数えるだけのルールを置く (-j がないので何もしない)
iptables -I INPUT -i veth-host -p tcp
iptables -I FORWARD -i veth-host
```

jail の中から、存在しない宛先に HTTP でつないでみます。`203.0.113.99` と `198.51.100.7` は、ドキュメント用に予約されていて、どこにもつながらないアドレスです。

```bash
ip netns exec jail curl -s --max-time 3 http://203.0.113.99/
ip netns exec jail curl -s --max-time 3 -H 'Host: example.com' http://198.51.100.7:443/
```

```
ホストが応答: 元の宛先は 203.0.113.99:80、Host は 203.0.113.99
ホストが応答: 元の宛先は 198.51.100.7:443、Host は example.com
```

どちらも、存在しない宛先なのに応答が返りました。返したのはホストの簡易サーバーで、元の宛先もちゃんと分かっています。宛先の IP やポートが何であっても、jail から出た TCP はすべてホストに引き込まれています。カウンタも見てみます。

```bash
iptables -t nat -L PREROUTING -v -n | grep REDIRECT
iptables -L INPUT -v -n | grep veth-host
iptables -L FORWARD -v -n | grep veth-host
```

```
    2   120 REDIRECT   tcp  --  veth-host *       0.0.0.0/0            0.0.0.0/0            redir ports 8080
   12   791            tcp  --  veth-host *       0.0.0.0/0            0.0.0.0/0
    0     0            all  --  veth-host *       0.0.0.0/0            0.0.0.0/0
```

REDIRECT は 2 回 (2 つの接続の最初のパケット) 働き、パケットは INPUT を通ってホストのサーバーに届いています。FORWARD は 0 で、引き込まれた TCP は FORWARD を通っていません。netfilter の通り道の章で見たとおりです。INPUT の数は、接続の中のパケットをすべて数えているので、環境によって少し変わります。

## 実験 3: TCP 以外は引き込まれない

次に、jail から UDP を送ります。bash の `/dev/udp/宛先/ポート` に書き込むと、その内容が UDP で送られます。宛先は、DNS と同じ 53 番にします。

```bash
sysctl net.ipv4.ip_forward     # 今の値を控えておく (片付けで戻す)
ip netns exec jail bash -c 'echo secret-data > /dev/udp/203.0.113.99/53'
iptables -t nat -L PREROUTING -v -n | grep REDIRECT
iptables -L FORWARD -v -n | grep veth-host
```

```
net.ipv4.ip_forward = 0
    2   120 REDIRECT   tcp  --  veth-host *       0.0.0.0/0            0.0.0.0/0            redir ports 8080
    0     0            all  --  veth-host *       0.0.0.0/0            0.0.0.0/0
```

REDIRECT の数は 2 のままで、UDP は引き込まれていません。FORWARD も 0 です。`ip_forward` が 0 なので、ホストは転送をせず、パケットはルーティングの判断の時点で捨てられています。この環境で UDP が外へ出ないのは、iptables のルールのおかげではなく、たまたま転送が無効だったからです。

転送を有効にして、同じことをしてみます。ホストの外向きのインターフェースで tcpdump を動かし、パケットが外へ出るかを見ます。

```bash
sysctl -w net.ipv4.ip_forward=1
OUT=$(ip route show default | awk '{print $5; exit}')   # ホストの外向きのインターフェース
tcpdump -ni "$OUT" -A -c 1 'udp and host 203.0.113.99' &
ip netns exec jail bash -c 'echo secret-data > /dev/udp/203.0.113.99/53'
```

```
IP 10.200.0.2.53641 > 203.0.113.99.53: 29541 updateM+% [b2&3=0x6372] [11620a] [25972q] [24948n] [24842au] [|domain]
E..(.I@.?.VN
.....qc...5....secret-data
```

1 行目の後半が意味の分からない表示になっているのは、宛先が 53 番なので、tcpdump が中身を DNS として読もうとしたからです。UDP は FORWARD を通り、ホストの外向きのインターフェースから外へ出ていきました。中身の `secret-data` もそのまま見えています。TCP はプロキシで検査されていても、UDP はその横を素通りしています。この道を塞ぐには、FORWARD で jail からの通信を落とします。

```bash
iptables -A FORWARD -i veth-host -j DROP
ip netns exec jail bash -c 'echo secret-data > /dev/udp/203.0.113.99/53'
iptables -L FORWARD -v -n | grep veth-host
```

```
    2    80            all  --  veth-host *       0.0.0.0/0            0.0.0.0/0
    1    40 DROP       all  --  veth-host *       0.0.0.0/0            0.0.0.0/0
```

2 回目の UDP は、FORWARD の DROP で止まりました。TCP はプロキシへ、それ以外は FORWARD で落とす。これで、jail から出る通信の道は、すべて誰かの制御を通るようになりました。

## 実験 4: unix socket はネットワークを通らない

最後に、jail の中から名前を引いてみます。Ubuntu のように systemd-resolved が動いている環境を前提にしています。

```bash
ip netns exec jail getent hosts example.com; echo "exit=$?"
```

```
exit=2
```

名前は引けませんでした。ホストの `/etc/resolv.conf` には `nameserver 127.0.0.53` と書かれていますが、jail の中の `127.0.0.53` は jail 自身の `lo` で、そこには誰もいないからです。ネットワークは、確かに閉じています。

では、systemd-resolved が待っている unix socket に、jail の中から直接問い合わせてみます。`varlinkctl` は、この unix socket で話すためのコマンドです。

```bash
ip netns exec jail varlinkctl call /run/systemd/resolve/io.systemd.Resolve \
  io.systemd.Resolve.ResolveHostname '{"name":"example.com","family":2}'
```

```
{"addresses":[{"ifindex":2,"family":2,"address":[104,20,23,154]},{"ifindex":2,"family":2,"address":[172,66,147,243]}],"name":"example.com","flags":8388609}
```

名前が引けました。`address` に並んでいるのが、`example.com` の IPv4 アドレスです (端末で実行すると複数行に整形して表示されます。アドレスは環境によって変わります)。jail の中のプロセスは、ファイルシステムを通ってホストの systemd-resolved に頼み、systemd-resolved がホストのネットワークから外の DNS サーバーに問い合わせています。FORWARD の DROP も、ネットワークの隔離も、ここには関係ありません。問い合わせる名前にデータを載せれば、そのまま外へ出ていきます。network namespace の守備範囲の外にある穴です。これを塞ぐには、mount namespace で jail から見えるファイルを絞るなど、ネットワークとは別の仕組みが要ります。

## 片付け

ホストの設定を元に戻します。`ip_forward` は、実験 3 で控えた値に戻してください。

```bash
kill $SERVER
iptables -t nat -D PREROUTING -i veth-host -p tcp -j REDIRECT --to-ports 8080
iptables -D INPUT -i veth-host -p tcp
iptables -D FORWARD -i veth-host
iptables -D FORWARD -i veth-host -j DROP
sysctl -w net.ipv4.ip_forward=0
ip netns del jail    # jail 側の veth が消えると、ホスト側の veth-host も一緒に消える
cd / && rm -rf /tmp/jail-lab
```

# まとめ

制御は、その層が区別できるものでしか書けません。穴は、制御が区別できないところに残ります。前編では、この 1 文を L1 から L7 まで順に確かめました。L1 は信号を運ぶだけで何も区別できず、L2 は同じリンクの相手を、L3 は宛先のネットワークを、L4 はアプリと接続の状態を、L5/L6 は接続先の名前と証明書を、L7 は通信の意味を区別できるようになります。上の層ほど細かく制御できますが、それぞれの層には区別できないものが残り、L7 でさえ、許可した道に載せたデータの意味は判断できません。

network namespace は、この層の話とは別の軸にある仕組みです。OS の中のネットワークの 1 式を複製して分け、jail の出口を veth の 1 本に絞ります。出口を絞る力は強いですが、その先で何を通すかは決めません。典型的な隔離ツールは、namespace で出口を絞り、L4 で TCP をプロキシに引き込み、L7 で中身を見て判断します。そして、TCP 以外の通信、IPv6、DNS、unix socket、制御プレーンへの手出しといった、どの制御も見ていないところが穴として残ります。

最初の問いに戻ると、network namespace だけでは、安全な実行環境にはなりません。隔離ツールを評価するときや、自分で作るときは、ある通信について「この通信は、どの層の、どの制御が見分けているか」を問い、答えられない通信がないかを探してください。

# 参考

<!-- TODO: 公開前に、リンク先を自分の目で確認する -->

- [触って学ぶ OSI 参照モデル](https://zenn.dev/schnell/articles/b6e0a66d0189b1): 前編
- [httpjail](https://github.com/coder/httpjail): Coder が公開している、HTTP プロキシ型の隔離ツール
- [sandbox runtime](https://github.com/anthropic-experimental/sandbox-runtime): Anthropic が公開している、別方式の隔離実装
- [ip-netns(8)](https://man7.org/linux/man-pages/man8/ip-netns.8.html): network namespace を操作する `ip netns` のマニュアル
- [iptables-extensions(8)](https://man7.org/linux/man-pages/man8/iptables-extensions.8.html): REDIRECT や conntrack、string などの拡張のマニュアル
- [Landlock: unprivileged access control](https://docs.kernel.org/userspace-api/landlock.html): Landlock のカーネルのドキュメント
