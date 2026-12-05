// size: 900x470
// TLS の通信で、途中の機器 (r1) から見えるもの・見えないもの。証明書による確認は両端で行う
Fig.define({
  w: 900, h: 470,
  draw: function (d) {
    // 途中の機器の列
    d.group(370, 15, 160, 380, "r1 (途中) から", "muted", true);

    // 両端
    d.box(20, 20, 150, 50, "pc-a", "curl", "pod", { size: 14 });
    d.box(730, 20, 150, 50, "srv-x", "HTTPS サーバー", "ok", { size: 14 });
    d.wave([[95, 70], [95, 380]], { color: "muted", width: 1.2, dashed: true, roughness: 0.3 });
    d.wave([[805, 70], [805, 380]], { color: "muted", width: 1.2, dashed: true, roughness: 0.3 });

    function badge(y, ok, l1, l2) {
      d.text(450, y, l1, { size: 11.5, color: ok ? d.C.ok : d.C.warn, bold: true });
      if (l2) d.text(450, y + 16, l2, { size: 11.5, color: ok ? d.C.ok : d.C.warn, bold: true });
    }

    // 1. ClientHello
    d.arrow(95, 120, 805, 120, "", { color: "pod" });
    d.text(110, 110, "ClientHello (平文)", { anchor: "start", size: 12.5, bold: true, color: d.C.pod });
    d.text(545, 110, "接続先の名前を申告", { anchor: "start", size: 11.5, color: d.C.muted });
    badge(142, true, "SNI: api.example.test", "が見える");

    // 2. 証明書
    d.arrow(805, 200, 95, 200, "", { color: "ok" });
    d.text(545, 190, "証明書 (TLS 1.3 では暗号化)", { anchor: "start", size: 12, bold: true, color: d.C.ok });
    badge(222, false, "見えない");
    d.lines(110, 222, ["pc-a が確かめる:", "CA の署名と、名前"], { anchor: "start", size: 11.5, color: d.C.ok, bold: true, lh: 16 });

    // 3. リクエスト
    d.arrow(95, 280, 805, 280, "", { color: "plat", dashed: true });
    d.text(110, 270, "HTTP リクエスト (暗号化)", { anchor: "start", size: 12, bold: true, color: d.C.plat });
    d.text(545, 270, "GET /?token=...  Host: ...", { anchor: "start", size: 11, mono: true, color: d.C.muted });
    badge(302, false, "見えない");

    // 4. レスポンス
    d.arrow(805, 350, 95, 350, "", { color: "plat", dashed: true });
    d.text(545, 340, "HTTP レスポンス (暗号化)", { anchor: "start", size: 12, bold: true, color: d.C.plat });
    badge(372, false, "見えない");

    d.lines(450, 425, [
      "途中の機器が区別できるのは SNI だけ。証明書で相手を確かめるのは両端 (クライアントとサーバー)。",
      "mTLS では、pc-a も証明書を出し、srv-x がそれを確かめる"
    ], { size: 12.5, color: d.C.fg, lh: 20 });
  }
});
