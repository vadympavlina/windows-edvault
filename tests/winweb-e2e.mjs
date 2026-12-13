// Сторонні відповіді підмінено локально, щоб тести працювали без інтернету.
import assert from 'node:assert/strict';
import { startServer, launch, newPage, signIn, step } from './_harness.mjs';
const server = await startServer(), b = await launch(), errors = [];
try {
  const ctx = await b.newContext({viewport:{width:1280,height:800}});
  const requests = [];
  await ctx.route('https://**/*', r => {
    requests.push(r.request().url());
    return r.fulfill({contentType:'text/html; charset=utf-8',body:'<h1>Тестова сторінка</h1>'});
  });
  const p = await newPage(ctx, errors);
  p.setDefaultTimeout(5000);
  await p.goto(server.url);
  await signIn(p);
  await p.click('.tb-app[data-app=browser]');
  const go = async value => {
    await p.fill('.bw-in',value);
    await p.press('.bw-in','Enter');
    await p.waitForFunction(()=>!WinEmu.WM.active().browser.active().loading);
  };
  const toggle = async () => {
    await p.click('.edge-profile');
    await p.click('.mdl .primary');
  };
  await step('нова вкладка на малому екрані, навчальний пошук і Bing',async () => {
    await p.setViewportSize({width:720,height:540});
    await p.waitForSelector('.edge-home');
    assert.ok(await p.locator('.bw-page').evaluate(e=>e.scrollWidth <= e.clientWidth + 1));
    await p.fill('.nt-search input','робот');
    await p.press('.nt-search input','Enter');
    await p.waitForSelector('.web-bing');
    assert.equal(requests.length,0);
    const [popup] = await Promise.all([ctx.waitForEvent('page'),p.click('.web-bing')]);
    await popup.waitForLoadState();
    assert.equal(new URL(popup.url()).searchParams.get('q'),'робот');
    await popup.close();
    await p.setViewportSize({width:1280,height:800});
    await p.click('[data-b=home]');
  });
  const link = 'https://example.org/demo?x=2&y=3';
  await step('посилання, ізоляція, історія й закладки', async () => {
    await go(link);
    assert.equal(await p.frameLocator('.web-frame iframe').locator('h1').innerText(),'Тестова сторінка');
    assert.equal(await p.getAttribute('iframe','sandbox'),'allow-scripts allow-forms');
    await p.click('.bw-star');
    await p.click('.mdl .primary');
    assert.deepEqual(await p.evaluate(()=>{const s=WinEmu.fs.s.browser;return [s.history[0].url,s.bookmarks.at(-1).url]}),[link,link]);
    await p.click('[data-b=back]');
    await p.waitForSelector('.edge-home');
    await p.click('[data-b=fwd]');
    await p.waitForSelector('iframe');
    assert.equal(await p.getAttribute('iframe','src'),link);
  });
  await step('зовнішня вкладка відкривається за кліком без доступу до емулятора',async ()=>{
    await p.click('.bw-new');
    await go('google.com');
    assert.equal(await p.locator('.web-gate iframe').count(),0);
    const [popup] = await Promise.all([ctx.waitForEvent('page'),p.click('.web-gate .web-out')]);
    await popup.waitForLoadState();
    assert.equal(popup.url(),'https://google.com/');
    assert.equal(await popup.evaluate(()=>window.opener),null);
    await popup.close();
  });
  await step('вимкнення інтернету зупиняє всі вкладки та зберігається',async ()=>{
    await toggle();
    assert.equal(await p.locator('iframe').count(),0);
    const n=requests.length;
    await go(link);
    await go('shkola.edvault');
    await p.waitForSelector('.site');
    await p.reload(); await signIn(p); await p.click('.tb-app[data-app=browser]');
    await p.waitForSelector('.edge-profile.offline');
    await go(link);
    assert.equal(requests.length,n);
    await toggle();
    await go('192.168.1.1');
    await go('nosuchsite-zzz.edvault');
    assert.equal(requests.length,n);
    assert.deepEqual(errors,[]);
  });
} finally { await b.close();server.close(); }
