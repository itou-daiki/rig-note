const entry = (label, min, max, step, value, unit = 'mm') => ({ label, min, max, step, value, unit })
export function fields(c) {
  const small = c === '420'
  return {
    rake: small ? entry('マストレーキ', 5900, 6200, 5, 6110) : entry('マストレーキ', 6530, 6830, 5, 6730),
    side: entry('サイドテンション', -3, 3, 1, 0, ''),
    stay: entry('フォアステイ', -3, 3, 1, 0, ''),
    frontPull: entry('ジブハリヤード', -3, 3, 1, 0, ''),
    bend: entry('プリベンド', 0, 120, 5, small ? 60 : 45),
    deflect: entry('スプレッダーの後退量', 80, 240, 5, small ? 175 : 140),
    spread: entry('スプレッダー長', 400, 560, 5, 480),
    step: small ? entry('マストステップ', 2760, 2890, 5, 2825) : entry('マストステップ', 3020, 3180, 5, 3100),
    ...(small
      ? { chock: entry('くさびの厚さ', 0, 20, 5, 0) }
      : { pull: entry('マストプラー', -100, 100, 5, 0, '') }),
  }
}
export const controls = (c) => Object.keys(fields(c))
export const base = (c) => Object.fromEntries(Object.entries(fields(c)).map(([k, f]) => [k, f.value]))
export function change(c, m, k, v) {
  const { min, max, step } = fields(c)[k]
  return { ...m, [k]: Math.min(max, Math.max(min, Math.round(v / step) * step)) }
}
export function rigPoint(c, m, t) {
  // Simplified geometry in mm. Stern at origin, x forward, z up.
  const b = base(c),
    x0 = b.step - (c === '420' ? 320 : 375)
  const h2 = b.rake ** 2 - x0 ** 2 + b.step ** 2 - 2 * b.step * x0
  const top = (m.rake ** 2 + m.step ** 2 - h2) / (2 * m.step)
  const z = Math.sqrt(Math.max(0, h2 - (m.step - top) ** 2))
  const bend = m.bend * Math.sin(Math.PI * t)
  return { x: m.step + (top - m.step) * t + bend, y: 0, z: z * t }
}
export function parseReading(v) {
  if (v == null || String(v).trim() === '') return null
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(v).trim()) || !Number.isFinite(+v))
    throw Error('数値を確認してください')
  return Number(v)
}
export const signed = (x) =>
  x === 0 ? '0' : (x > 0 ? '+' : '−') + (Math.abs(x) < 0.0005 ? '0.001未満' : Number(Math.abs(x).toFixed(3)))

function wireKnown(raw) {
  const wire = (raw || '').normalize('NFKC')
  const construction = /[1-9]\d*\s*[xX×*]\s*[1-9]\d*/
  return (
    construction.test(wire) && /[1-9]/.test(wire.replace(construction, '')) && !/不明|未確認|\?/.test(wire)
  )
}
// Old backups may contain metres typed into an mm field. Never rescale a saved reading.
export function suspectUnit(k, raw) {
  return (k === 'rake' || k === 'step') && +raw > 0 && +raw < 1000
}
const different = (a, b, k) => (a[k] || '').trim() !== (b[k] || '').trim()
const measured = ['rake', 'step', 'bend', 'spread', 'deflect', 'port', 'star', 'fore']
export function incompatible(k, a, b) {
  const front = k === 'fore'
  const issues = []
  if (suspectUnit(k, a[k]) || suspectUnit(k, b[k])) issues.push('単位 mm')
  if (measured.includes(k) && different(a, b, 'method')) issues.push('計測条件')
  if (!front && !['port', 'star'].includes(k)) return issues.join('・')
  const wire = front ? 'foreWire' : 'wire'
  const gauges = [a.gauge?.trim(), b.gauge?.trim()]
  if (gauges.some((g) => !g || /不明|未確認|[?？]/.test(g))) issues.push('ゲージ')
  else if (gauges[0] !== gauges[1]) issues.push('ゲージ違い')
  if (!wireKnown(a[wire]) || a[wire].trim() !== b[wire]?.trim()) issues.push('径・構成')
  if (front && (!a.front || a.front !== b.front)) issues.push('測定箇所')
  if (front && (!a.jib || a.jib !== b.jib)) issues.push('ジブの状態')
  return issues.join('・')
}
export function delta(k, a, b) {
  if (parseReading(a[k]) === null || parseReading(b[k]) === null) return '—'
  if (incompatible(k, a, b)) return '条件違い'
  return signed(b[k] - a[k])
}
export function balance(v) {
  return delta('port', v, { ...v, port: v.star })
}
export function setup({ c, draft }) {
  const m = base(c)
  for (const [k, f] of Object.entries(fields(c))) {
    if (['side', 'stay', 'frontPull', 'pull'].includes(k)) continue
    const v = parseReading(draft[k])
    if (v !== null && v >= f.min && v <= f.max) m[k] = v
  }
  return m
}
export const readings = (c) => ({
  rake: ['レーキ', 'mm', 1, 10000],
  bend: ['プリベンド', 'mm', -500, 500],
  port: ['サイド・左舷', '目盛', 0, 999],
  star: ['サイド・右舷', '目盛', 0, 999],
  fore: ['前方の張力', '目盛', 0, 999],
  spread: ['スプレッダー長', 'mm', 1, 1000],
  deflect: ['後退量 D', 'mm', 0, 1000],
  step: ['マストステップ', 'mm', 1, 6000],
  ...(c === '420' ? { chock: ['くさびの総厚', 'mm', 0, 100] } : {}),
  wind: ['風速', 'kt', 0, 150],
  weight: ['合計体重', 'kg', 1, 500],
})
export const options = {
  front: ['フォアステイ', 'ジブラフワイヤー'],
  sea: ['フラット', '小波', '波あり', 'うねり'],
  speed: ['速い', '同じ', '遅い'],
  angle: ['高い', '同じ', '低い'],
  helm: ['風上へ切れやすい', '中立', '風下へ切れやすい'],
}
export function today(date = new Date()) {
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
// Optional additions to v1. Migrate old cards without inventing observations.
const sessionFields = {
  source: '', focus: '', hypothesis: '', partner: '', method: '', jib: '', direction: '', crew: '',
}
export function nextSession(c, prev) {
  return { ...blank(c), source: prev.id, mast: prev.mast, sail: prev.sail }
}
export function blank(c) {
  const keys = [
    ...Object.keys(readings(c)),
    ...Object.keys(options),
    'mast',
    'sail',
    'gauge',
    'wire',
    'foreWire',
    'pin',
    'halyard',
    'memo',
    'next',
    'result',
    ...(c === '470' ? ['pull'] : []),
  ]
  return { ...Object.fromEntries(keys.map((k) => [k, ''])), ...sessionFields, date: today() }
}
export const newBoat = (c, name) => ({ id: crypto.randomUUID(), name, c, logs: [], draft: blank(c) })
export const archive = (boats, selected) => JSON.stringify({ version: 1, boats, selected }, null, 2)
export function activeBoat(boats, selected, requested) {
  const saved = boats.find((b) => b.id === selected)
  return (saved?.c === requested && saved) || boats.find((b) => b.c === requested) || saved || boats[0]
}
export function check(c, v, final = false) {
  const nums = readings(c)
  for (const k of Object.keys(blank(c))) {
    const val = v[k]
    if (typeof val !== 'string' || val.length > 2000) throw Error('入力形式を確認してください')
    if (nums[k]) {
      const [label, , min, max] = nums[k]
      const n = parseReading(val)
      if (n !== null && (n < min || n > max))
        throw Error(label + 'は ' + min + ' 〜 ' + max + ' の範囲で入力してください。')
    }
    if (val && options[k] && !options[k].includes(val)) throw Error('選択肢が不正です。')
  }
  if (v.focus && !controls(c).includes(v.focus)) throw Error('調整箇所を確認してください。')
  if (v.jib && !['揚げた', '降ろした'].includes(v.jib)) throw Error('ジブの状態を確認してください。')
  if (
    (final || v.date) &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) ||
      !Number.isFinite(Date.parse(v.date)) ||
      new Date(v.date).toISOString().slice(0, 10) !== v.date)
  )
    throw Error('日付を確認してください。')
  if (
    final &&
    !Object.keys(nums).some((k) => k !== 'weight' && k !== 'wind' && v[k].trim()) &&
    ![v.pin, v.halyard, v.pull, v.memo].some((x) => x?.trim())
  )
    throw Error('測った値か、変更した箇所を一つ記入してください。')
}
export function restore(s) {
  const { version, boats } = JSON.parse(s)
  const ids = new Set()
  const names = new Set()
  function id(x) {
    if (typeof x !== 'string' || !/^[a-f0-9-]{36}$/.test(x) || ids.has(x)) throw Error('ID が無効です。')
    ids.add(x)
  }
  if (version !== 1 || !Array.isArray(boats) || !boats.length)
    throw Error('RIG NOTE のバックアップを選んでください。')
  for (const b of boats) {
    id(b.id)
    if (
      !['420', '470'].includes(b.c) ||
      typeof b.name !== 'string' ||
      !b.name.trim() ||
      b.name.length > 45 ||
      !Array.isArray(b.logs)
    )
      throw Error('艇情報が不正です。')
    const label = b.c + b.name.trim()
    if (names.has(label)) throw Error('同じ級に同名の艇があります。')
    names.add(label)
    for (const v of [b.draft, ...b.logs]) {
      for (const k of Object.keys(sessionFields)) if (!Object.hasOwn(v, k)) v[k] = ''
      if (v.source && (v.id === v.source || !b.logs.some((l) => l.id === v.source)))
        throw Error('同じ艇の参照元が見つかりません。')
    }
    // Older number inputs accepted scientific notation in drafts but check() didn't.
    for (const k of Object.keys(readings(b.c))) {
      const raw = b.draft[k]
      if (typeof raw === 'string' && /^-?(?:\d+\.?\d*|\.\d+)e[+-]?\d+$/i.test(raw)) {
        const value = Number(raw)
        if (!value && /[1-9]/.test(raw.split(/e/i)[0])) throw Error('数値を確認してください。')
        b.draft[k] = String(value)
      }
    }
    check(b.c, b.draft)
    for (const v of b.logs) {
      id(v.id)
      check(b.c, v, true)
    }
  }
  for (const c of ['420', '470']) if (!boats.some((b) => b.c === c)) throw Error('艇が不足しています。')
  return boats
}
export function trim(c, m, wind) {
  const params = new URLSearchParams({
    mode: 'lab',
    boat: c,
    twa: 45,
    tws: wind,
    vang: 50,
    cunningham: 20,
    outhaul: 70,
    ...(c === '420'
      ? { chock: Math.round(m.chock * 5), jibHeight: 50 }
      : { forePuller: Math.max(0, m.pull), aftPuller: Math.max(0, -m.pull), jibLeadForeAft: 50 }),
  })
  return 'https://itou-daiki.github.io/sailing-trim-trainer/?' + params
}

// Do not invent a before/after difference for a missing or off-scale reading.
export function overlay(c, a, b) {
  const ref = base(c),
    m = base(c),
    used = []
  // The practice model assumes one fixed mast. It cannot align two different spars.
  if (different(a, b, 'mast') || different(a, b, 'method')) return { ref, m, used }
  for (const [k, f] of Object.entries(fields(c))) {
    if (['stay', 'frontPull', 'side', 'pull'].includes(k)) continue
    const values = [a[k], b[k]].map(parseReading)
    if (values.every((x) => x !== null && x >= f.min && x <= f.max)) {
      ;[ref[k], m[k]] = values
      used.push(k)
    }
  }
  return { ref, m, used }
}

// Compare the rig separately from the crew, weather and sailing observations.
export function differences(c, a, b) {
  const num = readings(c)
  const keys = Object.keys(num).filter((k) => !['wind', 'weight'].includes(k))
  keys.push('pin', 'halyard')
  if (c === '470') keys.push('pull')
  const changed = [],
    missing = []
  let count = 0
  for (const k of keys) {
    const left = a[k].trim(),
      right = b[k].trim()
    if (!left || !right) {
      if (left || right) missing.push(k)
      continue
    }
    if (incompatible(k, a, b)) continue
    count++
    if (num[k] ? +left !== +right : left !== right) changed.push(k)
  }
  return { count, changed, missing }
}

// Keep an imported reading reachable between the normal stops, in both directions.
export function nextMark({ min, max, step }, value, direction, readings = []) {
  const up = direction === 1
  const i = (value - min) / step
  const grid = min + (up ? Math.floor(i) + 1 : Math.ceil(i) - 1) * step
  const ahead = readings.filter((n) => (n - value) * direction > 0)
  return up ? Math.min(max, grid, ...ahead) : Math.max(min, grid, ...ahead)
}
