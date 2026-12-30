import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../rig.js'
import * as notes from '../notes.js'

for (const c of ['420', '470']) {
  test(c + ' 読み込んだ寸法を含む目盛を両方向から一つずつたどれる', () => {
    for (const [k, f] of Object.entries(rig.fields(c))) {
      if (!(k in rig.readings(c))) continue
      const measured = [f.min + 2.5, f.min + 4, f.max - 1]
      const stops = new Set(measured)
      for (let n = f.min; n <= f.max; n += f.step) stops.add(n)
      const all = [...stops].sort((a,b) => a-b)
      for (const [i, n] of all.entries()) {
        assert.equal(rig.nextMark(f, n, 1, measured), all[i+1] ?? n)
        assert.equal(rig.nextMark(f, n, -1, measured), all[i-1] ?? n)
      }
    }
  })
  test(c + ' 調整ごとに実艇の測定箇所と記録欄が対応する', () => {
    for (const key of rig.controls(c)) {
      const { anchor, input } = notes.measurePoint(c, key)
      assert.ok(anchor.length > 4)
      assert.ok(Object.hasOwn(rig.blank(c), input))
    }
    assert.equal(notes.measurePoint(c, 'frontPull').input, 'halyard')
    assert.equal(notes.measurePoint(c, 'stay').input, 'fore')
    assert.match(notes.measurePoint(c, 'rake').anchor, /トランサム/)
  })
}
