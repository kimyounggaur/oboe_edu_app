// dist 폴더만 연다. --lan은 사용자가 신뢰하는 Wi-Fi에서 직접 선택할 때만 사용한다.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
if (!existsSync(join(root, 'index.html'))) {
  console.error('dist 폴더가 없어요. npm run build 로 먼저 앱을 만들어 주세요.');
  process.exit(1);
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8' };
const lan = process.argv.includes('--lan');
const port = Number(process.argv.slice(2).find(arg => /^\d+$/.test(arg)) ?? (lan ? 4174 : 4173));
const open = process.argv.includes('--open') && process.platform === 'win32' && !lan;

function handle(request, response) {
  let path;
  try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  if (/[\\:\0]/.test(path)) { response.writeHead(400).end(); return; }
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root + sep) || !statSync(file, {throwIfNoEntry:false})?.isFile()) {
    response.writeHead(404).end(); return;
  }
  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Oboe-App': '1'
  });
  if (request.method === 'HEAD') { response.end(); return; }
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
}
const openBrowser = address => spawn('explorer.exe', [address], { windowsHide:true, stdio:'ignore' }).unref();
const interfaces = Object.entries(networkInterfaces()).flatMap(([name, ips]) =>
  (ips ?? []).filter(ip => ip.family === 'IPv4' && !ip.internal &&
    /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip.address)).map(ip => ({ name, host:ip.address })));
const targets = lan ? interfaces : [{ name:'PC', host:'127.0.0.1' }];
if (lan) {
  if (!targets.length) { console.error('연결된 사설망을 찾지 못했어요. PC의 Wi-Fi 연결을 확인해 주세요.'); process.exit(1); }
  console.log('같은 네트워크의 다른 기기도 아래 주소로 앱을 열 수 있어요.\n휴대폰을 같은 Wi-Fi에 연결하고 해당 주소를 브라우저에 입력하세요.\n');
}
console.log('서버를 끄려면 이 창에서 Ctrl+C를 누르세요.\n');
for (const { host, name } of targets) {
  const address = 'http://' + host + ':' + port + '/';
  const server = createServer(handle);
  server.on('error', async error => {
    if (error.code === 'EADDRINUSE') {
      try {
        const r = await fetch(address, { method:'HEAD', redirect:'error', signal:AbortSignal.timeout(1500) });
        if (r.headers.get('X-Oboe-App') === '1') {
          console.log('이미 실행 중입니다. ' + address);
          if (open) openBrowser(address);
          return;
        }
      } catch { /* 다른 프로그램이 쓰는 경우 */ }
    }
    console.error(name + ' 연결 실패 (' + error.code + '). 다른 포트를 선택해 주세요.');
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(name + '   ' + address);
    if (open) openBrowser(address);
  });
}
