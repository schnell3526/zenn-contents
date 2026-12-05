// size: 900x560
// L2 の実験の最後: port-c だけを VLAN 20 に移すと、同じスイッチでも A から C に届かなくなる
Fig.define({
  w: 900, h: 560,
  draw: function (d) {
    var hosts = [
      { h: "a", y: 50,  vlan: 1 },
      { h: "b", y: 140, vlan: 1 },
      { h: "c", y: 250, vlan: 20 }
    ];

    // VLAN の囲み (ポートの周り)
    d.group(260, 30, 170, 180, "VLAN 1", "plat", true);
    d.group(260, 230, 170, 90, "⑧ VLAN 20", "svc", true);

    // ⑥ スイッチ
    d.box(500, 50, 130, 260, "br0", "⑥ VLAN 機能を有効", "plat", { size: 16 });

    hosts.forEach(function (o) {
      var cy = o.y + 28;
      d.line(160, cy, 300, cy, "svc", 3);
      d.line(400, cy, 500, cy, "plat", 2.4);
      d.box(30, o.y, 130, 56, "pc-" + o.h, "eth0", "pod", { size: 14 });
      d.box(300, o.y + 5, 100, 46, "port-" + o.h, "", o.vlan === 1 ? "plat" : "svc", { size: 13.5 });
    });
    d.text(345, 338, "⑦ VLAN 1 から外した", { size: 11.5, color: d.C.svc });

    // 結果
    d.text(670, 110, "A → B", { anchor: "start", size: 15, bold: true });
    d.text(670, 132, "届く (どちらも VLAN 1)", { anchor: "start", size: 12.5, color: d.C.ok, bold: true });
    d.text(670, 230, "A → C", { anchor: "start", size: 15, bold: true });
    d.text(670, 252, "届かない (VLAN が違う)", { anchor: "start", size: 12.5, color: d.C.warn, bold: true });
    d.text(670, 274, "ケーブルはつながったまま", { anchor: "start", size: 11.5, color: d.C.muted });

    // コマンドとの対応
    var Y = 370, LH = 32;
    d.text(20, Y, "コマンドと変わるもの", { anchor: "start", size: 15, bold: true });
    var rows = [
      ["⑥ ip -n sw link set br0 type bridge vlan_filtering 1", "br0 の VLAN 機能を有効にする"],
      ["⑦ bridge -n sw vlan del dev port-c vid 1", "port-c を VLAN 1 から外す"],
      ["⑧ bridge -n sw vlan add dev port-c vid 20 pvid untagged", "port-c を VLAN 20 に入れる"],
      ["⑨ ip -n pc-a neigh flush all", "A が覚えた ARP の答えを消す"]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 30 + i * LH;
      d.text(20, y, r[0], { anchor: "start", size: 12.5, mono: true });
      d.text(560, y, r[1], { anchor: "start", size: 12.5, color: d.C.muted });
    });
    d.text(20, Y + 170, "pvid: タグの付いていないフレームが port-c から入ってきたら VLAN 20 として扱う。untagged: port-c から出すときはタグを外す", { anchor: "start", size: 11.5, color: d.C.plat });
  }
});
