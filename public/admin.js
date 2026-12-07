/* Start Now · admin panel */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '–');
const day = (d) => (d ? new Date(String(d).length === 10 ? `${d}T12:00` : d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
const ago = (d) => { const m = Math.round((Date.now() - new Date(d)) / 60000); if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h}h ago`; return `${Math.round(h / 24)} days ago`; };
let TAB = 'overview';

async function api(method, path, body) {
  const res = await fetch(`/admin/api${path}`, { method, credentials: 'same-origin', headers: method !== 'GET' ? { 'content-type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') { showLogin(); throw new Error('Please log in again.'); }
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}
function toast(m, ms = 3000) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = m; $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms); }
function modal(html, onMount) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" style="width:min(980px,100%)">${html}</div>`;
  const close = () => bg.remove();
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  $('#modalRoot').appendChild(bg); if (onMount) onMount(bg.querySelector('.modal'), close);
  return close;
}
function confirmDlg(text, yes = 'Yes', danger = true) {
  return new Promise((resolve) => {
    modal(`<div style="max-width:420px;margin:auto;text-align:center"><div class="big-emoji">⚠️</div><h2>${esc(text)}</h2>
      <div class="row" style="justify-content:center;margin-top:1rem"><button class="btn ghost" data-r="0">Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-r="1">${esc(yes)}</button></div></div>`,
    (m, close) => m.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { close(); resolve(b.dataset.r === '1'); }; }));
  });
}
function showLogin() { $('#panel').classList.add('hidden'); $('#login').classList.remove('hidden'); }
function showPanel() { $('#login').classList.add('hidden'); $('#panel').classList.remove('hidden'); render(); }

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('POST', '/login', { password: e.target.password.value }); showPanel(); }
  catch (err) { const p = $('#loginErr'); p.textContent = err.message; p.classList.remove('hidden'); }
});
$('#adminLogout').onclick = async () => { await api('POST', '/logout', {}); showLogin(); };
$('#tabs').addEventListener('click', (e) => { const a = e.target.closest('[data-tab]'); if (!a) return; TAB = a.dataset.tab; $$('#tabs a').forEach((x) => x.classList.toggle('active', x === a)); render(); });

async function render() {
  const c = $('#content');
  c.innerHTML = '<p class="muted">Loading…</p>';
  try { await ({ overview, users, groups, emails, notices, system })[TAB](c); }
  catch (e) { c.innerHTML = `<div class="card"><p>⚠️ ${esc(e.message)}</p></div>`; }
}

// ---------- overview ----------
async function overview(c) {
  const { totals: t, daily, feelings } = await api('GET', '/overview');
  const max = Math.max(1, ...daily.map((d) => Number(d.done)));
  const stat = (n, l, cls = '') => `<div class="stat card ${cls}"><div class="n">${n}</div><div class="l">${l}</div></div>`;
  c.innerHTML = `<div class="sec-head"><h1>📊 Overview</h1><p>How students are using Start Now.</p></div>
  <div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
    ${stat(t.users, 'Students', 'lav')}${stat(t.avg_age ?? '–', 'Average age')}${stat(t.active7, 'Active in last 7 days', 'blue')}${stat(t.new7, 'New this week', 'blush')}
    ${stat(t.tasks_done + ' / ' + t.tasks, 'Tasks done / total')}${stat(t.tasks_postponed, 'Saved for later')}${stat(t.checkins, 'Check-ins')}
    ${stat(t.focus_minutes, 'Focus minutes')}${stat(t.journal, 'Reflections & wins')}${stat(t.groups, 'Study groups')}
    ${stat(t.emails_sent, 'Emails sent')}${stat(t.push_devices, 'Devices with notifications')}
  </div>
  <div class="grid g2" style="margin-top:1rem">
    <div class="card"><h3>Tasks completed · last 14 days</h3><div class="chart">${daily.map((d) => `<div class="col"><div class="val">${d.done}</div><div class="colbar" style="height:${(Number(d.done) / max) * 75}%"></div><div class="lbl">${new Date(`${d.day}T12:00`).getDate()}</div></div>`).join('')}</div></div>
    <div class="card"><h3>Daily activity</h3><table class="data"><tr><th>Day</th><th>Done</th><th>Check-ins</th><th>Focus min</th></tr>${daily.slice().reverse().slice(0, 7).map((d) => `<tr><td>${day(d.day)}</td><td>${d.done}</td><td>${d.checkins}</td><td>${d.focus}</td></tr>`).join('')}</table></div>
    <div class="card span2"><h3>Feelings noticed · last 30 days (all students)</h3><div class="chips">${feelings.length ? feelings.map((f) => `<span class="tag">${esc(f.name)} × ${f.count}</span>`).join('') : '<span class="muted">No check-ins yet.</span>'}</div></div>
  </div>`;
}

// ---------- users ----------
async function users(c) {
  const { users: list } = await api('GET', '/users');
  c.innerHTML = `<div class="sec-head"><div class="row between"><div><h1>👥 Users</h1><p>${list.length} students. Click a row to see their data and progress.</p></div>
    <input type="search" id="userSearch" placeholder="Search name, email, college" aria-label="Search users"></div></div>
  <div class="card scroll-x"><table class="data" id="userTable"><thead><tr><th>Student</th><th>Joined</th><th>Last seen</th><th>Tasks (done/total)</th><th>Saved for later</th><th>Check-ins</th><th>Focus min</th><th>Active days (7)</th><th>Groups</th></tr></thead>
  <tbody>${list.map((u) => `<tr class="clickable" data-uid="${u.id}" data-q="${esc([u.name, u.email, u.college, u.course].join(' ').toLowerCase())}"><td><div class="uname">${esc(u.name)}${u.profile_complete ? '' : ' <span class="tag pill-warn">profile not set up</span>'}</div><div class="small muted">${esc(u.email)}</div><div class="small muted">${[u.age ? `${u.age} yrs` : '', u.study_year, u.course, u.college].filter(Boolean).map(esc).join(' · ')}</div></td><td>${day(u.created_at)}</td><td>${ago(u.last_seen)}</td>
    <td>${u.done}/${u.tasks}<div class="bar" style="width:90px"><i style="width:${u.tasks > 0 ? (u.done / u.tasks) * 100 : 0}%"></i></div></td><td>${u.postponed}</td><td>${u.checkins}</td><td>${u.focus_minutes}</td><td>${u.active_days}/7</td><td>${u.groups}</td></tr>`).join('')}</tbody></table>
  ${list.length ? '' : '<p class="empty">No students yet.</p>'}</div>`;
  $('#userSearch').oninput = (e) => { const v = e.target.value.toLowerCase(); $$('#userTable tbody tr').forEach((r) => { r.style.display = r.dataset.q.includes(v) ? '' : 'none'; }); };
  $$('#userTable [data-uid]').forEach((r) => { r.onclick = () => userDetail(r.dataset.uid); });
}

async function userDetail(id) {
  const d = await api('GET', `/users/${id}`);
  const u = d.user;
  const tasksDone = d.tasks.filter((t) => t.status === 'done').length;
  const focus = d.sessions.reduce((a, s) => a + s.minutes, 0);
  const tbl = (head, rows) => (rows.length ? `<div class="scroll-x"><table class="data"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>` : '<p class="empty">None.</p>');
  modal(`<div class="detail">
    <div class="row between"><div><h2 style="text-align:left">${esc(u.name)}</h2><div class="muted small">${esc(u.email)} · joined ${day(u.created_at)} · last seen ${ago(u.last_seen)} · ${esc(u.tz)}</div>
      <div class="small"><b>Age:</b> ${u.age ?? '–'} · <b>Year:</b> ${esc(u.study_year || '–')} · <b>Course:</b> ${esc(u.course || '–')} · <b>College:</b> ${esc(u.college || '–')}</div></div><button class="btn ghost sm" data-close>Close</button></div>
    <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">
      <div class="stat card lav"><div class="n">${tasksDone}/${d.tasks.length}</div><div class="l">Tasks done</div></div>
      <div class="stat card blue"><div class="n">${d.checks.length}</div><div class="l">Check-ins</div></div>
      <div class="stat card blush"><div class="n">${focus}</div><div class="l">Focus minutes</div></div>
      <div class="stat card"><div class="n">${d.journal.length}</div><div class="l">Journal entries</div></div>
      <div class="stat card"><div class="n">${d.achievements.length}</div><div class="l">Achievements</div></div>
    </div>
    <div class="small muted">Settings: reminders ${u.settings.reminders === false ? 'off' : 'on'} · lead ${u.settings.lead} min · daily focus goal ${u.settings.focusGoal} min · celebrations ${u.settings.celebrations === false ? 'off' : 'on'}</div>
    <h3>Tasks</h3>${tbl(['Task', 'Due', 'Status', 'Important', 'Completed', 'Reminder'], d.tasks.map((t) => `<tr><td>${esc(t.title)}</td><td>${day(t.due_date)} ${t.due_time || ''}</td><td>${t.status === 'postponed' ? 'saved for later' : t.status}</td><td>${t.important ? '⭐' : ''}</td><td>${dt(t.completed_at)}</td><td>${t.status === 'postponed' ? dt(t.snooze_at) : t.remind_at ? (t.reminded ? 'sent' : dt(t.remind_at)) : '–'}</td></tr>`))}
    <h3>Goals</h3>${tbl(['Goal', 'Target', 'Achieved'], d.goals.map((g) => `<tr><td>${esc(g.text)}</td><td>${day(g.target_date)}</td><td>${g.achieved ? `✅ ${day(g.achieved_at)}` : '–'}</td></tr>`))}
    <h3>Check-ins</h3>${tbl(['Day', 'Energy', 'Feelings', 'Influences', 'Motivation', 'Focus', 'Step'], d.checks.map((c) => `<tr><td>${day(c.day)}</td><td>${c.energy}/5</td><td>${esc(c.feelings.join(', '))}</td><td>${esc(c.influences.join(', '))}</td><td>${esc(c.motivation)}</td><td>${esc(c.focus)}</td><td>${esc(c.step)}</td></tr>`))}
    <h3>Focus sessions</h3>${tbl(['Day', 'Minutes', 'Interruptions'], d.sessions.map((s) => `<tr><td>${day(s.day)}</td><td>${s.minutes}</td><td>${s.interruptions}</td></tr>`))}
    <h3>Journal (wins, gratitude, reflections)</h3>${tbl(['Day', 'Type', 'Text'], d.journal.map((j) => `<tr><td>${day(j.day)}</td><td>${esc(j.type)}</td><td>${esc(j.text)}</td></tr>`))}
    <h3>Study groups</h3>${tbl(['Group', 'Type', 'Role', 'Finished', 'Team goal'], d.groups.map((g) => `<tr><td>${esc(g.name)}<div class="small muted">${esc(g.goal)}</div></td><td>${g.type}</td><td>${g.role}</td><td>${dt(g.finished_at)}</td><td>${g.completed_at ? '🎉 ' + day(g.completed_at) : '–'}</td></tr>`))}
    <h3>Accountability partners</h3>${tbl(['Name', 'Progress'], d.partners.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.progress}/${p.target}</td></tr>`))}
    <h3>Achievements</h3><div class="chips">${d.achievements.map((a) => `<span class="tag">${esc(a.label)} · ${day(a.created_at)}</span>`).join('') || '<span class="muted">None yet.</span>'}</div>
    <h3>Recent notifications</h3>${tbl(['When', 'Title', 'Seen'], d.notifications.map((n) => `<tr><td>${dt(n.created_at)}</td><td>${esc(n.title)}</td><td>${n.seen ? '✓' : ''}</td></tr>`))}
    <hr>
    <h3>Send this student a notice</h3>
    <div class="row"><input type="text" id="unTitle" placeholder="Title" style="flex:1"><input type="text" id="unBody" placeholder="Message (optional)" style="flex:2"><button class="btn" id="unSend">Send</button></div>
    <hr><button class="btn danger" id="delUser">Delete this account and all its data</button>
  </div>`, (m, close) => {
    m.querySelector('[data-close]').onclick = close;
    m.querySelector('#unSend').onclick = async () => { try { await api('POST', `/users/${id}/notify`, { title: $('#unTitle', m).value, body: $('#unBody', m).value }); toast('Notice sent.'); } catch (e) { toast(e.message); } };
    m.querySelector('#delUser').onclick = async () => {
      if (!(await confirmDlg(`Delete ${u.email} and all their data? This cannot be undone.`, 'Delete account'))) return;
      try { await api('DELETE', `/users/${id}`); close(); toast('Account deleted.'); render(); } catch (e) { toast(e.message); }
    };
  });
}

// ---------- groups ----------
async function groups(c) {
  const { groups: list } = await api('GET', '/groups');
  c.innerHTML = `<div class="sec-head"><h1>🤝 Study groups</h1><p>${list.length} groups. Members are linked by email; invited people who haven't signed in yet show as pending.</p></div>
  <div class="grid g2">${list.map((g) => `<div class="card ${g.completed_at ? 'blush' : ''}">
    <div class="row between"><h3>${esc(g.name)}</h3><span class="tag">${g.type}</span></div>
    <p><b>${esc(g.goal)}</b></p><p class="small muted">Owner: ${esc(g.owner_name)} (${esc(g.owner_email)}) · created ${day(g.created_at)}${g.session_at ? ` · session ${dt(g.session_at)}` : ''}${g.completed_at ? ` · 🎉 completed ${day(g.completed_at)}` : ''}</p>
    <table class="data"><tr><th>Member</th><th>Status</th><th>Finished</th></tr>${(g.members || []).map((m) => `<tr><td>${esc(m.email)} ${m.role === 'owner' ? '<span class="tag">owner</span>' : ''}</td><td>${m.joined ? 'joined' : 'invited, pending'}</td><td>${dt(m.finished_at)}</td></tr>`).join('')}</table>
    ${g.parts ? `<table class="data" style="margin-top:.5rem"><tr><th>Part</th><th>Assignee</th><th>Done</th></tr>${g.parts.map((p) => `<tr><td>${esc(p.title)}</td><td>${esc(p.assignee)}</td><td>${dt(p.completed_at)}</td></tr>`).join('')}</table>` : ''}
    <button class="btn danger sm" data-gdel="${g.id}" style="margin-top:.7rem">Delete group</button></div>`).join('') || '<div class="card"><p class="empty">No groups yet.</p></div>'}</div>`;
  $$('[data-gdel]').forEach((b) => { b.onclick = async () => { if (!(await confirmDlg('Delete this group for all members?', 'Delete group'))) return; await api('DELETE', `/groups/${b.dataset.gdel}`); render(); }; });
}

// ---------- emails ----------
async function emails(c) {
  const { emails: list } = await api('GET', '/emails');
  c.innerHTML = `<div class="sec-head"><h1>✉️ Email log</h1><p>Every invite and test email, with its delivery status from Brevo.</p></div>
  <div class="card"><div class="row"><input type="email" id="testTo" placeholder="you@example.com" aria-label="Test email address"><button class="btn" id="testSend">Send test email</button></div></div>
  <div class="card scroll-x" style="margin-top:1rem"><table class="data"><tr><th>When</th><th>To</th><th>Subject</th><th>Type</th><th>Status</th></tr>
  ${list.map((e) => `<tr><td>${dt(e.created_at)}</td><td>${esc(e.to_email)}</td><td>${esc(e.subject)}</td><td>${esc(e.kind)}</td><td><span class="tag ${e.status === 'sent' ? 'pill-ok' : 'pill-warn'}">${esc(e.status)}</span>${e.error ? `<div class="small muted">${esc(e.error)}</div>` : ''}</td></tr>`).join('')}</table>${list.length ? '' : '<p class="empty">No emails yet.</p>'}</div>`;
  $('#testSend').onclick = async () => { const r = await api('POST', '/test-email', { to: $('#testTo').value }); toast(r.ok ? 'Test email sent ✅' : `Not sent: ${r.error}`, 4000); render(); };
}

// ---------- notices ----------
async function notices(c) {
  c.innerHTML = `<div class="sec-head"><h1>📣 Notices</h1><p>Send a notification to every student. It appears in the app and as a push notification on devices that allowed it.</p></div>
  <div class="card" style="max-width:640px"><label class="f">Title</label><input id="bTitle" type="text" maxlength="120" style="width:100%" placeholder="e.g. Exam week tips are up 💜">
  <label class="f">Message</label><textarea id="bBody" maxlength="500"></textarea><button class="btn" id="bSend" style="margin-top:.6rem">Send to all students</button></div>`;
  $('#bSend').onclick = async () => { if (!(await confirmDlg('Send this to every student?', 'Send', false))) return; try { const r = await api('POST', '/broadcast', { title: $('#bTitle').value, body: $('#bBody').value }); toast(`Sent to ${r.sent} students.`); } catch (e) { toast(e.message); } };
}

// ---------- system & backup ----------
async function system(c) {
  const s = await api('GET', '/system');
  const ok = (v, yes = 'Connected', no = 'Not set up') => `<span class="tag ${v ? 'pill-ok' : 'pill-warn'}">${v ? yes : no}</span>`;
  const pct = Math.min(100, (s.dbBytes / (1024 ** 3)) * 100);
  c.innerHTML = `<div class="sec-head"><h1>🛠️ Backup & system</h1><p>Setup status, storage, and backups.</p></div>
  <div class="grid g2">
    <div class="card"><h3>Setup status</h3>
      <div class="kv"><span>Google sign-in</span>${ok(s.google)}</div>
      <div class="kv"><span>Invite emails (Brevo)</span>${ok(s.email)}</div>
      <div class="kv"><span>Break It Down AI (Gemini)</span>${ok(s.ai, 'Key set', 'Using built-in planner')}</div>
      ${s.ai ? `<div class="kv small"><span>AI model working</span><span>${s.aiStatus.workingModel ? `${esc(s.aiStatus.workingModel)} · ${dt(s.aiStatus.lastOkAt)}` : 'not yet confirmed'}</span></div>
      ${s.aiStatus.lastError ? `<div class="small" style="background:var(--blush);border-radius:12px;padding:.5rem .7rem;margin:.4rem 0"><b>Last AI error</b> (${dt(s.aiStatus.lastErrorAt)}): ${esc(s.aiStatus.lastError)}</div>` : ''}` : ''}
      <div class="kv"><span>Reminder pinger secret</span>${ok(s.cronSecret)}</div>
      <div class="kv"><span>Last reminder check</span><span>${s.lastTick ? dt(s.lastTick) : '–'}</span></div>
      <div class="kv"><span>Last GitHub Actions ping</span><span>${s.lastExternalTick ? dt(s.lastExternalTick) : 'never'}</span></div>
      <div class="kv"><span>Admin password</span><span>${s.defaultPassword ? 'Built-in default' : 'Set by ADMIN_PASSWORD'}</span></div>
      <div class="row" style="margin-top:.7rem"><button class="btn white sm" id="runRem">Run reminder check now</button><button class="btn white sm" id="testAi">Test AI</button></div>
      <div id="aiResult" class="small" style="margin-top:.5rem"></div></div>
    <div class="card blush"><h3>⚠️ Free database: 30-day limit</h3>
      <p class="small">Render's free Postgres database expires 30 days after it was created (you then get 14 days to upgrade before it is deleted). To stay free, download a backup, create a new free database, point the app at it, and restore the backup here.</p>
      <div class="kv small"><span>Database size</span><b>${esc(s.dbSize)} of 1 GB</b></div><div class="bar"><i style="width:${pct}%"></i></div>
      <div class="kv small"><span>First account created</span><span>${s.firstUser ? day(s.firstUser) : '–'}</span></div>
    </div>
    <div class="card"><h3>💾 Download backup</h3><p class="small">A JSON file with every table: users, tasks, goals, check-ins, journal, focus sessions, groups, invites, notifications and email log.</p><a class="btn" href="/admin/api/export">Download backup</a></div>
    <div class="card"><h3>♻️ Restore backup</h3><p class="small"><b>This replaces all current data</b> with the backup's contents.</p><input type="file" id="restoreFile" accept="application/json,.json"><button class="btn danger" id="restoreBtn" style="margin-top:.6rem">Restore</button></div>
  </div>`;
  $('#testAi').onclick = async () => {
    const out = $('#aiResult'); out.textContent = 'Asking Gemini… (can take up to 30 seconds)';
    try {
      const r = await api('POST', '/test-ai', {});
      out.innerHTML = r.ok ? `✅ AI is working (model <b>${esc(r.model)}</b>). Sample: “${esc(r.title)}”, step 1: ${esc(r.firstStep)}` : `❌ ${esc(r.error)}`;
    } catch (e) { out.textContent = `❌ ${e.message}`; }
  };
  $('#runRem').onclick = async () => { const r = await api('POST', '/run-reminders', {}); toast(`Sent ${r.sent || 0} reminders.`); render(); };
  $('#restoreBtn').onclick = async () => {
    const f = $('#restoreFile').files[0]; if (!f) { toast('Choose a backup file first.'); return; }
    if (!(await confirmDlg('Replace ALL current data with this backup?', 'Restore'))) return;
    try {
      const data = JSON.parse(await f.text());
      const r = await api('POST', '/import', data);
      toast(`Restored: ${Object.entries(r.counts).map(([k, v]) => `${v} ${k}`).slice(0, 4).join(', ')}…`, 5000);
    } catch (e) { toast(e.message, 5000); }
  };
}

api('GET', '/me').then((r) => (r.admin ? showPanel() : showLogin())).catch(showLogin);
