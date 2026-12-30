// vite build 뒤에 dist/의 파일 목록으로 sw.js를 만든다.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = 'dist';
const SKIP = /(^|\/)(sw\.js|.*\.map)$/;

async function walk(dir, under = '') {
  const found = [];
  for (const item of await readdir(join(dir, under), { withFileTypes: true })) {
    const path = under ? `${under}/${item.name}` : item.name;
    if (item.isDirectory()) found.push(...await walk(dir, path));
    else if (!SKIP.test(path)) found.push(path);
  }
  return found;
}

const files = (await walk(OUT)).sort();
const template = await readFile('scripts/sw.template.js', 'utf8');
const all = createHash('sha256').update(template);
for (const path of files) all.update(path).update(await readFile(join(OUT, path)));
const urls = files.map((path) => path === 'index.html' ? './' : './' + path.split('/').map(encodeURIComponent).join('/'));
await writeFile(join(OUT, 'sw.js'), template.replace('__VERSION__', all.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(urls, null, 1)));
console.log(`sw.js: ${urls.length}개 파일을 받아 둔다`);
