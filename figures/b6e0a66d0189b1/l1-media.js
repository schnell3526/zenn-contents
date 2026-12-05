// size: 900x420
// L1: 同じビット列を、電気・光・電波の 3 つの物理現象に載せて運ぶ
Fig.define({
  w: 900, h: 420,
  draw: function (d) {
    var bits = [1, 0, 1, 1, 0, 0, 1, 0];
    var X0 = 210, BW = 80, X1 = X0 + BW * bits.length; // 210..850

    // ビット列 (上段)
    d.text(30, 46, "運びたい 0 と 1", { anchor: "start", size: 14, bold: true });
    bits.forEach(function (b, i) {
      d.text(X0 + BW * i + BW / 2, 48, String(b), { size: 22, bold: true, color: d.C.plat });
    });

    // ビットの区切り (全段を貫く点線)
    for (var i = 0; i <= bits.length; i++) {
      d.wave([[X0 + BW * i, 66], [X0 + BW * i, 400]], { color: "#c9ccd2", width: 1, dashed: true, roughness: 0.3 });
    }

    // 1 段目: 電気 (電圧の高い / 低い)
    var c1 = 120, A = 26;
    d.text(30, c1 - 4, "電気", { anchor: "start", size: 16, bold: true });
    d.text(30, c1 + 16, "銅線・電圧の高低", { anchor: "start", size: 12, color: d.C.muted });
    var pts = [];
    bits.forEach(function (b, i) {
      var y = b ? c1 - A : c1 + A;
      pts.push([X0 + BW * i, y]);
      pts.push([X0 + BW * (i + 1), y]);
    });
    d.wave(pts, { color: "plat", width: 2.4 });

    // 2 段目: 光 (光る / 消える)
    var c2 = 230;
    d.text(30, c2 - 4, "光", { anchor: "start", size: 16, bold: true });
    d.text(30, c2 + 16, "光ファイバー・点滅", { anchor: "start", size: 12, color: d.C.muted });
    d.wave([[X0, c2 + 28], [X1, c2 + 28]], { color: "muted", width: 1.4 });
    bits.forEach(function (b, i) {
      if (b) d.box(X0 + BW * i + 10, c2 - 26, BW - 20, 50, "", "", "svc");
    });

    // 3 段目: 電波 (波の大きさを変える。方式の一例)
    var c3 = 345;
    d.text(30, c3 - 4, "電波", { anchor: "start", size: 16, bold: true });
    d.text(30, c3 + 16, "無線・波の大きさ (例)", { anchor: "start", size: 12, color: d.C.muted });
    var wpts = [];
    var STEP = 4, CYC = 2; // 1 ビットあたり 2 周期
    for (var x = X0; x <= X1; x += STEP) {
      var k = Math.min(bits.length - 1, Math.floor((x - X0) / BW));
      var amp = bits[k] ? 30 : 9;
      wpts.push([x, c3 - amp * Math.sin(((x - X0) / BW) * CYC * 2 * Math.PI)]);
    }
    d.wave(wpts, { color: "pod", width: 2, roughness: 0.3 });
  }
});
