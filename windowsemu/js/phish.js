// Емулятор Windows · «Фішинг»: листи для розбору, ознаки шахрайства, перевірка пароля, одноразові коди, звіт.
// Усе вигадане: бренди, адреси й сайти існують лише в навчальній мережі. Модуль без інтерфейсу: його перевіряють модульні тести.

// Ознаки, які учень може відмітити в листі
import { CHATS, ADDRS } from './phishchat.js';
export const FLAGS = [
  { k: 'sender', t: 'Адреса відправника не збігається з організацією', d: 'Назва в листі може бути будь-якою, а адреса видає підробку: інший домен, зайві слова (-secure, -pay), безкоштовна пошта замість службової.' },
  { k: 'urgency', t: 'Терміново: загроза блокування або обмежений час', d: 'Шахраї поспішають, щоб ви не встигли подумати й перевірити.' },
  { k: 'link', t: 'Посилання веде не на справжній сайт', d: 'Наведіть курсор на посилання й порівняйте адресу з офіційною. Скорочені посилання приховують, куди ви потрапите.' },
  { k: 'data', t: 'Просять пароль, код з SMS або дані картки', d: 'Справжні банки, школи й сервіси ніколи не просять це в листі.' },
  { k: 'attach', t: 'Небезпечне вкладення (.exe, .scr, .zip)', d: 'Програма у вкладенні може заразити комп’ютер. Файли .exe з листів не запускають.' },
  { k: 'offer', t: 'Надто вигідна пропозиція: виграш, подарунок', d: 'Безкоштовних ноутбуків і телефонів не буває. Приз потрібен, щоб виманити дані.' },
  { k: 'greeting', t: 'Безособове звертання', d: '«Шановний клієнте» замість вашого імені: лист розіслали тисячам людей.' },
  { k: 'errors', t: 'Помилки й дивний стиль тексту', d: 'Неправильні слова, окличні знаки, великі літери, неприродний переклад.' },
  { k: 'secret', t: 'Просять нікому не казати', d: 'Таємність потрібна, щоб ніхто не зупинив вас і не підказав, що це обман.' },
  { k: 'bait', t: 'Інтрига, щоб ви клікнули не думаючи', d: '«Це ти на фото?» грає на цікавості. Якщо друг пише дивно, перепитайте його іншим способом.' },
];
export const FLAG = Object.fromEntries(FLAGS.map(f => [f.k, f]));

const a = (url, text) => `<a href="${url}" data-url="${url}">${text || url}</a>`;
// phish: чи це фішинг; flags: справжні ознаки; why: пояснення після відповіді
export const MAILS = [
  { id: 'm1', from: 'Школа №1', addr: 'info@shkola.edvault', subj: 'Розклад на наступний тиждень', time: '08:12', phish: false, flags: [],
    body: [`Добрий день, 7-Б!`, `Розклад на наступний тиждень уже на сайті школи: ${a('https://shkola.edvault/rozklad', 'shkola.edvault/rozklad')}.`, `У четвер п’ятий урок буде скорочений через збори вчителів.`, `З повагою, адміністрація Школи №1`],
    why: 'Адреса відправника збігається з сайтом школи (shkola.edvault), посилання веде на той самий сайт, і в листі нічого не просять: ні пароль, ні гроші, ні файли.' },
  { id: 'm2', from: 'УкрБанк', addr: 'security@ukrbank-secure.edvault', subj: 'Увага! Ваш рахунок буде заблоковано через 24 години', time: '09:03', phish: true, flags: ['sender', 'urgency', 'link', 'data', 'greeting'],
    body: [`Шановний клієнте!`, `Ми виявили підозрілу активність на вашому рахунку. Щоб не втратити доступ до грошей, НЕГАЙНО підтвердьте свої дані: ${a('https://ukrbank-verify.edvault/login', 'Підтвердити рахунок')}.`, `Введіть логін, пароль і код із SMS. Якщо ви цього не зробите, рахунок буде заблоковано через 24 години.`, `Служба безпеки УкрБанку`],
    why: 'Справжній банк пише з власного домену (ukrbank.edvault), а тут ukrbank-secure.edvault. Посилання веде на ukrbank-verify.edvault. Банк ніколи не просить пароль і код із SMS у листі та не лякає блокуванням.' },
  { id: 'm3', from: 'Марія Іванівна', addr: 'm.ivanivna@shkola.edvault', subj: 'Домашнє завдання з інформатики', time: '10:30', phish: false, flags: [], attach: [{ name: 'критерії_оцінювання.txt', danger: false, text: 'Критерії оцінювання презентації:\r\n1. Зміст: 5 слайдів, кожен про один захист.\r\n2. Приклади з життя.\r\n3. Охайне оформлення.' }],
    body: [`Привіт!`, `Нагадую: до п’ятниці підготуйте коротку презентацію про безпеку в інтернеті (5 слайдів). Критерії оцінювання у вкладенні, а приклад і файли для роботи лежать тут: ${a('https://fayly.edvault/', 'fayly.edvault')}.`, `Якщо будуть питання, пишіть на цю пошту.`, `Марія Іванівна`],
    why: 'Лист від вашої вчительки зі шкільної адреси (shkola.edvault). Вкладення звичайний текстовий файл, посилання веде на знайомий шкільний сайт, і нічого терміново платити чи вводити не просять.' },
  { id: 'm4', from: 'Нова Доставка', addr: 'info@novadostavka.edvault', subj: 'Вашу посилку затримано: оплатіть збір 49 грн', time: '11:47', phish: true, flags: ['link', 'data', 'urgency', 'errors'],
    body: [`Вашу посилку №839-114 затримано на склад!`, `Для видачі необхідно оплатити митний збір 49 грн. Оплатіть на протязі 2 годин, інакше посилка буде повернена відправнику: ${a('https://novadostavka-pay.edvault/pay', 'Оплатити збір')}.`, `Потрібні дані картки.`],
    why: 'Адреса відправника виглядає правильно, але її легко підробити. Видало посилання: воно веде на novadostavka-pay.edvault, а не на novadostavka.edvault. Просять дані картки й поспішають. Справжню посилку відстежують на сайті служби, куди ви заходите самі.' },
  { id: 'm5', from: 'Edvault', addr: 'noreply@edvault.online', subj: 'Ласкаво просимо до Edvault', time: '12:15', phish: false, flags: [],
    body: [`Дякуємо за реєстрацію, учню!`, `Усі навчальні інструменти чекають на вас на сайті: ${a('https://edvault.online/', 'edvault.online')}.`, `Ми ніколи не просимо пароль у листах. Якщо хтось від нашого імені просить його, нікому не віддавайте.`, `Команда Edvault`],
    why: 'Адреса edvault.online збігається з сайтом, лист звертається до вас, а посилання веде на той самий домен. Сам лист нагадує не віддавати пароль.' },
  { id: 'm6', from: 'ВІТАЄМО!!!', addr: 'wins@pryz-vygraj.edvault', subj: 'ВИ ВИГРАЛИ НОВИЙ НОУТБУК!!!', time: '13:02', phish: true, flags: ['sender', 'offer', 'urgency', 'errors', 'link'],
    body: [`ВІТАЄМО!!! Ваш номер обрано серед 1 000 000 учасників!`, `Ви стали власником нового ноутбука. Заберіть приз за 10 хвилин, інакше він дістанеться іншому: ${a('https://pryz-vygraj.edvault/', 'ЗАБРАТИ ПРИЗ')}.`, `Для доставки оплатіть 99 грн карткою.`],
    why: 'Ви ніде не брали участі в розіграші. Безкоштовних ноутбуків не буває, час «на 10 хвилин» потрібен, щоб ви не встигли подумати, а оплата «доставки» це спосіб отримати дані картки.' },
  { id: 'm7', from: 'Антивірус Захист+', addr: 'support@zahyst-plus.edvault', subj: 'Ваш комп’ютер заражений 7 вірусами!', time: '14:20', phish: true, flags: ['urgency', 'attach', 'sender', 'greeting'], attach: [{ name: 'оновлення_захисту.exe', danger: true }],
    body: [`Шановний користувач!`, `На вашому комп’ютері виявлено 7 небезпечних вірусів. Негайно запустіть вкладений файл, щоб видалити їх, поки не втрачені ваші документи.`, `Служба технічної підтримки`],
    why: 'Ви не встановлювали цей антивірус, а справжні антивіруси не розсилають файли .exe в листах. Страшні слова «заражений» і «негайно» потрібні, щоб ви запустили шкідливу програму.' },
  { id: 'm8', from: 'Директор школи', addr: 'dyrektor.shkola@mail-box.edvault', subj: 'Допоможи терміново, нікому не кажи', time: '15:05', phish: true, flags: ['sender', 'urgency', 'data', 'secret'],
    body: [`Привіт. Я на нараді й не можу говорити.`, `Потрібна допомога: купи в магазині 3 подарункові картки по 500 грн і надішли мені їхні коди у відповіді. Гроші поверну сьогодні ввечері.`, `Нікому не кажи, це сюрприз для вчителів. Зроби це зараз.`],
    why: 'Справжній директор пише зі шкільної адреси (shkola.edvault), а тут безкоштовна пошта mail-box.edvault, хоч і з гарною назвою. Просять терміново купити картки й нікому не казати. Це типова схема шахраїв: перевірте, зателефонувавши людині самі.' },
  { id: 'm9', from: 'Хмарка', addr: 'support@khmarka.edvault', subj: 'Пароль до вашого облікового запису змінено', time: '16:40', phish: false, flags: [],
    body: [`Добрий день!`, `Ви щойно змінили пароль до сервісу «Хмарка». Якщо це були ви, нічого робити не потрібно.`, `Якщо ні, відкрийте сервіс самі: ${a('https://khmarka.edvault/', 'khmarka.edvault')}, розділ «Безпека», і змініть пароль. Ми ніколи не просимо пароль або код у листі.`, `Служба підтримки «Хмарки»`],
    why: 'Це сповіщення без прохання щось вводити. Адреса збігається з сервісом, а лист радить зайти самому й нічого не вимагає негайно. Такі листи корисні: вони допомагають помітити чужий вхід.' },
  { id: 'm10', from: 'Софія', addr: 'sonia.b@pochta.edvault', subj: 'Це ти на фото?', time: '17:11', phish: true, flags: ['link', 'bait'],
    body: [`Привіт!! Глянь, це ти на фото?? Тут усі обговорюють:`, a('https://short.edvault/x7Kd'), `Швидше, а то видалять.`],
    why: 'Листа надіслала подруга, але її пошту могли зламати. Скорочене посилання приховує, куди воно веде, а інтрига «це ти?» змушує клікнути не думаючи. Перепитайте подругу іншим способом, не відповідаючи на цей лист.' },
];
export const MAIL = Object.fromEntries(MAILS.map(m => [m.id, m]));

/* ── стан уроку (зберігається разом із комп’ютером) ── */
export const blank = () => ({ mails: {}, visited: {}, leaked: [], pwd: null, twofa: false, report: null, chats: {}, addr: null });
export const stateOf = fs => { const L = (fs.s.lessons = fs.s.lessons && typeof fs.s.lessons === 'object' ? fs.s.lessons : {}); return (L.l9 = L.l9 && typeof L.l9 === 'object' ? { ...blank(), ...L.l9 } : blank()); };
export const saveState = (fs, st) => { (fs.s.lessons ||= {}).l9 = st; fs.emit('lesson'); };

// відповіді на листи → підсумок
export function score(st) {
  const rows = MAILS.map(m => {
    const r = st.mails[m.id]; if (!r) return { id: m.id, done: false };
    const ok = r.phish === m.phish, found = (r.flags || []).filter(k => m.flags.includes(k)), extra = (r.flags || []).filter(k => !m.flags.includes(k));
    return { id: m.id, done: true, ok, answer: r.phish, found, extra, missed: m.flags.filter(k => !found.includes(k)) };
  });
  return { rows, done: rows.filter(r => r.done).length, correct: rows.filter(r => r.ok).length, total: MAILS.length };
}

/* ── перевірка пароля ── */
const COMMON = ['123456', '12345678', '123456789', 'qwerty', 'qwerty123', 'password', 'pass', 'admin', 'letmein', 'iloveyou', '111111', '000000', 'abc123', 'parol', 'parol123', 'пароль', 'йцукен', 'qazwsx', 'welcome', 'monkey', 'dragon', 'football', 'minecraft', 'roblox', 'sonce', 'kyiv', 'ukraine', 'україна'];
export const WORDS = ['кіт', 'лампа', 'дощ', 'гітара', 'яблуко', 'річка', 'місяць', 'вітер', 'ліхтар', 'сад', 'дзеркало', 'м’яч', 'годинник', 'зірка', 'парасолька', 'кавун', 'потяг', 'мандрівка', 'хмара', 'ключ', 'долина', 'бджола', 'сонячник', 'озеро', 'вулкан', 'піаніно'];
// ім’я, дата й схожі слова слабшають пароль: передайте їх як personal
export function rate(pwd, personal = []) {
  const p = String(pwd || ''), l = p.toLocaleLowerCase('uk');
  const sets = [/[a-zа-яіїєґ]/.test(p) && p !== p.toLocaleUpperCase('uk'), /[A-ZА-ЯІЇЄҐ]/.test(p), /\d/.test(p), /[^\wа-яіїєґА-ЯІЇЄҐ\s]|_/.test(p)];
  const common = COMMON.some(w => l === w || (w.length >= 5 && l.includes(w))) || /^(.)\1+$/.test(p) || /(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)/i.test(p);
  const mine = personal.map(x => String(x).toLocaleLowerCase('uk')).filter(x => x.length >= 3).some(x => l.includes(x));
  const checks = [
    { k: 'len', ok: p.length >= 12, t: 'Щонайменше 12 символів' },
    { k: 'case', ok: sets[0] && sets[1], t: 'Великі й малі літери' },
    { k: 'digit', ok: sets[2], t: 'Є цифри' },
    { k: 'special', ok: sets[3], t: 'Є спеціальний символ (наприклад ! ? # -)' },
    { k: 'common', ok: !!p && !common, t: 'Не поширене слово й не послідовність (qwerty, 1234)' },
    { k: 'mine', ok: !!p && !mine, t: 'Не містить вашого імені чи прізвища' },
  ];
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12 && sets.filter(Boolean).length >= 3) s++;
  if (p.length >= 14 && sets.filter(Boolean).length >= 3 && !common && !mine) s++;
  if (p.length >= 16 && sets.filter(Boolean).length >= 3 && !common && !mine) s++;
  if (common || mine || !p) s = Math.min(s, 1);
  if (!p) s = 0;
  return { score: s, label: ['Дуже слабкий', 'Слабкий', 'Середній', 'Надійний', 'Дуже надійний'][s], checks, ok: s >= 3 };
}
// приклад фрази-пароля з випадковими словами (для підказки учням)
export function passphrase(rnd = Math.random) {
  const pick = () => WORDS[Math.floor(rnd() * WORDS.length)];
  return `${pick()}-${pick()}-${pick()}-${pick()}${Math.floor(10 + rnd() * 89)}!`;
}

/* ── одноразовий код, як у застосунку-автентифікаторі ── */
export const TOTP_STEP = 30;
export function totp(seed, t = Date.now()) {
  let h = 2166136261 ^ Math.floor(t / 1000 / TOTP_STEP);
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return String(((h ^ (h >>> 16)) >>> 0) % 1000000).padStart(6, "0");
}
// приймаємо поточний і попередній код: годинники телефона й комп’ютера можуть трохи відрізнятись
export const totpOk = (seed, code, t = Date.now()) => /^\d{6}$/.test(String(code).trim()) && [0, -1].some(d => totp(seed, t + d * TOTP_STEP * 1000) === String(code).trim());

/* ── завдання уроку ── */
export const ADDR_PASS = 11; // скільки адрес із 14 треба визначити правильно
export const TASKS = [
  { k: 't1', t: 'Розберіть усі листи у «Вхідних»', d: st => { const n = score(st); return `${n.done} із ${n.total} листів`; }, ok: st => score(st).done === MAILS.length },
  { k: 't2', t: 'Визначте правильно щонайменше 8 листів із 10', d: st => `правильно ${score(st).correct}`, ok: st => score(st).done === MAILS.length && score(st).correct >= 8 },
  { k: 't3', t: 'Відкрийте справжній сайт УкрБанку самі, ввівши його адресу', d: st => (st.visited['ukrbank.edvault'] ? 'відкрито' : 'ukrbank.edvault'), ok: st => !!st.visited['ukrbank.edvault'] },
  { k: 't4', t: 'Створіть надійний пароль (оцінка «Надійний»)', d: st => (st.pwd ? st.pwd.label : 'ще немає'), ok: st => !!st.pwd && st.pwd.score >= 3 },
  { k: 't5', t: 'Увімкніть двоетапну перевірку', d: st => (st.twofa ? 'увімкнено' : 'вимкнено'), ok: st => !!st.twofa },
  { k: 't6', t: 'Безпечно пройдіть усі розмови в Месенджері', d: st => `${Object.values(st.chats || {}).filter(c => c.good).length} із 5 розмов`, ok: st => Object.values(st.chats || {}).filter(c => c.good).length >= 5 },
  { k: 't7', t: 'Пройдіть тренажер адрес: щонайменше 11 правильних із 14', d: st => (st.addr ? `найкращий результат ${st.addr.best} із 14` : 'ще не проходили'), ok: st => !!st.addr && st.addr.best >= ADDR_PASS },
  { k: 't8', t: 'Збережіть звіт на Робочий стіл', d: st => (st.report ? st.report.name : 'ще не збережено'), ok: st => !!st.report },
];
export const tasks = st => TASKS.map(t => ({ k: t.k, t: t.t, d: t.d(st), ok: !!t.ok(st) }));
export const readyForReport = st => tasks(st).slice(0, -1).every(t => t.ok);

/* ── звіт ── */
export function checksum(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).toUpperCase().padStart(8, '0'); }
export function buildReport(st, who, when = new Date()) {
  const n = score(st), L = [];
  const date = when.toLocaleDateString('uk') + ' ' + when.toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' });
  L.push('ФІШИНГ: ЗВІТ УЧНЯ', '='.repeat(40), `Учень: ${who}`, `Дата: ${date}`, '');
  L.push(`Листів розібрано: ${n.done} із ${n.total}`, `Визначено правильно: ${n.correct} із ${n.total}`, '');
  L.push('Листи:');
  MAILS.forEach((m, i) => {
    const r = n.rows[i];
    L.push(`${String(i + 1).padStart(2)}. ${m.subj}`, `    Ваша відповідь: ${r.done ? (r.answer ? 'фішинг' : 'безпечний') : 'не відповіли'}; правильно: ${m.phish ? 'фішинг' : 'безпечний'}${r.done ? (r.ok ? ' (вірно)' : ' (помилка)') : ''}`);
    if (m.phish) L.push(`    Знайдені ознаки: ${r.found?.length ? r.found.map(k => FLAG[k].t.split(':')[0]).join('; ') : 'жодної'}${r.missed?.length ? `. Пропущені: ${r.missed.map(k => FLAG[k].t.split(':')[0]).join('; ')}` : ''}`);
  });
  L.push('', 'Пароль і захист:', `  Надійність пароля: ${st.pwd ? `${st.pwd.label}, ${st.pwd.len} символів (сам пароль не зберігається)` : 'не створено'}`, `  Двоетапна перевірка: ${st.twofa ? 'увімкнено' : 'вимкнено'}`);
  L.push('', 'Месенджер:');
  for (const c of CHATS) { const r = (st.chats || {})[c.id]; L.push(`  ${c.name}: ${r ? (r.good ? 'розмову пройдено безпечно' : 'шахраю піддалися') : 'не проходили'}${r?.tries > 1 ? `, спроб: ${r.tries}` : ''}`); }
  L.push('', `Тренажер адрес: найкращий результат ${st.addr ? st.addr.best : 0} із ${ADDRS.length}`);
  L.push(`  Сайт банку відкрито самостійно: ${st.visited['ukrbank.edvault'] ? 'так' : 'ні'}`);
  L.push(`  Дані введено на підробленому сайті: ${st.leaked.length ? 'так (' + [...new Set(st.leaked)].join(', ') + ')' : 'ні'}`);
  L.push('', `Код перевірки: ${checksum([who, n.correct, st.pwd?.score ?? -1, st.twofa ? 1 : 0, st.leaked.length].join('|')).replace(/^(.{4})/, '$1-')}`);
  return L.join('\r\n') + '\r\n';
}
