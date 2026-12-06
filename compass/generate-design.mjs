#!/usr/bin/env node
// REQ-076: route A — the reference generator the design GitHub Action runs when the portal starts a design.
// It sends compass/design-kit/INSTRUCTIONS.md (as it is: the one source for both routes), the kit, the brand tokens
// and the approved requirements to Claude, writes the folder compass/design/<date>-<topic>/ in the shared format,
// runs the same design check as route B (compass/check-design.mjs) and gives Claude at most 3 rounds to fix what
// the check finds. The API key is read by the SDK from the ANTHROPIC_API_KEY environment variable (a GitHub secret);
// this script never reads, prints or writes it.
//
// Run: node compass/generate-design.mjs --reqs REQ-064,REQ-065 --topic guide-checklist [--date 2026-12-06]
//        [--context src/pages/Guide.jsx,…]
// Exit code 0 = a passing design was written and linked in spec.json; 1 = it still fails (nothing is linked).
import { writeFileSync, mkdirSync, readdirSync, existsSync, realpathSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { designFolderProblems, repoReader } from './check-design.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const MODEL = 'claude-opus-5-5';
export const MAX_FIX_ROUNDS = 3;
export const MAX_FILES = 9; // design.md + 8 screens: with spec.json and its views the PR stays within 12 files
const FILE_NAME = /^(design\.md|SCR-\d+(-[a-z0-9]+)*\.html)$/;
const TOPIC = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// What Claude must return: the files of the design folder, nothing else
export const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    files: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, content: { type: 'string' } },
        required: ['name', 'content'],
        additionalProperties: false,
      },
    },
  },
  required: ['files'],
  additionalProperties: false,
};

/** The approved requirements to design, with their intent text. Refuses ones that may not be designed this way. */
export function requirementsFor(spec, ids, read) {
  return ids.map((id) => {
    const r = spec.requirements.find((x) => x.id === id);
    if (!r) throw new Error(`${id} is not in compass/spec.json`);
    if (Number(id.slice(4)) < 64) throw new Error(`${id}: generated designs start at REQ-064 (earlier ones keep Figma)`);
    if (r.status !== 'Approved') throw new Error(`${id} is ${r.status}, not Approved (a new design is Draft, so code may not have started)`);
    const intent = r.intent ? read(r.intent) : null;
    return { id, title: r.title, story: r.story, ac: r.ac, intent: r.intent, intentText: intent };
  });
}

/**
 * The request. The fixed part (instructions, kit, tokens, design template) comes first in `system` and is cached;
 * the requirements, the page code and the date follow in the user message.
 */
export function buildRequest({ read, reqs, folder, context = [] }) {
  const need = (p) => { const t = read(p); if (t == null) throw new Error(`missing ${p}`); return t; };
  const fixed = [
    'You generate Bee There designs. Follow the instructions below exactly; they are the same for every route.',
    'Return every file of the design folder in "files": design.md and one SCR-n-name.html per screen and state.',
    `Return at most ${MAX_FILES} files. Each name is a bare file name (design.md, SCR-1-guide.html …), no folders.`,
    'Write "Made by: route A (portal)" under the title of design.md; the Model and Instructions lines are filled in for you.',
    ...['compass/design-kit/INSTRUCTIONS.md', 'compass/design/README.md', 'compass/design-kit/kit.css',
      'compass/design-kit/kit.html', 'src/styles/tokens.css'].map((p) => `<file path="${p}">\n${need(p)}\n</file>`),
  ].join('\n\n');
  const ask = [
    `Design folder: ${folder}/ (screens link the kit as ../../design-kit/kit.css and ../../design-kit/kit.js).`,
    'Requirements to design:',
    ...reqs.map((r) => [`## ${r.id} — ${r.title}`, `Story: ${r.story}`, 'Acceptance criteria:', ...r.ac.map((a) => `- ${a.replace(/\n/g, ' / ')}`),
      r.intentText ? `<file path="${r.intent}">\n${r.intentText}\n</file>` : ''].join('\n')),
    ...context.map((p) => `<file path="${p}">\n${need(p)}\n</file>`),
  ].join('\n\n');
  return {
    model: MODEL,
    max_tokens: 64000,
    thinking: { type: 'adaptive' },
    output_config: { effort: 'high', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
    // If Claude declines, the API retries the same request on a fallback model (recorded in Model:)
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{ type: 'text', text: fixed, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: ask }],
  };
}

/** The answer's text: only what the model that finished wrote (after the last fallback block, if one took over). */
export function answerText(message) {
  const last = message.content.map((b) => b.type).lastIndexOf('fallback');
  return message.content.slice(last + 1).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

/** The files of one answer, checked: only design.md and SCR-….html, no paths, no duplicates. */
export function filesFrom(message) {
  const fatal = (m) => Object.assign(new Error(m), { fatal: true }); // these end the run; other problems go back to Claude
  if (message.stop_reason === 'refusal') throw fatal(`Claude declined to generate the design (${message.stop_details?.category ?? 'no category'})`);
  if (message.stop_reason === 'max_tokens') throw fatal('the answer was cut off at the token limit; design fewer screens per run');
  const text = answerText(message);
  let out;
  try { out = JSON.parse(text); } catch { throw new Error('the answer was not the expected JSON'); }
  const files = out.files || [];
  const names = new Set();
  for (const f of files) {
    if (!FILE_NAME.test(f.name)) throw new Error(`unexpected file name "${f.name}" (only design.md and SCR-n-name.html)`);
    if (names.has(f.name)) throw new Error(`"${f.name}" returned twice`);
    names.add(f.name);
  }
  if (!names.has('design.md')) throw new Error('no design.md in the answer');
  if (files.length > MAX_FILES) throw new Error(`${files.length} files: at most ${MAX_FILES} per run (the 12-file PR limit)`);
  return files;
}

/** design.md gets the route, the model that really answered and the commit of INSTRUCTIONS.md — never left to Claude. */
export function stamp(md, model, instructions) {
  const lines = md.split('\n').filter((l) => !/^(Made by|Model|Instructions):/.test(l));
  const title = lines.findIndex((l) => /^# /.test(l));
  lines.splice(title + 1, 0, '', 'Made by: route A (portal)', `Model: ${model}`, `Instructions: ${instructions}`);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/** Set "design" on each requirement; spec.json is written exactly as JSON.stringify(…, null, 2) writes it. */
export function linkDesign(specText, ids, path) {
  const spec = JSON.parse(specText);
  for (const id of ids) spec.requirements.find((r) => r.id === id).design = path;
  return `${JSON.stringify(spec, null, 2)}\n`;
}

/**
 * Generate, write, check, fix (at most MAX_FIX_ROUNDS) — returns { ok, problems, model, rounds }.
 * client: an Anthropic client (or a test double with beta.messages.stream(params).finalMessage()).
 */
export async function generate({ client, root = ROOT, ids, topic, date, context = [], instructions, log = console.log }) {
  if (!TOPIC.test(topic)) throw new Error(`topic "${topic}": lower-case words joined by "-"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`date "${date}": YYYY-MM-DD`);
  const read = repoReader(root);
  const folder = `compass/design/${date}-${topic}`;
  if (existsSync(join(root, folder))) throw new Error(`${folder} already exists`);
  const spec = JSON.parse(read('compass/spec.json'));
  const reqs = requirementsFor(spec, ids, read);
  const params = buildRequest({ read, reqs, folder, context });
  const ask = params.messages[0].content;

  let problems = [];
  let model = MODEL;
  for (let round = 0; round <= MAX_FIX_ROUNDS; round++) {
    const message = await client.beta.messages.stream(params).finalMessage();
    model = message.model || model;
    log(`round ${round}: ${message.usage?.output_tokens ?? '?'} output tokens, ${message.usage?.cache_read_input_tokens ?? 0} cached input tokens`);
    let files;
    try { files = filesFrom(message); } catch (e) {
      if (e.fatal) throw e;
      problems = [`the answer could not be used: ${e.message}`];
    }
    if (files) {
      mkdirSync(join(root, folder), { recursive: true });
      for (const f of readdirSync(join(root, folder))) if (!files.some((x) => x.name === f)) rmSync(join(root, folder, f)); // left from an earlier round
      for (const f of files) writeFileSync(join(root, folder, f.name), f.name === 'design.md' ? stamp(f.content, model, instructions) : f.content);
      problems = designFolderProblems(folder, read, () => readdirSync(join(root, folder)));
      if (!problems.length) {
        writeFileSync(join(root, 'compass/spec.json'), linkDesign(read('compass/spec.json'), ids, `${folder}/design.md`));
        return { ok: true, problems, model, rounds: round, folder };
      }
    }
    log(`round ${round}: the design check found ${problems.length} problem(s)`);
    if (round === MAX_FIX_ROUNDS) break;
    // Next round: a fresh request with the first ask, the previous answer and the findings (no replay of thinking
    // or fallback blocks, so a fallback model's answer can be fixed too); the cached system prompt stays the same
    params.messages = [{ role: 'user', content: `${ask}\n\nYour previous answer:\n${answerText(message)}\n\n` +
      `The design check (compass/check-design.mjs) found these problems. Return the whole corrected folder.\n${problems.map((p) => `- ${p}`).join('\n')}` }];
  }
  return { ok: false, problems, model, rounds: MAX_FIX_ROUNDS, folder };
}

function args(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i += 2) a[argv[i].replace(/^--/, '')] = argv[i + 1];
  return a;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const a = args(process.argv.slice(2));
  const ids = (a.reqs || '').split(/[\s,]+/).filter(Boolean);
  if (!ids.length || !a.topic) { console.error('usage: node compass/generate-design.mjs --reqs REQ-064,REQ-065 --topic <topic> [--date YYYY-MM-DD] [--context file,…]'); process.exit(2); }
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const instructions = execFileSync('git', ['log', '-1', '--format=%h', '--', 'compass/design-kit/INSTRUCTIONS.md'], { cwd: ROOT, encoding: 'utf8' }).trim();
  try {
    const r = await generate({ client: new Anthropic(), ids, topic: a.topic, date: a.date || new Date().toISOString().slice(0, 10),
      context: (a.context || '').split(',').filter(Boolean), instructions });
    if (r.ok) { console.log(`design written: ${r.folder} (model ${r.model}, ${r.rounds} fix round(s))`); process.exit(0); }
    console.error(`the design still fails the check after ${MAX_FIX_ROUNDS} fix rounds — no pull request:\n${r.problems.map((p) => `- ${p}`).join('\n')}`);
    process.exit(1);
  } catch (e) {
    // Only the error's name and message: never the request, its headers or the environment
    console.error(`design generation failed: ${e.constructor?.name ?? 'Error'}: ${e.message}`);
    process.exit(1);
  }
}
