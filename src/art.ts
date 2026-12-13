// The scenery and sprites use a low resolution pixel grid, drawn once per page.
function bitmap(w: number, h: number, draw: (rect: Rect, ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const rect: Rect = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  draw(rect, ctx)
  return canvas.toDataURL()
}
type Rect = (x: number, y: number, w: number, h: number, c: string) => void
function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const ink = '#151937',
  white = '#fffcea'
const palettes = [
  ['#2447a1', '#3179ec', '#5db8ff', '#baf3ff', '#5df7ff'],
  ['#a3263b', '#ec3d33', '#ff7045', '#ffbd81', '#ffeb66'],
  ['#13736a', '#19ae76', '#61e685', '#c7fc84', '#7affc0'],
  ['#512998', '#8350db', '#ad7afb', '#e2b7ff', '#fa9afa'],
  ['#982769', '#e65094', '#ff86b4', '#ffcfcd', '#fff495'],
  ['#b35620', '#ff942a', '#ffd23e', '#fff796', '#91fff8'],
  ['#144269', '#16aabe', '#70f6f6', '#edffff', '#fff691'],
]
export const robots = palettes.map(([shade, base, light, glint, eyes], id) =>
  bitmap(32, 32, (r) => {
    const box = (x: number, y: number, w: number, h: number, c: string, b = ink) => {
      r(x, y, w, h, b)
      r(x + 1, y + 1, w - 2, h - 2, c)
    }
    const pair = (x: number, y: number, w: number, h: number, c: string) => {
      r(x, y, w, h, c)
      r(32 - x - w, y, w, h, c)
    }
    // Boots, joints, gauntlets and chest plate.
    pair(8, 24, 7, 6, ink)
    pair(7, 27, 8, 4, ink)
    pair(8, 28, 6, 2, shade)
    pair(9, 28, 4, 1, light)
    pair(10, 25, 4, 2, '#42476d')
    box(8, 17, 16, 10, shade)
    r(10, 20, 12, 5, base)
    r(11, 21, 10, 3, light)
    r(13, 21, 6, 4, ink)
    r(14, 22, 4, 2, eyes)
    pair(4, 19, 6, 7, ink)
    pair(3, 21, 6, 6, ink)
    pair(4, 22, 4, 4, shade)
    pair(4, 22, 3, 2, light)
    pair(4, 19, 5, 3, base)
    pair(5, 19, 4, 1, glint)
    if (id === 1) {
      r(7, 20, 17, 2, '#ffb323')
      r(2, 19, 6, 2, ink)
      r(0, 17, 5, 2, ink)
      r(2, 18, 3, 1, '#ffcf39')
    }
    if (id === 3) {
      r(8, 20, 16, 2, '#643bc2')
      r(12, 21, 8, 1, '#c590fd')
      r(14, 22, 4, 2, '#eece60')
    }
    // Helmet ornaments.
    if (id === 0 || id === 5 || id === 6) {
      r(15, 2, 2, 6, ink)
      box(13, 0, 6, 5, id === 0 ? '#ffcf32' : light)
      r(14, 1, 2, 1, white)
    }
    if (id === 1) {
      for (let i = 0; i < 7; i++) {
        pair(1 + i, 3 + i, 4, 4, ink)
        pair(2 + i, 4 + i, 2, 2, '#ffdb35')
      }
      r(12, 3, 8, 5, ink)
      r(13, 4, 6, 3, light)
    }
    if (id === 2) {
      r(15, 4, 2, 4, ink)
      r(9, 1, 6, 4, ink)
      r(11, 3, 5, 3, ink)
      r(10, 2, 4, 2, '#a4ee51')
      r(13, 4, 2, 1, base)
      r(18, 0, 6, 4, ink)
      r(16, 2, 6, 4, ink)
      r(19, 1, 4, 2, '#cdf972')
      r(17, 3, 4, 2, '#7ee837')
    }
    if (id === 3 || id === 4) {
      for (let i = 0; i < 9; i++) {
        pair(5, 1 + i, Math.min(i + 2, 9), 1, ink)
        if (i > 1) pair(6, 1 + i, Math.min(i - 1, 7), 1, id === 4 ? '#ffba91' : light)
      }
      if (id === 3) {
        r(12, 4, 8, 4, ink)
        r(14, 3, 4, 2, ink)
        r(13, 5, 6, 2, light)
      }
    }
    pair(2, 11, 5, 7, ink)
    pair(3, 12, 3, 5, shade)
    pair(3, 12, 2, 3, glint)
    r(5, 8, 22, 11, ink)
    r(7, 6, 18, 15, ink)
    r(9, 5, 14, 16, ink)
    r(6, 9, 20, 9, shade)
    r(8, 7, 16, 13, base)
    r(10, 6, 12, 4, light)
    r(7, 9, 18, 6, light)
    r(8, 8, 16, 3, light)
    r(10, 6, 10, 1, glint)
    r(8, 8, 3, 1, glint)
    r(8, 9, 1, 2, glint)
    if (id === 1 || id === 5) {
      r(14, 6, 4, 4, id === 1 ? white : base)
      r(15, 6, 2, 4, id === 1 ? '#ffc032' : shade)
    }
    if (id === 3) {
      r(14, 6, 4, 3, ink)
      r(15, 6, 2, 2, '#fdcb4e')
    }
    // Recessed glass and expressions.
    r(9, 11, 16, 7, ink)
    r(10, 10, 14, 9, ink)
    r(11, 11, 12, 2, '#343455')
    r(10, 12, 2, 2, '#42466a')
    if (id === 2) {
      for (const x of [12, 19]) {
        r(x, 14, 5, 2, eyes)
        r(x + 1, 13, 3, 2, eyes)
        r(x + 2, 15, 1, 1, ink)
      }
    } else if (id === 5) {
      r(12, 13, 3, 3, eyes)
      r(19, 12, 4, 5, eyes)
      r(20, 13, 2, 2, ink)
    } else {
      for (const x of [13, 20]) {
        r(x, 13, 2, 4, eyes)
        if (id === 1 || id === 3) {
          r(x + (x === 13 ? -1 : 1), 12, 2, 2, eyes)
          r(x + (x === 13 ? 1 : -1), 12, 1, 2, ink)
        } else r(x, 13, 1, 1, white)
      }
    }
    r(11, 19, 10, 1, light)
    if (id === 4) {
      r(11, 16, 2, 1, light)
      r(22, 16, 2, 1, light)
    }
  }),
)
export const coin = bitmap(16, 16, (r) => {
  r(1, 4, 14, 8, ink)
  r(3, 2, 10, 12, ink)
  r(5, 1, 6, 14, ink)
  r(2, 4, 12, 8, '#da720c')
  r(3, 3, 10, 9, '#ffb41d')
  r(5, 2, 6, 12, '#ffb41d')
  r(3, 5, 9, 6, '#ffe438')
  r(5, 3, 6, 10, '#ffe438')
  r(6, 3, 4, 1, white)
  r(4, 4, 2, 2, white)
  r(3, 6, 1, 3, white)
  r(7, 5, 3, 6, '#de720d')
  r(7, 5, 1, 5, '#ffb621')
  r(10, 5, 1, 6, white)
})
export const crown = bitmap(18, 12, (r) => {
  r(1, 2, 16, 7, ink)
  r(2, 7, 14, 5, ink)
  r(7, 0, 4, 7, ink)
  r(4, 2, 3, 2, 'transparent')
  r(2, 3, 14, 4, '#ffcb20')
  r(3, 7, 12, 4, '#fa9033')
  r(3, 7, 12, 1, '#fff47b')
  r(3, 9, 12, 1, ink)
  r(8, 1, 2, 7, '#ffcd19')
  for (const x of [4, 11]) {
    r(x, 2, 3, 2, ink)
    r(x + 1, 3, 1, 2, ink)
  }
  r(8, 5, 2, 2, '#f54b47')
})
export const trophy = bitmap(20, 20, (r) => {
  r(1, 4, 18, 6, ink)
  r(2, 5, 16, 4, '#ffad22')
  r(3, 6, 14, 2, white)
  r(4, 2, 12, 10, ink)
  r(6, 10, 8, 3, ink)
  r(8, 12, 4, 5, ink)
  r(5, 15, 10, 4, ink)
  r(5, 3, 10, 7, '#ff9e0a')
  r(5, 3, 8, 6, '#ffe337')
  r(6, 4, 2, 4, white)
  r(6, 9, 8, 2, '#ffc41a')
  r(7, 11, 6, 1, '#f09122')
  r(9, 13, 2, 2, '#ffeb49')
  r(6, 16, 8, 2, '#ffc228')
  r(7, 16, 5, 1, '#fffa8a')
})
export const validator = bitmap(74, 60, (r) => {
  const sym = (x: number, y: number, w: number, h: number, c: string) => {
    r(x, y, w, h, c)
    r(74 - x - w, y, w, h, c)
  }
  // Layered wings.
  for (let i = 2; i >= 0; i--) {
    const x = i * 5 + 1,
      y = i * 8 + 13
    for (let j = 0; j < 21 - i * 3; j++) {
      const o = Math.floor(j * 0.45)
      sym(x + j, y + o, 2, 10, ink)
      if (j > 1) sym(x + j - 1, y + o + 1, 1, 7, '#abceee')
      if (j > 2) sym(x + j - 1, y + o + 1, 1, 4, '#fffef3')
    }
  }
  sym(16, 21, 4, 18, ink)
  sym(17, 22, 2, 15, '#ec8721')
  // Floating gold core with a stepped bevel and a dark face.
  for (let i = 0; i < 2; i++) {
    const color = i ? '#ff9b21' : ink,
      d = i * 2
    r(18 + d, 16 + d, 38 - d * 2, 24 - d * 2, color)
    r(21 + d, 13 + d, 32 - d * 2, 30 - d * 2, color)
    r(24 + d, 11 + d, 26 - d * 2, 34 - d * 2, color)
  }
  r(20, 18, 33, 19, '#fed039')
  r(23, 15, 27, 23, '#ffe451')
  r(26, 13, 21, 3, '#fff68a')
  r(23, 15, 7, 2, white)
  r(20, 18, 3, 8, white)
  r(24, 38, 24, 2, '#f8841b')
  r(26, 41, 22, 2, '#c95a21')
  r(23, 20, 28, 16, ink)
  r(25, 17, 24, 21, ink)
  r(26, 20, 22, 15, '#313152')
  r(28, 19, 11, 2, '#5b5577')
  // Pixel tau.
  r(30, 23, 15, 3, '#ffeb4a')
  r(29, 24, 2, 3, '#ffeb4a')
  r(35, 25, 4, 8, '#ffce2f')
  r(37, 32, 6, 2, '#ffce2f')
  r(39, 31, 4, 2, '#ffdf2c')
  r(31, 23, 13, 1, white)
  sym(21, 28, 1, 5, '#b25922')
  r(32, 39, 10, 2, ink)
  r(34, 39, 6, 1, '#fff49a')
  // Levitation rings.
  for (const [y, w] of [
    [48, 14],
    [53, 9],
    [57, 4],
  ]) {
    r(37 - w, y, w * 2, 2, '#4479c8')
    r(37 - w, y, w * 2, 1, '#f5ffeb')
  }
  for (let j = 0; j < 12; j++) {
    const d = Math.floor(j / 4)
    sym(23 + j, 5 - d, 2, 3, ink)
    sym(23 + j, 6 + d, 2, 3, ink)
    sym(24 + j, 6 - d, 1, 1, '#fff379')
    sym(24 + j, 7 + d, 1, 1, '#ffd527')
  }
  r(34, 3, 6, 1, ink)
  r(34, 4, 6, 1, '#fff379')
  r(34, 10, 6, 1, ink)
})
export const islands = palettes.map((_, i) =>
  bitmap(64, 30, (r) => {
    const rnd = random(17 + i * 83)
    const brown = ['#272045', '#453357', '#745064', '#965d56', '#bd7753']
    for (let j = 0; j < 29; j++) {
      const x = 3 + j * 2
      const depth = Math.floor(9 + Math.sin((j / 28) * Math.PI) * 12 + rnd() * 5)
      r(x, 7, 3, depth - 4, ink)
      r(x + 1, 7, 2, depth - 6, brown[1])
      r(x + 1, 9, 2, Math.max(1, depth - 12), brown[2])
    }
    for (let j = 0; j < 60; j++) {
      const x = 6 + Math.floor(rnd() * 50),
        y = 9 + Math.floor(rnd() * Math.sin(((x - 5) / 52) * Math.PI) * 11)
      r(x, y, 1 + rnd() * 3, 1 + rnd() * 3, brown[Math.floor(rnd() * 5)])
    }
    r(1, 6, 62, 5, ink)
    r(4, 4, 56, 7, ink)
    r(9, 3, 46, 9, ink)
    for (let j = 0; j < 29; j++) {
      const x = 3 + j * 2,
        d = 3 + Math.floor(rnd() * 5)
      r(x, 8, 2, d, ink)
      r(x, 8, 2, d - 1, '#146553')
      r(x, 7, 2, d - 2, '#25ab4a')
      if (rnd() > 0.78) {
        r(x, 3, 1, 4, ink)
        r(x + 1, 4, 1, 4, '#4acf42')
      }
    }
    r(2, 7, 60, 2, '#66d531')
    r(5, 5, 54, 3, '#a6ee37')
    r(10, 4, 44, 3, '#c9fa59')
    r(4, 6, 47, 1, '#e2ff76')
    r(15, 5, 34, 3, '#55a932')
    r(19, 6, 27, 2, '#378536')
    for (const x of [10, 50]) {
      const s = 1 + Math.floor(rnd() * 3)
      r(x, s, 1, 5, '#19874d')
      r(x - 1, s, 3, 2, i % 2 ? '#fffbee' : '#ffec49')
    }
  }),
)

export const landscape = bitmap(480, 236, (r, ctx) => {
  const rnd = random(28)
  const sky = ctx.createLinearGradient(0, 0, 0, 202)
  ;['#67b6ff', '#8ddaff', '#b3eeff', '#fff9d5'].forEach((c, i) => sky.addColorStop(i / 3, c))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 480, 236)
  function cloud(cx: number, cy: number, w: number, h: number) {
    const lobes = Array.from({ length: 14 }, () => [rnd(), 0.05 + rnd() * 0.26, 0.22 + rnd() * 0.5])
    for (let j = 0; j < w; j++) {
      const q = j / w
      let y = 0
      for (const [center, rad, size] of lobes) {
        const arc = 1 - ((q - center) / rad) ** 2
        if (arc > 0) y = Math.max(y, Math.sqrt(arc) * size)
      }
      y = Math.floor(y * Math.sin(q * Math.PI) ** 0.6 * h)
      if (!y) continue
      r(cx + j, cy - y, 1, y, '#fafff5')
      r(cx + j, cy - y * 0.68 + 1, 1, y * 0.68, '#e2fbff')
      r(cx + j, cy - y * 0.31 + 1, 1, y * 0.31, '#c6efff')
    }
    for (let j = 0; j < 9; j++) r(cx + w * rnd(), cy + rnd() * 7, 3 + rnd() * 14, 1, '#e5fbff')
  }
  cloud(-64, 74, 187, 80)
  cloud(54, 41, 90, 24)
  cloud(160, 15, 75, 17)
  cloud(235, 55, 73, 15)
  cloud(318, 33, 90, 32)
  cloud(354, 85, 191, 93)
  for (let x = -30; x < 500; x += 60) cloud(x, 124 + rnd() * 12, 86 + rnd() * 70, 40 + rnd() * 45)
  // Deep valley with atmospheric perspective.
  function ridge(points: number[][], colors: string[], rough: number) {
    let offset = 0
    for (let k = 1; k < points.length; k++) {
      const [x0, y0] = points[k - 1],
        [x1, y1] = points[k]
      for (let x = x0; x < x1; x++) {
        offset = offset * 0.88 + (rnd() - 0.5) * rough
        const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + offset
        r(x, y, 1, 236 - y, colors[0])
        r(x, y, 1, 2 + rnd() * 3, colors[1])
        if (y0 > y1) r(x, y + 3, 1, rnd() * 9, colors[1])
        if (rnd() > 0.64) r(x, y + 7 + 15 * rnd(), 1 + rnd() * 3, 1 + 6 * rnd(), colors[2])
      }
    }
  }
  ridge(
    [
      [0, 104],
      [62, 111],
      [105, 76],
      [139, 124],
      [168, 102],
      [191, 132],
      [239, 145],
      [308, 114],
      [335, 122],
      [386, 88],
      [414, 114],
      [470, 86],
      [480, 84],
    ],
    ['#96dafa', '#c5f2fc', '#aae5fb'],
    2,
  )
  ridge(
    [
      [0, 119],
      [39, 100],
      [83, 146],
      [101, 126],
      [149, 159],
      [181, 132],
      [221, 168],
      [259, 145],
      [297, 160],
      [351, 122],
      [375, 134],
      [423, 98],
      [480, 109],
    ],
    ['#69bddf', '#8addf1', '#78cde0'],
    3,
  )
  // Distant floating rock towers and ruins.
  function outcrop(x: number, y: number, w: number, far = false) {
    const dark = far ? '#6bb9d6' : '#438daf',
      mid = far ? '#83d6dd' : '#61beae'
    for (let j = 0; j < w; j += 3) {
      const h = Math.floor(6 + rnd() * 10 + w * 0.6 * Math.sin((j / w) * Math.PI))
      r(x + j, y, 3, h, dark)
      r(x + j, y, 1, h * 0.68, mid)
      r(x + j, y - 1, 3, 2 + rnd() * 5, mid)
    }
    r(x - 1, y - 2, w + 3, 2, far ? '#abedca' : '#95e987')
    for (let j = 0; j < 3; j++) {
      const ox = x + w * 0.12 + j * w * 0.28,
        h = rnd() * w * 0.6 + 4
      r(ox, y - h, 4, h - 2, dark)
      r(ox, y - h, 2, h - 2, mid)
      r(ox - 1, y - h, 6, 2, dark)
    }
  }
  outcrop(85, 94, 21, true)
  outcrop(372, 87, 17, true)
  outcrop(408, 76, 29)
  outcrop(22, 90, 25)
  outcrop(129, 124, 13, true)
  outcrop(349, 115, 18, true)
  ridge(
    [
      [0, 106],
      [31, 137],
      [65, 149],
      [99, 142],
      [135, 178],
      [202, 187],
      [242, 194],
      [310, 176],
      [373, 166],
      [415, 131],
      [450, 138],
      [480, 110],
    ],
    ['#45a5b6', '#75d6c2', '#5bbaba'],
    3,
  )
  r(0, 189, 480, 48, '#61cfe4')
  for (let i = 0; i < 440; i++) {
    r(rnd() * 480, 189 + rnd() * 47, 1 + rnd() * 14, 1, rnd() > 0.6 ? '#a1eeed' : '#46bada')
  }
  function pine(x: number, y: number, s: number, c: string, t: string) {
    r(x, y - s, 1, s, c)
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < s * 0.42; i++) {
        const width = Math.floor(i * 0.4)
        r(x - width, y - s + k * s * 0.21 + i, width * 2 + 1, 1, c)
        if (width > 0) r(x - width, y - s + k * s * 0.21 + i, width, 1, t)
      }
  }
  function cliff(x: number, y: number, w: number, flip: boolean) {
    const cx = (i: number) => (flip ? x + w - i : x + i)
    for (let i = 0; i < w; i += 3) {
      const h = y + Math.floor(Math.sin(i * 0.23) * 3) + rnd() * 2
      r(cx(i), h, 3, 230 - h, '#33668b')
      r(cx(i), h, 1 + rnd() * 2, 13 + rnd() * 46, rnd() > 0.4 ? '#437aa3' : '#548ea5')
      r(cx(i), h - 3, 3, 4 + rnd() * 12, '#228570')
      r(cx(i), h - 4, 3, 4 + rnd() * 6, '#52b967')
      r(cx(i), h - 5, 3, 4, '#8fda5c')
      if (i < w * 0.7) pine(cx(i), h - 3, 8 + rnd() * 26, '#247d82', '#34a77f')
    }
    const wx = cx(w * 0.8) - 5
    r(wx, y - 3, 13, 219 - y, '#7ee7fa')
    r(wx + 2, y - 3, 3, 219 - y, '#c4fff8')
    r(wx + 8, y - 3, 2, 218 - y, '#56c5e7')
    r(wx - 1, y - 4, 15, 2, '#e9fff1')
    for (let i = 0; i < 18; i++) r(wx + rnd() * 12, y + rnd() * (205 - y), 1, 3 + rnd() * 6, '#d7ffff')
    cloud(wx - 22, 218, 54, 18)
  }
  cliff(-4, 158, 81, false)
  cliff(400, 153, 93, true)
  ridge(
    [
      [0, 171],
      [49, 209],
      [93, 211],
      [118, 226],
      [191, 233],
      [227, 243],
      [286, 237],
      [364, 218],
      [419, 206],
      [480, 162],
    ],
    ['#22677a', '#3fa687', '#268283'],
    5,
  )
  for (let x = 0; x < 480; x += 3) {
    const edge = Math.min(x, 480 - x)
    if (edge < 167) {
      const y = 197 + edge * 0.32 + rnd() * 14
      pine(x, y, 10 + rnd() * 27, '#16536a', '#217e72')
    }
  }
  for (let x = 0; x < 480; x += 2) {
    const edge = Math.min(x, 480 - x)
    if (edge > 125) continue
    const y = 205 + edge * 0.26 + Math.sin(x * 0.11) * 3 + rnd() * 5
    r(x, y, 2, 47, '#275264')
    r(x, y, 2, 4 + rnd() * 9, '#208357')
    r(x, y, 2, 1 + rnd() * 6, '#65bc44')
    r(x, y - 1, 2, 2, '#a7e83f')
    if (rnd() > 0.72) {
      r(x, y - 3, 1, 5, '#419441')
      r(x - 1, y - 4, 3, 2, rnd() > 0.5 ? '#ffd230' : '#fffef0')
    }
  }
})
