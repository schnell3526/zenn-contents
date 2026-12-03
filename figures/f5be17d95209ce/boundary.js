// size: 1170x470
// K8s 本体と、接点 (インターフェース) の先にある外の部品
Fig.define({
  w: 1170,
  h: 470,
  draw: function (d) {
    var C = d.C;
    d.group(15, 15, 1145, 155, "K8s 本体 (実装)", "plat");
    d.box(25, 48, 90, 44, "kubectl", "", "plat", { size: 13.5 });
    d.box(165, 48, 390, 44, "kube-apiserver", "", "plat");
    d.box(660, 48, 170, 44, "kube-scheduler", "", "plat", { size: 13.5 });
    d.box(880, 48, 270, 44, "kube-controller-manager", "", "plat", { size: 13.5 });
    d.box(590, 110, 425, 44, "kubelet", "", "plat");
    d.box(1040, 110, 110, 44, "kube-proxy", "", "plat", { size: 13.5 });
    d.arrow(117, 70, 162, 70, "");

    var xs = [20, 163, 306, 449, 592, 735, 878, 1021], w = 135;
    d.text(1155, 197, "接点 (K8s との境界)", { anchor: "end", size: 12.5, color: C.warn, bold: true });
    [["Ingress", "Gateway API"], ["cloud-controller-", "manager"], ["DNS ベースの", "サービス検出"], ["etcd API", ""],
     ["Device Plugin", "DRA"], ["CSI", ""], ["CRI", ""], ["CNI", ""]].forEach(function (t, i) {
      d.box(xs[i], 235, w, 52, "", "", "warn");
      if (t[1]) d.lines(xs[i] + w / 2, 257, t, { size: 13, bold: true, lh: 18 });
      else d.text(xs[i] + w / 2, 266, t[0], { size: 15, bold: true });
    });

    [["ingress-nginx", "Envoy Gateway", "Istio"], ["各クラウドの", "実装"], ["CoreDNS"], ["etcd", "kine"],
     ["NVIDIA の", "device plugin", "DRA driver"], ["クラウドの", "CSI ドライバー", "Ceph"], ["containerd", "CRI-O"],
     ["Cilium", "Calico", "Flannel"]].forEach(function (t, i) {
      d.box(xs[i], 350, w, 82, "", "", "ok");
      d.lines(xs[i] + w / 2, 391 - (t.length - 1) * 10, t, { size: 13, lh: 21 });
    });
    d.text(1155, 456, "外の部品 (差し替えられる)", { anchor: "end", size: 12.5, color: C.ok, bold: true });

    // API を watch する側
    [[87, 195, -52], [230, 270, -38], [373, 365, -30]].forEach(function (p) {
      d.line(p[0], 348, p[0], 289, "fg");
      d.arrow(p[0], 233, p[1], 95, "watch", { dashed: true, dx: p[2], dy: 28 });
    });
    // kube-apiserver が読み書きする保存先
    d.arrow(505, 95, 516, 233, "読み書き", { dx: 36, dy: 26 });
    d.arrow(516, 289, 516, 347, "");
    // kubelet から呼ぶ側
    [659, 802, 945].forEach(function (x) {
      d.arrow(x, 156, x, 232, "呼ぶ", { dx: 20, dy: 8 });
      d.arrow(x, 289, x, 347, "");
    });
    // CNI はコンテナランタイムが呼ぶ
    d.arrow(988, 348, 1048, 290, "呼ぶ", { color: "pod", dx: 26, dy: 14 });
    d.arrow(1105, 289, 1105, 347, "", { color: "pod" });
  }
});
