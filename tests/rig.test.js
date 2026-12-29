import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  base,
  controls,
  change,
  parseReading,
  delta,
  newBoat,
  archive,
  restore,
  trim,
  setup,
  rigPoint,
  fields,
} from '../rig.js'
for (const c of ['420', '470']) {
  test(c + ' 級に応じた調整と空の実測欄', () => {
    assert.ok(controls(c).includes(c === '420' ? 'chock' : 'pull'))
    assert.ok(!controls(c).includes(c === '470' ? 'chock' : 'pull'))
    const b = newBoat(c, 'JPN 1')
    assert.equal(b.draft.rake, '')
    assert.equal(b.draft.port, '')
    assert.equal(b.draft[c === '470' ? 'pull' : 'chock'], '')
    assert.deepEqual(setup(b), base(c))
  })
  test(c + ' レーキの計測線と後傾方向', () => {
    const m = base(c),
      p = rigPoint(c, m, 1)
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - m.rake) < 0.001)
    assert.ok(rigPoint(c, { ...m, rake: m.rake - 60 }, 1).x < p.x)
    assert.ok(rigPoint(c, { ...m, bend: m.bend + 10 }, 0.5).x > rigPoint(c, m, 0.5).x)
  })
  test(c + ' 実測を図に読み込んでも欠測と範囲外は補記しない', () => {
    const b = newBoat(c, 'JPN')
    b.draft.rake = String(base(c).rake - 30)
    b.draft.bend = '250'
    assert.equal(setup(b).rake, base(c).rake - 30)
    assert.equal(setup(b).bend, base(c).bend)
    assert.equal(b.draft.bend, '250')
    assert.equal(b.draft.star, '')
  })
  test(c + ' 端で止まり他項目を変えない', () => {
    for (const k of controls(c)) {
      const inp = base(c)
      for (const v of [-1e8, 1e8]) {
        const d = change(c, inp, k, v)
        assert.equal(d[k], v < 0 ? fields(c)[k].min : fields(c)[k].max)
        assert.deepEqual({ ...d, [k]: inp[k] }, base(c))
      }
    }
  })
}
test('未測定とゼロ、無効な値を区別', () => {
  for (const v of ['', null, '  ']) assert.equal(parseReading(v), null)
  for (const v of ['e', '1abc', '1.2.3', '0x12', Infinity, true]) assert.throws(() => parseReading(v))
  assert.equal(parseReading('0'), 0)
  assert.equal(parseReading('-2.5'), -2.5)
})
test('テンションの機種・素線・径・測定場所が一致する場合だけ差分', () => {
  const a = { gauge: 'PT-1', wire: '2.5 1x7', foreWire: '3 1x19', front: 'ジブラフ', port: '31.5', fore: '22' }
  assert.equal(delta('port', a, { ...a, port: '32' }), '+0.5')
  for (const key of ['wire', 'gauge']) assert.equal(delta('port', a, { ...a, [key]: 'other' }), '条件違い')
  for (const key of ['foreWire', 'front', 'gauge'])
    assert.equal(delta('fore', a, { ...a, [key]: '' }), '条件違い')
  assert.equal(delta('star', a, a), '—')
  assert.equal(delta('bend', { bend: '60' }, { bend: '0' }), '−60')
})
test('バックアップを独立に復元し壊れたファイルを拒否', () => {
  const a = newBoat('420', 'テスト艇'),
    b = newBoat('470', 'テスト艇')
  const saved = archive([a, b])
  assert.deepEqual(restore(saved), [a, b])
  for (const s of [
    'null',
    '{}',
    archive([a, a]),
    archive([{ ...b, c: '49er' }]),
    archive([{ ...a, logs: [{}] }]),
    archive([{ ...a, draft: { ...a.draft, rake: '<b>' } }]),
  ])
    assert.throws(() => restore(s))
})
test('TRIM NOTE に級・風と操作例のみ渡す', () => {
  const a = new URL(trim('470', { ...base('470'), pull: -25 }, 12)).searchParams
  assert.equal(a.get('aftPuller'), '25')
  assert.equal(a.get('forePuller'), '0')
  assert.equal(a.get('tws'), '12')
  assert.equal(a.get('chock'), null)
  assert.equal(new URL(trim('420', { ...base('420'), chock: 10 }, 9)).searchParams.get('chock'), '50')
})
test('記録の重ね合わせは両方にある有効範囲内の寸法だけ', async () => {
  const { overlay } = await import('../rig.js')
  const a = { rake: '6110', port: '31', bend: '250', spread: '470', chock: '0' }
  const b = { rake: '6070', port: '32', bend: '70', spread: '', chock: '10' }
  const { ref, m, used } = overlay('420', a, b)
  assert.deepEqual(used, ['rake', 'chock'])
  assert.equal(ref.rake, 6110)
  assert.equal(m.rake, 6070)
  for (const k of ['bend', 'spread', 'side']) assert.equal(m[k], ref[k])
})
test('2クラスの調整端と回転で図の座標が有限', async () => {
  const { detail, draw } = await import('../diagram.js')
  for (const c of ['420', '470'])
    for (const [k, f] of Object.entries(fields(c))) {
      for (const value of [f.min, f.max]) {
        const ref = base(c),
          m = change(c, ref, k, value)
        for (const angle of [-180, -90, 0, 31, 90, 180]) {
          const svg = draw(c, m, ref, k, angle, angle !== 0) + detail(k, m, ref)
          assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
        }
      }
    }
})
