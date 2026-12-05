// size: 900x420
// L7 の実験: プロキシの許可ルールと、リクエストごとの結果
Fig.define({
  w: 900, h: 420,
  draw: function (d) {
    d.box(20, 20, 860, 60, "", "", "ok");
    d.text(40, 46, "許可ルール (RULES)", { anchor: "start", size: 14, bold: true });
    d.text(40, 66, "method が GET か HEAD で、Host が api.example.test で、path が /api/* に一致するものだけ中継する", { anchor: "start", size: 12.5, color: d.C.muted });

    var Y = 120, cols = [30, 420, 520];
    d.text(cols[0], Y, "pc-a から送ったもの", { anchor: "start", size: 12, color: d.C.muted });
    d.text(cols[1], Y, "結果", { anchor: "start", size: 12, color: d.C.muted });
    d.text(cols[2], Y, "理由", { anchor: "start", size: 12, color: d.C.muted });
    d.line(20, Y + 10, 880, Y + 10, "muted", 1);

    var rows = [
      ["(本物の CA だけを信頼)", "拒否", false, "証明書がプロキシ用 CA の署名で、curl が受け付けない", false],
      ["GET /api/users", "200", true, "ルールに一致", false],
      ["GET /admin", "403", false, "path が /api/* ではない", false],
      ["POST /api/users", "403", false, "method が GET ではない", false],
      ["Host: blocked.example.test", "403", false, "Host を読めるので止まる (L5/L6 ではすり抜けた)", false],
      ["GET /api/users?data=c2VjcmV0", "200", true, "ルールに一致するので、載せたデータも通る", true]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 42 + i * 42;
      d.text(cols[0], y, r[0], { anchor: "start", size: 12.5, mono: true });
      d.text(cols[1], y, r[1], { anchor: "start", size: 13.5, bold: true, color: r[2] ? d.C.ok : d.C.warn });
      d.text(cols[2], y, r[3], { anchor: "start", size: 12.5, bold: r[4], color: r[4] ? d.C.warn : d.C.fg });
    });
  }
});
