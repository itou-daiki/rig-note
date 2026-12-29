import {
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
  setup,
  trim,
  overlay,
} from './rig.js'
import { draw, detail } from './diagram.js'
import { notes, guide } from './notes.js'

const $ = (id) => document.getElementById(id)
const all = (s) => [...document.querySelectorAll(s)]
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
const attr = (el, key, val) => el.setAttribute('aria-' + key, val)
const button = (label, id) => '<button type="button" data-action="' + id + '">' + label + '</button>'
const option = (value, name, active) =>
  '<option value="' + esc(value) + '"' + (active === value ? ' selected' : '') + '>' + esc(name) + '</option>'
let timer
function toast(s) {
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => ($('toast').hidden = true), 3700)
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
  locked = false
try {
  last = localStorage.getItem(key)
  if (last) {
    const data = JSON.parse(last)
    boats = restore(last)
    selected = data.selected
  }
} catch {
  locked = true
  warn(
    '保存データを読み込めません。以前の内容を保護するため書き込みを止めました。新しい記録は「全艇を保存」で書き出してください。',
  )
}
boats ??= samples()
let boat = boats.find((b) => b.id === selected) || boats[0]
const requested = new URLSearchParams(location.search).get('boat')
if (['420', '470'].includes(requested)) boat = boats.find((b) => b.c === requested) || boat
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
  boat = b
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
  const f = fields(boat.c)
  $('tools').innerHTML = Object.keys(f)
    .map((k) => '<button data-tool="' + k + '">' + short[k] + '</button>')
    .join('')
  $('wind').innerHTML = Array.from({ length: 15 }, (_, i) => option(i + 4, i + 4 + ' kt', lab.wind)).join('')
  $('scene-caption').textContent = boat.c + ' 級'
  $('handoff').textContent =
    (boat.c === '420'
      ? 'くさびの厚さを 0〜20 mm から練習用の 0〜100 に置き換えます。'
      : '前後のプラーを練習用の操作量で引き継ぎます。') + '上り45°で開始します。レーキや実測値は送りません。'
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
  $('how').textContent = notes[k][3]
  $('recheck').textContent = notes[k][4]
  $('low').textContent = notes[k][5]
  $('high').textContent = notes[k][6]
  $('method').open = false
  update()
}
function update() {
  const { m, ref, k, basis } = lab
  const f = fields(boat.c),
    diff = m[k] - ref[k]
  $('basis').textContent = '基準　' + basis
  $('slider').step = (m[k] - f[k].min) % f[k].step === 0 ? f[k].step : 'any'
  $('slider').value = m[k]
  attr($('slider'), 'valuetext', fmt(k, m[k]))
  $('value').textContent = fmt(k, m[k])
  $('minus').disabled = m[k] <= f[k].min
  $('plus').disabled = m[k] >= f[k].max
  $('diff').textContent =
    diff === 0
      ? '基準と同じ'
      : '基準比 ' + signed(diff) + (k === 'pull' ? ' pt' : relative(k) ? ' 段階' : ' mm')
  $('detail').innerHTML = detail(k, m, ref)
  $('effect-title').textContent = diff === 0 ? 'どこを見ればいい？' : 'どう変わる？'
  $('effect').textContent =
    notes[k][k === 'pull' ? (m[k] < 0 ? 1 : m[k] > 0 ? 2 : 0) : diff === 0 ? 0 : diff < 0 ? 1 : 2]
  const changed = Object.keys(m).filter((n) => m[n] !== ref[n])
  for (const el of all('[data-tool]')) el.classList.toggle('changed', changed.includes(el.dataset.tool))
  $('changes').innerHTML = changed.length
    ? changed
        .map((n) => '<p><b>' + f[n].label + '</b>　' + fmt(n, ref[n]) + ' → ' + fmt(n, m[n]) + '</p>')
        .join('')
    : ''
  $('undo').disabled = $('freeze').disabled = !changed.length
  $('trim').href = trim(boat.c, m, lab.wind)
  renderBoat()
}
function alter(value) {
  lab.m = change(boat.c, lab.m, lab.k, value)
  update()
}
$('slider').oninput = (e) => alter(Number(e.target.value))
for (const sign of [-1, 1])
  $(sign === 1 ? 'plus' : 'minus').onclick = () => {
    const step = fields(boat.c)[lab.k].step
    alter((sign > 0 ? Math.floor(lab.m[lab.k] / step) + 1 : Math.ceil(lab.m[lab.k] / step) - 1) * step)
  }
$('wind').onchange = (e) => {
  lab.wind = Number(e.target.value)
  update()
}
$('reset').onclick = () => {
  lab.ref = base(boat.c)
  lab.m = base(boat.c)
  lab.basis = 'メーカー例をもとにした練習用の基準'
  update()
}
$('freeze').onclick = () => {
  lab.ref = { ...lab.m }
  lab.basis = '自分で決めた設定（このタブのみ）'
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
  attr($('sails'), 'pressed', lab.sails)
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

const meta = {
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
const long = ['memo', 'next', 'result']
function groups(c) {
  return [
    ['出艇前の条件', ['date', 'wind', 'sea', 'weight', 'mast', 'sail']],
    ['マストまわり', ['rake', 'bend', 'step', 'spread', 'deflect', c === '420' ? 'chock' : 'pull']],
    [
      '張力と取り付け位置',
      ['gauge', 'wire', 'pin', 'port', 'star', 'halyard', 'front', 'foreWire', 'fore', 'memo'],
    ],
    ['帆走後の振り返り', ['speed', 'angle', 'helm', 'result', 'next']],
  ]
}
function field(k, v) {
  const num = readings(boat.c)[k]
  const [label, hint] = num || meta[k]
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
  else if (options[k])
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
    '<label class="' + (long.includes(k) ? 'wide' : '') + '">' + label + '<span>' + control + '</span></label>'
  )
}
function editing() {
  const v = boat.draft
  return Object.hasOwn(v, 'id') && boat.logs.some((l) => l.id === v.id)
}
function measure() {
  $('invalid').hidden = true
  const v = boat.draft
  $('editStatus').textContent =
    (editing()
      ? '保存した記録を編集中。保存するとこの記録を更新します。'
      : '新しい記録です。測っていない項目は空欄のままにします。') + ' 下書きはこの端末に保存します。'
  $('log').innerHTML =
    groups(boat.c)
      .map(([name, keys], i) => {
        let note = ''
        if (i === 1)
          note =
            '<details><summary>測り方を見る</summary>' +
            ['rake', 'bend', 'step', 'spread', 'deflect', boat.c === '420' ? 'chock' : 'pull']
              .map((k) => '<p><b>' + short[k] + '</b>　' + notes[k][3] + '</p>')
              .join('') +
            '</details>'
        if (i === 2)
          note =
            '<p class="fine">同じゲージで測った目盛を記録します。機種や径・構成が違うときは差を表示しません。前方のワイヤーは測定箇所も選びます。</p>'
        return (
          '<section class="panel"><h2>' +
          name +
          '</h2>' +
          note +
          '<div class="grid">' +
          keys.map((k) => field(k, v)).join('') +
          '</div></section>'
        )
      })
      .join('') +
    '<div class="actions save"><button type="submit" class="primary">' +
    (editing() ? '記録を更新' : '記録を保存') +
    '</button></div>'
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
$('log').oninput = (e) => {
  const el = e.target
  if (!el.validity.valid) {
    el.setAttribute('aria-invalid', 'true')
    $('invalid').hidden = false
    return
  }
  el.removeAttribute('aria-invalid')
  $('invalid').hidden = !$('log').querySelector('[aria-invalid=true]')
  if (el.name) {
    boat.draft[el.name] = el.value
    persist()
  }
}
$('log').onsubmit = (e) => {
  e.preventDefault()
  const v = Object.fromEntries(new FormData(e.target))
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
  }
  boat.draft = blank(boat.c)
  const ok = persist()
  location.hash = 'history'
  toast(ok ? 'このブラウザに保存しました。' : 'タブ内のみに残っています。全艇をファイルに保存してください。')
}
const labelOf = (v, i) =>
  v.date + '　#' + i + (v.wind ? '　' + v.wind + ' kt' : '') + (v.rake ? '　' + v.rake + ' mm' : '')
function historyPage() {
  const logs = boat.logs
  $('count').textContent = 'この艇の記録　' + logs.length + ' 件'
  $('logs').innerHTML =
    logs
      .map(
        (l, i) =>
          '<article data-id="' +
          l.id +
          '"><h3>' +
          esc(labelOf(l, logs.length - i)) +
          '</h3><p>' +
          esc(l.memo || l.sail) +
          '</p><p>' +
          esc(l.result) +
          '</p><div class="actions">' +
          button('追記・編集', 'edit') +
          button('複製', 'copy') +
          button('図で試す', 'test') +
          button('削除', 'delete') +
          '</div></article>',
      )
      .join('') || '<p>まず艇を選び、出艇前の設定を一つ記録します。帰着後は「追記・編集」で結果を残せます。</p>'
  if (logs.length < 2) {
    $('compare').innerHTML =
      '<p>同じ艇で2件記録すると、レーキや左右の目盛の差と、走りの変化を並べて確認できます。</p>'
    if (logs.length === 1)
      $('compare').innerHTML +=
        '<p>「複製」を押すと、前回の艤装を引き継いで新しい記録を作れます。測り直した値を入力してください。</p>'
    return
  }
  const list = (id, label, i) =>
    '<label>' +
    label +
    '<select id="' +
    id +
    '">' +
    logs.map((l, n) => option(n, labelOf(l, logs.length - n), i)).join('') +
    '</select></label>'
  $('compare').innerHTML =
    '<div class="pair">' + list('a', '調整前', 1) + list('b', '調整後', 0) + '</div><div id="table"></div>'
  $('a').onchange = $('b').onchange = compare
  compare()
}
function compare() {
  const a = boat.logs[+$('a').value],
    b = boat.logs[+$('b').value]
  if (a === b) {
    $('table').textContent = '別々の記録を選んでください。'
    return
  }
  const num = readings(boat.c)
  let s = '<table><thead><tr><th>項目</th><th>前</th><th>後</th><th>差</th></tr></thead><tbody>'
  for (const [, keys] of groups(boat.c)) {
    for (const k of keys) {
      if (!a[k] && !b[k]) continue
      const label = num[k] ? num[k][0] + ' (' + num[k][1] + ')' : meta[k][0]
      s +=
        '<tr><th>' +
        label +
        '</th><td>' +
        esc(a[k] || '—') +
        '</td><td>' +
        esc(b[k] || '—') +
        '</td><td>' +
        (num[k] ? delta(k, a, b) : '') +
        '</td></tr>'
    }
  }
  $('table').innerHTML =
    s +
    '</tbody></table><p class="fine">差は「後 − 前」。目盛はゲージ、ワイヤー、測定箇所が未記入または異なるとき「条件違い」と表示します。風や波、乗員の違いにも注意しましょう。</p>'
  const { m, ref, used } = overlay(boat.c, a, b)
  const changed = used.filter((k) => ref[k] !== m[k])
  if (!changed.length) return
  const preview = document.createElement('button')
  preview.textContent = '2回の実測を図に重ねる'
  preview.className = 'primary overlay'
  preview.onclick = () => {
    lab.ref = ref
    lab.m = m
    lab.k = changed[0]
    lab.basis =
      '前 #' +
      (boat.logs.length - boat.logs.indexOf(a)) +
      ' → 後 #' +
      (boat.logs.length - boat.logs.indexOf(b)) +
      '。共通の実測（' +
      used.map((k) => short[k]).join('、') +
      '）だけを反映し、その他は練習用の値に固定'
    lab.angle = 0
    lab.sails = false
    location.hash = 'lab'
    toast('共通の実測を反映　' + used.map((k) => short[k]).join('、'))
  }
  $('table').prepend(preview)
}
$('logs').onclick = (e) => {
  const action = e.target.dataset.action
  if (!action) return
  const id = e.target.closest('article').dataset.id
  const v = boat.logs.find((l) => l.id === id)
  if (action === 'delete') {
    if (!confirm(v.date + ' の記録を削除しますか？ この操作は取り消せません。')) return
    boat.logs = boat.logs.filter((l) => l !== v)
    persist()
    historyPage()
    return
  }
  if (action === 'test') {
    const m = setup({ c: boat.c, draft: v })
    const used = Object.keys(m).filter((k) => !relative(k) && k !== 'pull' && v[k] !== '' && m[k] === +v[k])
    if (!used.length)
      return alert('図に反映できる範囲の寸法がありません。実測の目盛は相対表示には変換しません。')
    lab.ref = { ...m }
    lab.m = m
    lab.k = used[0]
    lab.basis = v.date + ' の実測（' + used.map((k) => short[k]).join('、') + '）。それ以外は練習用の値'
    location.hash = 'lab'
    toast('反映した項目　' + used.map((k) => short[k]).join('、'))
    return
  }
  if (!replaceDraft()) return
  boat.draft = { ...v }
  if (action === 'copy') {
    delete boat.draft.id
    boat.draft.date = today()
    for (const k of ['wind', 'sea', 'memo', 'speed', 'angle', 'helm', 'result', 'next']) boat.draft[k] = ''
  }
  persist()
  location.hash = 'measure'
}
$('export').onclick = () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([archive(boats)], { type: 'application/json' }))
  link.download = 'RIG-NOTE-' + today() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
$('import').onclick = () => $('upload').click()
$('upload').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  try {
    const list = restore(await file.text())
    if (
      !confirm(
        '全艇の記録と下書きをバックアップの ' +
          list.length +
          ' 艇に置き換えます。今のデータは残りません。復元しますか？',
      )
    )
      return
    if (locked) throw Error('このタブは書き込みを停止しています。開き直してから復元してください。')
    const previous = boats,
      old = boat
    boats = list
    boat = boats.find((b) => b.c === old.c)
    if (!persist()) {
      boats = previous
      boat = old
      return
    }
    labs.clear()
    memory.clear()
    select(boat)
    toast('全艇の記録を復元しました。')
  } catch (err) {
    alert('復元できませんでした。' + err.message)
  }
}
select(boat)
