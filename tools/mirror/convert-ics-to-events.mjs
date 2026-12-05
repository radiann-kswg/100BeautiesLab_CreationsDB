// ICS -> events JSON（誕生日カレンダーのDriveミラー用）。使い方: node convert-ics-to-events.mjs <in.ics> <out.json>
import fs from 'node:fs';
const [,, inp, out] = process.argv;
if (!inp || !out) { console.error('usage: node convert-ics-to-events.mjs <in.ics> <out.json>'); process.exit(2); }
const raw = fs.readFileSync(inp, 'utf8').replace(/\r\n/g, '\n');
const b = (raw.match(/BEGIN:VEVENT/g) || []).length, e = (raw.match(/END:VEVENT/g) || []).length;
if (b !== e || !raw.trimEnd().endsWith('END:VCALENDAR')) { console.error(`CORRUPT begin=${b} end=${e}`); process.exit(3); }
const text = raw.replace(/\n[ \t]/g, ''); // 折返し行の連結
const unesc = s => s.replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c)); // ICS エスケープ(\n \, \; \\)を1回で戻す
const events = [];
for (const blk of text.split('BEGIN:VEVENT').slice(1)) {
  const body = blk.split('END:VEVENT')[0];
  const get = k => { const m = body.match(new RegExp('^' + k + '(?:;[^:\\n]*)?:(.*)$', 'm')); return m ? m[1] : ''; };
  const dt = get('DTSTART').replace(/\D/g, '');
  const month = +dt.slice(4, 6), day = +dt.slice(6, 8);
  const cat = get('CATEGORIES').includes('誕生日') ? 'b' : 'a';
  let sum = unesc(get('SUMMARY')), icon = cat === 'b' ? '🎂' : '🎉';
  const mi = sum.match(/^(\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*)\s+(.*)$/su);
  if (mi) { icon = mi[1]; sum = mi[2]; }
  let name = sum, label = '';
  const k = sum.indexOf('（');
  if (k >= 0) { name = sum.slice(0, k); label = sum.slice(k + 1); if (!label.includes('）') && /（/.test(sum)) label += ''; label = label.replace(/）$/, ''); }
  const desc = unesc(get('DESCRIPTION'));
  const work = ((desc.match(/^作品: (.*)$/m) || [])[1] || '').trim();
  const db = ((desc.match(/^DB: (.*)$/m) || [])[1] || '').trim();
  // 現行ICS(2026-12時点)の説明欄: 作品/DB/英名(1行目が英名・2行目以降は補足)/同一人物の別名義/記念日/出典。
  // note = 上記以外の行（英名の2行目以降・同一人物の別名義など）。2026-11-28のミラーと一致することを確認。
  const note = desc.split('\n').filter(x => x.trim() && !/^(作品|DB|記念日|出典|英名): /.test(x)).join('\n').trim();
  events.push({ month, day, cat, icon, name: name.trim(), label: label.trim(), work, db, note });
}
fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), count: events.length, events }));
console.log(`CONVERT OK count=${events.length}`);
