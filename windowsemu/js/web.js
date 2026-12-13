// Навчальні адреси та локальні пристрої залишаються в мережі симулятора.
import { esc } from './ui.js';
import { appIcon, ui } from './icons.js';

export function publicAddress(url) {
  const host = url.hostname.replace(/\.$/, '');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return false;
  if (host === location.hostname || host === 'windows.edvault.online') return false;
  if (/\.(?:edvault|local|localhost|internal|lan|home|arpa|test|invalid|example|onion)$/.test(host)) return false;
  return /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+(?:[a-z]{2,63}|xn--[a-z\d-]+)$/.test(host);
}

// Справжню вкладку відкриваємо лише явним кліком. Не передаємо зв’язок із вікном емулятора.
export function outside(url) {
  if (publicAddress(url)) window.open(url.href, '_blank', 'noopener,noreferrer');
}

export function webPage(url, suggestions) {
  const host = esc(url.hostname);
  const button = `<button class="web-out" data-b="external">${ui('open',16)}Відкрити окремо</button>`;
  const page = { title:url.hostname, secure:'web' };
  // Для сторінок без HTTPS та відомих сервісів, які не підтримують вбудовування.
  if (url.protocol === 'http:' || /(^|\.)(google\.com|youtube\.com|youtu\.be|bing\.com)$/.test(url.hostname)) {
    const note = url.protocol === 'http:' ? 'Адреса використовує незахищене з’єднання HTTP.' : 'Цей сервіс краще відкрити у звичайному браузері.';
    return { ...page, html:`<section class="web-gate">${appIcon('browser',52)}
      <h1>${host}</h1><p>${note} Навчальне вікно залишиться відкритим.</p>${button}
      <div class="web-local"><h2>Цього сайту немає в навчальному інтернеті</h2>${suggestions}</div></section>` };
  }
  // load спрацьовує навіть для відхилених вбудовувань. Кнопка доступна завжди.
  return { ...page, html:`<div class="web-frame">
    <div class="web-strip">${ui('globe',16)}<span>Інтернет · Початкова адреса <b>${host}</b></span>
    <small>Сторінку не видно?</small>${button}</div>
    <iframe title="Зовнішній сайт ${host}" sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer" allow="camera 'none'; microphone 'none'; geolocation 'none'; autoplay 'none'; payment 'none'"></iframe></div>`,
    bind(el) { el.querySelector('iframe').src = url.href; }
  };
}
