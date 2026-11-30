import { createServer } from 'node:http';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyChange, changeTypes, freshMarket } from './dist/market.mjs';

const base = dirname(fileURLToPath(import.meta.url));
const publicRoot = resolve(base, 'dist');
const dataFile = resolve(process.env.RENTIFY_DEMO_DATA ?? resolve(base, '.data', 'market.json'));
const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? '3000');
const mediaTypes = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.pdf':'application/pdf','.zip':'application/zip'};
let market;
try {
  market = JSON.parse(await readFile(dataFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  market = freshMarket();
}
let mutations = Promise.resolve();
function mutate(action, payload) {
  const work = mutations.then(async () => {
    const output = applyChange(market, action, payload);
    await mkdir(dirname(dataFile), {recursive:true});
    await writeFile(dataFile+'.tmp', JSON.stringify(output.state), {mode:0o600});
    await rename(dataFile+'.tmp', dataFile);
    market = output.state;
    return output;
  });
  mutations = work.catch(() => {});
  return work;
}
function sendJSON(response, code, data) {
  response.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  response.end(JSON.stringify(data));
}
async function readJSON(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1_600_000) throw new Error('Request is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://rentify.invalid');
    if (url.pathname === '/api/market') {
      if (request.method === 'GET') return sendJSON(response, 200, market);
      if (request.method !== 'POST') return sendJSON(response, 405, {error:'Method not allowed.'});
      if (!request.headers['content-type']?.startsWith('application/json')) return sendJSON(response, 415, {error:'Expected JSON.'});
      const referrer = request.headers.origin;
      if (referrer && new URL(referrer).host !== request.headers.host) return sendJSON(response, 403, {error:'Cross-origin changes are restricted.'});
      const { action, payload } = await readJSON(request);
      if (!changeTypes.includes(action) || !payload || typeof payload !== 'object' || Array.isArray(payload)) return sendJSON(response, 400, {error:'Unknown marketplace action.'});
      const { state, result } = await mutate(action, payload);
      return sendJSON(response, 200, {state,result});
    }
    if (!['GET','HEAD'].includes(request.method)) return sendJSON(response, 405, {error:'Method not allowed.'});
    const path = resolve(publicRoot, '.'+decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(publicRoot+sep)) return sendJSON(response, 404, {error:'Not found.'});
    const content = await readFile(path);
    response.writeHead(200, {'Content-Type':mediaTypes[extname(path)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    response.end(request.method==='HEAD'?undefined:content);
  } catch (error) {
    if (error.code === 'ENOENT'||error.code==='EISDIR') return sendJSON(response, 404, {error:'Not found.'});
    if (error.code) return sendJSON(response, 500, {error:'The demo server could not save or load data.'});
    sendJSON(response, 400, {error:error.message});
  }
});
server.listen(port, host, () => console.log('Rentify demo available at http://'+host+':'+server.address().port));
