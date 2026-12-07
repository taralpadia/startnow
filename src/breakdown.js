// "Break It Down": turns a task into exactly 5 steps using the prompt in prompts/break-it-down.txt.
// Uses the Google Gemini API free tier when GEMINI_API_KEY is set; otherwise a built-in planner.
const fs = require('fs');
const path = require('path');

const SYSTEM_PROMPT = fs.readFileSync(path.join(__dirname, '..', 'prompts', 'break-it-down.txt'), 'utf8');

const JSON_INSTRUCTIONS = `

OUTPUT FORMAT (for the app, not shown to the user):
Reply with JSON only, no markdown, in exactly this shape:
{"question": null, "title": "Task: ...", "intro": "...", "steps": [{"heading": "...", "detail": "..."}, ... exactly 5 ...], "firstGoal": "..."}
- "title" starts with "Task: ".
- "firstGoal" is only the action itself (the app adds "Your first goal:").
- If essential information is missing and the task truly cannot be broken down, set "question" to ONE short clarifying question and leave the other fields empty.`;

function clean(s, max = 600) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function validate(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (obj.question && (!obj.steps || !obj.steps.length)) return { question: clean(obj.question, 300) };
  if (!Array.isArray(obj.steps) || obj.steps.length < 5) return null;
  return {
    question: null,
    title: clean(obj.title, 200) || 'Task',
    intro: clean(obj.intro, 400),
    steps: obj.steps.slice(0, 5).map((s) => ({ heading: clean(s.heading, 120), detail: clean(s.detail, 700) })),
    firstGoal: clean(obj.firstGoal, 300).replace(/^your first goal:\s*/i, ''),
  };
}

// ---------- Gemini (free tier) ----------
const API = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
const status = { workingModel: null, lastOkAt: null, lastError: null, lastErrorAt: null };

class AiError extends Error {
  constructor(message, httpStatus, modelMissing = false) { super(message); this.httpStatus = httpStatus; this.modelMissing = modelMissing; }
}

function friendly(httpStatus, body) {
  let msg = '';
  try { msg = JSON.parse(body).error.message || ''; } catch { msg = String(body || '').slice(0, 200); }
  if (httpStatus === 400 && /api key not valid|API_KEY_INVALID/i.test(msg)) return 'The GEMINI_API_KEY is not valid. Create a new key at aistudio.google.com/apikey and paste it into Render.';
  if (httpStatus === 403) return `Google refused the key (403): ${msg}. Make sure it's a Gemini API key from aistudio.google.com/apikey, not a Google sign-in key.`;
  if (httpStatus === 429) return `Gemini's free-tier limit was reached (429). It resets after a minute or at midnight Pacific time. ${msg}`;
  return `Gemini ${httpStatus}: ${msg}`;
}

// Finds models this key can use, best first (used if the configured model name no longer exists).
async function discoverModels(key) {
  const res = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new AiError(friendly(res.status, await res.text()), res.status);
  const data = await res.json();
  const score = (n) => (/latest/.test(n) ? 4 : 0) + (/lite/.test(n) ? 0 : 2) + (/preview|exp/.test(n) ? 0 : 1);
  return (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /flash/.test(n) && !/(image|tts|audio|live|embed|vision|robotics|computer)/.test(n))
    .sort((a, b) => score(b) - score(a));
}

function extractJson(text) {
  const cleaned = String(text || '').replace(/```(json)?/g, '').trim();
  const a = cleaned.indexOf('{'); const b = cleaned.lastIndexOf('}');
  if (a === -1 || b <= a) throw new AiError('The AI reply had no JSON in it.', 0);
  return JSON.parse(cleaned.slice(a, b + 1));
}

async function callModel(model, key, userText) {
  const res = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT + JSON_INSTRUCTIONS }] },
      contents: [{ role: 'user', parts: [{ text: userText.slice(0, 2000) }] }],
      // Newer Gemini models "think" before answering and that counts towards this limit, so keep it roomy.
      generationConfig: { responseMimeType: 'application/json', temperature: 0.6, maxOutputTokens: 8192 },
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) {
    const body = await res.text();
    const missing = res.status === 404 || (res.status === 400 && /not found|not supported|unknown model/i.test(body));
    throw new AiError(friendly(res.status, body), res.status, missing);
  }
  const data = await res.json();
  const cand = data.candidates && data.candidates[0];
  if (!cand) throw new AiError(`Gemini returned no answer${data.promptFeedback?.blockReason ? ` (blocked: ${data.promptFeedback.blockReason})` : ''}.`, 200);
  const text = (cand.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  let json;
  try { json = extractJson(text); } catch (e) {
    throw new AiError(`The AI reply could not be read${cand.finishReason && cand.finishReason !== 'STOP' ? ` (it stopped early: ${cand.finishReason})` : ''}.`, 200);
  }
  const out = validate(json);
  if (!out) throw new AiError('The AI reply did not contain 5 steps.', 200);
  return out;
}

async function aiBreakdown(task, context) {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return null;
  const userText = `${task}${context ? `\n\nExtra details from the user: ${context}` : ''}`;
  const tried = new Set();
  let candidates = [...new Set([status.workingModel, (process.env.GEMINI_MODEL || '').trim(), ...DEFAULT_MODELS].filter(Boolean))];
  let discovered = false;
  let lastErr = null;
  while (candidates.length) {
    const model = candidates.shift();
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      const out = await callModel(model, key, userText);
      Object.assign(status, { workingModel: model, lastOkAt: new Date().toISOString() });
      return { ...out, model };
    } catch (e) {
      lastErr = e;
      console.warn(`Gemini model ${model} failed: ${e.message}`);
      if (e.httpStatus === 401 || e.httpStatus === 403 || e.httpStatus === 429 || (e.httpStatus === 400 && !e.modelMissing)) break;
      if (e.modelMissing && !discovered && !candidates.length) {
        discovered = true;
        candidates = (await discoverModels(key)).filter((m) => !tried.has(m)).slice(0, 4);
        if (!candidates.length) lastErr = new AiError('No Gemini Flash model is available to this API key.', 404);
      }
    }
  }
  throw lastErr || new AiError('Gemini did not answer.', 0);
}

// ---------- Built-in planner (used when no AI key is set, or AI fails) ----------
const PLANS = [
  {
    match: /essay|assignment|report|paper|write|thesis|article|dissertation|blog/i,
    intro: "Writing feels big until it's split into thinking, planning and drafting. Here's a path through it.",
    steps: [
      ['Pin down exactly what is being asked', 'Reread the brief or question and note the word count, format, deadline and how it will be marked. Write the main question in your own words in one sentence.'],
      ['Collect your key material', 'Find 3–5 good sources or notes that relate directly to the question. For each, jot one line on what it adds to your answer.'],
      ['Plan the structure', 'Decide your main argument, then list the 3–4 points that support it in order. Under each point, note which source or example you will use.'],
      ['Write a rough first draft', "Write section by section from your plan without stopping to polish. It's fine if it's messy; the goal is to get every point onto the page."],
      ['Revise and finish', 'Read it once for flow and argument, once for references and formatting, and once out loud for errors. Then submit it.'],
    ],
    first: 'Write the assignment question in your own words in a single sentence.',
  },
  {
    match: /exam|test|quiz|midterm|final|revise|revision|study for|prepare for/i,
    intro: "Studying gets easier once you know what's on the exam and where you're weakest. Let's map it out.",
    steps: [
      ['List every topic that can come up', 'Use the syllabus, past papers or class slides to write a full list of topics. This becomes your checklist.'],
      ['Sort topics by how confident you feel', "Mark each topic as solid, shaky or new. Your shaky and new topics are where most of your time should go."],
      ['Learn the weak topics actively', 'For each shaky or new topic, read your notes, then close them and write down what you remember or explain it out loud.'],
      ['Practise with real questions', 'Do past paper or practice questions under rough time limits. Check answers and note the mistakes you keep making.'],
      ['Do a final focused review', 'Make a one-page summary of formulas, definitions and your common mistakes, and go over it before the exam.'],
    ],
    first: 'Write down the list of topics that can come up in this exam.',
  },
  {
    match: /present|slides|ppt|deck|talk|speech|seminar/i,
    intro: 'A good presentation is a clear message plus a few strong slides. Here is how to build it.',
    steps: [
      ['Decide your one main message', 'Write the single idea you want your audience to remember, and note how long you have to speak.'],
      ['Outline the flow', 'Break your time into an opening, 3–4 main points and a close. Write one line for what each part says.'],
      ['Gather the content for each point', 'Find the facts, examples, images or data that back up each point. Keep only what supports your main message.'],
      ['Build simple slides', 'Make one slide per idea with short phrases and visuals rather than paragraphs. Add speaker notes for what you will say.'],
      ['Rehearse and tighten', 'Run through it out loud with a timer, cut anything that runs long, and practise the opening until it feels natural.'],
    ],
    first: 'Write one sentence that states the main message of your presentation.',
  },
  {
    match: /code|app|website|program|project|build|develop|lab|software|model/i,
    intro: "Projects feel huge when they're one blob. Splitting them into a clear scope and small pieces makes them doable.",
    steps: [
      ['Define what "done" looks like', 'Write down the required features or deliverables and how it will be evaluated. Cross out anything that is a nice-to-have.'],
      ['Break it into small pieces', 'Split the work into components or features that each take a few hours, and order them so each builds on the last.'],
      ['Build the core piece first', 'Get the simplest working version of the most important part running before adding anything else.'],
      ['Add the remaining pieces and test', 'Work through the rest of your list one piece at a time, testing each before moving on.'],
      ['Polish and prepare to submit', 'Fix bugs, clean up, and write any report, README or demo the submission needs.'],
    ],
    first: 'Write a short list of what the finished project must include to count as done.',
  },
  {
    match: /read|chapter|book|notes|lecture|textbook/i,
    intro: "Reading sticks better when you know what you're looking for. Here's a focused way through it.",
    steps: [
      ['Check the scope and purpose', 'Note which pages or chapters you need and why: for a class discussion, an assignment or an exam.'],
      ['Skim the structure first', 'Look over headings, summaries and figures so you know how the material is organised before reading closely.'],
      ['Read one section at a time', 'Read a section, then write 2–3 lines on its main idea in your own words before moving on.'],
      ['Connect it to what you need', 'Mark the parts that answer your purpose: likely exam points, quotes for an essay or questions for class.'],
      ['Make a short summary', 'Write a half-page summary or a few flashcards you can review later.'],
    ],
    first: 'Write down which pages you need to read and what you need them for.',
  },
];

const GENERIC = {
  intro: "Let's turn this into a few clear pieces so you know exactly what to do next.",
  steps: [
    ['Get clear on the end result', 'Write down what finished looks like, any requirements, and the deadline.'],
    ['List everything involved', 'Brain-dump every piece of work, decision and piece of information this task needs.'],
    ['Put the pieces in order', 'Group related items and arrange them in the order they have to happen.'],
    ['Do the main part of the work', 'Work through your ordered list one piece at a time, starting with the piece everything else depends on.'],
    ['Review and wrap it up', 'Check the result against what "finished" meant in step 1, fix any gaps and complete the task.'],
  ],
  first: 'Write one sentence describing what this task looks like when it is finished.',
};

function localBreakdown(task) {
  const plan = PLANS.find((p) => p.match.test(task)) || GENERIC;
  return {
    question: null,
    title: `Task: ${clean(task, 140)}`,
    intro: plan.intro,
    steps: plan.steps.map(([heading, detail]) => ({ heading, detail })),
    firstGoal: plan.first,
    source: 'built-in',
  };
}

async function breakdown(task, context) {
  let aiError = null;
  try {
    const ai = await aiBreakdown(task, context);
    if (ai) return { ...ai, source: 'ai' };
  } catch (e) {
    aiError = e.message;
    Object.assign(status, { lastError: e.message, lastErrorAt: new Date().toISOString() });
    console.warn('AI breakdown failed, using built-in planner:', e.message);
  }
  return { ...localBreakdown(task), aiError };
}

// Used by the admin panel's "Test AI" button.
async function testAi() {
  if (!(process.env.GEMINI_API_KEY || '').trim()) return { ok: false, error: 'GEMINI_API_KEY is not set on Render.' };
  try {
    const r = await aiBreakdown('Prepare for my data structures exam next week');
    return { ok: true, model: r.model, title: r.title, firstStep: r.steps[0].heading };
  } catch (e) {
    Object.assign(status, { lastError: e.message, lastErrorAt: new Date().toISOString() });
    return { ok: false, error: e.message };
  }
}

module.exports = { breakdown, testAi, aiStatus: () => ({ ...status }) };
