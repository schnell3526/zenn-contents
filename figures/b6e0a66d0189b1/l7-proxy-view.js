// size: 900x420
// L7: TLS を終端するプロキシは、2 本の TLS の間で HTTP の中身を平文で読む
Fig.define({
  w: 900, h: 420,
  draw: function (d) {
    d.group(290, 25, 320, 320, "r1", "muted", false);

    // REDIRECT
    d.box(310, 60, 280, 56, "iptables の REDIRECT", "443 番への通信を 8443 番へ", "svc", { size: 14 });
    d.arrow(450, 116, 450, 150, "引き込む", { color: "svc", dx: 8, anchor: "start", dy: 4 });

    // プロキシ
    d.box(310, 150, 280, 175, "", "", "ok");
    d.text(450, 175, "L7 プロキシ (proxy.py)", { size: 14.5, bold: true });
    d.text(450, 200, "復号して平文で読む", { size: 12, color: d.C.muted });
    d.text(450, 226, "GET /api/users", { size: 12.5, mono: true });
    d.text(450, 246, "Host: api.example.test", { size: 12.5, mono: true });
    d.text(450, 280, "RULES に照らして", { size: 12.5, bold: true, color: d.C.ok });
    d.text(450, 300, "中継する / 403 を返す", { size: 12.5, bold: true, color: d.C.ok });

    // 両端
    d.box(20, 205, 140, 70, "pc-a", "curl", "pod", { size: 14 });
    d.box(740, 205, 140, 70, "srv-x", "HTTPS サーバー", "ok", { size: 14 });

    // TLS ① と ②
    d.line(160, 230, 310, 230, "plat", 2);
    d.line(160, 252, 310, 252, "plat", 2);
    d.line(590, 230, 740, 230, "plat", 2);
    d.line(590, 252, 740, 252, "plat", 2);
    d.text(235, 220, "TLS ①", { size: 13, bold: true, color: d.C.plat });
    d.text(665, 220, "TLS ②", { size: 13, bold: true, color: d.C.plat });
    d.lines(140, 300, ["プロキシ用 CA の証明書。", "pc-a は proxy-ca.pem を", "信頼している必要がある"], { size: 11.5, color: d.C.plat, lh: 16 });
    d.lines(760, 300, ["本物の証明書。", "プロキシが ca.pem で", "確かめる"], { size: 11.5, color: d.C.plat, lh: 16 });

    d.lines(450, 380, [
      "クライアントとの TLS とサーバーとの TLS を別々に張り、その間で HTTP を読む。",
      "クライアントがプロキシの CA を信頼していないと、TLS ① の時点で接続は失敗する"
    ], { size: 12.5, lh: 20 });
  }
});
