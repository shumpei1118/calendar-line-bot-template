const { google } = require('googleapis');
const { getAuth } = require('./calendar');

function pad(n) { return String(n).padStart(2, '0'); }

// Googleカレンダーから「今日」の予定を取得する
async function getTodayEvents() {
  const auth = getAuth();
  const calendar = google.calendar({ version: 'v3', auth });

  // サーバーがUTCでも日本時間で「今日」を計算する
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const d = now.getUTCDate();

  const startOfDay = new Date(Date.UTC(y, m, d, 0, 0, 0) - 9 * 60 * 60 * 1000);
  const endOfDay = new Date(Date.UTC(y, m, d, 23, 59, 59) - 9 * 60 * 60 * 1000);

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
    timeZone: 'Asia/Tokyo',
  });

  const events = res.data.items || [];
  return events.map(ev => {
    if (ev.start.date) {
      return `  ・終日: ${ev.summary}`;
    }
    const start = new Date(ev.start.dateTime);
    const end = new Date(ev.end.dateTime);
    const startJST = new Date(start.getTime() + 9 * 60 * 60 * 1000);
    const endJST = new Date(end.getTime() + 9 * 60 * 60 * 1000);
    const timeStr = `${pad(startJST.getUTCHours())}:${pad(startJST.getUTCMinutes())}-${pad(endJST.getUTCHours())}:${pad(endJST.getUTCMinutes())}`;
    return `  ・${timeStr} ${ev.summary}`;
  });
}

// 毎朝のブリーフィング文面を組み立てる
async function generateReport() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const m = now.getUTCMonth() + 1;
  const d = now.getUTCDate();
  const dow = ['日', '月', '火', '水', '木', '金', '土'][now.getUTCDay()];

  const events = await getTodayEvents();

  const sections = [];

  // ヘッダー
  sections.push(`☀️ おはようございます！\n${m}/${d}(${dow})の予定`);

  // 今日の予定
  sections.push(`\n📅 今日の予定\n${events.length > 0 ? events.join('\n') : '  ・予定なし'}`);

  sections.push('\n💪 今日も頑張りましょう！');

  return sections.join('\n');
}

module.exports = { generateReport, getTodayEvents };
