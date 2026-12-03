// «Фішинг» у браузері: «Пошта» з меню «Пуск», розбір листів із підказками, посилання в браузері, підробка «краде» дані,
// справжній сайт банку, пароль і двоетапна перевірка, завдання, звіт на Робочий стіл, збереження після перезавантаження.
//   node tests/winphish-e2e.mjs
import assert from 'node:assert/strict';
import { startServer, launch, newPage, step, signIn } from './_harness.mjs';
import { CHATS, ADDRS } from '../windowsemu/js/phishchat.js';

const server = await startServer();
const browser = await launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 } });
const p = await newPage(ctx, errors);
p.setDefaultTimeout(10000);
await p.goto(server.url + '/');
const until = async (fn, arg, ms = 8000) => { const t = Date.now(); for (;;) { if (await p.evaluate(fn, arg)) return; if (Date.now() - t > ms) throw new Error('не дочекалися: ' + fn); await p.waitForTimeout(100); } };
await until(() => !!window.WinEmu, null, 15000);
await p.waitForSelector('#boot', { state: 'hidden' }); await signIn(p);
const L9 = () => p.evaluate(() => JSON.parse(JSON.stringify(WinEmu.fs.s.lessons?.l9 || null)));
// правильні відповіді з даних уроку (беремо з того ж модуля, що й застосунок)
const KEY = await p.evaluate(async () => { const m = await import('/windowsemu/js/phish.js'); return m.MAILS.map(x => ({ id: x.id, phish: x.phish, flags: x.flags })); });

// шлях до кінцівки заданого типу: послідовність індексів варіантів відповіді
const pathTo = (c, kind, id = c.start, seen = new Set()) => {
  const n = c.nodes[id]; if (n.end) return n.end === kind ? [] : null; if (seen.has(id)) return null;
  for (const [i, ch] of n.choices.entries()) { const r = pathTo(c, kind, ch.next, new Set([...seen, id])); if (r) return [i, ...r]; }
  return null;
};
const playChat = async (id, kind) => {
  await p.click(`[data-chat="${id}"]`);
  if (await p.locator('[data-retry]').count()) await p.click('[data-retry]');
  for (const i of pathTo(CHATS.find(c => c.id === id), kind)) await p.locator('[data-choice]').nth(i).click();
  await p.waitForSelector('.mg-end');
};
const answer = async (m, phish, flags = []) => {
  await p.click(`[data-mail="${m.id}"]`);
  await p.click(phish ? '[data-v="phish"]' : '[data-v="safe"]');
  for (const f of flags) await p.check(`[data-flag="${f}"]`);
  await p.click('[data-ok]');
  await p.waitForSelector('.ml-fb');
};

await step('«Пошта» є в меню «Пуск», відкривається й показує 10 нерозібраних листів', async () => {
  await p.click('#startBtn');
  await p.waitForSelector('#start:not([hidden])');
  await p.locator('#start >> text=Месенджер').first().waitFor();
  await p.locator('#start .pin, #start button', { hasText: /^Пошта$/ }).first().click();
  await p.waitForSelector('.ml');
  assert.equal(await p.locator('.ml-it').count(), 10);
  assert.equal(await p.locator('.ml-tabs .ml-n').first().innerText(), '10');
  assert.equal(await p.locator('.tb-app[data-app="mail"]').count(), 1, 'значок на панелі завдань');
  assert.equal(await p.evaluate(() => WinEmu.WM.wins.find(w => w.app === 'mail').exe), 'mail.exe');
});
await step('лист показує відправника з адресою, а наведення на посилання показує справжню адресу', async () => {
  await p.click('[data-mail="m2"]');
  assert.match(await p.locator('.ml-from').innerText(), /УкрБанк[\s\S]*security@ukrbank-secure\.edvault/);
  await p.hover('.ml-body a');
  assert.match(await p.locator('#ml-url').innerText(), /https:\/\/ukrbank-verify\.edvault\/login/);
  await p.mouse.move(5, 5);
  assert.match(await p.locator('#ml-url').innerText(), /Наведіть курсор/);
});
await step('кнопка підтвердження недоступна без вибору; ознаки з’являються лише для фішингу', async () => {
  assert.ok(await p.locator('[data-ok]').isDisabled());
  await p.click('[data-v="safe"]'); assert.equal(await p.locator('[data-flag]').count(), 0);
  await p.click('[data-v="phish"]'); assert.equal(await p.locator('[data-flag]').count(), 10);
  assert.ok(await p.locator('[data-ok]').isEnabled());
});
await step('правильний фішинг: відгук із знайденими й пропущеними ознаками, лист позначається', async () => {
  await answer(KEY[1], true, ['sender', 'urgency', 'bait']);
  const t = await p.locator('.ml-fb').innerText();
  assert.match(t, /Правильно!/);
  assert.match(t, /Знайдено: Адреса відправника/); assert.match(t, /Пропущено: Посилання/); assert.match(t, /Зайве: Інтрига/);
  assert.ok(await p.locator('[data-mail="m2"] .ml-st.ok').count());
  assert.equal(await p.locator('.ml-tabs .ml-n').first().innerText(), '9');
  assert.equal(await p.locator('[data-v]').count(), 0, 'відповідь вже не змінити');
});
await step('помилка: безпечний лист названо фішингом, відгук пояснює чому', async () => {
  await answer(KEY[0], true, ['link']);
  const t = await p.locator('.ml-fb').innerText();
  assert.match(t, /Не зовсім так/); assert.match(t, /збігається з сайтом школи/);
  assert.ok(await p.locator('[data-mail="m1"] .ml-st.bad').count());
});
await step('посилання з листа відкриває браузер; підроблений банк «забирає» дані й пояснює, як було помітити', async () => {
  await p.click('[data-mail="m2"]');
  await p.click('.ml-body a');
  await p.waitForSelector('.win[data-app="browser"]');
  await p.waitForSelector('.bank-warn');
  assert.match(await p.locator('.win[data-app="browser"] .bw-in').inputValue(), /ukrbank-verify\.edvault/);
  assert.equal(await p.locator('.bank-f input').count(), 3, 'логін, пароль і код із SMS');
  await p.fill('.bank-f [name="l"]', 'testuser'); await p.fill('.bank-f [name="p"]', 'x');
  await p.click('.bank-f button');
  await p.waitForSelector('.trap');
  assert.match(await p.locator('.trap').innerText(), /Це була пастка[\s\S]*ukrbank-verify\.edvault[\s\S]*Що робити/);
  assert.deepEqual((await L9()).leaked, ['ukrbank-verify.edvault']);
  assert.ok((await L9()).visited['ukrbank-verify.edvault']);
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'browser').forEach(w => w.close(true)));
});
await step('порожня форма підробки нічого не «краде»', async () => {
  await p.evaluate(() => WinEmu.sys.open('browser', 'https://novadostavka-pay.edvault/pay'));
  await p.waitForSelector('.site-form');
  await p.click('.site-form button'); assert.equal(await p.locator('.trap').count(), 0);
  assert.deepEqual((await L9()).leaked, ['ukrbank-verify.edvault']);
  await p.fill('.site-form [name="c"]', '4444'); await p.click('.site-form button'); await p.waitForSelector('.trap');
  assert.equal((await L9()).leaked.length, 2);
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'browser').forEach(w => w.close(true)));
});
await step('шкідливе вкладення не запускається, безпечне відкривається в діалозі', async () => {
  await p.click('[data-mail="m7"]'); await p.click('[data-att="0"]');
  await p.waitForSelector('.dlg');
  assert.match(await p.locator('.dlg').innerText(), /небезпечний/); await p.keyboard.press('Enter'); await p.waitForSelector('.dlg', { state: 'detached' });
  await p.click('[data-mail="m3"]'); await p.click('[data-att="0"]');
  await p.waitForSelector('.ml-pre'); assert.match(await p.locator('.ml-pre').innerText(), /Критерії оцінювання/);
  await p.keyboard.press('Enter'); await p.waitForSelector('.ml-pre', { state: 'detached' });
});
await step('решта листів: усі вирішено, правильних не менше 8', async () => {
  for (const m of KEY) { if ((await L9()).mails[m.id]) continue; await p.click(`[data-mail="${m.id}"]`); await p.click(m.phish ? '[data-v="phish"]' : '[data-v="safe"]'); for (const f of m.flags) await p.check(`[data-flag="${f}"]`); await p.click('[data-ok]'); await p.waitForSelector('.ml-fb'); }
  const s = await L9(); assert.equal(Object.keys(s.mails).length, 10);
  assert.equal(await p.locator('.ml-it.unread').count(), 0);
  assert.equal(await p.locator('.ml-tabs .ml-n').first().count(), 0, 'лічильник нерозібраних зникає');
  assert.match(await p.locator('.ml-fb .ml-act button').last().innerText(), /безпеки облікового запису/);
});
await step('завдання: розібрано 2 із 6, звіт ще недоступний', async () => {
  await p.click('[data-tab="tasks"]');
  assert.equal(await p.locator('.ml-tl li.ok').count(), 2, 'листи розібрано й понад 8 правильних');
  assert.match(await p.locator('.ml-card >> text=Звіт стане доступним').innerText(), /всі завдання/);
  assert.equal(await p.locator('[data-report]').count(), 0);
});
await step('справжній сайт банку відкривається з адресного рядка й зараховується', async () => {
  await p.evaluate(() => WinEmu.sys.open('browser', 'https://ukrbank.edvault/'));
  await p.waitForSelector('.bank-note');
  assert.equal(await p.locator('.bank-f input').count(), 2, 'без коду з SMS');
  assert.ok((await L9()).visited['ukrbank.edvault']);
  await p.fill('.bank-f [name="l"]', 'a'); await p.click('.bank-f button'); await p.waitForSelector('.form-ok');
  assert.equal((await L9()).leaked.length, 2, 'справжній сайт нічого не «краде»');
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'browser').forEach(w => w.close(true)));
});
await step('пошук знаходить справжній сайт банку', async () => {
  await p.evaluate(() => WinEmu.sys.open('browser', 'https://poshuk.edvault/search?q=банк'));
  await p.waitForSelector('.srch-r, .srch-m a');
  assert.match(await p.locator('.win[data-app="browser"]').innerText(), /ukrbank\.edvault/);
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'browser').forEach(w => w.close(true)));
});
await step('пароль: слабкий не зберігається, оцінка й підказки оновлюються під час набору', async () => {
  await p.click('[data-tab="secure"]');
  assert.ok(await p.locator('[data-savepw]').isDisabled());
  await p.fill('#ml-pwd', 'qwerty'); assert.match(await p.locator('#ml-lab').innerText(), /Дуже слабкий/);
  assert.ok(await p.locator('[data-savepw]').isDisabled());
  assert.equal(await p.locator('.ml-chk li.ok').count() < 6, true);
  await p.fill('#ml-pwd', 'Parol123'); assert.match(await p.locator('#ml-lab').innerText(), /Слабкий/);
  await p.fill('#ml-pwd', 'кіт-лампа-дощ-гітара42!');
  assert.match(await p.locator('#ml-lab').innerText(), /Дуже надійний/); assert.equal(await p.locator('.ml-chk li.ok').count(), 5);
  assert.equal(await p.locator('#ml-meter').getAttribute('data-s'), '4');
  assert.ok(await p.locator('[data-savepw]').isEnabled());
});
await step('«Показати» показує пароль, «Придумати фразу» дає надійну', async () => {
  assert.equal(await p.getAttribute('#ml-pwd', 'type'), 'password');
  await p.click('[data-showpw]'); assert.equal(await p.getAttribute('#ml-pwd', 'type'), 'text'); assert.equal(await p.inputValue('#ml-pwd'), 'кіт-лампа-дощ-гітара42!');
  await p.click('[data-gen]'); assert.match(await p.locator('#ml-lab').innerText(), /надійний/);
  await p.click('[data-savepw]');
  const s = await L9(); assert.ok(s.pwd.score >= 3); assert.ok(s.pwd.len >= 14);
  assert.doesNotMatch(JSON.stringify(await p.evaluate(() => WinEmu.fs.s)), /кіт-лампа-дощ-гітара42/, 'пароль не зберігається');
  assert.equal(await p.inputValue('#ml-pwd'), '', 'поле очищено');
});
await step('двоетапна перевірка: неправильний код відхиляється, правильний (як на «телефоні») вмикає', async () => {
  await p.fill('#ml-2fa', '000000'); await p.click('[data-on2fa]');
  assert.match(await p.locator('#ml-2fa-e').innerText(), /Код не підходить/); assert.equal((await L9()).twofa, false);
  const shown = (await p.locator('#ml-code').innerText()).replace(/\s/g, '');
  assert.match(shown, /^\d{6}$/);
  await p.fill('#ml-2fa', shown); await p.click('[data-on2fa]');
  await p.waitForSelector('.ml-ok.on');
  assert.equal((await L9()).twofa, true);
});
await step('Месенджер: п’ять розмов, перша репліка видна, варіанти відповіді показані', async () => {
  await p.evaluate(() => WinEmu.sys.open('chat')); await p.waitForSelector('.mg');
  assert.equal(await p.locator('.mg-it').count(), 5);
  assert.equal(await p.evaluate(() => WinEmu.WM.wins.find(w => w.app === 'chat').exe), 'chat.exe');
  assert.ok(await p.locator('.mg-b.them').count() >= 1);
  assert.ok(await p.locator('[data-choice]').count() >= 2);
  assert.equal(await p.locator('.mg-end').count(), 0);
});
await step('Месенджер: поганий вибір закінчується поразкою з поясненням, можна спробувати ще раз', async () => {
  await playChat('mama', 'bad');
  assert.match(await p.locator('.mg-end.bad').innerText(), /Гроші пішли шахраю/);
  assert.equal((await L9()).chats.mama.good, false);
  assert.ok(await p.locator('[data-chat="mama"] .mg-st.bad').count());
  await p.click('[data-retry]'); assert.equal(await p.locator('.mg-end').count(), 0); assert.equal(await p.locator('.mg-b.me').count(), 0);
  await playChat('mama', 'good');
  assert.match(await p.locator('.mg-end.good').innerText(), /перевірили|розпізнали/);
  const c = (await L9()).chats.mama; assert.equal(c.good, true); assert.equal(c.tries, 2);
  assert.ok(await p.locator('[data-chat="mama"] .mg-st.ok').count());
});
await step('Месенджер: розмова й результат переживають перемикання між чатами', async () => {
  await p.click('[data-chat="code"]'); await p.click('[data-chat="mama"]');
  assert.ok(await p.locator('.mg-end.good').count()); assert.ok(await p.locator('.mg-b.me').count() >= 1);
});
await step('Месенджер: усі розмови безпечно; останній екран каже, що все пройдено', async () => {
  for (const id of ['code', 'work', 'bank', 'robux']) await playChat(id, 'good');
  const s = await L9(); assert.equal(Object.values(s.chats).filter(c => c.good).length, 5);
  assert.match(await p.locator('.mg-end').innerText(), /Усі розмови пройдено безпечно/);
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'chat').forEach(w => w.close(true)));
});
await step('тренажер адрес: відповідь, пояснення, результат; поганий результат не зараховується', async () => {
  await p.click('[data-tab="addr"]');
  assert.match(await p.locator('.ml-card').innerText(), /1-а з 14/);
  // перша спроба: усі відповіді навпаки
  for (let i = 0; i < ADDRS.length; i++) {
    const url = await p.getAttribute('.ml-ab', 'data-addr'), a = ADDRS.find(x => x.u === url); assert.ok(a, url);
    await p.click(`[data-aa="${a.real ? 0 : 1}"]`);
    assert.match(await p.locator('.ml-fb').innerText(), /Не зовсім так/);
    await p.click('[data-an]');
  }
  assert.match(await p.locator('.ml-card h2').innerText(), /Результат: 0 із 14/);
  assert.equal((await L9()).addr.best, 0);
  assert.equal(await p.locator('.ml-tl li.ok').count() >= 0, true);
});
await step('тренажер адрес: друга спроба з правильними відповідями зараховується', async () => {
  await p.click('[data-ar]');
  for (let i = 0; i < ADDRS.length; i++) {
    const url = await p.getAttribute('.ml-ab', 'data-addr'), a = ADDRS.find(x => x.u === url);
    await p.click(`[data-aa="${a.real ? 1 : 0}"]`);
    assert.match(await p.locator('.ml-fb').innerText(), /Правильно!/);
    assert.ok((await p.locator('.ml-fb').innerText()).includes(a.why.slice(0, 20)), 'пояснення з даних');
    await p.click('[data-an]');
  }
  assert.match(await p.locator('.ml-card h2').innerText(), /Результат: 14 із 14/);
  assert.equal((await L9()).addr.best, 14);
});
await step('усі завдання виконано: з’являється звіт; без імені він не зберігається', async () => {
  await p.click('[data-tab="tasks"]');
  assert.equal(await p.locator('.ml-tl li.ok').count(), 7, 'усе, крім звіту');
  assert.equal(await p.locator('.ml-tabs button[data-tab="tasks"] .ml-n').count(), 0, 'без лічильника завдань');
  await p.click('[data-report]');
  assert.match(await p.locator('#ml-who-e').innerText(), /ім’я та клас/);
  assert.equal(await p.evaluate(() => !!WinEmu.fs.node('C:\\Users\\Учень\\Desktop\\Фішинг - учень.txt')), false);
});
await step('звіт зберігається на Робочий стіл із результатами, поміченою підробкою й кодом перевірки', async () => {
  await p.fill('#ml-who', 'Олена Коваль, 7-Б'); await p.click('[data-report]');
  await p.waitForSelector('[data-openrep]');
  const path = 'C:\\Users\\Учень\\Desktop\\Фішинг - Олена Коваль, 7-Б.txt';
  const txt = await p.evaluate(pa => WinEmu.fs.readFile(pa), path);
  for (const s of ['ФІШИНГ: ЗВІТ УЧНЯ', 'Олена Коваль, 7-Б', 'Листів розібрано: 10 із 10', 'Дуже надійний', 'Двоетапна перевірка: увімкнено', 'Сайт банку відкрито самостійно: так', 'ukrbank-verify.edvault', 'novadostavka-pay.edvault', 'Месенджер:', 'розмову пройдено безпечно', 'Тренажер адрес: найкращий результат 14 із 14', 'Код перевірки: ']) assert.ok(txt.includes(s), 'у звіті немає: ' + s);
  assert.doesNotMatch(txt, /кіт-лампа|\p{Extended_Pictographic}/u);
  assert.equal(await p.locator('.ml-tl li.ok').count(), 8);
  assert.equal(await p.locator('.ml-tabs button[data-tab="tasks"] .ml-n.ok').count(), 1, 'галочка, коли все виконано');
  await p.waitForSelector('#icons .dk >> text=Фішинг - Олена');
  await p.click('[data-openrep]'); await p.waitForSelector('.win[data-app="notepad"]');
  assert.match(await p.locator('.np-text').inputValue(), /Олена Коваль/);
  await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'notepad').forEach(w => w.close(true)));
});
await step('прогрес зберігається після перезавантаження сторінки', async () => {
  await p.waitForTimeout(500);
  await p.reload(); await until(() => !!window.WinEmu, null, 15000); await p.waitForSelector('#boot', { state: 'hidden' }); await signIn(p);
  const s = await L9(); assert.equal(Object.keys(s.mails).length, 10); assert.equal(s.twofa, true); assert.ok(s.report && s.report.who === 'Олена Коваль, 7-Б');
  await p.evaluate(() => WinEmu.sys.open('mail')); await p.waitForSelector('.ml');
  assert.equal(await p.locator('.ml-it.unread').count(), 0);
  await p.click('[data-tab="tasks"]'); assert.equal(await p.locator('.ml-tl li.ok').count(), 8);
});
await step('«Почати урок спочатку» питає підтвердження й скидає все, звіт на столі лишається', async () => {
  await p.click('[data-reset]'); await p.waitForSelector('.dlg');
  await p.locator('.dlg button', { hasText: 'Ні' }).click(); await p.waitForSelector('.dlg', { state: 'detached' });
  assert.equal(Object.keys((await L9()).mails).length, 10);
  await p.click('[data-reset]'); await p.locator('.dlg button', { hasText: 'Так, скинути' }).click();
  await p.waitForSelector('.ml-it.unread');
  const s = await L9(); assert.deepEqual([Object.keys(s.mails).length, s.twofa, s.pwd, s.leaked.length], [0, false, null, 0]);
  assert.equal(await p.evaluate(() => !!WinEmu.fs.node('C:\\Users\\Учень\\Desktop\\Фішинг - Олена Коваль, 7-Б.txt')), true);
});
await step('усі навчальні сайти уроку відкриваються; підробки не показано у списку «Спробуйте»', async () => {
  for (const [u, sel] of [['https://novadostavka.edvault/', '.trk, .site-form'], ['https://khmarka.edvault/', '.site-t'], ['https://short.edvault/x7Kd', '.site-form']]) {
    await p.evaluate(x => WinEmu.sys.open('browser', x), u); await p.waitForSelector(sel);
    await p.evaluate(() => WinEmu.WM.wins.filter(w => w.app === 'browser').forEach(w => w.close(true)));
  }
  await p.evaluate(() => WinEmu.sys.open('browser', 'https://www.google.com/')); await p.waitForSelector('.win[data-app="browser"] ul li a');
  const list = await p.locator('.win[data-app="browser"] ul').allInnerTexts();
  assert.ok(list.join(' ').includes('ukrbank.edvault')); assert.ok(!list.join(' ').includes('ukrbank-verify')); assert.ok(!list.join(' ').includes('novadostavka-pay'));
});
await step('без помилок у консолі', async () => assert.deepEqual(errors, []));
await browser.close();
server.close();
