const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const fs = require('node:fs')
const url = process.env.SITE || 'http://127.0.0.1:19190/'
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const out = process.env.SHOTS || 'output'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const browser = await engine.launch({ timeout: 120000 })
  try {
    for (const width of [1280, 390, 320, 768, 1024]) {
      const p = await browser.newPage({ viewport: { width, height: 816 } })
      p.setDefaultTimeout(60000)
      const errors = [],
        dialogs = []
      const tag = engine.name() + width
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('dialog', async (d) => {
        dialogs.push(d.message())
        await d.accept()
      })
      const click = (s) => p.locator(s).click()
      const nav = async (k) => {
        await click('nav a[href="#' + k + '"]')
        await p.waitForSelector('#' + k)
      }
      const val = (s) => p.locator('#' + s).inputValue()
      const fill = (k, v) => p.locator('#f-' + k).fill(v)
      const txt = (s) => p.locator('#' + s).textContent()
      const snap = async (id) => {
        const over = await p.evaluate(() => [
          document.documentElement.scrollWidth - innerWidth,
          ...[...document.querySelectorAll('button,h1,table,.tip,.panel,.scene')]
            .filter((el) => el.scrollWidth > el.clientWidth + 2)
            .map((el) => el.textContent.slice(0, 30)),
        ])
        assert.deepEqual(over, [0], tag + ' ' + id + ' overflow ' + over)
        await p.screenshot({ path: out + '/' + tag + id + '.png', fullPage: true })
      }
      await p.goto(url)
      await p.waitForSelector('#tools button')
      await snap('start')
      const metrics = await p.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
        const controls = document.querySelectorAll('nav a, [data-tool], [data-class], .scene-bar button, #minus, #plus, #slider, #plan')
        return {
          undersized: [...controls].filter(el => el.offsetWidth < 44 || el.offsetHeight < 44).map(el => el.id || el.innerText),
          gap: Math.round(rect('#adjust').top - rect('.scene').bottom),
          font: parseFloat(getComputedStyle(document.querySelector('#effect')).fontSize),
        }
      })
      assert.deepEqual(metrics, { undersized: [], gap: 0, font: 16 })
      for (const c of ['420', '470']) {
        await click('[data-class="' + c + '"]')
        const ks = await p.locator('[data-tool]').evaluateAll((els) => els.map((e) => e.dataset.tool))
        assert.equal(ks.length, 9)
        assert.ok(ks.includes(c === '420' ? 'chock' : 'pull'))
        for (const k of ks) {
          await click('[data-tool="' + k + '"]')
          const v = Number(await val('slider'))
          await click('#plus')
          assert.ok(Number(await val('slider')) > v)
          assert.ok((await txt('effect')).length > 16)
          assert.ok(!/NaN|undefined/.test(await p.locator('#boat').innerHTML()))
          assert.ok((await txt('changes')).length)
          await click('#minus')
          assert.equal(Number(await val('slider')), v)
        }
        await click('[data-tool="rake"]')
        await p.locator('#slider').press('ArrowLeft')
        await click('#freeze')
        await click('#plus')
        await click('#undo')
        assert.equal(await val('slider'), c === '420' ? '6105' : '6725')
        await click('#reset')
        await click('[data-yaw="90"]')
        await p.locator('#boat').press('ArrowLeft')
        assert.equal(await p.locator('#boat').getAttribute('aria-valuenow'), '85')
        await click('#sails')
        await click('[data-tool="side"]')
        if (c === '470') await snap('rear')
        await click('#sails')
        await click('[data-yaw="31"]')
        await click('[data-tool="' + (c === '470' ? 'pull' : 'chock') + '"]')
        await click(c === '470' ? '#minus' : '#plus')
        const link = new URL(await p.locator('#trim').getAttribute('href'))
        assert.equal(link.searchParams.get('boat'), c)
        assert.equal(link.searchParams.get(c === '470' ? 'aftPuller' : 'chock'), c === '470' ? '5' : '25')
      }
      await nav('measure')
      assert.equal(await val('f-rake'), '')
      await fill('rake', '6730')
      await fill('wind', '0')
      await fill('gauge', 'PT-1')
      await fill('wire', '3 mm 1×7')
      await fill('port', '32.5')
      await fill('memo', '<img src=x> ピン1段')
      await p.reload()
      await p.waitForSelector('#f-rake')
      assert.equal(await val('f-rake'), '6730')
      await snap('form')
      await click('#log .primary')
      await p.waitForSelector('#logs article')
      assert.equal(await p.locator('#logs img').count(), 0)
      await click('[data-action="edit"]')
      await click('[data-jump="part-3"]')
      assert.equal(await p.locator('#part-3 h2').evaluate((h) => document.activeElement === h), true)
      await fill('result', '強い風で少し遅い')
      await click('#log .primary')
      await click('[data-action="copy"]')
      await p.waitForSelector('#measure')
      assert.equal(await val('f-result'), '')
      assert.equal(await val('f-rake'), '')
      assert.equal(await val('f-port'), '')
      assert.match(await txt('previous'), /32.5/)
      await click('#reuseGauge')
      await fill('rake', '6680')
      await fill('port', '33')
      await click('#log .primary')
      await p.waitForSelector('#table')
      assert.match(await txt('table'), /−50/)
      assert.match(await txt('table'), /\+0.5/)
      assert.match(await p.textContent('#a option:checked'), /^\d{4}-\d{2}-\d{2}　#1$/)
      assert.match(await p.textContent('#b option:checked'), /^\d{4}-\d{2}-\d{2}　#2$/)
      await snap('history')
      await click('.overlay')
      await p.waitForSelector('#lab')
      assert.equal(await val('slider'), '6680')
      assert.match(await txt('diff'), /−50/)
      await nav('history')
      await p.locator('[data-action="test"]').first().click()
      await p.waitForSelector('#lab')
      assert.equal(await val('slider'), '6680')
      await nav('history')
      const [download] = await Promise.all([p.waitForEvent('download'), click('#export')])
      const filename = await download.path()
      await click('#manage')
      await p.locator('#boatName').fill('別の470')
      await click('#boatForm .primary')
      assert.equal(await p.locator('#logs article').count(), 0)
      await p.locator('#upload').setInputFiles(filename)
      await p.waitForSelector('#logs article')
      assert.equal(await p.locator('#logs article').count(), 2)
      await click('[data-class="420"]')
      assert.equal(await p.locator('#logs article').count(), 0)
      assert.deepEqual(errors, [])
      assert.equal(dialogs.length, 1, JSON.stringify(dialogs))
      console.log(tag, 'OK')
      await p.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
