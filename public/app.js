/* Start Now · client app (no build step needed) */
'use strict';

// ------------------------------------------------------------------ constants
const FEELINGS = ['Happy', 'Anxious', 'Calm', 'Bored', 'Excited', 'Tired', 'Grateful', 'Frustrated', 'Proud', 'Unsure', 'Curious', 'Overwhelmed', 'Okay', 'Busy'];
const INFLUENCES = ['Sleep', 'Classes', 'Friends', 'Family', 'Deadlines', 'Health', 'Exercise', 'Social media', 'Money', 'Weather'];
const ENERGY = ['Very low', 'Low', 'Okay', 'High', 'Very high'];
const MOTIVATION_FX = ['Lifted it', 'No change', 'Lowered it'];
const FOCUS_FX = ['Sharper', 'No change', 'Scattered'];
const STEP_IDEAS = ['Start one task for 10 minutes', 'Plan tomorrow in 3 lines', 'Take a short walk, then begin', 'Ask someone for help', 'Tidy my study space for 5 minutes', 'Rest properly, then restart'];
const CELEBRATE_MSGS = ['You did it!', 'Another step forward!', 'Look at you making progress!', 'Small steps count too!', "You're building consistency!", 'Your effort is paying off!'];

const REFLECT = {
  win: { e: '🏆', label: 'Win', prompts: ['What went well today, however small?', "What's one thing you handled better than last time?", 'What are you quietly proud of today?'],
    aff: ['Small wins are real wins. You showed up today.', 'Progress you can name is progress you can build on.', 'You did something today that your past self would thank you for.'] },
  gratitude: { e: '🙏', label: 'Gratitude', prompts: ['What or who are you grateful for today?', 'What small comfort made today easier?', 'Who helped you recently, even in a tiny way?'],
    aff: ['Noticing the good is a skill, and you just practised it.', 'There is support around you, even on hard days.', 'Gratitude does not ignore the hard parts. It reminds you they are not everything.'] },
  learning: { e: '💡', label: 'Learning', prompts: ['What did you learn about how you work best?', 'What time of day did you focus best, and why?', 'What would you do differently next time?'],
    aff: ['Every lesson about yourself makes the next start easier.', 'You are learning how you work. That is worth more than any single grade.', 'Mistakes are information, not verdicts.'] },
  reflection: { e: '🪞', label: 'Reflection', prompts: ['What influenced how you felt, and what is one step forward?', 'What took most of your energy today?', 'What feeling showed up most, and what was it telling you?'],
    aff: ['Understanding your feelings is how you take charge of them.', 'You can feel this way and still take one small step.', 'Pausing to reflect is part of moving forward, not a delay.'] },
  kindness: { e: '💗', label: 'Self-kindness', prompts: ['What would you say to a friend in your situation?', 'Where can you go easier on yourself this week?', 'What do you need right now: rest, help, or a small start?'],
    aff: ['You deserve the same patience you give your friends.', 'Being kind to yourself is not lowering the bar. It is how you keep going.', 'You are doing better than your inner critic says.'] },
  challenge: { e: '🧗', label: 'Challenge I faced', prompts: ['What was hard today, and how did you get through it?', 'What did you try even though it felt uncomfortable?', "What's one obstacle you understand better now?"],
    aff: ['Hard things you get through become proof you can do hard things.', 'Struggling with something means you are stretching, not failing.', 'You faced it. That counts, whatever the outcome.'] },
  progress: { e: '🌱', label: 'Progress', prompts: ['What is a little further along than it was yesterday?', "Compared with last week, what's easier now?", "What counts as progress today, even if it isn't finished?"],
    aff: ['Unfinished is not the same as not started.', 'Slow progress is still progress.', 'Look how far you have come since you began.'] },
  forward: { e: '🌅', label: 'Looking forward', prompts: ["What's one thing you're looking forward to?", 'What would make tomorrow feel a little lighter?', "What's the first small step you'll take tomorrow?"],
    aff: ['Tomorrow is a fresh page, and you already know your first line.', 'Something good is on its way, and you are walking towards it.', 'You do not have to plan everything. One next step is enough.'] },
  letgo: { e: '🍃', label: 'Letting go', prompts: ['What worry can you set down for today?', "What's outside your control right now?", 'What standard can you relax so you can start?'],
    aff: ['You are allowed to put this down for now.', 'Letting go of what you cannot control frees energy for what you can.', 'Done is often kinder than perfect.'] },
  connection: { e: '🤝', label: 'Connection', prompts: ['Who did you connect with today, and how did it feel?', 'Who could you study with or ask for help this week?', 'What conversation lifted you recently?'],
    aff: ['Asking for help is a strength, not a weakness.', 'You do not have to do everything alone.', 'The people around you are part of your success.'] },
  strength: { e: '💪', label: 'My strengths', prompts: ['Which strength helped you today: patience, curiosity, effort?', "What's something you're naturally good at?", 'When did you keep going even when it was hard?'],
    aff: ['Your strengths are already working for you, even when you do not notice.', 'You have handled difficult moments before, and you will again.', 'Effort is a strength, and you have plenty of it.'] },
  joy: { e: '✨', label: 'Moments of joy', prompts: ['What made you smile today?', 'What did you enjoy doing, just for itself?', "What's a moment you want to remember?"],
    aff: ['Joy fuels focus. You are allowed to enjoy your days.', 'Good moments are worth holding on to.', 'Rest and fun are part of doing well, not a reward you have to earn.'] },
};
const AFFIRMATIONS = Object.values(REFLECT).flatMap((r) => r.aff).concat([
  'You can start before you feel ready.', 'One focused hour is a good day.', 'Your worth is not measured by your to-do list.',
  'Starting small is still starting.', 'You are more capable than this moment makes you feel.', 'It is okay to go at your own pace.',
]);
const KIND_TALK = [
  "I don't have to finish it all today. I just have to begin.", "I'm learning, and learning is messy.", "A rough draft is better than a blank page.",
  "I've handled hard weeks before.", "I can feel nervous and still make progress.", "Rest is part of the plan, not a failure of it.",
  "I'm allowed to ask for help.", "My best today might look different from yesterday, and that's okay.", "Ten minutes of effort counts.",
];
const ACHIEVEMENTS = [
  ['first_task', '🎯', 'First task done'], ['five_tasks', '🖐️', '5 tasks done'], ['focus_started', '⏱️', 'Focus started'],
  ['three_checkins', '💭', '3 check-ins'], ['logged_win', '🏆', 'Logged a win'], ['gratitude', '🙏', 'Gratitude noted'],
  ['five_reflections', '🪞', '5 reflections'], ['goal_achieved', '🎉', 'Goal achieved'], ['focus_goal', '🔥', 'Daily focus goal'],
  ['part_done', '🧩', 'Finished my part'], ['first_finish', '🥇', 'First to finish'],
];
const STUDY_YEARS = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Postgraduate', 'PhD', 'Other'];
const PREVIEW_ROOMS = [
  { id: 'r1', name: '📚 Library Silent Room', people: 6, desc: '50-minute blocks, cameras off.' },
  { id: 'r2', name: '💻 Late-night Coders', people: 4, desc: 'Lab assignments and debugging together.' },
  { id: 'r3', name: '📝 Exam Prep Circle', people: 9, desc: 'Past papers and quick check-ins.' },
];

// ------------------------------------------------------------------ state
const S = {
  data: null, section: 'dashboard', shownNotifs: new Set(),
  checkin: null, reflectType: 'win', reflectPrompt: 0, affirmation: null, kindIdx: 0,
  bd: { result: null, task: '', deadline: '', important: false, context: '', loading: false },
  focus: { length: 25, remaining: 25 * 60, running: false, endAt: 0, interruptions: 0, startedAt: 0, awayAt: 0 },
  breathing: false, rooms: new Set(), grounding: new Set(), groupForm: { type: 'shared', parts: [{ title: '', email: '' }] },
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ helpers
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(`${s}T12:00:00`); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
const fmtDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDT = (d) => new Date(d).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const weekStart = (s = todayStr()) => { const d = new Date(`${s}T12:00:00`); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return ymd(d); };
const last7 = () => Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i - 6));
const dayOf = (iso) => ymd(new Date(iso));
const settings = () => S.data.user.settings || {};

function deadlineOf(t) {
  return new Date(`${t.due_date}T${t.due_time || '23:59'}:00`);
}
function timeLeft(t) {
  const ms = deadlineOf(t) - Date.now();
  if (ms <= 0) return 'still waiting for you';
  const m = Math.round(ms / 60000);
  if (m < 60) return `in ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `in ${h}h`;
  const d = daysBetween(todayStr(), t.due_date);
  return d === 1 ? 'tomorrow' : `in ${d} days`;
}
// A task whose deadline has passed is "carried over", never labelled overdue.
const isCarried = (t) => t.status === 'todo' && deadlineOf(t) < new Date();

async function api(method, path, body) {
  const res = await fetch(path, {
    method, credentials: 'same-origin',
    headers: method !== 'GET' ? { 'content-type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !path.startsWith('/api/state')) { location.reload(); throw new Error('Signed out'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
async function act(fn) {
  try { await fn(); } catch (e) { toast(`⚠️ ${e.message}`); }
}

// ------------------------------------------------------------------ toasts, popups, modals
function toast(msg, ms = 2500) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
}
function popup(title, body = '', actions = '') {
  const el = document.createElement('div');
  el.className = 'popup';
  el.innerHTML = `<div class="row between"><div class="pt">${esc(title)}</div><button class="btn ghost sm" aria-label="Close">✕</button></div>${body ? `<div class="small muted">${esc(body)}</div>` : ''}${actions}`;
  el.querySelector('button').onclick = () => el.remove();
  $('#popups').appendChild(el);
  setTimeout(() => el.remove(), 9000);
  return el;
}
function modal(html, onMount) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  document.addEventListener('keydown', onKey);
  $('#modalRoot').appendChild(bg);
  if (onMount) onMount(bg.querySelector('.modal'), close);
  const f = bg.querySelector('button, input, select, textarea'); if (f) f.focus();
  return close;
}
function confirmModal({ emoji = '🤔', title, text = '', yes = 'Yes', no = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    modal(`<div class="big-emoji">${emoji}</div><h2>${esc(title)}</h2>${text ? `<p class="muted" style="text-align:center">${esc(text)}</p>` : ''}
      <div class="row" style="justify-content:center;margin-top:1rem"><button class="btn ghost" data-r="0">${esc(no)}</button><button class="btn ${danger ? 'danger' : ''}" data-r="1">${esc(yes)}</button></div>`,
    (m, close) => m.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { close(); resolve(b.dataset.r === '1'); }; }));
  });
}

// ------------------------------------------------------------------ celebrations
function confetti(amount = 120) {
  if (reduceMotion || settings().celebrations === false) return;
  const c = $('#confetti'); const ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const colors = ['#7A5CC7', '#E6DEFA', '#FBDFE6', '#DCEBFB', '#F7C948', '#5E43A6'];
  const ps = Array.from({ length: amount }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, r: 4 + Math.random() * 6,
    vx: -2 + Math.random() * 4, vy: 2 + Math.random() * 4, a: Math.random() * 6, c: pick(colors) }));
  let frame = 0;
  (function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.a += 0.1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); ctx.restore(); });
    if (frame++ < 200) requestAnimationFrame(draw); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}
function celebrate(level, title, body = '') {
  const on = settings().celebrations !== false;
  if (level === 'small') { toast(`👏 ${title || pick(CELEBRATE_MSGS)}`, 2500); return; }
  if (level === 'medium') { if (on) confetti(110); toast(`🎉 ${title || pick(CELEBRATE_MSGS)}`, 3500); return; }
  if (on) confetti(260);
  modal(`<div class="achv-card"><div class="trophy">🏆</div><div class="small muted" style="font-weight:800;letter-spacing:.08em">ACHIEVEMENT UNLOCKED</div>
    <h2>${esc(title)}</h2>${body ? `<p class="muted">${esc(body)}</p>` : ''}<div class="bar" style="margin:1rem 0"><i style="width:0%"></i></div>
    <button class="btn" data-close>Keep going</button></div>`, (m, close) => {
    setTimeout(() => { m.querySelector('.bar i').style.width = '100%'; }, 60);
    m.querySelector('[data-close]').onclick = close;
  });
}
async function addMilestone(key) {
  const ms = S.data.user.meta?.ms || [];
  if (ms.includes(key)) return false;
  ms.push(key);
  S.data.user.meta = { ...(S.data.user.meta || {}), ms };
  await api('PATCH', '/api/me', { meta: { ms } }).catch(() => {});
  return true;
}
async function ensureAch(key, label) {
  if (S.data.achievements.some((a) => a.key === key)) return false;
  const r = await api('POST', '/api/achievements', { key, label }).catch(() => ({}));
  if (r.added) S.data.achievements.push({ key, label, created_at: new Date().toISOString() });
  return Boolean(r.added);
}

// ------------------------------------------------------------------ loading & navigation
async function load() {
  const res = await fetch('/api/state', { credentials: 'same-origin' });
  if (res.status === 401) { showLanding(); return; }
  S.data = await res.json();
  $('#landing').classList.add('hidden');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (tz && tz !== S.data.user.tz) api('PATCH', '/api/me', { tz }).then(() => { S.data.user.tz = tz; }).catch(() => {});
  if (!S.data.user.profile_complete) { showSetup(); return; }
  $('#setup').classList.add('hidden');
  $('#app').classList.remove('hidden');
  updateAvatar();
  route();
  updateBell();
  handleNotifications(S.data.notifications);
}
async function refresh() {
  const res = await fetch('/api/state', { credentials: 'same-origin' });
  if (!res.ok) return;
  S.data = await res.json();
  renderSection(S.section);
  updateBell();
}
function showLanding() {
  $('#app').classList.add('hidden');
  $('#setup').classList.add('hidden');
  $('#landing').classList.remove('hidden');
  if (new URLSearchParams(location.search).get('login') === 'failed') $('#loginError').classList.remove('hidden');
}
const SECTIONS = ['dashboard', 'understand', 'breakdown', 'focus', 'firstaid', 'together', 'progress', 'profile'];
function route() {
  const h = location.hash.replace('#', '');
  const sec = SECTIONS.includes(h) ? h : 'dashboard';
  S.section = sec;
  $$('.section').forEach((s) => s.classList.toggle('active', s.id === `sec-${sec}`));
  $$('#navlinks a').forEach((a) => { const on = a.dataset.sec === sec; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const active = $(`#navlinks a[data-sec="${sec}"]`); if (active) active.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  $('#profileBtn').classList.toggle('active', sec === 'profile');
  renderSection(sec);
  window.scrollTo({ top: 0 });
}
function go(sec) { if (location.hash === `#${sec}`) route(); else location.hash = sec; }
function renderSection(sec) {
  if (!S.data) return;
  ({ dashboard: renderDashboard, understand: renderUnderstand, breakdown: renderBreakdown, focus: renderFocus,
    firstaid: renderFirstAid, together: renderTogether, progress: renderProgress, profile: renderProfile })[sec]();
}

// ------------------------------------------------------------------ task rendering (shared)
function taskItem(t) {
  const carried = isCarried(t);
  const meta = [];
  if (t.status === 'done') meta.push(`<span class="tag mint">Done ${t.completed_at ? fmtDate(dayOf(t.completed_at)) : ''}</span>`);
  else if (t.status === 'postponed') meta.push(`<span class="tag blue">⏰ Reminder ${t.snooze_at ? fmtDT(t.snooze_at) : 'set'}</span>`);
  else if (carried) meta.push('<span class="tag carried">Carried over</span>');
  if (t.important) meta.push('<span class="tag">⭐ Important</span>');
  meta.push(`<span>📅 ${fmtDate(t.due_date)}${t.due_time ? ` · ${t.due_time}` : ''}</span>`);
  if (t.status === 'todo') meta.push(`<span>· ${timeLeft(t)}</span>`);
  const actions = t.status === 'todo'
    ? `<button class="btn sm" data-act="done" data-id="${t.id}">Done</button><button class="btn ghost sm" data-act="later" data-id="${t.id}">Later</button>`
    : `<button class="btn ghost sm" data-act="reopen" data-id="${t.id}">${t.status === 'postponed' ? 'Do it now' : 'Reopen'}</button>`;
  return `<li class="task ${t.status === 'done' ? 'done' : ''}"><div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${meta.join(' ')}</div></div>
    <div class="actions">${actions}<button class="btn ghost sm" data-act="edit" data-id="${t.id}" aria-label="Edit ${esc(t.title)}">Edit</button><button class="btn ghost sm" data-act="delete" data-id="${t.id}" aria-label="Delete ${esc(t.title)}">Delete</button></div></li>`;
}
const taskList = (list, empty) => (list.length ? `<ul class="tasklist">${list.map(taskItem).join('')}</ul>` : `<div class="empty">${empty}</div>`);

async function handleTaskAction(actName, id) {
  const t = S.data.tasks.find((x) => x.id === Number(id));
  if (!t) return;
  if (actName === 'done') {
    const ok = await confirmModal({ emoji: '🤨', title: 'Are you sure?', text: `Mark "${t.title}" as done?`, yes: "Yes, it's done", no: 'Not yet' });
    if (!ok) return;
    await act(async () => { await api('PATCH', `/api/tasks/${t.id}`, { status: 'done' }); await afterTaskDone(t); });
  } else if (actName === 'later') {
    laterModal(t);
  } else if (actName === 'reopen') {
    await act(async () => { await api('PATCH', `/api/tasks/${t.id}`, { status: 'todo' }); toast('Back on your list.'); await refresh(); });
  } else if (actName === 'edit') {
    editTaskModal(t);
  } else if (actName === 'delete') {
    if (await confirmModal({ emoji: '🗑️', title: 'Delete this task?', text: t.title, yes: 'Delete', danger: true })) {
      await act(async () => { await api('DELETE', `/api/tasks/${t.id}`); await refresh(); });
    }
  }
}

async function afterTaskDone(t) {
  if (!t.celebrated) {
    celebrate('small');
    await api('PATCH', `/api/tasks/${t.id}`, { celebrated: true }).catch(() => {});
  }
  await refresh();
  const done = S.data.tasks.filter((x) => x.status === 'done');
  if (await ensureAch('first_task', 'First task done')) {}
  if (done.length >= 5) await ensureAch('five_tasks', '5 tasks done');
  const today = todayStr();
  const leftToday = S.data.tasks.filter((x) => x.status === 'todo' && x.due_date <= today);
  if (!leftToday.length && S.data.tasks.some((x) => x.status === 'done' && dayOf(x.completed_at) === today)) {
    if (await addMilestone(`clear-${today}`)) setTimeout(() => celebrate('medium', "All of today's tasks are done!"), 900);
  }
  const wk = weekStart();
  const weekDone = done.filter((x) => x.completed_at && weekStart(dayOf(x.completed_at)) === wk).length;
  for (const n of [10, 5]) {
    if (weekDone >= n && await addMilestone(`week${n}-${wk}`)) {
      await ensureAch(`week${n}-${wk}`, `${n} tasks in a week`);
      setTimeout(() => celebrate('big', `${n} tasks this week!`, 'You are building real consistency.'), 1200);
      break;
    }
  }
}

function laterModal(t) {
  const now = new Date();
  const opt = (label, d) => ({ label, d });
  const evening = new Date(); evening.setHours(19, 0, 0, 0);
  const tomorrow9 = new Date(); tomorrow9.setDate(tomorrow9.getDate() + 1); tomorrow9.setHours(9, 0, 0, 0);
  const options = [opt('In 1 hour', new Date(now.getTime() + 3600e3)), opt('In 3 hours', new Date(now.getTime() + 3 * 3600e3))];
  if (evening > new Date(now.getTime() + 30 * 60e3)) options.push(opt('This evening (7 PM)', evening));
  options.push(opt('Tomorrow, 9 AM', tomorrow9));
  const local = new Date(now.getTime() + 3600e3 - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  modal(`<div class="big-emoji">⏰</div><h2>When should we remind you again?</h2>
    <p class="muted" style="text-align:center">"${esc(t.title)}" will wait for you. We'll send a notification at the time you pick.</p>
    <div class="options">${options.map((o, i) => `<button class="chip" aria-pressed="false" data-opt="${i}">${o.label}</button>`).join('')}
      <button class="chip" aria-pressed="false" data-opt="custom">Pick a time…</button></div>
    <input type="datetime-local" id="laterCustom" class="hidden" value="${local}" style="width:100%">
    <div class="row" style="justify-content:center;margin-top:1rem"><button class="btn ghost" data-cancel>Cancel</button><button class="btn" data-save disabled>Remind me then</button></div>
    <div class="difficulty"><div style="font-size:1.6rem">🧩</div><b>Facing difficulty? Let's Break it Down</b>
      <p class="small muted">Big tasks are easier to start when they're split into five clear steps.</p>
      <button class="btn" data-bd>Open Break It Down</button></div>`, (m, close) => {
    let chosen = null;
    const save = m.querySelector('[data-save]');
    m.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        m.querySelectorAll('[data-opt]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        const custom = b.dataset.opt === 'custom';
        m.querySelector('#laterCustom').classList.toggle('hidden', !custom);
        chosen = custom ? 'custom' : options[Number(b.dataset.opt)].d;
        save.disabled = false;
      };
    });
    const when = () => (chosen === 'custom' ? new Date(m.querySelector('#laterCustom').value) : chosen);
    const postpone = async (d) => {
      if (!d || isNaN(d) || d < new Date()) { toast('Please pick a time in the future.'); return false; }
      await api('PATCH', `/api/tasks/${t.id}`, { status: 'postponed', snooze_at: d.toISOString() });
      return true;
    };
    m.querySelector('[data-cancel]').onclick = close;
    save.onclick = () => act(async () => {
      const d = when();
      if (await postpone(d)) { close(); await refresh(); popup(`⏰ We'll remind you ${fmtDT(d)}`, `"${t.title}" is saved for later.`); ensureNotifyPermission(); }
    });
    m.querySelector('[data-bd]').onclick = () => act(async () => {
      const d = chosen ? when() : tomorrow9;
      if (await postpone(d)) {
        close();
        S.bd = { ...S.bd, task: t.title, deadline: t.due_date >= todayStr() ? t.due_date : '', important: t.important, result: null, context: '' };
        await refresh();
        go('breakdown');
        toast(`Reminder set for ${fmtDT(d)}. Let's break it down.`, 3500);
      }
    });
  });
}

function editTaskModal(t) {
  modal(`<h2>Edit task</h2>
    <label class="f" for="et-title">Task</label><input id="et-title" type="text" value="${esc(t.title)}" style="width:100%">
    <div class="row"><div><label class="f" for="et-date">Date</label><input id="et-date" type="date" value="${t.due_date}"></div>
    <div><label class="f" for="et-time">Time (optional)</label><input id="et-time" type="time" value="${t.due_time || ''}"></div></div>
    <label class="switch" style="margin-top:.7rem"><input id="et-imp" type="checkbox" ${t.important ? 'checked' : ''}> ⭐ Important</label>
    <p class="small muted">Changing the date or time resets this task's reminder.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-c>Cancel</button><button class="btn" data-s>Save</button></div>`, (m, close) => {
    m.querySelector('[data-c]').onclick = close;
    m.querySelector('[data-s]').onclick = () => act(async () => {
      await api('PATCH', `/api/tasks/${t.id}`, { title: $('#et-title', m).value, due_date: $('#et-date', m).value, due_time: $('#et-time', m).value || null, important: $('#et-imp', m).checked });
      close(); toast('Saved.'); await refresh();
    });
  });
}

// ------------------------------------------------------------------ 1. My Dashboard
function renderDashboard() {
  const d = S.data; const today = todayStr();
  const name = (d.user.name || '').split(' ')[0] || 'there';
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const todo = d.tasks.filter((t) => t.status === 'todo');
  const todays = todo.filter((t) => t.due_date <= today).sort((a, b) => deadlineOf(a) - deadlineOf(b));
  const upcoming = todo.filter((t) => t.due_date > today).sort((a, b) => deadlineOf(a) - deadlineOf(b));
  const doneToday = d.tasks.filter((t) => t.status === 'done' && dayOf(t.completed_at) === today);
  const doneAll = d.tasks.filter((t) => t.status === 'done').sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
  const doneList = doneAll.slice(0, 20);
  const tab = S.doneTab || 'done';
  const postponed = d.tasks.filter((t) => t.status === 'postponed').sort((a, b) => new Date(a.snooze_at) - new Date(b.snooze_at));
  const check = d.checks.find((c) => c.day === today);
  const focusToday = d.sessions.filter((s) => s.day === today).reduce((a, s) => a + s.minutes, 0);
  const goalMin = settings().focusGoal || 30;
  const wins = d.journal.filter((j) => ['win', 'gratitude'].includes(j.type)).slice(0, 4);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';

  $('#sec-dashboard').innerHTML = `
  <div class="sec-head"><h1>${greet}, ${esc(name)} 👋</h1><p>${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}. Here's everything in one calm place.</p></div>
  <div class="stats">
    <div class="stat card lav"><div class="n">${todays.length}</div><div class="l">Due today</div></div>
    <div class="stat card blue"><div class="n">${doneToday.length}</div><div class="l">Completed today</div></div>
    <div class="stat card blush"><div class="n">${postponed.length}</div><div class="l">Saved for later</div></div>
  </div>
  <div class="grid g2">
    <div class="card ${check ? 'blue' : 'lav'}">
      <h3>💭 Today's check-in</h3>
      ${check ? `<p>You noticed: <b>${check.feelings.length ? check.feelings.map(esc).join(', ') : ENERGY[check.energy - 1]}</b></p>${check.step ? `<p>Your step: <b>${esc(check.step)}</b></p>` : ''}<button class="btn white sm" data-go="understand">Edit check-in</button>`
    : '<p class="muted">One minute to notice how you feel and pick one small step.</p><button class="btn" data-go="understand">Start the 1-minute check-in</button>'}
    </div>
    <div class="card">
      <div class="row between"><h3>📋 Today's tasks</h3><span class="small muted">${todays.length} to go</span></div>
      ${taskList(todays, "Nothing due today. Add something below, or enjoy the space.")}
      <form class="addrow" id="addTask">
        <input type="text" name="title" placeholder="Add a task…" aria-label="Task title" required maxlength="200">
        <input type="date" name="date" value="${today}" aria-label="Due date" required>
        <input type="time" name="time" aria-label="Due time (optional)">
        <label class="switch small" title="Important"><input type="checkbox" name="important"> ⭐</label>
        <button class="btn" type="submit">Add</button>
      </form>
    </div>
    <div class="card">
      <h3>🗓️ Upcoming deadlines</h3>
      ${taskList(upcoming, 'No upcoming deadlines yet.')}
    </div>
    <div class="card">
      <div class="seg" role="tablist" aria-label="Completed and saved for later">
        <button role="tab" id="tab-done" aria-controls="panel-done" aria-selected="${tab === 'done'}" data-dtab="done">✅ Completed <span class="tag">${doneAll.length}</span></button>
        <button role="tab" id="tab-later" aria-controls="panel-later" aria-selected="${tab === 'later'}" data-dtab="later">⏰ Saved for later <span class="tag">${postponed.length}</span></button>
      </div>
      <div role="tabpanel" id="panel-done" aria-labelledby="tab-done" ${tab === 'done' ? '' : 'hidden'}>
        ${taskList(doneList, 'Tasks you finish will show up here. 🌱')}
        ${doneAll.length > doneList.length ? `<p class="small muted">Showing your ${doneList.length} most recent. See all of them in My Progress.</p>` : ''}
      </div>
      <div role="tabpanel" id="panel-later" aria-labelledby="tab-later" ${tab === 'later' ? '' : 'hidden'}>
        ${postponed.length ? '<p class="small muted" style="margin:.6rem 0 0">These come back to your list when their reminder goes off.</p>' : ''}
        ${taskList(postponed, 'Nothing saved for later. When you press "Later" on a task, it waits here with its reminder time.')}
      </div>
    </div>
    <div class="card">
      <h3>🎯 Study goals</h3>
      ${d.goals.length ? d.goals.map((g) => `<div class="goal ${g.achieved ? 'done' : ''}"><input type="checkbox" data-goal="${g.id}" ${g.achieved ? 'checked' : ''} aria-label="Mark goal achieved"><span class="t" style="flex:1">${esc(g.text)}${g.target_date ? ` <span class="tag blue">🎯 ${fmtDate(g.target_date)}</span>` : ''}</span><button class="btn ghost sm" data-goaldel="${g.id}" aria-label="Delete goal">✕</button></div>`).join('') : '<div class="empty">Add a goal you want to work towards.</div>'}
      <form class="goalrow" id="addGoal"><input type="text" name="text" placeholder="New goal…" required maxlength="200" aria-label="Goal"><input type="date" name="target" aria-label="Target date (optional)" title="Target date (optional, we'll remind you)"><button class="btn" type="submit">Add</button></form>
      <p class="small muted">Add a target date and we'll remind you.</p>
    </div>
    <div class="card blue">
      <h3>🔔 Deadline reminders</h3>
      <p class="small">We'll nudge you before your deadlines, at the times you chose under "Later", and when your study group makes progress. Reminders arrive even when this tab is closed.</p>
      <div class="stack">
        <div class="row"><b>Browser notifications:</b> ${perm === 'granted' ? '<span class="tag mint">On</span>' : perm === 'denied' ? '<span class="tag carried">Blocked in browser settings</span>' : perm === 'unsupported' ? '<span class="tag">Not supported here</span>' : '<button class="btn sm" id="enableNotif">Turn on</button>'}</div>
        <label class="switch"><input type="checkbox" id="remToggle" ${settings().reminders !== false ? 'checked' : ''}> Send me reminders</label>
        <div class="row"><label for="leadSel"><b>Remind me</b></label><select id="leadSel">${[[15, '15 minutes before'], [60, '1 hour before'], [180, '3 hours before'], [1440, '1 day before']].map(([v, l]) => `<option value="${v}" ${Number(settings().lead) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <p class="small muted">Tasks without a time are reminded at 9:00 on the due day.</p>
        <button class="btn white sm" id="testNotif">Send a test reminder</button>
      </div>
    </div>
    <div class="card">
      <h3>⚙️ Settings & daily goal</h3>
      <label class="switch"><input type="checkbox" id="celebToggle" ${settings().celebrations !== false ? 'checked' : ''}> Celebration animations</label>
      <div class="row" style="margin-top:.6rem"><label for="focusGoal"><b>Daily focus goal</b></label><input id="focusGoal" type="number" min="5" max="600" step="5" value="${goalMin}" style="width:90px"> minutes</div>
      <p class="small muted" style="margin-top:.6rem">Today: ${focusToday} of ${goalMin} minutes</p>
      <div class="bar"><i style="width:${Math.min(100, (focusToday / goalMin) * 100)}%"></i></div>
    </div>
    <div class="card blush">
      <h3>🌟 Small wins</h3>
      <form class="row" id="addWin"><input type="text" name="text" placeholder="Something that went well…" style="flex:1" required maxlength="300" aria-label="Small win"><button class="btn" type="submit">Log it</button></form>
      ${wins.length ? `<ul class="tasklist" style="margin-top:.5rem">${wins.map((w) => `<li class="task"><div class="body"><div>${REFLECT[w.type]?.e || '✨'} ${esc(w.text)}</div><div class="meta">${fmtDate(w.day)}</div></div></li>`).join('')}</ul>` : '<div class="empty">Wins and gratitude you note will show here.</div>'}
    </div>
  </div>`;
}

// ------------------------------------------------------------------ 2. Understand Yourself
function renderUnderstand() {
  const d = S.data; const today = todayStr();
  const existing = d.checks.find((c) => c.day === today);
  if (!S.checkin || S.checkin.day !== today) {
    S.checkin = existing ? { day: today, energy: existing.energy, feelings: [...existing.feelings], influences: [...existing.influences], motivation: existing.motivation || '', focus: existing.focus || '', step: existing.step || '', addTask: false }
      : { day: today, energy: 3, feelings: [], influences: [], motivation: '', focus: '', step: '', addTask: false };
  }
  const c = S.checkin;
  const chips = (list, sel, group) => `<div class="chips">${list.map((x) => `<button type="button" class="chip" data-chip="${group}" data-val="${esc(x)}" aria-pressed="${(Array.isArray(sel) ? sel.includes(x) : sel === x)}">${esc(x)}</button>`).join('')}</div>`;

  // weekly report
  const days = last7();
  const weekChecks = d.checks.filter((x) => days.includes(x.day));
  const count = (arr) => arr.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
  const fCount = count(weekChecks.flatMap((x) => x.feelings));
  const iCount = count(weekChecks.flatMap((x) => x.influences));
  const doneOn = (day) => d.tasks.filter((t) => t.status === 'done' && t.completed_at && dayOf(t.completed_at) === day).length;
  const hi = weekChecks.filter((x) => x.energy >= 4 || x.motivation === 'Lifted it');
  const lo = weekChecks.filter((x) => x.energy <= 2 || x.motivation === 'Lowered it');
  const avg = (arr) => (arr.length ? (arr.reduce((a, x) => a + doneOn(x.day), 0) / arr.length).toFixed(1) : '–');
  const sortedCounts = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);

  const rt = REFLECT[S.reflectType];
  if (!S.affirmation) S.affirmation = pick(AFFIRMATIONS);
  const recent = d.journal.slice(0, 5);

  $('#sec-understand').innerHTML = `
  <div class="sec-head"><h1>💭 Understand Yourself</h1><p>Every feeling is welcome here. Notice it, understand what's shaping it, and choose one small step forward.</p></div>
  <div class="grid g2">
    <div class="card span2">
      <div class="row between"><h2>Daily check-in <span class="small muted">· about a minute</span></h2>${existing ? '<span class="tag mint">Done today · you can edit it</span>' : ''}</div>
      <div class="grid g3" style="margin-top:.4rem">
        <div><h3>1 · Notice</h3><label class="f">Energy</label>${chips(ENERGY, ENERGY[c.energy - 1], 'energy')}<label class="f">Any feelings?</label>${chips(FEELINGS, c.feelings, 'feelings')}</div>
        <div><h3>2 · Understand</h3><label class="f">What influenced you?</label>${chips(INFLUENCES, c.influences, 'influences')}
          <label class="f">Effect on motivation</label>${chips(MOTIVATION_FX, c.motivation, 'motivation')}<label class="f">Effect on focus</label>${chips(FOCUS_FX, c.focus, 'focus')}</div>
        <div><h3>3 · Move forward</h3><label class="f">One small step</label>${chips(STEP_IDEAS, c.step, 'step')}
          <input type="text" id="ciStep" value="${esc(c.step)}" placeholder="…or write your own" style="width:100%;margin-top:.5rem" maxlength="200" aria-label="Your step">
          <label class="switch" style="margin-top:.6rem"><input type="checkbox" id="ciTask" ${c.addTask ? 'checked' : ''}> Add it to today's tasks</label>
          <button class="btn" id="saveCheckin" style="margin-top:.8rem">${existing ? 'Update check-in' : 'Save check-in'}</button></div>
      </div>
    </div>
    <div class="card">
      <h2>📊 This week's pattern</h2>
      ${weekChecks.length ? `
      <label class="f">Feelings you noticed</label><div class="chips">${sortedCounts(fCount).map(([k, v]) => `<span class="tag">${esc(k)} × ${v}</span>`).join('') || '<span class="muted small">None noted</span>'}</div>
      <label class="f">What influenced you</label><div class="chips">${sortedCounts(iCount).map(([k, v]) => `<span class="tag blue">${esc(k)} × ${v}</span>`).join('') || '<span class="muted small">None noted</span>'}</div>
      <label class="f">Day by day</label>
      ${days.map((day) => { const ch = d.checks.find((x) => x.day === day); return `<div class="kv small"><span><b>${fmtDate(day)}</b> · ${ch ? esc(ch.feelings.join(', ') || ENERGY[ch.energy - 1]) : '<span class="muted">no check-in</span>'}</span><span>${doneOn(day)} done</span></div>`; }).join('')}
      <label class="f">Tasks completed</label>
      <p class="small">On higher-motivation days: <b>${avg(hi)}</b> per day · On lower-motivation days: <b>${avg(lo)}</b> per day</p>
      <p class="small muted">Patterns, not judgements. Use them to plan kinder, smarter days.</p>` : '<div class="empty">Your weekly pattern appears after your first check-in.</div>'}
    </div>
    <div class="card">
      <h2>🪞 Reflect</h2>
      <div class="chips">${Object.entries(REFLECT).map(([k, r]) => `<button class="chip" data-rtype="${k}" aria-pressed="${k === S.reflectType}">${r.e} ${r.label}</button>`).join('')}</div>
      <div class="card flat" style="margin-top:.8rem"><div class="row between"><b>${rt.e} ${esc(rt.prompts[S.reflectPrompt % rt.prompts.length])}</b><button class="btn ghost sm" id="nextPrompt">Another prompt</button></div>
      <textarea id="reflectText" placeholder="Write as much or as little as you like…" style="margin-top:.5rem" maxlength="1000" aria-label="Reflection"></textarea>
      <button class="btn" id="saveReflect" style="margin-top:.5rem">Save reflection</button></div>
      <div class="card lav" style="margin-top:.8rem"><div class="small muted" style="font-weight:800">AFFIRMATION FOR YOU</div><p class="serif" style="font-size:1.15rem;margin:.4rem 0" id="affText">“${esc(S.affirmation)}”</p><button class="btn white sm" id="nextAff">Another one</button></div>
      ${recent.length ? `<label class="f">Recent entries</label>${recent.map((j) => `<div class="kv small"><span>${REFLECT[j.type]?.e || '✨'} ${esc(j.text.slice(0, 90))}${j.text.length > 90 ? '…' : ''}</span><button class="btn ghost sm" data-jdel="${j.id}" aria-label="Delete entry">✕</button></div>`).join('')}` : ''}
    </div>
  </div>`;
}

// ------------------------------------------------------------------ 3. Break It Down
function planForToday() {
  const today = todayStr(); const soon = addDays(today, 1);
  const todo = S.data.tasks.filter((t) => t.status === 'todo');
  const score = (t) => {
    const dueSoon = t.due_date <= soon; // today, tomorrow or carried over
    return (dueSoon ? 2 : 0) + (t.important ? 1 : 0);
  };
  const label = (t) => {
    const dueSoon = t.due_date <= soon;
    if (dueSoon && t.important) return ['Due soon · important', 'carried'];
    if (dueSoon) return [t.due_date < today ? 'Carried over' : t.due_date === today ? 'Due today' : 'Due tomorrow', 'blue'];
    if (t.important) return ['Important', ''];
    return null;
  };
  return todo.sort((a, b) => score(b) - score(a) || deadlineOf(a) - deadlineOf(b)).slice(0, 3).map((t) => ({ t, label: label(t) }));
}

function stepDates(n, deadline) {
  const today = todayStr();
  if (!deadline || deadline < today) return Array.from({ length: n }, (_, i) => addDays(today, i));
  const span = Math.max(0, daysBetween(today, deadline));
  return Array.from({ length: n }, (_, i) => addDays(today, Math.round(((i + 1) * span) / n)));
}

function renderBreakdown() {
  const b = S.bd; const r = b.result;
  const dates = r && r.steps ? stepDates(r.steps.length, b.deadline) : [];
  const plan = planForToday();
  $('#sec-breakdown').innerHTML = `
  <div class="sec-head"><h1>🧩 Break It Down</h1><p>Stuck on where to begin? Describe the task and get five clear, ordered steps, plus the very first thing to do.</p></div>
  <div class="grid g2">
    <div class="card">
      <h2>What do you want to get done?</h2>
      <form id="bdForm">
        <textarea name="task" required maxlength="1000" placeholder="e.g. Write my 1500-word sociology essay on social media and identity" aria-label="Task description">${esc(b.task)}</textarea>
        <div class="row" style="margin-top:.5rem">
          <div><label class="f" for="bdDeadline">Final deadline (optional)</label><input type="date" id="bdDeadline" name="deadline" value="${esc(b.deadline)}" min="${todayStr()}"></div>
          <label class="switch" style="margin-top:1.6rem"><input type="checkbox" name="important" ${b.important ? 'checked' : ''}> ⭐ This is important</label>
        </div>
        <button class="btn" type="submit" style="margin-top:.8rem" ${b.loading ? 'disabled' : ''}>${b.loading ? 'Thinking it through…' : 'Break it down'}</button>
        <span class="small muted" style="margin-left:.5rem">${S.data.aiEnabled ? '✨ AI-assisted' : ''}</span>
      </form>
    </div>
    <div class="card lav">
      <h2>🌤️ Plan for today</h2>
      <p class="small muted">Up to three tasks to focus on, chosen by how soon they're due and whether you marked them important.</p>
      ${plan.length ? `<ul class="tasklist">${plan.map(({ t, label }) => `<li class="task"><div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${label ? `<span class="tag ${label[1]}">${label[0]}</span>` : '<span class="tag mint">When you\'re ready</span>'}<span>📅 ${fmtDate(t.due_date)}${t.due_time ? ` · ${t.due_time}` : ''}</span></div></div>
        <div class="actions"><button class="btn white sm" data-bdtask="${t.id}">Break it down</button></div></li>`).join('')}</ul>` : '<div class="empty">No pending tasks. Add one on your dashboard or break something down here.</div>'}
    </div>
    ${r && r.question ? `<div class="card span2 blue"><h3>One quick question</h3><p>${esc(r.question)}</p>
      <form id="bdAnswer" class="row"><input type="text" name="answer" style="flex:1" required maxlength="500" placeholder="Your answer…" aria-label="Your answer"><button class="btn" type="submit">Continue</button></form></div>` : ''}
    ${r && r.steps ? `<div class="card span2">
      <h2>${esc(r.title)}</h2><p>${esc(r.intro)}</p>
      ${r.source === 'ai' ? '<p class="small muted">✨ Planned with AI for this specific task.</p>' : S.data.aiEnabled ? '<p class="small muted">The AI couldn\'t answer just now, so these steps come from the built-in planner. Try again in a minute for a plan made for this exact task.</p>' : ''}
      <h3>Your 5 steps</h3>
      <ol class="steps">${r.steps.map((s, i) => `<li><div class="h">${esc(s.heading)}</div><div>${esc(s.detail)}</div><div class="small muted" style="margin-top:.3rem">📅 Aim for ${fmtDate(dates[i])}</div></li>`).join('')}</ol>
      <div class="firstgoal">👉 Your first goal: ${esc(r.firstGoal)}</div>
      <div class="row" style="margin-top:1rem"><button class="btn" id="bdAddAll">Add all 5 steps to My tasks</button><button class="btn ghost" id="bdFocus">Start a focus session</button><button class="btn ghost" id="bdReset">Start over</button></div>
    </div>` : ''}
  </div>`;
}

async function runBreakdown() {
  S.bd.loading = true; renderBreakdown();
  try {
    const res = await api('POST', '/api/breakdown', { task: S.bd.task, context: S.bd.context });
    S.bd.result = res;
  } catch (e) { toast(`⚠️ ${e.message}`); }
  S.bd.loading = false; renderBreakdown();
  const out = $('#sec-breakdown .steps') || $('#bdAnswer');
  if (out) out.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
}

// ------------------------------------------------------------------ 4. Focus Mode
function fmtClock(sec) { return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
function renderFocus() {
  const f = S.focus; const d = S.data;
  const recent = d.sessions.slice(0, 6);
  $('#sec-focus').innerHTML = `
  <div class="sec-head"><h1>⏱️ Focus Mode</h1><p>Pick a length, press start, and give one thing your full attention. Breaks are part of the plan.</p></div>
  <div class="grid g2">
    <div class="card span2" style="text-align:center">
      <div class="chips" style="justify-content:center">${[25, 50].map((m) => `<button class="chip" data-len="${m}" aria-pressed="${f.length === m}">${m} minutes</button>`).join('')}
        <span class="row"><input type="number" id="customLen" min="1" max="180" placeholder="Custom" style="width:100px" aria-label="Custom minutes" value="${![25, 50].includes(f.length) ? f.length : ''}"><button class="btn ghost sm" id="setCustom">Set</button></span></div>
      <div class="timer" id="timerDisplay" aria-live="off">${fmtClock(f.remaining)}</div>
      <div class="row" style="justify-content:center">
        ${f.running ? '<button class="btn" id="pauseBtn">Pause</button>' : `<button class="btn" id="startBtn">${f.remaining < f.length * 60 ? 'Resume' : 'Start'}</button>`}
        <button class="btn ghost" id="resetBtn">Reset</button>
        <button class="btn ghost" id="interruptBtn">Log interruption <span class="tag" id="intCount">${f.interruptions}</span></button>
      </div>
      <p class="small muted" style="margin-top:.8rem">Leaving this tab during a session counts as an interruption. No judgement, it just helps you see patterns.</p>
    </div>
    <div class="card blue"><h3>📵 About blocking apps</h3><p class="small">A website can't block other apps. For deeper focus, turn on your phone's built-in <b>Focus</b> (iPhone) or <b>Digital Wellbeing / Focus mode</b> (Android), or <b>Screen Time</b> limits, before you start.</p></div>
    <div class="card"><h3>Recent sessions</h3>${recent.length ? recent.map((s) => `<div class="kv small"><span>${fmtDate(s.day)}</span><span>${s.minutes} min · ${s.interruptions} interruption${s.interruptions === 1 ? '' : 's'}</span></div>`).join('') : '<div class="empty">Your sessions will appear here.</div>'}</div>
  </div>`;
}
function tickFocus() {
  const f = S.focus;
  if (!f.running) return;
  f.remaining = Math.max(0, Math.round((f.endAt - Date.now()) / 1000));
  const el = $('#timerDisplay'); if (el) el.textContent = fmtClock(f.remaining);
  document.title = `${fmtClock(f.remaining)} · Start Now`;
  if (f.remaining <= 0) finishFocus();
}
async function finishFocus() {
  const f = S.focus;
  f.running = false; document.title = 'Start Now · A calm study companion';
  const minutes = f.length;
  await act(() => api('POST', '/api/sessions', { day: todayStr(), minutes, interruptions: f.interruptions }));
  f.remaining = f.length * 60; f.interruptions = 0;
  await refresh();
  if (S.section === 'focus') renderFocus();
  celebrate('medium', `Focus session complete: ${minutes} minutes!`);
  await ensureAch('focus_started', 'Focus started');
  notifyLocal('Focus session complete 🎉', 'Time for a short break: stretch, drink water, look away from the screen.');
  setTimeout(() => modal(`<div class="big-emoji">🧘</div><h2>Break time</h2><p style="text-align:center">You earned it. Try one of these for 5 minutes:</p>
    <ul><li>🙆 Stand up and stretch</li><li>💧 Drink some water</li><li>👀 Look at something 20 feet away for 20 seconds</li></ul>
    <div class="row" style="justify-content:center"><button class="btn" data-x>Got it</button></div>`, (m, close) => { m.querySelector('[data-x]').onclick = close; }), 1500);
  const total = S.data.sessions.filter((s) => s.day === todayStr()).reduce((a, s) => a + s.minutes, 0);
  if (total >= (settings().focusGoal || 30) && await addMilestone(`focus-${todayStr()}`)) {
    await ensureAch('focus_goal', 'Daily focus goal');
    setTimeout(() => celebrate('big', 'Daily focus goal reached!', `${total} focused minutes today.`), 3200);
  }
}
document.addEventListener('visibilitychange', () => {
  const f = S.focus;
  if (!f.running) return;
  if (document.hidden) { f.awayAt = Date.now(); f.interruptions++; }
  else if (f.awayAt) {
    f.awayAt = 0;
    const el = $('#intCount'); if (el) el.textContent = f.interruptions;
    popup('👋 Welcome back!', 'Leaving the tab counted as an interruption. Your timer kept going. Pick up where you left off.');
  }
});

// ------------------------------------------------------------------ 5. Emotional First Aid
const RESETS = {
  '😵 Overwhelm': ['Write down everything on your mind, then circle just one thing.', 'Do that one thing for 10 minutes. Nothing else counts right now.', 'Remind yourself: you only need the next step, not the whole staircase.'],
  '🪫 Low energy': ['Drink a glass of water and eat something small.', 'Step outside or open a window for 3 minutes of fresh air.', 'Pick the easiest task on your list and do only that.'],
  '🌀 Restlessness': ['Move for 2 minutes: a quick walk, stretch or a few jumps.', 'Put on instrumental music and set a 15-minute timer.', 'Work standing up or in a new spot for a change of scene.'],
  '🧱 Feeling stuck': ['Explain the problem out loud, as if to a friend.', 'Write the worst possible first sentence on purpose, then improve it.', 'Use Break It Down to split the task into five steps.'],
};
function renderFirstAid() {
  const kind = KIND_TALK[S.kindIdx % KIND_TALK.length];
  $('#sec-firstaid').innerHTML = `
  <div class="sec-head"><h1>💜 Emotional First Aid</h1><p>Tools for any moment: reset when things feel heavy, or recharge and build on a good moment.</p>
    <div class="strip"><span>Notice</span><span>→ Understand</span><span>→ Appreciate</span><span>→ Take a step</span></div></div>
  <h2>🔄 Reset</h2>
  <div class="grid g2">
    <div class="card lav" style="text-align:center"><h3>🌬️ Guided breathing</h3><p class="small">Breathe in for 4, hold for 2, out for 6.</p>
      <div class="breath" id="breathCircle">${S.breathing ? 'Breathe in' : 'Ready'}</div>
      <button class="btn" id="breathBtn">${S.breathing ? 'Stop' : 'Start breathing'}</button></div>
    <div class="card"><h3>🖐️ 5-4-3-2-1 grounding</h3><p class="small muted">Tick each one as you notice it.</p>
      ${[['5', 'things you can see'], ['4', 'things you can touch'], ['3', 'things you can hear'], ['2', 'things you can smell'], ['1', 'thing you can taste']].map(([n, t], i) => `<label class="switch" style="margin:.4rem 0"><input type="checkbox" data-ground="${i}" ${S.grounding.has(i) ? 'checked' : ''}> <b>${n}</b> ${t}</label>`).join('')}
      ${S.grounding.size === 5 ? '<p class="tag mint">Nicely done. Notice how you feel now.</p>' : ''}</div>
    <div class="card span2"><h3>⚡ Quick resets</h3><div class="grid g3">${Object.entries(RESETS).map(([k, tips]) => `<div class="card flat"><b>${k}</b><ul class="small" style="padding-left:1.1rem">${tips.map((t) => `<li>${t}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="small muted" style="margin-top:.8rem">💬 If difficult feelings are heavy or last a while, talking to a campus counsellor or someone you trust can really help. You don't have to handle it alone.</p></div>
  </div>
  <h2 style="margin-top:1.4rem">🔋 Recharge</h2>
  <div class="grid g3">
    <div class="card blush"><h3>💬 Kind self-talk</h3><p class="serif" style="font-size:1.15rem">“${esc(kind)}”</p><button class="btn white sm" id="kindNext">Another one</button></div>
    <div class="card"><h3>🌼 Savour a good moment</h3><textarea id="savourText" placeholder="Describe a good moment from today…" maxlength="1000" aria-label="Good moment"></textarea><button class="btn sm" id="savourBtn" style="margin-top:.5rem">Save as gratitude</button></div>
    <div class="card blue"><h3>🚀 Use your energy</h3><p class="small">Feeling good? Ride the wave with a short focus sprint.</p><button class="btn" id="sprintBtn">Start a 15-minute sprint</button></div>
  </div>
  <div class="card lav" style="margin-top:1rem"><h3>👣 Your next step</h3><div class="row"><button class="btn" data-go="focus">Start a focus session</button><button class="btn white" data-go="breakdown">Break a task down</button><button class="btn white" data-go="dashboard">Review my tasks</button></div></div>`;
}
let breathTimer = null;
function runBreath() {
  const el = $('#breathCircle');
  const phases = [['Breathe in', 4000, 'scale(1)'], ['Hold', 2000, 'scale(1)'], ['Breathe out', 6000, 'scale(.6)']];
  let i = 0;
  const step = () => {
    if (!S.breathing) return;
    const [label, ms, tr] = phases[i % 3];
    const c = $('#breathCircle');
    if (c) { c.textContent = label; c.style.transitionDuration = `${ms}ms`; c.style.transform = tr; }
    i++; breathTimer = setTimeout(step, ms);
  };
  if (el) step();
}

// ------------------------------------------------------------------ 6. Study Together
function renderTogether() {
  const d = S.data; const gf = S.groupForm;
  const groupCard = (g) => {
    const joined = g.members.filter((m) => m.joined);
    let pct; let progressText;
    if (g.type === 'shared') {
      const fin = g.members.filter((m) => m.finished_at).length;
      pct = g.members.length ? (fin / g.members.length) * 100 : 0; progressText = `${fin} of ${g.members.length} finished`;
    } else {
      const fin = g.tasks.filter((t) => t.completed_at).length;
      pct = g.tasks.length ? (fin / g.tasks.length) * 100 : 0; progressText = `${fin} of ${g.tasks.length} parts done`;
    }
    const me = g.members.find((m) => m.isMe);
    const status = (m) => (m.finished_at ? '✅ Finished' : m.joined ? '⏳ Working on it' : '✉️ Invited · not joined yet');
    const firstDone = g.type === 'divided' ? [...g.tasks].filter((t) => t.completed_at).sort((a, b) => new Date(a.completed_at) - new Date(b.completed_at))[0] : null;
    return `<div class="card ${g.completed_at ? 'blush' : ''}">
      <div class="row between"><h3>${esc(g.name)}</h3><span class="tag ${g.type === 'shared' ? '' : 'blue'}">${g.type === 'shared' ? 'Shared goal' : 'Divided tasks'}</span></div>
      <p><b>${esc(g.goal)}</b></p>
      ${g.completed_at ? '<p class="tag mint">🎉 TEAM GOAL ACHIEVED! Everyone made it!</p>' : ''}
      ${g.session_at ? `<p class="small">🗓️ ${fmtDT(g.session_at)} · ${g.duration_min} min</p>` : ''}
      <a class="btn white sm" href="${esc(g.calendarLink)}" target="_blank" rel="noopener">📅 Add to Google Calendar</a>
      <div class="small muted" style="margin-top:.8rem">${progressText}</div><div class="bar"><i style="width:${pct}%"></i></div>
      ${g.type === 'shared' ? `<div style="margin-top:.6rem">${g.members.map((m) => `<div class="kv small"><span>${esc(m.name)}${m.isMe ? ' (you)' : ''}</span><span>${status(m)}</span></div>`).join('')}</div>
        ${me && !me.finished_at ? `<button class="btn" data-gfinish="${g.id}" style="margin-top:.7rem">I've finished</button>` : ''}`
      : `<div style="margin-top:.6rem">${g.tasks.map((t) => { const who = g.members.find((m) => m.email === t.assignee_email); const mine = me && me.email === t.assignee_email; return `<div class="kv small"><span>${t.completed_at ? '✅' : '⬜'} ${esc(t.title)} <span class="muted">· ${esc(who ? who.name : t.assignee_email)}${mine ? ' (you)' : ''}${firstDone && firstDone.id === t.id ? ' 🥇' : ''}</span></span>${mine && !t.completed_at ? `<button class="btn sm" data-gpart="${g.id}:${t.id}">Mark my part done</button>` : `<span>${t.completed_at ? fmtDT(t.completed_at) : ''}</span>`}</div>`; }).join('')}</div>
        <div class="small muted" style="margin-top:.4rem">Members: ${g.members.map((m) => `${esc(m.name)}${m.joined ? '' : ' (invited)'}`).join(', ')}</div>`}
      <div class="row" style="margin-top:.8rem">
        ${g.isOwner ? `<button class="btn ghost sm" data-ginvite="${g.id}">Invite more</button>${g.members.some((m) => !m.joined) ? `<button class="btn ghost sm" data-gresend="${g.id}">Resend invites</button>` : ''}<button class="btn danger sm" data-gdel="${g.id}">Delete group</button>` : `<button class="btn ghost sm" data-gleave="${g.id}">Leave group</button>`}
      </div>
      <p class="small muted">${joined.length} of ${g.members.length} joined</p>
    </div>`;
  };
  const wk = last7();
  const weekDone = d.tasks.filter((t) => t.status === 'done' && t.completed_at && wk.includes(dayOf(t.completed_at))).length;
  const weekFocus = d.sessions.filter((s) => wk.includes(s.day)).reduce((a, s) => a + s.minutes, 0);
  const weekChecks = d.checks.filter((c) => wk.includes(c.day)).length;

  $('#sec-together').innerHTML = `
  <div class="sec-head"><h1>🤝 Study Together</h1><p>Set goals with friends and keep each other going. Everyone moves at their own pace, and every finish is worth celebrating.</p></div>
  <div class="grid g2">
    <div class="card lav">
      <h2>Create a group goal</h2>
      <form id="groupForm">
        <label class="f" for="gName">Group name</label><input id="gName" name="name" type="text" required maxlength="80" placeholder="e.g. DBMS project crew" style="width:100%">
        <label class="f">Type</label>
        <div class="chips"><button type="button" class="chip" data-gtype="shared" aria-pressed="${gf.type === 'shared'}">Shared goal · everyone does the same</button><button type="button" class="chip" data-gtype="divided" aria-pressed="${gf.type === 'divided'}">Divided tasks · split the work</button></div>
        <label class="f" for="gGoal">Goal</label><input id="gGoal" name="goal" type="text" required maxlength="300" placeholder="e.g. Finish chapter 4 practice problems" style="width:100%">
        <label class="f" for="gEmails">Friends' emails</label><input id="gEmails" name="emails" type="text" placeholder="friend1@gmail.com, friend2@gmail.com" style="width:100%">
        <p class="small muted">They'll get an email invite with a Google Calendar link. If they don't have an account yet, signing in with that Google email links them to the group automatically.</p>
        ${gf.type === 'divided' ? `<label class="f">Parts and who does each</label>
          ${gf.parts.map((p, i) => `<div class="row" style="margin-bottom:.4rem"><input type="text" data-ptitle="${i}" value="${esc(p.title)}" placeholder="Part ${i + 1}" style="flex:2" aria-label="Part title"><input type="email" data-pemail="${i}" value="${esc(p.email)}" placeholder="assignee email (blank = you)" style="flex:2" aria-label="Assignee email"><button type="button" class="btn ghost sm" data-prm="${i}" aria-label="Remove part">✕</button></div>`).join('')}
          <button type="button" class="btn white sm" id="addPart">+ Add part</button>` : ''}
        <label class="f">Study session time (for the calendar invite, optional)</label>
        <div class="row"><input type="date" name="session_date" min="${todayStr()}" aria-label="Session date"><input type="time" name="session_time" aria-label="Session time"><select name="duration_min" aria-label="Duration">${[30, 60, 90, 120, 180].map((m) => `<option value="${m}" ${m === 60 ? 'selected' : ''}>${m} min</option>`).join('')}</select></div>
        <button class="btn" type="submit" style="margin-top:1rem">Create & send invites</button>
      </form>
    </div>
    <div class="stack">
      <h2>Your groups</h2>
      ${d.groups.length ? d.groups.map(groupCard).join('') : '<div class="card"><div class="empty">No groups yet. Create one and invite friends by email.</div></div>'}
    </div>
  </div>
  <h2 style="margin-top:1.6rem">Preview <span class="tag">Coming soon</span></h2>
  <p class="small muted">Co-working rooms are a preview. Accountability partners and your weekly summary use your own data.</p>
  <div class="grid g3">
    <div class="card"><h3>🏠 Co-working rooms</h3>${PREVIEW_ROOMS.map((r) => { const inR = S.rooms.has(r.id); return `<div class="kv small"><span><b>${r.name}</b><br><span class="muted">${r.desc} · ${r.people + (inR ? 1 : 0)} studying</span></span><button class="btn ${inR ? 'ghost' : ''} sm" data-room="${r.id}">${inR ? 'Leave' : 'Join'}</button></div>`; }).join('')}</div>
    <div class="card"><h3>🤜🤛 Accountability partners</h3>
      ${d.partners.length ? d.partners.map((p) => `<div style="margin:.5rem 0"><div class="row between small"><b>${esc(p.name)}</b><span>${p.progress}/${p.target} <button class="btn sm" data-pplus="${p.id}" aria-label="Add one">+1</button> <button class="btn ghost sm" data-pdel="${p.id}" aria-label="Remove partner">✕</button></span></div><div class="bar"><i style="width:${(p.progress / p.target) * 100}%"></i></div></div>`).join('') : '<div class="empty">Add a friend you check in with.</div>'}
      <form class="row" id="partnerForm" style="margin-top:.5rem"><input name="name" type="text" placeholder="Name" required maxlength="60" style="flex:1" aria-label="Partner name"><input name="target" type="number" min="1" max="100" value="5" style="width:70px" aria-label="Shared target"><button class="btn sm" type="submit">Add</button></form></div>
    <div class="card blue"><h3>📅 Weekly check-in summary</h3>
      <div class="kv small"><span>Tasks completed</span><b>${weekDone}</b></div><div class="kv small"><span>Focus minutes</span><b>${weekFocus}</b></div>
      <div class="kv small"><span>Check-ins</span><b>${weekChecks}/7</b></div><div class="kv small"><span>Group goals active</span><b>${d.groups.filter((g) => !g.completed_at).length}</b></div>
      <p class="small muted">Share this with your partner when you check in.</p></div>
  </div>`;
}

// ------------------------------------------------------------------ 7. My Progress
function renderProgress() {
  const d = S.data; const days = last7();
  const doneOn = (day) => d.tasks.filter((t) => t.status === 'done' && t.completed_at && dayOf(t.completed_at) === day).length;
  const counts = days.map(doneOn); const max = Math.max(1, ...counts);
  const active = days.filter((day) => doneOn(day) || d.checks.some((c) => c.day === day) || d.sessions.some((s) => s.day === day) || d.journal.some((j) => j.day === day)).length;
  const focusWeek = d.sessions.filter((s) => days.includes(s.day)).reduce((a, s) => a + s.minutes, 0);
  const prevDays = days.map((x) => addDays(x, -7));
  const thisWeek = counts.reduce((a, b) => a + b, 0); const lastWeek = prevDays.map(doneOn).reduce((a, b) => a + b, 0);
  const checksWeek = d.checks.filter((c) => days.includes(c.day)).length;
  const winsWeek = d.journal.filter((j) => days.includes(j.day)).length;
  const strengths = [];
  if (thisWeek > lastWeek) strengths.push(`You completed ${thisWeek} tasks this week, more than last week (${lastWeek}).`);
  else if (thisWeek) strengths.push(`You completed ${thisWeek} task${thisWeek > 1 ? 's' : ''} this week.`);
  if (focusWeek) strengths.push(`You focused for ${focusWeek} minutes this week.`);
  if (active) strengths.push(`You showed up on ${active} of the last 7 days.`);
  if (checksWeek) strengths.push(`You checked in with yourself ${checksWeek} time${checksWeek > 1 ? 's' : ''}.`);
  if (winsWeek) strengths.push(`You noted ${winsWeek} win${winsWeek > 1 ? 's' : ''}, reflection${winsWeek > 1 ? 's' : ''} or moment${winsWeek > 1 ? 's' : ''} of gratitude.`);
  const carried = d.tasks.filter(isCarried).length;
  const growth = carried > 2 ? `A few tasks have carried over. Try breaking the biggest one into steps.`
    : !focusWeek ? 'Try one 25-minute focus session this week and see how it feels.'
      : !checksWeek ? 'A one-minute check-in can help you spot what affects your energy.'
        : 'Keep the rhythm going. Consider raising your daily focus goal a little.';
  const count = (arr) => arr.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
  const feel = Object.entries(count(d.checks.flatMap((c) => c.feelings))).sort((a, b) => b[1] - a[1]);
  const infl = Object.entries(count(d.checks.flatMap((c) => c.influences))).sort((a, b) => b[1] - a[1]);
  const have = new Set(d.achievements.map((a) => a.key));
  const extra = d.achievements.filter((a) => !ACHIEVEMENTS.some(([k]) => k === a.key));

  $('#sec-progress').innerHTML = `
  <div class="sec-head"><h1>📈 My Progress</h1><p>Your patterns, strengths and wins. Progress isn't a straight line, and every bit of it counts.</p></div>
  <div class="grid g2">
    <div class="card"><h3>Tasks completed · last 7 days</h3>
      <div class="chart">${days.map((day, i) => `<div class="col"><div class="val">${counts[i]}</div><div class="colbar" style="height:${(counts[i] / max) * 75}%"></div><div class="lbl">${new Date(`${day}T12:00`).toLocaleDateString(undefined, { weekday: 'short' })}</div></div>`).join('')}</div></div>
    <div class="card blue"><h3>Study consistency</h3>
      <div class="row" style="gap:2rem"><div><div class="serif" style="font-size:2.4rem;font-weight:700">${active}<span class="muted" style="font-size:1.2rem">/7</span></div><div class="small muted">days active</div></div>
      <div><div class="serif" style="font-size:2.4rem;font-weight:700">${focusWeek}</div><div class="small muted">focus minutes this week</div></div></div>
      <div class="bar" style="margin-top:1rem"><i style="width:${(active / 7) * 100}%"></i></div></div>
    <div class="card lav"><h3>💪 Strengths & growth</h3>${strengths.length ? `<ul>${strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="muted">Your strengths will appear here as you use Start Now.</p>'}<p><b>🌱 A gentle idea:</b> ${esc(growth)}</p></div>
    <div class="card"><h3>What influences you</h3>${feel.length || infl.length ? `<label class="f">Feelings</label><div class="chips">${feel.map(([k, v]) => `<span class="tag">${esc(k)} × ${v}</span>`).join('')}</div><label class="f">Influences</label><div class="chips">${infl.map(([k, v]) => `<span class="tag blue">${esc(k)} × ${v}</span>`).join('')}</div>` : '<div class="empty">Check-ins will build this picture.</div>'}</div>
    <div class="card span2"><h3>🏆 Achievements</h3><div class="ach-grid">
      ${ACHIEVEMENTS.map(([k, e, l]) => `<div class="ach ${have.has(k) ? 'on' : 'off'}"><div class="e">${e}</div><div class="small"><b>${l}</b></div></div>`).join('')}
      ${extra.map((a) => `<div class="ach on"><div class="e">${a.key.startsWith('team_goal') ? '🤝' : a.key.startsWith('week') ? '📆' : '⭐'}</div><div class="small"><b>${esc(a.label)}</b></div></div>`).join('')}
    </div></div>
    <div class="card span2"><h3>📓 Wins, gratitude & reflections</h3>${d.journal.length ? d.journal.slice(0, 10).map((j) => `<div class="kv small"><span>${REFLECT[j.type]?.e || '✨'} <b>${REFLECT[j.type]?.label || j.type}</b> · ${esc(j.text)}</span><span class="muted">${fmtDate(j.day)}</span></div>`).join('') : '<div class="empty">Entries from Reflect and Small wins will show here.</div>'}</div>
  </div>`;
}

// ------------------------------------------------------------------ profile (setup after first sign-in + My profile)
function initials(name) { return (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'; }
function avatarHtml(u) { return u.avatar ? `<img src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(initials(u.name)); }
function updateAvatar() { const b = $('#profileBtn'); if (b && S.data) b.innerHTML = avatarHtml(S.data.user); }

function profileFields(u, prefix) {
  return `
    <div class="full"><label class="f" for="${prefix}-name">Your name <span class="req">*</span></label>
      <input id="${prefix}-name" name="name" type="text" required minlength="2" maxlength="80" value="${esc(u.name || '')}" autocomplete="name"></div>
    <div><label class="f" for="${prefix}-age">Age <span class="req">*</span></label>
      <input id="${prefix}-age" name="age" type="number" required min="15" max="100" inputmode="numeric" value="${u.age ?? ''}"></div>
    <div><label class="f" for="${prefix}-year">Year of study</label>
      <select id="${prefix}-year" name="study_year"><option value="">Choose…</option>${STUDY_YEARS.map((y) => `<option ${u.study_year === y ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
    <div class="full"><label class="f" for="${prefix}-college">College or university</label>
      <input id="${prefix}-college" name="college" type="text" maxlength="120" value="${esc(u.college || '')}" placeholder="e.g. IIT Madras"></div>
    <div class="full"><label class="f" for="${prefix}-course">Course</label>
      <input id="${prefix}-course" name="course" type="text" maxlength="120" value="${esc(u.course || '')}" placeholder="e.g. B.Tech Computer Science"></div>`;
}
const profilePayload = (f) => ({ name: f.name.value.trim(), age: f.age.value, study_year: f.study_year.value, college: f.college.value.trim(), course: f.course.value.trim() });

function showSetup() {
  const u = S.data.user;
  $('#app').classList.add('hidden');
  $('#setup').classList.remove('hidden');
  $('#setupForm').innerHTML = `
    <div class="row" style="margin-bottom:.4rem"><div class="avatar-lg">${avatarHtml(u)}</div><div><b>${esc(u.email)}</b><div class="small muted">Signed in with Google</div></div></div>
    <div class="pform">${profileFields(u, 'su')}</div>
    <p class="small muted"><span class="req">*</span> required. Only you and the Start Now admins can see these details.</p>
    <button class="btn" type="submit" style="width:100%;justify-content:center;margin-top:.4rem">Start using Start Now →</button>`;
  $('#su-name').focus();
}

function renderProfile() {
  const u = S.data.user;
  const joined = new Date(u.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  $('#sec-profile').innerHTML = `
  <div class="sec-head"><h1>👤 My profile</h1><p>Update your details any time. Changes save to your account on every device.</p></div>
  <div class="grid g2">
    <form class="card" id="profileForm">
      <div class="row" style="margin-bottom:.5rem"><div class="avatar-lg">${avatarHtml(u)}</div><div><h2 style="margin:0">${esc(u.name)}</h2><div class="small muted">${[u.age ? `${u.age} years` : '', u.study_year, u.course, u.college].filter(Boolean).map(esc).join(' · ')}</div></div></div>
      <div class="pform">${profileFields(u, 'pf')}</div>
      <button class="btn" type="submit" style="margin-top:1rem">Save changes</button>
    </form>
    <div class="stack">
      <div class="card blue"><h3>🔐 Account</h3>
        <div class="kv small"><span>Email</span><b>${esc(u.email)}</b></div>
        <div class="kv small"><span>Sign-in</span><span>Google</span></div>
        <div class="kv small"><span>Member since</span><span>${joined}</span></div>
        <div class="kv small"><span>Time zone</span><span>${esc(u.tz)}</span></div>
        <p class="small muted">Your photo and email come from your Google account.</p></div>
      <div class="card"><h3>⚙️ Reminders & celebrations</h3><p class="small muted">Reminder timing, notifications, celebration animations and your daily focus goal are on your dashboard.</p><button class="btn ghost sm" data-go="dashboard">Open dashboard settings</button></div>
      <div class="card lav"><h3>🔒 Privacy</h3><p class="small">Your tasks, check-ins and reflections are private to you. Study group members only see your name and group progress. Start Now admins can view your data to support the service and research.</p></div>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ notifications (in-app + push)
function updateBell() {
  const n = S.data.notifications.filter((x) => !x.seen).length;
  const b = $('#bellCount'); b.textContent = n; b.classList.toggle('hidden', n === 0);
}
function renderNotifPanel() {
  const list = S.data.notifications;
  $('#notifPanel').innerHTML = `<div class="row between"><h3>Notifications</h3><button class="btn ghost sm" id="markAll">Mark all read</button></div>
    ${list.length ? list.map((n) => `<div class="notif ${n.seen ? '' : 'unseen'}"><div class="nt">${esc(n.title)}</div>${n.body ? `<div class="small muted">${esc(n.body)}</div>` : ''}<div class="small muted">${fmtDT(n.created_at)}</div></div>`).join('') : '<div class="empty">Nothing yet.</div>'}`;
}
async function handleNotifications(list) {
  const fresh = list.filter((n) => !n.seen && !S.shownNotifs.has(n.id)).reverse();
  if (!fresh.length) return;
  fresh.forEach((n) => S.shownNotifs.add(n.id));
  fresh.slice(-3).forEach((n) => {
    if (n.level === 'big') celebrate('big', n.title, n.body);
    else {
      const el = popup(n.title, n.body, n.kind === 'reminder' ? '<div class="row" style="margin-top:.5rem"><button class="btn sm" data-pgo="dashboard">See tasks</button><button class="btn ghost sm" data-pgo="breakdown">Break it down</button></div>' : '');
      el.querySelectorAll('[data-pgo]').forEach((b) => { b.onclick = () => { el.remove(); go(b.dataset.pgo); }; });
    }
  });
  if (fresh.length > 3) toast(`…and ${fresh.length - 3} more in 🔔`);
  await api('POST', '/api/notifications/seen', { ids: fresh.map((n) => n.id) }).catch(() => {});
  fresh.forEach((n) => { n.seen = true; });
  updateBell();
  if (fresh.some((n) => n.kind === 'group' || n.kind === 'reminder')) refresh();
}
async function pollNotifications() {
  if (!S.data || document.hidden) return;
  try {
    const { notifications } = await api('GET', '/api/notifications');
    S.data.notifications = notifications;
    updateBell();
    await handleNotifications(notifications);
  } catch { /* offline: try again later */ }
}
function notifyLocal(title, body) {
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try { new Notification(title, { body, icon: '/icon.svg' }); } catch { /* some mobile browsers only allow SW notifications */ }
  }
}
function urlB64ToUint8(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
async function subscribePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !S.data.vapidPublicKey) return false;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(S.data.vapidPublicKey) });
  await api('POST', '/api/push/subscribe', { subscription: sub.toJSON() });
  return true;
}
async function enableNotifications() {
  if (!('Notification' in window)) { toast('This browser does not support notifications.'); return; }
  let p = 'denied';
  try { p = await Notification.requestPermission(); } catch { /* blocked in this browser */ }
  if (p === 'granted') { await subscribePush().catch((e) => console.warn(e)); toast('🔔 Notifications are on.'); }
  else toast('Notifications were not allowed. You will still see reminders here.');
  if (S.section === 'dashboard') renderDashboard();
}
function ensureNotifyPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    const el = popup('🔔 Want reminders on this device?', 'Allow notifications so we can remind you even when this tab is closed.', '<div class="row" style="margin-top:.5rem"><button class="btn sm" data-en>Turn on</button></div>');
    el.querySelector('[data-en]').onclick = () => { el.remove(); enableNotifications(); };
  }
}

// ------------------------------------------------------------------ events
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, a, input[type="checkbox"]');
  if (!t) return;
  const ds = t.dataset;

  if (ds.go) { go(ds.go); return; }
  if (ds.dtab) {
    S.doneTab = ds.dtab;
    $$('[data-dtab]').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    $('#panel-done').hidden = ds.dtab !== 'done'; $('#panel-later').hidden = ds.dtab !== 'later';
    return;
  }
  if (ds.act && ds.id) { handleTaskAction(ds.act, ds.id); return; }

  // dashboard
  if (ds.goal) { const g = S.data.goals.find((x) => x.id === Number(ds.goal)); return act(async () => {
    await api('PATCH', `/api/goals/${g.id}`, { achieved: t.checked });
    if (t.checked && await addMilestone(`goal-${g.id}`)) { celebrate('medium', `Goal achieved: ${g.text}`); await ensureAch('goal_achieved', 'Goal achieved'); }
    await refresh();
  }); }
  if (ds.goaldel) { if (await confirmModal({ emoji: '🗑️', title: 'Delete this goal?', yes: 'Delete', danger: true })) act(async () => { await api('DELETE', `/api/goals/${ds.goaldel}`); await refresh(); }); return; }
  if (t.id === 'enableNotif') return enableNotifications();
  if (t.id === 'testNotif') return act(async () => { await api('POST', '/api/push/test', {}); setTimeout(pollNotifications, 800); ensureNotifyPermission(); });
  if (t.id === 'remToggle') return act(async () => { const r = await api('PATCH', '/api/me', { settings: { reminders: t.checked } }); S.data.user.settings = r.settings; toast(t.checked ? 'Reminders on.' : 'Reminders paused.'); });
  if (t.id === 'celebToggle') return act(async () => { const r = await api('PATCH', '/api/me', { settings: { celebrations: t.checked } }); S.data.user.settings = r.settings; });

  // understand yourself
  if (ds.chip) {
    const c = S.checkin; const v = ds.val;
    if (ds.chip === 'energy') c.energy = ENERGY.indexOf(v) + 1;
    else if (['feelings', 'influences'].includes(ds.chip)) c[ds.chip] = c[ds.chip].includes(v) ? c[ds.chip].filter((x) => x !== v) : [...c[ds.chip], v];
    else if (ds.chip === 'step') { c.step = c.step === v ? '' : v; }
    else c[ds.chip] = c[ds.chip] === v ? '' : v;
    c.step = ds.chip === 'step' ? c.step : ($('#ciStep')?.value ?? c.step);
    c.addTask = $('#ciTask')?.checked || false;
    renderUnderstand(); return;
  }
  if (t.id === 'saveCheckin') {
    const c = S.checkin; c.step = $('#ciStep').value.trim(); c.addTask = $('#ciTask').checked;
    return act(async () => {
      await api('PUT', `/api/checkins/${c.day}`, c);
      if (c.addTask && c.step) await api('POST', '/api/tasks', { title: c.step, due_date: todayStr() });
      c.addTask = false;
      await refresh();
      toast('Check-in saved. Thanks for noticing. 💜');
      if (S.data.checks.length >= 3) await ensureAch('three_checkins', '3 check-ins');
    });
  }
  if (ds.rtype) { S.reflectType = ds.rtype; S.reflectPrompt = 0; renderUnderstand(); return; }
  if (t.id === 'nextPrompt') { const keep = $('#reflectText').value; S.reflectPrompt++; renderUnderstand(); $('#reflectText').value = keep; return; }
  if (t.id === 'nextAff') { let a; do { a = pick(AFFIRMATIONS); } while (a === S.affirmation); S.affirmation = a; $('#affText').textContent = `“${a}”`; return; }
  if (t.id === 'saveReflect') {
    const text = $('#reflectText').value.trim(); if (!text) { toast('Write a few words first.'); return; }
    const type = S.reflectType;
    return act(async () => {
      await api('POST', '/api/journal', { type, text, day: todayStr() });
      S.affirmation = pick(REFLECT[type].aff);
      await refresh();
      popup(`${REFLECT[type].e} Saved`, S.affirmation);
      if (type === 'win') await ensureAch('logged_win', 'Logged a win');
      if (type === 'gratitude') await ensureAch('gratitude', 'Gratitude noted');
      if (S.data.journal.length >= 5) await ensureAch('five_reflections', '5 reflections');
    });
  }
  if (ds.jdel) { if (await confirmModal({ emoji: '🗑️', title: 'Delete this entry?', yes: 'Delete', danger: true })) act(async () => { await api('DELETE', `/api/journal/${ds.jdel}`); await refresh(); }); return; }

  // break it down
  if (ds.bdtask) { const tk = S.data.tasks.find((x) => x.id === Number(ds.bdtask)); S.bd = { ...S.bd, task: tk.title, deadline: tk.due_date >= todayStr() ? tk.due_date : '', important: tk.important, result: null, context: '' }; runBreakdown(); return; }
  if (t.id === 'bdReset') { S.bd = { result: null, task: '', deadline: '', important: false, context: '', loading: false }; renderBreakdown(); return; }
  if (t.id === 'bdFocus') { go('focus'); return; }
  if (t.id === 'bdAddAll') {
    const r = S.bd.result; const dates = stepDates(r.steps.length, S.bd.deadline);
    const short = S.bd.task.length > 40 ? `${S.bd.task.slice(0, 40)}…` : S.bd.task;
    return act(async () => {
      await api('POST', '/api/tasks/bulk', { tasks: r.steps.map((s, i) => ({ title: `${s.heading} (${short})`, due_date: dates[i], important: S.bd.important })) });
      await refresh(); celebrate('small', 'All 5 steps added to your tasks!');
      t.disabled = true; t.textContent = 'Added ✓';
    });
  }

  // focus
  if (ds.len) { if (S.focus.running) { toast('Pause or reset the timer first.'); return; } S.focus.length = Number(ds.len); S.focus.remaining = S.focus.length * 60; renderFocus(); return; }
  if (t.id === 'setCustom') { const m = parseInt($('#customLen').value, 10); if (!m || m < 1 || m > 180) { toast('Choose 1–180 minutes.'); return; } if (S.focus.running) { toast('Pause or reset the timer first.'); return; } S.focus.length = m; S.focus.remaining = m * 60; renderFocus(); return; }
  if (t.id === 'startBtn') { const f = S.focus; f.running = true; f.endAt = Date.now() + f.remaining * 1000; renderFocus(); ensureAch('focus_started', 'Focus started'); return; }
  if (t.id === 'pauseBtn') { const f = S.focus; tickFocus(); f.running = false; document.title = 'Start Now · A calm study companion'; renderFocus(); return; }
  if (t.id === 'resetBtn') { const f = S.focus; f.running = false; f.remaining = f.length * 60; f.interruptions = 0; document.title = 'Start Now · A calm study companion'; renderFocus(); return; }
  if (t.id === 'interruptBtn') { S.focus.interruptions++; $('#intCount').textContent = S.focus.interruptions; return; }

  // first aid
  if (t.id === 'breathBtn') { S.breathing = !S.breathing; clearTimeout(breathTimer); renderFirstAid(); if (S.breathing) setTimeout(runBreath, 50); return; }
  if (ds.ground !== undefined) { const i = Number(ds.ground); if (t.checked) S.grounding.add(i); else S.grounding.delete(i); renderFirstAid(); return; }
  if (t.id === 'kindNext') { S.kindIdx = (S.kindIdx + 1 + Math.floor(Math.random() * (KIND_TALK.length - 1))) % KIND_TALK.length; renderFirstAid(); return; }
  if (t.id === 'savourBtn') { const text = $('#savourText').value.trim(); if (!text) { toast('Describe the moment first.'); return; } return act(async () => { await api('POST', '/api/journal', { type: 'gratitude', text, day: todayStr() }); await refresh(); toast('🌼 Saved as gratitude.'); await ensureAch('gratitude', 'Gratitude noted'); }); }
  if (t.id === 'sprintBtn') { if (!S.focus.running) { S.focus.length = 15; S.focus.remaining = 900; S.focus.running = true; S.focus.endAt = Date.now() + 900000; } go('focus'); return; }

  // together
  if (ds.gtype) { syncGroupForm(); S.groupForm.type = ds.gtype; renderTogether(); restoreGroupForm(); return; }
  if (t.id === 'addPart') { syncGroupForm(); S.groupForm.parts.push({ title: '', email: '' }); renderTogether(); restoreGroupForm(); return; }
  if (ds.prm !== undefined) { syncGroupForm(); S.groupForm.parts.splice(Number(ds.prm), 1); if (!S.groupForm.parts.length) S.groupForm.parts.push({ title: '', email: '' }); renderTogether(); restoreGroupForm(); return; }
  if (ds.gfinish) {
    if (!await confirmModal({ emoji: '🤨', title: 'Are you sure?', text: "Mark yourself as finished with this group's goal?", yes: "Yes, I've finished", no: 'Not yet' })) return;
    return act(async () => { const r = await api('POST', `/api/groups/${ds.gfinish}/finish`, {}); if (r.celebrate) celebrate(r.celebrate.level, r.celebrate.title, r.celebrate.body); await refresh(); });
  }
  if (ds.gpart) {
    if (!await confirmModal({ emoji: '🤨', title: 'Are you sure?', text: 'Mark your part as done? Your group will be notified.', yes: "Yes, it's done", no: 'Not yet' })) return;
    const [gid, tid] = ds.gpart.split(':');
    return act(async () => { const r = await api('POST', `/api/groups/${gid}/tasks/${tid}/complete`, {}); if (r.celebrate) celebrate(r.celebrate.level, r.celebrate.title, r.celebrate.body); await refresh(); });
  }
  if (ds.gdel) { if (await confirmModal({ emoji: '🗑️', title: 'Delete this group?', text: 'This removes it for every member.', yes: 'Delete group', danger: true })) act(async () => { await api('DELETE', `/api/groups/${ds.gdel}`); await refresh(); }); return; }
  if (ds.gleave) { if (await confirmModal({ emoji: '👋', title: 'Leave this group?', yes: 'Leave', danger: true })) act(async () => { await api('POST', `/api/groups/${ds.gleave}/leave`, {}); await refresh(); }); return; }
  if (ds.ginvite) {
    modal(`<h2>Invite more friends</h2><input type="text" id="moreEmails" placeholder="friend@gmail.com, another@gmail.com" style="width:100%"><div class="row" style="justify-content:flex-end;margin-top:1rem"><button class="btn ghost" data-c>Cancel</button><button class="btn" data-s>Send invites</button></div>`, (m, close) => {
      m.querySelector('[data-c]').onclick = close;
      m.querySelector('[data-s]').onclick = () => act(async () => { const r = await api('POST', `/api/groups/${ds.ginvite}/invite`, { emails: $('#moreEmails', m).value }); close(); showInviteResults(r.invites); await refresh(); });
    });
    return;
  }
  if (ds.gresend) {
    const g = S.data.groups.find((x) => x.id === Number(ds.gresend));
    return act(async () => {
      const pending = g.members.filter((m) => !m.joined);
      let ok = 0; for (const m of pending) { const r = await api('POST', `/api/groups/${g.id}/resend`, { email: m.email }); if (r.ok) ok++; }
      toast(ok ? `✉️ Sent ${ok} invite${ok > 1 ? 's' : ''} again.` : 'Could not send email. Ask your admin to check the email setup.', 3500);
    });
  }
  if (ds.room) { if (S.rooms.has(ds.room)) S.rooms.delete(ds.room); else S.rooms.add(ds.room); renderTogether(); return; }
  if (ds.pplus) return act(async () => { await api('POST', `/api/partners/${ds.pplus}/plus`, {}); await refresh(); celebrate('small', '+1 for your partnership!'); });
  if (ds.pdel) { if (await confirmModal({ emoji: '🗑️', title: 'Remove this partner?', yes: 'Remove', danger: true })) act(async () => { await api('DELETE', `/api/partners/${ds.pdel}`); await refresh(); }); return; }

  // nav
  if (t.id === 'bellBtn') { const p = $('#notifPanel'); p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) renderNotifPanel(); return; }
  if (t.id === 'markAll') return act(async () => { await api('POST', '/api/notifications/seen', { all: true }); S.data.notifications.forEach((n) => { n.seen = true; }); updateBell(); renderNotifPanel(); });
  if (t.id === 'logoutBtn') return act(async () => { await api('POST', '/auth/logout', {}); location.href = '/'; });
});
document.addEventListener('click', (e) => {
  const p = $('#notifPanel');
  if (!p.classList.contains('hidden') && !e.target.closest('#notifPanel') && !e.target.closest('#bellBtn')) p.classList.add('hidden');
});

function syncGroupForm() {
  const f = $('#groupForm'); if (!f) return;
  S.groupForm.values = { name: f.name.value, goal: f.goal.value, emails: f.emails.value, session_date: f.session_date.value, session_time: f.session_time.value, duration_min: f.duration_min.value };
  $$('[data-ptitle]').forEach((el) => { S.groupForm.parts[Number(el.dataset.ptitle)].title = el.value; });
  $$('[data-pemail]').forEach((el) => { S.groupForm.parts[Number(el.dataset.pemail)].email = el.value; });
}
function restoreGroupForm() {
  const f = $('#groupForm'); const v = S.groupForm.values; if (!f || !v) return;
  Object.entries(v).forEach(([k, val]) => { if (f[k]) f[k].value = val; });
}
function showInviteResults(invites) {
  if (!invites || !invites.length) return;
  const lines = invites.map((i) => `<div class="kv small"><span>${esc(i.email)}</span><span>${i.emailSent ? '✉️ Invite emailed' : `⚠️ Email not sent${i.error ? ` (${esc(i.error)})` : ''}`}${i.hasAccount ? ' · added to group' : ' · will join when they sign in'}</span></div>`).join('');
  modal(`<div class="big-emoji">🤝</div><h2>Group ready</h2>${lines}<div class="row" style="justify-content:center;margin-top:1rem"><button class="btn" data-x>Done</button></div>`, (m, close) => { m.querySelector('[data-x]').onclick = close; });
}

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'leadSel') act(async () => { const r = await api('PATCH', '/api/me', { settings: { lead: Number(t.value) } }); S.data.user.settings = r.settings; toast('Reminder time updated for all your tasks.'); });
  if (t.id === 'focusGoal') act(async () => { const r = await api('PATCH', '/api/me', { settings: { focusGoal: Number(t.value) } }); S.data.user.settings = r.settings; renderDashboard(); });
  if (t.id === 'ciStep' && S.checkin) S.checkin.step = t.value;
});

document.addEventListener('submit', async (e) => {
  const f = e.target; e.preventDefault();
  if (f.id === 'setupForm' || f.id === 'profileForm') {
    const body = profilePayload(f);
    const age = Number(body.age);
    if (body.name.length < 2) { toast('Please enter your name.'); return; }
    if (!Number.isInteger(age) || age < 15 || age > 100) { toast('Please enter an age between 15 and 100.'); return; }
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
    try {
      const r = await api('PATCH', '/api/me', body);
      Object.assign(S.data.user, { name: r.name, age: r.age, college: r.college, course: r.course, study_year: r.study_year, profile_complete: r.profile_complete });
      updateAvatar();
      if (f.id === 'setupForm') {
        $('#setup').classList.add('hidden'); $('#app').classList.remove('hidden');
        if (location.hash !== '#dashboard') location.hash = 'dashboard'; else route();
        handleNotifications(S.data.notifications);
        celebrate('medium', `Welcome, ${r.name.split(' ')[0]}! Let's get started.`);
      } else { toast('Profile saved. ✨'); renderProfile(); }
    } catch (err) { toast(`⚠️ ${err.message}`); }
    btn.disabled = false;
    return;
  }
  if (f.id === 'addTask') return act(async () => { await api('POST', '/api/tasks', { title: f.title.value, due_date: f.date.value, due_time: f.time.value || null, important: f.important.checked }); await refresh(); toast('Task added.'); $('#addTask input[name="title"]')?.focus(); });
  if (f.id === 'addGoal') return act(async () => { await api('POST', '/api/goals', { text: f.text.value, target_date: f.target.value || null }); await refresh(); });
  if (f.id === 'addWin') return act(async () => { await api('POST', '/api/journal', { type: 'win', text: f.text.value, day: todayStr() }); await refresh(); celebrate('small', 'Win logged!'); await ensureAch('logged_win', 'Logged a win'); });
  if (f.id === 'bdForm') { S.bd.task = f.task.value.trim(); S.bd.deadline = f.deadline.value; S.bd.important = f.important.checked; S.bd.context = ''; S.bd.result = null; return runBreakdown(); }
  if (f.id === 'bdAnswer') { S.bd.context = [S.bd.context, `${S.bd.result.question} ${f.answer.value}`].filter(Boolean).join(' | '); return runBreakdown(); }
  if (f.id === 'partnerForm') return act(async () => { await api('POST', '/api/partners', { name: f.name.value, target: Number(f.target.value) }); await refresh(); });
  if (f.id === 'groupForm') {
    syncGroupForm();
    const v = S.groupForm.values; const type = S.groupForm.type;
    const body = { ...v, type, emails: v.emails, parts: type === 'divided' ? S.groupForm.parts.filter((p) => p.title.trim()) : [] };
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = 'Sending invites…';
    try {
      const r = await api('POST', '/api/groups', body);
      S.groupForm = { type: 'shared', parts: [{ title: '', email: '' }] };
      await refresh(); showInviteResults(r.invites);
    } catch (err) { toast(`⚠️ ${err.message}`); btn.disabled = false; btn.textContent = 'Create & send invites'; }
  }
});

window.addEventListener('hashchange', route);
setInterval(tickFocus, 500);
setInterval(pollNotifications, 30000);
setInterval(() => { if (S.data && S.section === 'dashboard' && !document.querySelector('.modal-bg') && !document.activeElement?.matches('input, textarea, select')) renderDashboard(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pollNotifications(); });

try {
  if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(() => {
    if (S.data && 'Notification' in window && Notification.permission === 'granted') subscribePush().catch(() => {});
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'navigate') go(e.data.section || 'dashboard'); });
  }
} catch { /* service workers unavailable (private mode or embedded frame) */ }

load().then(() => {
  if ('Notification' in window && Notification.permission === 'granted') subscribePush().catch(() => {});
}).catch((e) => { console.error(e); showLanding(); });
