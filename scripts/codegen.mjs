// Thrift IDL -> Typed Go, Python, and TypeScript stub generator & drift checker.
// Generates read-only contract types into gen/go, gen/python, and gen/ts.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const THRIFT_DIR = path.join(ROOT, 'contracts/thrift');
const GEN_DIR = path.join(ROOT, 'gen');
const checkOnly = process.argv.includes('--check');

function parseStructsAndEnums(content) {
  const enums = [];
  const structs = [];

  for (const m of content.matchAll(/enum\s+(\w+)\s*\{([^}]*)\}/g)) {
    const values = m[2]
      .split('\n')
      .map((l) => l.trim().replace(/,$/, ''))
      .filter((l) => l && !l.startsWith('//'))
      .map((l) => l.split('=')[0].trim());
    enums.push({ name: m[1], values });
  }

  for (const m of content.matchAll(/struct\s+(\w+)\s*\{([^}]*)\}/g)) {
    const fields = m[2]
      .split('\n')
      .map((l) => l.trim().replace(/,$/, ''))
      .filter((l) => l && !l.startsWith('//'))
      .map((l) => {
        const fm = l.match(/^\d+:\s+(required|optional)\s+([\w.<>]+)\s+(\w+)/);
        if (!fm) return null;
        return { req: fm[1], type: fm[2], name: fm[3] };
      })
      .filter(Boolean);
    structs.push({ name: m[1], fields });
  }
  return { enums, structs };
}

const mapTsType = (t) => {
  if (['i32', 'i64', 'double'].includes(t)) return 'number';
  if (t === 'bool') return 'boolean';
  if (t.startsWith('list<')) return 'unknown[]';
  if (t.startsWith('map<')) return 'Record<string, string>';
  return 'string';
};

const mapPyType = (t) => {
  if (['i32', 'i64'].includes(t)) return 'int';
  if (t === 'double') return 'float';
  if (t === 'bool') return 'bool';
  if (t.startsWith('list<')) return 'list';
  if (t.startsWith('map<')) return 'dict[str, str]';
  return 'str';
};

const mapGoType = (t) => {
  if (t === 'i32') return 'int32';
  if (t === 'i64') return 'int64';
  if (t === 'double') return 'float64';
  if (t === 'bool') return 'bool';
  if (t.startsWith('list<')) return '[]any';
  if (t.startsWith('map<')) return 'map[string]string';
  return 'string';
};

function renderFiles(baseName, parsed) {
  const tsLines = ['// AUTO-GENERATED FROM contracts/thrift/' + baseName + '.thrift — DO NOT EDIT', ''];
  const pyLines = ['# AUTO-GENERATED FROM contracts/thrift/' + baseName + '.thrift — DO NOT EDIT', 'from dataclasses import dataclass', 'from enum import Enum', 'from typing import Optional', ''];
  const goLines = ['// AUTO-GENERATED FROM contracts/thrift/' + baseName + '.thrift — DO NOT EDIT', `package ${baseName}contract`, ''];

  for (const e of parsed.enums) {
    tsLines.push(`export type ${e.name} = ${e.values.map((v) => `'${v}'`).join(' | ')};`, '');
    pyLines.push(`class ${e.name}(str, Enum):`);
    for (const v of e.values) pyLines.push(`    ${v} = "${v}"`);
    pyLines.push('');
    goLines.push(`type ${e.name} string`, 'const (');
    for (const v of e.values) goLines.push(`\t${e.name}_${v} ${e.name} = "${v}"`);
    goLines.push(')', '');
  }

  for (const s of parsed.structs) {
    tsLines.push(`export interface ${s.name} {`);
    for (const f of s.fields) {
      tsLines.push(`  ${f.name}${f.req === 'optional' ? '?' : ''}: ${mapTsType(f.type)};`);
    }
    tsLines.push('}', '');

    pyLines.push('@dataclass', `class ${s.name}:`);
    if (s.fields.length === 0) pyLines.push('    pass');
    for (const f of s.fields) {
      const pt = mapPyType(f.type);
      pyLines.push(`    ${f.name}: ${f.req === 'optional' ? `Optional[${pt}] = None` : pt}`);
    }
    pyLines.push('');

    goLines.push(`type ${s.name} struct {`);
    for (const f of s.fields) {
      const goName = f.name[0].toUpperCase() + f.name.slice(1);
      goLines.push(`\t${goName} ${mapGoType(f.type)} \`json:"${f.name}"\``);
    }
    goLines.push('}', '');
  }

  return { ts: tsLines.join('\n'), py: pyLines.join('\n'), go: goLines.join('\n') };
}

let driftFound = false;
const thriftFiles = fs.readdirSync(THRIFT_DIR).filter((f) => f.endsWith('.thrift')).sort();

for (const file of thriftFiles) {
  const baseName = path.basename(file, '.thrift');
  const content = fs.readFileSync(path.join(THRIFT_DIR, file), 'utf8');
  const rendered = renderFiles(baseName, parseStructsAndEnums(content));

  const targets = [
    { out: path.join(GEN_DIR, 'ts', `${baseName}.ts`), body: rendered.ts },
    { out: path.join(GEN_DIR, 'python', `${baseName}.py`), body: rendered.py },
    { out: path.join(GEN_DIR, 'go', baseName, `${baseName}.go`), body: rendered.go }
  ];

  for (const t of targets) {
    if (checkOnly) {
      if (!fs.existsSync(t.out) || fs.readFileSync(t.out, 'utf8') !== t.body) {
        console.error(`Codegen drift detected: ${path.relative(ROOT, t.out)}`);
        driftFound = true;
      }
    } else {
      fs.mkdirSync(path.dirname(t.out), { recursive: true });
      fs.writeFileSync(t.out, t.body, 'utf8');
    }
  }
}

if (checkOnly && driftFound) process.exit(1);
console.log(checkOnly ? `Thrift codegen --check passed (${thriftFiles.length} IDL files).` : `Generated Go, Python, and TS stubs for ${thriftFiles.length} Thrift IDLs.`);
