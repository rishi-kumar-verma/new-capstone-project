import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '../..');

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = [];
  for (const e of entries) {
    if (['node_modules', '.git', 'dist', '__pycache__', '.pytest_cache'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    files = files.concat(e.isDirectory() ? walk(full) : [full]);
  }
  return files;
}

// 1. Enforce Zero-Java Gate across entire repository
const allFiles = walk(ROOT);
const forbidden = allFiles.filter((f) => /\.(java|jar|war|class|gradle)$/i.test(f) || path.basename(f) === 'pom.xml');
assert.equal(forbidden.length, 0, `Forbidden Java artifacts found: ${forbidden.join(', ')}`);

// 2. Verify all 8 Thrift IDL contracts exist and define expected services/namespaces
const expectedThrifts = [
  'common.thrift',
  'identity.thrift',
  'backoffice.thrift',
  'property.thrift',
  'transaction.thrift',
  'compliance.thrift',
  'partner.thrift',
  'commission.thrift'
];

const thriftDir = path.join(ROOT, 'contracts/thrift');
for (const file of expectedThrifts) {
  const fullPath = path.join(thriftDir, file);
  assert.ok(fs.existsSync(fullPath), `Missing Thrift IDL: ${file}`);
  const content = fs.readFileSync(fullPath, 'utf8');
  assert.ok(content.includes('namespace go '), `${file} missing Go namespace`);
  assert.ok(content.includes('namespace js '), `${file} missing JS namespace`);
  assert.ok(content.includes('namespace py '), `${file} missing Python namespace`);
  assert.ok(!content.includes('namespace java '), `${file} must NOT declare Java namespace`);
}

console.log(`Contract verification passed: 0 Java files, ${expectedThrifts.length} Thrift IDLs validated.`);
