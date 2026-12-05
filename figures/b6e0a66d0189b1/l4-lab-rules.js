// size: 900x600
// L4 の実験: r1 にポートで書くルールと、状態で書くルール。それぞれ何が通り、何が止まるか
Fig.define({
  w: 900, h: 600,
  draw: function (d) {
    // 構成
    d.box(20, 40, 150, 60, "pc-a", "10.0.1.5", "pod");
    d.box(360, 30, 180, 80, "r1", "iptables で判断", "svc");
    d.group(650, 15, 235, 110, "srv-x (203.0.113.10)", "muted", false);
    d.box(665, 50, 100, 56, "HTTP", "80 番", "ok", { size: 14 });
    d.box(775, 50, 100, 56, "HTTP", "8080 番", "ok", { size: 14 });
    d.arrow(170, 70, 360, 70, "", { color: "ok" });
    d.arrow(540, 70, 650, 70, "", { color: "ok" });

    function result(x, y, label, ok, note) {
      d.text(x, y, label, { anchor: "start", size: 13 });
      d.text(x + 330, y, ok ? "通る" : "止まる", { anchor: "end", size: 13, bold: true, color: ok ? d.C.ok : d.C.warn });
      if (note) d.text(x, y + 18, note, { anchor: "start", size: 11.5, color: d.C.warn, bold: true });
    }
    function rule(x, y, ja, code) {
      d.text(x, y, ja, { anchor: "start", size: 13, bold: true });
      d.text(x + 8, y + 18, code, { anchor: "start", size: 11, mono: true, color: d.C.muted });
    }

    // ① ポートで落とす
    d.group(15, 160, 420, 420, "① ポートで落とす", "svc", false);
    rule(35, 205, "TCP の宛先 80 番を落とす", "-p tcp --dport 80 -j DROP");
    d.text(35, 265, "pc-a から送ると", { anchor: "start", size: 12, color: d.C.muted });
    result(35, 292, "ping", true);
    result(35, 322, "HTTP (80 番)", false);
    result(35, 352, "HTTP (8080 番)", true, "同じ HTTP でも、ポートを変えれば通る");
    d.lines(35, 430, [
      "r1 が見ているのは「TCP で、宛先が 80 番か」だけ。",
      "中身が HTTP かどうかは見ていない。",
      "ping (ICMP) にはポートがないので、",
      "このルールには一致しない"
    ], { anchor: "start", size: 12.5, color: d.C.svc, lh: 22 });

    // ② ステートフルにする
    d.group(465, 160, 420, 420, "② 状態を見て、許可したものだけ通す", "plat", false);
    rule(485, 205, "既定ではすべて落とす", "-P FORWARD DROP");
    rule(485, 250, "確立済みの接続の続きは通す", "-m conntrack --ctstate ESTABLISHED,RELATED");
    rule(485, 295, "pc-a から TCP 80 番への新しい接続は通す", "-s 10.0.1.5 -p tcp --dport 80");
    d.text(493, 331, "-m conntrack --ctstate NEW", { anchor: "start", size: 11, mono: true, color: d.C.muted });
    d.text(485, 390, "送ると", { anchor: "start", size: 12, color: d.C.muted });
    result(485, 417, "pc-a → HTTP (80 番)", true);
    result(485, 447, "その返事 (確立済み)", true);
    result(485, 477, "pc-a → HTTP (8080 番)", false);
    result(485, 507, "pc-a → ping", false);
    result(485, 537, "srv-x → pc-a の ping", false, "返事は通すが、srv-x から始めた通信は止める");
  }
});
