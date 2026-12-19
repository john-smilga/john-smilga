// Draws the profile as one editor window, cut into SVG strips in assets/, and writes README.md around them.
// Reads profile.config.mjs (hand-written text) and data/stats.json (numbers from fetch.mjs).
//
// Every strip is full-bleed dark, so stacked together they read as one panel with no gaps.
// A line-number gutter runs down the left edge and keeps counting from strip to strip.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import config from '../profile.config.mjs';

const ROOT = new URL('../', import.meta.url);
const ASSETS = new URL('assets/', ROOT);
const stats = JSON.parse(await readFile(new URL('data/stats.json', ROOT), 'utf8'));

// ---------- look ----------

const W = 880; // full width of a strip
const G = 60; // gutter width
const PAD = 12; // space between the gutter and the content, and inside split cells
const X0 = G + PAD; // where content starts
const LH = 28; // one editor line
const TITLE_H = 40; // the window's title bar
const R = 12; // outer corner radius (top of first strip, bottom of last)
const FONT = `'JetBrains Mono','SF Mono',SFMono-Regular,ui-monospace,Menlo,Consolas,'Liberation Mono',monospace`;

const C = {
  bg: '#0f141c',
  gutter: '#0b0f16',
  line: '#232b37', // borders and outlines
  current: '#151b25', // the line the cursor is on
  text: '#e6edf3',
  muted: '#8b949e',
  dim: '#4a525e',
  accent: '#ff9e64',
  ink: '#11131a',
  // Syntax colors, used only in the intro code.
  keyword: '#c4a7f5',
  string: '#a8d88f',
  prop: '#8ccff5',
  punct: '#9aa4b2',
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => n.toLocaleString('en-US');
const charW = (size) => size * 0.6; // monospace glyph width
const day = (iso) => iso.slice(0, 10);
const r2 = (n) => Math.round(n * 100) / 100;

function svg(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r2(w)}" height="${h}" viewBox="0 0 ${r2(w)} ${h}" font-family="${FONT}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
${body}
</svg>
`;
}

// Background for a strip: square corners, or rounded on top or bottom only.
function stripBg(w, h, corners = 'none', fill = C.bg) {
  if (corners === 'top')
    return `<path d="M0 ${R}a${R} ${R} 0 0 1 ${R}-${R}h${w - 2 * R}a${R} ${R} 0 0 1 ${R} ${R}v${h - R}H0z" fill="${fill}"/>`;
  if (corners === 'bottom')
    return `<path d="M0 0h${w}v${h - R}a${R} ${R} 0 0 1-${R} ${R}H${R}a${R} ${R} 0 0 1-${R}-${R}z" fill="${fill}"/>`;
  return `<rect width="${r2(w)}" height="${h}" fill="${fill}"/>`;
}

// The line numbers keep counting across every strip.
let lineNo = 0;
function gutter(top, count, { current = -1 } = {}) {
  let out = `<rect x="0" y="${top}" width="${G}" height="${count * LH}" fill="${C.gutter}"/>`;
  for (let i = 0; i < count; i++) {
    lineNo++;
    const y = top + i * LH + 19;
    out += `<text x="${G - 16}" y="${y}" font-size="13" fill="${i === current ? C.text : C.dim}" text-anchor="end">${lineNo}</text>`;
  }
  return out;
}
const baseline = (top, i) => top + i * LH + 19;

// One line of text made of [text, color] pieces.
function textLine(x, y, size, tokens, extra = '') {
  const spans = tokens.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join('');
  return `<text x="${x}" y="${y}" font-size="${size}" xml:space="preserve" ${extra}>${spans}</text>`;
}

// A section heading that works as a divider: "// STATS ─────────── live from the GitHub API".
function heading(y, title, note) {
  const size = 16;
  const spacing = 2;
  const label = title.toUpperCase();
  let out = `<text x="${X0}" y="${y + 1}" font-size="${size}" font-weight="800" xml:space="preserve"><tspan fill="${C.dim}">// </tspan><tspan fill="${C.accent}" letter-spacing="${spacing}">${esc(label)}</tspan></text>`;
  const titleEnd = X0 + (3 + label.length) * charW(size) + label.length * spacing;
  const noteW = note ? note.length * charW(12) : 0;
  const ruleEnd = W - 24 - (note ? noteW + 16 : 0);
  out += `<line x1="${r2(titleEnd + 12)}" y1="${y - 4.5}" x2="${r2(ruleEnd)}" y2="${y - 4.5}" stroke="${C.line}" stroke-width="1"/>`;
  if (note) out += `<text x="${W - 24}" y="${y}" font-size="12" fill="${C.muted}" text-anchor="end">${esc(note)}</text>`;
  return out;
}

function wrapWords(text, maxChars) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// ---------- strips ----------

function headerStrip() {
  const { intro } = config;
  const size = 15;
  const prop = (key, value) => [[`  ${key}`, C.prop], [': ', C.punct], [`"${value}"`, C.string], [',', C.punct]];
  const code = [
    [],
    [['// hello, world', C.dim]],
    [['const ', C.keyword], [config.codeName, C.text], [' = ', C.punct], ['{', C.text]],
    [['  name', C.prop], [': ', C.punct], [`"${config.name}"`, C.string], [',', C.punct]],
    ...Object.entries(intro).map(([key, value]) => prop(key, value)),
    [['};', C.text]],
    [['export default ', C.keyword], [config.codeName, C.text], [';', C.punct]],
    [],
  ];
  const cursorLine = code.length - 2;
  const H = TITLE_H + code.length * LH;

  // Title bar: quiet dots, one tab, the path on the right.
  const tab = config.fileName;
  const tabW = tab.length * charW(13) + 32;
  let body = stripBg(W, H, 'top', C.gutter);
  body += `<rect x="0" y="${TITLE_H}" width="${W}" height="${H - TITLE_H}" fill="${C.bg}"/>
<line x1="0" y1="${TITLE_H - 0.5}" x2="${W}" y2="${TITLE_H - 0.5}" stroke="${C.line}"/>
<circle cx="22" cy="20" r="5.5" fill="${C.dim}"/><circle cx="40" cy="20" r="5.5" fill="${C.dim}"/><circle cx="58" cy="20" r="5.5" fill="${C.dim}"/>
<rect x="${G + 20}" y="6" width="${tabW}" height="${TITLE_H - 6}" fill="${C.bg}"/>
<rect x="${G + 20}" y="6" width="${tabW}" height="2" fill="${C.accent}"/>
<text x="${G + 36}" y="28" font-size="13" fill="${C.text}">${esc(tab)}</text>
<text x="${W - 20}" y="28" font-size="12" fill="${C.dim}" text-anchor="end">${esc(config.path)}</text>`;

  body += `<rect x="${G}" y="${TITLE_H + cursorLine * LH}" width="${W - G}" height="${LH}" fill="${C.current}"/>`;
  body += gutter(TITLE_H, code.length, { current: cursorLine });
  code.forEach((tokens, i) => {
    if (tokens.length) body += textLine(X0, baseline(TITLE_H, i), size, tokens);
  });
  const last = code[cursorLine].map(([t]) => t).join('');
  const cx = X0 + last.length * charW(size) + 3;
  body += `<rect x="${cx}" y="${baseline(TITLE_H, cursorLine) - 14}" width="8" height="18" fill="${C.accent}"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite"/></rect>`;

  // The badge with the initials.
  const bs = 132;
  const groupH = bs + 30;
  const bx = W - 48 - bs;
  const by = TITLE_H + (code.length * LH - groupH) / 2;
  body += `<rect x="${bx}" y="${by}" width="${bs}" height="${bs}" rx="18" fill="${C.accent}"/>
<text x="${bx + bs - 14}" y="${by + bs - 16}" font-size="58" font-weight="800" fill="${C.ink}" text-anchor="end" letter-spacing="-2">${esc(config.initials)}</text>
<text x="${bx + bs / 2}" y="${by + bs + 28}" font-size="14" font-weight="700" fill="${C.text}" text-anchor="middle">${esc(config.badgeLabel)}</text>`;

  // Alt text reads the object out loud: "learnsInPublic" becomes "learns in public".
  const words = (key) => key.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`);
  const alt = `${config.name}. ${Object.entries(intro).map(([k, v]) => `${words(k)}: ${v}`).join('. ')}.`;
  return { file: 'header.svg', alt, svg: svg(W, H, alt, body) };
}

// A row split into several linked images: a gutter piece, then equal cells.
function gutterPiece(file, lines) {
  const H = lines * LH;
  const body = stripBg(G, H) + gutter(0, lines);
  return { file, alt: '', svg: svg(G, H, '', body) };
}

function linkCell(link, cellW, lines) {
  const H = lines * LH;
  const bx = PAD;
  const bw = cellW - 2 * PAD;
  const by = 8;
  const bh = H - 16;
  const labelW = link.label.length * charW(12) + (link.label.length - 1) * 1.5;
  const lx = bx + (bw - labelW - 14) / 2;
  const body = `${stripBg(cellW, H)}
<rect x="${bx + 0.5}" y="${by + 0.5}" width="${bw - 1}" height="${bh - 1}" rx="7" fill="none" stroke="${C.line}"/>
<text x="${r2(lx)}" y="${by + bh / 2 + 4}" font-size="12" font-weight="700" letter-spacing="1.5" fill="${C.text}">${esc(link.label)}</text>
<path d="M${r2(lx + labelW + 6)} ${by + bh / 2 + 3}l7-7m-5 0h5v5" fill="none" stroke="${C.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return { file: `link-${link.id}.svg`, alt: link.label, url: link.url, svg: svg(cellW, H, link.label, body) };
}

function statsStrip() {
  const lines = 6;
  const H = lines * LH;
  const top = stats.topRepos[0];
  const items = [
    { label: 'followers', value: fmt(stats.followers) },
    { label: 'stars earned', value: fmt(stats.totalStars) },
    { label: 'public repos', value: fmt(stats.publicRepos) },
    { label: `top repo: ${top.name}`, value: fmt(top.stars), star: true },
  ];
  let body = stripBg(W, H) + gutter(0, lines);
  body += heading(baseline(0, 1), 'stats', 'live from the GitHub API');
  const colW = (W - X0 - 24) / items.length;
  items.forEach((it, i) => {
    const x = X0 + i * colW;
    let vx = x;
    if (it.star) {
      body += `<text x="${x}" y="${baseline(0, 4) - 2}" font-size="22" fill="${C.accent}">★</text>`;
      vx = x + 26;
    }
    body += `<text x="${r2(vx)}" y="${baseline(0, 4) - 2}" font-size="30" font-weight="800" fill="${C.text}">${esc(it.value)}</text>
<text x="${r2(x)}" y="${baseline(0, 5)}" font-size="12" fill="${C.muted}">${esc(it.label)}</text>`;
  });
  const alt = `GitHub stats: ${fmt(stats.followers)} followers, ${fmt(stats.totalStars)} stars, ${fmt(stats.publicRepos)} public repos, top repo ${top.name} with ${fmt(top.stars)} stars.`;
  return { file: 'stats.svg', alt, svg: svg(W, H, alt, body) };
}

function workStrip() {
  const rows = config.work;
  const lines = 2 + rows.length;
  const H = lines * LH;
  const dirW = Math.max(...rows.map((r) => r.dir.length)) + 3;
  let body = stripBg(W, H) + gutter(0, lines);
  body += heading(baseline(0, 1), 'day job', 'the code is private, so here is the gist');
  rows.forEach((r, i) => {
    const branch = i === rows.length - 1 ? '└── ' : '├── ';
    body += textLine(X0, baseline(0, 2 + i), 14, [[branch, C.dim], [r.dir.padEnd(dirW), C.text], [r.what, C.muted]]);
  });
  const alt = `Day job: ${rows.map((r) => `${r.dir.replace('/', '')} (${r.what})`).join('; ')}.`;
  return { file: 'work.svg', alt, svg: svg(W, H, alt, body) };
}

function headingStrip(file, title, note) {
  const lines = 2;
  const H = lines * LH;
  const body = stripBg(W, H) + gutter(0, lines) + heading(baseline(0, 1), title, note);
  return { file, alt: note ? `${title}, ${note}` : title, svg: svg(W, H, title, body) };
}

function repoCell(repo, cellW, lines, file) {
  const H = lines * LH;
  const desc = config.repoDescriptions[repo.name] ?? repo.description ?? 'Course project';
  const cx = PAD;
  const cw = cellW - 2 * PAD;
  const starText = repo.stars != null ? fmt(repo.stars) : '';
  const maxName = Math.floor((cw - 32 - (starText.length + 2) * charW(13)) / charW(15));
  const name = repo.name.length > maxName ? repo.name.slice(0, maxName - 1) + '…' : repo.name;
  const lang = repo.language ?? 'Markdown';
  let body = `${stripBg(cellW, H)}
<rect x="${cx + 0.5}" y="10.5" width="${cw - 1}" height="${H - 21}" rx="8" fill="none" stroke="${C.line}"/>
<text x="${cx + 16}" y="40" font-size="15" font-weight="700" fill="${C.text}">${esc(name)}</text>`;
  if (starText) {
    body += textLine(cx + cw - 16, 40, 13, [['★ ', C.accent], [starText, C.muted]], 'text-anchor="end"');
  }
  wrapWords(desc, Math.floor((cw - 32) / charW(13))).slice(0, 2).forEach((line, i) => {
    body += `<text x="${cx + 16}" y="${68 + i * 20}" font-size="13" fill="${C.muted}">${esc(line)}</text>`;
  });
  body += `<circle cx="${cx + 20}" cy="${H - 31}" r="4" fill="${C.dim}"/>
<text x="${cx + 31}" y="${H - 27}" font-size="12" fill="${C.dim}">${esc(lang)}</text>`;
  const alt = `${repo.name}${starText ? `, ${starText} stars` : ''}: ${desc}`;
  return { file, alt, url: repo.url, svg: svg(cellW, H, alt, body) };
}

function stackStrip() {
  const rows = config.stack;
  const lines = 2 + rows.length;
  const H = lines * LH;
  const keyW = Math.max(...rows.map((r) => r.key.length)) + 4;
  let body = stripBg(W, H) + gutter(0, lines);
  body += heading(baseline(0, 1), 'stack');
  rows.forEach((row, i) => {
    const tokens = [[row.key.padEnd(keyW), C.muted]];
    row.items.forEach((item, j) => {
      if (j) tokens.push([' · ', C.dim]);
      tokens.push([item, C.text]);
    });
    body += textLine(X0, baseline(0, 2 + i), 14, tokens);
  });
  const alt = `Tech stack: ${rows.map((r) => `${r.key}: ${r.items.join(', ')}`).join('; ')}.`;
  return { file: 'stack.svg', alt, svg: svg(W, H, alt, body) };
}

function footerStrip() {
  const barH = 32;
  const H = LH + barH;
  let body = stripBg(W, H, 'bottom', C.gutter);
  body += `<rect x="${G}" y="0" width="${W - G}" height="${LH}" fill="${C.bg}"/>`;
  body += gutter(0, 1);
  body += `<line x1="0" y1="${LH + 0.5}" x2="${W}" y2="${LH + 0.5}" stroke="${C.line}"/>
<rect x="0" y="${LH + 1}" width="4" height="${barH - 1 - R}" fill="${C.accent}"/>
<text x="20" y="${LH + 21}" font-size="12" fill="${C.muted}" xml:space="preserve">main  ·  ✓ 0 problems</text>
<text x="${W - 20}" y="${LH + 21}" font-size="12" fill="${C.muted}" text-anchor="end" xml:space="preserve">updated ${day(stats.fetchedAt)} by a GitHub Action, every Monday</text>`;
  const alt = `Updated ${day(stats.fetchedAt)} by a GitHub Action.`;
  return { file: 'footer.svg', alt, svg: svg(W, H, alt, body) };
}

// ---------- page ----------

// Rounded down so the cells of a row never add up to more than 100% and wrap.
const pct = (w) => `${Math.floor((w / W) * 100 * 10000) / 10000}%`;
const img = (card, width) => `<img src="./assets/${card.file}" alt="${esc(card.alt)}" width="${width}" align="top">`;
const linked = (card, width) => `<a href="${esc(card.url)}">${img(card, width)}</a>`;

const cards = [];
const readme = [];
const add = (card, width = '100%') => {
  cards.push(card);
  readme.push(img(card, width));
};

// A row of linked cells with a gutter piece in front.
function row(name, lines, cells) {
  const gp = gutterPiece(`${name}-gutter.svg`, lines);
  cards.push(gp, ...cells);
  const cellW = (W - G) / cells.length;
  readme.push(img(gp, pct(G)) + cells.map((c) => linked(c, pct(cellW))).join(''));
}

function repoSection(prefix, title, note, repos) {
  add(headingStrip(`${prefix}.svg`, title, note));
  const lines = 5;
  const cellW = (W - G) / 2;
  for (let i = 0; i < repos.length; i += 2) {
    // Make the gutter piece first so its line numbers come before the cards'.
    const pair = repos.slice(i, i + 2);
    const gp = gutterPiece(`${prefix}-row-${i / 2 + 1}-gutter.svg`, lines);
    const cells = pair.map((r, j) => repoCell(r, cellW, lines, `${prefix}-${i + j + 1}.svg`));
    if (cells.length === 1) cells.push({ file: `${prefix}-empty.svg`, alt: '', svg: svg(cellW, lines * LH, '', stripBg(cellW, lines * LH)) });
    cards.push(gp, ...cells);
    readme.push(img(gp, pct(G)) + cells.map((c) => (c.url ? linked(c, pct(cellW)) : img(c, pct(cellW)))).join(''));
  }
}

add(headerStrip());
const linkLines = 2;
row('links', linkLines, config.links.map((l) => linkCell(l, (W - G) / config.links.length, linkLines)));
add(statsStrip());
if (config.main.length) repoSection('main', 'main project', 'live on AWS', config.main);
add(workStrip());
if (config.building.length) repoSection('building', 'side projects', 'built in public', config.building);
repoSection('repos', 'most-starred repos', 'updated weekly', stats.topRepos);
add(stackStrip());
add(footerStrip());

await rm(ASSETS, { recursive: true, force: true });
await mkdir(ASSETS, { recursive: true });
for (const card of cards) await writeFile(new URL(card.file, ASSETS), card.svg);

const page = [
  '<!-- Built by tools/render.mjs from profile.config.mjs and data/stats.json. Edit those, not this file. -->',
  '<div align="center">',
  ...readme,
  '</div>',
  '',
].join('\n');
await writeFile(new URL('README.md', ROOT), page);
console.log(`Wrote README.md and ${cards.length} images, ${lineNo} lines.`);
