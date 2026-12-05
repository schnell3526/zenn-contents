// size: 900x540
// L3 の実験: 行きと帰りの道の途中にある 4 つの関所。どれか 1 つでも閉じていると届かない
Fig.define({
  w: 900, h: 540,
  draw: function (d) {
    // 機器
    d.box(20, 70, 130, 90, "pc-a", "10.0.1.5", "pod");
    d.box(370, 70, 160, 100, "", "", "svc");
    d.text(450, 100, "r1", { size: 15, bold: true });
    d.box(750, 70, 130, 90, "srv-x", "203.0.113.10", "pod");

    // 行きと帰り
    d.arrow(150, 92, 370, 92, "", { color: "ok" });
    d.arrow(530, 92, 750, 92, "", { color: "ok" });
    d.arrow(750, 138, 530, 138, "", { color: "plat" });
    d.arrow(370, 138, 150, 138, "", { color: "plat" });
    d.text(450, 50, "行き: ping の要求、HTTP のリクエスト", { size: 12.5, color: d.C.ok, bold: true });
    d.text(450, 200, "帰り: ping の返事、HTTP のレスポンス", { size: 12.5, color: d.C.plat, bold: true });

    // 関所
    function gate(x, y, label, sub) {
      d.ring(x, y, 30, 30, "warn");
      d.text(x, y + 5, label, { size: 14, bold: true, color: d.C.warn });
      if (sub) d.text(x, y - 22, sub, { size: 11.5, bold: true, color: d.C.warn });
    }
    gate(200, 92, "④", "行きの経路");
    gate(420, 135, "⑤", "");
    gate(480, 135, "⑦", "");
    d.text(420, 164, "転送", { size: 11, bold: true, color: d.C.warn });
    d.text(480, 164, "ACL", { size: 11, bold: true, color: d.C.warn });
    gate(700, 138, "⑥", "");
    d.text(700, 172, "帰りの経路", { size: 11.5, bold: true, color: d.C.warn });

    // コマンドと、閉じているときの結果
    var Y = 240, LH = 52;
    d.text(20, Y, "関所を開け閉めするコマンドと、閉じているときの結果", { anchor: "start", size: 15, bold: true });
    var rows = [
      ["④ ip -n pc-a route add default via 10.0.1.1", "ないと: pc-a から出られない (Network is unreachable)"],
      ["⑤ ip netns exec r1 sysctl -w net.ipv4.ip_forward=1", "ないと: r1 が中継しないので、srv-x に何も届かない"],
      ["⑥ ip -n srv-x route add default via 203.0.113.1", "ないと: srv-x に要求は届くが、返事が戻れない"],
      ["⑦ ip netns exec r1 iptables -A FORWARD", ""],
      ["     -s 10.0.1.5 -d 203.0.113.10 -j DROP", "足すと: ping も HTTP もまとめて止まる"]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 36 + i * LH - (i >= 4 ? 30 : 0);
      d.text(20, y, r[0], { anchor: "start", size: 12.5, mono: true });
      if (r[1]) d.text(40, y + 22, r[1], { anchor: "start", size: 12.5, color: i === 4 ? d.C.warn : d.C.muted });
    });
    d.text(20, Y + 280, "④ ⑤ ⑥ は通すための関所、⑦ は止めるための関所。どれも材料は IP アドレスだけ", { anchor: "start", size: 12.5, color: d.C.plat, bold: true });
  }
});
