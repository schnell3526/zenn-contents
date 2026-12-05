// size: 900x500
// L3 の実験の構成: PC A とサーバー X の間にルーター R1 を 1 台置く
Fig.define({
  w: 900, h: 500,
  draw: function (d) {
    // ネットワーク (veth 1 本が 1 つのネットワーク)
    d.text(280, 142, "10.0.1.0/24", { size: 12.5, bold: true, color: d.C.plat });
    d.text(620, 142, "203.0.113.0/24", { size: 12.5, bold: true, color: d.C.plat });

    // ② veth
    d.line(210, 115, 350, 115, "svc", 3);
    d.line(550, 115, 690, 115, "svc", 3);
    d.text(280, 105, "② veth", { size: 12, bold: true, color: d.C.svc });
    d.text(620, 105, "② veth", { size: 12, bold: true, color: d.C.svc });

    // ① namespace
    d.group(20, 40, 200, 150, "① pc-a (PC A)", "muted", false);
    d.group(340, 40, 220, 150, "① r1 (ルーター R1)", "muted", false);
    d.group(680, 40, 200, 150, "① srv-x (サーバー X)", "muted", false);

    // インターフェースと ③ IP アドレス
    function nic(x, name, ip) {
      d.box(x, 90, 96, 50, name, "", "pod", { size: 14 });
      d.text(x + 48, 162, "③ " + ip, { size: 12, bold: true, color: d.C.pod });
    }
    nic(114, "eth0", "10.0.1.5");
    nic(354, "eth-a", "10.0.1.1");
    nic(454, "eth-x", "203.0.113.1");
    nic(690, "eth0", "203.0.113.10");

    // 最初のルーティングテーブル
    d.text(20, 225, "最初のルーティングテーブル (つながっているネットワークだけを知っている)", { anchor: "start", size: 13.5, bold: true });
    d.lines(30, 252, ["10.0.1.0/24 → eth0"], { anchor: "start", size: 12, mono: true });
    d.lines(354, 252, ["10.0.1.0/24    → eth-a", "203.0.113.0/24 → eth-x"], { anchor: "start", size: 12, mono: true });
    d.lines(690, 252, ["203.0.113.0/24 → eth0"], { anchor: "start", size: 12, mono: true });

    // コマンドとの対応
    var Y = 320, LH = 30;
    d.text(20, Y, "コマンドと作られるもの", { anchor: "start", size: 15, bold: true });
    var rows = [
      ["① ip netns add pc-a", "PC A に見立てた箱を作る"],
      ["② ip link add eth0 netns pc-a type veth", "pc-a と r1 をつなぐケーブルを作る"],
      ["     peer name eth-a netns r1", "(端の名前は eth0 と eth-a)"],
      ["③ ip -n pc-a addr add 10.0.1.5/24 dev eth0", "pc-a の eth0 に IP アドレスを付ける"]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 30 + i * LH - (i >= 2 ? 10 : 0);
      d.text(20, y, r[0], { anchor: "start", size: 12.5, mono: true });
      d.text(520, y, r[1], { anchor: "start", size: 12.5, color: d.C.muted });
    });
    d.lines(20, Y + 150, [
      "R1 は eth-a と eth-x の 2 本のケーブルを持つので、2 つのネットワークの両方に属する。",
      "IP アドレスを付けると、そのネットワークへの経路 (直結の経路) が自動でテーブルに載る"
    ], { anchor: "start", size: 12, color: d.C.plat, lh: 20 });
  }
});
