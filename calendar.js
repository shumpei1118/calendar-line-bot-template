const { google } = require('googleapis');

let oauth2Client = null;

function getAuth() {
  if (oauth2Client) return oauth2Client;

  oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'http://localhost:3000/oauth2callback'
  );

  if (process.env.GOOGLE_REFRESH_TOKEN) {
    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });
  }

  return oauth2Client;
}

function pad(n) { return String(n).padStart(2, '0'); }

function toJST(p, type) {
  const y = type === 'end' ? p.endYear : p.year;
  const m = type === 'end' ? p.endMonth : p.month;
  const d = type === 'end' ? p.endDay : p.day;
  const h = type === 'end' ? p.endHour : p.hour;
  const min = type === 'end' ? p.endMinute : p.minute;
  return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}:00+09:00`;
}

async function addEvent(parsed) {
  const auth = getAuth();
  const calendar = google.calendar({ version: 'v3', auth });

  const event = {
    summary: parsed.title,
  };

  if (parsed.isAllDay) {
    event.start = { date: `${parsed.year}-${pad(parsed.month)}-${pad(parsed.day)}` };
    event.end = { date: `${parsed.endYear}-${pad(parsed.endMonth)}-${pad(parsed.endDay)}` };
  } else {
    event.start = {
      dateTime: toJST(parsed, 'start'),
      timeZone: 'Asia/Tokyo',
    };
    event.end = {
      dateTime: toJST(parsed, 'end'),
      timeZone: 'Asia/Tokyo',
    };
  }

  const result = await calendar.events.insert({
    calendarId: 'primary',
    resource: event,
  });

  return result.data;
}

module.exports = { getAuth, addEvent };
