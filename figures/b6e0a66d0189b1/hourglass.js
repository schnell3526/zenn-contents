// size: 900x430
// 砂時計モデル: 上下は多様、くびれは IP だけ。IP を通らない通信 (InfiniBand / EFA) は外に置く
Fig.define({
  w: 900, h: 430,
  draw: function (d) {
    var CX = 350, BH = 38;

    // 砂時計の輪郭 (先に描いて箱の下に敷く)
    var TOP = 20, WAIST = 237, BOT = 410;
    d.wave([[CX - 300, TOP], [CX - 66, WAIST], [CX - 300, BOT]], { color: "muted", width: 1.6, roughness: 1 });
    d.wave([[CX + 300, TOP], [CX + 66, WAIST], [CX + 300, BOT]], { color: "muted", width: 1.6, roughness: 1 });

    // 1 行に並べる箱。names を幅 w に均等に置く
    function row(y, w, names, color, label, sub) {
      var x0 = CX - w / 2, bw = w / names.length;
      names.forEach(function (n, i) { d.box(x0 + bw * i + 3, y, bw - 6, BH, n, "", color, { size: 13.5 }); });
      d.text(15, y + 17, label, { anchor: "start", size: 14, bold: true });
      if (sub) d.text(15, y + 34, sub, { anchor: "start", size: 11, color: d.C.muted });
    }

    row(40, 440, ["HTTP", "DNS", "SSH", "gRPC", "SMTP"], "ok", "L7", "アプリ");
    row(98, 320, ["TLS", "QUIC"], "svc", "L5〜L6", "暗号化など");
    row(156, 200, ["TCP", "UDP"], "svc", "L4", "");
    row(218, 110, ["IP"], "plat", "L3", "くびれ");
    row(280, 230, ["Ethernet", "Wi-Fi"], "pod", "L2", "");
    row(338, 380, ["銅線", "光ファイバー", "電波", "携帯網"], "pod", "L1", "");

    // QUIC は UDP の上で動く
    d.arrow(CX + 75, 136, CX + 52, 156, "", { color: "svc" });
    d.text(CX + 84, 152, "UDP の上", { anchor: "start", size: 11, color: d.C.svc });

    // くびれの注記
    d.text(CX + 95, 242, "IP をほぼ 1 つだけ置く", { anchor: "start", size: 12.5, bold: true, color: d.C.plat });

    // IP を通らない通信 (この記事では扱わない)
    d.group(690, 40, 195, 336, "IP を通らない", "muted", true);
    d.box(715, 80, 145, BH + 6, "NCCL", "分散学習の通信", "ok", { size: 13.5 });
    d.arrow(787, 128, 787, 205, "OS を迂回", { dx: 6, anchor: "start", dy: 4 });
    d.box(715, 212, 145, BH, "InfiniBand", "", "pod", { size: 13.5 });
    d.box(715, 262, 145, BH, "EFA", "", "pod", { size: 13.5 });
    d.lines(787, 334, ["この記事では", "扱わない"], { size: 11.5, color: d.C.muted, lh: 16 });
  }
});
