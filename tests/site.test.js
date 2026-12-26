import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(ROOT + file, 'utf8');
const { profile, semesters, notes } = JSON.parse(read('site/assets/projects.json'));
const projects = semesters.flatMap((semester) => semester.projects);
const TINTS = ['green', 'blue', 'amber', 'rose', 'violet', 'teal'];

test('每個專案都填好必要欄位，代號不重複', () => {
  assert.ok(projects.length > 0);
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length, '專案代號重複');
  assert.equal(new Set(semesters.map((s) => s.id)).size, semesters.length, '學期代號重複');
  for (const project of projects) {
    for (const key of ['id', 'name', 'course', 'summary', 'image', 'imageAlt', 'intro']) assert.ok(project[key]?.trim(), `${project.id} 缺少 ${key}`);
    assert.match(project.id, /^[a-z0-9][a-z0-9-]*$/, `${project.id} 的代號只能用小寫英數與 -`);
    assert.ok(['running', 'ended'].includes(project.status), `${project.id} 的 status 不正確`);
    assert.ok(TINTS.includes(project.tint), `${project.id} 的 tint 不正確`);
    assert.ok(project.steps.length && project.steps.every((s) => s.name && s.text), `${project.id} 的 steps 不完整`);
    assert.ok(project.tech.length && project.tech.every((t) => t.name && t.text), `${project.id} 的 tech 不完整`);
    if (project.status === 'running') assert.match(project.url, /^(\/[a-z0-9-]+\/|https:\/\/.+)$/, `${project.id} 的 url 不正確`);
    if (project.repo) assert.match(project.repo, /^https:\/\//);
  }
});

test('圖片都放在 /assets/images/ 而且檔案存在', () => {
  for (const { id, image } of projects) {
    assert.match(image, /^\/assets\/images\/[A-Za-z0-9._-]+$/, `${id} 的圖片路徑不正確`);
    assert.ok(existsSync(`${ROOT}site${image}`), `找不到 ${image}`);
  }
});

test('筆記與個人簡介的連結使用 https', () => {
  for (const note of notes) { assert.ok(note.name && note.summary && note.source); assert.match(note.url, /^https:\/\//); }
  if (profile) { assert.ok(profile.intro); for (const link of profile.links) { assert.ok(link.name); assert.match(link.url, /^https:\/\//); } }
});

test('公開檔案不含 IP 或金鑰', () => {
  const files = readdirSync(`${ROOT}site`, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(html|js|css|json|svg)$/.test(f.name));
  for (const file of files) {
    const text = readFileSync(`${file.parentPath}/${file.name}`, 'utf8');
    assert.doesNotMatch(text, /\b(?:\d{1,3}\.){3}\d{1,3}\b/, `${file.name} 含有 IP`);
    assert.doesNotMatch(text, /AIza[\w-]{20}|sk-ant-|PRIVATE KEY|AKIA[A-Z0-9]{12}/, `${file.name} 含有疑似金鑰`);
  }
});

test('首頁引用的檔案都存在', () => {
  for (const [, path] of read('site/index.html').matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assert.ok(existsSync(`${ROOT}site${path}`), `找不到 ${path}`);
});
