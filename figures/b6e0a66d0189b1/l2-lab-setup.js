// size: 900x650
// L2 の実験の構成: どのコマンドが、どの部品を作るか
Fig.define({
  w: 900, h: 650,
  draw: function (d) {
    var hosts = [
      { h: "a", y: 40,  ip: "10.0.0.1/24" },
      { h: "b", y: 160, ip: "10.0.0.2/24" },
      { h: "c", y: 280, ip: "10.0.0.3/24" }
    ];

    // ① namespace (箱)
    hosts.forEach(function (o) {
      d.group(20, o.y, 270, 100, "① namespace pc-" + o.h, "muted", false);
    });
    d.group(450, 40, 420, 340, "① namespace sw", "muted", false);

    // ② スイッチ br0
    d.box(700, 80, 140, 270, "② br0", "スイッチ", "plat", { size: 16 });

    hosts.forEach(function (o) {
      var cy = o.y + 60;
      // ③ veth (ケーブル)。先に線を描いて箱の下に敷く
      d.line(270, cy, 490, cy, "svc", 3);
      d.text(380, cy - 10, "③ veth", { size: 12.5, bold: true, color: d.C.svc });
      // ④ ポートをスイッチに差す
      d.line(590, cy, 700, cy, "plat", 2.4);
      d.text(645, cy - 10, "④ master", { size: 12, bold: true, color: d.C.plat });
      // 箱
      d.box(140, o.y + 32, 130, 56, "eth0", "", "pod", { size: 14 });
      d.text(32, o.y + 58, "MAC 02:..:" + o.h + o.h, { anchor: "start", size: 11.5, color: d.C.muted });
      d.text(32, o.y + 78, "⑤ " + o.ip, { anchor: "start", size: 11.5, color: d.C.pod, bold: true });
      d.box(490, o.y + 37, 100, 46, "port-" + o.h, "", "plat", { size: 13.5 });
    });

    // コマンドとの対応
    var Y = 420, LH = 32;
    d.text(20, Y, "コマンドと作られるもの", { anchor: "start", size: 15, bold: true });
    var rows = [
      ["① ip netns add pc-a", "独立したネットワークを持つ箱を作る"],
      ["② ip -n sw link add br0 type bridge", "sw の中にスイッチ br0 を作る"],
      ["③ ip link add eth0 netns pc-a ... type veth", "両端を pc-a と sw に置いた"],
      ["\u00a0\u00a0\u00a0\u00a0\u00a0peer name port-a netns sw", "ケーブルを作る (端の名前は eth0 と port-a)"],
      ["④ ip -n sw link set port-a master br0", "ケーブルの端 port-a をスイッチに差す"],
      ["⑤ ip -n pc-a addr add 10.0.0.1/24 dev eth0", "pc-a の eth0 に IP アドレスを付ける"]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 30 + (i * LH) - (i >= 3 ? 14 : 0);
      d.text(20, y, r[0], { anchor: "start", size: 12.5, mono: true });
      d.text(500, y, r[1], { anchor: "start", size: 12.5, color: d.C.muted });
    });
    d.text(20, Y + 215, "ip -n X ... と ip netns exec X ... は「X の箱の中で実行する」。link set ... up はポートを有効にする", { anchor: "start", size: 12, color: d.C.plat });
  }
});
