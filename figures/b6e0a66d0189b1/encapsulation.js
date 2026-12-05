// size: 900x450
// カプセル化: 送る側は上の層から順にヘッダを付け、受け取る側は下の層から順に外す
Fig.define({
  w: 900, h: 450,
  draw: function (d) {
    var BH = 46;            // 箱の高さ
    var DX = 490, DW = 160; // データの位置 (全段で揃える)
    var HW = 90;            // ヘッダの幅
    var rows = [
      { y: 80,  layer: "L7", name: "アプリケーション" },
      { y: 150, layer: "L4", name: "トランスポート" },
      { y: 220, layer: "L3", name: "ネットワーク" },
      { y: 290, layer: "L2", name: "データリンク" },
      { y: 360, layer: "L1", name: "物理" }
    ];

    // 送る側 / 受け取る側
    d.text(40, 32, "送る側", { size: 14, bold: true });
    d.text(40, 50, "付ける", { size: 12, color: d.C.muted });
    d.arrow(40, 66, 40, 400, "", {});
    d.text(860, 32, "受け取る側", { size: 14, bold: true });
    d.text(860, 50, "外す", { size: 12, color: d.C.muted });
    d.arrow(860, 400, 860, 66, "", {});

    // 層の名前
    rows.forEach(function (r) {
      d.text(80, r.y + BH / 2 - 1, r.layer, { anchor: "start", size: 18, bold: true });
      d.text(80, r.y + BH / 2 + 17, r.name, { anchor: "start", size: 11.5, color: d.C.muted });
    });

    function data(y) { d.box(DX, y, DW, BH, "データ", "HTTP リクエスト", "ok", { size: 14 }); }
    function tcp(y) { d.box(DX - HW, y, HW, BH, "TCP", "ヘッダ", "svc", { size: 14 }); }
    function ip(y) { d.box(DX - HW * 2, y, HW, BH, "IP", "ヘッダ", "pod", { size: 14 }); }

    // L7: データだけ
    data(rows[0].y);
    // L4: + TCP ヘッダ
    tcp(rows[1].y); data(rows[1].y);
    // L3: + IP ヘッダ
    ip(rows[2].y); tcp(rows[2].y); data(rows[2].y);
    // L2: + Ethernet ヘッダと、末尾の検査用の値 (FCS)
    d.box(DX - HW * 3, rows[3].y, HW, BH, "Ethernet", "ヘッダ", "plat", { size: 14 });
    ip(rows[3].y); tcp(rows[3].y); data(rows[3].y);
    d.box(DX + DW, rows[3].y, 64, BH, "FCS", "検査用", "plat", { size: 14 });

    // L1: 全体を 0 と 1 の信号にする
    var x0 = DX - HW * 3, x1 = DX + DW + 64, c = rows[4].y + BH / 2, A = 14, pts = [];
    var bits = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1];
    var bw = (x1 - x0) / bits.length;
    bits.forEach(function (b, i) {
      var y = b ? c - A : c + A;
      pts.push([x0 + bw * i, y]);
      pts.push([x0 + bw * (i + 1), y]);
    });
    d.wave(pts, { color: "fg", width: 2 });

    d.text(450, 436, "各層が読むのは自分のヘッダだけ。内側は中身としてそのまま運ぶ", { size: 13, color: d.C.muted });
  }
});
