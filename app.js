import {
  nextSession,
  nextMark,
  balance,
  differences,
  incompatible,
  suspectUnit,
  activeBoat,
  parseReading,
  base,
  change,
  fields,
  signed,
  check,
  today,
  blank,
  readings,
  options,
  newBoat,
  archive,
  restore,
  delta,
  trim,
  overlay,
} from './rig.js'
import { draw, detail } from './diagram.js'
import { instruction, guide, measurePoint } from './notes.js'

const $ = (id) => document.getElementById(id)
const all = (s) => [...document.querySelectorAll(s)]
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
const attr = (el, key, val) => el.setAttribute('aria-' + key, val)
const button = (label, id) => '<button type="button" data-action="' + id + '">' + label + '</button>'
const option = (value, name, active) =>
  '<option value="' + esc(value) + '"' + (active === value ? ' selected' : '') + '>' + esc(name) + '</option>'
let timer
function toast(s) {
  $('toast').dataset.page = location.hash
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => ($('toast').hidden = true), 5000)
}
function warn(s) {
  $('warning').hidden = !s
  $('warning').textContent = s
}
const key = 'rig-note.v1'
const samples = () => ['420', '470'].map((c) => newBoat(c, c + ' 1号艇'))
let boats,
  selected,
  last,
  locked = false,
  unreadable = false
try {
  last = localStorage.getItem(key)
  if (last !== null) {
    const data = JSON.parse(last)
    boats = restore(last)
    selected = data.selected
  }
} catch {
  locked = true
  unreadable = typeof last === 'string'
  $('rescue').hidden = !unreadable
  warn(
    unreadable
      ? '保存データを読み込めず、書き込みを止めました。「記録を比較」で元データを退避し、正常なバックアップを復元してください。新たな入力はタブ内だけに残ります。'
      : '端末に保存できません。閉じる前に「記録を比較」の「全艇を保存」で書き出してください。',
  )
}
boats ??= samples()
const requested = new URLSearchParams(location.search).get('boat')
let boat = activeBoat(boats, selected, requested)
const memory = new Map(),
  labs = new Map()
let lab, page
function persist() {
  if (locked) return false
  try {
    if (localStorage.getItem(key) !== last) {
      locked = true
      warn('別のタブで更新されています。このタブの記録を「全艇を保存」で退避し、ページを読み直してください。')
      return false
    }
    const data = JSON.stringify({ version: 1, selected: boat.id, boats })
    localStorage.setItem(key, data)
    last = data
    warn('')
    return true
  } catch {
    warn('ブラウザに保存できません。閉じる前に「記録を比較」の「全艇を保存」でファイルに残してください。')
    return false
  }
}
const title = { lab: 'リグの調整', measure: '実測を記録', history: '記録を比較' }
function route() {
  if ($('toast').dataset.page !== location.hash) $('toast').hidden = true
  const name = location.hash.slice(1)
  if (
    page === 'measure' &&
    name !== 'measure' &&
    !$('invalid').hidden &&
    $('log').querySelector('[aria-invalid=true]')
  ) {
    history.replaceState(null, '', '#measure')
    $('log').reportValidity()
    return
  }
  page = Object.hasOwn(title, name) ? name : 'lab'
  for (const k of Object.keys(title)) $(k).hidden = k !== page
  for (const a of all('nav a')) attr(a, 'current', a.hash === '#' + page ? 'page' : 'false')
  document.querySelector('h1').textContent = title[page]
  if (page === 'history') historyPage()
  if (page === 'measure') measure()
  if (page === 'lab') renderTools()
  window.scrollTo(0, 0)
}
function select(b) {
  $('toast').hidden = true
  boat = b
  const url = new URL(location.href)
  if (url.searchParams.has('boat') && url.searchParams.get('boat') !== b.c) {
    url.searchParams.set('boat', b.c)
    history.replaceState(null, '', url)
  }
  memory.set(b.c, b.id)
  if (!labs.has(b.id))
    labs.set(b.id, {
      ref: base(b.c),
      m: base(b.c),
      k: 'rake',
      angle: 31,
      sails: true,
      basis: 'メーカー例をもとにした練習用の基準',
      wind: 10,
    })
  lab = labs.get(b.id)
  for (const el of all('[data-class]')) attr(el, 'pressed', b.c === el.dataset.class)
  $('boats').innerHTML = boats
    .filter((x) => x.c === b.c)
    .map((x) => option(x.id, x.name, b.id))
    .join('')
  $('boats').title = b.name
  for (const el of all('.guide')) el.innerHTML = guide(b.c)
  route()
}
function switchBoat(b) {
  if (page === 'measure' && !$('invalid').hidden) {
    $('boats').value = boat.id
    $('log').reportValidity()
    return
  }
  select(b)
  persist()
}
for (const el of all('[data-class]'))
  el.onclick = () => {
    const c = el.dataset.class
    switchBoat(boats.find((x) => x.id === memory.get(c)) || boats.find((x) => x.c === c))
  }
$('boats').onchange = (e) => switchBoat(boats.find((b) => b.id === e.target.value))
$('manage').onclick = () => {
  if (page === 'measure' && !$('invalid').hidden) return $('log').reportValidity()
  $('boatHeading').textContent = boat.c + ' 級の艇を管理'
  $('boatName').value = boat.name
  $('boatDialog').showModal()
  $('boatName').select()
}
$('cancel').onclick = () => $('boatDialog').close()
function nameBoat(rename) {
  const name = $('boatName').value.trim()
  if (!name || boats.some((b) => b.c === boat.c && b.name === name && (!rename || b !== boat)))
    return alert('この級でまだ使っていない艇名を入力してください。')
  if (rename) boat.name = name
  else boats.push(newBoat(boat.c, name))
  $('boatDialog').close()
  switchBoat(rename ? boat : boats.at(-1))
}
$('rename').onclick = () => nameBoat(true)
$('boatForm').onsubmit = (e) => {
  e.preventDefault()
  nameBoat(false)
}
window.onhashchange = route

// Practice values live only in this tab. Nothing here writes into a measurement.
const short = {
  rake: 'レーキ',
  side: 'サイドの張り',
  stay: 'フォアの張り',
  frontPull: 'ジブハリヤード',
  bend: 'プリベンド',
  spread: 'スプレッダー長',
  deflect: '後退量 D',
  step: 'ステップ',
  chock: 'くさび',
  pull: '前後プラー',
}
const relative = (k) => ['side', 'stay', 'frontPull'].includes(k)
const fmt = (k, v) =>
  relative(k)
    ? v === 0
      ? '基準'
      : signed(v) + ' 段階'
    : k === 'pull'
      ? v === 0
        ? '解放'
        : (v > 0 ? '前 ' : '後 ') + Math.abs(v) + ' %'
      : v.toLocaleString('ja') + ' mm'
function renderTools() {
  syncMeasurements()
  const f = fields(boat.c)
  $('tools').innerHTML = Object.keys(f)
    .map((k) => '<button data-tool="' + k + '">' + short[k] + '</button>')
    .join('')
  $('wind').innerHTML = Array.from({ length: 15 }, (_, i) => option(i + 4, i + 4 + ' kt', lab.wind)).join('')
  choose(lab.k)
}
$('tools').onclick = (e) => {
  if (e.target.dataset.tool) choose(e.target.dataset.tool)
}
function choose(k) {
  lab.k = k
  const f = fields(boat.c)[k]
  for (const el of all('[data-tool]')) attr(el, 'pressed', el.dataset.tool === k)
  Object.assign($('slider'), {
    min: f.min,
    max: f.max,
    step: (lab.m[k] - f.min) % f.step === 0 ? f.step : 'any',
  })
  $('param').textContent = f.label
  const front = k === 'stay' || k === 'frontPull'
  $('detail').setAttribute('viewBox', front ? '0 0 320 114' : '0 0 176 100')
  $('detail').closest('.cause').classList.toggle('front-lines', front)
  $('detail').nextElementSibling.textContent = front
    ? '別々の線を示した艤装例。たわみ・引き量は模式表示'
    : '破線は基準。変化を強調'
  const note = instruction(boat.c, k)
  $('anchor').textContent = measurePoint(boat.c, k).anchor
  $('how').textContent = note[3]
  $('low').textContent = note[5]
  $('high').textContent = note[6]
  $('method').open = false
  update()
}
// Only saved records from this boat may supply a measured mark.
const numberOf = (record) => boat.logs.length - boat.logs.indexOf(record)
function measuredValues(k) {
  return lab.loaded?.used.includes(k) ? lab.loaded.records.map((record) => +record[k]) : []
}
function sourceLabel(k) {
  const values = measuredValues(k)
  if (!values.length) return '練習値'
  const index = values.lastIndexOf(lab.m[k])
  return index < 0 ? '図で変更' : '実測 #' + numberOf(lab.loaded.records[index])
}
function loadedBasis() {
  const { records: [a, b], used } = lab.loaded
  const names = used.map((k) => short[k]).join('、')
  return b
    ? '前 #' + numberOf(a) + ' → 後 #' + numberOf(b) + '。共通の実測（' + names + '）だけを反映し、その他は練習用の値に固定'
    : a.date + '　#' + numberOf(a) + ' の実測（' + names + '）。それ以外は練習用の値'
}
function loadMeasurements(records, { m, ref, used }) {
  lab.loaded = { records, used }
  lab.m = m
  lab.ref = ref
  lab.k = used.find((k) => m[k] !== ref[k]) || used[0]
  lab.basis = ''
  lab.release = ''
}
function resetDrawing(reason = '') {
  lab.loaded = null
  lab.ref = base(boat.c)
  lab.m = base(boat.c)
  lab.basis = 'メーカー例をもとにした練習用の基準'
  lab.release = reason
}
function syncMeasurements() {
  if (!lab.loaded) return
  const { records, used } = lab.loaded
  const current = records.map((old) => boat.logs.find((log) => log.id === old.id))
  if (current.some((log) => !log)) return resetDrawing('元の記録を削除')
  if (current.every((log, i) => log === records[i])) return
  const view = overlay(boat.c, ...current)
  if (!view.used.length) {
    const [a, b] = current
    if (b && a.mast.trim() !== b.mast.trim()) return resetDrawing('マスト違いで解除')
    if (b && a.method.trim() !== b.method.trim()) return resetDrawing('計測条件違いで解除')
    return resetDrawing('実測の反映を解除')
  }
  // A debrief edit shouldn't undo an experiment. Rebase only on changed dimensions.
  if (used.length === view.used.length && used.every((k) =>
    view.used.includes(k) && current.every((log, i) => +log[k] === +records[i][k])
  )) {
    lab.loaded.records = current
    return
  }
  loadMeasurements(current, view)
}
function update() {
  const { m, ref, k, basis } = lab
  const f = fields(boat.c),
    diff = m[k] - ref[k]
  $('basis').textContent = '基準　' + (basis || loadedBasis())
  $('scene-caption').textContent = boat.c + ' 級・模式図'
  $('slider').step = (m[k] - f[k].min) % f[k].step === 0 ? f[k].step : 'any'
  $('slider').value = m[k]
  attr($('slider'), 'valuetext', fmt(k, m[k]))
  $('value').textContent = fmt(k, m[k])
  $('source').textContent = sourceLabel(k)
  const source = !basis && lab.loaded.used.includes(k) ? ' #' + numberOf(lab.loaded.records[0]) : ''
  $('scene-key').textContent = diff === 0
    ? lab.release || '↔ ドラッグで回転'
    : '基準' + source + '　' + (relative(k) && !ref[k] ? '0 段階' : fmt(k, ref[k]))
  $('slider').parentElement.style.setProperty('--mark', (ref[k] - f[k].min) / (f[k].max - f[k].min))
  $('minus').disabled = m[k] <= f[k].min
  $('plus').disabled = m[k] >= f[k].max
  $('diff').textContent =
    diff === 0
      ? '基準と同じ'
      : '基準比 ' + signed(diff) + (k === 'pull' ? ' pt' : relative(k) ? ' 段階' : ' mm')
  $('detail').innerHTML = detail(k, m, ref)
  $('effect-title').textContent = diff === 0 ? 'どこを見ればいい？' : 'どう変わる？'
  const note = instruction(boat.c, k)
  $('effect').textContent =
    note[k === 'pull' ? (m[k] < 0 ? 1 : m[k] > 0 ? 2 : 0) : diff === 0 ? 0 : diff < 0 ? 1 : 2]
  const changed = Object.keys(m).filter((n) => m[n] !== ref[n])
  $('plan').textContent = short[k] + 'をテーマに記録 →'
  $('recheck').textContent =
    (changed.length > 1 ? '図では複数箇所を変更中です。実艇では一つずつ試します。' : '') + note[4]
  for (const el of all('[data-tool]')) el.classList.toggle('changed', changed.includes(el.dataset.tool))
  $('changes').innerHTML = changed.length
    ? changed
        .map((n) => '<p><b>' + f[n].label + '</b>　' + fmt(n, ref[n]) + ' → ' + fmt(n, m[n]) + '</p>')
        .join('')
    : ''
  $('undo').disabled = $('freeze').disabled = !changed.length
  // An imported wedge is a measurement, even when it happens to be on the slider grid.
  const privateWedge = boat.c === '420' && measuredValues('chock').includes(m.chock)
  const practice = privateWedge ? { ...m, chock: 0 } : m
  $('trim').href = trim(boat.c, practice, lab.wind)
  $('handoff').textContent =
    (boat.c === '470'
      ? '前後プラーの練習量を引き継ぎます。'
      : privateWedge
        ? '実測から読み込んだくさびは渡さず、練習用の 0 で開きます。'
        : 'くさび 0〜20 mm を練習用の 0〜100 に換算します。') +
    '上り45°で開始します。レーキ・艇名・実測記録は送りません。'
  renderBoat()
}
function alter(value) {
  lab.m = change(boat.c, lab.m, lab.k, value)
  update()
}
$('slider').oninput = (e) => alter(Number(e.target.value))
function nudge(direction) {
  const { k, m, ref } = lab
  m[k] = nextMark(fields(boat.c)[k], m[k], direction, [ref[k], ...measuredValues(k)])
  update()
}
$('minus').onclick = () => nudge(-1)
$('plus').onclick = () => nudge(1)
$('slider').onkeydown = (e) => {
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
  if (!step) return
  e.preventDefault()
  nudge(step)
}
$('wind').onchange = (e) => {
  lab.wind = Number(e.target.value)
  update()
}
$('reset').onclick = () => {
  resetDrawing()
  update()
}
$('freeze').onclick = () => {
  lab.ref = { ...lab.m }
  lab.basis = '自分で決めた設定（このタブのみ）'
  lab.release = ''
  update()
}
$('undo').onclick = () => {
  lab.m = { ...lab.ref }
  update()
}
const svg = $('boat')
function renderBoat() {
  svg.innerHTML = draw(boat.c, lab.m, lab.ref, lab.k, lab.angle, lab.sails)
  attr(svg, 'valuenow', lab.angle)
  for (const b of all('[data-yaw]')) attr(b, 'pressed', +b.dataset.yaw === lab.angle)
  $('sails').textContent = lab.sails ? '帆を隠す' : '帆を表示'
}
$('sails').onclick = () => {
  lab.sails = !lab.sails
  renderBoat()
}
for (const v of all('[data-yaw]'))
  v.onclick = () => {
    lab.angle = Number(v.dataset.yaw)
    renderBoat()
  }
let drag
svg.onpointerdown = (e) => {
  drag = { x: e.clientX, angle: lab.angle }
  svg.setPointerCapture(e.pointerId)
}
svg.onlostpointercapture = () => (drag = null)
svg.onpointermove = (e) => {
  if (!drag) return
  const raw = drag.angle + Math.round((e.clientX - drag.x) * 0.54)
  lab.angle = ((((raw + 180) % 360) + 360) % 360) - 180
  renderBoat()
}
svg.onkeydown = (e) => {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  lab.angle =
    e.key === 'Home'
      ? -180
      : e.key === 'End'
        ? 180
        : Math.min(180, Math.max(-180, lab.angle + (e.key === 'ArrowRight' ? 5 : -5)))
  renderBoat()
}

$('plan').onclick = () => {
  if (editing()) {
    const original = boat.logs.find((l) => l.id === boat.draft.id)
    if (!confirm('編集中の変更を破棄し、保存済みの記録を参照して新しい計測を始めますか？')) return
    boat.draft = nextSession(boat.c, original)
  } else if (
    boat.draft.focus &&
    boat.draft.focus !== lab.k &&
    !confirm('下書きのテーマを変更しますか？ 実測値は変わりません。')
  )
    return
  boat.draft.focus = lab.k
  persist()
  location.hash = 'measure'
}

const meta = {
  focus: ['一つ変える箇所'],
  hypothesis: ['どう変わると予想する？', '例　レーキを短くすると、同じ上り角度でヒールを抑えられるか'],
  partner: ['並走艇・コース', '例　B艇・上り右タック'],
  direction: ['風向・振れ', '例　北東から東へ'],
  crew: ['ペア・役割', '例　ペアB・交代'],
  method: ['計測条件（基準点・ゲージの高さなど）', '同じ方法なら前回と同じ表記で記入'],
  jib: ['計測時のジブ'],
  mast: ['マスト', '型式・番号'],
  sail: ['セール', 'メインとジブの型式'],
  date: ['日付'],
  pin: ['サイドピン', '左右の穴・基準位置'],
  gauge: ['ゲージ', '例　PT-1 Metric'],
  wire: ['サイドの径・構成', '例　2.5 mm 1×7'],
  foreWire: ['前方の径・構成', '径・撚り方'],
  front: ['前方の測定箇所'],
  halyard: ['ジブハリヤード', 'どの印まで引いたか'],
  pull: ['前後プラー', '前後の別と基準印'],
  speed: ['並走艇と比べた艇速'],
  sea: ['海面'],
  angle: ['並走艇と比べた上り角度'],
  helm: ['舵の感触'],
  memo: ['今回変えたこと', '例　左右のピンを同じ位置から一段下げた'],
  result: ['走って分かったこと', '比較した艇や、風・波が変わった場面も記録'],
  next: ['次に一つ試すなら', '同じ条件で確かめたいこと'],
}
const long = ['hypothesis', 'memo', 'next', 'result', 'method']
const wide = [...long, 'partner', 'pin', 'halyard', 'pull']
const sailingConditions = ['wind', 'direction', 'sea', 'weight', 'crew', 'partner']
const sailingResults = ['speed', 'angle', 'helm', 'result', 'next']
function groups(c) {
  return [
    [
      '出艇前の作戦',
      ['date', 'focus', 'hypothesis', 'wind', 'direction', 'sea', 'partner', 'crew', 'weight', 'mast', 'sail', 'method'],
    ],
    ['マストまわり', ['rake', 'bend', 'step', 'spread', 'deflect', c === '420' ? 'chock' : 'pull']],
    [
      '張力と取り付け位置',
      ['gauge', 'wire', 'pin', 'port', 'star', 'halyard', 'jib', 'front', 'foreWire', 'fore', 'memo'],
    ],
    ['帆走後の振り返り', sailingResults],
  ]
}
function field(k, v) {
  const num = readings(boat.c)[k]
  const [label, hint] = num || meta[k]
  const prev = num && boat.logs.find((l) => l.id === v.source)
  const reading = prev?.[k]?.trim()
  const reference = reading ? '<small class="was" data-prev="' + k + '"></small>' : ''
  const value = esc(v[k]),
    at = 'name="' + k + '" id="f-' + k + '"'
  let control
  if (num)
    control =
      '<input type="number" inputmode="decimal" value="' +
      value +
      '" ' +
      at +
      ' step="any" min="' +
      num[2] +
      '" max="' +
      num[3] +
      '" placeholder="未測定"><b>' +
      hint +
      '</b>'
  else if (k === 'focus' || k === 'jib') {
    const choices = k === 'focus' ? Object.keys(fields(boat.c)) : ['揚げた', '降ろした']
    control =
      '<select ' +
      at +
      '><option value="">' +
      (k === 'focus' ? '基準・未選択' : '未記入') +
      '</option>' +
      choices.map((n) => option(n, short[n] || n, v[k])).join('') +
      '</select>'
  } else if (options[k])
    control =
      '<select ' +
      at +
      '><option value="">未記入</option>' +
      options[k].map((x) => option(x, x, v[k])).join('') +
      '</select>'
  else if (long.includes(k))
    control =
      '<textarea rows="2" ' + at + ' maxlength="2000" placeholder="' + hint + '">' + value + '</textarea>'
  else
    control =
      '<input ' +
      at +
      ' value="' +
      value +
      '" ' +
      (k === 'date' ? 'type="date" required' : 'maxlength="120" placeholder="' + hint + '"') +
      '>'
  return (
    '<label class="' +
    (wide.includes(k) ? 'wide' : '') +
    '">' +
    label +
    '<span>' +
    control +
    '</span>' +
    reference +
    (['rake', 'step'].includes(k) ? '<small hidden id="unit-' + k + '" role="alert"></small>' : '') +
    '</label>'
  )
}
function fieldGroup(keys, v) {
  return keys.map((k) => {
    if (k === 'star') return ''
    if (k !== 'port') return field(k, v)
    return '<div class="wide sides">' + field('port', v) +
      '<svg viewBox="0 0 76 94" aria-label="上が艇首。左舷、右舷の順に記入" role="img">' +
      '<text x="38" y="12" text-anchor="middle" fill="currentColor" font-size="13">艇首</text>' +
      '<path d="M38 18Q63 36 56 86Q38 91 20 86Q13 36 38 18Z" fill="var(--dit-paper)" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M38 20V51M19 58L38 51L57 58" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<circle cx="38" cy="51" r="3" fill="currentColor"/>' +
      '<path class="port" d="M1 58H20"/><path class="star" d="M56 58H75"/></svg>' +
      field('star', v) + '</div>'
  }).join('')
}
function editing() {
  const v = boat.draft
  return Object.hasOwn(v, 'id') && boat.logs.some((l) => l.id === v.id)
}
function showReference(v) {
  const box = $('previous')
  const prev = boat.logs.find((l) => l.id === v.source)
  box.hidden = !prev
  if (!prev) return
  const num = readings(boat.c)
  const items = groups(boat.c)
    .flatMap(([, keys]) => keys)
    .filter((k) => prev[k] && !['date', 'hypothesis', 'result', 'next', 'focus'].includes(k))
    .map(
      (k) =>
        '<span>' +
        (num[k] || meta[k])[0] +
        '　<b>' +
        esc(prev[k]) +
        (num[k] ? ' ' + num[k][1] : '') +
        '</b></span>',
    )
  box.innerHTML =
    '<h2>前回の記録　' +
    esc(labelOf(prev, boat.logs.length - boat.logs.indexOf(prev))) +
    '</h2>' +
    (prev.hypothesis ? '<p><b>仮説</b>　' + esc(prev.hypothesis) + '</p>' : '') +
    (prev.next ? '<p><b>次に試すこと</b>　' + esc(prev.next) + '</p>' : '') +
    (prev.result ? '<p>結果　' + esc(prev.result) + '</p>' : '') +
    '<div class="reference">' +
    items.join('') +
    '</div><p class="fine">参照用です。マストとセールを確認し、測り直した値だけを下に入れます。</p>'
  const keys = ['gauge', 'wire', 'foreWire', 'front'].filter((k) => prev[k])
  if (!keys.length) return
  const reuse = document.createElement('button')
  reuse.id = 'reuseGauge'
  reuse.textContent = '同じゲージ・ワイヤー・測定箇所を使う'
  reuse.onclick = () => {
    if (
      keys.some((k) => v[k] && v[k] !== prev[k]) &&
      !confirm('今回のゲージ・ワイヤー・測定箇所を前回と同じにしますか？')
    )
      return
    for (const k of keys) {
      v[k] = prev[k]
      $('f-' + k).value = v[k]
    }
    persist()
    feedback()
    reuse.textContent = '測定条件を転記しました。目盛は再測定'
  }
  box.append(reuse)
}
function markTopic(focus) {
  for (const label of all('#log .topic')) label.classList.remove('topic')
  for (const cue of all('#log .measure-cue')) cue.hidden = true
  if (!focus) return
  const { input, anchor } = measurePoint(boat.c, focus)
  const target = $('f-' + input)
  target.closest('label').classList.add('topic')
  if (focus === 'side') $('f-star').closest('label').classList.add('topic')
  const cue = target.closest('section').querySelector('.measure-cue')
  cue.hidden = false
  cue.textContent = short[focus] + '　' + anchor
}
// A reference under a field must obey the same comparison rules as the saved table.
function showReadings(v) {
  if (!v.source) return
  const prev = boat.logs.find((l) => l.id === v.source)
  if (!prev) return
  const num = readings(boat.c)
  for (const el of all('#log [data-prev]')) {
    const k = el.dataset.prev
    const issue = incompatible(k, prev, v)
    const unit = num[k][1]
    el.classList.toggle('ineligible', !!issue)
    el.textContent = issue
      ? '比較外（' + issue + '）'
      : '前回 ' + prev[k] + ' ' + unit
  }
}
function feedback() {
  const v = boat.draft
  const focus = v.focus
  showReadings(v)
  $('checkpoints').hidden = !focus
  $('checkpoints').textContent = focus ? short[focus] + 'を変えたら　' + instruction(boat.c, focus)[4] : ''
  if ($('log').querySelector('[aria-invalid=true]')) return
  const problems = []
  if (v.port || v.star) {
    if (!v.port || !v.star) problems.push((!v.port ? '左舷' : '右舷') + 'は未測定')
    if (incompatible('port', v, v)) problems.push('サイドの' + incompatible('port', v, v) + 'を確認')
    const diff = balance(v)
    if (!['条件違い', '—'].includes(diff))
      problems.push('右舷 − 左舷　' + diff + ' 目盛。左右を同じ高さで測り、マストの傾きも確認')
  }
  if (v.fore && incompatible('fore', v, v)) problems.push('前方の' + incompatible('fore', v, v) + 'を確認')
  $('balance').textContent = problems.join('。')
  $('balance').hidden = !problems.length
}
function measure() {
  $('invalid').hidden = true
  const v = boat.draft
  const original = boat.logs.find((log) => log.id === v.id)
  showReference(v)
  $('saveTop').textContent = original ? '記録を更新' : '記録を保存'
  const status = original
    ? ['追記・編集　' + boat.name + '　保存済み', labelOf(original, numberOf(original)) + '。']
    : ['新しい記録です。未測定の欄は空けておきます。']
  if (!locked) status.push('下書きは自動保存します。')
  $('editStatus').innerHTML = status.map(text => '<span>' + esc(text) + '</span>').join(' ')
  $('log').innerHTML =
    groups(boat.c)
      .map(([name, keys], i) => {
        let note = ''
        if (i === 0) note = '<p id="checkpoints" class="field-note"></p>'
        if (i === 3)
          note =
            '<p>同じ相手と上りを並走し、位置を入れ替えてもう一度。角度を揃えたときの艇速と、艇速を揃えたときの角度を比べます。</p>'
        if (i === 1)
          note =
            '<details><summary>実艇での測り方を見る</summary>' +
            ['rake', 'bend', 'step', 'spread', 'deflect', boat.c === '420' ? 'chock' : 'pull']
              .map((k) => '<p><b>' + short[k] + '</b>　' + instruction(boat.c, k)[3] + '</p>')
              .join('') +
            '</details>'
        if (i === 2)
          note =
            '<p class="fine">左右は同じゲージ・同じ高さで測ります。径と構成は「2.5 mm 1×7」のように記入。前方は測ったワイヤーを選び、ハリヤードの印と区別します。</p>'
        return (
          '<section class="panel" id="part-' +
          i +
          '"><h2 tabindex="-1">' +
          name +
          '</h2>' +
          (i === 1 || i === 2 ? '<p class="measure-cue" hidden></p>' : '') +
          note +
          '<div class="grid">' +
          fieldGroup(keys, v) +
          '</div>' +
          (i === 2 ? '<p class="field-note" id="balance" role="status"></p>' : '') +
          '</section>'
        )
      })
      .join('') +
    '<div class="actions save"><button type="submit" class="primary">' +
    $('saveTop').textContent +
    '</button></div>'
  markTopic(v.focus)
  feedback()
  for (const k of ['rake', 'step']) {
    const el = $('f-' + k)
    if (suspectUnit(k, el.value)) el.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
for (const jump of all('[data-jump]')) {
  jump.onclick = () => {
    const heading = $(jump.dataset.jump).querySelector('h2')
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
  }
}
function replaceDraft() {
  const v = boat.draft
  const base = boat.logs.find((l) => l.id === v.id) || blank(boat.c)
  return (
    ($('invalid').hidden && !Object.keys(base).some((k) => base[k] !== v[k])) ||
    confirm('入力中の下書きを置き換えますか？ 保存した記録は残ります。')
  )
}
$('clear').onclick = () => {
  if (!replaceDraft()) return
  boat.draft = blank(boat.c)
  persist()
  measure()
}
const invalidFields = () => all('#log [aria-invalid=true]')
$('review').onclick = () => {
  const first = invalidFields()[0]
  first.focus({ preventScroll: true })
  first.scrollIntoView({ block: 'center' })
}
function showIssues() {
  const fields = invalidFields()
  $('invalid').hidden = !fields.length
  if (!fields.length) return
  const pending = fields.filter((el) => $('unit-' + el.name)?.hidden === false)
  const message = []
  if (pending.length)
    message.push(pending.map((el) => short[el.name]).join('・') + 'は mm で入力してください。')
  if (fields.length > pending.length) message.push('数値や日付の入力エラーは下書きに残りません。')
  $('issue').textContent = message.join(' ')
}
$('log').oninput = (e) => {
  const el = e.target
  if (el.type === 'date') {
    el.setCustomValidity(
      el.value && !/^\d{4}-\d{2}-\d{2}$/.test(el.value) ? '年は4桁で入力してください。' : '',
    )
  }
  if (el.type === 'number') {
    el.setCustomValidity('')
    try {
      parseReading(el.value)
      if (el.value.length > 2000) throw Error()
    } catch {
      el.setCustomValidity('指数表記を使わず、数字と小数点で入力してください。')
    }
    const hint = $('unit-' + el.name)
    if (hint) {
      el.removeAttribute('aria-describedby')
      hint.hidden = !el.validity.valid || !suspectUnit(el.name, el.value)
      if (!hint.hidden) {
        const mm = Number((+el.value * 1000).toFixed(3))
        hint.textContent = mm <= +el.max
          ? el.value + ' m なら ' + mm + ' mm と入力'
          : '単位は mm です。桁数を確認してください。'
        el.setAttribute('aria-describedby', hint.id)
        el.setCustomValidity(hint.textContent)
        // Valid in the draft format, but never commit or silently convert a suspected unit error.
        if (boat.draft[el.name] !== el.value) {
          boat.draft[el.name] = el.value
          persist()
        }
      }
    }
  }
  if (!el.validity.valid) {
    if (['port', 'star', 'fore'].includes(el.name)) {
      $('balance').textContent = '目盛を見直してください。赤枠の値は保存されません。'
      $('balance').hidden = false
    }
    el.setAttribute('aria-invalid', 'true')
    showIssues()
    return
  }
  el.removeAttribute('aria-invalid')
  showIssues()
  if (el.name) {
    boat.draft[el.name] = el.value
    if (el.name === 'focus') markTopic(el.value)
    feedback()
    persist()
  }
}
$('log').onsubmit = (e) => {
  e.preventDefault()
  const v = { ...Object.fromEntries(new FormData(e.target)), source: boat.draft.source }
  try {
    check(boat.c, v, true)
  } catch (err) {
    alert(err.message)
    return
  }
  if (editing()) {
    v.id = boat.draft.id
    boat.logs[boat.logs.findIndex((l) => l.id === v.id)] = v
  } else {
    v.id = crypto.randomUUID()
    boat.logs.unshift(v)
    rememberPair(boat.id, null)
  }
  boat.draft = blank(boat.c)
  const ok = persist()
  location.hash = 'history'
  toast(ok ? 'このブラウザに保存しました。' : 'タブ内のみに残っています。全艇をファイルに保存してください。')
}
const labelOf = (v, i) =>
  v.date + '　#' + i + (v.wind ? '　' + v.wind + '\u00a0kt' : '') + (v.rake ? '　' + v.rake + '\u00a0mm' : '')

// Prefer this tab's pair. After a restart recover the last explicit selection on this device.
const pairKey = (id) => key + '.pair.' + id
function selectedPair({ id, logs }) {
  for (const storage of ['sessionStorage', 'localStorage']) {
    try {
      const saved = JSON.parse(window[storage].getItem(pairKey(id)))
      if (saved?.latest !== logs[0].id) continue
      const a = logs.findIndex((l) => l.id === saved.a)
      const b = logs.findIndex((l) => l.id === saved.b)
      if (a >= 0 && b >= 0 && a !== b) return [a, b]
    } catch {
      // Storage may be disabled independently for each scope.
    }
  }
  const before = logs.findIndex((l) => l.id === logs[0].source)
  return [before > 0 ? before : 1, 0]
}
function rememberPair(id, pair, device = true) {
  for (const storage of ['sessionStorage', 'localStorage']) {
    if (storage === 'localStorage' && (!device || locked)) continue
    try {
      if (pair) window[storage].setItem(pairKey(id), JSON.stringify(pair))
      else window[storage].removeItem(pairKey(id))
    } catch {
      // The view preference is optional and never part of the backup.
    }
  }
}
function logSummary(l) {
  const line = (name, value) => value ? '<p><b>' + name + '</b>　' + esc(value) + '</p>' : ''
  const gauge = (side, value) =>
    '<span>' + side + ' ' + (value ? esc(value) + ' 目盛' : '未測定') + '</span>'
  return (
    line('仮説', l.hypothesis) +
    line('調整', [short[l.focus], l.memo].filter(Boolean).join('　')) +
    line('計測条件', l.method) +
    (l.port || l.star
      ? '<p><b>サイド</b><span>' + gauge('左舷', l.port) + '　' + gauge('右舷', l.star) + '</span></p>'
      : '') +
    line('用具', [l.mast, l.sail].filter(Boolean).join('　')) +
    line('並走', [l.partner, l.speed && '艇速 ' + l.speed, l.angle && '角度 ' + l.angle].filter(Boolean).join('　')) +
    line('観察', [l.helm, l.result].filter(Boolean).join('　')) +
    line('次回', l.next)
  )
}
function historyPage() {
  const logs = boat.logs
  $('history').classList.toggle('single', logs.length < 2)
  $('jumpLogs').hidden = logs.length < 2
  $('count').textContent = 'この艇の記録　' + logs.length + ' 件'
  $('logs').innerHTML =
    logs
      .map(
        (l, i) =>
          '<article data-id="' +
          l.id +
          '"><h3>' +
          esc(labelOf(l, logs.length - i)) +
          '</h3>' +
          logSummary(l) +
          '<div class="actions">' +
          button('追記・編集', 'edit') +
          button('次回に使う', 'copy') +
          button('図で試す', 'test') +
          button('削除', 'delete') +
          '</div></article>',
      )
      .join('') ||
    '<p>まず艇を選び、出艇前の設定を一つ記録します。帰着後は「追記・編集」で結果を残せます。</p>'
  if (logs.length < 2) {
    $('compare').innerHTML =
      '<p>同じ艇で2件記録すると、レーキや左右の目盛の差と、走りの変化を並べて確認できます。</p>'
    if (logs.length === 1)
      $('compare').innerHTML += '<p>「次回に使う」で前回の設定を見ながら、今回の実測を記録できます。</p>'
    return
  }
  const [before, after] = selectedPair(boat)
  const list = (id, label, i) =>
    '<label>' +
    label +
    '<select id="' +
    id +
    '">' +
    logs.map((l, n) => option(n, l.date + '　#' + (logs.length - n), i)).join('') +
    '</select></label>'
  $('compare').innerHTML =
    '<div class="pair">' +
    list('a', '調整前', before) +
    list('b', '調整後', after) +
    '</div><div id="table"></div>'
  $('a').onchange = $('b').onchange = () => compare(true)
  compare()
}
function comparisonNotes(a, b, num) {
  const label = (k) => (num[k] || meta[k])[0]
  const { count, changed, missing } = differences(boat.c, a, b)
  const excluded = new Map()
  for (const k of Object.keys(num)) {
    if (!a[k].trim() || !b[k].trim()) continue
    const reason = incompatible(k, a, b)
    if (reason) {
      if (!excluded.has(reason)) excluded.set(reason, [])
      excluded.get(reason).push(label(k))
    }
  }
  const warnings = [],
    different = [],
    unknown = []
  for (const k of [...sailingConditions, 'mast', 'sail', 'method']) {
    const left = a[k].trim(),
      right = b[k].trim()
    if (!left || !right) {
      if (['wind', 'sea', 'partner'].includes(k) || left || right) unknown.push(label(k))
    } else if (num[k] ? +left !== +right : left !== right) {
      if (k === 'wind') warnings.push('風速が違います（' + Number(left) + ' → ' + Number(right) + ' kt）')
      else different.push(label(k))
    }
  }
  if (different.length) warnings.push(different.join('、') + 'が違います')
  if (unknown.length) warnings.push(unknown.join('、') + 'が未記入')
  const diff = (k) => {
    const value = num[k] ? ' ' + delta(k, a, b) + ' ' + num[k][1] : ''
    return '<span>' + label(k) + value + '</span>'
  }
  const summary = changed.length
    ? (a.mast.trim() === b.mast.trim() && a.method.trim() ? '設定の差' : '記入値の差') + '　' + changed.map(diff).join('、')
    : count
      ? '比較できた' + count + '項目に差はありません。'
      : '比較できる共通の測定値・設定がありません。'
  const raced = a.speed || b.speed || a.angle || b.angle
  const observed = raced || a.helm || b.helm || a.result.trim() || b.result.trim()
  const lines = ['<p class="summary"><b>' + summary + '</b></p>']
  if (changed.includes('rake')) lines.push(rakeScale(a.rake, b.rake))
  for (const [reason, names] of excluded)
    lines.push('<p class="exception">比較外　' + names.join('、') + '（' + reason + '）</p>')
  if (missing.length) {
    const which = (k) => label(k) + (a[k].trim() ? '（前のみ）' : '（後のみ）')
    lines.push('<p class="exception">片方のみ　' + missing.map(which).join('、') + '</p>')
  }
  if (warnings.length) {
    lines.push('<div class="conditions"><p class="caution">' + warnings.join(' ／ ') + '</p>')
    const changes = ['sea', 'partner', 'direction', 'crew']
      .filter((k) => different.includes(label(k)) && Math.max(a[k].length, b[k].length) <= 22)
      .map((k) => '<div><strong>' + (k === 'partner' ? '並走' : label(k)) + '</strong><span>' + esc(a[k]) +
        '</span><span aria-hidden="true">→</span><span>' + esc(b[k]) + '</span></div>')
    lines.push(changes.join('') + '</div>')
  }
  if (raced) lines.push('<p>艇速・角度は各回の並走艇が基準。</p>')
  if (changed.length > 1) {
    lines.push('<p>意図した変更と、連動した可能性のある差を分けて確認しましょう。</p>')
  } else if (observed && changed.length && (warnings.length || excluded.size || missing.length)) {
    lines.push('<p class="caution">' + label(changed[0]) + 'だけの効果とは言えません。</p>')
  }
  return '<div class="observations">' + lines.join('') + '</div>'
}
// A cropped measuring tape, not a displacement of the masthead. Use an explicit mm axis.
function rakeScale(before, after) {
  const a = Number(before), b = Number(after)
  const gap = Math.abs(a - b)
  if (gap < 0.001 || [a, b].some((n) => String(n).length > 7)) return ''
  const unit = 10 ** Math.floor(Math.log10(gap / 4))
  const step = [1, 2, 5, 10].map((n) => n * unit).find((n) => n * 5 >= gap) ?? gap
  const low = Math.floor(Math.min(a, b) / step) - 1
  const high = Math.ceil(Math.max(a, b) / step) + 1
  const pos = (v) => 8 + 84 * (v / step - low) / (high - low)
  const tick = (n) => Number((n * step).toFixed(5))
  const point = (v, title) =>
    '<span style="left:' + pos(v) + '%">' + title + ' ' + v + '</span>'
  return '<div class="rake-scale" role="img" aria-label="レーキ実測、前 ' + a + ' mm、後 ' + b + ' mm">' +
    '<div>' + Array.from({ length: high - low + 1 }, (_, i) =>
      '<i style="left:' + pos((low + i) * step) + '%"></i>').join('') +
    point(a, '前') + point(b, '後') + '</div>' +
    '<small>' + tick(low) + '</small><small>1目盛 ' + tick(1) + ' mm</small><small>' + tick(high) + '</small></div>'
}
function compare(selected = false) {
  const a = boat.logs[+$('a').value],
    b = boat.logs[+$('b').value]
  if (a === b) {
    $('table').textContent = '別々の記録を選んでください。'
    return
  }
  rememberPair(boat.id, { latest: boat.logs[0].id, a: a.id, b: b.id }, selected)
  const num = readings(boat.c)
  const sailingKeys = [...sailingConditions, ...sailingResults]
  const setupKeys = groups(boat.c)
    .flatMap(([, keys]) => keys)
    .filter((k) => !sailingKeys.includes(k))
  // Put the readings next to the decision about which differences are comparable.
  const ordered = (keys) => [...keys.filter((k) => num[k]), ...keys.filter((k) => !num[k])]
  const blocks = [
    ['設定・実測', ordered(setupKeys)],
    ['帆走', sailingKeys],
  ]
  const number = (log) => boat.logs.length - boat.logs.indexOf(log)
  let s = '<table aria-label="設定と帆走の比較。差は後から前を引いた値">'
  for (const [title, keys] of blocks) {
    if (!keys.some((k) => a[k] || b[k])) continue
    s +=
      '<tbody><tr><th scope="rowgroup">' +
      title +
      '</th><th scope="col">前 #' +
      number(a) +
      '</th><th scope="col">後 #' +
      number(b) +
      '</th><th scope="col">差</th></tr>'
    for (const k of keys) {
      if (!a[k] && !b[k]) continue
      const label = num[k] ? num[k][0] + ' <span>(' + num[k][1] + ')</span>' :
        k === 'method' ? '計測条件' : meta[k][0]
      s +=
        (num[k] ? '<tr class="quantity">' : '<tr>') + '<th scope="row">' +
        label +
        '</th><td>' +
        esc((k === 'focus' ? short[a[k]] : a[k]) || '—') +
        '</td><td>' +
        esc((k === 'focus' ? short[b[k]] : b[k]) || '—') +
        '</td><td>' +
        (num[k] ? delta(k, a, b) : '') +
        '</td></tr>'
    }
    s += '</tbody>'
  }
  $('table').innerHTML =
    comparisonNotes(a, b, num) +
    s +
    '</table><p class="fine">差は「後 − 前」。— は未記入または比較できない値、0 は実測のゼロまたは差なしです。目盛は同一のゲージ・径・構成で比較します。前方は測定箇所とジブの状態も揃えます。</p>'
  const view = overlay(boat.c, a, b)
  const { m, ref, used } = view
  const changed = used.filter((k) => ref[k] !== m[k])
  if (!changed.length) {
    if (a.mast.trim() !== b.mast.trim() || a.method.trim() !== b.method.trim())
      $('table').querySelector('.observations').insertAdjacentHTML(
        'beforeend', '<p>図の重ね合わせには同じマスト・計測条件を使います。</p>',
      )
    return
  }
  const preview = document.createElement('button')
  preview.textContent = '2回の実測を図に重ねる'
  preview.className = 'primary overlay'
  preview.onclick = () => {
    loadMeasurements([a, b], view)
    lab.angle = 0
    lab.sails = false
    location.hash = 'lab'
    toast('共通の実測　' + used.map((k) => short[k]).join('、') + '。その他は練習用です。')
  }
  $('table').querySelector('table').before(preview)
}
$('logs').onclick = (e) => {
  const action = e.target.dataset.action
  if (!action) return
  const id = e.target.closest('article').dataset.id
  const v = boat.logs.find((l) => l.id === id)
  if (action === 'delete') {
    if (!confirm(v.date + ' の記録を削除しますか？ この操作は取り消せません。')) return
    boat.logs = boat.logs.filter((l) => l !== v)
    for (const item of [...boat.logs, boat.draft]) if (item.source === id) item.source = ''
    if (boat.draft.id === id) delete boat.draft.id
    persist()
    historyPage()
    return
  }
  if (action === 'test') {
    const view = overlay(boat.c, v)
    const { used } = view
    if (!used.length)
      return alert('図に反映できる範囲の寸法がありません。実測の目盛は相対表示には変換しません。')
    loadMeasurements([v], view)
    location.hash = 'lab'
    toast('実測　' + used.map((k) => short[k]).join('、') + '。その他は練習用です。')
    return
  }
  if (!replaceDraft()) return
  boat.draft = action === 'copy' ? nextSession(boat.c, v) : { ...v }
  persist()
  location.hash = 'measure'
}
function download(data, filename) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  link.download = filename + today() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
$('export').onclick = () => download(archive(boats, boat.id), 'RIG-NOTE-')
$('rescue').onclick = () => download(last, 'RIG-NOTE-raw-')
$('import').onclick = () => $('upload').click()
$('upload').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  try {
    const raw = await file.text()
    const list = restore(raw)
    const saved = JSON.parse(raw).selected
    const active = activeBoat(list, saved || boat.id, saved ? undefined : boat.c)
    if (locked && !unreadable)
      throw Error('このタブは書き込みを停止しています。開き直してから復元してください。')
    const total = list.reduce((count, b) => count + b.logs.length, 0)

    if (
      !confirm(
        '全艇の記録と下書きをバックアップの ' +
          list.length +
          ' 艇・' +
          total +
          ' 件に置き換えます。復元後は「' +
          active.name +
          '」を開きます。' +
          (unreadable ? '読み込めなかった元データも消えます。退避しましたか？ ' : '') +
          '今のデータは残りません。復元しますか？',
      )
    )
      return
    if (unreadable) locked = false
    const previous = boats,
      old = boat
    boats = list
    boat = active
    if (!persist()) {
      boats = previous
      boat = old
      if (unreadable) locked = true
      return
    }
    unreadable = false
    $('rescue').hidden = true
    labs.clear()
    memory.clear()
    for (const b of boats) rememberPair(b.id, null)
    select(boat)
    toast('全艇の記録を復元しました。')
  } catch (err) {
    alert('復元できませんでした。' + err.message)
  }
}
select(boat)

function verifyShell() {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    const timeout = setTimeout(() => {
      channel.port1.close()
      reject()
    }, 15000)
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timeout)
      channel.port1.close()
      if (data === true) resolve()
      else reject()
    }
    navigator.serviceWorker.controller.postMessage('rig-note:ready', [channel.port2])
  })
}
if ('serviceWorker' in navigator) {
  $('connection').textContent = 'オフライン用ファイルを確認中'
  const pending = setTimeout(() => {
    $('connection').textContent = 'オフライン利用は未確認です'
  }, 20000)
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      if (!navigator.serviceWorker.controller) {
        return new Promise((resolve) =>
          navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
        )
      }
    })
    .then(verifyShell)
    .then(() => {
      clearTimeout(pending)
      const status = () => {
        $('connection').textContent = navigator.onLine
          ? 'オフライン利用の準備完了'
          : 'オフライン・保存先はこのブラウザ'
      }
      status()
      window.addEventListener('online', status)
      window.addEventListener('offline', status)
    })
    .catch(() => {
      clearTimeout(pending)
      $('connection').textContent = '再読込には通信が必要です'
    })
}
