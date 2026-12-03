// size: 900x430
// kubeadm と k3s の違いはコントロールプレーンの置き場所 (赤)
Fig.define({
  w: 900,
  h: 430,
  draw: function (d) {
    var C = d.C;
    d.group(10, 10, 430, 380, "kubeadm のノード", "plat");
    d.group(460, 10, 430, 380, "k3s のサーバーノード", "ok");

    d.box(150, 48, 150, 46, "systemd", "", "plat");
    d.box(150, 145, 150, 46, "kubelet", "", "svc");
    d.arrow(225, 96, 225, 142, "起動", { dx: 24, dy: 2 });

    d.box(22, 265, 185, 70, "manifest ファイル", "/etc/kubernetes/manifests", "warn");
    d.box(245, 250, 183, 128, "", "", "warn");
    d.text(336, 272, "static Pod", { bold: true, size: 14 });
    d.lines(336, 296, ["kube-apiserver", "kube-scheduler", "controller-manager", "etcd"], { size: 12.5, lh: 21 });
    d.arrow(175, 193, 110, 262, "読む", { dx: -24, dy: -4 });
    d.arrow(275, 193, 330, 247, "containerd で起動", { dx: 62, dy: -6 });

    d.box(600, 48, 150, 46, "systemd", "", "plat");
    d.arrow(675, 96, 675, 142, "起動", { dx: 24, dy: 2 });
    d.group(478, 145, 394, 232, "k3s server (1 つのプロセス)", "warn");
    d.box(492, 178, 178, 44, "kube-scheduler", "", "warn");
    d.box(682, 178, 178, 44, "controller-manager", "", "warn", { size: 13.5 });
    d.box(575, 249, 200, 44, "kube-apiserver", "", "warn");
    d.box(492, 320, 178, 44, "kubelet", "", "svc");
    d.box(682, 320, 178, 44, "kine + SQLite", "", "plat", { size: 14 });
    d.arrow(590, 224, 625, 247, "");
    d.arrow(760, 224, 725, 247, "");
    d.arrow(590, 318, 625, 296, "");
    d.arrow(725, 295, 760, 318, "読み書き", { dx: 70, dy: 0 });

    d.text(450, 418, "赤: コントロールプレーンの置き場所", { size: 13, color: C.warn, bold: true });
  }
});
