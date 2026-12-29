import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../rig.js'

const fleet = () => [rig.newBoat('420', 'A'), rig.newBoat('470', 'B')]

test('旧版の数値欄で入力できた指数表記の下書きから全艇を復元できる', () => {
  const boats = fleet()
  boats[0].draft.rake = '6e3'
  boats[1].draft.wind = '0'
  const restored = rig.restore(rig.archive(boats))
  assert.equal(restored[0].draft.rake, '6000')
  assert.equal(restored[1].draft.wind, '0')
  for (const invalid of ['1e500', '2e9', '-1', 'NaN', '3.2.1']) {
    boats[0].draft.rake = invalid
    assert.throws(() => rig.restore(rig.archive(boats)))
  }
})

test('指定級で最後に使った艇を開き、バックアップでも選択を保つ', () => {
  const boats = [...fleet(), rig.newBoat('420', 'C')]
  const data = JSON.parse(rig.archive(boats, boats[2].id))
  assert.equal(data.selected, boats[2].id)
  assert.equal(rig.activeBoat(boats, data.selected, '420').name, 'C')
  assert.equal(rig.activeBoat(boats, data.selected, '470').name, 'B')
  assert.equal(rig.activeBoat(boats, 'missing', '470').name, 'B')
  assert.equal(rig.activeBoat(boats, data.selected).name, 'C')
})

test('次回は前回の設定を参照する。0 も含めて実測・条件・結果の転記はしない', () => {
  for (const c of ['420', '470']) {
    const prev = {
      ...rig.blank(c),
      id: crypto.randomUUID(),
      next: '後退量だけ変える',
      mast: 'M7',
      sail: 'A4',
      port: '31',
      star: '0',
      wind: '0',
      gauge: 'PT-1',
      wire: '3 1x7',
      sea: '小波',
      speed: '速い',
      result: '良好',
    }
    const draft = rig.nextSession(c, prev)
    assert.deepEqual(draft, { ...rig.blank(c), source: prev.id, mast: 'M7', sail: 'A4' })
    assert.equal(prev.star, '0')
  }
})

test('左右の目盛と、異なる測定条件や片方だけの未測定を区別する', () => {
  const a = {
    gauge: 'PT-1',
    wire: '2.5 mm 1×7',
    port: '30.5',
    star: '31',
    foreWire: '3 1x19',
    fore: '20',
    front: 'ジブラフワイヤー',
    jib: '揚げた',
  }
  assert.equal(rig.balance(a), '+0.5')
  assert.equal(rig.balance({ ...a, star: '0', port: '0' }), '0')
  assert.equal(rig.balance({ ...a, star: '' }), '—')
  for (const wire of ['3 mm', '不明', '1×7', '']) {
    const v = { ...a, wire }
    assert.equal(rig.delta('port', v, v), '条件違い')
  }
  assert.equal(rig.delta('fore', a, { ...a, jib: '降ろした' }), '条件違い')
  assert.equal(rig.delta('fore', a, { ...a, fore: '0' }), '−20')
  assert.equal(rig.delta('port', a, { ...a, port: '' }), '—')
})

test('以前の v1 も読み、別艇への参照・無効な項目・重複艇は取り込まない', () => {
  const boats = fleet()
  const a = boats[0]
  a.logs.push({ ...rig.blank('420'), id: crypto.randomUUID(), rake: '6110' })
  delete a.logs[0].hypothesis
  delete a.draft.source
  const restored = rig.restore(rig.archive(boats))
  assert.equal(restored[0].logs[0].hypothesis, '')
  assert.equal(restored[0].draft.source, '')
  for (const bad of [{ source: a.logs[0].id }, { focus: 'chock' }, { partner: 2 }]) {
    const copy = structuredClone(restored)
    Object.assign(copy[1].draft, bad)
    assert.throws(() => rig.restore(rig.archive(copy)))
  }
  assert.throws(() => rig.restore(rig.archive([...restored, rig.newBoat('420', 'A')])))
})

test('全ての実測欄で空欄・上下限と中間の値を保存復元でき、差分の向きが反転する', () => {
  const boats = fleet()
  for (const boat of boats) {
    const draft = {
      ...boat.draft,
      wire: '2.5 mm 1×7',
      foreWire: '3 mm 1×19',
      gauge: 'PT-1',
      front: 'フォアステイ',
      jib: '揚げた',
    }
    for (const [k, [, , min, max]] of Object.entries(rig.readings(boat.c))) {
      for (let i = 0; i <= 10; i++) {
        const a = { ...draft, [k]: String(min) }
        const b = { ...draft, [k]: String(min + (i * (max - min)) / 10) }
        assert.equal(rig.delta(k, draft, b), '—')
        assert.equal(rig.delta(k, a, b), rig.delta(k, b, a).replace('−', '+'))
        boat.draft = b
        assert.deepEqual(rig.restore(rig.archive(boats)), boats)
      }
    }
  }
})

test('比較できる設定なし、共通の0、条件違い、変更ありを混同しない', () => {
  const a = { ...rig.blank('420'), wind: '0', port: '31', gauge: 'A', wire: '2.5mm 1x7' }
  const b = { ...a, wire: '3mm 1x19', star: '31.5' }
  assert.deepEqual(rig.differences('420', a, b), { count: 0, changed: [], missing: ['star'] })
  a.chock = b.chock = '0'
  assert.deepEqual(rig.differences('420', a, b), { count: 1, changed: [], missing: ['star'] })
  b.chock = '5'
  assert.deepEqual(rig.differences('420', a, b), { count: 1, changed: ['chock'], missing: ['star'] })
})

test('計器が不明なときと別ゲージのときは区別し、いずれも目盛差だけを除く', () => {
  for (const c of ['420', '470']) {
    const a = {
      ...rig.blank(c),
      rake: c === '420' ? '6090' : '6700',
      port: '0',
      star: '31',
      fore: '23',
      gauge: 'A',
      wire: '2.5 mm 1×7',
      foreWire: '3 mm 1×19',
      front: 'ジブラフワイヤー',
      jib: '揚げた',
    }
    for (const gauge of ['', '？', '不明', '未確認', 'B']) {
      const b = { ...a, gauge, port: '32', star: '', fore: '27', rake: String(+a.rake + 15), wind: '0' }
      for (const [left, right] of [[a, b], [b, a]]) {
        assert.deepEqual(rig.differences(c, left, right), { count: 1, changed: ['rake'], missing: ['star'] })
        for (const k of ['port', 'fore']) {
          assert.equal(rig.incompatible(k, left, right), gauge === 'B' ? 'ゲージ違い' : 'ゲージ')
          assert.equal(rig.delta(k, left, right), '条件違い')
        }
        assert.equal(rig.delta('star', left, right), '—')
        assert.equal(rig.delta('rake', left, right), left === a ? '+15' : '−15')
      }
    }
  }
})
