const { chromium, webkit } = require('playwright')
const assert = require('node:assert/strict')
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const url = process.env.SITE || 'http://127.0.0.1:19190/'
const toggle = '[data-dit-theme-toggle]'
const credit = 'Created by Dit-Lab,(Daiki ITO)'

async function checkFrame(page) {
  assert.deepEqual(await page.locator('[data-dit-credit]').allTextContents(), [credit, credit])
  for (const part of ['header', 'footer']) {
    const link = page.locator(part + ' [data-dit-credit="' + part + '"]')
    assert.equal(await link.getAttribute('href'), 'https://dit-lab.jp/profile/')
    assert.ok(await link.isVisible())
  }
  assert.equal(await page.getAttribute('header [data-dit-logo]', 'href'), 'https://dit-lab.jp/')
  assert.equal(await page.getAttribute(toggle, 'aria-label'), 'ダークモード')
  const frame = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect()
    const logo = rect('[data-dit-logo]'), name = rect('.brand'), by = rect('header [data-dit-credit]')
    const btn = rect('[data-dit-theme-toggle]'), bar = rect('header')
    return {
      logo: document.querySelectorAll('[data-dit-logo]').length,
      toggle: document.querySelectorAll('[data-dit-theme-toggle]').length,
      size: [btn.width, btn.height],
      ends: logo.left === bar.left && btn.right === bar.right && btn.top === logo.top,
      inside: logo.right <= name.left && name.bottom <= by.top && by.right <= btn.left &&
        by.bottom < rect('nav').top && by.height <= 20 && btn.bottom < rect('.classes').top,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
  assert.deepEqual(frame, { logo: 1, toggle: 1, size: [44, 44], ends: true, inside: true, overflow: 0 })
}

async function checkMode(page, expected) {
  await page.waitForSelector('html[data-theme=' + expected + ']')
  assert.equal(await page.getAttribute(toggle, 'aria-pressed'), String(expected === 'dark'))
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), expected)
}

;(async () => {
  const browser = await engine.launch({ timeout: 120000 })
  try {
    for (const width of [1280, 390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme: 'light' })
      const p = await context.newPage()
      await p.goto(url)
      await checkFrame(p)
      await checkMode(p, 'light')
      const palette = () => p.evaluate(() => ['body', '#boats', '#boatDialog', '#detail text'].map(selector => {
        const el = document.querySelector(selector)
        return getComputedStyle(el)[selector === '#detail text' ? 'fill' : 'backgroundColor']
      }))
      const light = await palette()
      await p.emulateMedia({ colorScheme: 'dark' })
      await checkMode(p, 'dark')
      const dark = await palette()
      assert.ok(dark.every((color, i) => color !== light[i]))
      await p.press(toggle, 'Space')
      await checkMode(p, 'light')
      await p.reload()
      await checkMode(p, 'light')
      if (width === 1280) {
        const other = await context.newPage()
        await other.goto(url)
        await other.click(toggle)
        await checkMode(p, 'dark')
        await other.click(toggle)
        await checkMode(p, 'light')
        await other.close()
      }
      await p.click('[data-class="470"]')
      await p.click('nav [href="#measure"]')
      await p.fill('#f-rake', '6722')
      const saved = await p.evaluate(() => localStorage.getItem('rig-note.v1'))
      await p.click(toggle)
      await checkMode(p, 'dark')
      assert.equal(await p.evaluate(() => localStorage.getItem('dit-lab-theme')), 'dark')
      assert.equal(await p.evaluate(() => localStorage.getItem('rig-note.v1')), saved)
      await p.emulateMedia({ colorScheme: 'light' })
      await p.reload()
      await checkMode(p, 'dark')
      await checkFrame(p)
      assert.equal(await p.inputValue('#f-rake'), '6722')
      await p.goto(url + '?boat=470#measure')
      await p.waitForSelector('#f-rake')
      assert.equal(await p.evaluate(() => scrollY), 0, 'Opening the sheet must show the selected boat')
      await p.click('#manage')
      await p.press('#boatName', 'Escape')
      await p.click('#saveTop')
      await p.waitForSelector('#logs article')
      await checkFrame(p)
      await p.click('[data-action=edit]')
      await p.waitForSelector('#editStatus span')
      assert.match(await p.textContent('#editStatus'), /6722\u00a0mm/)
      assert.ok(await p.locator('#editStatus span').evaluateAll(spans =>
        spans.every(s => s.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(s).lineHeight)))))
      await p.emulateMedia({ media: 'print' })
      assert.equal(await p.locator('[data-dit-credit]:visible, [data-dit-logo]:visible, ' + toggle + ':visible').count(), 0)
      await context.close()
    }
    const p = await browser.newPage({ colorScheme: 'dark' })
    await p.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage refused', 'SecurityError') },
    }))
    await p.goto(url)
    await checkMode(p, 'dark')
    await p.press(toggle, 'Enter')
    await checkMode(p, 'light')
    assert.ok(await p.isVisible('#warning'))
    await p.click('#sails')
    assert.equal(await p.innerText('#sails'), '帆を表示')
    assert.equal(await p.getAttribute('#sails', 'aria-pressed'), null)
    console.log(engine.name(), 'theme OK')
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exitCode = 1 })
