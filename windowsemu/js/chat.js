// Емулятор Windows · «Месенджер»: п’ять розмов зі шахраями (рідні «з нового номера», код із SMS, підробіток, «служба безпеки банку», ігрова валюта).
// Учень обирає відповіді, у кінці бачить, що сталося і чому. Усе вигадане, ніхто нічого не отримує.
import { WM, esc } from './ui.js';
import { appIcon, ui } from './icons.js';
import { CHATS, CHAT } from './phishchat.js';
import { stateOf, saveState } from './phish.js';

export class Messenger {
  constructor(sys, id) {
    this.sys = sys; this.fs = sys.fs; this.run = {}; this.sel = CHAT[id] ? id : CHATS.find(c => !this.res(c.id))?.id || CHATS[0].id;
    this.win = WM.open({ app: 'chat', exe: 'chat.exe', title: 'Месенджер', icon: appIcon('chat', 16), w: 920, h: 620, minW: 560, minH: 380 });
    this.win.body.innerHTML = '<div class="mg"><aside class="mg-list" aria-label="Розмови"></aside><section class="mg-pane"></section></div>';
    this.$ = s => this.win.body.querySelector(s);
    this.win.body.addEventListener('click', e => {
      const c = e.target.closest('[data-chat]'); if (c) { this.sel = c.dataset.chat; return this.render(); }
      const k = e.target.closest('[data-choice]'); if (k) return this.pick(+k.dataset.choice);
      if (e.target.closest('[data-retry]')) return this.start(this.sel);
      const n = e.target.closest('[data-nextchat]'); if (n) { this.sel = n.dataset.nextchat; this.render(); }
    });
    this.render();
  }
  res(id) { return stateOf(this.fs).chats[id]; }
  // перша репліка співрозмовника з’являється, коли розмову відкривають
  state(id) { return this.run[id] || (this.run[id] = this.res(id)?.last ? { done: true, log: this.res(id).last, end: this.res(id).end, endNode: this.res(id).endNode, node: this.res(id).endNode } : this.start(id, true)); }
  start(id, quiet) {
    const c = CHAT[id], n = c.nodes[c.start];
    const r = { node: c.start, log: n.them.map(t => ({ who: 'them', t })), done: false };
    this.run[id] = r; if (!quiet) this.render(); return r;
  }
  pick(i) {
    const c = CHAT[this.sel], r = this.state(this.sel); if (r.done) return;
    const ch = c.nodes[r.node].choices[i]; if (!ch) return;
    const n = c.nodes[ch.next];
    r.log.push({ who: 'me', t: n.me || ch.t });
    if (n.end) {
      r.done = true; r.end = n.end; r.endNode = ch.next; r.node = ch.next;
      const st = stateOf(this.fs), old = st.chats[c.id];
      st.chats[c.id] = { res: n.end, good: !!(old?.good || n.end === 'good'), tries: (old?.tries || 0) + 1, end: n.end, endNode: ch.next, last: r.log };
      saveState(this.fs, st);
    } else { r.node = ch.next; for (const t of n.them) r.log.push({ who: 'them', t }); }
    this.render(true);
  }
  render(scroll) {
    const st = stateOf(this.fs);
    this.$('.mg-list').innerHTML = `<header><b>Чати</b><small>Невідомі люди пишуть вам. Що відповісте?</small></header>` + CHATS.map(c => {
      const r = st.chats[c.id], last = this.run[c.id]?.log?.at(-1)?.t || c.nodes[c.start].them[0];
      return `<button class="mg-it${c.id === this.sel ? ' on' : ''}" data-chat="${c.id}"><span class="mg-av" style="--c:${c.color}">${esc(c.name.charAt(0))}</span><span class="mg-t"><b>${esc(c.name)}</b><span>${esc(last)}</span></span>${r ? `<span class="mg-st ${r.good ? 'ok' : 'bad'}" title="${r.good ? 'Пройдено безпечно' : 'Ви піддалися шахраю'}">${ui(r.good ? 'check' : 'warn', 13)}</span>` : '<span class="mg-st new"></span>'}</button>`;
    }).join('');
    const c = CHAT[this.sel], r = this.state(this.sel), node = c.nodes[r.node];
    const next = CHATS.find(x => x.id !== c.id && !st.chats[x.id]?.good);
    this.$('.mg-pane').innerHTML = `<header class="mg-h"><span class="mg-av" style="--c:${c.color}">${esc(c.name.charAt(0))}</span><div><b>${esc(c.name)}</b><small>${esc(c.sub)}</small></div></header>
      <div class="mg-log" role="log" aria-live="polite">${r.log.map(m => `<div class="mg-b ${m.who}"><p>${esc(m.t)}</p></div>`).join('')}</div>
      ${r.done ? `<div class="mg-end ${r.end}"><h3>${ui(r.end === 'good' ? 'check' : 'warn', 20)}${esc(c.nodes[r.endNode].title)}</h3><p>${esc(c.nodes[r.endNode].lesson)}</p><div class="mg-act"><button class="btn" data-retry>Спробувати ще раз</button>${next ? `<button class="btn primary" data-nextchat="${next.id}">Наступна розмова</button>` : '<span class="ml-ok on">' + ui('check', 16) + ' Усі розмови пройдено безпечно</span>'}</div></div>`
        : `<div class="mg-ch" role="group" aria-label="Ваша відповідь"><small>Що ви відповісте?</small>${node.choices.map((ch, i) => `<button class="mg-c" data-choice="${i}">${esc(ch.t)}</button>`).join('')}</div>`}`;
    const log = this.$('.mg-log'); if (log && scroll !== false) log.scrollTop = log.scrollHeight;
  }
}
