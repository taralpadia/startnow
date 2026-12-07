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

async function aiBreakdown(task, context) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const userText = `${task}${context ? `\n\nExtra details from the user: ${context}` : ''}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT + JSON_INSTRUCTIONS }] },
      contents: [{ role: 'user', parts: [{ text: userText.slice(0, 2000) }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.6, maxOutputTokens: 2048 },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  const json = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  return validate(json);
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
  try {
    const ai = await aiBreakdown(task, context);
    if (ai) return { ...ai, source: 'ai' };
  } catch (e) {
    console.warn('AI breakdown failed, using built-in planner:', e.message);
  }
  return localBreakdown(task);
}

module.exports = { breakdown };
