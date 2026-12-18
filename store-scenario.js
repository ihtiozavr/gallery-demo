const storeScenario = 'Из магазина'
const storeAsset = name => 'store-assets/' + name
let storeCatalogOpen = false
let storePointer, suppressStoreClick = false

function setStoreCatalog(open) {
 storeCatalogOpen = open
 const catalog = panel.querySelector('.store-catalog')
 if (catalog) catalog.hidden = !open
 panel.querySelector('.store-rail-button')?.classList.toggle('store-rail-active', open)
 document.querySelectorAll('[data-a=storeCatalog]').forEach(button => {
  button.setAttribute('aria-controls', 'widget-catalog')
  button.setAttribute('aria-expanded', String(open))
 })
}

function saveStoreContent() {
 if (scenario !== storeScenario) return
 delete saved.masonryGroups
 saved.items = structuredClone(s.items)
 saved.source = s.source
 saved.count = s.count
}

function storeGlyph(code, large = false) {
 return '<i class="glyph' + (large ? ' store-icon-large' : '') + '" aria-hidden="true">' + String.fromCodePoint(code) + '</i>'
}

function storePreview() {
 const photos = paths => paths.map(path => '<img src="' + path + '" alt="" draggable="false">').join('')
 return '<span class="store-preview" aria-hidden="true"><span>' + photos(['photo5.png', 'photo6.png']) +
  '</span><span>' + photos(['stem.png', 'peony.png', 'aloe.png'].map(storeAsset)) + '</span></span>'
}

function storeCatalog() {
 const tiles = entries => '<div class="store-tiles">' + entries.map(([code, label]) =>
  '<div data-name="' + label + '">' + storeGlyph(code) + label + '</div>').join('') + '</div>'
 const card = (name, description, preview) => '<article class="store-catalog-card" data-name="' + name + '">' +
  '<p>' + name + '</p><p>' + description + '</p>' + preview + '</article>'
 const image = file => '<img src="' + storeAsset(file) + '" alt="">'
 return `<section id="widget-catalog" class="catalogPanel store-catalog" aria-label="Виджеты">
  <header><span>Виджеты</span>${storeGlyph(0xe995)}${search}</header>
  <div class="store-catalog-scroll">
   <h3>Базовые</h3>${tiles([[0xeac9, 'Текст'], [0xeb7e, 'Кнопка'], [0xe76f, 'Чек-лист'], [0xe9a3, 'Изображение'], [0xe9a2, 'Вставка HTML']])}
   <h3>Контейнеры</h3>${tiles([[0xebba, 'Секция'], [0xeac3, 'Блок']])}
   <button id="store" data-name="Галерея" type="button" data-a="storeInsert" aria-label="Вставить галерею">
    <span>Галерея</span>${storePreview()}
   </button>
   <h3>Каталог и цены</h3>
   ${card('Наценка', 'Контролируйте наценку в организации', image('markup.png'))}
   ${card('Номенклатура', 'Отображаются самые продаваемые товары и услуги за выбранный период', image('products.png'))}
   ${card('Остаток', 'Контролируйте сумму остатка на складах', image('markup.png'))}
   ${card('Инфоблок', 'Вставка блока с иконкой и встроенным текстовым редактором',
     '<div class="store-info"><div>Инфоблок используется для выделения важной информации.</div></div>')}
   ${card('Цитата', 'Оформление текста в виде цитаты', image('quote.svg'))}
  </div>
 </section>`
}

function storeTarget() {
 const options = [[0xeac9, 'Текст'], [0xeaee, 'Колонки'], [0xe6d3, 'Виджет'], [0xeac3, 'Строки'], [0xebba, 'Шаблон']]
 const tools = [0xe664, 0xea39, 0xe75d, 0xeb72, 0xeab4]
 const marker = '<span class="store-section-marker" aria-hidden="true"><img src="' +
  storeAsset('section-plus.svg') + '" alt="">секция</span>'
 return `<div class="store-drop" aria-label="Место вставки галереи">
  <div class="store-section-tools" aria-hidden="true">${tools.map(code => storeGlyph(code, true)).join('')}</div>
  ${marker}
  <div class="store-empty-content">${options.map(([code, label]) => {
   const content = storeGlyph(code, true) + label
   return label === 'Виджет' ? btn('storeCatalog', content, 'Виджет') : '<span>' + content + '</span>'
  }).join('')}</div>
  ${marker}
 </div>`
}

function renderStore() {
 const context = $('#context')
 const menu = context.querySelector('.siteMenu')
 menu.insertAdjacentHTML('afterbegin', '<span class="data-site-logo" aria-hidden="true"></span>')
 if (deleted) context.insertAdjacentHTML('beforeend', storeTarget())
 $('main').insertAdjacentHTML('afterbegin', `<div class="store-editor-top" aria-hidden="true">
  <span class="store-site-title">Название сайта</span>
  <div class="data-site-left"><i></i><i></i><i></i><i></i></div>
  <div class="store-devices">${[0xe730, 0xebbd, 0xe637].map(storeGlyphCode => storeGlyph(storeGlyphCode)).join('')}</div>
  <span class="store-scale">${storeGlyph(0xeab4)}</span>
  <div class="store-top-actions">${[0xe6cf, 0xe6ca, 0xe629, 0xeab9].map(code => storeGlyph(code, true)).join('')}
   <span class="data-site-save">${storeGlyph(0xe75e, true)}</span>
   <span class="store-editor-close"><img src="${storeAsset('close.svg')}" alt=""></span>
  </div>
 </div>`)
 $('#outside').innerHTML = `<section class="store-about">
  <div id="dropzone" aria-label="Изображения на странице">
   ${external.map((item, index) => photo(item, index, {standalone:true})).join('')}
   <div class="article-drop-line"></div>
  </div>
  <div><h2>Что такое «Мили»?</h2>
   <p>Это множество дорог, расходящихся по странам мира. Это уникальные традиции мест, хранящих историю веков.</p>
   <span>Подробнее о нас</span>
  </div>
 </section>`
 if (!panel.querySelector('.store-catalog')) panel.insertAdjacentHTML('afterbegin', storeCatalog())
 const galleryCard = panel.querySelector('#store')
 galleryCard.disabled = !deleted
 if (!panel.querySelector('.store-rail')) panel.insertAdjacentHTML('beforeend', `<div class="store-rail">
  ${btn('storeCatalog', storeGlyph(0xeadd, true), 'Виджеты', 'store-rail-button')}
  ${[0xebbc, 0xebf9, 0xebbb, 0xeac9, 0xeaa9].map(code => storeGlyph(code, true)).join('')}
  <span class="store-help"><img src="${storeAsset('help.svg')}" alt=""></span>
 </div>`)
 setStoreCatalog(storeCatalogOpen)
}

function insertStoreGallery() {
 if (scenario !== storeScenario || !deleted) return
 s = structuredClone(defaults)
 s.items = []
 saved = structuredClone(s)
 slide = 0
 appearance = false
 expandedEditors.clear()
 deleted = false
 closed = false
 render()
 $('#tools [data-a=add]')?.focus({preventScroll:true})
}

function cancelStoreDrag() {
 if (!storePointer) return
 const {ghost} = storePointer
 storePointer = null
 if (ghost) {
  ghost.remove()
  highlightDropZone(null)
 }
}

function storeDropTarget(event) {
 const {clientX, clientY} = event
 const target = document.elementFromPoint(clientX, clientY)?.closest('.store-drop')
 if (!target) return null
 const {left, top, right, bottom} = target.getBoundingClientRect()
 return clientX >= left && clientX < right && clientY >= top && clientY < bottom ? target : null
}

document.addEventListener('pointerdown', event => {
 if (!event.isPrimary || storePointer) return
 suppressStoreClick = false
 const card = event.target.closest('#store:enabled')
 if (event.button !== 0 || !card || $('.store-ghost')) return
 const preview = card.querySelector('.store-preview').getBoundingClientRect()
 storePointer = {
  id: event.pointerId, startX: event.clientX, startY: event.clientY,
  offsetX: event.clientX - preview.left, offsetY: event.clientY - preview.top
 }
})

document.addEventListener('pointermove', event => {
 const pointer = storePointer
 if (event.pointerId !== pointer?.id) return
 const main = $('main')
 if (!pointer.ghost) {
  if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) < 5) return
  suppressStoreClick = true
  main.insertAdjacentHTML('beforeend', '<div class="store-ghost" aria-hidden="true">' + storePreview() + '</div>')
  pointer.ghost = main.lastElementChild
 }
 const rect = main.getBoundingClientRect()
 const scale = rect.width / main.offsetWidth
 pointer.ghost.style.left = (event.clientX - rect.left - pointer.offsetX) / scale + 'px'
 pointer.ghost.style.top = (event.clientY - rect.top - pointer.offsetY) / scale + 'px'
 // Pointer capture keeps events on the card, so locate the section beneath the pointer.
 highlightDropZone(storeDropTarget(event))
})

document.addEventListener('pointerup', event => {
 if (event.pointerId !== storePointer?.id) return
 const destination = storePointer.ghost && storeDropTarget(event)
 cancelStoreDrag()
 if (destination) insertStoreGallery()
})

document.addEventListener('pointercancel', event => {
 if (event.pointerId === storePointer?.id) cancelStoreDrag()
})
window.addEventListener('blur', cancelStoreDrag)
document.addEventListener('keydown', event => {
 if (event.key === 'Escape') cancelStoreDrag()
})
document.addEventListener('click', event => {
 if (!suppressStoreClick || !event.detail) return
 suppressStoreClick = false
 event.stopImmediatePropagation()
 event.preventDefault()
}, true)

function animateStoreInsertion() {
 const target = $('.store-drop')
 const preview = $('#store .store-preview')
 if (!target || !preview || $('.store-ghost')) return
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  insertStoreGallery()
  return
 }

 const main = $('main')
 const page = main.getBoundingClientRect()
 const source = preview.getBoundingClientRect()
 const destination = target.getBoundingClientRect()
 const scale = page.width / main.offsetWidth
 const x = (source.left - page.left) / scale
 const y = (source.top - page.top) / scale
 const keyframe = (left, top, offset) => ({
  transform: 'translate(' + ((left - page.left) / scale - x) + 'px,' + ((top - page.top) / scale - y) + 'px)',
  offset
 })
 main.insertAdjacentHTML('beforeend', '<div class="store-ghost" style="left:' + x + 'px;top:' + y + 'px">' + storePreview() + '</div>')
 const ghost = $('.store-ghost')
 target.classList.add('drop-active')
 const animation = ghost.animate([
  keyframe(source.left, source.top, 0),
  keyframe(destination.right - 352 * scale, destination.top + 268 * scale, 0.5),
  keyframe(destination.left + 113 * scale, destination.top + 251 * scale, 1)
 ], {duration: 600, easing: 'ease-out', fill: 'forwards'})
 animation.addEventListener('finish', () => {
  ghost.remove()
  if (target.isConnected) insertStoreGallery()
 })
}
