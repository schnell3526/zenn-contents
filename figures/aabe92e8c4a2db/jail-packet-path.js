// size: 900x460
// jail から出たパケットの通り道。TCP はプロキシへ引き込まれ、それ以外は FORWARD に回る
Fig.define({
  w: 900, h: 460,
  draw: function (d) {
    // jail
    d.group(20, 120, 170, 150, "jail", "pod", false);
    d.box(35, 150, 140, 50, "curl など", "", "pod", { size: 13.5 });
    d.text(105, 225, "ルートは", { size: 11.5, color: d.C.muted });
    d.text(105, 243, "default の 1 本だけ", { size: 11.5, color: d.C.muted });
    d.arrow(190, 195, 260, 195, "veth", { color: "pod", dy: -8 });

    // ホスト
    d.group(260, 20, 620, 360, "ホスト", "plat", false);
    d.box(280, 160, 150, 70, "PREROUTING", "TCP か？", "svc", { size: 14 });

    // TCP
    d.poly([[355, 160], [355, 80], [480, 80]], { color: "ok" });
    d.text(365, 70, "TCP: REDIRECT", { anchor: "start", size: 12, bold: true, color: d.C.ok });
    d.box(480, 50, 110, 60, "INPUT", "", "ok", { size: 14 });
    d.arrow(590, 80, 650, 80, "", { color: "ok" });
    d.box(650, 45, 210, 70, "プロキシ (L7)", "許可ルールと照合、監査ログ", "ok", { size: 14 });
    d.text(755, 140, "許可したものだけ外へ中継", { size: 11.5, color: d.C.ok, bold: true });

    // TCP 以外
    d.poly([[355, 230], [355, 300], [480, 300]], { color: "warn" });
    d.text(365, 322, "TCP 以外", { anchor: "start", size: 12, bold: true, color: d.C.warn });
    d.text(365, 340, "(UDP、ICMP など)", { anchor: "start", size: 11, color: d.C.warn });
    d.box(480, 270, 110, 60, "FORWARD", "", "warn", { size: 14 });
    d.arrow(590, 300, 650, 300, "", { color: "warn" });
    d.box(650, 265, 210, 70, "外へ素通り？", "ip_forward と FORWARD の設定次第", "warn", { size: 14 });

    // DNS
    d.lines(20, 405, [
      "DNS (UDP/53) も TCP 以外の道に乗る。jail の中に偽の DNS サーバーがなければ、問い合わせは FORWARD に回る。",
      "unix socket はこの図のどこも通らない (ファイルシステムを通ってホストのサービスに届く)"
    ], { anchor: "start", size: 12, lh: 22 });
  }
});
