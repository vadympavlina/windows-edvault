// «Фішинг»: дані листів, ознаки, перевірка пароля, одноразові коди, завдання й звіт.
//   node --test tests/winphish.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../windowsemu/js/phish.js';

test('листи: 10 штук, унікальні id, 6 фішингових і 4 безпечних, ознаки існують', () => {
  assert.equal(P.MAILS.length, 10);
  assert.equal(new Set(P.MAILS.map(m => m.id)).size, 10);
  assert.equal(P.MAILS.filter(m => m.phish).length, 6);
  for (const m of P.MAILS) {
    assert.ok(m.from && m.addr.includes('@') && m.subj && m.body.length && m.why, m.id);
    for (const k of m.flags) assert.ok(P.FLAG[k], `${m.id}: невідома ознака ${k}`);
    assert.equal(m.flags.length > 0, m.phish, `${m.id}: безпечні листи без ознак, фішингові з ознаками`);
  }
  assert.equal(P.FLAGS.length, 10);
});
test('кожне посилання з листа веде на сайт, який є в навчальній мережі; двійники позначені як підробка', async () => {
  // sites.js залежить від DOM, тому читаємо перелік сайтів із тексту файлу
  const src = (await import('node:fs')).readFileSync(new URL('../windowsemu/js/sites.js', import.meta.url), 'utf8');
  const EDU_SITES = Object.fromEntries([...src.matchAll(/^\s+'([a-z0-9.-]+\.edvault)': \{([^}]*)\}/gm)].map(m => [m[1], { fake: /fake: true/.test(m[2]), danger: /danger: true/.test(m[2]) }]));
  const urls = P.MAILS.flatMap(m => [...m.body.join(' ').matchAll(/data-url="https?:\/\/([^/"]+)/g)].map(x => [m, x[1]]));
  assert.ok(urls.length >= 8);
  for (const [m, host] of urls) {
    if (host === 'edvault.online') continue;
    assert.ok(EDU_SITES[host], `${m.id}: сайту ${host} немає в EDU_SITES`);
    if (m.phish) assert.ok(EDU_SITES[host].fake || EDU_SITES[host].danger, `${m.id}: фішингове посилання має вести на підробку (${host})`);
    else assert.ok(!EDU_SITES[host].fake && !EDU_SITES[host].danger, `${m.id}: безпечний лист веде на підробку (${host})`);
  }
  // у фішингових листах сайт посилання відрізняється від домену відправника (або відправник чужий)
  for (const m of P.MAILS.filter(x => x.phish && x.id !== 'm10')) { const dom = m.addr.split('@')[1]; assert.ok(urls.some(u => u[0] === m && u[1] !== dom) || m.flags.includes('sender'), m.id); }
});
test('тексти без емодзі й без зайвих символів', () => {
  const all = JSON.stringify([P.MAILS, P.FLAGS]);
  assert.doesNotMatch(all, /\p{Extended_Pictographic}/u);
});
test('підсумок за відповідями', () => {
  const st = P.blank(); assert.deepEqual([P.score(st).done, P.score(st).correct], [0, 0]);
  for (const m of P.MAILS) st.mails[m.id] = { phish: m.phish, flags: m.flags.slice(0, 1) };
  let s = P.score(st); assert.deepEqual([s.done, s.correct], [10, 10]);
  st.mails.m1 = { phish: true, flags: ['link'] }; s = P.score(st); assert.equal(s.correct, 9); assert.deepEqual(s.rows[0].extra, ['link']);
  st.mails.m2 = { phish: true, flags: ['sender', 'bait'] }; s = P.score(st); assert.deepEqual(s.rows[1].found, ['sender']); assert.deepEqual(s.rows[1].extra, ['bait']); assert.ok(s.rows[1].missed.includes('urgency'));
});
test('пароль: слабкі, поширені, з іменем і надійні', () => {
  const R = (p, n) => P.rate(p, n || []);
  assert.equal(R('').score, 0);
  assert.equal(R('qwerty').score, 0);
  assert.ok(R('Parol123').score <= 1, 'поширене слово');
  assert.ok(R('12345678').score <= 1, 'послідовність цифр');
  assert.ok(R('Олексій2012!!ААВ', ['Олексій']).score <= 1, 'містить ім’я');
  assert.ok(R('aaaaaaaaaaaa').score <= 1, 'один символ підряд');
  assert.ok(R('кіт-лампа-дощ-гітара42!').ok);
  assert.ok(R('xK9#mP2$vL7@qR4!').ok);
  assert.equal(R('abcdefgh').ok, false);
  assert.ok(R('Strong#Pass-2026x').checks.every(c => c.ok));
  for (let i = 0; i < 20; i++) assert.ok(R(P.passphrase()).ok, 'згенерована фраза має бути надійною');
});
test('одноразові коди: шість цифр, змінюються з кроком 30 с, сусідній крок приймається', () => {
  const t = 1_700_000_000_000;
  assert.match(P.totp('s', t), /^\d{6}$/);
  assert.equal(P.totp('s', t), P.totp('s', t + 1000));
  assert.notEqual(P.totp('s', t), P.totp('s', t + 31_000));
  assert.notEqual(P.totp('s', t), P.totp('other', t));
  assert.ok(P.totpOk('s', P.totp('s', t), t));
  assert.ok(P.totpOk('s', P.totp('s', t - 30_000), t), 'попередній код ще чинний');
  assert.ok(!P.totpOk('s', P.totp('s', t - 90_000), t));
  assert.ok(!P.totpOk('s', '12345', t) && !P.totpOk('s', 'abcdef', t));
});
test('завдання й звіт', () => {
  const st = P.blank();
  assert.deepEqual(P.tasks(st).map(t => t.ok), Array(8).fill(false));
  assert.equal(P.readyForReport(st), false);
  for (const m of P.MAILS) st.mails[m.id] = { phish: m.phish, flags: m.flags };
  st.visited['ukrbank.edvault'] = 1; st.pwd = { score: 4, label: 'Дуже надійний', len: 20 }; st.twofa = true;
  assert.deepEqual(P.tasks(st).map(t => t.ok), [true, true, true, true, true, false, false, false]);
  for (const id of ['mama', 'code', 'work', 'bank', 'robux']) st.chats[id] = { good: true, tries: 1 };
  st.addr = { best: 14 };
  assert.ok(P.readyForReport(st));
  const r = P.buildReport(st, 'Олена Коваль, 7-Б', new Date(2026, 11, 3, 10, 5));
  for (const s of ['ФІШИНГ: ЗВІТ УЧНЯ', 'Олена Коваль, 7-Б', '03.12.2026', 'Визначено правильно: 10 із 10', 'двоетапна перевірка: увімкнено'.replace('д', 'Д'), 'Код перевірки: ', 'Дані введено на підробленому сайті: ні', 'Месенджер:', 'Тренажер адрес: найкращий результат 14 із 14']) assert.ok(r.includes(s), s);
  assert.doesNotMatch(r, /кіт-лампа/, 'сам пароль у звіт не потрапляє');
  st.leaked = ['ukrbank-verify.edvault'];
  assert.match(P.buildReport(st, 'Олена', new Date()), /підробленому сайті: так \(ukrbank-verify\.edvault\)/);
  // код перевірки залежить від результатів
  const a = /Код перевірки: (\S+)/.exec(P.buildReport(st, 'Олена', new Date()))[1];
  st.leaked = []; const b = /Код перевірки: (\S+)/.exec(P.buildReport(st, 'Олена', new Date()))[1];
  assert.notEqual(a, b);
});
test('месенджер: усі розмови мають шлях до добра й до поразки, переходи ведуть до існуючих вузлів', async () => {
  const { CHATS, checkChat } = await import('../windowsemu/js/phishchat.js');
  assert.equal(CHATS.length, 5);
  for (const c of CHATS) assert.deepEqual(checkChat(c), [], c.id);
  assert.doesNotMatch(JSON.stringify(CHATS), /\p{Extended_Pictographic}/u);
});
test('тренажер адрес: 14 адрес, є справжні й підробки, пояснення до кожної', async () => {
  const { ADDRS, addrOk } = await import('../windowsemu/js/phishchat.js');
  assert.equal(ADDRS.length, 14); assert.equal(new Set(ADDRS.map(a => a.u)).size, 14);
  assert.ok(ADDRS.filter(a => a.real).length >= 5 && ADDRS.filter(a => !a.real).length >= 5);
  for (const a of ADDRS) { assert.match(a.u, /^https?:\/\//); assert.ok(a.why.length > 20); assert.ok(addrOk(a, a.real) && !addrOk(a, !a.real)); }
  assert.equal(P.ADDR_PASS, 11);
});
test('завдання: вісім, звіт останній і стає доступним лише після решти', () => {
  const st = P.blank(); assert.equal(P.tasks(st).length, 8); assert.equal(P.tasks(st).at(-1).k, 't8');
  for (const m of P.MAILS) st.mails[m.id] = { phish: m.phish, flags: m.flags };
  st.visited['ukrbank.edvault'] = 1; st.pwd = { score: 3, label: 'Надійний', len: 14 }; st.twofa = true;
  assert.equal(P.readyForReport(st), false, 'месенджер і тренажер ще не пройдено');
  for (const id of ['mama', 'code', 'work', 'bank', 'robux']) st.chats[id] = { good: true, tries: 1 };
  assert.equal(P.readyForReport(st), false); st.addr = { best: 10 }; assert.equal(P.readyForReport(st), false);
  st.addr = { best: 11 }; assert.equal(P.readyForReport(st), true);
});
test('стан уроку зберігається в fs.s і не ламається від сміття', () => {
  const fs = { s: {}, emit() { this.n = (this.n || 0) + 1; } };
  const st = P.stateOf(fs); assert.deepEqual(Object.keys(st).sort(), Object.keys(P.blank()).sort());
  st.twofa = true; P.saveState(fs, st); assert.equal(P.stateOf(fs).twofa, true); assert.equal(fs.n, 1);
  fs.s.lessons = 'сміття'; assert.equal(P.stateOf(fs).twofa, false);
  fs.s.lessons = { l9: 5 }; assert.equal(P.stateOf(fs).twofa, false);
});
