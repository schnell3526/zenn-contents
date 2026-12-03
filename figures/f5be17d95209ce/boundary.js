// size: 900x470
// K8s 本体と、接点 (インターフェース) の先にある外の部品
Fig.define({
  w: 900,
  h: 470,
  draw: function (d) {
    var C = d.C;
    d.group(15, 15, 870, 155, "K8s 本体 (実装)", "plat");
    d.box(25, 48, 90, 44, "kubectl", "", "plat", { size: 13.5 });
    d.box(165, 48, 230, 44, "kube-apiserver", "", "plat");
    d.box(450, 48, 150, 44, "kube-scheduler", "", "plat", { size: 13.5 });
    d.box(630, 48, 240, 44, "kube-controller-manager", "", "plat", { size: 13.5 });
    d.box(310, 110, 425, 44, "kubelet", "", "plat");
    d.box(760, 110, 110, 44, "kube-proxy", "", "plat", { size: 13.5 });
    d.arrow(117, 70, 162, 70, "");

    var xs = [20, 165, 310, 455, 600, 745], w = 135;
    d.text(880, 197, "接点 (K8s との境界)", { anchor: "end", size: 12.5, color: C.warn, bold: true });
    [["Ingress", "Gateway API"], ["cloud-controller-", "manager"], ["Device Plugin", "DRA"], ["CSI", ""], ["CRI", ""], ["CNI", ""]].forEach(function (t, i) {
      d.box(xs[i], 235, w, 52, "", "", "warn");
      if (t[1]) d.lines(xs[i] + w / 2, 257, t, { size: 13, bold: true, lh: 18 });
      else d.text(xs[i] + w / 2, 266, t[0], { size: 15, bold: true });
    });

    [["ingress-nginx", "Envoy Gateway", "Istio"], ["各クラウドの", "実装"], ["NVIDIA の", "device plugin", "DRA driver"],
     ["クラウドの", "CSI ドライバー", "Ceph"], ["containerd", "CRI-O"], ["Cilium", "Calico", "Flannel"]].forEach(function (t, i) {
      d.box(xs[i], 350, w, 82, "", "", "ok");
      d.lines(xs[i] + w / 2, 391 - (t.length - 1) * 10, t, { size: 13, lh: 21 });
    });
    d.text(880, 456, "外の部品 (差し替えられる)", { anchor: "end", size: 12.5, color: C.ok, bold: true });

    // API を watch する側
    d.line(87, 348, 87, 289, "fg");
    d.arrow(87, 233, 200, 95, "watch", { dashed: true, dx: -52, dy: 31 });
    d.line(232, 348, 232, 289, "fg");
    d.arrow(232, 233, 265, 95, "watch", { dashed: true, dx: 26, dy: 26 });
    // kubelet から呼ぶ側
    [377, 522, 667].forEach(function (x) {
      d.arrow(x, 156, x, 232, "呼ぶ", { dx: 20, dy: 8 });
      d.arrow(x, 289, x, 347, "");
    });
    // CNI はコンテナランタイムが呼ぶ
    d.arrow(718, 348, 775, 290, "呼ぶ", { color: "pod", dx: 26, dy: 14 });
    d.arrow(830, 289, 830, 347, "", { color: "pod" });
  }
});
