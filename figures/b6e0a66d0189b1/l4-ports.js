// size: 900x460
// L4: 1 台のホストの中で、どのアプリ宛てかを宛先ポートで区別する。中身は読まない
Fig.define({
  w: 900, h: 460,
  draw: function (d) {
    // 送る側
    d.group(15, 30, 250, 200, "PC A (10.0.1.5)", "muted", false);
    d.box(35, 72, 210, 54, "ブラウザ", "送信元ポート 51234", "pod", { size: 14 });
    d.box(35, 150, 210, 54, "ssh", "送信元ポート 51300", "pod", { size: 14 });

    // 受け取る側
    d.group(560, 30, 325, 300, "サーバー X (203.0.113.10)", "muted", false);
    d.box(580, 72, 70, 210, "OS", "", "plat", { size: 15 });
    d.box(690, 72, 175, 54, "HTTP サーバー", "TCP 80 番", "ok", { size: 14 });
    d.box(690, 150, 175, 54, "sshd", "TCP 22 番", "ok", { size: 14 });
    d.box(690, 228, 175, 54, "DNS サーバー", "UDP 53 番", "ok", { size: 14 });
    d.line(650, 99, 690, 99, "plat", 2);
    d.line(650, 177, 690, 177, "plat", 2);
    d.line(650, 255, 690, 255, "plat", 2);
    d.text(640, 308, "宛先ポートで振り分ける", { size: 11.5, color: d.C.plat, bold: true });

    // 通信
    d.arrow(245, 99, 580, 99, "宛先 203.0.113.10 の 80 番", { color: "svc" });
    d.arrow(245, 177, 580, 177, "宛先 203.0.113.10 の 22 番", { color: "svc" });
    d.lines(412, 225, ["IP アドレスが同じでも、", "ポートでアプリを区別できる"], { size: 12, color: d.C.muted, lh: 18 });

    // セグメントの形
    d.text(15, 352, "L4 から見たパケット", { anchor: "start", size: 14, bold: true });
    d.box(15, 366, 140, 50, "宛先 IP", "203.0.113.10", "pod", { size: 13 });
    d.box(155, 366, 130, 50, "送信元ポート", "51234", "svc", { size: 13 });
    d.box(285, 366, 120, 50, "宛先ポート", "80", "svc", { size: 13 });
    d.box(405, 366, 130, 50, "フラグ", "SYN、ACK など", "svc", { size: 13 });
    d.box(535, 366, 250, 50, "中身", "GET /api/users ...", "muted", { size: 13 });
    d.text(660, 436, "L4 からは見えない", { size: 12, color: d.C.warn, bold: true });
    d.text(345, 436, "L4 が読むのはここまで (ポートと、接続の状態)", { size: 12, color: d.C.svc, bold: true });
  }
});
