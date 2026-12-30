import { rigPoint } from './rig.js'

const ink = '#10314a',
  gold = '#ffac51',
  ice = '#d1eef2',
  teal = '#47e1d3'
const fmt = (x) => Math.round(x * 10) / 10
const pair = (p) => p.map(fmt).join(',')
const path = (pts, color, w, fill = 'none', extra = '') =>
  '<path d="M' +
  pts.map(pair).join(' L') +
  '" stroke="' +
  color +
  '" stroke-width="' +
  w +
  '" fill="' +
  fill +
  '" ' +
  extra +
  '/>'
const poly = (pts, fill, color = ink, w = 1) => path([...pts, pts[0]], color, w, fill)
const text = (x, y, s, color = ice, size = 13, a = 'start', attr = '') =>
  '<text x="' +
  fmt(x) +
  '" y="' +
  fmt(y) +
  '" font-size="' +
  size +
  '" fill="' +
  color +
  '" text-anchor="' +
  a +
  '" ' +
  attr +
  '>' +
  s +
  '</text>'
const dot = (p, r, col, stroke = ink) =>
  '<circle cx="' +
  fmt(p[0]) +
  '" cy="' +
  fmt(p[1]) +
  '" r="' +
  r +
  '" fill="' +
  col +
  '" stroke="' +
  stroke +
  '" stroke-width="1.4"/>'
const dashed = 'stroke-dasharray="5 5"'
const points = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const gradient = (id, a, b) =>
  '<linearGradient id="' +
  id +
  '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' +
  a +
  '"/><stop offset="1" stop-color="' +
  b +
  '"/></linearGradient>'
export function draw(c, m, ref, k, angle, sails) {
  const small = c === '420',
    L = small ? 4200 : 4700
  const scale = 392 / rigPoint(c, ref, 1).z
  const rad = (angle * Math.PI) / 180,
    cos = Math.cos(rad),
    sin = Math.sin(rad)
  const project = (x, y = 0, z = 0) => {
    const X = x - L * 0.53
    return [265 + scale * (X * cos - y * sin), 428 - scale * (z * 0.977 + (X * sin + y * cos) * 0.215)]
  }
  const mast = (a, t, y = 0, dx = 0) => {
    const p = rigPoint(c, a, t)
    return project(p.x + dx, y, p.z)
  }
  const top = mast(m, 1),
    heel = mast(m, 0),
    stern = project(0),
    bow = project(L)
  const spread = (a, s) => mast(a, 0.49, s * Math.sqrt(a.spread ** 2 - a.deflect ** 2), -a.deflect)
  const chain = (s) => project(m.step - 480, s * L * 0.174, 0)
  const forest = project(L * 0.965, 0, 76)
  const hounds = mast(m, 0.742)
  let g =
    '<defs>' +
    gradient('mainSail', '#ffffff', '#95c5cd') +
    gradient('jibSail', '#fcffff', '#7fbacb') +
    gradient('hull', '#4bd8d1', '#07818b') +
    '</defs>'
  const water = (x, y, z = -382) => project(x, y, z)
  g += '<g opacity=".12">'
  for (let i = -8; i <= 8; i++) {
    g += path([water(-4000, i * 600), water(9000, i * 600)], ice, 1)
    g += path([water(L / 2 + i * 600, -5800), water(L / 2 + i * 600, 5800)], ice, 1)
  }
  g += '</g>'
  function beam(t) {
    return L * 0.188 * (0.71 + 0.38 * Math.sin(Math.PI * t) - 0.7 * Math.pow(t, 3.1))
  }
  const rail = (t, s, z = 0) => project(L * t, beam(t) * s, z + 95 * t * t)
  const outline = (z = 0, w = 1) => [
    ...points(28, (t) => rail(t, w, z)),
    ...points(28, (t) => rail(1 - t, -w, z)),
  ]
  g += poly(outline(-411, 1.07), '#082238', 'none')
  g += poly(outline(-358, 0.78), '#113c51', '#438795')
  g += poly(
    [project(80, 0, -40), project(-230, 0, -20), project(-315, 0, -690), project(-75, 0, -660)],
    '#74aabc',
  )
  for (const s of [1, -1]) {
    g += poly(
      [
        ...points(30, (t) => rail(t, s)),
        ...points(30, (t) => rail(1 - t, s * 0.73, -330 - 75 * Math.sin(Math.PI * t))),
      ],
      'url(#hull)',
      ink,
      1.5,
    )
    g += path(
      points(30, (t) => rail(t, s, -90)),
      ice,
      2.6,
    )
  }
  g += poly(outline(), '#e6f3f1', '#b7e8ea', 2)
  g += poly(
    [...points(16, (t) => rail(0.06 + t * 0.57, 0.77)), ...points(16, (t) => rail(0.63 - t * 0.57, -0.77))],
    '#20475c',
    '#acc5ce',
    3,
  )
  g += poly(
    [project(500, -120), project(L * 0.61, -120), project(L * 0.61, 120), project(500, 120)],
    '#98bdc7',
  )
  for (const s of [-1, 1]) {
    g += path([project(640, s * 390), project(m.step - 460, s * 432)], '#4f90a1', 4)
    g += path([chain(s), bow], '#8fb4bc', 1)
  }
  g += path([project(0, 0, 40), project(1250, 0, 55)], '#73808c', 4)
  const boom = (t) => mast(m, 0.132, t * 280, -t * L * 0.59)
  const leech = (t) =>
    mast(m, 0.132 + 0.858 * t, (1 - t) * 280, -L * (0.59 * (1 - t) + 0.078 * Math.sin(t * Math.PI)))
  const luff = (t) => mast(m, 0.132 + 0.858 * t)
  const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  if (sails) {
    g += poly([...points(32, leech), ...points(32, (t) => luff(1 - t))], 'url(#mainSail)', '#efffff', 1.6)
    for (const t of [0.14, 0.29, 0.45, 0.62, 0.78, 0.9]) {
      const a = leech(t),
        b = luff(t + 0.035)
      g += path([a, b], '#83adbb', 0.8) + path([a, between(a, b, 0.45)], '#e7f7f7', 2.5)
    }
    g += poly([leech(0.915), luff(0.94), luff(1)], '#ff9757', 'none')
    g += poly([leech(0.03), luff(0.03), luff(0.065), leech(0.065)], '#428a98', 'none')
    if (Math.abs(cos) > 0.49) {
      const [x, y] = between(luff(0.545), leech(0.545), 0.48)
      g += text(x, y + 5, c, ink, Math.abs(cos) * 23, 'middle', 'font-weight="900" font-style="italic"')
    }
    const jib = mast(m, 0.142, -360, -110)
    g += poly([jib, hounds, forest], 'url(#jibSail)', ice, 1.1)
    for (const t of [0.16, 0.31, 0.49, 0.73])
      g += path([between(jib, hounds, t), between(forest, hounds, t + 0.035)], '#7bafbd', 0.9)
    g += poly([jib, between(jib, hounds, 0.055), between(forest, hounds, 0.055), forest], '#4396a6', 'none')
    g += path([jib, project(m.step - 560, -370)], ice, 1)
  }
  g += path([heel, boom(0.47)], '#718d9b', 2)
  g += path([boom(0), boom(1)], '#d4e1e6', 6) + path([boom(0), boom(1)], ink, 3)
  g += path([boom(0.9), project(L * 0.32, 0, 50), boom(0.7)], '#789ba9', 1)
  const mastLine = (a) => points(44, (t) => mast(a, t))
  g += path(mastLine(m), ink, 6) + path(mastLine(m), ['bend', 'rake'].includes(k) ? gold : ice, 3)
  const lead = mast(m, 0.37, 0, 90)
  const stay = (t) => {
    const p = between(hounds, project(L, 0, 95), t)
    return [p[0] + (3 - m.stay) * Math.sin(Math.PI * t) * 2.7 * cos, p[1]]
  }
  if (k === 'stay' || k === 'frontPull') {
    g += path(
      points(28, stay),
      k === 'stay' ? gold : ice,
      2 + 0.27 * m.stay,
    )
    if (k === 'frontPull')
      g += path([mast(m, 0.18, 0, 90), lead, hounds], gold, 3)
  }
  if (k === 'rake') {
    g += path([stern, top], ink, 4) + path([stern, top], gold, 2.4)
    const dock = stern[0] < 265 ? 24 : 506
    const edge = dock === 24 ? 'start' : 'end'
    const guide = [stern, [stern[0], 319], [dock, 319]]
    g += path(guide, ink, 4) + path(guide, gold, 1.6)
    g += dot(stern, 10, 'none', gold) + dot(stern, 5, gold)
    g += text(dock, 309, '艇尾の上縁', gold, 18, edge,
      'class="datum" paint-order="stroke" stroke="#0b3048" stroke-width="5"')

  }
  if (k === 'bend') g += path([heel, top], ink, 1.5, 'none', dashed)
  for (const s of [-1, 1]) {
    const end = spread(m, s)
    g +=
      path([mast(m, 0.49), end], ink, 5) +
      path([mast(m, 0.49), end], ['spread', 'deflect'].includes(k) ? gold : ice, 2.7)
    g += path(
      [chain(s), end, hounds],
      k === 'side' ? gold : s === 1 ? '#49778c' : '#237481',
      1.65 + 0.29 * m.side,
    )
    g += dot(end, 3, k === 'side' ? gold : teal) + dot(chain(s), 3, teal)
  }
  g += path([forest, hounds], teal, 2)
  if (['chock', 'pull', 'step'].includes(k))
    g += path([project(m.step - 350), project(m.step + 350)], gold, 5)
  g +=
    path([top, [top[0], top[1] - 15]], ice, 1.2) +
    poly(
      [
        [top[0], top[1] - 15],
        [top[0] + 25, top[1] - 11],
        [top[0], top[1] - 7],
      ],
      '#ff8546',
      'none',
    )
  if (Object.keys(m).some((n) => m[n] !== ref[n])) {
    if (['rake', 'step', 'bend'].some((n) => m[n] !== ref[n])) {
      g += path(mastLine(ref), ink, 3.5, 'none', dashed)
      g += path(mastLine(ref), ice, 1.8, 'none', dashed)
    }
    if (k === 'rake') g += path([stern, mast(ref, 1)], ice, 1, 'none', dashed)
    if (k === 'spread' || k === 'deflect')
      g += path([spread(ref, -1), mast(ref, 0.49), spread(ref, 1)], ink, 2, 'none', dashed)
  }
  const target = {
    rake: top,
    side: between(spread(m, -1), chain(-1), 0.52),
    stay: stay(0.58),
    frontPull: lead,
    bend: mast(m, 0.49),
    deflect: spread(m, -1),
    spread: spread(m, -1),
    step: heel,
    chock: heel,
    pull: heel,
  }[k]
  const label = {
    rake: 'マストトップ',
    side: 'サイドステイ',
    stay: 'フォアステイ',
    frontPull: 'ジブハリヤード',
    bend: 'マストの曲がり',
    deflect: '後退量 D',
    spread: 'スプレッダー',
    step: 'マストの根元',
    chock: 'くさび',
    pull: 'プラー',
  }[k]
  const [x, y] = target,
    left = x > 260,
    tx = left ? 28 : 502,
    ty = Math.min(354, Math.max(88, y - 22))
  g += path([target, [x + (left ? -35 : 35), ty], [tx, ty]], '#0b3048', 3)
  g += path([target, [x + (left ? -35 : 35), ty], [tx, ty]], gold, 1.4) + dot(target, 5, gold)
  g += text(
    tx,
    ty - 8,
    label,
    gold,
    20,
    left ? 'start' : 'end',
    'class="datum" paint-order="stroke" stroke="#0b3048" stroke-width="5"',
  )
  g += dot(target, 10, 'none', gold)
  g += '<g class="orientation">'
  g += text(22, 488, cos < -0.15 ? '← 艇首' : cos > 0.15 ? '艇尾' : sin > 0 ? '左舷' : '右舷', ice, 16)
  g += text(
    508,
    488,
    cos < -0.15 ? '艇尾' : cos > 0.15 ? '艇首 →' : sin > 0 ? '右舷' : '左舷',
    ice,
    16,
    'end',
  )
  return g + '</g>'
}

// Each inset illustrates just one adjustment. Deliberate magnification, no loads inferred.
export function detail(k, m, ref) {
  const a = m[k],
    b = ref[k],
    hot = 'var(--dit-accent)',
    cold = 'var(--sketch-line)',
    dark = 'var(--dit-ink)'
  let g = ''
  const line = (pts, old = false) => path(pts, old ? cold : hot, old ? 2 : 3, 'none', old ? dashed : '')
  const ends = (a, b) => {
    g += text(8, 94, a, dark, 11) + text(168, 94, b, dark, 11, 'end')
  }
  if (k === 'rake' || k === 'step' || k === 'bend') {
    g += path(
      [
        [10, 75],
        [159, 75],
        [168, 67],
      ],
      dark,
      2,
    )
    for (const old of [true, false]) {
      const v = old ? b : a,
        d = v - b
      const x = 108 + (k === 'step' ? d * 0.38 : 0),
        head = 84 + (k === 'rake' ? d * 0.19 : 0)
      const bend = k === 'bend' ? v * 0.18 : 3
      g += line(
        points(20, (t) => [x + t * (head - x) + Math.sin(t * Math.PI) * bend, 74 - 65 * t]),
        old,
      )
      if (k === 'rake')
        g += path(
          [
            [12, 74],
            [head, 9],
          ],
          old ? cold : hot,
          1,
          'none',
          old ? dashed : '',
        )
      if (k === 'step') g += dot([x, 74], 3, old ? cold : hot)
      if (k === 'bend')
        g += path(
          [
            [head, 9],
            [x, 74],
          ],
          cold,
          1,
        )
    }
    ends('艇尾', '艇首 →')
  } else if (k === 'deflect' || k === 'spread') {
    for (const old of [true, false]) {
      const v = old ? ref : m
      const z = Math.sqrt(v.spread ** 2 - v.deflect ** 2) * 0.135,
        y = 12 + v.deflect * 0.243
      g += line(
        [
          [87 - z, y],
          [87, 12],
          [87 + z, y],
        ],
        old,
      )
      if (!old)
        g +=
          path(
            [
              [87 - z, y],
              [87 + z, y],
            ],
            cold,
            1,
            'none',
            dashed,
          ) +
          path(
            [
              [87, 12],
              [87, y],
            ],
            dark,
            1.5,
          ) +
          text(92, y - 3, 'D', dark, 11)
    }
    g += dot([87, 12], 6, dark) + text(87, 94, '上から見る  ↑ 艇首', dark, 11, 'middle')
  } else if (k === 'side') {
    g +=
      path(
        [
          [12, 74],
          [164, 74],
        ],
        dark,
        2,
      ) +
      path(
        [
          [87, 75],
          [87, 5],
        ],
        dark,
        3,
      )
    for (const old of [true, false]) {
      const shift = (3 - (old ? b : a)) * 2.6
      for (const s of [1, -1])
        g += line(
          points(16, (t) => [87 + s * (55 * t - shift * Math.sin(Math.PI * t)), 11 + 63 * t]),
          old,
        )
    }
    ends('左舷', '右舷')
  } else if (k === 'frontPull' || k === 'stay') {
    // A rig with a separate permanent stay and a wire inside the luff. Not a load model.
    const stay = k === 'stay'
    const outer = (v) => points(24, (t) => [
      105 + 205 * t, 10 + t * 97 - (3 - v) * 4.8 * Math.sin(Math.PI * t),
    ])
    const mark = (v) => 69 + v * 7
    g += path([[105, 6], [105, 107], [312, 107]], dark, 3)
    const luff = 'var(--luff)'
    g += poly([[119, 30], [119, 94], [255, 107]], 'var(--jib)', luff, 1)
    g += path([[119, 30], [255, 107]], luff, 3)
    if (stay && a !== b) g += line(outer(b), true)
    g += path(outer(m.stay), stay ? hot : cold, stay ? 3 : 2)
    g += path([[119, 30], [105, 10], [95, 14], [95, 98]], stay ? cold : hot, stay ? 2 : 3)
    g += dot([105, 10], 4, dark) + dot([119, 30], 3, luff)
    if (!stay) {
      if (a !== b) g += line([[85, mark(b)], [102, mark(b)]], true)
      g += path([[84, mark(a)], [102, mark(a)]], hot, 4)
    }
    const label = (x, y, s, color = dark) =>
      text(x, y, s, color, 14, 'start', 'font-weight="650" paint-order="stroke" stroke="var(--dit-paper)" stroke-width="3"')
    g += label(4, 24, 'ジブ', stay ? dark : hot) + label(4, 42, 'ハリヤード', stay ? dark : hot)
    g += label(207, 19, 'フォアステイ', stay ? hot : dark)
    g += path([[245, 25], [232, 70 - (3 - m.stay) * 4.45]], cold, 1)
    g += label(128, 87, 'ジブ前縁', luff)
    g += label(265, 98, '艇首')
    if (!stay) g += label(4, 84, '引き量の印')
  } else {
    g += path(
      [
        [14, 52],
        [158, 52],
      ],
      dark,
      3,
    )
    for (const old of [true, false]) {
      const dx = k === 'pull' ? (old ? b : a) * 0.26 : 20 - (old ? b : a)
      g += line(
        points(18, (t) => [78 + Math.sin(Math.PI * t) * dx, 76 - t * 70]),
        old,
      )
    }
    if (k === 'chock' && a > 0)
      g += poly(
        [
          [101 - a, 43],
          [103, 43],
          [103, 51],
          [101 - a, 51],
        ],
        '#ef9559',
        hot,
      )
    ends('艇尾', '艇首 →')
  }
  return g
}
