import { metric, defaults, designation, fitTypes, railMetric } from './fasteners.js'
import { frame, pair, pairAt, fitSample } from './project.js'
import {
  createIcons,
  Globe,
  ArrowUpRight,
  ArrowRight,
  Boxes,
  Check,
  ScanLine,
  Scissors,
  Combine,
  FileBox,
  Ruler,
  Printer,
  Download,
  Undo2,
  Redo2,
  FolderOpen,
  ChevronDown,
  CircleHelp,
  Search,
  Box,
  Plus,
  Maximize,
  Minus,
  Scan,
  Layers,
  SlidersHorizontal,
  Copy,
  Trash2,
  FlaskConical,
  ChartNoAxesCombined,
  FilePlus,
  Save,
  Upload,
  FileSpreadsheet,
  FileCode,
  Package,
  ChartColumn,
  RotateCcw,
} from 'lucide'
import { landing, icon, card } from './landing.js'
import { editor, lib, settings, field, fmt, esc } from './editor.js'
import { viewer, mini } from './view.js'
import {
  make,
  history,
  parseProject,
  blank,
  label,
  properties,
  dxf,
  bom,
  bundle,
  plates,
} from './project.js'
import { catalog, entries } from './catalog.js'
import { plan } from './geometry.js'
import { files, models, layout, threeMF } from './export.js'
const icons = () =>
  createIcons({
    icons: {
      Globe,
      ArrowUpRight,
      ArrowRight,
      Boxes,
      Check,
      ScanLine,
      Scissors,
      Combine,
      FileBox,
      Ruler,
      Printer,
      Download,
      Undo2,
      Redo2,
      FolderOpen,
      ChevronDown,
      CircleHelp,
      Search,
      Box,
      Plus,
      Maximize,
      Minus,
      Scan,
      Layers,
      SlidersHorizontal,
      Copy,
      Trash2,
      FlaskConical,
      ChartNoAxesCombined,
      FilePlus,
      Save,
      Upload,
      FileSpreadsheet,
      FileCode,
      Package,
      ChartColumn,
      RotateCcw,
    },
  })
const $ = (id) => document.getElementById(id),
  q = (s) => document.querySelector(s)
const hist = history(),
  current = () => hist.current,
  active = () => current().items[current().idx]
const local = location.protocol === 'file:'
let tr = document.documentElement.lang === 'tr',
  t = (en, tu) => (tr ? tu : en)
let design,
  tab = 'model',
  piece = 0,
  editing = false,
  pending = null,
  timer,
  paint = 0
let account = { pro: local, billing: false }
const palette = [
  ['#acb8c6', [0.91, 0.96, 1.01]],
  ['#404a58', [0.32, 0.35, 0.42]],
  ['#1c62ea', [0.23, 0.54, 1.2]],
  ['#f27835', [1.25, 0.54, 0.17]],
]
function toast(m) {
  clearTimeout(timer)
  $('toast').textContent = m
  $('toast').hidden = false
  timer = setTimeout(() => ($('toast').hidden = true), 3500)
}
function modal(title, html) {
  $('title').textContent = title
  $('content').innerHTML = html
  icons()
  $('dialog').showModal()
}
function option(action, i, n, sub = '') {
  return (
    '<button class="option" data-action="' +
    action +
    '">' +
    icon(i) +
    '<span>' +
    n +
    (sub ? '<small>' + sub + '</small>' : '') +
    '</span>' +
    icon('arrow-right') +
    '</button>'
  )
}
function drawLibrary() {
  $('libraryList').innerHTML = lib(tr, $('filter').value, $('search').value)
}
const error = (a) =>
  !a.error
    ? ''
    : tr
      ? a.error
      : {
          'Cıvata boyu en az üç diş içermeli ve 80 mm’yi aşmamalı.':
            'Allow at least three thread pitches. Maximum length 80 mm.',
          'Diş boşluğu çok büyük.': 'Reduce the radial thread offset.',
          'Kanal ölçülerini belirtilen aralıklara getirin.': 'Check the slot ranges in Properties.',
          'Her baskı ekseni 30–2000 mm arasında olmalı.': 'Each printer axis must be 30–2,000 mm.',
          'Uzunluğu 10–20.000 mm arasında girin.': 'Length must be 10–20,000 mm.',
          'Kenar payı 0–50 mm arasında olmalı.': 'Use a margin of 0–50 mm.',
          'Boşluk 0,05–0,40 mm, derinlik 6–20 mm olmalı.': 'Gap must be 0.05–0.40 mm, depth 6–20 mm.',
          'Tırnaklı bağlantıda en az 10 mm derinlik seçin.': 'Snap joints need at least 10 mm depth.',
          'En fazla 200 bölüm üretilebilir. Baskı boyunu artırın.':
            'Maximum 200 segments. Increase build length.',
        }[a.error] || 'Check the section, bed size, joint depth and orientation.'
function render(home = false) {
  const state = current(),
    s = active(),
    a = s && plan(s)
  $('undo').disabled = !hist.past
  $('redo').disabled = !hist.future
  $('projectName').value = state.name
  $('empty').hidden = !!s
  $('viewerControls').hidden = !s
  $('stage').hidden = !s
  $('invalid').hidden = !a?.error
  $('export').disabled = !s || !!a.error
  $('tree').innerHTML =
    state.items
      .map((v, i) => {
        const d = catalog[v.profile],
          m = make(d.id)
        return (
          '<button data-index="' +
          i +
          '" class="' +
          (i === state.idx ? 'active' : '') +
          '">' +
          mini(m, plan(m)) +
          '<span>' +
          label(d, tr) +
          (d.adjustable ? ' × ' + v.boltLength : d.hardware ? '' : ' × ' + v.length) +
          '</span><small>× ' +
          v.qty +
          '</small></button>'
        )
      })
      .join('') || '<div class="hint">' + t('No parts yet.', 'Henüz parça yok.') + '</div>'
  $('settings').innerHTML = s
    ? settings(s, tr, pairAt(current().items, current().idx))
    : '<section class="hint">' +
      t(
        'Select a part to set dimensions, edit joints and plan your print.',
        'Ölçüleri, bağlantıları ve baskı planını düzenlemek için parça seç.',
      ) +
      '</section>'
  if (!s) {
    $('cut').innerHTML = ''
    icons()
    return
  }
  if (a.error) {
    $('invalid').textContent = error(a)
    $('stage').hidden = true
    $('cut').innerHTML = ''
    $('viewerControls').hidden = true
    icons()
    return
  }
  if (a.count === 1 && tab === 'joint') tab = 'model'
  piece = Math.min(piece, a.count - 1)
  $('jointControl').hidden = tab !== 'joint'
  document.querySelectorAll('[data-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab)
    b.disabled = b.dataset.tab === 'joint' && a.count === 1
  })
  $('direct').innerHTML = a.hardware
    ? '<b>' +
      label(a.d, tr) +
      '</b>' +
      (a.d.adjustable ? '<button data-dim="boltLength">L ' + fmt(s.boltLength) + ' mm</button>' : '')
    : `<button data-dim="profile">${a.h} × ${a.w}</button><span>×</span><button data-dim="length">${fmt(s.length)} mm</button><span>·</span><button data-dim="slot">${t('Slot', 'Kanal')} ${s.slot}</button>`
  $('paints').innerHTML = palette
    .map(
      ([c], i) =>
        '<button data-color="' +
        i +
        '" aria-label="PLA ' +
        (i + 1) +
        '" style="background:' +
        c +
        '" class="' +
        (i === paint ? 'chosen' : '') +
        '"></button>',
    )
    .join('')
  $('cut').innerHTML =
    `<div class="titleRow"><h3>${icon('scissors')}${t('Cut plan', 'Kesim planı')} · ${a.count}</h3><small>${icon('check')}${t('Fits build volume', 'Baskı alanına uygun')}</small></div>
 <div class="pieces">${Array.from({ length: a.count }, (_, i) => '<button data-piece="' + i + '" class="' + (i === piece ? 'active' : '') + '"><b>' + String(i + 1).padStart(2, '0') + '</b>' + fmt(a.length) + ' mm</button>').join('')}</div>
 <div class="titleRow"><span>${s.qty} × ${a.count} ${t('parts', 'parça')}${a.pins ? ' + ' + a.pins * s.qty + t(' dowels', ' kavela') : ''}</span><span>${t('Print length', 'Baskı boyu')} <b>${fmt(a.length + (piece < a.count - 1 ? a.extra : 0))} mm</b> · ${s.axis.toUpperCase()}</span></div>`
  const sel = q('.pieces .active')
  sel.parentElement.scrollLeft = sel.offsetLeft - sel.parentElement.offsetLeft - 20
  design.update(s, a, piece, tab, home)
  design.color(palette[paint][1])
  icons()
}
function edit(fn, home = false) {
  hist.edit(fn)
  if (home) {
    tab = 'model'
    piece = 0
  }
  render(home)
}
function hidePanels() {
  document.querySelectorAll('.drawer').forEach((n) => n.classList.remove('drawer'))
}
function add(id) {
  if (!editing) {
    pending = id
    location.hash = 'editor'
    return
  }
  if (current().items.length >= 100) return toast(t('100 parts maximum', 'En fazla 100 parça'))
  const s = make(id, active() && !plan(active()).error ? active() : undefined)
  edit((p) => {
    p.idx = p.items.push(s) - 1
  }, true)
  hidePanels()
  $('inspector').scrollTop = 0
  $('tree').scrollTop = $('tree').scrollHeight
}
function change(id, v) {
  edit((p) => {
    const s = p.items[p.idx]
    if (id === 'connection') {
      const match = pairAt(p.items, p.idx)
      const parts = pair(match.slot, v, s, undefined, s.qty)
      parts.forEach((part, i) => (part.axis = p.items[match.i + i].axis))
      p.items.splice(match.i, 2, ...parts)
    } else if (id === 'interference') s.gap = +(0.2 - Number(v) / 2).toFixed(5)
    else if (id === 'metricHead' || id === 'metricSize') {
      const d = catalog[s.profile]
      const item = make(
        (id === 'metricHead' ? v : d.code) + '-M' + (id === 'metricSize' ? v : d.metric.d),
        s,
      )
      if (s.boltLength != null) item.boltLength = s.boltLength
      item.qty = s.qty
      item.axis = s.axis
      p.items[p.idx] = item
    } else if (id === 'preset') {
      if (v === 'u1') for (const part of p.items) part.x = part.y = part.z = 270
    } else if (id === 'slot') {
      s.custom = v === 'custom'
      if (!s.custom) s.slot = +v
    } else if (id === 'profile') {
      const other = make(v, s)
      other.qty = s.qty
      if (!catalog[v].hardware) other.length = s.length
      p.items[p.idx] = other
    } else if (id === 'mode') {
      s.mode = v
      if (v === 'snap') s.depth = Math.max(10, s.depth)
    } else if (id === 'face') {
      s.closed = s.closed.includes(v) ? s.closed.filter((i) => i !== v) : [...s.closed, v]
    } else if (id === 'opening') s.slot = +v
    else if (id === 'qty') s.qty = Math.min(100, Math.max(1, Math.round(+v)))
    else if (['x', 'y', 'z', 'margin'].includes(id)) {
      for (const item of p.items) item[id] = +v
    } else if (id === 'axis' || id === 'weight') s[id] = v
    else s[id] = +v
    const updated = p.items[p.idx]
    if (catalog[updated.profile].hardware) updated.length = plan(updated).shape.length
  }, ['profile', 'connection', 'metricHead'].includes(id))
}
function direct(key) {
  const s = active(),
    d = catalog[s.profile],
    a = plan(s)
  if (key === 'profile' || (key === 'slot' && d.kind !== 'sigma')) {
    if (key === 'slot')
      return modal(
        t('Slot width', 'Kanal genişliği'),
        d.slots
          .map((v) => '<button class="secondary" data-slot="' + v + '">' + v + ' mm</button>')
          .join(''),
      )
    modal(
      t('Change section', 'Kesiti değiştir'),
      '<div class="cards picker">' +
        entries
          .filter((v) => !v.hardware)
          .map((v) => card(v, tr).replace('data-add', 'data-replace'))
          .join('') +
        '</div>',
    )
    return
  }
  if (key === 'fixed') return
  const bolt = key === 'boltLength'
  const len = key === 'length'
  modal(
    bolt
      ? d.code === 'flat'
        ? t('Length including head', 'Baş dahil boy')
        : t('Length under head', 'Baş altı boyu')
      : len
        ? t('Overall length', 'Toplam uzunluk')
        : t('Mouth width', 'Kanal genişliği'),
    `<form id="quick"><input id="value" aria-label="mm" type="number" step="any" required min="${bolt ? 0.1 : len ? 10 : a.k * 3.5}" max="${bolt ? 80 : len ? 20000 : 8 * a.k}" value="${s[key]}"><span>mm</span><button class="primary">${t('Apply', 'Uygula')}</button></form>${len ? '<p class="hint">' + t('Editing the assembled length recalculates the cut plan.', 'Toplam uzunluk değişince kesim planı yeniden hesaplanır.') + '</p>' : ''}`,
  )
  $('value').select()
  $('quick').onsubmit = (e) => {
    e.preventDefault()
    const v = +$('value').value
    $('dialog').close()
    if (bolt) return change(key, v)
    edit((p) => {
      const m = p.items[p.idx]
      m[key] = v
      if (!len) {
        m.custom = !d.slots.includes(v)
        m.chamber = Math.max(m.chamber, v + d.p / 10)
      }
    })
  }
}
function download(name, content) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 20000)
}
async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!r.ok) throw Error('API ' + r.status)
  return r.json()
}
async function status() {
  if (!local)
    try {
      account = await api('status')
    } catch {
      account = { billing: false, pro: false }
    }
  const preview = q('#previewNote')
  if (preview)
    preview.textContent = account.billing ? '' : t('Free during preview', 'Önizleme süresince ücretsiz')
  const btn = q('[data-subscribe]')
  if (btn)
    btn.innerHTML =
      (account.billing
        ? account.pro
          ? t('Manage subscription', 'Aboneliği yönet')
          : t('Subscribe', 'Abone ol')
        : t('Try Pro tools', 'Pro araçlarını dene')) + icon('arrow-right')
  icons()
}
function guide() {
  modal(
    t('Print guide', 'Baskı kılavuzu'),
    t(
      '<p>Click a library card to add a part. Click a dimension on the canvas to edit it. The drawn length is one segment. The editor changes the total length. Drag to orbit, scroll to zoom. Use ⌘/Ctrl Z to undo and Shift Z with the same modifier to redo.</p><p>Plug connects adjacent segments. Dowel adds loose hex keys. Snap uses two flexible arms. A 0.2 mm side gap gives 0.4 mm across flats. Test with a short sample before printing. Each socket adds 0.35 mm axial clearance.</p><p>Slide T-heads into open rail ends, place the corner plate, then turn the matching nut or press on the washer. Metric threads are modeled as helices. Radial offset increases only the internal radius. A positive diameter interference tightens the smooth collar. Use the frame fit sample first. Slot nut blanks have a plain pilot hole.</p><p>Import 3MF as geometry. Check brim and adhesion for upright prints and supports for flat ones. These are non-load-bearing prototype approximations. Vendor compatibility and physical fit are unverified.</p>',
      '<p>Kart seçerek parça ekle. Tuvaldeki ölçüye tıklayarak düzenle. Çizim tek bölümün boyunu gösterir, düzenleme toplam uzunluğu değiştirir. Sürükleyerek döndür, tekerlekle yakınlaştır. ⌘/Ctrl Z geri alır, aynı tuşlara Shift eklemek yineler.</p><p>Geçmede uç yuvaya oturur. Kavelada ayrı altıgen pim basılır. Tırnaklı uçta iki esnek kol vardır. Tek yanda 0,2 mm boşluk, karşılıklı yüzeylerde 0,4 mm fark verir. Her yuvada ayrıca 0,35 mm derinlik payı var. Önce kısa test bas.</p><p>T başları açık profil ucundan kaydır, plakayı oturt. Somunu çevirerek ya da bileziği bastırarak tak. Metrik dişler helis olarak modellenir. Radyal pay yalnızca iç diş yarıçapını artırır. Pozitif çap sıkılığı düz bileziği sıkılaştırır. Önce çerçeve geçme testini bas. Kanal somunu gövdeleri dişsizdir.</p><p>3MF dosyasını geometri olarak aç. Dikeyde tutunma ve brim, yatayda destek ihtiyacını kontrol et. Taşıyıcı olmayan prototiplerdir. Üretici uyumu ve fiziksel geçmeler doğrulanmadı.</p>',
    ),
  )
}
function frameDialog() {
  const input = (key, title, n) =>
    `<label>${title}<div class="field"><input id="${key}" type="number" value="${n}" required min="80" max="5000" step="any"><small>mm</small></div></label>`
  modal(
    t('Frame builder', 'Çerçeve tasarımı'),
    `<form id="frameForm">
  <svg viewBox="0 0 390 254" class="sketch" id="sketch"></svg>
  <div class="row">${input('fw', t('Outer width', 'Dış genişlik'), 400)}${input('fh', t('Outer height', 'Dış yükseklik'), 300)}
  <label>${t('Section', 'Kesit')}<select id="fp"><option value="20">2020</option><option value="30">3030</option><option value="40">4040</option></select></label></div>
  <div class="toggles" id="frameFit">${Object.entries(fitTypes)
    .map(([key, n]) => '<button type="button" data-fit="' + key + '">' + n[+tr] + '</button>')
    .join('')}</div>
  <div id="fitDetail"><div><strong id="pairName"></strong><p class="hint" id="pairNote"></p></div><label><span id="fitLabel"></span><select id="allowance"></select></label></div>
  <p class="hint" id="frameHint"></p>
  <div class="row"><button type="button" class="secondary" id="sample">${icon('flask-conical')}${t('Fit test · 3MF', 'Geçme testi · 3MF')}</button>
  <button class="primary" id="addFrame">${icon('plus')}${t('Add kit to project', 'Seti projeye ekle')}</button></div></form>`,
  )
  let fit = 'threaded',
    kit
  function prior() {
    return active() && !plan(active()).error ? active() : undefined
  }
  function slot() {
    return { 20: 6, 30: 8, 40: 10 }[$('fp').value]
  }
  function choose(key) {
    fit = key
    const m = metric[railMetric[slot()]],
      screw = key === 'threaded',
      snap = key === 'snap'
    for (const b of $('frameFit').children) {
      b.classList.toggle('active', b.dataset.fit === fit)
      b.setAttribute('aria-pressed', String(b.dataset.fit === fit))
      b.onclick = () => {
        choose(b.dataset.fit)
        draw()
      }
    }
    $('pairName').textContent = screw
      ? t('T-bolt + nut', 'T cıvata + somun') + ' · ' + designation({ metric: m })
      : snap
        ? t('Split pin + washer', 'Tırnaklı pim + bilezik')
        : t('Smooth pin + collar', 'Düz pim + bilezik')
    $('pairNote').textContent = screw
      ? t('Right-hand thread. Offset applies to the nut only.', 'Sağ diş. Pay yalnızca somuna uygulanır.')
      : snap
        ? t('Slide the washer over the two hooks.', 'Bileziği iki tırnağın üzerinden geçir.')
        : t('Higher values tighten the fit.', 'Değer arttıkça geçme sıkılaşır.')
    $('fitLabel').textContent = screw
      ? t('Radial offset', 'Radyal pay')
      : snap
        ? t('Neck gap', 'Boyun payı')
        : t('Interference Ø', 'Çapta sıkılık')
    const def = screw ? defaults(m) : snap ? 0.2 : 0.15
    $('allowance').innerHTML = (
      screw
        ? [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]
        : snap
          ? [0.1, 0.15, 0.2, 0.25, 0.3]
          : [0.2, 0.175, 0.15, 0.125, 0.1]
    )
      .map(
        (g) =>
          '<option value="' +
          g +
          '" ' +
          (def === g ? 'selected' : '') +
          '>' +
          (screw || snap ? g : 0.4 - 2 * g).toFixed(2) +
          ' mm</option>',
      )
      .join('')
  }
  function draw() {
    const w = +$('fw').value,
      h = +$('fh').value,
      p = +$('fp').value
    try {
      kit = frame(w, h, p, prior(), fit, +$('allowance').value)
    } catch {
      kit = null
    }
    $('sample').disabled = $('addFrame').disabled = !kit
    if (!kit) {
      $('sketch').innerHTML = ''
      $('frameHint').textContent =
        t('Check build volume and dimensions. Range ', 'Baskı alanı ve ölçüleri kontrol et. Aralık ') +
        p * 4 +
        '–5000 mm'
      return
    }
    const f = Math.min(306 / w, 188 / h),
      W = w * f,
      H = h * f,
      x = (366 - W) / 2,
      y = (274 - H) / 2,
      k = p * f
    const corner = (a, b, dx, dy) =>
      `<g transform="translate(${a} ${b}) scale(${dx * k} ${dy * k})"><path fill="#245cf2" d="M0 0H2V1H1V2H0Z"/><g fill="white"><circle cx=".5" cy=".5" r=".15"/><circle cx="1.5" cy=".5" r=".15"/><circle cx=".5" cy="1.5" r=".15"/></g></g>`
    $('sketch').innerHTML =
      `<g transform="translate(${x} ${y})" text-anchor="middle" font-size="12" font-weight="600" fill="#214878"><path fill="#849bb6" fill-rule="evenodd" d="M0 0h${W}v${H}H0Z M${k} ${k}h${W - 2 * k}v${H - 2 * k}H${k}Z"/><rect x="${k / 2}" y="${k / 2}" width="${W - k}" height="${H - k}" fill="none" stroke="#263b58" stroke-width="${k * 0.25}"/>
  ${corner(0, 0, 1, 1)}${corner(W, 0, -1, 1)}${corner(0, H, 1, -1)}${corner(W, H, -1, -1)}
  <path d="M0 -6v-5H${W}v5M${W + 6} 0h5V${H}h-5" fill="none" stroke="#1754ee"/>
  <text x="${W / 2}" y="-18">${w} mm</text><text transform="translate(${W + 26} ${H / 2}) rotate(90)">${h} mm</text>
  ${W > 123 && H > 60 ? '<text x="' + W / 2 + '" y="' + (H / 2 + 4) + '">' + fmt(w - 2 * p) + ' × ' + fmt(h - 2 * p) + '</text>' : ''}</g>`
    $('frameHint').textContent =
      '2 × ' +
      w +
      ' mm + 2 × ' +
      fmt(h - 2 * p) +
      ' mm · ' +
      (fit === 'threaded'
        ? t('4 plates, 12 bolts and 12 nuts.', '4 plaka, 12 cıvata ve 12 somun.')
        : t('4 plates, 12 pins and 12 collars.', '4 plaka, 12 pim ve 12 bilezik.'))
  }
  choose(fit)
  $('frameForm').oninput = (e) => {
    if (e.target.id === 'fp') choose(fit)
    draw()
  }
  $('sample').onclick = () => {
    try {
      const items = fitSample(slot(), fit, prior(), +$('allowance').value)
      const sheets = layout(
        items.flatMap((s) => models(s, plan(s))),
        items[0],
      )
      const name =
        'ExtrudeKit-' +
        items[0].profile +
        '-' +
        fit +
        '-' +
        $('allowance').selectedOptions[0].text.replace(' mm', '')
      if (sheets.length === 1) download(name + '.3mf', threeMF(sheets[0]))
      else download(name + '.zip', plates({ items }))
    } catch {
      $('frameHint').textContent = t(
        'Check fit test dimensions.',
        'Test baskısının boyutlarını kontrol et.',
      )
    }
  }
  $('frameForm').onsubmit = (e) => {
    e.preventDefault()
    if (!kit) return
    $('dialog').close()
    edit((p) => {
      p.idx = p.items.length
      p.items.push(...kit)
    }, true)
    hidePanels()
  }
  draw()
}

function projectMenu() {
  modal(
    t('Project', 'Proje'),
    option('new', 'file-plus', t('New blank project', 'Yeni boş proje')) +
      option('load', 'upload', t('Open JSON project', 'JSON projesi aç')) +
      option('save', 'save', t('Save JSON project', 'JSON projesini kaydet')) +
      option(
        'frame',
        'boxes',
        t('Frame builder', 'Çerçeve tasarımı'),
        t(
          '4 rails, 4 L plates and 12 pairs of fasteners',
          '4 profil, 4 L plaka ve 12 çift bağlantı elemanı',
        ),
      ) +
      option('source', 'file-code', t('Open source · MIT', 'Açık kaynak · MIT')),
  )
}
async function engineering(action) {
  const project =
    action === 'bundle' ? parseProject(current()) : parseProject({ ...blank(), items: [active()] })
  const r = await fetch('/api/engineering', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, project }),
  })
  if (!r.ok) {
    await status()
    throw Error('Pro')
  }
  return action === 'analysis' ? r.json() : r.blob()
}
async function action(name) {
  const s = active()
  if (['analysis', 'dxf', 'bundle'].includes(name) && (!account.pro || account.billing)) {
    await status()
    if (!account.pro)
      return modal(
        'Pro',
        option(
          'subscribe',
          'arrow-up-right',
          account.billing
            ? t('Subscribe · $3/mo', 'Abone ol · 3 $/ay')
            : t('Billing is offline', 'Ödeme kapalı'),
        ) + option('source', 'file-code', t('Self-host free', 'Kendi sunucunda ücretsiz çalıştır')),
      )
  }
  if (name === 'source') {
    if (local) {
      location.href = 'https://github.com/yigitatakan/extrudekit'
      return
    }
    location.href = '/source.zip'
    return
  }
  if (name === 'subscribe') {
    if (!account.billing) {
      if (!account.pro) return toast(t('Service unavailable', 'Servise ulaşılamadı'))
      if (!editing) {
        location.hash = 'editor'
      }
      toast(t('Pro included on this installation.', 'Bu kurulumda Pro araçları dahil.'))
      return
    }
    if (account.pro) {
      location.href = account.portal
      return
    }
    modal(
      'ExtrudeKit Pro',
      `<p>${t('Subscribe on Polar, then enter your license key. Hosted engineering operations send the current design to this server.', 'Polar üzerinden abone ol, ardından lisans anahtarını gir. Barındırılan mühendislik işlemleri etkin tasarımı sunucuya iletir.')}</p><a class="primary" target="_blank" rel="noopener" href="${esc(account.checkout)}">Polar · $3 / ${t('month', 'ay')}</a><form id="license"><input type="password" required autocomplete="off" class="boxInput" placeholder="Polar license key"><button class="secondary">${t('Unlock', 'Etkinleştir')}</button></form><p id="licenseError"></p>`,
    )
    $('license').onsubmit = async (e) => {
      e.preventDefault()
      try {
        await api('license', 'POST', { key: q('#license input').value.trim() })
        $('dialog').close()
        await status()
        toast('ExtrudeKit Pro')
      } catch {
        $('licenseError').textContent = t(
          'Check license and try again.',
          'Lisansı kontrol edip yeniden dene.',
        )
      }
    }
    return
  }
  if (name === 'dismiss') return hidePanels()
  if (name === 'library') {
    if (innerWidth <= 960) {
      hidePanels()
      $('libraryPanel').classList.add('drawer')
    } else
      modal(
        t('Add a part', 'Parça ekle'),
        '<input id="pickerSearch" class="boxInput" placeholder="' +
          t('Search…', 'Ara…') +
          '"><div id="picks">' +
          lib(tr, '', '') +
          '</div>',
      )
    return
  }
  if (name === 'inspector') {
    hidePanels()
    $('inspector').classList.add('drawer')
    return
  }
  if (name === 'new') return edit((p) => Object.assign(p, blank()), true)
  if (name === 'load') return $('import').click()
  if (name === 'save') return download('ExtrudeKit.json', JSON.stringify(parseProject(current()), null, 2))
  if (name === 'frame') {
    if (current().items.length > 95)
      return toast(t('Not enough room for this kit', 'Bu set için yeterli boş satır yok'))
    return frameDialog()
  }
  if (name === 'addNut') {
    if (current().items.length >= 100) return toast(t('100 parts maximum', 'En fazla 100 parça'))
    edit((p) => {
      p.idx = p.items.push({ ...make('hexnut-M' + catalog[s.profile].metric.d, s), qty: s.qty }) - 1
    }, true)
    $('tree').scrollTop = $('tree').scrollHeight
    return
  }
  if (name === 'duplicate') {
    if (current().items.length < 100)
      edit((p) => {
        p.idx = p.items.push({ ...s, closed: [...s.closed] }) - 1
      }, true)
    return
  }
  if (name === 'remove')
    return edit((p) => {
      p.items.splice(p.idx, 1)
      p.idx = Math.max(0, Math.min(p.idx, p.items.length - 1))
    }, true)
  if (name === 'analysis') {
    const a = plan(s)
    if (a.error) return toast(error(a))
    const m = account.billing ? await engineering('analysis') : properties(s)
    return modal(
      t('Section analysis', 'Kesit analizi'),
      '<div class="analysis">' +
        mini(s, a) +
        Object.entries({
          A: fmt(m.area) + ' mm²',
          'Cx / Cy': fmt(m.cx) + ' / ' + fmt(m.cy) + ' mm',
          Ix: fmt(m.Ix) + ' mm⁴',
          Iy: fmt(m.Iy) + ' mm⁴',
          V: fmt(m.volume / 1000) + ' cm³',
        })
          .map(([k, v]) => '<div class="titleRow"><b>' + k + '</b>' + v + '</div>')
          .join('') +
        '</div><p class="hint">' +
        t(
          'Base cross-section, centroidal axes. Volume includes all segments and keys in one unit. No strength rating.',
          'Ana kesit ve merkezden geçen eksenler. Hacim bir birim için tüm gövde ve pimleri içerir. Dayanım hesabı içermez.',
        ) +
        '</p>' +
        option('dxf', 'download', 'DXF'),
    )
  }
  if (name === 'dxf')
    return download('ExtrudeKit-' + s.profile + '.dxf', account.billing ? await engineering(name) : dxf(s))
  if (name === 'plates') return download('ExtrudeKit-Plates.zip', plates(parseProject(current())))
  if (name === 'bundle' || name === 'bom') {
    const p = parseProject(current())
    if (name === 'bom') return download('BOM.csv', bom(p.items))
    return download('ExtrudeKit.zip', account.billing ? await engineering(name) : bundle(p))
  }
  if (['stl', '3mf', 'trial', 'single'].includes(name)) {
    const a = plan(s)
    if (a.error) return toast(error(a))
    const [file, bytes] = files(s, name, piece)
    return download(file, bytes)
  }
}
function exportMenu() {
  modal(
    t('Export', 'Dışa aktar'),
    '<p class="hint">' +
      t(
        'Selected design · one set. Use quantities from the parts list.',
        'Seçili tasarım · bir set. Baskı adedini parça listesinden uygula.',
      ) +
      '</p>' +
      option('3mf', 'layers', t('3MF · All plates', '3MF · Tüm tablalar')) +
      option('stl', 'package', t('STL · Parts ZIP', 'STL · Parçalar ZIP')) +
      option('single', 'file-box', 'STL · ' + t('Segment ', 'Parça ') + (piece + 1)) +
      option('dxf', 'scan-line', 'DXF · ' + t('Base section', 'Ana kesit') + ' · PRO') +
      '<h4>' +
      t('PROJECT', 'PROJE') +
      '</h4>' +
      option(
        'plates',
        'printer',
        t('3MF · Project plates with quantities', '3MF · Adetleriyle proje tablaları'),
      ) +
      option('bom', 'file-spreadsheet', t('Bill of materials', 'Malzeme listesi') + ' · CSV') +
      option('bundle', 'package', t('Batch STL, DXF & reports', 'Toplu STL, DXF ve raporlar') + ' · PRO'),
  )
}
function undo(redo = false) {
  if (redo) hist.redo()
  else hist.undo()
  piece = 0
  render(true)
}
function demo(id) {
  const s = make(id)
  s.length = +id === 4080 ? 250 : 178
  $('modelname').textContent = id
  document
    .querySelectorAll('[data-sample]')
    .forEach((b) => b.classList.toggle('active', b.dataset.sample === id))
  design.update(s, plan(s), 0, 'model', true)
}
function page() {
  design?.dispose()
  $('dialog').close()
  const hash = location.hash.slice(1)
  editing = ['editor', 'catalog'].includes(hash)
  document.body.classList.toggle('editing', editing)
  document.documentElement.lang = tr ? 'tr' : 'en'
  document.title = editing
    ? t('Editor', 'Editör') + ' · ExtrudeKit'
    : t(
        '3D Printable T-Slot Profile Generator | ExtrudeKit',
        '3B Baskı için Sigma Profil Tasarımı | ExtrudeKit',
      )
  $('root').innerHTML = editing ? editor(tr) : landing(tr)
  design = viewer()
  if (editing) {
    drawLibrary()
    render(true)
    if (pending) {
      const id = pending
      pending = null
      add(id)
    } else if (hash === 'catalog') action('library')
  } else {
    demo('2040')
    if (hash && $(hash)) $(hash).scrollIntoView()
    else scrollTo(0, 0)
  }
  icons()
  status()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a,[data-dim]')
  if (!b) {
    if (e.target === $('dialog')) $('dialog').close()
    return
  }
  const d = b.dataset
  if (b.hasAttribute('data-lang')) {
    tr = !tr
    if (!local) window.history.replaceState({}, '', (tr ? '/tr/' : '/') + location.hash)
    page()
    return
  }
  if (d.source !== undefined && local) {
    e.preventDefault()
    action('source')
    return
  }
  if (d.family && local) {
    e.preventDefault()
    pending = entries.find((v) => v.h == d.family && v.w == d.family).id
    location.hash = 'editor'
    return
  }
  if (d.sample) return demo(d.sample)
  if (d.subscribe !== undefined) return run('subscribe')
  if (d.close !== undefined) return $('dialog').close()
  if (d.dim) {
    if (!editing) {
      pending = $('modelname').textContent
      location.hash = 'editor'
      return
    }
    return direct(d.dim)
  }
  if (d.add || d.action || d.file || d.replace || d.slot) $('dialog').close()
  if (d.add) return add(d.add)
  if (d.action || d.file) return run(d.action || d.file)
  if (!editing) return
  if (d.replace) return change('profile', d.replace)
  if (d.slot) return change('slot', d.slot)
  if (d.face != null) return change('face', +d.face)
  if (d.mode) return change('mode', d.mode)
  if (d.tab) {
    tab = d.tab
    return render()
  }
  if (d.color != null) {
    paint = +d.color
    return render()
  }
  if (d.index != null) {
    current().idx = +d.index
    tab = 'model'
    piece = 0
    render(true)
    return
  }
  if (d.piece != null) {
    piece = +d.piece
    tab = 'model'
    render()
    return
  }
  if (b.id === 'undo' || b.id === 'redo') undo(b.id === 'redo')
  if (b.id === 'file') projectMenu()
  if (b.id === 'help') guide()
  if (b.id === 'export') exportMenu()
})
async function run(name) {
  try {
    await action(name)
  } catch (err) {
    if (err.message === 'mixed-bed')
      return toast(
        t(
          'Use the same printer volume and margin for all parts.',
          'Tüm parçalarda aynı baskı hacmi ve kenar payını kullan.',
        ),
      )
    if (['50 MB', '600'].includes(err.message))
      return toast(t('Reduce the batch size. Limit ', 'Parti boyutunu azalt. Sınır ') + err.message)
    toast(
      t('Check settings or service availability.', 'Ayarları ve servis durumunu kontrol et.') +
        ' ' +
        (err.message === '50 MB' ? '50 MB' : ''),
    )
  }
}
document.addEventListener('change', (e) => {
  const el = e.target
  if (el.id === 'filter') drawLibrary()
  if (el.id === 'projectName') edit((p) => (p.name = el.value))
  const id = el.dataset.field
  if (!id) return
  if (id === 'preset' && el.value === 'custom') return q('[data-field=x]').select()
  if (el.value === '') return render()
  change(id, el.value)
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') drawLibrary()
  if (e.target.id === 'pickerSearch') $('picks').innerHTML = lib(tr, '', e.target.value)
  if (e.target.id === 'explode') design.update(active(), plan(active()), piece, tab)
})
$('import').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  try {
    if (f.size > 512000) throw Error()
    const p = parseProject(JSON.parse(await f.text()))
    edit((v) => Object.assign(v, p), true)
  } catch {
    toast(t('Invalid project file', 'Geçersiz proje dosyası'))
  }
  e.target.value = ''
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hidePanels()
  if (!editing || $('dialog').open || e.target.matches('input,select,textarea')) return
  if ((e.metaKey || e.ctrlKey) && ['y', 'z'].includes(e.key.toLowerCase())) {
    e.preventDefault()
    undo(e.shiftKey || e.key.toLowerCase() === 'y')
  }
})
window.addEventListener('hashchange', () => {
  if (!editing && !['#editor', '#catalog'].includes(location.hash)) {
    if (!location.hash || location.hash === '#home') scrollTo(0, 0)
    return
  }
  page()
})
const request = new URLSearchParams(location.search).get('part')
if (request && Object.hasOwn(catalog, request)) {
  pending = request
  window.history.replaceState({}, '', location.pathname + '#editor')
}
page()
