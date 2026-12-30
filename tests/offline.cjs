const assert = require('node:assert/strict')
const { webkit, chromium } = require('playwright')
const http = require('node:http')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
// Serve built files under the same path as Pages. Stop the server, including open connections.
const server = http.createServer((req, res) => {
  const file = new URL(req.url, 'http://127.0.0.1').pathname.slice('/rig-note/'.length) || 'index.html'
  if (
    ![
      'index.html', 'mark.svg', 'sw.js', 'app.js', 'style.css', 'diagram.js', 'rig.js', 'notes.js',
      'dit-lab.svg', 'dit-chrome.css', 'dit-theme.js',
    ].includes(file)
  )
    return res.writeHead(404).end()
  const mime = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html' }
  res.writeHead(200, { 'Content-Type': mime[file.split('.').at(-1)], 'Cache-Control': 'no-store' })
  res.end(fs.readFileSync('dist/' + file))
})
const start = (port) => new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
const stop = () =>
  new Promise((resolve) => {
    server.close(resolve)
    server.closeAllConnections()
  })

async function repeatTrial(page, url, c) {
  const small = c === '420'
  const fill = (k, v) => page.fill('#f-' + k, v)
  const pick = (k, v) => page.selectOption('#f-' + k, v)
  const save = async () => {
    await page.click('#log .primary')
    await page.waitForSelector('#logs article')
  }
  const copyFirst = async () => {
    await page.locator('[data-action=copy]').last().click()
    await page.waitForSelector('#previous')
  }
  const pair = async () => [await page.inputValue('#a'), await page.inputValue('#b')]
  const conditions = async () => {
    await fill('method', '艇尾の上端')
    await fill('wind', small ? '7' : '12')
    await pick('sea', '小波')
    await fill('partner', '青艇・上り')
  }
  await page.goto(url + '?boat=' + c + '#measure')
  await conditions()
  await fill('rake', small ? '6100' : '6690')
  await fill('port', '28')
  await fill('star', '28.5')
  await fill('gauge', 'A')
  await fill('wire', '2.5 mm 1×7')
  await pick('speed', '同じ')
  await save()
  await copyFirst()
  for (const k of ['port', 'star', 'rake', 'speed', 'gauge', 'wind', 'partner'])
    assert.equal(await page.inputValue('#f-' + k), '')
  await conditions()
  if (small) await fill('wind', '11')
  else {
    await pick('sea', 'うねり')
    await fill('partner', '白艇・上り')
  }
  await pick('focus', 'rake')
  await fill('rake', small ? '6075' : '6730')
  await fill('gauge', 'B')
  await fill('wire', '2.5 mm 1×7')
  await fill(small ? 'port' : 'star', '32')
  await page.reload()
  await page.waitForSelector('#previous')
  assert.equal(await page.inputValue(small ? '#f-star' : '#f-port'), '')
  await pick('speed', '速い')
  await save()
  const original = await page.innerText('#table')
  // A third outing with the same reference but the opposite rake change.
  await copyFirst()
  await page.click('#reuseGauge')
  await conditions()
  await fill('rake', small ? '6115' : '6670')
  await fill('port', '28.5')
  await pick('speed', '遅い')
  await save()
  assert.deepEqual(await pair(), ['2', '0'])
  assert.match(await page.innerText('#table'), /\+0.5/)
  await page.selectOption('#b', '1')
  await page.reload()
  await page.waitForSelector('#table table')
  assert.deepEqual(await pair(), ['2', '1'])
  assert.equal(await page.innerText('#table'), original)
  const summary = await page.innerText('.observations')
  assert.match(summary, small ? /レーキ −25 mm/ : /レーキ \+40 mm/)
  assert.match(summary, small ? /比較外.*左舷.*ゲージ/ : /比較外.*右舷.*ゲージ/)
  assert.match(summary, small ? /片方のみ.*右舷/ : /片方のみ.*左舷/)
  assert.match(summary, small ? /風速.*7 → 11 kt/ : /海面.*並走艇・コース.*違/)
  assert.match(summary, /レーキだけの効果とは言えません/)
  assert.match(summary, /各回の並走艇/)
  const row = (name) => page.locator('#table tr').filter({ hasText: name }).locator('td').allTextContents()
  assert.deepEqual(await row(small ? '左舷' : '右舷'), [small ? '28' : '28.5', '32', '条件違い'])
  assert.deepEqual(await row(small ? '右舷' : '左舷'), [small ? '28.5' : '28', '—', '—'])
  assert.deepEqual(await row('艇速'), ['同じ', '速い', ''])
  const [setup, sailing] = await page.locator('#table tbody').allInnerTexts()
  assert.match(setup, /設定・実測.*前 #1.*後 #2/)
  assert.doesNotMatch(setup, /風速|並走艇/)
  assert.match(sailing, /風速[\s\S]*並走艇・コース[\s\S]*艇速/)
  assert.doesNotMatch(sailing, /レーキ|目盛/)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await page.locator('[data-action=edit]').nth(1).click()
  await pick('angle', '高い')
  await save()
  assert.deepEqual(await pair(), ['2', '1'])
  assert.deepEqual(await row('上り角度'), ['—', '高い', ''])
  // Saving another run must take precedence over the manually chosen comparison.
  await copyFirst()
  await conditions()
  await page.click('#reuseGauge')
  await fill('port', '28')
  await fill('star', '28.5')
  await pick('speed', '同じ')
  await fill('rake', small ? '6095' : '6695')
  await save()
  assert.deepEqual(await pair(), ['3', '0'])
  assert.equal(await page.locator('.observations .caution').count(), 0)
  assert.doesNotMatch(await page.innerText('.observations'), /比較外|片方のみ/)
  await page.selectOption('#b', '2')
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('[data-action=delete]').nth(2).click()
  assert.deepEqual(await pair(), ['2', '0'])
  assert.match(await page.innerText('.observations'), small ? /−5 mm/ : /\+5 mm/)
}

// A reload in one tab doesn't exercise restoring the app after quitting the browser.
async function coldStart(port, url) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rig-note-offline-'))
  const open = () => engine.launchPersistentContext(dir, { timeout: 120000, colorScheme: 'light' })
  const { newBoat, blank, archive } = await import('../rig.js')
  const boats = [newBoat('420', 'Test A'), newBoat('470', 'Test B')]
  const a = { ...blank('470'), id: crypto.randomUUID(), rake: '6740' }
  const b = { ...a, id: crypto.randomUUID(), source: a.id, rake: '6725' }
  boats[1].logs = [{ ...b, id: crypto.randomUUID(), rake: '6760' }, b, a]
  boats[1].draft = { ...blank('470'), source: b.id, star: '0', wind: '0' }
  const address = url + '?boat=470#history'
  let ctx
  try {
    await start(port)
    ctx = await open()
    const p = await ctx.newPage()
    await p.addInitScript((data) => localStorage.setItem('rig-note.v1', data), archive(boats, boats[1].id))
    await p.goto(address, { timeout: 60000 })
    await p.waitForFunction(() => document.querySelector('#connection')?.textContent.includes('準備完了'))
    await p.selectOption('#b', '1')
    await p.click('[data-dit-theme-toggle]')
    const expected = await p.innerText('#table')
    assert.match(expected, /−15 mm/)
    await p.click('nav a[href="#measure"]')
    await p.fill('#f-rake', '6.728')
    await ctx.close()
    await stop()
    ctx = await open()
    const resumed = await ctx.newPage()
    await resumed.goto(address, { timeout: 60000 })
    assert.equal(await resumed.getAttribute('html', 'data-theme'), 'dark')
    assert.equal(await resumed.getAttribute('[data-dit-theme-toggle]', 'aria-pressed'), 'true')
    assert.ok(await resumed.locator('[data-dit-logo] img').evaluate(img => img.naturalWidth > 0))
    assert.equal(await resumed.locator('[data-dit-theme-toggle]').evaluate(el =>
      getComputedStyle(el, '::before').width), '22px')
    await resumed.press('[data-dit-theme-toggle]', 'Enter')
    assert.equal(await resumed.getAttribute('html', 'data-theme'), 'light')
    assert.equal(await resumed.innerText('#table'), expected)
    await resumed.click('nav a[href="#measure"]')
    assert.equal(await resumed.inputValue('#f-star'), '0')
    assert.equal(await resumed.inputValue('#f-wind'), '0')
    assert.match(await resumed.innerText('#previous'), /#2/)
    assert.equal(await resumed.inputValue('#f-rake'), '6.728')
    await resumed.press('#review', 'Enter')
    assert.equal(await resumed.evaluate(() => document.activeElement.id), 'f-rake')
    await resumed.fill('#f-rake', '6728')
    await resumed.click('#saveTop')
    await resumed.waitForSelector('#table table')
    assert.match(await resumed.innerText('.summary'), /レーキ \+3 mm/)
    console.log(engine.name(), 'cold restart OK')
  } finally {
    await ctx?.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

;(async () => {
  await start(0)
  const port = server.address().port
  const url = 'http://127.0.0.1:' + port + '/rig-note/'
  const b = await engine.launch({ timeout: 120000 })
  try {
    const p = await b.newPage({ viewport: { width: 320, height: 740 } })
    p.setDefaultTimeout(60000)
    await p.goto(url + '?boat=420')
    await p.waitForFunction(() => document.querySelector('#connection')?.textContent.includes('準備完了'))
    assert.equal(await p.evaluate(() => navigator.serviceWorker.controller.state), 'activated')
    await stop()

    await p.goto(url + '?boat=470#measure')
    await p.waitForSelector('#f-pull')
    await p.fill('#f-pull', 'アフト 目印1')
    await p.fill('#f-wind', '0')
    await p.fill('#f-method', '艇尾の印')
    await p.fill('#f-port', '0')
    await p.fill('#f-rake', '6717')
    await p.reload()
    assert.equal(await p.inputValue('#f-pull'), 'アフト 目印1')
    assert.equal(await p.inputValue('#f-wind'), '0')
    await p.click('#log .primary')
    await p.waitForSelector('#logs article')
    await p.click('[data-action=edit]')
    await p.fill('#f-rake', '6.731')
    await p.fill('#f-step', '3.095')
    await p.reload()
    await p.waitForSelector('#f-rake')
    assert.equal(await p.inputValue('#f-rake'), '6.731')
    assert.match(await p.textContent('#editStatus'), /6717\u00a0mm/)
    assert.match(await p.innerText('#unit-rake'), /6731 mm/)
    assert.match(await p.innerText('#unit-step'), /3095 mm/)
    await p.fill('#f-rake', '6731')
    await p.click('#saveTop')
    assert.equal(await p.isVisible('#invalid'), true)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage['rig-note.v1']).boats
      .find(b => b.c === '470').logs[0].rake), '6717')
    await p.fill('#f-step', '3095')
    await p.click('#saveTop')
    await p.waitForSelector('#logs article')
    assert.match(await p.innerText('#logs'), /6731\smm[\s\S]*艇尾の印[\s\S]*左舷 0 目盛.*右舷 未測定/)
    await start(port)
    await p.reload()
    await p.waitForSelector('#logs article')
    assert.equal(await p.locator('#logs article').count(), 1)
    const page = await b.newPage({ viewport: { width: 320, height: 740 } })
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#connection')?.textContent.includes('準備完了'))
    await stop()
    for (const c of ['420', '470']) await repeatTrial(page, url, c)
    console.log(engine.name(), 'offline OK')
  } finally {
    await b.close()
  }
  await coldStart(port, url)
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => server.close())
