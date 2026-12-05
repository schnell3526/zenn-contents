// size: 900x420
// L3: IP アドレスで宛先を指定し、各ルーターがルーティングテーブルで次のホップを決める
Fig.define({
  w: 900, h: 420,
  draw: function (d) {
    // ネットワーク
    d.group(15, 30, 190, 150, "10.0.1.0/24", "plat", false);
    d.group(680, 30, 205, 150, "203.0.113.0/24", "plat", false);

    // 機器
    d.box(35, 85, 150, 56, "PC A", "10.0.1.5", "pod");
    d.box(262, 85, 130, 56, "ルーター R1", "", "svc", { size: 14 });
    d.box(490, 85, 130, 56, "ルーター R2", "", "svc", { size: 14 });
    d.box(705, 85, 160, 56, "サーバー X", "203.0.113.10", "pod");
    d.box(262, 228, 130, 46, "インターネット", "", "plat", { size: 14 });

    // パケットの流れ
    d.arrow(185, 113, 262, 113, "", { color: "ok" });
    d.text(110, 160, "デフォルトルートで", { size: 11.5, color: d.C.ok });
    d.text(110, 175, "まず R1 へ", { size: 11.5, color: d.C.ok });
    d.arrow(392, 113, 490, 113, "表で次を決める", { color: "ok", dy: 22 });
    d.arrow(620, 113, 705, 113, "届ける", { color: "ok", dy: -8, dx: -6 });
    d.arrow(327, 141, 327, 228, "それ以外", { dashed: true, dx: 8, anchor: "start" });
    d.text(450, 60, "宛先 203.0.113.10 のパケット", { size: 13, bold: true, color: d.C.ok });

    // R1 のルーティングテーブル
    d.text(430, 222, "R1 のルーティングテーブル", { anchor: "start", size: 13.5, bold: true });
    var TX = 430, C1 = 250, C2 = 205, RH = 34;
    var rows = [
      ["宛先", "次のホップ", "muted"],
      ["10.0.1.0/24", "直結", "plat"],
      ["203.0.113.0/24", "R2", "ok"],
      ["0.0.0.0/0 (デフォルト)", "インターネット", "plat"]
    ];
    rows.forEach(function (r, i) {
      var y = 232 + RH * i;
      d.box(TX, y, C1, RH, r[0], "", r[2], { size: 13 });
      d.box(TX + C1, y, C2, RH, r[1], "", r[2], { size: 13 });
    });
    d.text(TX, 386, "宛先に一致する行 (緑) を選び、R2 へ渡す", { anchor: "start", size: 12, color: d.C.ok });

    // パケットの形
    d.text(15, 322, "パケット", { anchor: "start", size: 14, bold: true });
    d.box(15, 334, 125, 44, "宛先 IP", "203.0.113.10", "plat", { size: 13 });
    d.box(140, 334, 115, 44, "送信元 IP", "10.0.1.5", "plat", { size: 13 });
    d.box(255, 334, 135, 44, "中身", "TCP、HTTP ...", "muted", { size: 13 });
    d.text(15, 404, "L3 が読むのは IP ヘッダだけ。中身がどのアプリ宛てかは見ない", { anchor: "start", size: 11.5, color: d.C.muted });
  }
});
