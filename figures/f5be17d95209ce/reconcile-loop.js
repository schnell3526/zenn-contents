// size: 900x530
// Deployment と ReplicaSet は kube-apiserver 上の設定で、実体になるのは kubelet がコンテナを動かしたとき
Fig.define({
  w: 900,
  h: 530,
  draw: function (d) {
    var C = d.C;
    d.box(30, 20, 130, 46, "kubectl", "", "plat");
    d.arrow(95, 68, 95, 138, "① 作る", { dx: 34, dy: -8 });

    d.group(15, 100, 870, 125, "", "plat", true);
    d.text(875, 118, "kube-apiserver 上のオブジェクト (保存先は etcd)", { anchor: "end", size: 12.5, color: C.plat, bold: true });
    d.box(30, 140, 190, 62, "Deployment", "web (replicas: 3)", "plat");
    d.box(335, 140, 190, 62, "ReplicaSet", "web-5fc9f4bf66", "plat");
    d.box(665, 140, 200, 62, "Pod × 3", "web-5fc9f4bf66-…", "plat");
    d.arrow(222, 171, 332, 171, "所有", { color: "ok" });
    d.arrow(527, 171, 662, 171, "所有", { color: "ok" });

    d.group(15, 270, 565, 105, "", "muted", true);
    d.text(25, 366, "kube-controller-manager", { anchor: "start", size: 12, color: C.muted, bold: true });
    d.box(70, 288, 195, 55, "Deployment", "controller", "svc");
    d.box(350, 288, 195, 55, "ReplicaSet", "controller", "svc");
    d.box(595, 288, 135, 55, "kube-", "scheduler", "svc");
    d.box(755, 288, 120, 55, "kubelet", "各ワーカー", "svc");

    d.arrow(110, 286, 100, 205, "watch", { dashed: true, dx: -24, dy: 14 });
    d.arrow(225, 286, 360, 205, "② 作る", { dx: -32, dy: -4 });
    d.arrow(390, 286, 405, 205, "watch", { dashed: true, dx: -26, dy: 14 });
    d.arrow(505, 286, 680, 205, "③ 作る", { dx: -34, dy: -4 });
    d.arrow(670, 286, 735, 205, "④ 配置先を書く", { dx: -78, dy: 19 });
    d.arrow(820, 286, 805, 205, "watch", { dashed: true, dx: 28, dy: 14 });

    d.box(755, 405, 120, 50, "containerd", "", "pod");
    d.arrow(815, 345, 815, 403, "⑤ CRI", { dx: -30, dy: 4 });
    d.box(460, 400, 200, 60, "コンテナ × 3", "ここで初めて実体になる", "ok");
    d.arrow(753, 430, 663, 430, "起動");

    d.arrow(30, 492, 80, 492, "");
    d.text(88, 496, "書く / 呼ぶ", { anchor: "start", size: 12 });
    d.arrow(200, 492, 250, 492, "", { dashed: true });
    d.text(258, 496, "watch (常時)", { anchor: "start", size: 12 });
    d.arrow(380, 492, 430, 492, "", { color: "ok" });
    d.text(438, 496, "所有 (ownerReference)", { anchor: "start", size: 12, color: C.ok });
    d.text(450, 520, "番号は典型的な 1 回分の流れ。各コンポーネントは kube-apiserver の状態を見て独立に reconcile する", { size: 11.5, color: C.muted });
  }
});
