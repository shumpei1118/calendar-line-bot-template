require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const { messagingApi } = require('@line/bot-sdk');
const { parseMessage } = require('./parser');
const { addEvent } = require('./calendar');
const { generateReport } = require('./daily-report');

const app = express();

const client = new messagingApi.MessagingApiClient({
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
});

// 最後にメッセージを送ってきたユーザーIDを保持（毎朝の通知の宛先に使う）
let lastUserId = process.env.LINE_USER_ID || null;

// ============================================================
// LINEからのメッセージ受信口（Webhook）
// ============================================================
app.post('/webhook', express.raw({ type: '*/*' }), async (req, res) => {
  console.log('=== Webhook received ===');

  // LINEからの通信が本物か署名で確認
  const signature = req.headers['x-line-signature'];
  const hash = crypto
    .createHmac('SHA256', process.env.LINE_CHANNEL_SECRET)
    .update(req.body)
    .digest('base64');

  if (hash !== signature) {
    console.log('Signature MISMATCH - proceeding anyway for debug');
  }

  const body = JSON.parse(req.body.toString());
  res.status(200).send('OK');

  for (const event of body.events) {
    // メッセージを送ってきた人のIDを覚えておく（毎朝の通知の宛先になる）
    if (event.source?.userId) {
      lastUserId = event.source.userId;
      console.log('User ID captured:', lastUserId);
    }

    if (event.type !== 'message' || event.message.type !== 'text') continue;

    const text = event.message.text;
    const replyToken = event.replyToken;

    try {
      // 「今日の予定」「ブリーフィング」「日報」で今日の予定を返す
      if (/ブリーフィング|今日の予定|日報/.test(text)) {
        const report = await generateReport();
        await client.replyMessage({
          replyToken,
          messages: [{ type: 'text', text: report }],
        });
        continue;
      }

      // それ以外は「予定の追加」として日付・時間を読み取る
      const parsed = parseMessage(text);

      if (!parsed) {
        await client.replyMessage({
          replyToken,
          messages: [{
            type: 'text',
            text: '日付が読み取れませんでした。\n\n📅 予定追加の例:\n・4/5 14:00 ミーティング\n・明日 10時 打ち合わせ\n\n📋 その他:\n・「今日の予定」→ 本日のブリーフィング',
          }],
        });
        continue;
      }

      await addEvent(parsed);

      await client.replyMessage({
        replyToken,
        messages: [{
          type: 'text',
          text: `✅ 予定を追加しました！\n\n📅 ${parsed.displayDate} ${parsed.displayTime}\n📝 ${parsed.title}`,
        }],
      });
    } catch (err) {
      console.error('Error:', err.message, err.stack);
      await client.replyMessage({
        replyToken,
        messages: [{
          type: 'text',
          text: 'エラーが発生しました。もう一度お試しください。',
        }],
      });
    }
  }
});

// ============================================================
// 毎朝のブリーフィング配信（cron-job.org など外部から定刻に呼ぶ）
// 例: https://あなたのアプリ.onrender.com/daily-report?secret=合言葉
// ============================================================
app.get('/daily-report', async (req, res) => {
  const secret = req.query.secret;
  if (secret !== process.env.CRON_SECRET) {
    return res.status(401).send('Unauthorized');
  }

  const userId = process.env.LINE_USER_ID || lastUserId;
  if (!userId) {
    return res.status(400).send('No user ID available');
  }

  try {
    const report = await generateReport();
    await client.pushMessage({
      to: userId,
      messages: [{ type: 'text', text: report }],
    });
    console.log('Daily report sent to:', userId);
    res.send('Report sent!');
  } catch (err) {
    console.error('Daily report error:', err.message);
    res.status(500).send('Error: ' + err.message);
  }
});

// ============================================================
// 汎用プッシュ通知（好きな文章をLINEに送れる便利口・任意）
// 例: POST /push-message  Body: { "secret": "合言葉", "message": "本文" }
// ============================================================
app.post('/push-message', express.json(), async (req, res) => {
  const secret = req.body.secret || req.query.secret;
  if (secret !== process.env.CRON_SECRET) {
    return res.status(401).send('Unauthorized');
  }

  const userId = process.env.LINE_USER_ID || lastUserId;
  if (!userId) {
    return res.status(400).send('No user ID available');
  }

  const message = req.body.message;
  if (!message) {
    return res.status(400).send('No message provided');
  }

  try {
    // LINEの1メッセージ上限は5000文字。長い場合は分割して送る
    const chunks = [];
    for (let i = 0; i < message.length; i += 4500) {
      chunks.push(message.substring(i, i + 4500));
    }
    for (const chunk of chunks) {
      await client.pushMessage({
        to: userId,
        messages: [{ type: 'text', text: chunk }],
      });
    }
    console.log('Push message sent:', message.substring(0, 50) + '...');
    res.send('Message sent!');
  } catch (err) {
    console.error('Push message error:', err.message);
    res.status(500).send('Error: ' + err.message);
  }
});

// ヘルスチェック（ブラウザでアプリURLを開くと表示される）
app.get('/', (req, res) => {
  res.send('Calendar LINE Bot is running!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Keep Alive: 14分ごとに自分自身にアクセスしてRender無料枠のスリープを防ぐ
  const RENDER_URL = process.env.RENDER_URL || `http://localhost:${PORT}`;
  setInterval(async () => {
    try {
      await fetch(RENDER_URL);
      console.log('Keep-alive ping sent');
    } catch (err) {
      console.error('Keep-alive ping failed:', err.message);
    }
  }, 14 * 60 * 1000); // 14分
});
