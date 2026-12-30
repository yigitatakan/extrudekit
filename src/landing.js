import { metricTypes } from './fasteners.js'
import { entries, groups, catalog } from './catalog.js'
import { make, label } from './project.js'
import { plan } from './geometry.js'
import { mini } from './view.js'
export const icon = (n) => '<i data-lucide="' + n + '"></i>'
export const symbol =
  '<svg width="33" height="34" viewBox="0 0 36 36"><path fill="#1754ee" d="M1 9 18 0 35 9 28.5 12.5 18 7 7.5 12.5Z M1 14 8 17.5V23L18 28.5 28 23V17.5L35 14V27L18 36 1 27Z"/><path fill="#1754ee" d="M11 15 18 11 25 15V21L18 25 11 21Z"/></svg>'
export const logo = '<a class="brand" href="#home">' + symbol + 'ExtrudeKit</a>'
export function card(d, tr) {
  const s = make(d.id),
    a = plan(s)
  return (
    '<button class="product" data-add="' +
    d.id +
    '"><div class="partPic">' +
    mini(s, a) +
    '</div><span>' +
    label(d, tr) +
    '</span><small>' +
    (d.metric
      ? (metricTypes[d.code]?.[2] ?? (tr ? 'Kanal ' : 'Slot ') + s.slot) + ' · P ' + d.metric.pitch
      : d.hardware
        ? groups[d.kind][+tr]
        : (d.kind === 'sigma' ? 'T' : groups[d.kind][+tr]) + ' · ' + d.slots.join(' / ') + ' mm') +
    '</small></button>'
  )
}
export function landing(tr) {
  const t = (en, tu) => (tr ? tu : en)
  const cta = t('Open editor', 'Editörü aç')
  return `<header><div class="wrap nav">${logo}<nav><a href="#library">${t('Part library', 'Parça kütüphanesi')}</a><a href="#process">${t('Workflow', 'Nasıl çalışır?')}</a><a href="https://github.com/yigitatakan/extrudekit">GitHub</a><a href="#pricing">${t('Pricing', 'Fiyatlar')}</a></nav><button class="flat" data-lang>${icon('globe')}${t('TR', 'EN')}</button><a href="#editor" class="primary">${cta} ${icon('arrow-up-right')}</a></div></header>
 <div class="hero"><div class="wrap intro">
  <div class="pitch">
  <div class="eyebrow"><em></em>${t('OPEN SOURCE CAD', 'AÇIK KAYNAK CAD')}</div>
  <h1>${t('Design T-slot <br>profiles.', 'Sigma profil <br>tasarla.')} <span>${t('Print <br>every part.', 'Evde bas.')}</span></h1>
  <p>${t('Build a prototype with your 3D printer. Size the rails, split them to fit your bed, and print matching connectors.', '3B yazıcınla prototip üret. Profilini ölçülendir, baskı alanına göre böl ve uyumlu bağlantı parçalarını bas.')}</p>
  <div class="actions"><a class="primary" href="#editor">${t('Start designing', 'Tasarıma başla')} ${icon('arrow-right')}</a><a class="secondary" href="#library">${icon('boxes')}${t('Browse parts', 'Parçaları incele')}</a></div>
  <small>${icon('check')}${t('No account required', 'Hesap gerekmez')} ${icon('check')}${t('Runs in your browser', 'Tarayıcıda çalışır')}</small>
  </div>
  <div class="heroArt" id="viewer"><div class="label"><b>01</b> <span id="modelname">2040</span> <span>/</span> ${t('T-SLOT PROFILE', 'SIGMA PROFİL')}</div>
    <div id="stage"></div><div id="axisView"></div>
    <div class="choices">${['2020', '2040', '3030', '4080'].map((id) => '<button data-sample="' + id + '">' + id + '</button>').join('')}</div>
    <div hidden>${['percent', 'zoomIn', 'zoomOut', 'measure', 'expand', 'fit'].map((id) => '<button id="' + id + '"></button>').join('')}</div>
  </div>
 </div></div>
 <div class="strip"><div class="wrap">${[
   ['scan-line', entries.length + ' ' + t('parametric parts', 'parametrik parça')],
   ['scissors', t('Automatic splitting', 'Otomatik bölme')],
   ['combine', t('3 joint systems', '3 bağlantı sistemi')],
   ['file-box', 'STL · 3MF · DXF'],
 ]
   .map(([i, a]) => '<div>' + icon(i) + a + '</div>')
   .join('')}</div></div>
 <section class="wrap homeSection" id="library"><div class="eyebrow">01 / ${t('LIBRARY', 'KÜTÜPHANE')}</div>
 <div class="titleRow"><h2>${t('From rails to fasteners', 'Profilden bağlantı elemanına')}</h2><a href="#catalog">${t('All parts', 'Tüm parçalar')} (${entries.length}) ${icon('arrow-right')}</a></div>
 <div class="featured">${['2020', '2040', '3030', '4080', '9090', 'T-6', 'L-6', 'cap-M5'].map((id) => card(catalog[id], tr)).join('')}</div>
 <div class="links">${[...new Set(entries.filter((d) => d.kind === 'sigma').map((d) => d.h))].map((h) => '<a data-family="' + h + '" href="' + (tr ? '/tr' : '') + '/profiles/' + h + '/">' + h + ' mm</a>').join('')}</div>
 </section>
 <section class="workflow" id="process"><div class="wrap homeSection"><div class="eyebrow">02 / ${t('WORKFLOW', 'İŞ AKIŞI')}</div><h2>${t('One metre on a 270 mm printer', '270 mm yazıcıda bir metre profil')}</h2><div class="steps">${[
   [
     'ruler',
     t('Define the section', 'Kesiti tanımla'),
     t(
       'Set a 20 × 20 mm envelope, a 6 mm slot and a finished length of 1,000 mm.',
       '20 × 20 mm kesit, 6 mm kanal ve 1.000 mm toplam uzunluk seç.',
     ),
   ],
   [
     'scissors',
     t('Split into four', 'Dört parçaya böl'),
     t(
       'With a 10 mm plug, three bodies print at 260 mm. The final one prints at 250 mm.',
       '10 mm çıkıntıyla üç gövde 260 mm, son gövde 250 mm basılır.',
     ),
   ],
   [
     'printer',
     t('Check the fit', 'Geçmeyi dene'),
     t(
       'Print a small test first. Adjust clearance, then export the full plate as a 3MF.',
       'Önce kısa bir test bas. Geçme boşluğunu ayarlayıp tüm tablayı 3MF olarak indir.',
     ),
   ],
 ]
   .map(([i, n, b]) => '<article>' + icon(i) + '<h3>' + n + '</h3><p>' + b + '</p></article>')
   .join('')}</div>
 <p class="note">${t('Nominal prototype dimensions. Check real hardware fit before use. Printed plastic has different structural properties from aluminium.', 'Ölçüler nominaldir. Gerçek aksesuar uyumunu test et. Plastik prototipleri taşıyıcı alüminyum yerine kullanma.')}</p></div></section>
 <section class="wrap homeSection" id="pricing"><div class="eyebrow">03 / ${t('PRICING', 'FİYATLAR')}</div><h2>${t('Open source, with optional hosting', 'Açık kaynak ve isteğe bağlı abonelik')}</h2>
 <div class="plans"><article><h3>Community</h3><strong>$0</strong><p>${t('All profiles, joints, STL and 3MF files. Self-host the full engineering toolkit for free.', 'Tüm profiller, bağlantılar, STL ve 3MF dosyaları. Mühendislik araçlarının tamamı kendi sunucunda ücretsiz.')}</p><a class="secondary" href="/source.zip" data-source download>${icon('download')}${t('Source code', 'Kaynak kodu')} · MIT</a></article>
 <article><h3>Pro <small id="previewNote"></small></h3><strong>$3 <small>/ ${t('month', 'ay')}</small></strong><p>${t('Hosted section analysis, centroid and area moments, DXF sections and batch project exports.', 'Barındırılan sürümde kesit analizi, ağırlık merkezi ve alan atalet momentleri, DXF ve toplu proje çıktıları.')}</p><button class="primary" data-subscribe>Pro ${icon('arrow-right')}</button></article></div></section>
 <footer><div class="wrap">${logo}<span>STL &nbsp; / &nbsp; 3MF &nbsp; / &nbsp; DXF</span><a href="#home">${t('Back to top', 'Başa dön')} ↑</a></div></footer>`
}
