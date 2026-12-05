// size: 900x400
// L2: 同じリンクの中では MAC アドレスで相手を区別する。リンクの外は見えない
Fig.define({
  w: 900, h: 400,
  draw: function (d) {
    // 境界
    d.group(15, 20, 620, 290, "同じリンク (L2 が見える範囲)", "plat", false);
    d.group(745, 20, 140, 290, "別のネットワーク", "muted", true);

    // ケーブル (フレームが流れない線)
    d.line(260, 185, 180, 240, "muted", 1.4);
    d.line(410, 185, 470, 220, "muted", 1.4);

    // 機器
    d.box(40, 60, 140, 56, "PC A", "MAC aa:aa", "pod");
    d.box(40, 220, 140, 56, "PC B", "MAC bb:bb", "pod");
    d.box(260, 140, 150, 56, "スイッチ", "MAC で振り分け", "plat");
    d.box(460, 50, 140, 56, "PC C", "MAC cc:cc", "pod");
    d.box(470, 200, 140, 56, "ルーター", "MAC rr:rr", "svc");
    d.box(757, 120, 116, 56, "サーバー X", "IP で指す相手", "pod", { size: 14 });

    // フレームの流れ: A → スイッチ → C
    d.arrow(180, 92, 262, 150, "", { color: "ok" });
    d.text(228, 100, "宛先 cc:cc", { anchor: "start", size: 12, color: d.C.ok });
    d.arrow(410, 152, 470, 108, "", { color: "ok" });
    d.text(448, 142, "C にだけ届ける", { anchor: "start", size: 12, color: d.C.ok });
    d.text(110, 298, "B には届かない", { size: 12, color: d.C.muted });

    // リンクの外
    d.text(815, 232, "L2 からは", { size: 12.5, bold: true, color: d.C.warn });
    d.text(815, 250, "見えない", { size: 12.5, bold: true, color: d.C.warn });
    d.arrow(610, 220, 757, 160, "", { dashed: true });
    d.lines(690, 252, ["この先は", "L3 の仕事"], { size: 11.5, color: d.C.muted, lh: 16 });

    // フレームの形
    d.text(15, 357, "フレーム", { anchor: "start", size: 14, bold: true });
    d.box(100, 332, 130, 46, "宛先 MAC", "cc:cc", "plat", { size: 13.5 });
    d.box(230, 332, 130, 46, "送信元 MAC", "aa:aa", "plat", { size: 13.5 });
    d.box(360, 332, 170, 46, "中身", "IP パケット", "ok", { size: 13.5 });
    d.box(530, 332, 90, 46, "FCS", "壊れの検査", "plat", { size: 13.5 });
    d.text(640, 352, "始まりと終わりが", { anchor: "start", size: 12, color: d.C.muted });
    d.text(640, 370, "決まった 1 つのまとまり", { anchor: "start", size: 12, color: d.C.muted });
  }
});
