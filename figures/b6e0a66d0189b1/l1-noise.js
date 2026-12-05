// size: 900x370
// L1: ノイズで 0 と 1 が化ける。L1 は化けたことに気づかない
Fig.define({
  w: 900, h: 370,
  draw: function (d) {
    var bits = [1, 0, 1, 1, 0, 0, 1, 0];
    var FLIP = 4; // ノイズで化けるビット
    var X0 = 210, BW = 80, X1 = X0 + BW * bits.length;

    for (var i = 0; i <= bits.length; i++) {
      d.wave([[X0 + BW * i, 30], [X0 + BW * i, 330]], { color: "#c9ccd2", width: 1, dashed: true, roughness: 0.3 });
    }

    // 送った信号
    var c1 = 75, A = 24;
    d.text(30, c1 - 2, "送った信号", { anchor: "start", size: 15, bold: true });
    var pts = [];
    bits.forEach(function (b, i) {
      var y = b ? c1 - A : c1 + A;
      pts.push([X0 + BW * i, y]);
      pts.push([X0 + BW * (i + 1), y]);
    });
    d.wave(pts, { color: "plat", width: 2.4 });

    // 届いた信号 (ノイズ入り)
    var c2 = 195;
    d.text(30, c2 - 2, "届いた信号", { anchor: "start", size: 15, bold: true });
    d.text(30, c2 + 18, "ノイズが乗る", { anchor: "start", size: 12, color: d.C.muted });
    // しきい値
    d.wave([[X0, c2], [X1, c2]], { color: "muted", width: 1.2, dashed: true, roughness: 0.2 });
    d.text(X1 + 8, c2 + 4, "境目", { anchor: "start", size: 11.5, color: d.C.muted });

    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 - 0.5; }
    var npts = [];
    for (var x = X0; x <= X1; x += 4) {
      var k = Math.min(bits.length - 1, Math.floor((x - X0) / BW));
      var y = (bits[k] ? c2 - A : c2 + A) + rnd() * 14;
      // 化けるビットの中央に大きなノイズ
      var mid = X0 + BW * FLIP + BW / 2;
      var dist = Math.abs(x - mid);
      if (dist < 26) y -= (1 - dist / 26) * 62;
      npts.push([x, y]);
    }
    d.wave(npts, { color: "plat", width: 2, roughness: 0.2 });

    // 読み取り点 (各ビットの中央)
    bits.forEach(function (b, i) {
      var mx = X0 + BW * i + BW / 2;
      // 波形上で mx に最も近い点に置く
      var best = npts[0];
      npts.forEach(function (p) { if (Math.abs(p[0] - mx) < Math.abs(best[0] - mx)) best = p; });
      d.dot(best[0], best[1], 3.5, i === FLIP ? "warn" : "fg");
    });

    // 読み取った値
    var c3 = 300;
    d.text(30, c3 + 6, "読み取った値", { anchor: "start", size: 15, bold: true });
    bits.forEach(function (b, i) {
      var mx = X0 + BW * i + BW / 2;
      var read = i === FLIP ? 1 - b : b;
      d.text(mx, c3 + 8, String(read), { size: 22, bold: true, color: i === FLIP ? d.C.warn : d.C.plat });
    });
    var fx = X0 + BW * FLIP + BW / 2;
    d.ring(fx, c3, 46, 46, "warn");
    d.text(fx, c3 + 44, "0 が 1 に化けた", { size: 12.5, color: d.C.warn, bold: true });
  }
});
