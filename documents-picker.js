const travelFolder = 'Путешествия с Тензором'
const documentPhotos = [
  {name:'Тропа', ratio:1280/960},
  {name:'Водопад', ratio:3024/4032},
  {name:'Корабль', ratio:3024/4032},
  {name:'Побережье', ratio:2268/1512}
].map((photo,index)=>({...photo,url:'document-photo-'+(index+1)+'.jpg'}))
const documentFolders = [
  {name:'Поиск сотрудников', date:'9 мая', size:'3 МБ', photos:[]},
  {name:travelFolder, date:'3 марта', size:'9 МБ', photos:documentPhotos}
]
let diskSelection = -1
let returnToFilePanel = false
const documentGlyph = code => '<i aria-hidden="true" class="glyph">'+String.fromCodePoint(code)+'</i>'
const documentSearch = (label='Найти в документах')=>'<label class="doc-search"><input type="search" data-doc-search placeholder="Найти" aria-label="'+label+'">'+documentGlyph(0xe6c2)+'</label>'

function documentTree(active) {
  function row(name,{depth=0, glyph=0xe9c2, extra='', command='', current=false, group=false, muted=false}={}) {
    const body = documentGlyph(glyph)+extra+'<span>'+name+'</span>'
    const classes = 'doc-tree-row'+(current?' current':'')+(group?' group':'')+(muted?' muted':'')
    const attrs = 'class="'+classes+'" style="--depth:'+depth+'"'
    return command?'<button '+attrs+' type="button" data-a="'+command+'">'+body+'</button>':'<div '+attrs+'>'+body+'</div>'
  }
  const labeled = (glyph,label)=>documentGlyph(glyph)+'<span>'+label+'</span>'
  return '<nav class="doc-tree" aria-label="Папки диска">'+
    '<div class="doc-tree-row group" style="--depth:0">'+labeled(0xe73b,'Быстрый доступ')+'</div>'+
    '<div class="doc-tree-row group" style="--depth:0">'+labeled(0xe9c1,'Мой диск')+'<small>26.4 МБ</small></div>'+
    row('Фото для новостей',{depth:1,glyph:0xe9c1,command:'disk',current:!active})+
    documentFolders.map((item,index)=>row(item.name,{depth:2,command:'docFolder:'+index,current:active===item.name})).join('')+
    '<div class="doc-tree-row group" style="--depth:0">'+labeled(0xe9c1,'Диск компании')+'<small>3.37 ГБ</small></div>'+
    ['Документы отделов','Макеты разработки','Маркетинговые материалы','После работы','Стандарты и шаблоны'].map(name=>row(name,{depth:1})).join('')+
    row('Устройства',{glyph:0xe9c1,group:true})+
    row('iPhone 11 Pro',{depth:1,extra:documentGlyph(0xe637),muted:true})+
    row('R78-UVAROVWIN',{depth:1,extra:documentGlyph(0xe730),muted:true})+
    '<hr>'+row('Из сообщений',{glyph:0xe65d,muted:true})+
    '<div class="doc-tree-row muted" style="--depth:0">'+labeled(0xe9da,'Записи видеозвонков')+'<small>194 МБ</small></div>'+
    row('Фоны видеозвонков',{glyph:0xe6c9,muted:true})+row('Со мной поделились',{glyph:0xe654,muted:true})+row('Я подписал',{glyph:0xe68a,muted:true})+'</nav>'
}

function documentRail(grid = false, {filePanel=false}={}) {
  const closeIcon=filePanel?'<img src="store-assets/close.svg" alt="" width="12" height="12">':icon('close')
  const view='<span class="doc-rail-view">'+documentGlyph(grid?0xe6df:0xe6cc)+'</span>'
  const top=filePanel?'<div class="file-rail-tools" aria-hidden="true">'+view+'<span>'+documentGlyph(0xeb66)+'</span></div>':view+documentGlyph(0xeb66)
  return '<div class="doc-rail">'+btn('close',closeIcon,'Закрыть','doc-rail-circle')+top+
    '<div class="doc-rail-bottom"><span class="doc-rail-circle doc-calendar">16<small>чт</small></span><span class="doc-rail-circle">'+documentGlyph(0xe636)+'</span><span class="doc-rail-circle">'+documentGlyph(0xe65d)+'</span><span class="doc-rail-circle doc-help">?</span></div></div>'
}

function showDocumentPanel(kind, html, label, width) {
  hidePopup()
  dlg.className='document-panel '+kind
  dlg.setAttribute('aria-label',label)
  dlg.style.setProperty('--start',$('main').getBoundingClientRect().left/scaleUI()+'px')
  dlg.style.setProperty('--doc-width',width+'px')
  dlg.innerHTML=html
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
}

function openDocumentList(reset=true, notice='') {
  if(reset){
    diskSelection=-1
    if(!dlg.matches('.doc-select[open]'))returnToFilePanel=dlg.matches('.file-panel[open]')
  }
  const rows=documentFolders.map((item,index)=>'<div class="doc-table-row '+(diskSelection===index?'selected':'')+'" data-doc-name="'+item.name+'">'+
    '<button type="button" data-a="docSelect:'+index+'" class="doc-row-check" role="checkbox" aria-label="Выбрать папку '+item.name+'" aria-checked="'+(diskSelection===index)+'">'+(diskSelection===index?icon('check'):'')+'</button>'+
    btn('docSelect:'+index,documentGlyph(0xe96e)+item.name,'','doc-row-name')+'<span>'+item.date+'</span><span>'+item.size+'</span></div>').join('')
  showDocumentPanel('doc-select','<div class="doc-shell"><header><strong>Документы</strong><span>Прикрепить ссылку</span><div class="spacer"></div>'+documentSearch()+
    '<button type="button" class="doc-ok" data-a="docContinue" '+(diskSelection<0?'disabled':'')+'>ОК</button></header>'+
    '<div class="doc-columns">'+documentTree('')+
    '<section class="doc-main"><div class="doc-title"><span class="doc-back">'+documentGlyph(0xe9c2)+'</span><div><h2>Фото для новостей</h2><p>'+documentGlyph(0xe920)+'Мой диск</p></div></div>'+
    (notice?'<p class="doc-list-notice" role="alert">'+esc(notice)+'</p>':'')+
    '<div class="doc-table">'+rows+'</div></section></div></div>'+documentRail(),'Документы',1010)
  if(!reset)dlg.querySelector('[aria-checked=true]')?.focus({preventScroll:true})
}

function selectDocumentFolder(index) {
  diskSelection=diskSelection===index?-1:index
  openDocumentList(false)
}

function showDocumentConfirmation(titleLines, primary, secondary) {
  showDocumentPanel('doc-confirm','<div class="doc-confirm-shade" data-a="docReturn"></div>'+
    '<section class="doc-confirm-card"><i aria-hidden="true"></i><h2>'+titleLines.map(esc).join('<br>')+'</h2><footer>'+
    primary+secondary+'</footer></section>',titleLines.join(' '),1366)
  dlg.querySelector('.doc-confirm-card button').focus({preventScroll:true})
}

function confirmDocumentFolder() {
  const item=documentFolders[diskSelection]
  if(!item)return
  if(mode==='variable'){
    folder=item.name
    if(!Object.hasOwn(folders,folder))folders[folder]=item.photos
    return action({dataset:{a:'useFolder'}})
  }
  showDocumentConfirmation(['Скопировать изображения','или подключить папку-источник?'],
    btn('docCopy','Скопировать'),btn('docConnect','Подключить папку','','doc-secondary'))
}

function confirmDocumentAccess() {
  showDocumentConfirmation(['Открыть публичный доступ','к папке?'],
    btn('docFinishConnect','Открыть всем'),btn('docFinishConnect','Оставить без изменений','','doc-secondary'))
}

function finishDocumentImport(connect) {
  const item=documentFolders[diskSelection]
  if(!item)return
  if(!connect&&!item.photos.length)return openDocumentList(false,'В папке нет изображений')
  if(scenario!==storeScenario){
    scenario=connect?'Папка-источник':'Файлы из папки'
  }
  if(connect)return apply(item.photos,item.name)
  add(item.photos,undefined,{showFiles:returnToFilePanel})
}

function documentTileTools(item,index,filename) {
  return '<div class="doc-tile-hover"><span class="doc-tile-name">'+esc(filename)+'</span><div class="doc-tile-tools">'+
    btn('rename:'+index,documentGlyph(0xe660),'Переименовать')+
    '<a href="'+esc(photoSource(item))+'" download="'+esc(filename)+'" aria-label="Скачать">'+documentGlyph(0xe628)+'</a>'+
    btn('docTileLink:'+index,documentGlyph(0xe6a7),'Скопировать ссылку')+
    btn('docTileInfo:'+index,documentGlyph(0xe9d9),'Сведения о файле')+'</div></div>'
}

function showDocumentImages(linked) {
  const name=linked?s.source:'Файлы'
  const images=s.items.map((item,index)=>{
    const original=documentPhotos.findIndex(photo=>photo.url===item.url)
    const filename=original>=0 && item.name===documentPhotos[original].name?computerFilenames[original]:item.name
    return '<div class="doc-image-tile" data-doc-name="'+esc(filename+' '+item.name)+'">'+photo(item)+
      '<button class="doc-tile-select" type="button" aria-label="Выбрать '+esc(filename)+'" aria-pressed="false" data-a="docTileSelect">'+icon('check')+'</button>'+
      documentTileTools(item,index,filename)+'</div>'
  }).join('')
  const header='<header class="doc-images-tools"><button type="button" class="doc-image-add" aria-label="Добавить файлы">'+icon('plus')+'</button>'+
    (linked?'<span class="doc-image-menu">'+documentGlyph(0xe6c2)+'</span><div class="spacer"></div><span class="doc-breadcrumb"><span class="doc-breadcrumb-back">'+documentGlyph(0xe9c2)+'</span>'+documentGlyph(0xe920)+'<span>Мой диск › Фото для...</span></span>':'<div class="spacer"></div>')+documentSearch()+'</header>'
  const total=linked?'156 файлов 439 МБ':s.items.length===4?'4 файла 439 МБ':s.items.length+' файлов'
  showDocumentPanel('doc-images '+(linked?'linked':'copied'),'<div class="doc-shell">'+header+
    '<div class="doc-columns">'+(linked?documentTree(name):'')+'<section class="doc-main"><div class="doc-images-title"><h2>'+esc(name)+'</h2><span>'+total+'</span></div><div class="doc-image-grid">'+images+'</div></section></div></div>'+documentRail(true),name,linked?911:612)
}

document.addEventListener('input',event=>{
  if(!event.target.matches('[data-doc-search]'))return
  const query=event.target.value.trim().toLocaleLowerCase('ru')
  for(const item of event.target.closest('dialog').querySelectorAll('[data-doc-name]'))item.hidden=!item.dataset.docName.toLocaleLowerCase('ru').includes(query)
})

// 1613:2745 and 1613:2780. File chooser states in the prototype.
const computerFilenames = ['IMG_2354.JPG','IMG_6587.jpg','IMG_6605.jpg','IMG_6647 — копия.jpg']
const computerDimensions = ['1 280 × 960','3 024 × 4 032','3 024 × 4 032','2 268 × 1 512']
let computerFilesSelected = false

function openComputerPicker(selectedFiles=false) {
  computerFilesSelected=selectedFiles
  $('#workspace').classList.add('computer-choosing')
  const locations=[
    ['Избранное',[['◷','Недавние'],['⌘','Программы'],['↓','Загрузки']]],
    ['iCloud',[['☁','iCloud Drive'],['▤','Документы'],['▣','Рабочий стол'],['▱','Общий доступ']]]
  ]
  const tags=[['#ff3b30','Красный'],['#ff9500','Оранжевый'],['#ffcc00','Жёлтый'],['#28cd41','Зелёный'],['#007aff','Синий'],['#af52de','Лиловый'],['#8e8e93','Серый']]
  const sidebar=locations.map(([section,rows])=>'<small>'+section+'</small>'+rows.map(([glyph,label])=>'<div class="computer-place"><b aria-hidden="true">'+glyph+'</b><span>'+label+'</span></div>').join('')).join('')+
    '<small>Теги</small>'+tags.map(([color,name])=>'<div class="computer-place"><i style="background:'+color+'"></i><span>'+name+'</span></div>').join('')
  const files=documentPhotos.map((item,index)=>'<button type="button" class="computer-file" data-a="computerSelect" aria-pressed="'+selectedFiles+'"><span class="computer-thumb"><img src="'+item.url+'" alt=""></span><span class="computer-filename">'+computerFilenames[index]+'</span><span class="computer-dimensions">'+computerDimensions[index]+'</span></button>')
  showDocumentPanel('doc-confirm computer-dialog','<div class="doc-confirm-shade"></div><section class="computer-picker">'+
    '<nav aria-label="Расположения">'+sidebar+'</nav><div class="computer-main"><header><div class="computer-view"><span>‹</span><span>›</span><span>⊞⌄</span><span>▦⌄</span></div><div class="computer-location"><i></i>Фото для новости <b>⌃</b></div><label class="computer-search">⌕ <input type="search" data-computer-search aria-label="Поиск по файлам" placeholder="Поиск"></label></header>'+
    '<div class="computer-files">'+files.join('')+'</div><div class="computer-path">☁ iCloud Drive › ▰ Рабочий стол › ▰ Фото для новости</div><footer>'+
    btn('computerCancel','Отменить')+'<button type="button" class="computer-open" data-a="computerApply" '+(selectedFiles?'':'disabled')+'>Открыть</button></footer></div></section>','Окно выбора файлов',1366)
  dlg.querySelector('.computer-file')?.focus({preventScroll:true})
}
function closeComputerPicker() {
  $('#workspace').classList.remove('computer-choosing')
  dlg.close()
}
document.addEventListener('input',event=>{
  if(!event.target.matches('[data-computer-search]'))return
  const query=event.target.value.trim().toLocaleLowerCase('ru')
  for(const item of event.target.closest('dialog').querySelectorAll('.computer-file')){
    item.hidden=!item.querySelector('.computer-filename').textContent.toLocaleLowerCase('ru').includes(query)
  }
})
