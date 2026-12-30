import { metric, metricTypes, designation, fitTypes } from './fasteners.js'
import { logo, icon, card } from './landing.js'
import { groups, catalog, entries } from './catalog.js'
import { make, label } from './project.js'
import { mini } from './view.js'
import { plan } from './geometry.js'
export function fmt(x) {
  return Number(x.toFixed(3))
}
export const esc = (x) => String(x).replace(/[<>"&']/g, (c) => '&#' + c.charCodeAt(0) + ';')
export const field = (id, text, n, unit = 'mm', step = 'any') =>
  `<label>${text}<div class="field"><input type="number" data-field="${id}" step="${step}" value="${fmt(n)}"><small>${unit}</small></div></label>`
export const select = (id, text, options, val) =>
  `<label>${text}<select data-field="${id}">${options.map(([k, n]) => '<option value="' + k + '" ' + (val == k ? 'selected' : '') + '>' + n + '</option>').join('')}</select></label>`
export function editor(tr) {
  const t = (e, u) => (tr ? u : e)
  const tool = (id, i, txt) =>
    '<button id="' +
    id +
    '" class="tool" title="' +
    txt +
    '" aria-label="' +
    txt +
    '">' +
    icon(i) +
    '</button>'
  return `<header class="edhead">${logo}<i></i><input id="projectName" maxlength="60" placeholder="${t('Untitled project', 'İsimsiz proje')}">
 ${tool('undo', 'undo-2', t('Undo', 'Geri al') + ' ⌘Z')}${tool('redo', 'redo-2', t('Redo', 'Yinele') + ' ⇧⌘Z')}<div class="grow"></div>
 <button id="file" class="flat">${icon('folder-open')}<span>${t('Project', 'Proje')}</span>${icon('chevron-down')}</button><button class="flat" data-lang>${t('TR', 'EN')}</button>
 ${tool('help', 'circle-help', t('Guide', 'Kılavuz'))}
 <button class="primary" id="export">${icon('download')} <span>${t('Export', 'Dışa aktar')}</span></button>
 </header><div class="board">
 <aside id="libraryPanel"><div class="panelTitle">${icon('boxes')}${t('Part library', 'Parça kütüphanesi')}<button data-action="dismiss" class="onlySmall">×</button></div>
 <div class="filters"><div class="field">${icon('search')}<input type="search" id="search" placeholder="${t('Search parts or 2040…', 'Parça veya 2040 ara…')}"></div>
 <select id="filter" aria-label="Category"><option value="">${t('All categories', 'Tüm kategoriler')}</option>${Object.entries(
   groups,
 )
   .map(([key, v]) => '<option value="' + key + '">' + v[+tr] + '</option>')
   .join('')}</select></div>
 <div id="libraryList"></div></aside>
 <div class="center">
 <div id="viewer"><div id="stage"></div>
 <div id="empty">${icon('box')}<h2>${t('Your workspace is empty', 'Çalışma alanın boş')}</h2><p>${t('Add your first profile or a connector from the library.', 'Kütüphaneden ilk profilini veya bağlantı parçasını ekle.')}</p><button class="primary" data-action="library">${icon('plus')}${t('Add a part', 'Parça ekle')}</button><button class="flat" data-action="frame">${icon('boxes')}${t('Build a frame', 'Çerçeve tasarla')}</button><button class="flat" data-action="load">${t('Open project file', 'Proje dosyası aç')}</button></div>
 <div id="viewerControls" hidden>
 <div class="toolbar"><div class="tools" id="tabs"><button data-tab="model">${icon('box')}${t('3D', '3B')}</button><button data-tab="joint">${t('Joint', 'Birleşim')}</button><button data-tab="section">${t('Section', 'Kesit')}</button></div>
 <div class="tools">${tool('measure', 'ruler', t('Dimensions', 'Ölçüler'))}${tool('expand', 'maximize', t('Expand', 'Genişlet'))}</div></div>
 <div id="direct"></div><div id="axisView"></div>
 <div id="zoom" class="tools">${tool('zoomOut', 'minus', '−')}<button id="percent">100%</button>${tool('zoomIn', 'plus', '+')}${tool('fit', 'scan', t('Fit', 'Sığdır'))}</div>
 <div id="paints"></div>
 <div id="jointControl" class="tools" hidden>${t('Joined', 'Birleşik')} <input type="range" min="0" max="100" id="explode" value="94"> ${t('Exploded', 'Ayrık')}</div>
 </div><div id="invalid" hidden></div></div>
 <div id="cut"></div>
 <div class="mobileActions"><button data-action="library">${icon('boxes')}${t('Library', 'Kütüphane')}</button><button data-action="inspector">${icon('sliders-horizontal')}${t('Properties', 'Özellikler')}</button></div>
 </div>
 <aside id="inspector"><div class="panelTitle">${icon('layers')}${t('Project parts', 'Proje parçaları')}<button data-action="dismiss" class="onlySmall">×</button><button data-action="library" class="addBtn" title="+">${icon('plus')}</button></div>
 <div id="tree"></div><div id="settings"></div></aside></div>`
}
export function lib(tr, group, term) {
  const q = term
    .toLowerCase()
    .replace(/[×\s]/g, '')
    .replace(/(\d)x(\d)/g, '$1$2')
  const list = entries.filter(
    (d) =>
      (!group || d.kind === group) &&
      [
        d.id,
        d.en,
        d.tr,
        d.metric ? 'M' + d.metric.d : '',
        metricTypes[d.code]?.[2],
        d.metric ? 'vida cıvata civata bolt screw' : '',
        ...groups[d.kind],
        d.h ? d.h + 'mm' : '',
        ...d.slots.map((x) => x + 'mm'),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .replace(/\s/g, '')
        .includes(q),
  )
  return (
    Object.keys(groups)
      .map((k) => {
        const rows = list.filter((x) => x.kind === k)
        return rows.length
          ? '<h4>' +
              groups[k][+tr] +
              ' <span>' +
              rows.length +
              '</span></h4><div class="cards">' +
              rows.map((d) => card(d, tr)).join('') +
              '</div>'
          : ''
      })
      .join('') || '<p class="hint">' + (tr ? 'Sonuç bulunamadı.' : 'No matches.') + '</p>'
  )
}
function hardwareFields(s, d, tr, match) {
  const t = (en, tu) => (tr ? tu : en),
    m = d.metric,
    c = d.code
  let html = match
    ? select(
        'connection',
        t('Change both parts', 'İki parçayı birlikte değiştir'),
        Object.entries(fitTypes).map(([key, n]) => [key, n[+tr]]),
        match.fit,
      )
    : ''
  if (m) {
    if (d.kind === 'metric' && !match) {
      html +=
        '<div class="row">' +
        select(
          'metricSize',
          t('Thread', 'Diş'),
          Object.values(metric).map((m) => [m.d, designation({ metric: m })]),
          m.d,
        ) +
        (d.adjustable
          ? select(
              'metricHead',
              t('Head', 'Baş tipi'),
              ['hex', 'cap', 'flat'].map((k) => [k, metricTypes[k][+tr]]),
              c,
            )
          : '') +
        '</div>'
    }
    const ref = metricTypes[c]?.[2] ?? t('Custom T-head', 'Özel T baş')
    const dims =
      c === 'flat'
        ? 'Ø ' + m.d * 2 + ' · 90° · ' + t('Key ', 'Alyan ') + m.flatDrive
        : c === 'cap'
          ? 'Ø ' + m.capDiameter + ' · ' + t('Key ', 'Alyan ') + m.drive
          : c === 'tbolt'
            ? t('Slot ', 'Kanal ') + s.slot + ' · L ' + plan(s).shape.shaft
            : t('Across flats ', 'Anahtar ağzı ') + m.af
    html += '<p class="hint"><b>' + ref + ' · ' + designation(d) + '</b><br>' + dims + ' mm</p>'
    if (d.adjustable)
      html += field(
        'boltLength',
        c === 'flat'
          ? t('Length including head', 'Baş dahil boy')
          : t('Length under head', 'Baş altı boyu'),
        s.boltLength,
      )
    if (c === 'hexnut')
      html += field('gap', t('Internal radial offset', 'İç diş radyal payı'), s.gap, 'mm', 0.05)
    else if (!match)
      html +=
        '<button data-action="addNut" class="secondary">' +
        icon('plus') +
        t('Add matching nut', 'Eşleşen somun ekle') +
        ' · M' +
        m.d +
        '</button>'
    return (
      html +
      '<p class="hint">' +
      t(
        'Right-hand coarse thread. Test fit before use.',
        'Sağ yönlü, kalın adımlı diş. Önce geçmeyi dene.',
      ) +
      '</p>'
    )
  }
  if (c === 'lock')
    return (
      html +
      field('interference', t('Diameter interference', 'Çapta sıkılık'), 0.4 - 2 * s.gap, 'mm', 0.05) +
      '<p class="hint">' +
      t('Positive values tighten the fit.', 'Pozitif değer geçmeyi sıkılaştırır.') +
      '</p>'
    )
  if (c === 'catch')
    return html + field('gap', t('Radial neck gap', 'Boyunda radyal boşluk'), s.gap, 'mm', 0.05)
  if (c === 'clip')
    return (
      html +
      '<p class="hint">' +
      t('Press the washer past the two hooks.', 'Bileziği iki tırnağı geçene kadar bastır.') +
      '</p>'
    )
  return (
    html +
    '<p class="hint">' +
    s.slot +
    t(' mm slot. Test fit first.', ' mm kanal. Önce geçmeyi dene.') +
    (c === 'nut' ? t(' Unthreaded pilot hole.', ' Kılavuz deliği dişsizdir.') : '') +
    '</p>' +
    field('gap', t('Fit allowance', 'Geçme boşluğu'), s.gap, 'mm', 0.05)
  )
}
export function settings(s, tr, match) {
  const t = (e, u) => (tr ? u : e),
    d = catalog[s.profile],
    f = field
  const unit = d.p / 20
  return `<section><div class="itemHead"><b>${label(d, tr)}</b><button title="${t('Duplicate', 'Çoğalt')}" data-action="duplicate">${icon('copy')}</button><button title="${t('Remove', 'Kaldır')}" data-action="remove">${icon('trash-2')}</button></div>
 <div class="row">${d.hardware ? '' : f('length', t('Overall length', 'Toplam boy'), s.length)}${f('qty', t('Quantity', 'Adet'), s.qty, '×', 1)}</div>
 ${
   !d.hardware
     ? `<div class="row">${select('slot', t('Slot mouth', 'Kanal ağzı'), [...d.slots.map((k) => [k, k + ' mm']), ...(d.kind === 'sigma' ? [['custom', t('Custom', 'Özel')]] : [])], s.custom ? 'custom' : s.slot)}${select(
         'weight',
         t('Section', 'Kesit'),
         [
           ['light', t('Light', 'Hafif')],
           ['heavy', t('Solid web', 'Dolu gövde')],
         ],
         s.weight,
       )}</div>
 ${s.custom ? `<div class="row">${f('opening', t('Mouth', 'Ağız'), s.slot)}${f('chamber', t('Cavity', 'İç genişlik'), s.chamber)}${f('lip', t('Lip', 'Dudak'), s.lip)}</div><p class="hint">${fmt(unit * 3.5)}–${fmt(unit * 8)} / ${fmt(Math.max(9 * unit, s.slot + 2 * unit))}–${fmt(unit * 12.1)} / ${fmt(1.2 * unit)}–${fmt(unit * 2.35)} mm</p>` : ''}
 ${d.kind === 'sigma' ? '<label>' + t('Closed faces', 'Kapalı yüzler') + '<div class="toggles">' + ['↓', '→', '↑', '←'].map((v, i) => '<button data-face="' + i + '" class="' + (s.closed.includes(i) ? 'active' : '') + '">' + v + '</button>').join('') + '</div></label>' : ''}`
     : hardwareFields(s, d, tr, match)
 }
 </section>
 <section><h3>${icon('printer')}${t('Project build volume', 'Proje baskı alanı')}</h3>
 ${select(
   'preset',
   t('Printer', 'Yazıcı'),
   [
     ['u1', 'Snapmaker U1'],
     ['custom', t('Custom', 'Özel ölçüler')],
   ],
   s.x === 270 && s.y === 270 && s.z === 270 ? 'u1' : 'custom',
 )}
 <div class="row">${['x', 'y', 'z'].map((k) => f(k, k.toUpperCase(), s[k])).join('')}</div>
 <div class="row">${select(
   'axis',
   t('Orientation', 'Baskı yönü'),
   [
     ['z', t('Upright', 'Dikey') + ' · Z'],
     ['x', t('Flat', 'Yatay') + ' · X'],
     ['y', t('Flat', 'Yatay') + ' · Y'],
   ],
   s.axis,
 )}${f('margin', t('Margin', 'Kenar payı'), s.margin)}</div></section>
 ${
   d.hardware
     ? ''
     : `<section><h3>${icon('combine')}${t('Connection', 'Bağlantı')}</h3><div class="toggles">${['plug', 'pin', 'snap'].map((m, i) => '<button data-mode="' + m + '" class="' + (m === s.mode ? 'active' : '') + '">' + (tr ? ['Geçme', 'Kavela', 'Tırnaklı'] : ['Plug', 'Dowel', 'Snap'])[i] + '</button>').join('')}</div>
 <div class="row">${f('depth', t('Depth', 'Derinlik'), s.depth)}${f('gap', t('Gap per side', 'Tek yan payı'), s.gap, 'mm', 0.05)}</div>
 <button data-file="trial" class="secondary">${icon('flask-conical')}${t('Download fit test', 'Geçme testi indir')}</button></section>`
 }
 <section><button data-action="analysis" class="secondary">${icon('chart-no-axes-combined')}${t('Section analysis', 'Kesit analizi')} <small>PRO</small></button></section>`
}
