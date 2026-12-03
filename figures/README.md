# 記事の図

描画コードは `figures/<記事の slug>/*.js`、生成した PNG は `images/<記事の slug>/` に置きます。PNG は直接編集せず、`*.js` を直して再生成します。

```bash
./figures/f5be17d95209ce/render.sh          # 全図
./figures/f5be17d95209ce/render.sh <name>   # 指定した図
```

| 図 | 内容 |
| -- | ---- |
| `f5be17d95209ce/reconcile-loop` | Deployment からコンテナが動くまでの reconcile |
| `f5be17d95209ce/boundary` | K8s 本体と外の部品の境界 |
| `f5be17d95209ce/lab-cluster` | ハンズオンで構築するクラスタの構成 |
| `f5be17d95209ce/step1-vm` 〜 `step6-verify` | ハンズオンの各ステップ終了時点の状態 (描画は `_steps.js` にまとめている) |
| `f5be17d95209ce/control-plane-placement` | kubeadm と k3s のコントロールプレーンの置き場所 |
