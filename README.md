# たこやき坂道ラン

WebGL 2 対応ブラウザで遊べる成長ゲームの試作版です。[ゲームを開く](https://charakujyaku-source.github.io/-korogaru-takoyaki/)

1. 商店街でコーンを避け、小麦粉を4袋集めます。HPが0になると終了です。
2. 3倍に育ったら左右どちらかの端まで移動し、金色のガードレールを突破します。
3. 住宅街で赤い屋根の家を5軒、大都市で光るビルを5棟取り込みます。
4. 宇宙で輪のある惑星を6個取り込むとブラックホールが誕生します。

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
