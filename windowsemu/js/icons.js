// Емулятор Windows · іконки: кольорові (файли, папки, диски, застосунки) і контурні (кнопки).
import { extOf, KNOWN, HOME } from './fs.js';

const svg = (s, body, vb = '0 0 48 48') => `<svg class="ico" width="${s}" height="${s}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

// Папка Windows 11 з необов’язковим значком усередині
const FOLDER = (inner = '') => `<path d="M4 12a4 4 0 0 1 4-4h10.3a4 4 0 0 1 2.8 1.2l2.6 2.6H40a4 4 0 0 1 4 4V36a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#ffb900"/><path d="M4 18a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#ffcf45"/><path d="M5 17h38l-1 3H6z" fill="#ffe790"/><path d="M5 36h38l-2 4H8z" fill="#ffbc27"/>${inner}`;
const BADGE = {
  Desktop: '<rect x="15" y="21" width="18" height="12" rx="1.5" fill="#2b88d8"/><rect x="21" y="34" width="6" height="2" fill="#2b88d8"/>',
  Documents: '<path d="M17 19h10l4 4v12H17z" fill="#fff" stroke="#6b8db5" stroke-width="1.2"/><path d="M20 26h8M20 29h8M20 32h6" stroke="#6b8db5" stroke-width="1.2"/>',
  Downloads: '<path d="M24 19v12M18.5 26l5.5 5.5 5.5-5.5" fill="none" stroke="#1a7f37" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 35h14" stroke="#1a7f37" stroke-width="2.6" stroke-linecap="round"/>',
  Pictures: '<rect x="15" y="20" width="18" height="15" rx="2" fill="#4cc2ff"/><path d="m15 32 6-6 5 5 3-3 4 4v1a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z" fill="#0f7b0f"/><circle cx="28.5" cy="24.5" r="2" fill="#fff"/>',
  Music: '<path d="M21 33V22l11-2.5v10" fill="none" stroke="#e3008c" stroke-width="2.4"/><circle cx="19" cy="33" r="2.8" fill="#e3008c"/><circle cx="30" cy="30" r="2.8" fill="#e3008c"/>',
  Videos: '<rect x="15" y="21" width="18" height="13" rx="2" fill="#8764b8"/><path d="m22 24.5 5.5 3-5.5 3z" fill="#fff"/>',
};
export const folderIcon = (s = 48, known = null) => svg(s, FOLDER(known ? BADGE[known] || '' : ''));

// Аркуш паперу із загнутим кутиком і кольоровою позначкою типу
const PAGE = '<path d="M11 4h18l10 10v28a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#b6bcc6" stroke-width="1.4"/><path d="M29 4v8a2 2 0 0 0 2 2h8" fill="#e8ebf0" stroke="#b6bcc6" stroke-width="1.4" stroke-linejoin="round"/>';
const tag = (color, letter) => `<rect x="4" y="24" width="20" height="16" rx="2.5" fill="${color}"/><text x="14" y="36" text-anchor="middle" font-family="Segoe UI,Inter,Arial" font-weight="700" font-size="11" fill="#fff">${letter}</text>`;
const FILES = {
  txt: PAGE + '<path d="M15 20h18M15 25h18M15 30h18M15 35h12" stroke="#7a8494" stroke-width="1.8" stroke-linecap="round"/>',
  docx: PAGE + '<path d="M26 22h8M26 27h8M26 32h8" stroke="#9aa6b8" stroke-width="1.6"/>' + tag('#185abd', 'W'),
  xlsx: PAGE + '<path d="M26 22h8M26 27h8M26 32h8" stroke="#9aa6b8" stroke-width="1.6"/>' + tag('#107c41', 'X'),
  pptx: PAGE + '<path d="M26 22h8M26 27h8M26 32h8" stroke="#9aa6b8" stroke-width="1.6"/>' + tag('#c43e1c', 'P'),
  pdf: PAGE + tag('#d13438', 'PDF'),
  img: PAGE + '<rect x="14" y="19" width="20" height="16" rx="2" fill="#4cc2ff"/><path d="m14 32 6-6 4 4 3-3 7 6v1a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z" fill="#0f7b0f"/><circle cx="29" cy="23.5" r="2.2" fill="#fff"/>',
  audio: PAGE + '<path d="M21 33V22l10-2.5v10" fill="none" stroke="#e3008c" stroke-width="2.2"/><circle cx="19" cy="33" r="2.6" fill="#e3008c"/><circle cx="29" cy="30" r="2.6" fill="#e3008c"/>',
  video: PAGE + '<rect x="14" y="21" width="20" height="14" rx="2" fill="#8764b8"/><path d="m21.5 24.5 6 3.5-6 3.5z" fill="#fff"/>',
  zip: FOLDER('<rect x="21" y="14" width="6" height="26" fill="#8a8a8a"/><path d="M21 17h3M24 20h3M21 23h3M24 26h3M21 29h3" stroke="#cfcfcf" stroke-width="1.6"/><rect x="20" y="31" width="8" height="6" rx="1.5" fill="#5c5c5c"/>'),
  exe: '<rect x="6" y="8" width="36" height="32" rx="4" fill="#eef3fa" stroke="#9aa6b8" stroke-width="1.4"/><rect x="6" y="8" width="36" height="8" rx="4" fill="#2b88d8"/><rect x="6" y="12" width="36" height="4" fill="#2b88d8"/><rect x="12" y="21" width="10" height="13" rx="1.5" fill="#c7d7ee"/><path d="M26 22h10M26 26h10M26 30h7" stroke="#9aa6b8" stroke-width="1.6"/>',
  ini: PAGE + '<circle cx="24" cy="28" r="6" fill="none" stroke="#7a8494" stroke-width="2.4"/><path d="M24 18v3M24 35v3M14 28h3M31 28h3M17 21l2 2M29 33l2 2M17 35l2-2M29 23l2-2" stroke="#7a8494" stroke-width="2.2" stroke-linecap="round"/>',
  file: PAGE,
};
const EXT = { txt: 'txt', md: 'txt', csv: 'txt', log: 'txt', bat: 'ini', docx: 'docx', doc: 'docx', xlsx: 'xlsx', xls: 'xlsx', pptx: 'pptx', ppt: 'pptx', pdf: 'pdf', jpg: 'img', jpeg: 'img', png: 'img', gif: 'img', bmp: 'img', mp3: 'audio', wav: 'audio', mp4: 'video', avi: 'video', zip: 'zip', rar: 'zip', exe: 'exe', ini: 'ini', html: 'txt' };
export const fileIcon = (name, s = 48) => svg(s, FILES[EXT[extOf(name)]] || FILES.file);

// значок хмари на папці: зелена галочка (синхронізовано) або синє коло (триває синхронізація)
export const cloudHook = { get: null };
const cloudBadge = (svgStr, st) => svgStr.replace(/<\/svg>$/, `<circle cx="37" cy="37" r="10" fill="#fff"/><circle cx="37" cy="37" r="8.5" fill="${st === 'sync' ? '#0f6cbd' : st === 'warn' ? '#c4720a' : '#107c10'}"/>${st === 'warn' ? '<path d="M37 32v6M37 41v1" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' : st === 'sync' ? '<path d="M33 37a4 4 0 0 1 7-2.6M41 37a4 4 0 0 1-7 2.6" stroke="#fff" stroke-width="1.8" fill="none"><animateTransform attributeName="transform" type="rotate" from="0 37 37" to="360 37 37" dur="1.2s" repeatCount="indefinite"/></path>' : '<path d="m33 37 3 3 5-6" stroke="#fff" stroke-width="2.2" fill="none"/>'}</svg>`);

// Іконка вузла файлової системи
export function nodeIcon(n, path, s = 48) {
  if (n.type === 'dir') {
    const known = path && path.toLowerCase().startsWith(HOME.toLowerCase() + '\\') && path.split('\\').length === 4 ? Object.keys(KNOWN).find(k => k.toLowerCase() === path.split('\\')[3].toLowerCase()) : null;
    const st = cloudHook.get?.(n);
    return st ? cloudBadge(folderIcon(s, known), st) : folderIcon(s, known);
  }
  return fileIcon(n.name, s);
}

export const driveIcon = (letter, s = 48) => svg(s, `<rect x="5" y="15" width="38" height="20" rx="3" fill="#e1e5ea" stroke="#8d96a3" stroke-width="1.4"/><rect x="5" y="27" width="38" height="8" rx="2" fill="#c7cdd5"/><circle cx="36" cy="31" r="1.8" fill="#13a10e"/>${letter === 'C' ? '<g transform="translate(9 17.5)"><rect width="5" height="5" fill="#0078d4"/><rect x="6" width="5" height="5" fill="#0078d4"/><rect y="6" width="5" height="5" fill="#0078d4"/><rect x="6" y="6" width="5" height="5" fill="#0078d4"/></g>' : ''}`);
export const pcIcon = (s = 48) => svg(s, '<path d="M20 31h8l1 7h6v3H13v-3h6z" fill="#b1bece"/><rect x="3" y="6" width="42" height="29" rx="3" fill="#354e76"/><rect x="5" y="8" width="38" height="24" rx="1" fill="#159eed"/><path d="M5 8h38L5 31" fill="#56ceff"/><path d="M10 32Q26 6 43 14v18" fill="#0966df"/><path d="M20 32Q37 15 43 25v7" fill="#113db4"/><path stroke="#eef6ff" stroke-width="2" d="M13 38h22"/>');
export const binIcon = (full, s = 48) => svg(s, `${full ? '<path d="M15 11l6-5 7 3 6-3 2 6" fill="#fff" stroke="#9aa6b8" stroke-width="1.4"/><rect x="18" y="5" width="9" height="8" rx="1" fill="#ffd75e" transform="rotate(-12 22 9)"/>' : ''}<path d="M10 13h28l-3 28a3 3 0 0 1-3 2.7H16a3 3 0 0 1-3-2.7z" fill="#c9e8ff" fill-opacity=".75" stroke="#5b9bd5" stroke-width="1.6"/><path d="M8 13h32" stroke="#5b9bd5" stroke-width="2.4" stroke-linecap="round"/><path d="M19 19l1 19M24 19v19M29 19l-1 19" stroke="#5b9bd5" stroke-width="1.4" opacity=".7"/>`);
const appIcons = {
  explorer: s => svg(s, FOLDER('<rect x="12" y="23" width="24" height="3" rx="1.5" fill="#0078d4"/>')),
  cmd: s => svg(s, '<rect x="4" y="7" width="40" height="34" rx="4" fill="#1f1f1f"/><rect x="4" y="7" width="40" height="7" rx="4" fill="#3c3c3c"/><rect x="4" y="11" width="40" height="3" fill="#3c3c3c"/><path d="m11 21 6 5-6 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 32h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
  notepad: s => svg(s, '<rect x="9" y="7" width="30" height="36" rx="3" fill="#fff" stroke="#3a96dd" stroke-width="1.6"/><rect x="9" y="7" width="30" height="8" rx="3" fill="#3a96dd"/><rect x="9" y="11" width="30" height="4" fill="#3a96dd"/><path d="M15 21h18M15 26h18M15 31h18M15 36h11" stroke="#9aa6b8" stroke-width="1.8" stroke-linecap="round"/><path d="M15 4v6M21 4v6M27 4v6M33 4v6" stroke="#1f5fa8" stroke-width="2" stroke-linecap="round"/>'),
  bin: s => binIcon(false, s),
  pc: s => pcIcon(s),
  security: s => svg(s, '<path d="M24 4 7 10v12c0 10.5 7.3 18.6 17 22 9.7-3.4 17-11.5 17-22V10z" fill="#0078d4"/><path d="M24 4v40c9.7-3.4 17-11.5 17-22V10z" fill="#005ba1"/><path d="m16.5 24 5.5 5.5 10-11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  firewall: s => svg(s, '<rect x="4" y="9" width="40" height="30" rx="2" fill="#c7522a"/><path d="M4 19h40M4 29h40M15 9v10M30 9v10M10 19v10M24 19v10M38 19v10M17 29v10M31 29v10" stroke="#f3c7b4" stroke-width="2"/><circle cx="35" cy="34" r="10" fill="#2b88d8" stroke="#fff" stroke-width="2"/><path d="M25 34h20M35 24c3 3 3 17 0 20M35 24c-3 3-3 17 0 20" fill="none" stroke="#fff" stroke-width="1.6"/>'),
  taskmgr: s => svg(s, '<rect x="5" y="7" width="38" height="34" rx="4" fill="#fff" stroke="#3b7a3e" stroke-width="1.6"/><rect x="5" y="7" width="38" height="8" rx="4" fill="#3fa045"/><rect x="5" y="11" width="38" height="4" fill="#3fa045"/><path d="M10 33l7-9 6 5 7-11 8 9" fill="none" stroke="#2f7d33" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  browser: s => svg(s, '<circle cx="24" cy="24" r="21" fill="#0d57b8"/><path fill="#008ee9" d="M3 25C5 0 37-6 44 18Q25 4 16 22C11 34 25 42 39 34 24 56-3 40 3 25"/><path fill="#16cfbf" d="M3 23C6-3 44-4 45 20 46 31 24 35 20 24 29 29 32 17 22 15 14 13 8 17 3 23"/><path d="M7 32Q20 43 35 36 14 52 7 32" fill="#163f93"/>'),
  settings: s => svg(s, '<circle cx="24" cy="24" r="19" fill="#5d6b7a"/><path d="M24 12.5 26 15l3.2-.6.8 3.1 3 1.2-.7 3.2 2.2 2.4-2.2 2.4.7 3.2-3 1.2-.8 3.1-3.2-.6-2 2.5-2-2.5-3.2.6-.8-3.1-3-1.2.7-3.2-2.2-2.4 2.2-2.4-.7-3.2 3-1.2.8-3.1 3.2.6z" fill="#e9eef3"/><circle cx="24" cy="24" r="4.5" fill="#5d6b7a"/>'),
  router: s => svg(s, '<rect x="5" y="22" width="38" height="14" rx="3" fill="#2f3b4a"/><path d="M13 22 10 8M35 22l3-14" stroke="#2f3b4a" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="29" r="1.8" fill="#3fd06a"/><circle cx="18" cy="29" r="1.8" fill="#3fd06a"/><circle cx="24" cy="29" r="1.8" fill="#f5b400"/><path d="M29 29h9" stroke="#8fa3b8" stroke-width="2" stroke-linecap="round"/><path d="M14 40h20" stroke="#2f3b4a" stroke-width="2.4" stroke-linecap="round"/>'),
  ncpa: s => svg(s, '<rect x="4" y="6" width="26" height="19" rx="2" fill="#2b88d8"/><rect x="7" y="9" width="20" height="13" fill="#cfe8fb"/><path d="M17 25v6M11 31h12" stroke="#3d4a5a" stroke-width="2.4" stroke-linecap="round"/><circle cx="35" cy="39" r="2.6" fill="#0f7b0f"/><path d="M29.5 33.5a8 8 0 0 1 11 0M25.5 29a14 14 0 0 1 19 0" fill="none" stroke="#0f7b0f" stroke-width="2.8" stroke-linecap="round"/>'),
  mail: s => svg(s, '<rect x="3" y="10" width="42" height="31" rx="5" fill="#0961c3"/><rect x="9" y="5" width="30" height="26" rx="3" fill="#bcecff"/><path d="M12 11h24m-24 5h18" stroke="#388bce" stroke-width="2"/><path d="M3 13l36 27H8q-5 0-5-5" fill="#278eef"/><path d="M45 13L6 40h34q5 0 5-5" fill="#04bbfa"/><circle cx="39" cy="8" r="6" fill="#e9344f" stroke="#fff" stroke-width="2"/>'),
  chat: s => svg(s, '<path d="M8 8h28a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H22l-9 8v-8H8a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="#7a3fd0"/><circle cx="14" cy="19.5" r="2.2" fill="#fff"/><circle cx="22" cy="19.5" r="2.2" fill="#fff"/><circle cx="30" cy="19.5" r="2.2" fill="#fff"/>'),
  help: s => svg(s, '<circle cx="24" cy="24" r="19" fill="#0078d4"/><path d="M19 19a5 5 0 1 1 7.5 4.3c-1.6.9-2.5 2-2.5 3.7v1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="33.5" r="2" fill="#fff"/>'),
};
export const appIcon = (app, s = 48) => Object.hasOwn(appIcons, app) ? appIcons[app](s) : folderIcon(s);
export const winLogo = (s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><rect x="1" y="1" width="8.5" height="8.5" rx="1" fill="#0078d4"/><rect x="10.5" y="1" width="8.5" height="8.5" rx="1" fill="#0078d4"/><rect x="1" y="10.5" width="8.5" height="8.5" rx="1" fill="#0078d4"/><rect x="10.5" y="10.5" width="8.5" height="8.5" rx="1" fill="#0078d4"/></svg>`;

/* ── контурні іконки інтерфейсу ── */
const L = {
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>', forward: '<path d="M5 12h14M12 5l7 7-7 7"/>', up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  cut: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  paste: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  rename: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  sort: '<path d="m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16"/>', view: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>', min: '<path d="M5 12h14"/>', max: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>', unmax: '<rect x="4" y="8" width="12" height="12" rx="1.5"/><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4H18.5A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16"/>',
  terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>', folderPlus: '<path d="M12 10v6M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  filePlus: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M9 15h6M12 18v-6"/>',
  open: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>', props: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  wifi2: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  coffee: '<path d="M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2"/>',
  virus: '<path d="m12 3 1.6 2.6L16.5 5l.3 3 2.7 1.4-1.4 2.6 1.4 2.6-2.7 1.4-.3 3-2.9-.6L12 21l-1.6-2.6-2.9.6-.3-3-2.7-1.4L5.9 12 4.5 9.4 7.2 8l.3-3 2.9.6z"/><circle cx="12" cy="12" r="3"/>',
  person: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>', browser: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M2 9h20M6 6.5h.01M9 6.5h.01"/>',
  chip: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>', heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  family: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>', exportI: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>', importI: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  tree: '<path d="M3 3h6v6H3zM15 15h6v6h-6zM6 9v6a3 3 0 0 0 3 3h6"/>', panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>', monitor: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>', lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>', save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',
  wifi: '<path d="M12 20h.01M2 8.82a15 15 0 0 1 20 0M5 12.859a10 10 0 0 1 14 0M8.5 16.429a5 5 0 0 1 7 0"/>', volume: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  question: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>', home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wrap: '<path d="M3 6h18M3 12h15a3 3 0 1 1 0 6h-4"/><path d="m16 16-2 2 2 2M3 18h7"/>', zoomIn: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>', zoomOut: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6"/>',
  apps: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/><path d="M14 17.5h7M17.5 14v7"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-5 4 3 5-7"/>', rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  puzzle: '<path d="M19.44 7.85c-.47.47-1.08.7-1.72.7a2.4 2.4 0 0 1-1.7-4.1l-1.57-1.56a1 1 0 0 0-1.4 0L11.5 4.43a.98.98 0 0 0 .29.84c.47.47.7 1.08.7 1.72a2.4 2.4 0 0 1-4.1 1.7.98.98 0 0 0-.84-.28L4.01 10.2a1 1 0 0 0 0 1.4l1.56 1.57c.24.24.6.31.93.18a2.4 2.4 0 0 1 2.96 3.26c-.13.33-.06.69.18.93l1.56 1.56a1 1 0 0 0 1.42 0l1.56-1.56a.98.98 0 0 1 .94-.18 2.4 2.4 0 1 0 1.37-4.6.98.98 0 0 1-.6-.95l.01-.08a.98.98 0 0 1 .25-.6l1.88-1.88a1 1 0 0 0 0-1.41z"/>',
  play: '<path d="M6 3l14 9-14 9z"/>', stop: '<rect width="14" height="14" x="5" y="5" rx="2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  star: '<path d="M11.5 2.3a.6.6 0 0 1 1 0l2.6 5.3 5.8.8a.6.6 0 0 1 .3 1l-4.2 4.1 1 5.8a.6.6 0 0 1-.8.6L12 17.2l-5.2 2.7a.6.6 0 0 1-.8-.6l1-5.8-4.2-4.1a.6.6 0 0 1 .3-1l5.8-.8z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>', download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>', eyeOff: '<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20M14.12 14.12a3 3 0 1 1-4.24-4.24"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>', calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
  text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>', link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  router: '<rect width="20" height="8" x="2" y="13" rx="2"/><path d="M6.01 17H6M10.01 17H10M15 10v3M17.84 7.17a4 4 0 0 0-5.66 0M20.66 4.34a8 8 0 0 0-11.31 0"/>',
  network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>',
  arrows: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>', baby: '<path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
  gauge: '<path d="m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0"/>', tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  rain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24M16 14v6M8 14v6M12 16v6"/>',
  desktop: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect width="12" height="20" x="6" y="2" rx="2"/><path d="M11 18h2"/>',
  laptop: '<rect width="16" height="11" x="4" y="4" rx="1.5"/><path d="M2 19h20l-2-4H4z"/>',
  tv: '<rect width="20" height="13" x="2" y="5" rx="2"/><path d="M8 21h8M8 2l4 3 4-3"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
};
export const ui = (n, s = 16) => `<svg class="ui-ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${L[n] || L.info}</svg>`;
