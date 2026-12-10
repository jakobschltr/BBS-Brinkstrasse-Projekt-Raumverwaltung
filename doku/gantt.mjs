// Gantt-Diagramm aus zeitplan.json → gantt.html (Rendern: siehe README-Zeile unten)
// Aufruf: node doku/gantt.mjs → gantt.html; PNG: Chrome --headless=new --force-device-scale-factor=2 --window-size=<ausgegebene Größe> --screenshot=doku/abbildungen/gantt.png file://…/doku/gantt.html
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const plan = JSON.parse(readFileSync(dir + 'zeitplan.json', 'utf8'));
const offen = plan.filter((p) => !/^\d{4}-\d\d-\d\d$/.test(p.von) || !/^\d{4}-\d\d-\d\d$/.test(p.bis) || p.stunden == null);
if (offen.length) throw new Error('Zeitplan unvollständig: ' + offen.map((p) => p.phase).join(', '));

const tag = 864e5, d = (s) => new Date(s + 'T00:00:00Z').getTime();
const start = Math.min(...plan.map((p) => d(p.von)));
// Diagramm beginnt am Montag der ersten Woche
const montag = start - ((new Date(start).getUTCDay() + 6) % 7) * tag;
const ende = Math.max(...plan.map((p) => d(p.bis))) + tag;
const wochen = Math.ceil((ende - montag) / (7 * tag));
const L = 170, W = 46, Z = 40, K = 56; // Labelbreite, Wochenbreite, Zeilenhöhe, Kopfhöhe
const breite = L + wochen * W + 70, hoehe = K + plan.length * Z + 10;
const x = (t) => L + ((t - montag) / (7 * tag)) * W;
const kw = (t) => { const z = new Date(t + 3 * tag); const j = new Date(Date.UTC(z.getUTCFullYear(), 0, 4)); return 1 + Math.round((z - j) / (7 * tag) - ((j.getUTCDay() + 6) % 7 - 3) / 7); };
const fmt = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const farben = ['#2f5d8a', '#3f7cb5', '#c0392b', '#d98c1f', '#4e8f5a'];

let svg = '';
for (let w = 0; w < wochen; w++) {
  const t = montag + w * 7 * tag, xx = L + w * W;
  svg += `<rect x="${xx}" y="${K}" width="${W}" height="${plan.length * Z}" fill="${w % 2 ? '#f6f8fa' : '#fff'}"/>`;
  svg += `<text x="${xx + W / 2}" y="22" class="kw">KW ${kw(t)}</text><text x="${xx + W / 2}" y="40" class="dt">${fmt(t)}</text>`;
}
plan.forEach((p, i) => {
  const y = K + i * Z, x1 = x(d(p.von)), x2 = x(d(p.bis) + tag);
  svg += `<line x1="0" x2="${breite}" y1="${y}" y2="${y}" stroke="#d0d7de"/>`;
  svg += `<text x="8" y="${y + 17}" class="ph">${p.phase}</text><text x="8" y="${y + 32}" class="vw">${p.verantwortlich}</text>`;
  svg += `<rect x="${x1}" y="${y + 9}" width="${Math.max(x2 - x1, 4)}" height="${Z - 18}" rx="3" fill="${farben[i % farben.length]}"/>`;
  svg += `<text x="${x2 + 6}" y="${y + 25}" class="h">${p.stunden} h</text>`;
});
svg += `<line x1="0" x2="${breite}" y1="${K + plan.length * Z}" y2="${K + plan.length * Z}" stroke="#d0d7de"/>`;
const summe = plan.reduce((s, p) => s + p.stunden, 0);
writeFileSync(dir + 'gantt.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#fff}
text{font-family:Arial,sans-serif}.kw{font-size:11px;font-weight:bold;text-anchor:middle;fill:#24292f}.dt{font-size:10px;text-anchor:middle;fill:#57606a}
.ph{font-size:13px;font-weight:bold;fill:#24292f}.vw{font-size:11px;fill:#57606a}.h{font-size:11px;fill:#24292f}</style>
<svg id=box xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${hoehe}">${svg}</svg>`);
console.log(`${breite}x${hoehe}  Summe ${summe} h`);
