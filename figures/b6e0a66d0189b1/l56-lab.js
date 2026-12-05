// size: 900x520
// L5/L6 の実験: テスト用 CA とサーバー証明書の関係と、4 通りの接続の結果
Fig.define({
  w: 900, h: 520,
  draw: function (d) {
    // 証明書の関係
    d.box(20, 30, 210, 66, "① テスト用 CA", "ca.pem と ca.key", "plat", { size: 14 });
    d.box(20, 150, 210, 66, "② サーバーの鍵と CSR", "key.pem と server.csr", "pod", { size: 14 });
    d.box(330, 75, 230, 100, "", "", "ok");
    d.text(445, 103, "③ サーバー証明書", { size: 14, bold: true });
    d.text(445, 123, "cert.pem", { size: 12, mono: true, color: d.C.muted });
    d.text(445, 145, "名前: api.example.test", { size: 11.5, color: d.C.ok, bold: true });
    d.text(445, 162, "blocked.example.test", { size: 11.5, color: d.C.ok, bold: true });
    d.arrow(230, 70, 330, 105, "署名する", { color: "plat", dy: -12 });
    d.arrow(230, 180, 330, 150, "署名を頼む", { color: "pod", dy: 22 });

    d.box(660, 30, 220, 66, "④ srv-x", "https_server.py", "svc", { size: 14 });
    d.box(660, 150, 220, 66, "pc-a", "curl --cacert ca.pem", "pod", { size: 14 });
    d.arrow(560, 110, 660, 70, "使う", { color: "ok", dy: -6 });
    d.arrow(770, 96, 770, 150, "証明書を見せる", { color: "ok", dx: 8, anchor: "start", dy: 4 });
    d.text(770, 235, "ca.pem (テスト用 CA) を信頼して確かめる", { size: 11.5, color: d.C.plat, bold: true });

    // 結果
    var Y = 285;
    d.text(20, Y, "r1 の SNI フィルタ (⑤) と、curl の確認の結果", { anchor: "start", size: 15, bold: true });
    var cols = [30, 260, 490, 660];
    d.text(cols[0], Y + 32, "SNI (途中から見える)", { anchor: "start", size: 12, color: d.C.muted });
    d.text(cols[1], Y + 32, "Host ヘッダ (暗号化)", { anchor: "start", size: 12, color: d.C.muted });
    d.text(cols[2], Y + 32, "結果", { anchor: "start", size: 12, color: d.C.muted });
    d.line(20, Y + 42, 880, Y + 42, "muted", 1);
    var rows = [
      ["api.example.test", "api.example.test", "届く", true, ""],
      ["blocked.example.test", "blocked.example.test", "止まる", false, "r1 が SNI を見て止める"],
      ["api.example.test", "blocked.example.test", "届く", true, "SNI しか見えないので、すり抜ける"],
      ["other.example.test", "other.example.test", "止まる", false, "curl が拒否 (証明書に名前がない)"]
    ];
    rows.forEach(function (r, i) {
      var y = Y + 72 + i * 40;
      d.text(cols[0], y, r[0], { anchor: "start", size: 12.5, mono: true });
      d.text(cols[1], y, r[1], { anchor: "start", size: 12.5, mono: true });
      d.text(cols[2], y, r[2], { anchor: "start", size: 13, bold: true, color: r[3] ? d.C.ok : d.C.warn });
      if (r[4]) d.text(cols[3] - 100, y, r[4], { anchor: "start", size: 12, color: i === 2 ? d.C.warn : d.C.muted, bold: i === 2 });
    });
  }
});
