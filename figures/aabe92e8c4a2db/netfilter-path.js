// size: 900x330
// netfilter の通り道。REDIRECT された TCP は INPUT へ、それ以外の通過するパケットは FORWARD へ
Fig.define({
  w: 900, h: 330,
  draw: function (d) {
    d.text(60, 128, "入ってきた", { size: 12, color: d.C.muted });
    d.text(60, 146, "パケット", { size: 12, color: d.C.muted });
    d.arrow(100, 138, 140, 138, "", {});

    d.box(140, 105, 150, 66, "PREROUTING", "nat: REDIRECT", "svc", { size: 14 });
    d.arrow(290, 138, 350, 138, "", {});
    d.box(350, 105, 150, 66, "ルーティング", "の判断", "muted", { size: 14 });

    // 自分宛て
    d.poly([[425, 105], [425, 55], [560, 55]], {});
    d.text(440, 45, "自分宛て", { anchor: "start", size: 12, bold: true });
    d.box(560, 25, 130, 60, "INPUT", "", "ok", { size: 14 });
    d.arrow(690, 55, 750, 55, "", {});
    d.box(750, 25, 130, 60, "ホストの", "プロセス", "ok", { size: 13 });

    // 通過
    d.poly([[425, 171], [425, 225], [560, 225]], {});
    d.text(440, 245, "自分宛てでない", { anchor: "start", size: 12, bold: true });
    d.box(560, 195, 130, 60, "FORWARD", "", "warn", { size: 14 });
    d.arrow(690, 225, 750, 225, "", {});
    d.box(750, 195, 130, 60, "POSTROUTING", "→ 外へ", "muted", { size: 13 });

    d.lines(140, 205, [
      "REDIRECT で宛先が自分に",
      "書き換わった TCP は「自分宛て」",
      "になり、FORWARD を通らない"
    ], { anchor: "start", size: 11.5, color: d.C.svc, lh: 17 });
    d.lines(560, 290, [
      "REDIRECT されなかったパケットは元の宛先のまま。",
      "ip_forward が 1 なら FORWARD に回る"
    ], { anchor: "start", size: 11.5, color: d.C.warn, lh: 17 });
  }
});
