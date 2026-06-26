# 📘 カレンダーLINE Bot セットアップ手順書（超ていねい版）

このボットを、自分専用に動かすまでの手順を、**画面のどこを押すか・何を入力するか**まで書いています。
上から順番にやれば完成します。**所要時間：だいたい1〜2時間／費用：0円**。

> 💡 Claude Code を持っている人は、このフォルダの `CLAUDE.md` を読ませて「導いて」と言えば、Claude Codeが横について案内してくれます。1人で不安なときはそちらが楽です。

---

## 🎬 完成すると、こうなります

- LINEに **「明日 10時 打ち合わせ」** と送る → Googleカレンダーに自動で登録 → `✅ 予定を追加しました！`
- LINEに **「今日の予定」** と送る → 今日の予定が一覧で返信される
- **毎朝6時**、その日の予定が自動でLINEに届く

---

## 🧰 STEP 1. 必要なものをそろえる

次の5つの無料アカウントを使います。まだ無ければ作っておきます（メールアドレスがあればOK）。

1. **LINEアカウント**（普段使っているLINE）
2. **Googleアカウント**（カレンダーを使うもの）
3. **GitHubアカウント** … https://github.com で無料登録
4. **Renderアカウント** … https://render.com で無料登録（GitHubでログインが楽）
5. **cron-job.orgアカウント** … https://cron-job.org で無料登録

また、自分のパソコンに **Node.js（ノードジェイエス＝このプログラムを動かす土台）** を入れておきます。
→ https://nodejs.org の「LTS」版をダウンロードしてインストール。

> ✅ 確認：パソコンのターミナル（Macは「ターミナル」、Windowsは「コマンドプロンプト」）で `node -v` と打ってバージョン番号（例 `v20.11.0`）が出ればOK。

---

## 💬 STEP 2. LINEの準備（鍵を2つ取得する）

LINEのボットを作って、`チャネルシークレット` と `チャネルアクセストークン` という2つの鍵を手に入れます。

### 2-1. LINE Developers にログイン
1. https://developers.line.biz/ja/ を開く
2. 右上の **「コンソールにログイン」** → 自分のLINEアカウントでログイン

### 2-2. プロバイダーを作る
1. **「Create a new provider（プロバイダー作成）」** を押す
2. 名前（例：`自分の名前` や `MyBot`）を入れて **Create**
   - ※プロバイダー＝アプリのまとまりの名前。何でもOK

### 2-3. Messaging APIチャネルを作る
1. **「Create a Messaging API channel」** を押す
   - もし「LINE公式アカウントを作ってください」と出たら、案内に従って公式アカウントを作成 → そのままMessaging APIが使えるようになります
2. 必要事項を入力：
   - チャネル名（例：`カレンダー秘書`）← これがLINEで表示される名前
   - チャネル説明（例：`予定管理ボット`）
   - 業種（適当な近いものでOK）
3. 利用規約に同意して **作成**

### 2-4. 鍵その1：チャネルシークレットをコピー
1. 作ったチャネルを開く → **「Basic settings（チャネル基本設定）」** タブ
2. **「Channel secret（チャネルシークレット）」** の文字列をコピー
   - 📝 メモ：これが `LINE_CHANNEL_SECRET` になります

### 2-5. 鍵その2：チャネルアクセストークンを発行
1. **「Messaging API settings（Messaging API設定）」** タブを開く
2. 下のほうの **「Channel access token（チャネルアクセストークン）」** で **「Issue（発行）」** を押す
3. 出てきた長い文字列をコピー
   - 📝 メモ：これが `LINE_CHANNEL_ACCESS_TOKEN` になります

### 2-6. 自動返信をオフにする（だいじ）
1. **「Messaging API settings」** の中の **「LINE Official Account Manager」** のリンクを開く
2. **「応答設定」** で：
   - **応答メッセージ**：オフ（これをオフにしないとBotの返事とダブります）
   - **あいさつメッセージ**：お好みで
   - **Webhook**：オン
3. ※Webhookの宛先URLはあとで（STEP 9）設定します。いまは空のままでOK

> ✅ ここまでで手に入れた鍵：`LINE_CHANNEL_SECRET` と `LINE_CHANNEL_ACCESS_TOKEN`。メモしておきましょう。

---

## 📅 STEP 3. Googleカレンダーの準備（鍵を2つ取得する）

Googleカレンダーをプログラムから操作する許可をもらいます。

### 3-1. Google Cloud にアクセス
1. https://console.cloud.google.com/ を開く（Googleでログイン）
2. 画面上部の **プロジェクト選択** → **「新しいプロジェクト」** → 名前（例：`calendar-line-bot`）を入れて **作成**
3. 作ったプロジェクトが選ばれている状態にする

### 3-2. カレンダーAPIを有効にする
1. 左メニュー **「APIとサービス」→「ライブラリ」**
2. 検索box に **`Google Calendar API`** と入力 → 出てきたものを開く → **「有効にする」**

### 3-3. OAuth同意画面を設定する
1. 左メニュー **「APIとサービス」→「OAuth同意画面」**
2. User Type（対象）：**「外部」** を選んで **作成**
3. アプリ名（例：`calendar-line-bot`）、ユーザーサポートメール、開発者連絡先メールに**自分のGmail**を入れて保存して進む
4. **「テストユーザー」** の画面で **「+ ADD USERS」** を押し、**自分のGmailアドレスを追加**（← これを忘れると後で認証が弾かれます）
5. 保存

### 3-4. 認証情報（鍵）を作る
1. 左メニュー **「APIとサービス」→「認証情報」**
2. **「+ 認証情報を作成」→「OAuth クライアント ID」**
3. アプリケーションの種類：**「ウェブ アプリケーション」**
4. 名前：任意（例：`local`）
5. **「承認済みのリダイレクト URI」** で **「+ URIを追加」** を押し、次を**そのまま正確に**入力：
   ```
   http://localhost:3000/oauth2callback
   ```
6. **作成** を押す
7. 表示される **「クライアント ID」** と **「クライアント シークレット」** をコピー
   - 📝 メモ：これが `GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` になります

> ✅ ここまでで手に入れた鍵：`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET`。

---

## 💻 STEP 4. コードをパソコンに置く

1. このフォルダ（リポジトリ）を自分のパソコンにダウンロードします。
   - GitHubの場合：緑の **「Code」→「Download ZIP」** で落として解凍、または `git clone` する
2. ターミナルでそのフォルダに移動します。例：
   ```bash
   cd ~/Desktop/calendar-line-bot-template
   ```
3. 必要な部品をインストールします（インターネットから自動でそろえます）：
   ```bash
   npm install
   ```
   - エラーなく終われば成功（`node_modules` フォルダができます）

---

## 🔐 STEP 5. 設定ファイル（.env）を作る

集めた鍵を、`.env` というファイルにまとめます。

1. フォルダの中の **`.env.example`** をコピーして、名前を **`.env`** に変える
   - ターミナルなら：
     ```bash
     cp .env.example .env
     ```
2. `.env` をテキストエディタで開き、次のように自分の値に書き換える：
   ```
   LINE_CHANNEL_SECRET=（STEP2-4でコピーした値）
   LINE_CHANNEL_ACCESS_TOKEN=（STEP2-5でコピーした値）
   LINE_USER_ID=
   GOOGLE_CLIENT_ID=（STEP3-4でコピーした値）
   GOOGLE_CLIENT_SECRET=（STEP3-4でコピーした値）
   GOOGLE_REFRESH_TOKEN=
   CRON_SECRET=自分で決めた合言葉（例 myCal2026）
   RENDER_URL=
   PORT=3000
   ```
   - `LINE_USER_ID` と `GOOGLE_REFRESH_TOKEN` と `RENDER_URL` は**今は空のまま**でOK（あとで埋まります）
   - `CRON_SECRET` は他人に推測されにくい好きな文字列を自分で決めます

> ⚠️ `.env` は**あなただけの鍵束**です。他人に渡さない・GitHubに上げないこと（このテンプレは自動で除外する設定済み）。

---

## 🔓 STEP 6. Googleカレンダー連携を許可する

`GOOGLE_REFRESH_TOKEN`（カレンダーを操作する許可証）を取得します。1回だけの作業です。

1. ターミナルで次を実行：
   ```bash
   npm run setup
   ```
2. 自動でブラウザが開く（開かなければ表示されたURLをコピーしてブラウザで開く）
3. **自分のGoogleアカウントを選ぶ**
4. 「このアプリはGoogleで確認されていません」と出たら → **「詳細」→「（アプリ名）に移動」** → 許可して進む
   - ※STEP3-3で自分をテストユーザーに入れていれば進めます
5. カレンダーへのアクセスを **許可**
6. ターミナルに **「認証成功！」** と出れば完了。`.env` の `GOOGLE_REFRESH_TOKEN` が自動で埋まります

---

## 🧪 STEP 7. パソコンで動作テスト

1. ターミナルで起動：
   ```bash
   npm start
   ```
2. `Server running on port 3000` と出ればOK（このウィンドウは開いたままにします）
3. ブラウザで http://localhost:3000 を開いて `Calendar LINE Bot is running!` と出れば成功
4. 確認できたら、ターミナルで `Ctrl + C` を押して一旦止めます

> この時点では「自分のパソコンの中だけ」で動いている状態。次にインターネット上（Render）に置いて、24時間動くようにします。

---

## ☁️ STEP 8. Renderにデプロイ（インターネット上で動かす）

### 8-1. コードを自分のGitHubに置く
Renderは「GitHubにあるコード」を動かします。まず自分のGitHubにこのコードを置きます。
- いちばん簡単：このリポジトリのページで **「Fork（フォーク＝自分のコピーを作る）」** を押す
- もしくは、自分で新しいリポジトリを作ってコードをアップする
  - ※Claude Codeを使っているなら「私のGitHubにこのコードを上げて」と頼めば代行してくれます

### 8-2. Renderで新しいサービスを作る
1. https://dashboard.render.com/ を開く
2. **「New +」→「Web Service」**
3. さっきの自分のGitHubリポジトリを選んで **Connect**
4. 設定：
   - **Name**：好きな名前（これがURLになる。例 `my-calendar-bot`）
   - **Region**：Singapore など近いところ
   - **Build Command**：`npm install`
   - **Start Command**：`node server.js`
   - **Instance Type**：**Free（無料）**
5. **「Environment Variables（環境変数）」** で、`.env` に書いた値を**1つずつ全部**登録する：
   - `LINE_CHANNEL_SECRET`
   - `LINE_CHANNEL_ACCESS_TOKEN`
   - `LINE_USER_ID`（空でOK）
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REFRESH_TOKEN`（← STEP6で取れた値も忘れず入れる）
   - `CRON_SECRET`
   - `PORT` … `3000`
   - ※ `RENDER_URL` はまだ。URLが決まってから（8-4）
6. **「Create Web Service」** を押すとデプロイ開始。数分待つ

### 8-3. アプリのURLを確認
- デプロイが終わると、画面上部に **`https://〇〇〇.onrender.com`** というURLが出ます。これをコピー（📝メモ）。
- ブラウザで開いて `Calendar LINE Bot is running!` が出れば成功

### 8-4. RENDER_URL を登録（スリープ防止）
1. Renderの **「Environment」** に戻り、`RENDER_URL` を追加して、8-3のURL（`https://〇〇〇.onrender.com`）を入れて保存
2. 自動で再デプロイされます

---

## 🔗 STEP 9. LINEとRenderをつなぐ（Webhook設定）

1. LINE Developers の自分のチャネル → **「Messaging API settings」** タブ
2. **「Webhook URL」** に、RenderのURLの**末尾に `/webhook` を付けたもの**を入力：
   ```
   https://〇〇〇.onrender.com/webhook
   ```
3. **「Update」** → **「Verify（検証）」** を押して `Success` が出ればOK
4. **「Use webhook（Webhookの利用）」** を **オン** にする

> ✅ これでLINE → Render がつながりました。
> 自分のLINEで、作ったBotを**友だち追加**してください（チャネルのQRコードから）。

---

## ⏰ STEP 10. 毎朝6時の自動通知を設定（cron-job.org）

毎朝、決まった時刻にRenderの `/daily-report` を叩いてもらう設定です。

1. https://cron-job.org/ にログイン
2. 右上 **アカウント設定 → タイムゾーンを「Asia/Tokyo」** にする（重要：時差ズレ防止）
3. **「Create cronjob（ジョブ作成）」**
4. 設定：
   - **Title**：`毎朝の予定通知`
   - **URL**：
     ```
     https://〇〇〇.onrender.com/daily-report?secret=（あなたのCRON_SECRET）
     ```
     ※ `（あなたのCRON_SECRET）` はSTEP5で決めた合言葉に置き換える
   - **Schedule**：**毎日 06:00**（Every day / 6時 0分）
5. **保存** → 一覧で有効（ON）になっていることを確認

> 💡 テスト：cron-job.orgの作ったジョブで **「Run now（今すぐ実行）」** を押すと、すぐにLINEへ今日の予定が届くか試せます。

---

## 🎉 STEP 11. 完成！使い方

LINEで、作ったBotにメッセージを送ってみましょう。

| やりたいこと | 送る言葉の例 |
|---|---|
| 予定を追加 | `明日 10時 打ち合わせ` / `4/5 14:00 ミーティング` / `今日 18時から20時 会食` |
| 今日の予定を見る | `今日の予定` |
| 毎朝の通知 | 設定済みなら毎朝6時に自動で届く |

- 「明日」「今日」「明後日」や「4/5」「4月5日」、「14:00」「14時」「午後2時」「18時から21時」など、いろいろな書き方を読み取れます。
- 時間を書かないと「終日の予定」として登録されます。

---

## 🆘 困ったとき（トラブルシューティング）

| 症状 | 確認すること |
|---|---|
| LINEに返事が来ない | ①LINEの「応答メッセージ」をオフにしたか ②WebhookをオンにしてVerifyがSuccessか ③Renderがデプロイ成功しているか（Renderの Logs を見る） |
| 「日付が読み取れませんでした」と返る | 日付の書き方を変える（例 `4/5 14:00 打ち合わせ`）。日付が無いと登録できません |
| カレンダーに入らない | `GOOGLE_REFRESH_TOKEN` がRenderの環境変数に入っているか。STEP6をやり直す |
| 毎朝の通知が来ない | ①cron-job.orgのURLの `secret=` が合っているか ②タイムゾーンがAsia/Tokyoか ③一度BotにLINEで話しかけて `LINE_USER_ID` を覚えさせたか |
| Googleの認証で弾かれる | OAuth同意画面の「テストユーザー」に自分のGmailを追加したか（STEP3-3） |
| しばらくすると反応が遅い | Render無料枠のスリープ。`RENDER_URL` を正しく設定すれば14分ごとに自動で起こします |

---

### 📌 メモ：手に入れる鍵の一覧（最終チェック）

- [ ] `LINE_CHANNEL_SECRET`
- [ ] `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] `GOOGLE_CLIENT_ID`
- [ ] `GOOGLE_CLIENT_SECRET`
- [ ] `GOOGLE_REFRESH_TOKEN`（`npm run setup` で自動）
- [ ] `CRON_SECRET`（自分で決める）
- [ ] `RENDER_URL`（Renderが発行）

全部そろって、Renderの環境変数に入れて、Webhookとcronを設定したら完成です。おつかれさまでした！
