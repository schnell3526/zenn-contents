// size: 900x440
// ホストの 1 式と jail の 1 式。veth でつなぎ、unix socket はファイルシステムを通る
Fig.define({
  w: 900, h: 440,
  draw: function (d) {
    // ホストの namespace
    d.group(20, 20, 400, 300, "ホストの network namespace", "plat", false);
    d.box(40, 55, 170, 50, "eth0 (NIC)", "外とつながる", "plat", { size: 13.5 });
    d.box(230, 55, 170, 50, "veth-host", "10.200.0.1", "plat", { size: 13.5 });
    d.box(40, 125, 360, 40, "ルーティングテーブル", "", "plat", { size: 13 });
    d.box(40, 180, 360, 40, "iptables のルール", "", "plat", { size: 13 });
    d.box(40, 235, 360, 40, "ソケットとポートの表", "", "plat", { size: 13 });
    d.text(40, 302, "通常のプロセスはすべて、この 1 式を見る", { anchor: "start", size: 11.5, color: d.C.muted });

    // jail の namespace
    d.group(560, 20, 320, 300, "jail の network namespace", "pod", false);
    d.box(580, 55, 140, 50, "veth-jail", "10.200.0.2", "pod", { size: 13.5 });
    d.box(730, 55, 130, 50, "lo", "", "pod", { size: 13.5 });
    d.box(580, 125, 280, 40, "ルート: default だけ", "", "pod", { size: 13 });
    d.box(580, 180, 280, 40, "iptables: 空", "", "pod", { size: 13 });
    d.box(580, 235, 280, 40, "ソケットとポートの表", "", "pod", { size: 13 });
    d.text(580, 302, "jail の中のプロセスは、こちらだけを見る", { anchor: "start", size: 11.5, color: d.C.muted });

    // veth
    d.arrow(400, 80, 580, 80, "", { color: "ok" });
    d.text(490, 68, "veth", { size: 12.5, bold: true, color: d.C.ok });
    d.text(490, 104, "(仮想のケーブル)", { size: 11.5, color: d.C.ok });

    // ファイルシステム
    d.box(20, 360, 860, 60, "", "", "svc");
    d.text(40, 384, "ファイルシステム (network namespace では分かれない)", { anchor: "start", size: 13, bold: true });
    d.text(40, 406, "/run/systemd/resolve/io.systemd.Resolve などの unix socket", { anchor: "start", size: 12, mono: true, color: d.C.muted });
    d.arrow(845, 275, 845, 360, "", { color: "svc", dashed: true });
    d.arrow(380, 360, 380, 275, "", { color: "svc", dashed: true });
    d.text(835, 342, "jail からもパスで開ける", { anchor: "end", size: 11.5, color: d.C.svc, bold: true });
    d.text(390, 342, "ホストのサービスが待っている", { anchor: "start", size: 11.5, color: d.C.svc, bold: true });
  }
});
