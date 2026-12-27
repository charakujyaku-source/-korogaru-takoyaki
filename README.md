# たこやき坂道ラン

WebGL 2 対応ブラウザで遊べる成長ゲームの試作版です。[ゲームを開く](https://charakujyaku-source.github.io/-korogaru-takoyaki/)

緑の「＋」を取り込み、赤い「！」を避けます。コーンや赤い対象に当たると HP が1減り、0で終了です。商店街を抜けた後は各ステージの序盤で直前のアイテムを4個集めると、赤い対象が緑に変わります。

| ステージ | 序盤に集めるもの | 取り込み可能なサイズ | 次に集めるもの | 到達サイズ |
|---|---|---|---|---|
| 商店街 | — | 1倍 | 小麦粉8袋 | 5倍 |
| 住宅街 | 小麦粉4袋 | 7倍 | 家8軒 | 31倍 |
| 大都市 | 家4軒 | 43倍 | ビル8棟 | 187倍 |
| 地球上 | ビル4棟 | 259倍 | 山9個 | 1,159倍 |
| 宇宙 | 山4個 | 1,559倍 | 惑星10個 | 11,559倍 |

商店街では5倍になったら左右どちらかの端でガードレールを突破します。宇宙で最後の惑星を取り込むとブラックホールが誕生します。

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
