// Email via Brevo's HTTPS API (free plan: 300 emails/day).
// Render's free web services block SMTP ports, so plain SMTP (e.g. Gmail) will not work there.
const { q } = require('./db');

const APP_NAME = 'Start Now';

function appUrl() {
  return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function icsDate(d) {
  return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
function icsText(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

// Start/end for a group: its session time, or (if none) tomorrow at the same hour.
function groupWindow(group) {
  const start = group.session_at ? new Date(group.session_at) : new Date(Date.now() + 86400000);
  const end = new Date(start.getTime() + (group.duration_min || 60) * 60000);
  return { start, end };
}

function buildIcs(group, organizerEmail, attendees) {
  const { start, end } = groupWindow(group);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Start Now//Study Together//EN', 'METHOD:REQUEST', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:startnow-group-${group.id}@startnow`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(`${APP_NAME}: ${group.name}`)}`,
    `DESCRIPTION:${icsText(`Group goal: ${group.goal}\nOpen Start Now: ${appUrl()}/#together`)}`,
    `URL:${appUrl()}/#together`,
  ];
  if (organizerEmail) lines.push(`ORGANIZER;CN=${icsText(APP_NAME)}:mailto:${organizerEmail}`);
  for (const a of attendees || []) lines.push(`ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:${a}`);
  lines.push('BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Study session soon', 'END:VALARM');
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

function googleCalendarLink(group) {
  const { start, end } = groupWindow(group);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${APP_NAME}: ${group.name}`,
    dates: `${icsDate(start)}/${icsDate(end)}`,
    details: `Group goal: ${group.goal}\n\nOpen Start Now: ${appUrl()}/#together`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function mailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);
}

async function logEmail(to, subject, kind, groupId, status, error) {
  try {
    await q('INSERT INTO email_log(to_email,subject,kind,group_id,status,error) VALUES ($1,$2,$3,$4,$5,$6)',
      [to, subject, kind, groupId || null, status, error || null]);
  } catch (e) { console.warn('email log failed', e.message); }
}

async function sendEmail({ to, subject, html, text, attachments, kind = 'other', groupId = null }) {
  if (!mailConfigured()) {
    await logEmail(to, subject, kind, groupId, 'skipped', 'BREVO_API_KEY or MAIL_FROM not set');
    return { ok: false, error: 'Email is not set up yet (BREVO_API_KEY / MAIL_FROM).' };
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: process.env.MAIL_FROM_NAME || APP_NAME, email: process.env.MAIL_FROM },
        to: [{ email: to }],
        subject, htmlContent: html, textContent: text,
        attachment: attachments,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      await logEmail(to, subject, kind, groupId, 'failed', `${res.status} ${body.slice(0, 300)}`);
      return { ok: false, error: `Brevo ${res.status}` };
    }
    await logEmail(to, subject, kind, groupId, 'sent');
    return { ok: true };
  } catch (e) {
    await logEmail(to, subject, kind, groupId, 'failed', e.message);
    return { ok: false, error: e.message };
  }
}

function fmtWhen(group, tz) {
  if (!group.session_at) return null;
  try {
    return new Intl.DateTimeFormat('en-IN', { timeZone: tz, dateStyle: 'full', timeStyle: 'short' }).format(new Date(group.session_at));
  } catch { return new Date(group.session_at).toUTCString(); }
}

async function sendGroupInvite({ group, inviterName, toEmail, hasAccount, tz, allEmails, parts }) {
  const link = `${appUrl()}/#together`;
  const gcal = googleCalendarLink(group);
  const when = fmtWhen(group, tz);
  const ics = buildIcs(group, process.env.MAIL_FROM, allEmails);
  const myParts = (parts || []).filter((p) => p.assignee_email === toEmail).map((p) => p.title);
  const subject = `${inviterName} invited you to "${group.name}" on Start Now`;
  const html = `
  <div style="font-family:'Nunito Sans',Arial,sans-serif;background:#FBF6EE;padding:24px;color:#2F2A45">
    <div style="max-width:520px;margin:auto;background:#fff;border-radius:20px;padding:28px;box-shadow:0 6px 24px rgba(122,92,199,.12)">
      <p style="font-size:28px;margin:0">🤝</p>
      <h2 style="font-family:Georgia,serif;color:#5E43A6;margin:8px 0">You're invited to study together</h2>
      <p><b>${esc(inviterName)}</b> added you to the group <b>${esc(group.name)}</b>.</p>
      <div style="background:#E6DEFA;border-radius:14px;padding:14px 16px;margin:14px 0">
        <div style="font-size:13px;color:#6E6888">${group.type === 'divided' ? 'Divided tasks' : 'Shared goal'}</div>
        <div style="font-weight:700">${esc(group.goal)}</div>
        ${myParts.length ? `<div style="margin-top:8px">Your part: <b>${myParts.map(esc).join(', ')}</b></div>` : ''}
        ${when ? `<div style="margin-top:8px">🗓️ ${esc(when)}</div>` : ''}
      </div>
      <p>${hasAccount ? 'Open Start Now to see the group and mark your progress.' : 'Sign in to Start Now with this Google account (' + esc(toEmail) + ') and the group will be waiting for you.'}</p>
      <p style="margin:22px 0">
        <a href="${link}" style="background:#7A5CC7;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;display:inline-block">Open Start Now</a>
        &nbsp;
        <a href="${gcal}" style="background:#DCEBFB;color:#2F2A45;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;display:inline-block">📅 Add to Google Calendar</a>
      </p>
      <p style="font-size:13px;color:#6E6888">A calendar file (invite.ics) is attached too, so you can add it to any calendar app.</p>
    </div>
  </div>`;
  const text = `${inviterName} invited you to "${group.name}" on Start Now.\nGoal: ${group.goal}\n${when ? 'When: ' + when + '\n' : ''}Open: ${link}\nAdd to Google Calendar: ${gcal}`;
  return sendEmail({
    to: toEmail, subject, html, text, kind: 'group_invite', groupId: group.id,
    attachments: [{ name: 'invite.ics', content: Buffer.from(ics).toString('base64') }],
  });
}

module.exports = { sendEmail, sendGroupInvite, googleCalendarLink, mailConfigured, appUrl, esc };
