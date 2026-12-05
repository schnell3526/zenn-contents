// size: 900x330
// L4 の制御の死角: 「TCP/22 を許可」の中を、SSH のトンネルで別の通信が通る
Fig.define({
  w: 900, h: 330,
  draw: function (d) {
    d.box(15, 110, 140, 70, "PC A", "ssh -L ...", "pod", { size: 14 });
    d.box(340, 70, 150, 150, "", "", "svc");
    d.text(415, 100, "ファイアウォール", { size: 14, bold: true });
    d.text(415, 124, "許可: TCP 22 番", { size: 12.5, color: d.C.ok, bold: true });
    d.text(415, 144, "拒否: それ以外", { size: 12.5, color: d.C.warn, bold: true });
    d.box(620, 110, 120, 70, "sshd", "TCP 22 番", "ok", { size: 14 });
    d.box(770, 110, 115, 70, "社内の", "Web サーバー", "ok", { size: 14 });

    // TCP/22 の接続 (太い管)
    d.line(155, 132, 340, 132, "svc", 2);
    d.line(155, 158, 340, 158, "svc", 2);
    d.line(490, 132, 620, 132, "svc", 2);
    d.line(490, 158, 620, 158, "svc", 2);
    d.text(250, 122, "TCP 22 番の接続", { size: 12, color: d.C.svc, bold: true });

    // 管の中を通る HTTP
    d.arrow(160, 145, 336, 145, "", { color: "plat", dashed: true });
    d.arrow(494, 145, 616, 145, "", { color: "plat", dashed: true });
    d.arrow(740, 145, 770, 145, "", { color: "plat" });
    d.text(250, 180, "中を HTTP が流れている", { size: 12, color: d.C.plat, bold: true });
    d.text(755, 205, "sshd が取り出して", { size: 11.5, color: d.C.plat });
    d.text(755, 221, "転送する", { size: 11.5, color: d.C.plat });

    // ファイアウォールから見えるもの
    d.lines(415, 258, ["見えるのは「TCP 22 番の接続が 1 本ある」ことだけ。", "中に HTTP が通っていても区別できないので、許可される"], { size: 12.5, color: d.C.warn, bold: true, lh: 20 });
  }
});
