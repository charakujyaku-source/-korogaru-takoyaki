# たこやき坂道ラン

Three.js で描いた立体的な街の坂道でコーンを避けながら星を集めるブラウザゲーム。下り坂では加速し、上り坂では減速します。WebGL 2 対応ブラウザでログインせずに遊べます。走行1mで1点、星1つで100点。ハートでライフを回復。ライフが尽きたら終了です。

- スタートボタンまたは Space で開始
- 左右矢印、A / D、画面の左右の長押しで移動
- 星4つで Space、B、加速ボタンから無敵ダッシュ
- Esc、P、停止ボタンで一時停止。再開は Esc、P または再開ボタン

## 開発

Node.js 24 と npm を使用。プロジェクト直下で npm ci、npm run dev の順に実行し、表示された /-korogaru-takoyaki/ を開きます。
npm run typecheck で型検査、npm run test で Node.js のテストを実行。npm run build で dist を作成し、npm run preview で本番用の出力を確認できます。

## 公開

GitHub に Public の -korogaru-takoyaki を作成し、既定ブランチを main にします。Settings → Pages → Build and deployment → Source で GitHub Actions を選びます。
main に push すると .github/workflows/deploy.yml が型検査、テスト、ビルド後に dist を公開します。初回設定後の再実行は Actions → Pages → Run workflow から行えます。
公開先は https://charakujyaku-source.github.io/-korogaru-takoyaki/ です。

プロジェクトのライセンスは未決定です。
