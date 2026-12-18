const dataCreation = 'Создание переменной типа «Папка»'
const dataBinding = 'Привязка галереи к данным'
const exhibitionFolder = 'Фотографии с выставки'
const exhibitionPhotos = ['Суп','Морепродукты','Лосось','Закуски','Мидии','Выпечка'].map((name,index)=>({
  name,url:'data-photo-'+(index+1)+'.png',ratio:[2264/1422,2148/1452,2340/1468,2176/1468,604/347,2176/1370][index]
}))
let variableEditorOpen = false
const standardData = [['Аккаунт','Компания Тензор, ООО'],['Пользователь','Пользователь'],['Точка продаж','Арсенал, ООО'],['Каталог','Каталог']]

function dataRail(){
 return '<div class="data-rail">'+[0xeb25,0xebbc,0xeac3,0xebbb,0xeac9,0xe75d].map((code,index)=>'<span class="'+(index===1?'active':'')+'">'+documentGlyph(code)+'</span>').join('')+'<span class="data-help">?</span></div>'
}
function dataRows(visibility, includeStandard=false) {
 return [...vars].map(([key,path],index)=>{
   if(!visibility(key))return ''
   return '<div data-name="'+esc(key)+'">'+btn('bind:'+index,'<strong>'+esc(key)+'</strong><span>'+esc(path)+'</span>','','data-row selectable')+'</div>'
 }).join('')+(includeStandard?standardData.map(([key,value])=>
  '<div class="data-row" data-name="'+key+'"><strong>'+key+documentGlyph(0xe9c2)+'</strong><span>'+value+'</span></div>').join(''):'')
}
function renderDataPanel(){
 panel.hidden=false
 panel.innerHTML='<div class="data-panel">'+(variableEditorOpen?variableForm():
  '<header><strong>Данные</strong>'+btn('newVar',icon('plus'),'Создать переменную','data-plus')+'<input id="data-search" type="search" placeholder="Найти" aria-label="Найти данные"></header>'+
  '<div class="data-rows">'+dataRows(key=>scenario!==dataCreation||key!=='Мероприятия',true)+'</div>')+'</div>'+dataRail()
}
function siteDataChrome(){
 const context=$('#context')
 context.querySelector('.siteMenu')?.insertAdjacentHTML('afterbegin','<span class="data-site-logo" aria-hidden="true"></span>')
 document.querySelector('main').insertAdjacentHTML('afterbegin','<div class="data-site-top"><span class="data-device">'+icon('monitor')+'</span>'+documentGlyph(0xe731)+documentGlyph(0xe637)+icon('more')+'<div class="spacer"></div>'+[0xe6cf,0xe6ca,0xe629,0xeab3].map(documentGlyph).join('')+'<span class="data-site-save">'+icon('check')+'</span>'+icon('close')+'</div>')
 context.insertAdjacentHTML('beforeend','<div class="data-site-left"><i></i><i></i><i></i><i></i></div>')
}
function dataEmptyGallery(){
 const cell=emptyCell()
 return '<div class="data-empty-gallery"><div>'+cell.repeat(2)+'</div><div>'+cell.repeat(3)+'</div></div>'
}
function variableTypes(anchor){
 const types=['Строка','Целое число','Вещественное число','Время','Дата','Деньги','Дата и время','Логическое','Папка на диске','Перечисляемое','Флаги','Объект','Служебный тип','Группу']
 menu(anchor,'<div class="data-types"><header><span>Выберите тип</span>'+documentGlyph(0xe64a)+btn('hide',icon('close'),'Закрыть')+'</header>'+
  types.map(type=>type==='Папка на диске'?btn('dataFolderType',type):'<div class="data-type">'+(['Объект','Служебный тип'].includes(type)?documentGlyph(0xe9c2):'')+type+'</div>').join('')+'</div>')
}
function variableForm(){
 return '<section class="data-variable-form"><header><span>Папка на диске</span><div class="spacer"></div>'+
 btn('dataReset',icon('reset'),'Сбросить')+btn('create',icon('check'),'Сохранить переменную','data-site-save')+btn('dataCancel',icon('close'),'Закрыть редактор переменной')+'</header>'+
 '<article><label><input id="name" aria-label="Название переменной" value="'+esc(varName||'Папка на диске')+'"><span>название</span><i></i></label>'+
 btn('chooseFolder','<span>'+esc(folder || 'Значение по умолчанию')+'</span>'+documentGlyph(0xe6c2),'Значение по умолчанию','data-choose '+(folder?'':'empty-value'))+'</article>'+
 '<footer><span>VAR</span>'+[0xe64b,0xe76f,0xe731].map(code=>'<span>'+documentGlyph(code)+'</span>').join('')+'</footer></section>'
}
function showDataBinding(){
 showDocumentPanel('data-binding','<header><input id="data-dialog-search" type="search" placeholder="Данные" aria-label="Поиск по данным">'+btn('close',icon('close'),'Закрыть','doc-rail-circle')+'</header><div class="data-binding-list">'+dataRows(()=>true)+'</div>','Выбор из данных',460)
}
document.addEventListener('input',event=>{
 if(!['data-search','data-dialog-search'].includes(event.target.id))return
 const query=event.target.value.trim().toLocaleLowerCase('ru')
 event.target.closest('.data-panel,dialog').querySelectorAll('[data-name]').forEach(row=>row.hidden=!row.dataset.name.toLocaleLowerCase('ru').includes(query))
})
