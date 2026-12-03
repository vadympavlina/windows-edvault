// Емулятор Windows · навчальна «Пошта» (фішинг): розбір листів, безпека облікового запису (пароль, двоетапна перевірка),
// завдання уроку й звіт на Робочий стіл. Листи вигадані; нічого нікуди не надсилається. Пароль не зберігається: лише його оцінка.
import { WM, alertBox, dialog, esc, h } from './ui.js';
import { appIcon, ui } from './icons.js';
import { HOME } from './fs.js';
import * as P from './phish.js';
import { ADDRS } from './phishchat.js';

const DESK = HOME + '\\Desktop', SEED = 'edvault-l9-uchen';
const TABS = [['inbox', 'Вхідні'], ['secure', 'Безпека облікового запису'], ['addr', 'Тренажер адрес'], ['tasks', 'Завдання']];
const ico = (n, s = 16) => ui(n, s);

export class MailApp {
  constructor(sys, tab = 'inbox') {
    this.sys = sys; this.fs = sys.fs; this.tab = TABS.some(t => t[0] === tab) ? tab : 'inbox';
    this.sel = P.MAILS.find(m => !this.st().mails[m.id])?.id || P.MAILS[0].id; this.draft = { phish: null, flags: new Set() }; this.showPwd = false; this.timer = 0;
    this.win = WM.open({ app: 'mail', exe: 'mail.exe', title: 'Пошта (навчальна)', icon: appIcon('mail', 16), w: 1040, h: 650, minW: 640, minH: 420 });
    this.win.body.innerHTML = '<div class="ml"><div class="ml-top"></div><div class="ml-view"></div></div>';
    this.$ = s => this.win.body.querySelector(s);
    this.bind();
    this.win.cleanup(() => clearInterval(this.timer));
    this.render();
  }
  st() { return P.stateOf(this.fs); }
  save(st) { P.saveState(this.fs, st); this.top(); }
  go(tab) { this.tab = tab; this.render(); }

  /* ── каркас: вкладки й загальний прогрес ── */
  top() {
    const st = this.st(), t = P.tasks(st), n = P.score(st), left = P.MAILS.length - n.done, doneT = t.filter(x => x.ok).length;
    const badge = { addr: '', inbox: left ? `<i class="ml-n" aria-label="Нерозібраних листів: ${left}">${left}</i>` : '', secure: '', tasks: doneT === t.length ? `<i class="ml-n ok" aria-label="Усе виконано">${ico('check', 12)}</i>` : '' };
    this.$('.ml-top').innerHTML = `<div class="ml-brand">${appIcon('mail', 22)}<b>Навчальна пошта</b></div><nav class="ml-tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${this.tab === k}" class="${this.tab === k ? 'on' : ''}">${n}${badge[k]}</button>`).join('')}</nav><div class="ml-prog"><span style="width:${Math.round(doneT / t.length * 100)}%"></span></div>`;
  }
  render() {
    clearInterval(this.timer);
    this.top();
    const v = this.$('.ml-view');
    if (this.tab === 'inbox') v.innerHTML = this.inbox();
    else if (this.tab === 'addr') v.innerHTML = this.addrView();
    else if (this.tab === 'secure') { v.innerHTML = this.secure(); this.startPhone(); this.updatePwd(); }
    else v.innerHTML = this.tasksView();
  }

  /* ── вхідні ── */
  inbox() {
    const st = this.st(), n = P.score(st);
    return `<div class="ml-in"><aside class="ml-list" aria-label="Список листів">${P.MAILS.map((m, i) => {
      const r = n.rows[i], mark = r.done ? `<span class="ml-st ${r.ok ? 'ok' : 'bad'}" title="${r.ok ? 'Відповідь правильна' : 'Відповідь неправильна'}">${ico(r.ok ? 'check' : 'warn', 13)}</span>` : '<span class="ml-st new" title="Ще не розібрано"></span>';
      return `<button class="ml-it${m.id === this.sel ? ' on' : ''}${r.done ? '' : ' unread'}" data-mail="${m.id}">${mark}<span class="ml-it-t"><b>${esc(m.from)}</b><span>${esc(m.subj)}</span></span><time>${m.time}</time></button>`;
    }).join('')}</aside><section class="ml-read" aria-live="polite">${this.reader()}</section></div>`;
  }
  reader() {
    const m = P.MAIL[this.sel], st = this.st(), r = st.mails[m.id];
    const att = (m.attach || []).map((a, i) => `<button class="ml-att${a.danger ? ' risk' : ''}" data-att="${i}">${ico('file', 16)}<span>${esc(a.name)}</span></button>`).join('');
    return `<header class="ml-h"><h2>${esc(m.subj)}</h2><div class="ml-from"><span class="ml-av" style="--c:${this.hue(m.from)}">${esc(m.from.replace(/[^\p{L}]/gu, '').charAt(0).toUpperCase())}</span><div><div><b>${esc(m.from)}</b> <span class="ml-addr">&lt;${esc(m.addr)}&gt;</span></div><small>Кому: вам · сьогодні, ${m.time}</small></div></div></header>
      <div class="ml-body">${m.body.map(p => `<p>${p}</p>`).join('')}${att ? `<div class="ml-atts">${att}</div>` : ''}</div>
      <div class="ml-url" id="ml-url" aria-live="off">Наведіть курсор на посилання, щоб побачити, куди воно веде</div>
      <section class="ml-judge">${r ? this.feedback(m, r) : this.judge(m)}</section>`;
  }
  hue(s) { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 360; return `hsl(${x} 55% 42%)`; }
  judge(m) {
    const d = this.draft;
    return `<h3>Ваше рішення щодо цього листа</h3><div class="ml-vd"><button class="ml-v safe${d.phish === false ? ' on' : ''}" data-v="safe" aria-pressed="${d.phish === false}">${ico('check', 18)}Безпечний лист</button><button class="ml-v fk${d.phish === true ? ' on' : ''}" data-v="phish" aria-pressed="${d.phish === true}">${ico('warn', 18)}Це фішинг</button></div>
      ${d.phish === true ? `<p class="ml-q">Які ознаки шахрайства ви бачите? Відмітьте всі, що знайшли.</p><div class="ml-fl">${P.FLAGS.map(f => `<label class="ml-f"><input type="checkbox" data-flag="${f.k}"${d.flags.has(f.k) ? ' checked' : ''}><span>${esc(f.t)}</span></label>`).join('')}</div>` : ''}
      <div class="ml-act"><button class="btn primary" data-ok ${d.phish === null ? 'disabled' : ''}>Підтвердити рішення</button></div>`;
  }
  feedback(m, r) {
    const ok = r.phish === m.phish, found = (r.flags || []).filter(k => m.flags.includes(k)), extra = (r.flags || []).filter(k => !m.flags.includes(k)), missed = m.flags.filter(k => !found.includes(k));
    const next = P.MAILS.find(x => !this.st().mails[x.id]);
    return `<div class="ml-fb ${ok ? 'ok' : 'bad'}"><h3>${ico(ok ? 'check' : 'warn', 20)}${ok ? 'Правильно!' : 'Не зовсім так'}</h3><p>Ви вирішили, що це <b>${r.phish ? 'фішинг' : 'безпечний лист'}</b>. Насправді це <b>${m.phish ? 'фішинг' : 'безпечний лист'}</b>.</p><p>${m.why}</p>
      ${m.phish ? `<div class="ml-fl2">${m.flags.map(k => `<div class="${found.includes(k) ? 'got' : 'miss'}"><b>${found.includes(k) ? 'Знайдено' : 'Пропущено'}:</b> ${esc(P.FLAG[k].t)}<small>${esc(P.FLAG[k].d)}</small></div>`).join('')}${extra.map(k => `<div class="extra"><b>Зайве:</b> ${esc(P.FLAG[k].t)}<small>У цьому листі такої ознаки немає.</small></div>`).join('')}</div>` : (r.flags?.length ? `<p class="ml-hint">Ви відмітили ознаки, але лист безпечний: не кожен лист із посиланням шахрайський. Перевіряйте адресу й просьби.</p>` : '')}
      <div class="ml-act">${next ? `<button class="btn primary" data-next="${next.id}">Наступний лист</button>` : `<button class="btn primary" data-go="secure">Перейти до безпеки облікового запису</button>`}</div></div>`;
  }

  /* ── безпека облікового запису: пароль і двоетапна перевірка ── */
  secure() {
    const st = this.st();
    return `<div class="ml-sec"><section class="ml-card"><h2>${ico('shield', 20)}Пароль</h2><p>Створіть новий пароль для вашої пошти. Сам пароль не зберігається, лише його оцінка. Не використовуйте справжні паролі.</p>
      <div class="ml-pw"><input class="inp" id="ml-pwd" type="${this.showPwd ? 'text' : 'password'}" autocomplete="off" aria-label="Новий пароль" placeholder="Введіть новий пароль"><button class="btn" data-showpw>${this.showPwd ? 'Сховати' : 'Показати'}</button><button class="btn" data-gen>Придумати фразу</button></div>
      <div class="ml-meter" id="ml-meter" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="ml-lab" id="ml-lab" role="status"></p><ul class="ml-chk" id="ml-chk"></ul>
      <div class="ml-act"><button class="btn primary" data-savepw disabled>Зберегти пароль</button><span class="ml-ok" ${st.pwd?.score >= 3 ? '' : 'hidden'}>${ico('check', 16)} Збережено: ${esc(st.pwd?.label || '')}</span></div>
      <details class="ml-tip"><summary>Як придумати надійний пароль</summary><p>Візьміть три-чотири випадкові слова й додайте число та знак: <code>кіт-лампа-дощ-гітара42!</code>. Така фраза довга, її легко запам’ятати, а підібрати майже неможливо. Для кожного сервісу потрібен свій пароль.</p></details></section>
      <section class="ml-card"><h2>${ico('shield', 20)}Двоетапна перевірка</h2><p>Навіть якщо шахраї дізнаються пароль, без одноразового коду з вашого телефона вони не зайдуть.</p>
      ${st.twofa ? `<p class="ml-ok on">${ico('check', 16)} Двоетапну перевірку увімкнено. Тепер, крім пароля, потрібен код із телефона.</p><div class="ml-act"><button class="btn" data-off2fa>Вимкнути</button></div>`
        : `<div class="ml-ph"><div class="ml-phone"><small>Застосунок-автентифікатор</small><b>Пошта: учень</b><strong id="ml-code">000000</strong><div class="ml-cd"><span id="ml-cd"></span></div></div><div><label for="ml-2fa">Введіть код із телефона:</label><div class="ml-pw"><input class="inp" id="ml-2fa" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 цифр"><button class="btn primary" data-on2fa>Увімкнути</button></div><p class="ml-err" id="ml-2fa-e" hidden></p><p class="ml-hint">Код змінюється кожні 30 секунд. Його нікому не повідомляють.</p></div></div>`}</section></div>`;
  }
  updatePwd() {
    const inp = this.$('#ml-pwd'); if (!inp) return;
    const r = P.rate(inp.value, ['учень', 'student', 'edvault']);
    this.$('#ml-meter').dataset.s = r.score; this.$('#ml-meter').className = 'ml-meter s' + r.score;
    this.$('#ml-lab').textContent = inp.value ? `Надійність: ${r.label}` : 'Введіть пароль, щоб побачити оцінку';
    this.$('#ml-chk').innerHTML = r.checks.map(c => `<li class="${c.ok ? 'ok' : ''}">${ico(c.ok ? 'check' : 'close', 14)}<span>${esc(c.t)}</span></li>`).join('');
    this.$('[data-savepw]').disabled = !r.ok;
    this.rated = r;
  }
  startPhone() {
    const code = this.$('#ml-code'); if (!code) return;
    const tick = () => { if (!this.win.el.isConnected) return clearInterval(this.timer); const c = this.$('#ml-code'); if (!c) return; c.textContent = P.totp(SEED).replace(/^(...)/, '$1 '); const left = P.TOTP_STEP - (Math.floor(Date.now() / 1000) % P.TOTP_STEP); this.$('#ml-cd').style.width = (left / P.TOTP_STEP * 100) + '%'; };
    tick(); this.timer = setInterval(tick, 500);
  }

  /* ── тренажер адрес: справжня чи підроблена ── */
  tr() { return this._tr || (this._tr = { order: this.shuffle(ADDRS.map((_, i) => i)), i: 0, ok: 0, ans: null }); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  addrView() {
    const t = this.tr(), st = this.st(), N = ADDRS.length;
    if (t.i >= N) {
      const best = st.addr?.best ?? t.ok, pass = t.ok >= P.ADDR_PASS;
      return `<div class="ml-ad"><section class="ml-card"><h2>${ico(pass ? 'check' : 'warn', 20)}Результат: ${t.ok} із ${N}</h2><p>${pass ? 'Чудово! Ви добре відрізняєте справжні адреси від підробок.' : `Потрібно щонайменше ${P.ADDR_PASS} правильних відповідей. Спробуйте ще раз і уважніше дивіться на домен.`}</p><p class="ml-hint">Найкращий результат: ${best} із ${N}.</p><div class="ml-act"><button class="btn primary" data-ar>Пройти ще раз</button></div></section></div>`;
    }
    const a = ADDRS[t.order[t.i]], https = a.u.startsWith('https');
    const fb = t.ans === null ? '' : `<div class="ml-fb ${t.ans === a.real ? 'ok' : 'bad'}"><h3>${ico(t.ans === a.real ? 'check' : 'warn', 20)}${t.ans === a.real ? 'Правильно!' : 'Не зовсім так'}</h3><p>Це ${a.real ? '<b>справжня адреса</b>' : '<b>підробка</b>'}. ${esc(a.why)}</p><div class="ml-act"><button class="btn primary" data-an>${t.i + 1 >= N ? 'Показати результат' : 'Наступна адреса'}</button></div></div>`;
    return `<div class="ml-ad"><section class="ml-card"><h2>${ico('search', 20)}Справжня адреса чи підробка?</h2><p>Подивіться на адресу в рядку браузера й вирішіть. Це ${t.i + 1}-а з ${N}. Правильно поки: ${t.ok}.</p>
      <div class="ml-ab" data-addr="${esc(a.u)}"><span class="ml-lock ${https ? 'ok' : 'no'}">${ico(https ? 'shield' : 'warn', 15)}${https ? '' : 'Не захищено'}</span><span class="ml-ab-t">${esc(a.u)}</span></div>
      ${t.ans === null ? '<div class="ml-vd"><button class="ml-v safe" data-aa="1">Справжня адреса</button><button class="ml-v fk" data-aa="0">Підробка</button></div>' : fb}
      <div class="ml-dots" aria-hidden="true">${ADDRS.map((_, k) => `<i class="${k < t.i ? 'done' : k === t.i ? 'cur' : ''}"></i>`).join('')}</div></section></div>`;
  }
  answerAddr(real) {
    const t = this.tr(); if (t.ans !== null || t.i >= ADDRS.length) return;
    t.ans = real; if (ADDRS[t.order[t.i]].real === real) t.ok++;
    this.render();
  }
  nextAddr() {
    const t = this.tr(); t.ans = null; t.i++;
    if (t.i >= ADDRS.length) { const st = this.st(); st.addr = { best: Math.max(st.addr?.best || 0, t.ok), last: t.ok, at: Date.now() }; this.save(st); }
    this.render();
  }

  /* ── завдання й звіт ── */
  tasksView() {
    const st = this.st(), t = P.tasks(st), ready = P.readyForReport(st);
    return `<div class="ml-tk"><section class="ml-card"><h2>Завдання</h2><ol class="ml-tl">${t.map(x => `<li class="${x.ok ? 'ok' : ''}"><span class="ml-ck">${x.ok ? ico('check', 16) : ''}</span><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div></li>`).join('')}</ol></section>
      <section class="ml-card"><h2>Звіт для вчителя</h2>${ready || st.report ? `<p>Усе виконано! Збережіть звіт на Робочий стіл і покажіть його вчителю. У ньому є код перевірки.</p><label for="ml-who">Ваше ім’я та клас:</label><div class="ml-pw"><input class="inp" id="ml-who" maxlength="50" autocomplete="off" placeholder="Наприклад, Олена Коваль, 7-Б" value="${esc(st.report?.who || '')}"><button class="btn primary" data-report>${st.report ? 'Зберегти знову' : 'Зберегти звіт'}</button></div><p class="ml-err" id="ml-who-e" hidden></p>${st.report ? `<p class="ml-ok on">${ico('check', 16)} Звіт збережено на Робочому столі: <b>${esc(st.report.name)}</b>. Код перевірки: <code>${esc(st.report.code)}</code></p><div class="ml-act"><button class="btn" data-openrep>Відкрити звіт у Блокноті</button></div>` : ''}`
        : `<p class="ml-hint">Звіт стане доступним, коли ви виконаєте всі завдання зліва.</p>`}
      <hr><div class="ml-act"><button class="btn" data-openchat>Відкрити Месенджер</button><button class="btn" data-reset>Почати спочатку</button></div></section></div>`;
  }
  reportFile(who) { return `Фішинг - ${who.replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40) || 'учень'}.txt`; }

  /* ── події ── */
  bind() {
    const b = this.win.body;
    b.addEventListener('click', async e => {
      const q = s => e.target.closest(s);
      let x;
      if ((x = q('[data-tab]'))) return this.go(x.dataset.tab);
      if ((x = q('[data-go]'))) return this.go(x.dataset.go);
      if ((x = q('[data-mail]'))) { this.sel = x.dataset.mail; this.draft = { phish: null, flags: new Set() }; return this.render(); }
      if ((x = q('[data-next]'))) { this.sel = x.dataset.next; this.draft = { phish: null, flags: new Set() }; return this.render(); }
      if ((x = q('a[data-url]'))) { e.preventDefault(); return this.sys.open('browser', x.dataset.url); }
      if ((x = q('[data-att]'))) return this.openAtt(P.MAIL[this.sel].attach[+x.dataset.att]);
      if ((x = q('[data-v]'))) { this.draft.phish = x.dataset.v === 'phish'; if (!this.draft.phish) this.draft.flags.clear(); this.$('.ml-judge').innerHTML = this.judge(P.MAIL[this.sel]); return; }
      if (q('[data-ok]')) return this.confirm();
      if (q('[data-aa]')) return this.answerAddr(q('[data-aa]').dataset.aa === '1');
      if (q('[data-an]')) return this.nextAddr();
      if (q('[data-ar]')) { this._tr = null; return this.render(); }
      if (q('[data-openchat]')) return this.sys.open('chat');
      if (q('[data-showpw]')) { this.showPwd = !this.showPwd; const v = this.$('#ml-pwd').value; this.render(); this.$('#ml-pwd').value = v; this.updatePwd(); this.$('#ml-pwd').focus(); return; }
      if (q('[data-gen]')) { this.$('#ml-pwd').value = P.passphrase(); this.updatePwd(); return; }
      if (q('[data-savepw]')) return this.savePwd();
      if (q('[data-on2fa]')) return this.on2fa();
      if (q('[data-off2fa]')) { const st = this.st(); st.twofa = false; this.save(st); return this.render(); }
      if (q('[data-report]')) return this.report();
      if (q('[data-openrep]')) { const r = this.st().report; if (r) this.sys.open('notepad', r.path); return; }
      if (q('[data-reset]')) return this.reset();
    });
    b.addEventListener('input', e => { if (e.target.id === 'ml-pwd') this.updatePwd(); });
    b.addEventListener('change', e => { const f = e.target.closest('[data-flag]'); if (f) { f.checked ? this.draft.flags.add(f.dataset.flag) : this.draft.flags.delete(f.dataset.flag); } });
    b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ml-2fa') this.on2fa(); if (e.key === 'Enter' && e.target.id === 'ml-who') this.report(); });
    // адреса посилання при наведенні, як у справжніх поштових програмах
    b.addEventListener('mouseover', e => { const a = e.target.closest('a[data-url]'), u = this.$('#ml-url'); if (!u) return; if (a) { u.classList.add('on'); u.textContent = 'Посилання веде на: ' + a.dataset.url; } });
    b.addEventListener('mouseout', e => { if (e.target.closest('a[data-url]')) { const u = this.$('#ml-url'); if (u) { u.classList.remove('on'); u.textContent = 'Наведіть курсор на посилання, щоб побачити, куди воно веде'; } } });
    b.addEventListener('focusin', e => { const a = e.target.closest?.('a[data-url]'); if (a) { const u = this.$('#ml-url'); u.classList.add('on'); u.textContent = 'Посилання веде на: ' + a.dataset.url; } });
  }
  confirm() {
    const m = P.MAIL[this.sel], st = this.st(), d = this.draft; if (d.phish === null || st.mails[m.id]) return;
    st.mails[m.id] = { phish: d.phish, flags: d.phish ? [...d.flags] : [], at: Date.now() };
    this.save(st); this.draft = { phish: null, flags: new Set() };
    this.$('.ml-list').outerHTML = this.inbox().match(/<aside[\s\S]*<\/aside>/)[0];
    this.$('.ml-judge').innerHTML = this.feedback(m, st.mails[m.id]);
    this.$('.ml-judge').scrollIntoView?.({ block: 'nearest' });
  }
  openAtt(a) {
    if (!a) return;
    if (a.danger) return alertBox(`Файл «${a.name}» небезпечний. Програми з листів не запускають: це могла б бути шкідлива програма. На навчальному комп’ютері вона не відкриється.`, 'Пошта', 'warn');
    dialog({ title: a.name, icon: 'info', html: `<pre class="ml-pre">${esc(a.text || '')}</pre>`, buttons: [{ t: 'Закрити', v: true, primary: true }] });
  }
  savePwd() {
    const r = this.rated; if (!r?.ok) return;
    const st = this.st(), len = this.$('#ml-pwd').value.length; st.pwd = { score: r.score, label: r.label, len, at: Date.now() };
    this.save(st); this.$('#ml-pwd').value = ''; this.updatePwd(); const ok = this.$('.ml-ok'); ok.hidden = false; ok.innerHTML = `${ico('check', 16)} Збережено: ${esc(r.label)}`;
    this.sys.toast?.('Пароль збережено (сам пароль не зберігається)');
  }
  on2fa() {
    const inp = this.$('#ml-2fa'), err = this.$('#ml-2fa-e'); if (!inp) return;
    if (!P.totpOk(SEED, inp.value)) { err.hidden = false; err.textContent = 'Код не підходить. Подивіться на телефон і введіть актуальні 6 цифр. Код змінюється кожні 30 секунд.'; return; }
    const st = this.st(); st.twofa = true; this.save(st); this.render(); this.sys.toast?.('Двоетапну перевірку увімкнено');
  }
  report() {
    const inp = this.$('#ml-who'), err = this.$('#ml-who-e'), who = (inp?.value || '').trim(); const st = this.st();
    if (!P.readyForReport(st)) return;
    if (who.length < 3) { err.hidden = false; err.textContent = 'Вкажіть ім’я та клас, щоб вчитель знав, чий це звіт.'; return; }
    const text = P.buildReport(st, who), name = this.reportFile(who), path = DESK + '\\' + name;
    try { this.fs.writeFile(path, text); } catch (e) { alertBox('Не вдалося зберегти звіт: ' + e.message, 'Пошта', 'error'); return; }
    st.report = { who, name, path, code: /Код перевірки: (\S+)/.exec(text)?.[1] || '', at: Date.now() }; this.save(st);
    this.sys.refreshAll?.(); this.render(); this.sys.toast?.('Звіт збережено на Робочому столі');
  }
  async reset() {
    const ok = await dialog({ title: 'Почати спочатку', icon: 'question', text: 'Усі ваші відповіді, збережений пароль і двоетапна перевірка будуть скинуті. Звіт на Робочому столі залишиться. Продовжити?', buttons: [{ t: 'Так, скинути', v: true, primary: true }, { t: 'Ні', v: false }] });
    if (!ok) return;
    P.saveState(this.fs, P.blank()); this.sel = P.MAILS[0].id; this.draft = { phish: null, flags: new Set() }; this.tab = 'inbox'; this._tr = null; this.render();
  }
}
