// size: 900x520
// 縮小版 jail の構成と、実験ごとの通り道
Fig.define({
  w: 900, h: 520,
  draw: function (d) {
    // jail
    d.group(20, 60, 200, 300, "jail (実験 1 で作る)", "pod", false);
    d.box(40, 100, 160, 56, "veth-jail", "10.200.0.2", "pod", { size: 13.5 });
    d.text(120, 185, "default via 10.200.0.1", { size: 11.5, mono: true, color: d.C.muted });
    d.text(120, 225, "curl (実験 2)", { size: 12.5, bold: true, color: d.C.ok });
    d.text(120, 255, "UDP (実験 3)", { size: 12.5, bold: true, color: d.C.warn });
    d.text(120, 285, "varlinkctl (実験 4)", { size: 12.5, bold: true, color: d.C.svc });

    // ホスト
    d.group(300, 20, 580, 380, "ホスト", "plat", false);
    d.box(320, 100, 130, 56, "veth-host", "10.200.0.1", "plat", { size: 13.5 });
    d.arrow(200, 128, 320, 128, "veth", { color: "pod", dy: -8 });

    // 実験 2
    d.box(500, 50, 360, 70, "", "", "ok");
    d.text(520, 74, "② PREROUTING: TCP を 8080 番へ REDIRECT", { anchor: "start", size: 12.5, bold: true });
    d.text(520, 98, "→ INPUT → origdst.py (元の宛先を返す)", { anchor: "start", size: 12.5, color: d.C.ok, bold: true });
    d.arrow(450, 115, 500, 90, "", { color: "ok" });

    // 実験 3
    d.box(500, 150, 360, 90, "", "", "warn");
    d.text(520, 174, "③ UDP は REDIRECT されない", { anchor: "start", size: 12.5, bold: true });
    d.text(520, 198, "ip_forward=0: ルーティングの判断で捨てられる", { anchor: "start", size: 12, color: d.C.fg });
    d.text(520, 220, "ip_forward=1: FORWARD → eth0 から外へ出る", { anchor: "start", size: 12, color: d.C.warn, bold: true });
    d.arrow(450, 140, 500, 190, "", { color: "warn" });
    d.box(500, 255, 360, 40, "FORWARD に DROP を置けば止まる", "", "warn", { size: 12.5 });

    // 実験 4
    d.box(500, 320, 360, 60, "systemd-resolved", "ホストのネットワークで外の DNS に問い合わせる", "svc", { size: 13.5 });

    // ファイルシステム
    d.box(20, 430, 860, 70, "", "", "svc");
    d.text(40, 455, "ファイルシステム (jail からも同じものが見える)", { anchor: "start", size: 13, bold: true });
    d.text(40, 480, "/run/systemd/resolve/io.systemd.Resolve", { anchor: "start", size: 12, mono: true, color: d.C.muted });
    d.poly([[120, 300], [120, 430]], { color: "svc", dashed: true });
    d.poly([[680, 430], [680, 380]], { color: "svc", dashed: true });
    d.text(130, 400, "④ ネットワークを通らない", { anchor: "start", size: 12, bold: true, color: d.C.svc });
  }
});
