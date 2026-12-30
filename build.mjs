import fs from 'node:fs'
import { build } from 'esbuild'
import { zipSync } from 'fflate'
import { landing, logo } from './src/landing.js'
import { entries, series } from './src/catalog.js'
import { make, properties } from './src/project.js'
import { plan, section } from './src/geometry.js'
import { mini } from './src/view.js'
const dir = 'dist/'
fs.rmSync(dir, { recursive: true, force: true })
fs.mkdirSync(dir, { recursive: true })
const write = (name, data) => {
  fs.mkdirSync(dir + name.slice(0, name.lastIndexOf('/') + 1), { recursive: true })
  fs.writeFileSync(dir + name, data)
}
const script = (
  await build({
    entryPoints: ['src/app.js'],
    bundle: true,
    define: { global: 'globalThis' },
    write: false,
    minify: true,
    target: 'es2022',
    legalComments: 'inline',
  })
).outputFiles[0].text
let css = fs.readFileSync('src/style.css', 'utf8')
for (const [font, alias] of [
  ['inter', 'Inter'],
  ['manrope', 'Manrope'],
])
  for (const region of ['latin-ext', 'latin']) {
    const data = fs
      .readFileSync(
        'node_modules/@fontsource-variable/' +
          font +
          '/files/' +
          font +
          '-' +
          region +
          '-wght-normal.woff2',
      )
      .toString('base64')
    css +=
      '@font-face{font-family:' +
      alias +
      ';font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,' +
      data +
      ') format("woff2");' +
      (region === 'latin-ext'
        ? 'unicode-range:U+0100-024F,U+1E00-1EFF;'
        : 'unicode-range:U+0000-00FF,U+2000-206F,U+20AC;') +
      '}'
  }
const credits = [
  'poly2tri/LICENSE.txt',
  'fflate/LICENSE',
  'lucide/LICENSE',
  '@fontsource-variable/inter/LICENSE',
  '@fontsource-variable/manrope/LICENSE',
]
  .map((l) => l + '\n' + fs.readFileSync('node_modules/' + l, 'utf8'))
  .join('\n\n')
const template = fs.readFileSync('src/page.html', 'utf8')
const base = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : ''
const paths = []
function generate(tr, h = null) {
  const lang = tr ? 'tr' : 'en',
    t = (en, tu) => (tr ? tu : en)
  const path = (tr ? '/tr' : '') + (h ? '/profiles/' + h + '/' : '/')
  paths.push(path)
  const title =
    (h
      ? h + ' mm ' + t('T-Slot Extrusions for 3D Printing', 'Sigma Profil Modelleri')
      : t('3D Printable T-Slot Profile Generator', '3B Baskı için Sigma Profil Tasarımı')) + ' | ExtrudeKit'
  const desc = h
    ? t(
        'Compare ' +
          h +
          ' mm profile sections, dimensions and slot widths. Generate 3D printable parts, joints and cut plans.',
        h +
          ' mm sigma profil kesitlerini, ölçülerini ve kanal genişliklerini karşılaştır. Bağlantılarıyla birlikte 3MF ve STL üret.',
      )
    : t(
        'Design T-slot profiles, split them to fit a 3D printer, and export STL or 3MF with plug, dowel or snap joints. Free open-source CAD.',
        'Sigma profil tasarla, baskı alanına göre böl ve geçme, kavela veya tırnakla birlikte STL veya 3MF olarak indir. Açık kaynak CAD.',
      )
  const alt = tr ? path.slice(3) : '/tr' + path
  const tags = base
    ? `<link rel="canonical" href="${base + path}"><link rel="alternate" hreflang="en" href="${base + (tr ? alt : path)}"><link rel="alternate" hreflang="tr" href="${base + (tr ? path : alt)}">`
    : ''
  const meta =
    tags +
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': h ? 'CollectionPage' : 'WebApplication', name: h ? title : 'ExtrudeKit', description: desc, inLanguage: lang, ...(h ? {} : { applicationCategory: 'DesignApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }) })}</script>`
  const root = tr ? '/tr/' : '/'
  const table = h
    ? `<section class="spec"><h2>${t('Section properties', 'Kesit özellikleri')}</h2><p>${t('Calculated from the printable base section at its default slot width. Moments are about the centroidal axes.', 'Değerler, varsayılan kanal açıklığındaki baskı kesitinden hesaplanır. Atalet momentleri merkezden geçen eksenlere göredir.')}</p>
  <div><table><thead><tr><th>${t('Profile', 'Profil')} (mm)</th><th>${t('Slot', 'Kanal')} (mm)</th><th>A (mm²)</th><th>Ix (mm⁴)</th><th>Iy (mm⁴)</th></tr></thead>
  <tbody>${entries
    .filter((d) => d.kind === 'sigma' && d.h === h)
    .map((d) => {
      const r = properties(make(d.id))
      return (
        '<tr><td><a href="' +
        root +
        '?part=' +
        d.id +
        '#editor">' +
        h +
        ' × ' +
        d.w +
        ' ↗</a></td><td>' +
        d.slots[0] +
        '</td><td>' +
        r.area.toFixed(1) +
        '</td><td>' +
        r.Ix.toFixed(1) +
        '</td><td>' +
        r.Iy.toFixed(1) +
        '</td></tr>'
      )
    })
    .join('')}</tbody></table></div></section>`
    : ''
  const content = h
    ? `<header><div class="wrap nav">${logo.replace('#home', root)}<a class="flat" href="${alt}">${tr ? 'EN' : 'TR'}</a><a class="primary" href="${root}#editor">${t('Editor', 'Editör')}</a></div></header><section class="wrap homeSection"><div class="eyebrow">EXTRUDEKIT / ${h} MM</div><h1>${title.split(' |')[0]}</h1><p class="note">${desc}</p>
 <div class="featured" style="margin-top:30px">${entries
   .filter((d) => d.h === h && d.kind === 'sigma')
   .map((d) => {
     const s = make(d.id),
       a = plan(s)
     return `<a class="product" href="${root}?part=${d.id}#editor"><div class="partPic">${mini(s, a)}</div><span>${d.h} × ${d.w} mm</span><small>${t('Slot', 'Kanal')} · ${d.slots.join(' / ')} mm</small><small>${t('Bore', 'Delik')} Ø ${+(a.bore * 2).toFixed(2)} mm · ${a.anchors} ${t('joint points', 'bağlantı noktası')}</small></a>`
   })
   .join('')}</div>
 ${table}<p class="note">${t('Dimensions are nominal. A 1,000 mm length on a 270 mm printer yields four 250 mm bodies with the default settings. Test fit before assembly. These printable models are intended for non-structural prototypes.', 'Ölçüler nominaldir. Varsayılan ayarlarla 1.000 mm profil 270 mm baskı hacminde dört adet 250 mm gövdeye ayrılır. Montajdan önce geçmeyi dene. Yalnızca yük taşımayan prototipler için tasarlanmıştır.')}</p><div class="links">${[
   ...new Set(series.map((s) => s[0])),
 ]
   .filter((v) => v !== h)
   .map((v) => '<a href="' + root + 'profiles/' + v + '/">' + v + ' mm</a>')
   .join('')}</div></section>`
    : landing(tr)
  const render = (style, js) =>
    template
      .replace('LANG', lang)
      .replaceAll('TITLE', title)
      .replaceAll('DESC', desc)
      .replace('META', () => meta)
      .replace('BODY', () => content)
      .replace('/*STYLE*/', () => style)
      .replace('/*CODE*/', () => js)
  write(
    path.slice(1) + 'index.html',
    render('', '')
      .replace('<style></style>', '<link rel="stylesheet" href="/styles.css">')
      .replace('<script></script>', h ? '' : '<script src="/app.js" defer></script>'),
  )
  if (!h)
    write(
      'ExtrudeKit-' + lang + '.html',
      render(css, script.replaceAll('</script', '<\\/script')) +
        '\n<!--\n' +
        credits.replaceAll('-->', '-- >') +
        '\n-->',
    )
}
for (const tr of [false, true]) {
  generate(tr)
  for (const h of new Set(series.map((s) => s[0]))) generate(tr, h)
}
write('styles.css', css)
write('app.js', script)
write('NOTICE.txt', credits)
write(
  'robots.txt',
  base ? 'User-agent: *\nAllow: /\nSitemap: ' + base + '/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n',
)
write(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    (base ? paths.map((p) => '<url><loc>' + base + p + '</loc></url>').join('') : '') +
    '</urlset>',
)
const src = {}
for (const name of [
  'package-lock.json',
  'package.json',
  'LICENSE',
  'README.md',
  'build.mjs',
  'server.mjs',
  'Dockerfile',
  '.env.example',
  '.gitignore',
  '.dockerignore',
  'compose.yaml',
  'src',
  'deploy',
  'tests',
]) {
  if (!fs.existsSync(name)) continue
  for (const f of fs.statSync(name).isDirectory()
    ? fs.readdirSync(name).map((f) => name + '/' + f)
    : [name]) {
    if (fs.statSync(f).isFile() && /^[\w.\/-]+$/.test(f) && !f.endsWith('.env'))
      src['extrudekit/' + f] = fs.readFileSync(f)
  }
}
write('source.zip', zipSync(src, { level: 7 }))
console.log(paths.length + ' pages · ' + entries.length + ' designs')
