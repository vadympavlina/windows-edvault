import { WM, esc } from './ui.js';

// Одноразова мініатюра. Ізольований DOM не потрапляє в запити програм і не запускає їхні обробники.
function thumbnail(host, w) {
  if (document.documentElement.dataset.lite === 'true') return;
  const walk = document.createTreeWalker(w.body, NodeFilter.SHOW_ALL);
  for (let i = 0; walk.nextNode(); i++) if (i >= 480 || walk.currentNode.length > 8000) return;
  if (w.body.querySelector('iframe,video,canvas,input[type=password],script')) return;
  const shadow = host.attachShadow({mode:'closed'});
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'windowsemu/app.css';
  const frame = w.body.cloneNode(true);
  const width = w.body.clientWidth || parseFloat(w.el.style.width);
  const height = w.body.clientHeight || parseFloat(w.el.style.height) - 34;
  const scale = Math.min(184 / width, 110 / height);
  frame.inert = true;
  frame.querySelectorAll('[autofocus]').forEach(n => n.removeAttribute('autofocus'));
  frame.style.cssText = `position:absolute;left:50%;top:50%;width:${width}px;height:${height}px;transform:translate(-50%,-50%) scale(${scale});overflow:hidden;background:var(--white);pointer-events:none`;
  shadow.append(css, frame);
}

export function installPreviews(bar, icon) {
  const box = document.createElement('div');
  box.className = 'task-peek';
  box.hidden = true;
  document.body.append(box);
  let timer;
  function hide() {
    clearTimeout(timer);
    box.hidden = true;
    box.replaceChildren();
  }
  function show(button) {
    const wins = WM.wins.filter(w => w.app === button.dataset.app);
    if (!wins.length || !button.isConnected || document.querySelector('#lock:not([hidden])')) return;
    box.innerHTML = wins.map(w => `<button data-id="${w.id}" title="${esc(w.title)}">
      <span>${icon(w.app)}<b>${esc(w.title)}</b></span><div aria-hidden="true">${icon(w.app)}</div></button>`).join('');
    box.hidden = false;
    const pos = button.getBoundingClientRect();
    box.style.left = Math.max(6,Math.min(innerWidth - box.offsetWidth - 6, pos.left + pos.width/2 - box.offsetWidth/2)) + 'px';
    if (wins.length <= 4) box.querySelectorAll('button div').forEach((host,i) => thumbnail(host,wins[i]));
  }
  bar.addEventListener('pointerover', e => {
    const button = e.target.closest('.tb-app.run');
    if (!button || e.pointerType === 'touch' || button.contains(e.relatedTarget)) return;
    hide();
    timer = setTimeout(() => show(button), 350);
  });
  const leave = () => { clearTimeout(timer); timer = setTimeout(hide, 240); };
  bar.addEventListener('pointerout', e => {
    const b = e.target.closest('.tb-app');
    if (b && !b.contains(e.relatedTarget)) leave();
  });
  box.onpointerenter = () => clearTimeout(timer);
  box.onpointerleave = leave;
  box.onclick = e => {
    const w = WM.wins.find(x => x.id === e.target.closest('button')?.dataset.id);
    hide();
    if (w) WM.focus(w);
  };
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) hide(); }, true);
  document.addEventListener('keydown', hide, true);
  window.addEventListener('blur',hide);
  WM.on(() => { if (!box.hidden) hide(); });
}
