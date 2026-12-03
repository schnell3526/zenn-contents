/* ハンズオンの各ステップ終了時点の状態を、同じ配置で描く。step-*.js は Steps.define(n) を呼ぶだけ。
 * 橙 = このステップで増えた・変わった / 灰 = 前のステップから変化なし / 赤の破線 = 待ち・未起動 */
(function () {
  var TITLES = ["VM の作成", "全ノード共通の準備", "コントロールプレーンの初期化",
    "CNI の導入", "ワーカーノードの参加", "Pod、Service、DNS の疎通確認"];

  function draw(d, n) {
    var C = d.C;
    // since: 現れたステップ。changed: 状態が変わったステップ
    function tone(since, changed) { return n === since || n === changed ? "svc" : "muted"; }
    function item(x, y, w, h, title, sub, since, changed) {
      if (n < since) return;
      d.box(x, y, w, h, title, sub, tone(since, changed), { size: 13 });
    }
    function waiting(x, y, w, h, title, sub) {
      d.group(x, y, w, h, "", "warn", true);
      d.text(x + w / 2, y + h / 2 - 3, title, { size: 13, bold: true });
      d.text(x + w / 2, y + h / 2 + 15, sub, { size: 11.5, color: C.warn });
    }

    d.text(14, 28, "STEP " + n + " / 6　" + TITLES[n - 1], { anchor: "start", size: 18, bold: true });
    d.box(560, 14, 18, 18, "", "", "svc");
    d.text(586, 28, "今回の変化", { anchor: "start", size: 12 });
    d.box(668, 14, 18, 18, "", "", "muted");
    d.text(694, 28, "変化なし", { anchor: "start", size: 12 });
    d.group(764, 14, 18, 18, "", "warn", true);
    d.text(790, 28, "待ち", { anchor: "start", size: 12 });

    var nodes = [
      { name: "lima-cp1", role: "コントロールプレーン", x: 12, w: 396, cp: true },
      { name: "lima-w1", role: "ワーカー", x: 418, w: 230 },
      { name: "lima-w2", role: "ワーカー", x: 658, w: 230 }
    ];

    nodes.forEach(function (node) {
      var x = node.x, w = node.w, cp = node.cp;
      var joinedAt = cp ? 3 : 5;
      d.group(x, 46, w, 566, "", "plat");
      d.text(x + w / 2, 68, node.name + " (" + node.role + ")", { size: 13.5, bold: true, color: C.plat });

      // ノードの状態
      var status, color;
      if (n === 1) { status = "VM が起動しただけ"; color = "muted"; }
      else if (n < joinedAt) { status = n === 2 ? "クラスタはまだ無い" : "未参加"; color = "muted"; }
      else if (cp && n === 3) { status = "NotReady"; color = "warn"; }
      else { status = "Ready"; color = "ok"; }
      d.text(x + w / 2, 91, status, { size: 14, bold: true, color: C[color] });

      // Pod の領域
      if (n >= 3 && cp) {
        d.group(x + 6, 104, w - 12, 138, "static Pod", tone(3), true);
        item(x + 14, 130, 183, 48, "etcd", "", 3);
        item(x + 203, 130, 179, 48, "kube-apiserver", "", 3);
        item(x + 14, 186, 183, 48, "kube-scheduler", "", 3);
        item(x + 203, 186, 179, 48, "controller-manager", "", 3);
      }
      if (cp) {
        item(x + 10, 254, 120, 48, "kube-proxy", "", 3);
        item(x + 138, 254, 120, 48, "Flannel", "", 4);
        item(x + 266, 254, 120, 48, "CoreDNS ×2", "", 4);
      } else {
        item(x + 8, 254, 103, 48, "kube-proxy", "", 5);
        item(x + 119, 254, 103, 48, "Flannel", "", 5);
      }

      // VM 上で直接動くもの
      d.group(x + 6, 390, w - 12, 0.5, "", "muted", true);
      d.text(x + 12, 407, "Pod ではないもの", { anchor: "start", size: 11, color: C.muted });
      var ix = x + 10, iw = w - 20;
      // kubelet の起動の条件は設定があること。init と join はどちらも設定を渡す手段
      if (n >= 2 && n < joinedAt) waiting(ix, 416, iw, 46, "kubelet", "設定が無く再起動を繰り返す");
      else if (n >= joinedAt) item(ix, 416, iw, 46, "kubelet", (cp ? "init" : "join") + " で設定を得て起動", joinedAt);
      item(ix, 468, iw, 40, "containerd", "", 2);

      if (cp) {
        item(ix, 514, 184, 46, "/etc/kubernetes", "証明書 / kubeconfig / manifests", 3);
        item(ix + 192, 514, 184, 46, "CNI プラグイン", n >= 4 ? "標準 + Flannel の設定" : "標準のみ (設定なし)", 2, 4);
      } else {
        item(ix, 514, iw, 46, "CNI プラグイン", n >= 5 ? "標準 + Flannel の設定" : "標準のみ (設定なし)", 2, 5);
        if (n >= 5) d.text(x + w / 2, 376, n === 5 ? "kubelet.conf を取得して参加" : "", { size: 11.5, color: C.svc });
      }
      item(ix, 564, iw, 44, "Ubuntu 26.04", n === 1 ? "" : "OS 設定 / kubeadm など", 1, 2);
    });

    if (n === 3 || n === 4) {
      d.text(210, 330, "static Pod は kubelet が manifests から起動", { size: 11.5, color: C.muted });
    }

    if (n === 6) {
      item(426, 312, 101, 70, "web", "10.244.1.2", 6);
      item(541, 312, 99, 70, "curl-w1", "確認用", 6);
      item(668, 308, 210, 36, "web　10.244.2.2", "", 6);
      item(668, 350, 210, 36, "web　10.244.2.3", "", 6);
      d.arrow(540, 347, 529, 347, "", { color: "pod" });
      d.arrow(642, 335, 666, 326, "", { color: "pod" });
      d.arrow(642, 358, 666, 368, "", { color: "pod" });
    }

    var notes = [
      ["VM 同士は user-v2 ネットワークで通信できる", "K8s の部品はまだ何も入っていない"],
      ["3 台に同じ prep.sh を実行する", "kubelet は kubeadm init / join が設定を作るまで再起動を繰り返す (正常)"],
      ["配置待ち: CoreDNS ×2 (Pending)", "CNI が無いので、lima-cp1 は NotReady のまま"],
      ["Flannel (DaemonSet) が入り、lima-cp1 が Ready になる", "配置待ちだった CoreDNS が Running になる"],
      ["DaemonSet の kube-proxy と Flannel は、参加したノードにも自動で配置される", "ノード間の Pod 通信は Flannel の VXLAN が担う"],
      ["紫の矢印: curl-w1 から各 web Pod の IP へ直接アクセス (すべて 200)", "Service web の名前解決は CoreDNS、転送は kube-proxy が担う"]
    ][n - 1];
    if (n === 3) d.group(12, 622, 876, 54, "", "warn", true);
    else d.group(12, 622, 876, 54, "", "muted");
    d.lines(450, 645, notes, { size: 13, lh: 21 });
  }

  window.Steps = {
    define: function (n) {
      Fig.define({ w: 900, h: 690, draw: function (d) { draw(d, n); } });
    }
  };
})();
