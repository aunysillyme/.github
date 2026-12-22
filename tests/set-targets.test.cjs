const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/set-sync.yml'), 'utf8');
const code = workflow.match(/node <<'NODE'\n([\s\S]*?)\n +NODE\n/)[1];
const catalog = require('../set.json');
const extras = require('../set-sync.targets.json');

function run(rows, extra = []) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'set-targets-'));
  try {
    const output = path.join(cwd, 'output');
    const bytes = JSON.stringify({ version: 1, rows });
    fs.writeFileSync(path.join(cwd, 'set.json'), bytes);
    fs.writeFileSync(path.join(cwd, 'set-sync.targets.json'), JSON.stringify(extra));
    const result = spawnSync(process.execPath, ['-e', code], {
      cwd, encoding: 'utf8', env: { GITHUB_OUTPUT: output }
    });
    return { ...result, bytes, output: fs.existsSync(output) && fs.readFileSync(output, 'utf8') };
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

test('the full catalog is hashed but only personal targets are scheduled', () => {
  const { status, stderr, output, bytes } = run(catalog.rows, extras);
  assert.equal(status, 0, stderr);
  const [matrix, digest] = output.trim().split('\n');
  const personal = catalog.rows.filter(r => r.url.startsWith('https://github.com/aunysillyme/'));
  assert.deepEqual(JSON.parse(matrix.slice('matrix='.length)).include, [
    ...personal.map(r => ({ name: r.name, target: 'aunysillyme/' + r.name, kind: 'set' })),
    ...extras.map(target => ({ name: target.split('/')[1], target, kind: 'extra' }))
  ]);
  assert.equal(digest, 'source_sha256=' + createHash('sha256').update(bytes).digest('hex'));
});

const row = (name, slug) => ({ name, url: 'https://github.com/' + slug, line: 'Example' });
const dev = row('decompose', 'aunysillyme-dev/aunx-decompose');
test('invalid owners, mismatches, duplicates and ineligible extras still fail', () => {
  for (const [rows, extra] of [
    [[row('sample', 'unrelated/sample')]],
    [[row('sample', 'aunysillyme/other')]],
    [[row('sample', 'aunysillyme-dev/other')]],
    [[row('sample', 'aunysillyme-dev/sample/issues')]],
    [[dev, dev]],
    [[dev], ['aunysillyme-dev/aunx-decompose']]
  ]) {
    const result = run(rows, extra);
    assert.equal(result.status, 1);
    assert.equal(result.output, false);
  }
});
