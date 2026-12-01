// Емулятор Windows · демонстраційна «хмарна папка»: майстер із 5 кроків, значок на папці, автосинхронізація,
// вкладка «Хмара» у властивостях. Усе відбувається лише в емуляторі: нічого нікуди не надсилається.
// Стан — у fs.s.cloud (за id папки). Пароль не зберігається: запам'ятовуємо лише факт, що він є.
import { dialog, esc, h } from './ui.js';
import { lc, fmtSize } from './fs.js';
import { ui, folderIcon } from './icons.js';

const QUOTA = 5 * 1024 ** 3, RX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, SENS = /паспорт|парол|password|секрет|ключ|\.env|банк|картк|скан/i;
const DAYS = [[1, '1 день'], [7, '7 днів'], [30, '30 днів'], [0, 'Без обмеження']];
const MODES = [['two', 'Двостороння синхронізація', 'Зміни на комп’ютері потрапляють у хмару, і видалення теж: хмара завжди дзеркалить папку.'],
  ['up', 'Лише завантажувати в хмару', 'Резервна копія: нові й змінені файли вантажаться, а видалення на комп’ютері хмару не зачіпає.'],
  ['manual', 'Лише вручну', 'Саме нічого не відбувається: ви синхронізуєте кнопкою «Синхронізувати зараз».']];
const ROLES = { view: 'Перегляд', edit: 'Редагування' };
const STEPS = [['Назва й вхід', 'Як називається хмара і чий це обліковий запис'], ['Що синхронізувати', 'Які папки й файли поїдуть у хмару'], ['Режим', 'Як зберігати зміни'], ['Доступ', 'Хто бачитиме папку'], ['Перевірка', 'Підсумок і ризики']];

const store = fs => (fs.s.cloud = fs.s.cloud && typeof fs.s.cloud === 'object' ? fs.s.cloud : {});
const timers = new Map();
let SYS = null;
const token = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('').replace(/^(.{4})/, '$1-');
const hm = t => new Date(t).toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' });
const login = e => e.split('@')[0];

// усі файли папки, що потрапляють у хмару: { rel: розмір }
function scan(fs, n, c) {
  const ex = new Set((c?.excl || []).map(lc)), out = {};
  const go = (d, rel) => { for (const k of d.children || []) { const r = rel ? rel + '\\' + k.name : k.name; if (k.type === 'dir') go(k, r); else if (!ex.has(lc(r))) out[r] = fs.sizeOf(k) + (k.modified % 997 ? 0 : 0); } };
  go(n, ''); return out;
}
const sigOf = (m, fs, n) => { let s = 0; const go = d => { for (const k of d.children || []) { if (k.type === 'dir') go(k); else s += (k.modified || 0) % 1e7 + fs.sizeOf(k); } }; go(n); return s + Object.keys(m).length * 31; };
const sum = m => Object.values(m).reduce((a, b) => a + b, 0);
const cloudNode = (fs, id) => { const p = fs.pathOf(id); return p ? { path: p, n: fs.node(p) } : null; };

export const cloudOf = (fs, n) => (n?.type === 'dir' ? store(fs)[n.id] || null : null);
export function cloudState(fs, n) { const c = cloudOf(fs, n); return c ? (c.syncing ? 'sync' : c.pending ? 'warn' : 'ok') : ''; }
export const cloudLink = c => `https://disk.example/s/${c.token}`;
const logAdd = (c, msg) => { (c.log ||= []).unshift([Date.now(), msg]); c.log.length = Math.min(c.log.length, 30); };

function finish(fs, id, msg) {
  const c = store(fs)[id], x = c && cloudNode(fs, id); if (!x) { delete store(fs)[id]; fs.emit('cloud'); return; }
  const cur = scan(fs, x.n, c), old = c.map || {};
  const add = Object.keys(cur).filter(k => !(k in old)).length, del = Object.keys(old).filter(k => !(k in cur)).length, chg = Object.keys(cur).filter(k => k in old && old[k] !== cur[k]).length;
  c.map = c.mode === 'up' ? { ...old, ...cur } : cur; c.sig = sigOf(cur, fs, x.n); c.at = Date.now(); c.syncing = false; c.pending = false; timers.delete(id);
  if (msg) logAdd(c, msg); else if (add + del + chg) logAdd(c, `Синхронізовано зміни: нових ${add}, змінених ${chg}${c.mode === 'up' ? '' : `, видалених ${del}`}`); else logAdd(c, 'Синхронізовано: змін немає');
  fs.emit('cloud'); return { add, del, chg };
}
function startSync(fs, id, ms = 1600, msg) {
  const c = store(fs)[id]; if (!c) return;
  c.syncing = true; c.t0 = Date.now(); c.dur = ms; clearTimeout(timers.get(id)); fs.emit('cloud');
  timers.set(id, setTimeout(() => { finish(fs, id, msg); const k = store(fs)[id]; if (k && !msg) SYS?.toast?.(`Хмара «${k.name}»: синхронізовано, файлів ${Object.keys(k.map).length}`); }, ms));
}

export function initCloud(fs, sys) {
  SYS = sys;
  for (const [id, c] of Object.entries(store(fs))) { if (!fs.pathOf(id) || !c.map) delete store(fs)[id]; else if (c.syncing) finish(fs, id); }
  let t = 0;
  fs.on(w => {
    if (w === 'cloud' || w === 'avscan' || !Object.keys(store(fs)).length) return;
    clearTimeout(t);
    t = setTimeout(() => {
      for (const [id, c] of Object.entries(store(fs))) {
        const x = cloudNode(fs, id); if (!x) { delete store(fs)[id]; fs.emit('cloud'); continue; }
        if (c.syncing || sigOf(scan(fs, x.n, c), fs, x.n) === c.sig) continue;
        if (c.mode === 'manual') { if (!c.pending) { c.pending = true; fs.emit('cloud'); SYS?.toast?.(`Хмара «${c.name}»: є зміни, натисніть «Синхронізувати зараз»`); } } else startSync(fs, id);
      }
    }, 400);
  });
}
export const syncNow = (fs, path) => { const n = fs.node(path), c = cloudOf(fs, n); if (c && !c.syncing) startSync(fs, n.id); };

/* ───────── майстер ───────── */
function pwScore(p) { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/\d/.test(p) && /[a-zа-яіїєґ]/i.test(p)) s++; if (/[A-ZА-ЯІЇЄҐ]/.test(p) && /[^\w\sа-яіїєґА-ЯІЇЄҐ]/.test(p)) s++; return Math.min(4, s); }
const PW = ['Дуже слабкий', 'Слабкий', 'Середній', 'Добрий', 'Надійний'];
function flat(fs, n, out = [], rel = '', depth = 0) {
  for (const k of n.children || []) { if (out.length > 300) break; const r = rel ? rel + '\\' + k.name : k.name; out.push({ rel: r, k, depth, size: fs.sizeOf(k) }); if (k.type === 'dir') flat(fs, k, out, r, depth + 1); }
  return out;
}

// edit: false — створення (5 кроків); true — лише крок «Доступ» для наявної хмари
export function openWizard(fs, path, { edit = false } = {}) {
  const n = fs.node(path); if (!n || n.type !== 'dir') return Promise.resolve(false);
  const c0 = cloudOf(fs, n), items = flat(fs, n), files = items.filter(i => i.k.type === 'file');
  const W = { step: edit ? 3 : 0, max: edit ? 3 : 0, err: {}, view: 'form', pwShow: false, pwd: '', pwd2: '',
    name: c0?.name || n.name, account: c0?.account || '', mode: c0?.mode || 'two', pass: '',
    chk: new Set(files.filter(f => !(c0?.excl || []).map(lc).includes(lc(f.rel))).map(f => f.rel)),
    members: (c0?.members || []).map(m => ({ ...m })), link: { on: c0 ? c0.link.on : true, days: c0 ? c0.link.days : 7, pass: c0 ? c0.link.pass : false }, linkPw: '', ok: false, done: false };
  const order = edit ? [3] : [0, 1, 2, 3, 4];
  return new Promise(res => {
    const root = h(`<div class="dlg-back"><div class="dlg cw" role="dialog" aria-modal="true" aria-label="Хмарне сховище"><header class="dlg-title"><span>${edit ? 'Хмара: доступ і учасники' : 'Хмарне сховище'} · ${esc(n.name)}</span><button class="wb close" data-x title="Закрити" aria-label="Закрити">${ui('close', 14)}</button></header><div class="cw-main"></div></div></div>`);
    document.body.appendChild(root);
    const main = root.querySelector('.cw-main');
    const close = v => { document.removeEventListener('keydown', key, true); clearInterval(poll); root.remove(); res(v); };
    const selSize = () => files.filter(f => W.chk.has(f.rel)).reduce((a, f) => a + f.size, 0);
    const sens = () => files.filter(f => W.chk.has(f.rel) && SENS.test(f.k.name));
    const risks = () => { const r = [], s = sens(), ed = W.members.filter(m => m.role === 'edit');
      if (s.length && (W.link.on || W.members.length)) r.push(['bad', `У хмару потрапляє «${s[0].k.name}»${s.length > 1 ? ` і ще ${s.length - 1}` : ''}: схоже на особисті дані. Краще зняти галочку на кроці 2.`]);
      if (W.link.on && !W.link.pass) r.push(['warn', 'Посилання без пароля: його може відкрити кожен, кому воно потрапить.']);
      if (W.link.on && !W.link.days) r.push(['warn', 'Посилання без терміну дії працюватиме вічно, навіть коли воно вже не потрібне.']);
      if (ed.length) r.push(['warn', `${ed.map(m => login(m.email)).join(', ')} зможе змінювати й видаляти файли.`]);
      if (W.mode === 'two' && ed.length) r.push(['info', 'Режим двосторонньої синхронізації: зміни учасників потраплять і до вашої папки.']);
      if (!r.length) r.push(['ok', 'Ризиків не виявлено: доступ обмежений, а особистих даних немає.']); return r; };

    function validate(i) {
      const e = {};
      if (i === 0) { if (!W.name.trim()) e.name = 'Вкажіть назву хмари.'; else if (W.name.trim().length > 40) e.name = 'Назва задовга: до 40 символів.';
        if (!RX.test(W.account.trim())) e.account = 'Адреса має виглядати так: name@example.com'; if (W.pwd.length < 8) e.pwd = 'Пароль має містити щонайменше 8 символів.'; else if (W.pwd !== W.pwd2) e.pwd2 = 'Паролі не збігаються.'; }
      if (i === 1 && !W.chk.size) e.files = 'Оберіть хоча б один файл, інакше хмара буде порожньою.';
      if (i === 3 && W.link.on && W.link.pass && W.linkPw.length < 4 && !(edit && c0?.link.pass)) e.linkPw = 'Пароль для посилання: щонайменше 4 символи.';
      if (i === 4 && !W.ok) e.ok = 'Підтвердьте, що все перевірено.';
      W.err = e; return !Object.keys(e).length;
    }
    const fld = (id, label, inner, hint) => `<div class="cw-f"><label for="cw-${id}">${label}</label>${inner}${W.err[id] ? `<p class="cw-e" role="alert">${esc(W.err[id])}</p>` : hint ? `<small>${hint}</small>` : ''}</div>`;
    const body = () => {
      const s = order[W.step === 0 && edit ? 0 : order.indexOf(W.step)] ?? W.step;
      if (W.step === 0) { const sc = pwScore(W.pwd);
        return `<h2>Назва й вхід</h2><p class="cw-d">Хмара прив’язана до облікового запису: так сервер розуміє, чия це папка.</p>
          ${fld('name', 'Назва хмари', `<input class="inp" id="cw-name" data-f="name" value="${esc(W.name)}" maxlength="60" autocomplete="off">`)}
          ${fld('account', 'Обліковий запис (пошта)', `<input class="inp" id="cw-account" data-f="account" value="${esc(W.account)}" placeholder="name@example.com" autocomplete="off">`)}
          ${fld('pwd', 'Пароль від хмари', `<div class="cw-pw"><input class="inp" id="cw-pwd" data-f="pwd" type="${W.pwShow ? 'text' : 'password'}" value="${esc(W.pwd)}" autocomplete="off"><button class="btn" data-pwshow type="button">${W.pwShow ? 'Сховати' : 'Показати'}</button></div><div class="cw-m" data-m><span style="width:${sc * 25}%" class="s${sc}"></span></div><small data-mt>Надійність: ${PW[sc]}. Додайте цифри, великі літери й символи.</small>`)}
          ${fld('pwd2', 'Повторіть пароль', `<input class="inp" id="cw-pwd2" data-f="pwd2" type="${W.pwShow ? 'text' : 'password'}" value="${esc(W.pwd2)}" autocomplete="off">`)}`; }
      if (W.step === 1) { const tot = files.length, on = W.chk.size;
        return `<h2>Що синхронізувати</h2><p class="cw-d">Зніміть галочки з того, що не треба вантажити в хмару. Усе, що ви лишите, побачать ті, кому ви дасте доступ.</p>
          <div class="cw-tree" role="group" aria-label="Файли папки">${items.length ? items.map(i => { if (i.k.type === 'dir') { const ls = files.filter(f => f.rel.startsWith(i.rel + '\\')), k = ls.filter(f => W.chk.has(f.rel)).length; return `<label class="cw-r" style="--d:${i.depth}"><input type="checkbox" data-dir="${esc(i.rel)}" ${k === ls.length && ls.length ? 'checked' : ''} ${k && k < ls.length ? 'data-ind' : ''}>${folderIcon(16)}<b>${esc(i.k.name)}</b><small>${fmtSize(i.size)}</small></label>`; }
            const bad = SENS.test(i.k.name); return `<label class="cw-r" style="--d:${i.depth}"><input type="checkbox" data-file="${esc(i.rel)}" ${W.chk.has(i.rel) ? 'checked' : ''}>${ui('file', 16)}<span>${esc(i.k.name)}</span>${bad ? '<em class="cw-w">особисті дані?</em>' : ''}<small>${fmtSize(i.size)}</small></label>`; }).join('') : '<p class="cw-d">Папка порожня: додайте в неї файли й спробуйте ще раз.</p>'}</div>
          ${W.err.files ? `<p class="cw-e" role="alert">${esc(W.err.files)}</p>` : ''}<div class="cw-sum"><span>Обрано файлів: <b>${on}</b> із ${tot} · ${fmtSize(selSize())}</span><div class="cw-m"><span class="s3" style="width:${Math.max(2, selSize() / QUOTA * 100)}%"></span></div><small>Вільне місце в хмарі: ${fmtSize(QUOTA - selSize())} із 5 ГБ</small></div>`; }
      if (W.step === 2) return `<h2>Режим синхронізації</h2><p class="cw-d">Від режиму залежить, що станеться, коли ви змінюєте або видаляєте файл.</p>${MODES.map(([k, t, d]) => `<label class="cw-o${W.mode === k ? ' on' : ''}"><input type="radio" name="mode" value="${k}" ${W.mode === k ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}`;
      if (W.step === 3) return `<h2>Доступ і учасники</h2><p class="cw-d">Запросіть людей і оберіть, що вони можуть робити. Права краще давати мінімальні.</p>
        <div class="cw-add"><input class="inp" id="cw-mem" placeholder="email учасника" aria-label="Пошта учасника" autocomplete="off" ${W.members.length >= 5 ? 'disabled' : ''}><select class="inp" id="cw-role" aria-label="Права"><option value="view">Перегляд</option><option value="edit">Редагування</option></select><button class="btn" data-addm type="button" ${W.members.length >= 5 ? 'disabled' : ''}>Додати</button></div>${W.err.mem ? `<p class="cw-e" role="alert">${esc(W.err.mem)}</p>` : '<small>До 5 учасників.</small>'}
        <ul class="cw-ml">${W.members.length ? W.members.map((m, i) => `<li><span>${esc(m.email)}</span><select class="inp" data-role="${i}" aria-label="Права ${esc(m.email)}">${Object.entries(ROLES).map(([k, t]) => `<option value="${k}"${k === m.role ? ' selected' : ''}>${t}</option>`).join('')}</select><button class="btn" data-del="${i}" type="button" aria-label="Прибрати ${esc(m.email)}">${ui('close', 12)}</button></li>`).join('') : '<li class="cw-n">Учасників немає: тільки ви.</li>'}</ul>
        <fieldset class="cw-lk"><legend>Посилання для всіх</legend><label class="cw-c"><input type="checkbox" data-lk="on" ${W.link.on ? 'checked' : ''}> Відкрити доступ за посиланням</label>
          ${W.link.on ? `<div class="cw-lkr"><label>Термін дії <select class="inp" data-lk="days">${DAYS.map(([v, t]) => `<option value="${v}"${v === W.link.days ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="cw-c"><input type="checkbox" data-lk="pass" ${W.link.pass ? 'checked' : ''}> Захистити посилання паролем</label></div>
          ${W.link.pass ? fld('linkPw', 'Пароль для посилання', `<input class="inp" id="cw-linkPw" data-f="linkPw" type="password" value="${esc(W.linkPw)}" autocomplete="off" ${edit && c0?.link.pass ? 'placeholder="Лишити без змін"' : ''}>`) : ''}` : '<small>Без посилання хмару побачать лише запрошені учасники.</small>'}</fieldset>`;
      if (W.step === 4) { const rs = risks();
        return `<h2>Перевірка</h2><p class="cw-d">Перегляньте налаштування й ризики. Створити хмару можна тільки після підтвердження.</p>
          <table class="cw-t"><tr><td>Хмара</td><td>${esc(W.name.trim())}</td></tr><tr><td>Обліковий запис</td><td>${esc(W.account.trim())}</td></tr><tr><td>Файлів</td><td>${W.chk.size} (${fmtSize(selSize())})</td></tr><tr><td>Режим</td><td>${MODES.find(m => m[0] === W.mode)[1]}</td></tr><tr><td>Учасники</td><td>${W.members.length ? W.members.map(m => `${esc(login(m.email))} (${ROLES[m.role]})`).join(', ') : 'тільки ви'}</td></tr><tr><td>Посилання</td><td>${W.link.on ? `${DAYS.find(d => d[0] === W.link.days)[1]}${W.link.pass ? ', із паролем' : ', без пароля'}` : 'вимкнено'}</td></tr></table>
          <ul class="cw-rk">${rs.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>
          <label class="cw-c"><input type="checkbox" data-ok ${W.ok ? 'checked' : ''}> Підтверджую, що все перевірено</label>${W.err.ok ? `<p class="cw-e" role="alert">${esc(W.err.ok)}</p>` : ''}`; }
    };
    const rail = () => `<ol class="cw-rail" aria-label="Кроки">${(edit ? [[...STEPS[3]]] : STEPS).map((s, i) => { const k = edit ? 3 : i, st = W.view !== 'form' || k < W.step ? 'done' : k === W.step ? 'now' : ''; return `<li class="${st}"${k === W.step && W.view === 'form' ? ' aria-current="step"' : ''}><i>${st === 'done' ? ui('check', 12) : i + 1}</i><span><b>${s[0]}</b><small>${s[1]}</small></span></li>`; }).join('')}</ol>`;
    const foot = () => W.view !== 'form' ? '' : `<footer class="dlg-foot cw-foot">${W.step > (edit ? 3 : 0) ? '<button class="btn" data-back type="button">Назад</button>' : ''}<span style="flex:1"></span><button class="btn" data-x type="button">Скасувати</button><button class="btn primary" data-next type="button">${W.step === (edit ? 3 : 4) ? (edit ? 'Зберегти' : 'Створити хмару') : 'Далі'}</button></footer>`;

    // екран завантаження й результат
    let id = 0, poll = 0;
    const progress = () => { const c = store(fs)[id]; const t = c ? Math.min(1, (Date.now() - c.t0) / c.dur) : 1; const list = Object.keys(c?.map && !c.syncing ? c.map : scan(fs, n, c)), i = Math.min(list.length, Math.ceil(t * list.length));
      return `<h2>${t < 1 ? 'Завантаження в хмару…' : 'Хмару створено'}</h2><div class="cw-m big"><span class="s3" style="width:${t * 100}%"></span></div><p class="cw-d" aria-live="polite">${t < 0.12 ? 'Підключення до сервера…' : t < 0.25 ? 'Перевірка облікового запису…' : t < 1 ? `Файл ${i} із ${list.length}: ${esc((list[i - 1] || '').split('\\').pop())}` : `Усе завантажено: ${list.length} файлів.`}</p>`; };
    const result = () => { const c = store(fs)[id];
      return `<div class="cw-ok">${ui('check', 26)}<div><h2>Хмара «${esc(c.name)}» готова</h2><p class="cw-d">Файлів у хмарі: ${Object.keys(c.map).length} (${fmtSize(sum(c.map))}). Режим: ${esc(MODES.find(m => m[0] === c.mode)[1])}.</p></div></div>
        ${c.link.on ? `<p>Посилання для друзів:</p><div class="cl-link">${esc(cloudLink(c))}</div><small>${c.link.days ? `Діє ${c.link.days} дн.` : 'Без терміну дії'}${c.link.pass ? ', потрібен пароль.' : ', пароля немає.'}</small>` : '<p>Посилання вимкнено: хмару бачать лише ви й запрошені учасники.</p>'}
        <p class="cw-d">Це навчальна демонстрація: нічого нікуди не надсилається. Значок хмари на папці показує стан синхронізації, а подробиці є у «Властивостях» на вкладці «Хмара».</p>
        <div class="cw-fin">${c.link.on ? '<button class="btn" data-copy type="button">Копіювати посилання</button>' : ''}<button class="btn" data-props type="button">Відкрити властивості</button><button class="btn primary" data-x type="button">Готово</button></div>`; };

    const paint = () => {
      const f = main.querySelector('.cw-body')?.scrollTop || 0;
      main.innerHTML = `${rail()}<section class="cw-body" aria-live="off">${W.view === 'form' ? body() : W.view === 'run' ? progress() : result()}</section>${foot()}`;
      main.querySelectorAll('[data-ind]').forEach(x => { x.indeterminate = true; });
      const b = main.querySelector('.cw-body'); b.scrollTop = f; return b;
    };
    const focusFirst = () => setTimeout(() => (main.querySelector('.cw-e')?.closest('.cw-f,.cw-lk')?.querySelector('input,select') || main.querySelector('.cw-body input:not([type=checkbox]):not([type=radio]), .cw-body input[type=radio]:checked, .cw-body input, .cw-fin .primary'))?.focus(), 20);
    const go = d => { if (d > 0 && !validate(W.step)) { paint(); return focusFirst(); } W.err = {}; W.step += d; W.max = Math.max(W.max, W.step); paint(); focusFirst(); };
    const create = () => {
      const x = edit ? null : n, ex = files.filter(f => !W.chk.has(f.rel)).map(f => f.rel);
      const link = { on: W.link.on, days: W.link.days, pass: W.link.on && W.link.pass };
      if (edit) { c0.members = W.members; c0.link = { ...link, pass: link.pass && (!!W.linkPw || c0.link.pass) }; if (c0.link.on && !c0.token) c0.token = token(); logAdd(c0, `Змінено доступ: учасників ${W.members.length}, посилання ${link.on ? 'увімкнено' : 'вимкнено'}`); fs.emit('cloud'); SYS?.toast?.('Доступ змінено'); return close(true); }
      const c = { name: W.name.trim(), account: W.account.trim(), mode: W.mode, excl: ex, members: W.members, link, token: token(), created: Date.now(), map: {}, log: [], syncing: true, pending: false, sig: 0 };
      store(fs)[x.id] = c; id = x.id; const cur = scan(fs, x, c), ms = Math.min(4200, Math.max(1800, Object.keys(cur).length * 140));
      logAdd(c, 'Створено хмару'); startSync(fs, id, ms, `Завантажено файлів: ${Object.keys(cur).length} (${fmtSize(sum(cur))})`);
      if (W.members.length) setTimeout(() => { const k = store(fs)[id]; if (k) { logAdd(k, `${login(W.members[0].email)}: переглянуто папку`); fs.emit('cloud'); } }, ms + 5000);
      W.view = 'run'; paint(); poll = setInterval(() => { const k = store(fs)[id]; if (!k) return close(false); if (k.syncing) { const b = main.querySelector('.cw-body'); if (b) { b.innerHTML = progress(); } } else { W.view = 'done'; clearInterval(poll); paint(); focusFirst(); } }, 90);
    };

    root.addEventListener('click', async e => {
      const t = e.target;
      if (t.closest('[data-x]')) return close(W.view === 'form' ? false : true);
      if (t.closest('[data-next]')) { if (W.step === (edit ? 3 : 4)) { if (!validate(W.step)) { paint(); return focusFirst(); } return create(); } return go(1); }
      if (t.closest('[data-back]')) return go(-1);
      if (t.closest('[data-pwshow]')) { W.pwShow = !W.pwShow; paint(); return main.querySelector('#cw-pwd')?.focus(); }
      if (t.closest('[data-addm]')) { const inp = main.querySelector('#cw-mem'), v = inp.value.trim().toLowerCase(), role = main.querySelector('#cw-role').value;
        W.err = {}; if (!RX.test(v)) W.err.mem = 'Адреса має виглядати так: name@example.com'; else if (W.members.some(m => m.email === v)) W.err.mem = 'Цей учасник уже доданий.'; else if (v === W.account.trim().toLowerCase()) W.err.mem = 'Це ваш власний обліковий запис: вас додавати не треба.'; else W.members.push({ email: v, role });
        paint(); return main.querySelector('#cw-mem')?.focus(); }
      const d = t.closest('[data-del]'); if (d) { W.members.splice(+d.dataset.del, 1); paint(); return; }
      if (t.closest('[data-copy]')) { navigator.clipboard?.writeText(cloudLink(store(fs)[id])).catch(() => {}); SYS?.toast?.('Посилання скопійовано'); return; }
      if (t.closest('[data-props]')) { close(true); return SYS?.props?.(path); }
    });
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.file !== undefined) { t.checked ? W.chk.add(t.dataset.file) : W.chk.delete(t.dataset.file); W.err = {}; paint(); return main.querySelector(`[data-file="${CSS.escape(t.dataset.file)}"]`)?.focus(); }
      if (t.dataset.dir !== undefined) { for (const f of files) if (f.rel.startsWith(t.dataset.dir + '\\')) t.checked ? W.chk.add(f.rel) : W.chk.delete(f.rel); W.err = {}; paint(); return main.querySelector(`[data-dir="${CSS.escape(t.dataset.dir)}"]`)?.focus(); }
      if (t.name === 'mode') { W.mode = t.value; paint(); return main.querySelector('input[name=mode]:checked')?.focus(); }
      if (t.dataset.role !== undefined) { W.members[+t.dataset.role].role = t.value; return; }
      if (t.dataset.lk) { const k = t.dataset.lk; W.link[k] = k === 'days' ? +t.value : t.checked; W.err = {}; paint(); return main.querySelector(`[data-lk="${k}"]`)?.focus(); }
      if (t.dataset.ok !== undefined) { W.ok = t.checked; W.err = {}; paint(); main.querySelector('[data-ok]')?.focus(); }
    });
    root.addEventListener('input', e => {
      const t = e.target, f = t.dataset.f; if (!f) return; W[f] = t.value; if (W.err[f]) { delete W.err[f]; t.closest('.cw-f')?.querySelector('.cw-e')?.remove(); }
      if (f === 'pwd') { const sc = pwScore(W.pwd); const m = main.querySelector('[data-m] span'); m.style.width = sc * 25 + '%'; m.className = 's' + sc; main.querySelector('[data-mt]').textContent = `Надійність: ${PW[sc]}. Додайте цифри, великі літери й символи.`; }
    });
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); return close(W.view === 'form' ? false : true); }
      if (e.key === 'Enter' && W.view === 'form' && e.target.matches('input:not([type=checkbox]):not([type=radio])') && e.target.id !== 'cw-mem') { e.preventDefault(); return main.querySelector('[data-next]').click(); }
      if (e.key === 'Enter' && e.target.id === 'cw-mem') { e.preventDefault(); return main.querySelector('[data-addm]').click(); }
      if (e.key === 'Tab') { const f = [...root.querySelectorAll('button, input, select, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', key, true);
    paint(); focusFirst();
  });
}
export const makeCloud = (fs, path) => openWizard(fs, path);
export const setAccess = (fs, path) => openWizard(fs, path, { edit: true });

export async function stopCloud(fs, path) {
  const n = fs.node(path), c = cloudOf(fs, n); if (!c) return;
  const ok = await dialog({ title: 'Вимкнути хмару', icon: 'warn', text: `Вимкнути хмару «${c.name}»? Файли на вашому комп’ютері залишаться, але посилання й доступ учасників перестануть працювати.`, buttons: [{ t: 'Вимкнути', v: true, primary: true }, { t: 'Скасувати', v: false, cancel: true }] });
  if (ok) { clearTimeout(timers.get(n.id)); delete store(fs)[n.id]; fs.emit('cloud'); SYS?.toast?.('Хмару вимкнено'); }
}

// вкладка «Хмара» у властивостях папки
export function cloudTab(fs, n) {
  const c = cloudOf(fs, n); if (!c) return '';
  const files = Object.keys(c.map).length, bytes = sum(c.map), st = c.syncing ? 'Синхронізується…' : c.pending ? 'Є несинхронізовані зміни' : 'Синхронізовано';
  return `<div class="cw-tab"><div class="cw-st ${c.syncing ? 'sync' : c.pending ? 'warn' : 'ok'}"><i></i><b>${st}</b><small>${c.at ? 'востаннє о ' + hm(c.at) : ''}</small></div>
    <table class="cw-t"><tr><td>Хмара</td><td>${esc(c.name)}</td></tr><tr><td>Обліковий запис</td><td>${esc(c.account)}</td></tr><tr><td>Режим</td><td>${esc(MODES.find(m => m[0] === c.mode)[1])}</td></tr><tr><td>Місце</td><td>${fmtSize(bytes)} із 5 ГБ · файлів ${files}</td></tr>
    <tr><td>Учасники</td><td>${c.members.length ? c.members.map(m => `${esc(login(m.email))} (${ROLES[m.role]})`).join(', ') : 'тільки ви'}</td></tr><tr><td>Посилання</td><td>${c.link.on ? `${esc(cloudLink(c))}${c.link.days ? `, ${c.link.days} дн.` : ''}${c.link.pass ? ', із паролем' : ''}` : 'вимкнено'}</td></tr></table>
    <b class="cw-lh">Журнал</b><div class="cw-log">${(c.log || []).map(([t, m]) => `<div><span>${hm(t)}</span>${esc(m)}</div>`).join('') || '<div>Подій немає</div>'}</div>
    <div class="cw-fin"><button class="btn" data-cl="sync" type="button" ${c.syncing ? 'disabled' : ''}>Синхронізувати зараз</button><button class="btn" data-cl="access" type="button">Доступ і учасники…</button><button class="btn" data-cl="stop" type="button">Вимкнути хмару</button></div></div>`;
}
export function cloudBind(e, fs, path) {
  const b = e.target.closest('[data-cl]'); if (!b) return false;
  const k = b.dataset.cl; if (k === 'sync') syncNow(fs, path); else if (k === 'access') setAccess(fs, path); else if (k === 'stop') stopCloud(fs, path);
  return true;
}

// пункти контекстного меню Провідника для папки
export function cloudMenu(fs, path, n) {
  if (!n || n.type !== 'dir' || /^[a-z]:\\?$/i.test(path)) return [];
  const c = cloudOf(fs, n);
  if (!c) return [{ t: 'Зробити хмарною папкою…', icon: 'cloud', on: () => makeCloud(fs, path) }];
  return [{ t: 'Хмара: синхронізувати зараз', icon: 'cloud', disabled: c.syncing, on: () => syncNow(fs, path) }, { t: 'Хмара: доступ і учасники…', icon: 'cloud', on: () => setAccess(fs, path) }, { t: 'Вимкнути хмару', icon: 'cloud', on: () => stopCloud(fs, path) }];
}
