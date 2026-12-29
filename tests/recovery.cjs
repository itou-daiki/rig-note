const { chromium, webkit } = require('playwright')
const assert = require('node:assert/strict')
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const url = process.env.SITE || 'http://127.0.0.1:19190/'
;(async () => {
  const browser = await engine.launch({ timeout: 120000 })
  try {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    const p = await ctx.newPage()
    p.setDefaultTimeout(60000)
    const messages = []
    let cancel = false
    p.on('dialog', (d) => {
      messages.push(d.message())
      return cancel ? d.dismiss() : d.accept()
    })
    const click = (selector) => p.locator(selector).first().click()
    const nav = async (page) => {
      await click('nav a[href="#' + page + '"]')
      await p.waitForSelector('#' + page)
    }
    const confirmNext = async (task) => {
      const dialog = p.waitForEvent('dialog')
      await task()
      await dialog
    }
    const stored = () => p.evaluate(() => localStorage.getItem('rig-note.v1'))
    const load = async (path) => confirmNext(() => p.setInputFiles('#upload', path))
    await p.goto(url + '?boat=420#measure')
    await p.fill('#f-chock', '13')
    await p.fill('#f-rake', '6110')
    await click('#log .primary')
    await click('[data-action="test"]')
    await p.waitForSelector('#lab')
    const param = async (k) => new URL(await p.getAttribute('#trim', 'href')).searchParams.get(k)
    assert.equal(await param('chock'), '0', '実測くさびを練習用パラメーターにしない')
    await click('[data-tool="chock"]')
    await click('#plus')
    assert.equal(await param('chock'), '75')
    await click('#undo')
    assert.equal(await param('chock'), '0')
    await nav('history')
    const [d] = await Promise.all([p.waitForEvent('download'), click('#export')])
    const file = await d.path()
    const original = await stored()
    await load({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from('{"boats":[]}') })
    assert.match(messages.at(-1), /復元できません/)
    assert.equal(await stored(), original)
    await click('[data-class="470"]')
    const other = await stored()
    cancel = true
    await load(file)
    cancel = false
    assert.equal(await stored(), other)
    await p.evaluate(() => localStorage.setItem('rig-note.v1', '{broken'))
    await p.reload()
    await p.waitForSelector('#warning')
    const [raw] = await Promise.all([p.waitForEvent('download'), click('#rescue')])
    assert.equal(require('node:fs').readFileSync(await raw.path(), 'utf8'), '{broken')
    await load(file)
    await p.waitForSelector('#logs article')
    assert.equal(await p.isVisible('#warning'), false)
    assert.equal(JSON.parse(await stored()).boats[0].logs[0].chock, '13')
    const second = await p.context().newPage()
    await second.goto(url + '#measure')
    await second.fill('#f-rake', '6090')
    const concurrent = await stored()
    await nav('measure')
    await p.fill('#f-rake', '6120')
    await p.waitForSelector('#warning')
    assert.match(await p.innerText('#warning'), /別のタブ/)
    assert.equal(await stored(), concurrent)
    await nav('history')
    await load(file)
    assert.equal(await stored(), concurrent)
    await second.close()
    await p.reload()
    await nav('measure')
    assert.equal(await p.inputValue('#f-rake'), '6090')
    await p.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('test', 'QuotaExceededError')
      }
    })
    await p.fill('#f-rake', '6080')
    await p.waitForSelector('#warning')
    assert.equal(await stored(), concurrent)
    await nav('history')
    const [backup] = await Promise.all([p.waitForEvent('download'), click('#export')])
    assert.equal(
      JSON.parse(require('node:fs').readFileSync(await backup.path(), 'utf8')).boats[0].draft.rake,
      '6080',
    )
    console.log(engine.name(), 'recovery OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
