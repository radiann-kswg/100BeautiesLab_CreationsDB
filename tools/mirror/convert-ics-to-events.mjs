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
  // 説明欄を「ラベル: 値」のブロックに分ける（値は次のラベル行まで続く。作品名などが複数行になることがある）。
  // 現行ICS(2026-12時点)のラベル: 作品/DB/英名(1行目が英名・2行目以降は補足)/同一人物の別名義/記念日/出典。
  const blocks = [];
  for (const line of desc.split('\n')) {
    const m = line.match(/^([^\s:：]{1,16}): ?(.*)$/u);
    if (m) blocks.push({ key: m[1], lines: [m[2]] });
    else if (blocks.length) blocks[blocks.length - 1].lines.push(line);
  }
  const block = k => blocks.find(x => x.key === k);
  const work = (block('作品')?.lines || []).map(x => x.trim()).filter(Boolean).join(' ');
  const db = (block('DB')?.lines || []).map(x => x.trim()).filter(Boolean).join(' ');
  // note = 英名の2行目以降 + 作品/DB/英名/記念日/出典 以外のブロック（「同一人物の別名義: …」など）。2026-11-28 のミラーと同じ形。
  const noteLines = [];
  for (const x of blocks) {
    if (x.key === '英名') noteLines.push(...x.lines.slice(1));
    else if (!['作品', 'DB', '記念日', '出典'].includes(x.key)) noteLines.push(`${x.key}: ${x.lines.join('\n')}`);
  }
  const note = noteLines.map(x => x.trim()).filter(Boolean).join('\n');
  events.push({ month, day, cat, icon, name: name.trim(), label: label.trim(), work, db, note });
}
fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), count: events.length, events }));
console.log(`CONVERT OK count=${events.length}`);
