# Rice Supporter のAI相談

GitHub Pagesで画面を公開し、別のHTTPSサーバーでOpenAIへのリクエストを処理します。GitHub Pagesで使う `index.html` に記載するのは、公開してよい接続先URLだけです。

## バックエンドを公開する

Node.js 22以上を実行できるホストに `rice-supporter` を配置して `npm start` で起動します。例えばRenderのWeb Serviceを使う場合は、リポジトリを接続し、Root Directoryを `rice-supporter`、Build Commandを `npm install`、Start Commandを `npm start` にします。ホストのHTTPS公開機能を有効にします。 [RenderのWeb Service](https://render.com/docs/web-services)

環境変数はバックエンドの管理画面で設定します。

| 名前 | 設定する値 |
| --- | --- |
| `OPENAI_API_KEY` | OpenAIのプロジェクト用APIキー |
| `APP_ACCESS_CODE` | 下のコマンドで生成した、AI相談を利用する人に別途渡すコード |
| `APP_ALLOWED_ORIGIN` | Pagesのオリジン。公開URLが `https://example.github.io/project/` なら `https://example.github.io` |
| `OPENAI_MODEL` | 省略時は画像入力対応の `gpt-5.4-mini` |

利用コードはOpenAIのAPIキーとは別に生成します。

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

APIキーと利用コードはバックエンドのシークレットに登録し、GitHub・チャット・公開HTMLには記載しないでください。キーを共有してしまった場合は、OpenAIで失効させて新しいキーを発行します。 [OpenAIの認証ガイド](https://developers.openai.com/api/reference/overview#authentication)

## GitHub Pagesを接続する

公開対象の `rice-supporter/index.html` にバックエンドから割り当てられたURLを設定し、既存のPagesの手順で公開します。

```html
<body data-consultation-endpoint="https://your-backend.example/api/consultation">
```

公開ページの「設定」に利用コードを入力すると「カメラ・相談」から質問と写真を送れます。利用コードはページを開いている間だけ保持されます。相談は1回ごとに処理し、送るのはその回の質問と写真です。

## ローカルで起動する

`.env.example` を `.env` にコピーして秘密情報を設定し、`rice-supporter` ディレクトリで `node --env-file=.env server.js` を実行します。ブラウザーでは `http://localhost:3000` を開きます。ローカル版の `data-consultation-endpoint` は空のまま使えます。
