// Drive既存ファイルの中身を差し替える（サービスアカウントJWT + Drive API v3・外部依存なし）。
// 使い方: node drive-mirror-upload.mjs --file _events.json --name <ファイル名> --folder <folderId> [--prune] | --check --folder <folderId>
// 鍵: env GDRIVE_SERVICE_ACCOUNT_KEY（JSON全文）または GDRIVE_SERVICE_ACCOUNT_KEY_FILE。新規作成はしない（SAは容量が無い）。
import fs from 'node:fs'; import crypto from 'node:crypto';
const A = process.argv.slice(2), arg = k => { const i = A.indexOf('--' + k); return i < 0 ? null : (A[i + 1] ?? true); };
const folder = arg('folder'), name = arg('name'), file = arg('file'), check = A.includes('--check'), prune = A.includes('--prune');
let keyJson = process.env.GDRIVE_SERVICE_ACCOUNT_KEY || (process.env.GDRIVE_SERVICE_ACCOUNT_KEY_FILE && fs.readFileSync(process.env.GDRIVE_SERVICE_ACCOUNT_KEY_FILE, 'utf8'));
if (!keyJson) { console.log('ERROR サービスアカウント鍵が見つかりません'); process.exit(1); }
const key = JSON.parse(keyJson);
const b64u = b => Buffer.from(b).toString('base64url');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/drive', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3000 }));
  const sig = crypto.createSign('RSA-SHA256').update(`${h}.${c}`).sign(key.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${h}.${c}.${sig}` }) });
  const j = await r.json(); if (!j.access_token) throw new Error('token ' + JSON.stringify(j)); console.log('TOKEN ok'); return j.access_token;
}
const api = (t, u, o = {}) => fetch(u, { ...o, headers: { authorization: 'Bearer ' + t, ...(o.headers || {}) } });
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const t = await token();
const q = (s) => encodeURIComponent(s);
async function list(extra = '') {
  const r = await api(t, `https://www.googleapis.com/drive/v3/files?q=${q(`'${folder}' in parents and trashed=false${extra}`)}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,size)&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true`);
  const j = await r.json(); if (!r.ok) throw new Error('list ' + JSON.stringify(j)); return j.files;
}
if (!folder) { console.log('ERROR --folder が必要'); process.exit(2); }
if (check) { const f = await list(); console.log(`CHECK OK folder=${folder} files=${f.length}`); process.exit(0); }
if (!file || !name) { console.log('ERROR --file と --name が必要'); process.exit(2); }
const local = fs.readFileSync(file); console.log(`LOCAL bytes=${local.length} sha256=${sha(local)}`);
const files = (await list(` and name='${name.replace(/[\\']/g, '\\$&')}'`));
if (!files.length) { console.log('ACTION create-failed reason=対象名のファイルが無い（SAは新規作成不可。ユーザーが空ファイルを1回作る）'); process.exit(1); }
const latest = files[0]; console.log(`EXISTING id=${latest.id} modified=${latest.modifiedTime} copies=${files.length}`);
const cur = Buffer.from(await (await api(t, `https://www.googleapis.com/drive/v3/files/${latest.id}?alt=media&supportsAllDrives=true`)).arrayBuffer());
let same = false; try { same = JSON.stringify(JSON.parse(cur).events) === JSON.stringify(JSON.parse(local).events); } catch {}
if (same) { console.log('ACTION skip (events同一)'); }
else {
  const r = await api(t, `https://www.googleapis.com/upload/drive/v3/files/${latest.id}?uploadType=media&supportsAllDrives=true`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: local });
  if (!r.ok) { console.log('ACTION patch-failed ' + r.status + ' ' + (await r.text())); process.exit(1); }
  console.log('ACTION patched');
  const back = Buffer.from(await (await api(t, `https://www.googleapis.com/drive/v3/files/${latest.id}?alt=media&supportsAllDrives=true`)).arrayBuffer());
  if (sha(back) === sha(local)) console.log('VERIFY OK'); else { console.log('VERIFY FAIL'); process.exit(1); }
}
let pruneFailed = 0;
if (prune) for (const f of files.slice(1)) {
  const r = await api(t, `https://www.googleapis.com/drive/v3/files/${f.id}?supportsAllDrives=true`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
  if (!r.ok) pruneFailed++;
  console.log(`PRUNED ${f.id} ${r.ok ? 'ok' : 'failed ' + r.status}`);
}
if (pruneFailed) { console.log(`DONE-WITH-ERRORS prune-failed=${pruneFailed}`); process.exit(1); }
console.log('DONE');
