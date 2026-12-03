// size: 900x520
// ハンズオンの完成形。ノード間の状態のやり取りは kube-apiserver を介し、Pod 間通信は Flannel が担う
Fig.define({
  w: 900,
  h: 520,
  draw: function (d) {
    var C = d.C;
    d.group(10, 10, 880, 500, "Mac (Apple Silicon)", "muted", true);

    d.group(25, 40, 850, 200, "VM lima-cp1 (コントロールプレーン) 192.168.104.1", "plat");
    d.box(45, 75, 150, 55, "etcd", "クラスタの状態", "plat");
    d.box(325, 75, 250, 55, "kube-apiserver", ":6443", "plat");
    d.box(690, 70, 170, 65, "", "", "plat");
    d.lines(775, 97, ["kube-scheduler", "controller-manager"], { size: 13, bold: true, lh: 20 });
    d.box(650, 170, 210, 55, "kubelet", "containerd / Flannel も動く", "svc");
    d.arrow(323, 102, 198, 102, "読み書き");
    d.arrow(688, 102, 579, 102, "watch / 更新");
    d.arrow(648, 195, 540, 134, "watch / 報告", { dx: 2, dy: 52 });

    d.group(25, 300, 380, 175, "VM lima-w1 192.168.104.3", "ok");
    d.group(495, 300, 380, 175, "", "ok");
    d.text(865, 318, "VM lima-w2 192.168.104.4", { anchor: "end", size: 12.5, color: C.ok, bold: true });
    d.box(240, 335, 145, 48, "kubelet", "", "svc");
    d.box(45, 335, 130, 48, "containerd", "", "svc");
    d.box(240, 415, 145, 44, "Flannel", "", "pod");
    d.box(515, 335, 145, 48, "kubelet", "", "svc");
    d.box(725, 335, 130, 48, "containerd", "", "svc");
    d.box(515, 415, 145, 44, "Flannel", "", "pod");
    d.arrow(238, 359, 179, 359, "CRI");
    d.arrow(662, 359, 721, 359, "CRI");

    d.arrow(315, 333, 385, 134, "watch / 報告", { dx: -52, dy: 38 });
    d.arrow(585, 333, 515, 134, "watch / 報告", { dx: 52, dy: 38 });

    d.arrow(450, 437, 389, 437, "", { color: "pod" });
    d.arrow(450, 437, 511, 437, "", { color: "pod" });
    d.text(450, 498, "Pod 間通信: Flannel の VXLAN (lima-cp1 を含む全ノード間)", { size: 12.5, color: C.pod });
  }
});
