/**
 * 日本語のメッセージから日付・時間・予定名を解析する
 * 例: "4/5 14:00 ミーティング" → { date: 2026-04-05, time: 14:00, title: "ミーティング" }
 */

function parseMessage(text) {
  // サーバーがUTCでも日本時間で計算する
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  let year = now.getUTCFullYear();
  let month = null;
  let day = null;
  let hour = null;
  let minute = 0;
  let title = text;

  // 全角数字を半角に変換
  const normalized = text.replace(/[０-９]/g, c =>
    String.fromCharCode(c.charCodeAt(0) - 0xFEE0)
  );

  // --- 相対日付 ---
  if (/今日/.test(normalized)) {
    month = now.getUTCMonth() + 1;
    day = now.getUTCDate();
    title = title.replace(/今日/g, '');
  } else if (/明後日/.test(normalized)) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + 2);
    month = d.getUTCMonth() + 1;
    day = d.getUTCDate();
    year = d.getUTCFullYear();
    title = title.replace(/明後日/g, '');
  } else if (/明日/.test(normalized)) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + 1);
    month = d.getUTCMonth() + 1;
    day = d.getUTCDate();
    year = d.getUTCFullYear();
    title = title.replace(/明日/g, '');
  }

  // --- 絶対日付: 4月5日 or 4/5 ---
  if (month === null) {
    // 2026年4月5日 or 2026/4/5
    const fullDateMatch = normalized.match(/(\d{4})[年\/](\d{1,2})[月\/](\d{1,2})日?/);
    if (fullDateMatch) {
      year = parseInt(fullDateMatch[1]);
      month = parseInt(fullDateMatch[2]);
      day = parseInt(fullDateMatch[3]);
      title = title.replace(/\d{4}[年\/]\d{1,2}[月\/]\d{1,2}日?/, '');
    } else {
      // 4月5日 or 4/5
      const dateMatch = normalized.match(/(\d{1,2})[月\/](\d{1,2})日?/);
      if (dateMatch) {
        month = parseInt(dateMatch[1]);
        day = parseInt(dateMatch[2]);
        // 過去の日付なら来年にする
        const candidate = new Date(year, month - 1, day);
        if (candidate < now) {
          candidate.setDate(candidate.getDate());
          if (candidate < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
            year++;
          }
        }
        title = title.replace(/\d{1,2}[月\/]\d{1,2}日?/, '');
      }
    }
  }

  // --- 時間 ---
  let endHourParsed = null;
  let endMinuteParsed = 0;

  // 時間範囲パターン: 「18時から21時」「14:00-17:00」「14時〜17時半」
  const rangeMatch1 = normalized.match(/(\d{1,2})時((\d{1,2})分|半)?[から~〜\-ー]+(\d{1,2})時((\d{1,2})分|半)?/);
  const rangeMatch2 = normalized.match(/(\d{1,2})[:：](\d{2})[から~〜\-ー]+(\d{1,2})[:：](\d{2})/);

  if (rangeMatch2) {
    // 14:00-17:00 形式
    hour = parseInt(rangeMatch2[1]);
    minute = parseInt(rangeMatch2[2]);
    endHourParsed = parseInt(rangeMatch2[3]);
    endMinuteParsed = parseInt(rangeMatch2[4]);
    title = title.replace(/\d{1,2}[:：]\d{2}[から~〜\-ー]+\d{1,2}[:：]\d{2}/, '');
  } else if (rangeMatch1) {
    // 18時から21時 形式
    hour = parseInt(rangeMatch1[1]);
    if (rangeMatch1[2] === '半') { minute = 30; }
    else if (rangeMatch1[3]) { minute = parseInt(rangeMatch1[3]); }
    endHourParsed = parseInt(rangeMatch1[4]);
    if (rangeMatch1[5] === '半') { endMinuteParsed = 30; }
    else if (rangeMatch1[6]) { endMinuteParsed = parseInt(rangeMatch1[6]); }
    title = title.replace(/\d{1,2}時((\d{1,2})分|半)?[から~〜\-ー]+\d{1,2}時((\d{1,2})分|半)?/, '');
  }

  // 範囲が取れなかった場合、単一時間を探す
  if (hour === null) {
    // 午前/午後 + 数字時
    const ampmMatch = normalized.match(/(午前|午後)(\d{1,2})時((\d{1,2})分|半)?/);
    if (ampmMatch) {
      hour = parseInt(ampmMatch[2]);
      if (ampmMatch[1] === '午後' && hour < 12) hour += 12;
      if (ampmMatch[1] === '午前' && hour === 12) hour = 0;
      if (ampmMatch[3] === '半') { minute = 30; }
      else if (ampmMatch[4]) { minute = parseInt(ampmMatch[4]); }
      title = title.replace(/(午前|午後)\d{1,2}時((\d{1,2})分|半)?/, '');
    }
  }

  if (hour === null) {
    // 14:00 or 14：00
    const colonTimeMatch = normalized.match(/(\d{1,2})[:：](\d{2})/);
    if (colonTimeMatch) {
      hour = parseInt(colonTimeMatch[1]);
      minute = parseInt(colonTimeMatch[2]);
      title = title.replace(/\d{1,2}[:：]\d{2}/, '');
    }
  }

  if (hour === null) {
    // 14時30分 or 14時半 or 14時
    const jpTimeMatch = normalized.match(/(\d{1,2})時((\d{1,2})分|半)?/);
    if (jpTimeMatch) {
      hour = parseInt(jpTimeMatch[1]);
      if (jpTimeMatch[2] === '半') { minute = 30; }
      else if (jpTimeMatch[3]) { minute = parseInt(jpTimeMatch[3]); }
      title = title.replace(/\d{1,2}時((\d{1,2})分|半)?/, '');
    }
  }

  // --- タイトルのクリーンアップ ---
  title = title
    .replace(/[、。！？\s]+/g, ' ')
    .replace(/^[\s　]+|[\s　]+$/g, '')
    .replace(/^(に|を|の|で|は|と|へ|から|まで|予定|追加|登録|入れて|入れる|して|する)+/g, '')
    .replace(/(に|を|の|で|は|と|へ|から|まで|予定|追加|登録|入れて|入れる|して|する)+$/g, '')
    .trim();

  // 日付が取れなかった場合
  if (month === null || day === null) {
    return null;
  }

  // 時間が取れなかった場合は終日イベント
  const isAllDay = hour === null;
  if (isAllDay) {
    hour = 0;
    minute = 0;
  }

  // タイトルが空なら
  if (!title) {
    title = '予定';
  }

  // 終了時間
  let endHour = hour;
  let endMinute = minute;
  let endDay = day;
  let endMonth = month;
  let endYear = year;
  if (!isAllDay) {
    if (endHourParsed !== null) {
      // ユーザーが終了時間を指定した場合
      endHour = endHourParsed;
      endMinute = endMinuteParsed;
    } else {
      // デフォルト1時間
      endHour = hour + 1;
    }
    if (endHour >= 24) {
      endHour = endHour - 24;
      endDay = day + 1;
    }
  } else {
    endDay = day + 1;
  }

  // 曜日計算
  const dow = new Date(year, month - 1, day).getDay();
  const dowStr = ['日','月','火','水','木','金','土'][dow];

  return {
    title,
    year, month, day, hour, minute,
    endYear, endMonth, endDay, endHour, endMinute,
    isAllDay,
    displayDate: `${month}/${day}(${dowStr})`,
    displayTime: isAllDay ? '終日' : `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}〜${String(endHour).padStart(2,'0')}:${String(endMinute).padStart(2,'0')}`,
  };
}

module.exports = { parseMessage };
