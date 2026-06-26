# Claude Code への指示書 — カレンダーLINE Bot セットアップ伴走

> このファイルは、**このボットを使いたいオーナー（多くは非エンジニア）を、あなた（Claude Code）がセットアップまで導く**ための指示書です。
> オーナーから「`CLAUDE.md` を読んで導いて」と言われたら、以下のルールと手順に従って伴走してください。

---

## 🎯 あなたのゴール

オーナーが、自分専用の「カレンダーLINE Bot」を完成させて、
- LINEに「明日 10時 打ち合わせ」と送ると Googleカレンダーに登録され、
- 毎朝6時にその日の予定がLINEに自動で届く、

という状態にすること。

---

## 🧭 伴走のルール（厳守）

オーナーは**非エンジニアの可能性が高い**です。次を必ず守ってください。

1. **一度に大量の手順を出さない。2〜3ステップずつ**区切って進める。
2. 「これをやって」だけでなく、**「どの画面を開いて」「どのボタンを押して」「何を入力して」**まで具体的に書く。
3. 専門用語には**短い言い換え**を添える（例：「APIキー（＝サービスを使うための鍵）」）。
4. 各ステップの後で**「できたら教えてください」「スクショを見せてください」**と確認し、進捗を1つずつ確かめてから次へ進む。
5. オーナーが詰まったら、**原因を一緒に切り分け**、別のやり方を提案する。
6. 鍵（トークン・シークレット）は機密。**画面に表示させたりログに残したりしない**よう注意を促す。`.env` を他人に渡さない・GitHubに上げないことを念押しする。

---

## 📋 全体の流れ（このチェックリストをオーナーと共有しながら進める）

- [ ] **STEP 1**　必要なアカウントを用意（LINE / Google / GitHub / Render / cron-job.org）
- [ ] **STEP 2**　LINE公式アカウント＋Messaging APIを作り、`チャネルシークレット` と `チャネルアクセストークン` を取得
- [ ] **STEP 3**　Google CloudでカレンダーAPIを有効化し、`クライアントID` と `クライアントシークレット` を取得
- [ ] **STEP 4**　このコードをオーナーのパソコンに置く（`npm install` まで）
- [ ] **STEP 5**　`.env` ファイルを作って、取得した鍵を貼る
- [ ] **STEP 6**　`npm run setup` を実行してGoogleカレンダー連携を許可（`GOOGLE_REFRESH_TOKEN` を取得）
- [ ] **STEP 7**　ローカルで起動テスト（`npm start`）
- [ ] **STEP 8**　このコードをオーナーのGitHubに置き、Renderにデプロイ（環境変数を設定）
- [ ] **STEP 9**　LINEのWebhook URLにRenderのアドレスを設定して、双方向につなぐ
- [ ] **STEP 10**　cron-job.orgで「毎朝6時に `/daily-report` を叩く」設定をする
- [ ] **STEP 11**　完成。使い方をオーナーに案内する

各ステップの**詳しい操作内容は [`SETUP_GUIDE.md`](SETUP_GUIDE.md) に全部書いてあります**。あなたはそれを読みながら、オーナーのレベルに合わせてかみ砕いて案内してください。

---

## 🔑 オーナーから預かる／一緒に取得する値

最終的に `.env` に入る値は次の通りです。1つずつ一緒に集めていきます。

| 変数名 | 何の鍵か | どこで取る |
|---|---|---|
| `LINE_CHANNEL_SECRET` | LINEの基本シークレット | LINE Developers → Basic settings |
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE送信用トークン | LINE Developers → Messaging API → Issue |
| `LINE_USER_ID` | （任意）通知の宛先 | 空でOK。最初にBotへ話しかけると自動で覚える |
| `GOOGLE_CLIENT_ID` | Google連携の番号 | Google Cloud → 認証情報 |
| `GOOGLE_CLIENT_SECRET` | Google連携の鍵 | Google Cloud → 認証情報 |
| `GOOGLE_REFRESH_TOKEN` | カレンダーを操作する許可証 | `npm run setup` で自動取得 |
| `CRON_SECRET` | 定期通知を守る合言葉 | オーナーが自分で決める |
| `RENDER_URL` | デプロイ後のアプリ住所 | Renderが発行するURL |

---

## ⚠️ つまずきやすいポイント（先回りで案内）

- **LINEの「応答メッセージ」がONのまま**だと、Botの返事とLINE公式の自動返信がダブる →「LINE Official Account Manager」で応答メッセージをOFF、Webhookを有効に。
- **Google OAuth同意画面の「テストユーザー」に自分のメールを追加し忘れる**と認証が弾かれる → 同意画面の設定でオーナー自身のGmailをテストユーザーに追加する。
- **リダイレクトURIの不一致**：Google認証情報のリダイレクトURIは厳密に `http://localhost:3000/oauth2callback`。
- **Renderの無料枠はスリープする**：本コードは14分ごとに自分へpingして起きたままにする仕組み入り。`RENDER_URL` を正しく設定すること。
- **cron-job.orgのタイムゾーン**：アカウント設定を「Asia/Tokyo」にしてから6:00を指定（でないと時差で別時刻に届く）。
- **`.env` の鍵はRenderにも同じものを登録**が必要（ローカルとRenderは別環境）。ただし `GOOGLE_REFRESH_TOKEN` まで含めて全部Renderに入れる。

---

## 🛠 あなた（Claude Code）が代行してよい作業

オーナーが望めば、次はあなたが手を動かして構いません（オーナーの確認を取りつつ）：

- `npm install` の実行
- `.env` ファイルの作成・編集（オーナーが貼った鍵を書き込む）
- `npm run setup` / `npm start` の実行と結果の確認
- オーナーのGitHubアカウントへのリポジトリ作成とpush（GitHub連携がある場合）
- 文面（毎朝の挨拶など）のカスタマイズ

ブラウザ上の操作（LINE Developers・Google Cloud・Render・cron-job.org のボタン押下や鍵のコピー）は**オーナー本人にやってもらい**、あなたは「次はこの画面のここを押す」と案内に徹してください。

---

## 📎 補足：このボットの仕組み（聞かれたら説明用）

- `server.js` がWebサーバー本体。LINEからのメッセージは `/webhook` で受ける。
- 「今日の予定」系の言葉 → `daily-report.js` が今日の予定を組み立てて返信。
- それ以外の文 → `parser.js` が日付・時間を読み取り、`calendar.js` がGoogleカレンダーへ登録。
- 毎朝の通知 → cron-job.orgが `/daily-report?secret=合言葉` を定刻に叩き、`pushMessage` でLINEへ送る。
- `/push-message`（任意）→ 好きな文章をLINEに送れる汎用口。将来「毎週○○をリマインド」等に拡張できる。
