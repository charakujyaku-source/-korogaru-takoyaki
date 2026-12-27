# たこやき坂道ラン

WebGL 2 対応ブラウザで遊べる成長ゲームの試作版です。[ゲームを開く](https://charakujyaku-source.github.io/-korogaru-takoyaki/)

高速道路で小麦粉を集め、自分より小さなたこ焼きを吸収します。相手の倍率は緑なら勝ち、赤なら負け、同じ大きさなら引き分けです。勝者は敗者のサイズをすべて吸収します。石に当たるとサイズが10%、コーンや赤い「！」の取り込み対象に当たると20%減ります。0.5倍以下になると崩壊してゲームオーバーです。

左下の成分ゲージは小麦粉90%とソース10%で始まり、吸収したものの種類とサイズに応じて変化します。

| ステージ | 序盤に集めるもの | 取り込み可能なサイズ | 次に集めるもの | 到達サイズ |
|---|---|---|---|---|
| 高速道路 | — | 開始時から | 小麦粉・小さいたこ焼き | 5倍 |
| 住宅街 | 小麦粉 | 7倍 | 家 | 31倍 |
| 大都市 | 家 | 43倍 | ビル | 187倍 |
| 地球上 | ビル | 259倍 | 山 | 1,159倍 |
| 宇宙 | 山 | 1,559倍 | 惑星 | 11,559倍 |

高速道路で5倍以上になったら左右どちらかの端でガードレールを突破します。以降はサイズが上がると赤い対象が緑の「＋」に変わります。宇宙の目標サイズに到達するとブラックホールが誕生します。

- スタートボタンまたは Space で開始
- 左右矢印、A / D、画面の左右の長押しで移動
- Esc、P、停止ボタンで一時停止。再開は Esc、P または再開ボタン

## 開発

Node.js 24 と npm を使用。プロジェクト直下で npm ci、npm run dev の順に実行し、表示された /-korogaru-takoyaki/ を開きます。
npm run typecheck で型検査、npm run test で Node.js のテストを実行。npm run build で dist を作成し、npm run preview で本番用の出力を確認できます。

## 公開

GitHub に Public の -korogaru-takoyaki を作成し、既定ブランチを main にします。Settings → Pages → Build and deployment → Source で GitHub Actions を選びます。
main に push すると .github/workflows/deploy.yml が型検査、テスト、ビルド後に dist を公開します。初回設定後の再実行は Actions → Pages → Run workflow から行えます。
公開先は https://charakujyaku-source.github.io/-korogaru-takoyaki/ です。

プロジェクトのライセンスは未決定です。
