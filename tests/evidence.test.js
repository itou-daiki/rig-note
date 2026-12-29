import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../rig.js'
import { detail } from '../diagram.js'

for (const c of ['420', '470']) {
  const a = {
    ...rig.blank(c),
    mast: 'A',
    method: 'トランサム上縁中央',
    rake: c === '420' ? '6120' : '6740',
    gauge: 'G1',
    wire: '2.5 mm 1×7',
    port: '30',
    foreWire: '3 mm 1×19',
    front: 'ジブラフワイヤー',
    fore: '24',
  }
  const b = { ...a, rake: String(+a.rake - 35), port: '31', fore: '29' }
  test(c + ' 前方の比較には両回のジブ状態を要し、前方だけを保留する', () => {
    for (const left of ['', '揚げた', '降ろした'])
      for (const right of ['', '揚げた', '降ろした']) {
        const x = { ...a, jib: left }, y = { ...b, jib: right }
        const ok = left && left === right
        assert.equal(rig.delta('fore', x, y), ok ? '+5' : '条件違い')
        assert.equal(rig.differences(c, x, y).changed.includes('fore'), !!ok)
        assert.equal(rig.delta('port', x, y), '+1')
      }
  })
  test(c + ' 計測基準が違う組は差を作らず、マスト替えは数値と模式図を分ける', () => {
    for (const method of ['', '別の基準線']) {
      const other = { ...b, method, wind: '9' }
      assert.equal(rig.delta('rake', a, other), '条件違い')
      assert.equal(rig.delta('port', a, other), '条件違い')
      assert.deepEqual(rig.overlay(c, a, other).used, [])
      assert.deepEqual(rig.differences(c, a, other).changed, [])
      assert.equal(rig.delta('wind', { ...a, wind: '0' }, other), '+9')
    }
    const other = { ...b, mast: 'B' }
    assert.equal(rig.delta('rake', a, other), '−35')
    assert.deepEqual(rig.overlay(c, a, other).used, [])
    assert.deepEqual(rig.overlay(c, a, { ...b, gauge: 'G2' }).used, ['rake'])
  })
  test(c + ' 旧記録の単位は書き換えず、メートルの疑いがある差を除く', () => {
    for (const [k, mm, m] of [['rake', a.rake, '6.11'], ['step', '3000', '3']]) {
      const x = { ...a, [k]: mm }, y = { ...a, [k]: m }
      assert.equal(rig.delta(k, x, y), '条件違い')
      assert.equal(rig.differences(c, x, y).changed.includes(k), false)
      assert.equal(y[k], m)
    }
  })
  test(c + ' フォアステイとジブの引き上げを別の線で示す', () => {
    for (let i = -3; i <= 3; i++) {
      const v = { ...rig.base(c), stay: i, frontPull: i }
      assert.notEqual(detail('stay', v, rig.base(c)), detail('frontPull', v, rig.base(c)))
    }
  })
}
test('板なしのときは板を描かない', () => {
  const m = rig.base('420')
  assert.doesNotMatch(detail('chock', m, m), /#ef9559/)
  assert.match(detail('chock', { ...m, chock: 5 }, m), /#ef9559/)
})
