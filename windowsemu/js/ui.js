// Емулятор Windows · вікна, діалоги й контекстні меню.
import { ui } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

// Оновити вміст елемента новою розміткою, змінюючи лише те, що відрізняється.
// На відміну від innerHTML, наявні елементи лишаються тими самими: не губиться клік (натиснули на старий
// елемент — відпустили на новий), наведення, прокрутка й фокус. Рядки з різним data-key замінюються цілком.
export function morph(el, html) {
  const t = document.createElement('template'); t.innerHTML = html;
  patch(el, t.content);
}
function patch(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    const x = an[i], y = bn[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.getAttribute('data-key') !== y.getAttribute('data-key'))) { a.replaceChild(y, x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.tagName === 'svg') { if (x.innerHTML !== y.innerHTML) x.innerHTML = y.innerHTML; continue; } // значки — цілком, вони дрібні
    patch(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
}

/* ═════════ Вікна ═════════ */
export const WM = {
  wins: [], z: 20, seq: 0, pid: 1236, subs: new Set(),
  area: () => document.getElementById('desk'),
  emit() { for (const f of this.subs) f(); },
  on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); },
  active() { return this.wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0] || null; },
  open(o) {
    const area = this.area(), A = area.getBoundingClientRect();
    const n = this.wins.length;
    const w = Math.min(o.w || 860, A.width - 40), hh = Math.min(o.h || 540, A.height - 40);
    const x = o.x ?? Math.max(10, Math.min(A.width - w - 10, Math.round((A.width - w) / 2) - 120 + (n % 6) * 34)), y = o.y ?? Math.max(10, Math.min(A.height - hh - 10, Math.round((A.height - hh) / 2) - 70 + (n % 6) * 30));
    const win = { id: 'w' + (++this.seq), pid: (this.pid += 4 + (n % 3) * 4), app: o.app, exe: o.exe || o.app + '.exe', title: o.title, icon: o.icon, min: false, max: false, z: 0, minW: o.minW || 360, minH: o.minH || 240, onClose: o.onClose, onKey: o.onKey };
    win.el = h(`<section class="win" role="dialog" data-win="${win.id}" data-app="${o.app}" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px">
      <header class="win-title"><span class="win-ico">${o.icon}</span><span class="win-name"></span><span class="grow"></span>
        <button class="wb" data-act="min" title="Згорнути">${ui('min', 14)}</button><button class="wb" data-act="max" title="Розгорнути">${ui('max', 13)}</button><button class="wb close" data-act="close" title="Закрити">${ui('close', 15)}</button></header>
      <div class="win-body"></div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<i class="rz rz-${d}" data-rz="${d}"></i>`).join('')}</section>`);
    win.body = win.el.querySelector('.win-body');
    win.setTitle = t => { if (t === win.title && win.el.isConnected) return; win.title = t; win.el.querySelector('.win-name').textContent = t; win.el.setAttribute('aria-label', t); this.emit(); };
    win.focus = () => this.focus(win);
    win.close = force => this.close(win, force);
    // прибирання (підписки, таймери) — виконується за будь-якого закриття: кнопкою, з панелі завдань, taskkill
    win.disposers = []; win.cleanup = fn => win.disposers.push(fn);
    win.setTitle(o.title);
    area.appendChild(win.el);
    this.wins.push(win);
    this.bind(win);
    this.focus(win);
    return win;
  },
  focus(win) {
    if (win.min) { win.min = false; win.el.classList.remove('min'); win.el.inert = false; }
    win.z = ++this.z; win.el.style.zIndex = win.z;
    // за довгий урок лічильник росте без меж — час від часу стискаємо його, зберігаючи порядок вікон
    if (this.z > 5000) { this.z = 20; for (const w of [...this.wins].sort((a, b) => a.z - b.z)) { w.z = ++this.z; w.el.style.zIndex = w.z; } }
    for (const w of this.wins) w.el.classList.toggle('active', w === win);
    win.onFocus?.();
    this.emit();
  },
  async close(win, force) {
    if (!this.wins.includes(win)) return;
    if (!force && win.onClose && (await win.onClose()) === false) return;
    if (!this.wins.includes(win)) return;
    for (const f of win.disposers.splice(0)) { try { f(); } catch (e) { console.warn(e); } }
    win.el.classList.add('closing'); win.el.inert = true; if (win.el.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => win.el.remove(), 120);
    this.wins = this.wins.filter(w => w !== win);
    const next = this.active(); if (next) this.focus(next); else this.emit();
  },
  minimize(win) {
    win.min = true; win.el.inert = true; win.el.classList.add('min'); win.el.classList.remove('active');
    const next = this.active(); if (next) this.focus(next); else this.emit();
  },
  toggleMax(win) {
    win.max = !win.max; win.el.classList.toggle('max', win.max);
    win.el.querySelector('[data-act="max"]').innerHTML = ui(win.max ? 'unmax' : 'max', 13);
    win.el.querySelector('[data-act="max"]').title = win.max ? 'Відновити' : 'Розгорнути';
    win.onResize?.();
  },
  bind(win) {
    const el = win.el;
    el.addEventListener('pointerdown', () => { if (this.active() !== win) this.focus(win); }, true);
    el.querySelector('.win-title').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'min') this.minimize(win); else if (b.dataset.act === 'max') this.toggleMax(win); else this.close(win);
    });
    el.querySelector('.win-title').addEventListener('dblclick', e => { if (!e.target.closest('.wb,.tab-add,.tab-remove,.folder-tab:not(.current)')) this.toggleMax(win); });
    // перетягування за заголовок і зміна розміру за краї
    el.addEventListener('pointerdown', e => {
      const title = e.target.closest('.win-title'), rz = e.target.dataset.rz;
      if ((!title || e.target.closest('.wb,.tab-add,.tab-remove,.folder-tab:not(.current)')) && !rz) return;
      if (e.button !== 0) return;
      if (win.max && !title) return;
      const A = this.area().getBoundingClientRect();
      const r0 = el.getBoundingClientRect();
      // перетягування починається лише після справжнього руху: простий клік чи подвійний клік по заголовку
      // не зсуває вікно й не «відклеює» розгорнуте вікно
      let s = null, started = !!rz, raf = 0, last = null;
      const begin = ev => {
        let r = r0;
        if (win.max) { // тягнемо розгорнуте вікно — воно відновлюється під курсором
          const ratio = (ev.clientX - r.left) / r.width;
          this.toggleMax(win); r = el.getBoundingClientRect();
          el.style.left = (ev.clientX - A.left - r.width * ratio) + 'px'; el.style.top = Math.max(0, ev.clientY - A.top - 16) + 'px';
          r = el.getBoundingClientRect();
        }
        s = { x: ev.clientX, y: ev.clientY, l: r.left - A.left, t: r.top - A.top, w: r.width, h: r.height };
        el.classList.add('moving');
        // вказівник захоплюємо лише тепер: інакше клік і подвійний клік по заголовку дістаються вікну, а не заголовку
        try { el.setPointerCapture(e.pointerId); } catch { /* синтетичний вказівник */ }
      };
      if (rz) begin(e);
      const apply = () => {
        raf = 0; const ev = last; if (!ev || !s) return;
        const dx = ev.clientX - s.x, dy = ev.clientY - s.y;
        if (!rz) {
          // Під час руху зсуваємо шар, не перераховуючи геометрію всього вікна.
          s.xNext = Math.min(A.width - 80, Math.max(-s.w + 120, s.l + dx));
          s.yNext = Math.min(A.height - 34, Math.max(0, s.t + dy));
          el.style.translate = `${s.xNext - s.l}px ${s.yNext - s.t}px`;
          return;
        }
        let { l, t, w, h: hh } = s;
        if (rz.includes('e')) w = Math.min(A.width - l, Math.max(win.minW, s.w + dx));
        if (rz.includes('s')) hh = Math.min(A.height - t, Math.max(win.minH, s.h + dy));
        if (rz.includes('w')) { w = Math.max(win.minW, s.w - dx); l = s.l + s.w - w; }
        if (rz.includes('n')) { hh = Math.max(win.minH, s.h - dy); t = Math.max(0, s.t + s.h - hh); }
        Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px' });
      };
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        if (!started) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return; started = true; begin(e); }
        last = ev; if (!raf) raf = requestAnimationFrame(apply); // не частіше, ніж оновлюється екран
      };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        try { el.releasePointerCapture(e.pointerId); } catch { /* вже відпущено */ }
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (raf) { cancelAnimationFrame(raf); apply(); }
        if (!started) return;
        if (!rz && s.xNext != null) {
          el.style.left = s.xNext + 'px';
          el.style.top = s.yNext + 'px';
          el.style.translate = '';
        }
        el.classList.remove('moving');
        if (!rz && ev.type === 'pointerup' && ev.clientY - A.top < 4) this.toggleMax(win); // до верхнього краю — розгорнути
        win.onResize?.();
      };
      // до початку перетягування слухаємо всю сторінку (вказівник ще не захоплено)
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      e.preventDefault();
    });
  },
};

// вікно браузера стало меншим — повертаємо вікна, що опинилися за краєм екрана
let fitT = 0;
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => {
  const A = WM.area()?.getBoundingClientRect(); if (!A) return;
  for (const w of WM.wins) { if (w.max) continue; const st = w.el.style, l = parseFloat(st.left) || 0, t = parseFloat(st.top) || 0, wd = w.el.offsetWidth;
    if (wd > A.width - 10) st.width = Math.max(w.minW, A.width - 20) + 'px';
    if (w.el.offsetHeight > A.height - 10) st.height = Math.max(w.minH, A.height - 20) + 'px';
    st.left = Math.min(Math.max(-wd + 120, l), A.width - 120) + 'px'; st.top = Math.min(Math.max(0, t), A.height - 40) + 'px'; w.onResize?.(); }
}, 120); });

/* ═════════ Діалоги ═════════ */
// dialog({ title, text, html, icon, buttons: [{ t, v, primary }] }) → Promise зі значенням кнопки
export function dialog(o) {
  return new Promise(res => {
    const icon = o.icon ? `<span class="dlg-ico ${o.icon}">${ui(o.icon === 'error' ? 'close' : o.icon === 'question' ? 'question' : o.icon === 'info' ? 'info' : 'warn', 26)}</span>` : '';
    const btns = (o.buttons || [{ t: 'OK', v: true, primary: true }]);
    const el = h(`<div class="dlg-back"><div class="dlg${o.wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title || 'Windows')}"><header class="dlg-title"><span>${esc(o.title || 'Windows')}</span><button class="wb close" data-v="__close" title="Закрити">${ui('close', 15)}</button></header>
      <div class="dlg-body">${icon}<div class="dlg-text">${o.html || `<p>${esc(o.text || '')}</p>`}</div></div>
      <footer class="dlg-foot">${btns.map((b, i) => `<button class="btn${b.primary ? ' primary' : ''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</footer></div></div>`);
    document.body.appendChild(el);
    const done = v => { el.remove(); document.removeEventListener('keydown', key, true); res(v); };
    const cancel = () => done(btns.find(b => b.cancel)?.v ?? (btns.length === 1 ? btns[0].v : null));
    el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) done(o.collect ? o.collect(el, btns[+b.dataset.i].v) : btns[+b.dataset.i].v); else if (e.target.closest('[data-v="__close"]')) cancel(); });
    const key = e => { if (el.inert) return; if (e.key === 'Tab') { const f = [...el.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && !x.hidden && x.offsetParent !== null); if (!f.length) { e.preventDefault(); return; } const i = f.indexOf(document.activeElement); if (!el.contains(document.activeElement)) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } return; } if (e.key === 'Escape') { e.stopPropagation(); cancel(); } else if (e.key === 'Enter' && !e.target.closest('textarea')) { e.preventDefault(); e.stopPropagation(); const p = btns.findIndex(b => b.primary); if (p >= 0) el.querySelector(`[data-i="${p}"]`).click(); } };
    document.addEventListener('keydown', key, true);
    o.onOpen?.(el);
    setTimeout(() => { if (!el.contains(document.activeElement)) (el.querySelector('[autofocus]') || el.querySelector('.btn.primary'))?.focus(); }, 20);
  });
}
export const alertBox = (text, title = 'Windows', icon = 'warn') => dialog({ title, text, icon, buttons: [{ t: 'OK', v: true, primary: true }] });

/* ═════════ Контекстне меню ═════════ */
let openMenu = null;
export function closeMenu() { openMenu?.remove(); openMenu = null; }
// items: [{ t, icon, kbd, disabled, on, sub: [...] , check }] або '-'
export function menu(x, y, items, { anchor } = {}) {
  closeMenu();
  const build = list => `<div class="cm">${list.filter(Boolean).map((it, i) => it === '-' ? '<i class="cm-sep"></i>' :
    `<div class="cm-it${it.disabled ? ' off' : ''}${it.sub ? ' has-sub' : ''}" role="menuitem" data-i="${i}"><span class="cm-ic">${it.check != null ? (it.check ? ui('check', 15) : '') : it.icon ? (it.icon.startsWith('<') ? it.icon : ui(it.icon, 16)) : ''}</span><span class="cm-t">${esc(it.t)}</span>${it.kbd ? `<span class="cm-k">${esc(it.kbd)}</span>` : ''}${it.sub ? ui('chevron', 14) : ''}${it.sub ? build(it.sub) : ''}</div>`).join('')}</div>`;
  const el = h(`<div class="cm-root">${build(items)}</div>`);
  document.body.appendChild(el); openMenu = el;
  const m = el.firstElementChild, r = m.getBoundingClientRect();
  if (anchor) { const a = anchor.getBoundingClientRect(); x = a.left; y = a.bottom + 4; }
  el.style.left = Math.min(x, innerWidth - r.width - 6) + 'px';
  el.style.top = (y + r.height > innerHeight - 50 ? Math.max(6, y - r.height) : y) + 'px';
  const find = btn => { const path = []; let b = btn; while (b && b.classList?.contains('cm-it')) { path.unshift(+b.dataset.i); b = b.parentElement.closest('.cm-it'); } let list = items.filter(Boolean), it; for (const i of path) { it = list[i]; list = it.sub || []; } return it; };
  el.addEventListener('click', e => {
    const b = e.target.closest('.cm-it'); if (!b || b.classList.contains('off')) return;
    const it = find(b); if (!it || it.sub) return;
    closeMenu(); it.on?.();
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  // підменю — праворуч або ліворуч, якщо не влазить
  el.addEventListener('pointerover', e => { const b = e.target.closest('.has-sub'); if (!b) return; const sub = b.querySelector(':scope > .cm'); const R = b.getBoundingClientRect(); sub.classList.toggle('left', R.right + 220 > innerWidth); sub.classList.toggle('upward', R.top + sub.offsetHeight > innerHeight - 50); });
  return el;
}
document.addEventListener('pointerdown', e => { if (openMenu && !e.target.closest('.cm-root')) closeMenu(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && openMenu) { closeMenu(); e.stopPropagation(); } }, true);
window.addEventListener('blur', closeMenu);

/* ═════════ Модальне вікно з вкладками (властивості, майстри) ═════════ */
// modal({ title, html, cls, buttons: [{ t, v, primary, cancel }], onButton(v, api) → false щоб не закривати, onOpen(api) })
export function modal(o) {
  const el = h(`<div class="dlg-back"><div class="dlg mdl ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><header class="dlg-title"><span>${esc(o.title)}</span><button class="wb close" data-close title="Закрити">${ui('close', 15)}</button></header>
    <div class="mdl-body">${o.html}</div>${o.buttons ? `<footer class="dlg-foot">${o.buttons.map((b, i) => `<button class="btn${b.primary ? ' primary' : ''}" data-b="${i}">${esc(b.t)}</button>`).join('')}</footer>` : ''}</div></div>`);
  document.body.appendChild(el);
  const api = {
    el, $: s => el.querySelector(s), $$: s => [...el.querySelectorAll(s)],
    close: v => { el.remove(); document.removeEventListener('keydown', key, true); o.onClose?.(v); },
    button: i => el.querySelector(`[data-b="${i}"]`),
  };
  const press = async i => { const b = o.buttons[i]; if (api.button(i)?.disabled) return; const r = await o.onButton?.(b.v, api); if (r !== false) api.close(b.v); };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-b]'); if (b) return press(+b.dataset.b);
    if (e.target.closest('[data-close]')) { const c = o.buttons?.findIndex(x => x.cancel); return c >= 0 ? press(c) : api.close(null); }
    const tab = e.target.closest('[data-tab]');
    if (tab) { api.$$('[data-tab]').forEach(t => t.classList.toggle('on', t === tab)); api.$$('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== tab.dataset.tab; }); }
  });
  const key = e => {
    if (!el.isConnected || el.inert || document.querySelector('.dlg-back:last-of-type') !== el) return;
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); const c = o.buttons?.findIndex(x => x.cancel); c >= 0 ? press(c) : api.close(null); }
    else if (e.key === 'Enter' && !e.target.closest('textarea, select, button') && o.buttons) { const p = o.buttons.findIndex(x => x.primary); if (p >= 0) { e.preventDefault(); e.stopPropagation(); press(p); } }
  };
  document.addEventListener('keydown', key, true);
  o.onOpen?.(api);
  return api;
}
// вкладки: tabs([['general', 'Загальні', html], …])
export const tabs = list => `<div class="tabs">${list.map(([k, t], i) => `<button class="tab${i ? '' : ' on'}" data-tab="${k}">${esc(t)}</button>`).join('')}</div><div class="tab-panes">${list.map(([k, , html], i) => `<div class="pane" data-pane="${k}" ${i ? 'hidden' : ''}>${html}</div>`).join('')}</div>`;
