// Браузерна перевірка «хмарної папки»: майстер із 5 кроків, перевірка полів, значок на папці,
// автосинхронізація, ручний режим, вкладка «Хмара» у властивостях, вимкнення.
//   node tests/wincloud-e2e.mjs
import assert from 'node:assert/strict';
import { startServer, launch, newPage, step, signIn } from './_harness.mjs';

const server = await startServer();
const browser = await launch();
const errors = [];
const p = await newPage(await browser.newContext({ viewport: { width: 1366, height: 820 } }), errors);
await p.goto(server.url + '/');
const H = 'C:\\Users\\Учень', D = H + '\\Documents\\Мої фото';
const until = async (fn, ms = 8000) => { const t = Date.now(); for (;;) { if (await p.evaluate(fn)) return; if (Date.now() - t > ms) throw new Error('не дочекалися: ' + fn); await p.waitForTimeout(60); } };
await until(() => !!window.WinEmu, 15000);
await p.waitForSelector('#boot', { state: 'hidden' }); await signIn(p);
const cloud = () => p.evaluate(() => JSON.parse(JSON.stringify(Object.values(WinEmu.fs.s.cloud || {})[0] || null)));
await p.evaluate(([h, d]) => { const f = WinEmu.fs; f.mkdir(d + '\\Екскурсія'); f.writeFile(d + '\\Екскурсія\\пляж.txt', 'abc'.repeat(900)); f.writeFile(d + '\\Паспорт_скан.txt', 'секрет'); f.writeFile(d + '\\клас.txt', 'x'.repeat(5000)); WinEmu.open('explorer', h + '\\Documents'); }, [H, D]);
await p.waitForSelector('.win.active .it');

await step('меню папки містить «Зробити хмарною папкою», майстер відкривається', async () => {
  await p.locator('.win.active .it', { hasText: 'Мої фото' }).click({ button: 'right' });
  await p.click('.cm >> text=Зробити хмарною папкою');
  await p.waitForSelector('.cw');
  assert.equal(await p.locator('.cw-rail li').count(), 5);
});
await step('крок 1: порожні поля, слабкий і різні паролі дають помилки', async () => {
  await p.click('[data-next]');
  assert.ok(await p.locator('.cw-e').count() >= 2);
  await p.fill('#cw-name', 'Фото класу 7-Б'); await p.fill('#cw-account', 'uchen@edvault.online'); await p.fill('#cw-pwd', 'Qwerty123!'); await p.fill('#cw-pwd2', 'Інший123!');
  await p.click('[data-next]'); assert.match(await p.locator('.cw-e').innerText(), /не збігаються/);
  await p.fill('#cw-pwd2', 'Qwerty123!'); await p.click('[data-next]');
  await p.waitForSelector('.cw-tree');
});
await step('крок 2: попередження про особисті дані, зняття галочки з папки й порожній вибір', async () => {
  assert.match(await p.locator('.cw-w').innerText(), /особисті дані/);
  await p.locator('[data-file="клас.txt"]').uncheck();
  assert.match(await p.locator('.cw-sum').innerText(), /Обрано файлів: 2 із 3/);
  await p.locator('[data-dir="Екскурсія"]').uncheck(); await p.locator('[data-file="Паспорт_скан.txt"]').uncheck();
  await p.click('[data-next]'); assert.match(await p.locator('.cw-e').innerText(), /хоча б один файл/);
  await p.locator('[data-file="клас.txt"]').check(); await p.locator('[data-dir="Екскурсія"]').check(); await p.locator('[data-file="Паспорт_скан.txt"]').check();
  await p.click('[data-next]');
});
await step('крок 3: режим синхронізації', async () => {
  assert.equal(await p.locator('input[name=mode]').count(), 3);
  await p.click('[data-next]');
});
await step('крок 4: учасники з перевіркою пошти й дублів, посилання з терміном і паролем', async () => {
  await p.fill('#cw-mem', 'неправильно'); await p.click('[data-addm]'); assert.match(await p.locator('.cw-e').innerText(), /name@example/);
  await p.fill('#cw-mem', 'anna@school.edvault'); await p.click('[data-addm]');
  await p.fill('#cw-mem', 'anna@school.edvault'); await p.click('[data-addm]'); assert.match(await p.locator('.cw-e').innerText(), /уже доданий/);
  await p.fill('#cw-mem', 'petro@school.edvault'); await p.selectOption('#cw-role', 'edit'); await p.click('[data-addm]');
  assert.equal(await p.locator('.cw-ml li').count(), 2);
  await p.check('[data-lk="pass"]'); await p.click('[data-next]'); assert.match(await p.locator('.cw-e').innerText(), /щонайменше 4/);
  await p.fill('#cw-linkPw', 'abcd'); await p.click('[data-next]');
});
await step('крок 5: ризики видно, без підтвердження хмару не створити', async () => {
  const t = await p.locator('.cw-rk').innerText();
  assert.match(t, /особисті дані/); assert.match(t, /petro/);
  await p.click('[data-next]'); assert.match(await p.locator('.cw-e').innerText(), /Підтвердьте/);
  await p.check('[data-ok]'); await p.click('[data-next]');
});
await step('завантаження, готова хмара, значок на папці', async () => {
  await p.waitForSelector('.cw-ok', { timeout: 10000 });
  const c = await cloud();
  assert.equal(Object.keys(c.map).length, 3); assert.equal(c.mode, 'two'); assert.equal(c.members.length, 2); assert.ok(c.link.pass);
  assert.equal(JSON.stringify(c).includes('Qwerty123'), false, 'пароль не зберігається');
  await p.click('.cw-fin .primary');
  assert.equal(await p.locator('.win.active .it', { hasText: 'Мої фото' }).locator('circle[fill="#107c10"]').count(), 1);
});
await step('автосинхронізація: новий файл з’являється в хмарі', async () => {
  await p.evaluate(d => WinEmu.fs.writeFile(d + '\\новий.txt', 'тест'), D);
  await until(() => Object.values(WinEmu.fs.s.cloud)[0].syncing === true, 4000);
  await until(() => { const c = Object.values(WinEmu.fs.s.cloud)[0]; return !c.syncing && Object.keys(c.map).length === 4; }, 8000);
});
await step('вкладка «Хмара» у властивостях і журнал', async () => {
  await p.evaluate(d => WinEmu.sys.props(d), D);
  await p.click('.fprops [data-tab="cloud"]');
  const t = await p.locator('.cw-tab').innerText();
  assert.match(t, /Синхронізовано/); assert.match(t, /anna \(Перегляд\), petro \(Редагування\)/); assert.match(t, /Створено хмару/);
  await p.click('.fprops .btn >> text=Скасувати');
});
await step('ручний режим: зміна дає помаранчевий значок, «Синхронізувати зараз» його прибирає', async () => {
  await p.evaluate(() => { Object.values(WinEmu.fs.s.cloud)[0].mode = 'manual'; });
  await p.evaluate(d => WinEmu.fs.writeFile(d + '\\ще.txt', 'ще'), D);
  await until(() => Object.values(WinEmu.fs.s.cloud)[0].pending === true, 4000);
  assert.equal(await p.locator('.win.active .it', { hasText: 'Мої фото' }).locator('circle[fill="#c4720a"]').count(), 1);
  await p.locator('.win.active .it', { hasText: 'Мої фото' }).click({ button: 'right' });
  await p.click('.cm >> text=Хмара: синхронізувати зараз');
  await until(() => { const c = Object.values(WinEmu.fs.s.cloud)[0]; return !c.syncing && !c.pending && Object.keys(c.map).length === 5; }, 8000);
});
await step('зміна доступу й вимкнення хмари', async () => {
  await p.locator('.win.active .it', { hasText: 'Мої фото' }).click({ button: 'right' });
  await p.click('.cm >> text=Хмара: доступ і учасники');
  await p.locator('[data-del="1"]').click(); await p.uncheck('[data-lk="on"]'); await p.click('[data-next]');
  const c = await cloud(); assert.equal(c.members.length, 1); assert.equal(c.link.on, false);
  await p.locator('.win.active .it', { hasText: 'Мої фото' }).click({ button: 'right' });
  await p.click('.cm >> text=Вимкнути хмару'); await p.click('.dlg .btn.primary');
  assert.equal(await cloud(), null);
});
await step('після перезавантаження хмара зберігається', async () => {
  await p.locator('.win.active .it', { hasText: 'Мої фото' }).click({ button: 'right' });
  await p.click('.cm >> text=Зробити хмарною папкою');
  await p.fill('#cw-name', 'Тест'); await p.fill('#cw-account', 'a@b.cc'); await p.fill('#cw-pwd', '12345678'); await p.fill('#cw-pwd2', '12345678');
  for (let i = 0; i < 4; i++) await p.click('[data-next]');
  await p.check('[data-ok]'); await p.click('[data-next]'); await p.waitForSelector('.cw-ok', { timeout: 10000 }); await p.click('.cw-fin .primary');
  await p.waitForTimeout(500);
  await p.reload(); await until(() => !!window.WinEmu && !!WinEmu.fs, 10000);
  assert.equal((await cloud())?.name, 'Тест');
});
assert.deepEqual(errors, []);
await browser.close(); server.close?.();
