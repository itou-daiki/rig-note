const assert = require('node:assert/strict')
const { webkit, chromium } = require('playwright')
const http = require('node:http')
const fs = require('node:fs')
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
// Serve built files under the same path as Pages. Stop the server, including open connections.
const server = http.createServer((req, res) => {
  const file = new URL(req.url, 'http://127.0.0.1').pathname.slice('/rig-note/'.length) || 'index.html'
  if (
    !['index.html', 'mark.svg', 'sw.js', 'app.js', 'style.css', 'diagram.js', 'rig.js', 'notes.js'].includes(
      file,
    )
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
    await p.reload()
    assert.equal(await p.inputValue('#f-pull'), 'アフト 目印1')
    assert.equal(await p.inputValue('#f-wind'), '0')
    await p.click('#log .primary')
    await p.waitForSelector('#logs article')
    await start(port)
    await p.reload()
    await p.waitForSelector('#logs article')
    assert.equal(await p.locator('#logs article').count(), 1)
    console.log(engine.name(), 'offline OK')
  } finally {
    await b.close()
  }
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => server.close())
