import { part, dowel, section } from './geometry.js'
const $ = (id) => document.getElementById(id)
const fmt = (n) =>
  Number(n.toFixed(3)).toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 3 })
const sin = Math.sin,
  cos = Math.cos,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function diagram(s, a, cls = 'currentColor') {
  const { outer, holes, bores } = section(s, a)
  const path = [outer, ...holes, ...bores]
    .map((l) => 'M' + l.map(([x, y]) => x + ',' + y).join('L') + 'Z')
    .join('')
  return '<path fill-rule="evenodd" fill="' + cls + '" d="' + path + '"/>'
}
export function mini(s, a) {
  return `<svg viewBox="${-a.w / 2 - 2} ${-a.h / 2} ${a.w + 4} ${a.h}" aria-hidden="true">${diagram(s, a)}</svg>`
}
const marker = `<defs><marker id="arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse"><path fill="#1754ee" d="M0 0L8 4L0 8L2 4Z"/></marker></defs>`
function dimension(from, to, offset, label, field = 'length') {
  let [x, y] = from,
    [u, v] = to
  const angle = Math.atan2(v - y, u - x),
    len = Math.hypot(v - y, u - x)
  if (len < 28) return ''
  const flip = cos(angle) < 0 ? 180 : 0
  const d = offset,
    sign = Math.sign(d),
    width = label.length * 7.6 + 18
  const lx = len / 2,
    ly = d + (len < width + 18 ? sign * 22 : 0)
  return `<g transform="translate(${x},${y}) rotate(${(angle * 180) / Math.PI})"><path d="M0 ${sign * 6}V${d + sign * 9} M${len} ${sign * 6}V${d + sign * 9}" stroke="#6690ff" stroke-width="1"/><path d="M0 ${d}H${len}" marker-start="url(#arrow)" marker-end="url(#arrow)" stroke="#1754ee" stroke-width="1.25"/><g class="dimTag" data-dim="${field}" transform="translate(${lx},${ly}) rotate(${flip})"><rect x="${-width / 2}" y="-13" width="${width}" height="26" rx="6" fill="#fafaff" stroke="#bbcefb"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="650" fill="#1754ee">${label}</text></g></g>`
}
// Software depth buffer keeps the preview usable on computers without WebGL.
function raster(ctx, width, height, objects, project, s, a, tint, res) {
  const W = width * res,
    H = height * res
  const img = ctx.createImageData(W, H),
    pixels = new Uint32Array(img.data.buffer)
  const depth = new Float32Array(W * H)
  depth.fill(-Infinity)
  const [red, green, blue] = tint
  for (const { mesh, offset, kind } of objects) {
    const pts = mesh.vertices.map(([x, y, z]) => {
      const [u, v, d] = project(x + offset[0], y + (offset[2] || 0), z + offset[1])
      return [u * res, v * res, d]
    })
    for (const [i, j, k] of mesh.faces) {
      const [x, y, z] = pts[i],
        [u, v, w] = pts[j],
        [l, b, c] = pts[k]
      const det = (u - x) * (b - y) - (l - x) * (v - y)
      if ((a.hardware ? -det : det) < 0.00001) continue
      const x0 = Math.max(0, Math.floor(Math.min(x, u, l))),
        x1 = Math.min(W - 1, Math.ceil(Math.max(x, u, l)))
      const y0 = Math.max(0, Math.floor(Math.min(y, v, b))),
        y1 = Math.min(H - 1, Math.ceil(Math.max(y, v, b)))
      if (x1 < x0 || y1 < y0) continue
      const A = mesh.vertices[i],
        B = mesh.vertices[j],
        C = mesh.vertices[k]
      const [ax, ay, az] = B.map((t, n) => t - A[n]),
        [bx, by, bz] = C.map((t, n) => t - A[n])
      let nx = ay * bz - az * by,
        ny = az * bx - ax * bz,
        nz = ax * by - ay * bx
      const mag = Math.hypot(nx, ny, nz)
      nx /= mag
      ny /= mag
      nz /= mag
      const male = kind === 'pin' || Math.max(A[2], B[2], C[2]) > a.length + 0.0001
      const shade = (P) => {
        const [xx, yy, zz] = P
        const edge = Math.min(a.w / 2 - Math.abs(xx), a.h / 2 - Math.abs(yy)) / a.k
        const t = zz / a.length
        let val
        if (a.hardware) val = 140 + ny * 62 + nx * 14 - nz * 52 + 22 * Math.abs(nz)
        else if (male) val = 163 + ny * 55 - nx * 19 - nz * 22
        else if (Math.abs(nz) > 0.999) {
          val = zz === 0 || Math.abs(zz - a.length) < 0.00001 ? 195 + (yy / a.h) * 38 - (xx / a.w) * 20 : 71
        } else if (
          edge < 1.35 &&
          ((Math.sign(xx) * nx > 0.005 && a.w / 2 - Math.abs(xx) < 1.31 * a.k) ||
            (Math.sign(yy) * ny > 0.005 && a.h / 2 - Math.abs(yy) < 1.31 * a.k))
        ) {
          const shine = Math.pow(Math.max(0, Math.abs(nx) * 0.76 + ny * 0.65), 36)
          val =
            151 +
            ny * 67 +
            shine * 78 -
            21 * t +
            (ny > 0.99 ? 23 * Math.sin((xx / a.k) * 0.25) : (yy / a.h) * 41)
        } else {
          val = 66 + ny * 29 - 19 * nx + Math.max(0, 1 - edge / 2) * 49 + 8 * t
          if (Math.abs(xx) < a.w / 2 - 5 * a.k && Math.abs(yy) < 3.8 * a.k) val *= 0.59
        }
        return val
      }
      const light = [shade(A), shade(B), shade(C)]
      const [r, g, bl] = male ? [0.24, 0.52, 1.36] : [red, green, blue]
      const uStep = (b - y) / det,
        vStep = (y - v) / det
      for (let row = y0; row <= y1; row++) {
        const dy = row + 0.5 - y
        let lo = ((x0 + 0.5 - x) * (b - y) - (l - x) * dy) / det
        let hi = ((u - x) * dy - (x0 + 0.5 - x) * (v - y)) / det
        for (let col = x0; col <= x1; col++, lo += uStep, hi += vStep) {
          if (lo < -0.0000001 || hi < -0.0000001 || lo + hi > 1.0000001) continue
          const q = row * W + col,
            d = z + (w - z) * lo + (c - z) * hi
          if (d < depth[q]) continue
          depth[q] = d
          const f = light[0] + (light[1] - light[0]) * lo + (light[2] - light[0]) * hi
          pixels[q] =
            0xff000000 |
            (Math.min(255, f * bl + 6) << 16) |
            (Math.min(255, f * g + 2) << 8) |
            Math.min(255, f * r)
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0)
}
export function viewer() {
  const stage = $('stage'),
    hero = stage.parentElement.classList.contains('heroArt')
  const controls = new AbortController()
  stage.innerHTML = '<canvas id="shade"></canvas><canvas id="mesh"></canvas><svg id="svg"></svg>'
  const canvas = $('mesh'),
    ctx = canvas.getContext('2d'),
    shadow = $('shade'),
    sc = shadow.getContext('2d')
  let s,
    a,
    index,
    view,
    zoom = 1,
    yaw,
    pitch,
    roll,
    show = true,
    frame = 0,
    tint = [0.91, 0.96, 1.01],
    drag = false
  let objects = [],
    span
  function reset() {
    yaw =
      view === 'joint'
        ? 2.06
        : a?.hardware
          ? ['tbolt', 'clip', 'stud'].includes(a.d.code)
            ? 2.03
            : a.d.adjustable
              ? 1.12
              : 0.68
          : 0.44
    pitch = view === 'joint' ? 0.435 : a?.hardware ? 0.36 : 0.208
    roll = view === 'joint' ? 0.12 : -0.24
    zoom = 1
    queue()
  }
  function queue() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        draw()
      })
  }
  function update(S, A, I, tab, home = false) {
    const change = view !== tab
    s = S
    a = A
    index = I
    view = tab
    if (home || change) reset()
    if (a.error) {
      stage.style.visibility = 'hidden'
      return
    }
    stage.style.visibility = 'visible'
    objects = []
    if (view === 'model') {
      span = a.length
      objects = [{ mesh: part(s, a, index), offset: [0, -span / 2] }]
    } else if (view === 'joint') {
      const gap =
        (+$('explode').value / 100) * (s.mode === 'pin' ? s.depth * 2 + a.p * 0.85 : s.depth + a.p * 0.8)
      const L = Math.min(a.length, Math.max(a.p * 1.7, s.depth * 2 + 3))
      span = 2 * L + gap
      const test = { ...a, length: L, count: 2 }
      objects = [
        { mesh: part(s, test, 0), offset: [0, -span / 2] },
        { mesh: part(s, test, 1), offset: [0, gap / 2] },
      ]
      if (a.pins)
        for (const [x, y] of section(s, a).centers)
          objects.push({ mesh: dowel(s, a), offset: [x, -s.depth, y], kind: 'pin' })
      a = { ...a, length: L }
    }
    queue()
  }
  function draw() {
    if (!s || a.error || !stage.isConnected) return
    const W = stage.clientWidth,
      H = stage.clientHeight
    if (!W || !H) return
    const small = W < 600
    const res = drag ? 1 : W * H > 1750000 ? 1 : 2
    canvas.width = W * res
    canvas.height = H * res
    shadow.width = W
    shadow.height = H
    $('percent').textContent = Math.round(zoom * 100) + '%'
    let svg = marker
    if (view === 'section') {
      const scale = Math.min((H - (small ? 218 : 248)) / a.h, (W - 132) / a.w) * zoom
      const cx = W / 2 - (show ? 14 : 0),
        cy = H / 2 + (show ? 10 : 0),
        left = cx - (a.w * scale) / 2,
        right = cx + (a.w * scale) / 2,
        top = cy - (a.h * scale) / 2,
        btm = cy + (a.h * scale) / 2
      svg += `<g transform="translate(${cx} ${cy}) scale(${scale} ${-scale})">${diagram(s, a, '#414e66')}</g>`
      if (show)
        svg +=
          dimension([left, top], [right, top], -30, fmt(a.w) + ' mm', a.hardware ? 'fixed' : 'profile') +
          dimension([right, top], [right, btm], -32, fmt(a.h) + ' mm', a.hardware ? 'fixed' : 'profile') +
          (a.hardware || s.closed?.includes(0)
            ? ''
            : dimension(
                [left + ((a.w / a.n - s.slot) * scale) / 2, btm],
                [left + ((a.w / a.n + Number(s.slot)) * scale) / 2, btm],
                28,
                fmt(s.slot) + ' mm',
                'slot',
              ))
      $('svg').innerHTML = svg
      $('axisView').innerHTML = ''
      return
    }
    const dist = Math.max(span, a.w, a.h) * (view === 'joint' ? 2.4 : a.hardware ? 3.6 : 1.13)
    function raw(x, y, z) {
      // The camera looks along +Z. Preserve the handedness of the helix in the preview.
      if (a.hardware) x = -x
      let X = x * cos(roll) - y * sin(roll),
        Y = x * sin(roll) + y * cos(roll)
      const r = X * cos(yaw) + z * sin(yaw),
        d = X * sin(yaw) - z * cos(yaw)
      const v = Y * cos(pitch) - d * sin(pitch),
        depth = d * cos(pitch) + Y * sin(pitch)
      const perspective = dist / (dist - depth)
      return [r * perspective, -v * perspective, perspective]
    }
    const corners = (z) => [-1, 1].flatMap((i) => [-1, 1].map((j) => [(i * a.w) / 2, (j * a.h) / 2, z]))
    const all = [...corners(-span / 2), ...corners(span / 2)].map((q) => raw(...q))
    const limits = (i) => [Math.min(...all.map((p) => p[i])), Math.max(...all.map((p) => p[i]))]
    const [x1, x2] = limits(0),
      [y1, y2] = limits(1)
    const height = H - (hero ? (small ? 108 : 120) : small ? 175 : 205) - (view === 'joint' ? 65 : 0)
    const scale = Math.min((W * (hero ? 0.87 : small ? 0.81 : 0.76)) / (x2 - x1), height / (y2 - y1)) * zoom
    const project = (x, y, z) => {
      const [u, v, d] = raw(x, y, z)
      return [
        W / 2 + (u - (x1 + x2) / 2) * scale,
        H / 2 + (v - (y1 + y2) / 2) * scale - (view === 'joint' ? 8 : show ? 9 : 0),
        d,
      ]
    }
    function ends(z) {
      return corners(z)
        .map((t) => project(...t))
        .sort((p, q) => q[1] - p[1])
    }
    const start = ends(-span / 2),
      end = ends(span / 2)
    const [x, y] = start[0],
      [u, v] = end[0]
    const thickness = Math.min(135, a.h * scale)
    sc.lineCap = 'round'
    for (const obj of objects) {
      if (obj.kind === 'pin') continue
      const f = ends(obj.offset[1])[0],
        g = ends(obj.offset[1] + a.length)[0]
      sc.save()
      sc.filter = 'blur(' + Math.max(5, thickness * 0.23) + 'px)'
      sc.strokeStyle = 'rgba(23,35,62,.23)'
      sc.lineWidth = thickness * 0.56
      sc.beginPath()
      sc.moveTo(f[0] + thickness * 0.2, f[1] - thickness * 0.16)
      sc.lineTo(g[0] - thickness * 0.05, g[1] - thickness * 0.09)
      sc.stroke()
      sc.restore()
    }
    raster(ctx, W, H, objects, project, s, a, tint, res)
    if (show && view === 'model') {
      const dx = u - x,
        dy = v - y,
        mag = Math.hypot(dx, dy)
      if (mag > 50 && !a.hardware) {
        const sign = dx < 0 ? -1 : 1
        const off = Math.max(
          ...[...start, ...end].map(([r, t]) => (sign * ((t - y) * dx - (r - x) * dy)) / mag),
        )
        svg += dimension([x, y], [u, v], sign * (off + (small ? 24 : 39)), fmt(a.length) + ' mm')
      }
    }
    if (show && view === 'joint')
      svg +=
        '<text x="50%" y="' +
        (small ? 73 : 88) +
        '" text-anchor="middle" font-weight="600" fill="#1754ee" font-size="13">' +
        (document.documentElement.lang === 'tr' ? 'Geçme derinliği' : 'Joint depth') +
        ' · ' +
        fmt(s.depth) +
        ' mm</text>'
    $('svg').innerHTML = svg
    const axes = [
      [1, 0, 0, 'X', '#de5569'],
      [0, 1, 0, 'Y', '#1ca478'],
      [0, 0, 1, 'Z', '#4875ee'],
    ]
    $('axisView').innerHTML =
      '<svg viewBox="0 0 90 90">' +
      axes
        .map(([xx, yy, zz, letter, color]) => {
          const [i, j] = raw(xx, yy, zz),
            len = Math.hypot(i, j) || 1
          return `<path d="M42 47l${i * 29} ${j * 29}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/><text x="${42 + i * (29 + 10 / len)}" y="${51 + j * (29 + 10 / len)}" font-size="12" font-weight="650" fill="${color}" text-anchor="middle">${letter}</text>`
        })
        .join('') +
      '<circle cx="42" cy="47" r="3.3" fill="#737f96"/></svg>'
  }
  let last, prevDist
  const pointers = new Map()
  stage.onpointerdown = (e) => {
    if (e.target.closest('[data-dim]')) return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    last = e
    drag = true
  }
  stage.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (pointers.size === 2) {
      const [f, g] = pointers.values(),
        d = Math.hypot(f.clientX - g.clientX, f.clientY - g.clientY)
      if (prevDist) setZoom((zoom * d) / prevDist)
      prevDist = d
    } else if (view !== 'section') {
      yaw += (e.clientX - last.clientX) * 0.008
      pitch = clamp(pitch + (e.clientY - last.clientY) * 0.008, -1.53, 1.53)
      queue()
    }
    last = e
  }
  stage.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId)
    prevDist = null
    drag = !!pointers.size
    last = [...pointers.values()][0]
    queue()
  }
  function setZoom(k) {
    zoom = clamp(k, 0.35, 4)
    queue()
  }
  stage.onwheel = (e) => {
    if (hero) return
    e.preventDefault()
    setZoom(zoom * Math.exp(-e.deltaY * 0.002))
  }
  $('zoomIn').onclick = () => setZoom(zoom + 0.15)
  $('zoomOut').onclick = () => setZoom(zoom - 0.15)
  $('percent').onclick = () => setZoom(1)
  $('fit').onclick = reset
  $('measure').classList.add('active')
  $('measure').onclick = () => {
    show = !show
    $('measure').classList.toggle('active', show)
    queue()
  }
  $('expand').onclick = () => $('viewer').classList.toggle('full')
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') $('viewer').classList.remove('full')
    },
    { signal: controls.signal },
  )
  const observer = new ResizeObserver(queue)
  observer.observe(stage)
  return {
    update,
    dispose() {
      observer.disconnect()
      controls.abort()
      cancelAnimationFrame(frame)
    },
    color: (t) => {
      tint = t
      queue()
    },
    defaults: () => {
      show = true
      $('measure').classList.add('active')
      reset()
    },
  }
}
