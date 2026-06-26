/**
 * Google Calendar APIの初回認証セットアップ
 * このスクリプトを一度だけ実行して、リフレッシュトークンを取得する
 *
 * 使い方: node setup-google.js
 */
require('dotenv').config();
const http = require('http');
const { URL } = require('url');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'http://localhost:3000/oauth2callback'
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: ['https://www.googleapis.com/auth/calendar'],
});

console.log('\n=== Google Calendar 認証セットアップ ===\n');
console.log('ブラウザで以下のURLを開いてください:\n');
console.log(authUrl);
console.log('\n認証待機中...\n');

// 一時サーバーでコールバックを受け取る
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:3000');
  if (url.pathname !== '/oauth2callback') return;

  const code = url.searchParams.get('code');
  if (!code) {
    res.end('エラー: 認証コードが取得できませんでした');
    return;
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);

    // .envファイルのGOOGLE_REFRESH_TOKENを更新
    const envPath = path.join(__dirname, '.env');
    let envContent = fs.readFileSync(envPath, 'utf-8');
    envContent = envContent.replace(
      /GOOGLE_REFRESH_TOKEN=.*/,
      `GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`
    );
    fs.writeFileSync(envPath, envContent);

    console.log('認証成功！リフレッシュトークンを .env に保存しました。');
    console.log('\nこのウィンドウは閉じてOKです。');

    res.end('認証完了！このページを閉じてください。');
    server.close();
    process.exit(0);
  } catch (err) {
    console.error('トークン取得エラー:', err.message);
    res.end('エラーが発生しました');
    server.close();
    process.exit(1);
  }
});

server.listen(3000, () => {
  // macOSでブラウザを自動で開く
  const { exec } = require('child_process');
  exec(`open "${authUrl}"`);
});
