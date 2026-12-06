// TC-135 — route A: the reference generator sends the shared instructions, kit and tokens to Claude, writes the
// shared format, runs the same design check as route B with at most 3 fix rounds, and never exposes the API key (REQ-076)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRequest, filesFrom, generate, linkDesign, requirementsFor, stamp, MAX_FILES, MAX_FIX_ROUNDS, MODEL } from '../compass/generate-design.mjs';
import { designFolderProblems, repoReader } from '../compass/check-design.mjs';

const repo = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SHARED = ['compass/design-kit/INSTRUCTIONS.md', 'compass/design/README.md', 'compass/design-kit/kit.css',
  'compass/design-kit/kit.html', 'src/styles/tokens.css'];
const SPEC = { requirements: [
  { id: 'REQ-990', title: 'Add a tip', status: 'Approved', intent: 'compass/intent/test.md', story: 'As a traveller …',
    ac: ['Given a tip\nWhen I add it\nThen it is on the checklist'], design: 'none: not yet' },
  { id: 'REQ-063', title: 'Old', status: 'Approved', story: '…', ac: [] },
  { id: 'REQ-991', title: 'Draft one', status: 'Draft', story: '…', ac: [] },
], tests: [] };

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'gen-design-'));
  for (const p of SHARED) { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), repo(p)); }
  mkdirSync(join(root, 'compass/intent'), { recursive: true });
  writeFileSync(join(root, 'compass/intent/test.md'), '# Intent: tips\nStatus: Approved\n');
  writeFileSync(join(root, 'compass/spec.json'), `${JSON.stringify(SPEC, null, 2)}\n`);
  return root;
}

const screen = (body, state = 'default') => `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=360">
  <meta name="dk-screen" content="SCR-1">
  <meta name="dk-reqs" content="REQ-990">
  <meta name="dk-state" content="${state}">
  <title>SCR-1 · Guide</title>
  <link rel="stylesheet" href="../../design-kit/kit.css">
  <script src="../../design-kit/kit.js" defer></script>
</head>
<body>
  <main class="dk-screen">${body}</main>
</body>
</html>
`;
const DESIGN = `# Design: tips

Status: Draft
Requirements: REQ-990
Made by: route B (Claude session)
Model: invented-by-claude

## Screens
### SCR-1 · Guide — REQ-990
- Purpose: add a tip
- States: default
- Screen: SCR-1-guide.html
`;
const GOOD = [{ name: 'design.md', content: DESIGN },
  { name: 'SCR-1-guide.html', content: screen('<h1 class="dk-h1" data-same>Singapore</h1>') }];
const BAD = [{ name: 'design.md', content: DESIGN },
  { name: 'SCR-1-guide.html', content: screen('<h1 class="dk-h1">Singapore</h1><p style="color: red" data-en="Hi">Chào</p>') }];
const reply = (files, extra = {}) => ({ model: MODEL, stop_reason: 'end_turn', usage: { output_tokens: 10 },
  content: [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: JSON.stringify({ files }) }], ...extra });
function fakeClient(replies) {
  const calls = [];
  return { calls, beta: { messages: { stream: (p) => { calls.push(structuredClone(p)); return { finalMessage: async () => replies.shift() }; } } } };
}
const run = (root, client, log = () => {}) => generate({ client, root, ids: ['REQ-990'], topic: 'tips', date: '2026-12-06', instructions: 'abc1234', log });

test('TC-135: the request carries INSTRUCTIONS.md, the kit and the tokens as they are, cached, plus the requirements', () => {
  const root = sandbox();
  const read = repoReader(root);
  const p = buildRequest({ read, reqs: requirementsFor(SPEC, ['REQ-990'], read), folder: 'compass/design/2026-12-06-tips' });
  const system = p.system.map((b) => b.text).join('');
  for (const f of SHARED) assert.ok(system.includes(repo(f)), `${f} is sent unchanged`);
  assert.deepEqual(p.system.at(-1).cache_control, { type: 'ephemeral' });
  assert.equal(p.model, MODEL);
  assert.match(p.messages[0].content, /REQ-990 — Add a tip[\s\S]*Then it is on the checklist[\s\S]*# Intent: tips/);
  assert.match(p.messages[0].content, /compass\/design\/2026-12-06-tips\//);
});

test('TC-135: only approved requirements from REQ-064 on are designed this way', () => {
  const read = repoReader(sandbox());
  assert.throws(() => requirementsFor(SPEC, ['REQ-063'], read), /start at REQ-064/);
  assert.throws(() => requirementsFor(SPEC, ['REQ-991'], read), /Draft, not Approved/);
  assert.throws(() => requirementsFor(SPEC, ['REQ-999'], read), /not in compass\/spec.json/);
  assert.throws(() => requirementsFor({ requirements: [{ ...SPEC.requirements[0], status: 'In build' }] }, ['REQ-990'], read), /In build, not Approved/);
});

test('TC-135: a passing design is written in the shared format, records route A and is linked in spec.json', async () => {
  const root = sandbox();
  const client = fakeClient([reply(GOOD, { model: 'claude-fallback-x' })]);
  const r = await run(root, client);
  assert.equal(r.ok, true);
  assert.equal(client.calls.length, 1);
  const dir = 'compass/design/2026-12-06-tips';
  assert.deepEqual(readdirSync(join(root, dir)).sort(), ['SCR-1-guide.html', 'design.md']);
  const md = readFileSync(join(root, dir, 'design.md'), 'utf8');
  assert.match(md, /^Made by: route A \(portal\)$/m, 'the route is set by the generator, not by Claude');
  assert.match(md, /^Model: claude-fallback-x$/m, 'the model that really answered');
  assert.match(md, /^Instructions: abc1234$/m);
  assert.doesNotMatch(md, /route B|invented-by-claude/);
  assert.deepEqual(designFolderProblems(dir, repoReader(root), () => readdirSync(join(root, dir))), [], 'the same check as route B');
  const spec = JSON.parse(readFileSync(join(root, 'compass/spec.json'), 'utf8'));
  assert.equal(spec.requirements[0].design, `${dir}/design.md`);
});

test('TC-135: the check findings go back to Claude, at most 3 fix rounds, and a failing design is not linked', async () => {
  const root = sandbox();
  const client = fakeClient([reply(BAD), reply(GOOD)]);
  const r = await run(root, client);
  assert.equal(r.ok, true);
  assert.equal(r.rounds, 1);
  const second = client.calls[1].messages;
  assert.equal(second.length, 1, 'a fresh request: no thinking or fallback blocks are replayed');
  assert.match(second[0].content, /REQ-990 — Add a tip[\s\S]*Your previous answer:[\s\S]*SCR-1-guide\.html[\s\S]*design check[\s\S]*color/);

  const root2 = sandbox();
  const client2 = fakeClient(Array.from({ length: 5 }, () => reply(BAD)));
  const r2 = await run(root2, client2);
  assert.equal(r2.ok, false);
  assert.equal(client2.calls.length, MAX_FIX_ROUNDS + 1);
  assert.ok(r2.problems.length);
  assert.equal(JSON.parse(readFileSync(join(root2, 'compass/spec.json'), 'utf8')).requirements[0].design, 'none: not yet');
});

test('TC-135: only design.md and SCR-….html come back; refusals and cut-off answers stop the run', () => {
  for (const name of ['../x.html', 'sub/SCR-1.html', 'kit.css', 'SCR-1.js', '.github/workflows/x.yml'])
    assert.throws(() => filesFrom(reply([...GOOD, { name, content: '' }])), /unexpected file name/, name);
  assert.throws(() => filesFrom(reply([GOOD[1]])), /no design.md/);
  assert.throws(() => filesFrom(reply([...GOOD, GOOD[1]])), /twice/);
  assert.throws(() => filesFrom(reply([GOOD[0], ...Array.from({ length: MAX_FILES }, (_, i) => ({ name: `SCR-${i}.html`, content: '' }))])), /at most/);
  assert.throws(() => filesFrom(reply(GOOD, { stop_reason: 'refusal', stop_details: { category: 'cyber' } })), /declined/);
  assert.throws(() => filesFrom(reply(GOOD, { stop_reason: 'max_tokens' })), /cut off/);
  assert.throws(() => filesFrom({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] }), /expected JSON/);
});

test('TC-135: the API key is never sent in the prompt, logged or written', async () => {
  const secret = 'fake-api-key-0123456789';
  const before = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = secret;
  try {
    const root = sandbox();
    const logs = [];
    const client = fakeClient([reply(BAD), reply(GOOD)]);
    await run(root, client, (l) => logs.push(l));
    assert.ok(!JSON.stringify(client.calls).includes(secret));
    assert.ok(!logs.join('\n').includes(secret));
    const dir = join(root, 'compass/design/2026-12-06-tips');
    for (const f of readdirSync(dir)) assert.ok(!readFileSync(join(dir, f), 'utf8').includes(secret));
  } finally {
    if (before === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = before;
  }
  const src = repo('compass/generate-design.mjs');
  assert.doesNotMatch(src, /process\.env\.ANTHROPIC_API_KEY|apiKey/, 'the SDK reads the key itself; the script never touches it');
});

test('TC-135: helpers keep spec.json formatting and refuse to overwrite a design folder', async () => {
  const text = `${JSON.stringify(SPEC, null, 2)}\n`;
  const out = linkDesign(text, ['REQ-990'], 'compass/design/x/design.md');
  assert.equal(out.split('\n').filter((l, i) => l !== text.split('\n')[i]).length, 1, 'only the design line changes');
  assert.match(stamp('# Design: x\n\nStatus: Draft\nModel: y\n', 'm', 'c'), /^# Design: x\n\nMade by: route A \(portal\)\nModel: m\nInstructions: c\n\nStatus: Draft\n$/);
  const root = sandbox();
  mkdirSync(join(root, 'compass/design/2026-12-06-tips'), { recursive: true });
  await assert.rejects(run(root, fakeClient([])), /already exists/);
  assert.ok(existsSync(join(root, 'compass/design/2026-12-06-tips')));
});

test('TC-135: an unusable answer goes back as a finding; after a fallback only the finishing model\'s text counts', async () => {
  const root = sandbox();
  const client = fakeClient([reply([...GOOD, { name: '../x.html', content: '' }]), reply(GOOD)]);
  const r = await run(root, client);
  assert.equal(r.ok, true);
  assert.match(client.calls[1].messages[0].content, /could not be used: unexpected file name/);

  const fallback = reply(GOOD);
  fallback.content = [{ type: 'text', text: 'I will not' }, { type: 'fallback', from: { model: 'a' }, to: { model: 'b' } }, ...fallback.content];
  assert.equal(filesFrom(fallback).length, 2);
});
