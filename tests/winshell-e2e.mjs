import assert from 'node:assert/strict';
import { startServer, launch, newPage, step, signIn } from './_harness.mjs';

const server = await startServer(), browser = await launch(), errors = [];
try {
  const ctx = await browser.newContext({ viewport: {width:1280,height:720} });
  const p = await newPage(ctx, errors);
  p.setDefaultTimeout(5500);
  await p.addInitScript(() => Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
  await p.goto(server.url + '/');
  await signIn(p);
  await step('автовибір ощадного режиму на двох логічних ядрах', async () => {
    assert.equal(await p.getAttribute('html','data-lite'),'true');
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#start')).backdropFilter),'none');
  });
  await step('вкладки зберігають папки, працює закриття активної вкладки', async () => {
    await p.dblclick('#icons .dk[data-key="::pc"]');
    await p.locator('.tile', {hasText:'Документи'}).dblclick();
    await p.click('.tab-add');
    assert.equal(await p.innerText('.win-name'),'Цей ПК');
    await p.click('[data-folder="0"] .tab-pick');
    assert.equal(await p.innerText('.win-name'),'Документи');
    await p.click('.current .tab-remove');
    assert.equal(await p.innerText('.win-name'),'Цей ПК');
  });
  await step('прев’ю повертає згорнутий Провідник', async () => {
    await p.click('.wb[data-act=min]');
    await p.hover('.tb-app[data-app=explorer]');
    await p.click('.task-peek button');
    await p.waitForSelector('.win.active .ex');
  });
  await step('персоналізація зберігається після перезапуску',async () => {
    await p.click('#icons',{button:'right',position:{x:1200,y:600}});
    await p.getByText('Персоналізація',{exact:true}).first().click();
    const tiles = p.locator('.wall-gallery button');
    await tiles.first().waitFor();
    assert.equal(await tiles.count(),9);
    await p.locator('.wall-gallery img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    for (const key of await tiles.evaluateAll(items => items.map(item => item.dataset.value))) {
      await p.click('[data-pref=wallpaper][data-value=' + key + ']');
      assert.equal(await p.getAttribute('html','data-wallpaper'),key);
      await p.locator('#desk').evaluate(async (desk, id) => {
        const image = new Image();
        image.src = getComputedStyle(desk).backgroundImage.slice(5,-2);
        if (!image.src.endsWith('/' + id + '.jpg')) throw Error(image.src);
        await image.decode();
      }, key);
    }
    for (const value of ['dark','lake','teal','lite']) await p.click(`[data-value="${value}"]`);
    await p.reload();
    await signIn(p);
    const info = await p.evaluate(()=>({...document.documentElement.dataset,blur:getComputedStyle(document.querySelector('#taskbar')).backdropFilter}));
    assert.equal(info.theme,'dark');
    assert.equal(info.wallpaper,'lake');
    assert.equal(info.accent,'teal');
    assert.equal(info.blur,'none');
    assert.deepEqual(errors,[]);
  });
} finally { await browser.close();server.close(); }
