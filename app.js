const $=q=>document.querySelector(q)
const gallery=$('#gallery'), pop=$('#popup'), dlg=$('dialog'), panel=$('#properties')
const viewer=$('#gallery-viewer')
const widget=$('#widget'), toolbar=$('#tools')
const layouts=['Коллаж','Фиксированные размеры','Многоколоночная лента','Лента','Карусель']
const descriptions=['Автоматическое заполнение<br>с сохранением исходных<br>пропорций','Изображения одинакового<br>размера в ровной сетке','Колонки с сохранением<br>исходных пропорций<br>изображений','Горизонтальный ряд<br>изображений с прокруткой','Постраничное переключение<br>между изображениями']
const indicators=['Точки','Цифры','Миниатюры','Без индикаторов']
const counts=['Виджет заполнен','Одно','Мало','Много']
const samples=['Кофе','Книга','Лодка','Пион','Алоэ','Эспрессо'].map((name,i)=>({name,i,ratio:[587/392,587/390,480/320,479/360,480/320,319/479][i],size:[42684,90465,102488,46718,69445,38633][i]}))
const sampleCounts=[[5,1,2,18],[6,1,3,18],[6,1,5,18],[6,1,3,18],[4,1,3,18]]
const gallerySamples=(layout,count=0)=>Array.from({length:sampleCounts[layout][count]},(_,i)=>({...samples[i%samples.length]}))
const demoUploadPhotos=samples.map(item=>({name:item.name,url:photoSource(item),ratio:item.ratio,size:item.size}))
const demoStartingPhotos=demoUploadPhotos.slice(0,5)
const folders={'Фотографии с выставки':exhibitionPhotos,'Путешествия с Тензором':samples.slice(2,5),'Утро':samples.slice(0,2).concat(samples[5])}
const vars=new Map([['Мероприятия',Object.keys(folders)[0]]])
const defaults={layout:0,cols:3,gap:12,thumbnailGap:6,r:8,bg:'',border:false,borderColor:'#ededed',borderWidth:1,borderStyle:'solid',borderWidths:null,shadow:false,shadowColor:'#000000',shadowOpacity:0.14,shadowX:0,shadowY:0,shadowBlur:8,shadowSpread:0,ratio:'1:1',stripRatio:'1:1',w:698,h:defaultHeights[0],resizeAxis:'height',masonryAuto:true,fill:true,auto:true,arrows:true,ind:0,lastIndicator:0,play:false,delay:4,padX:0,padY:0,padSides:null,frameRadius:0,frameCorners:null,frameBorder:false,frameBorderColor:'#ededed',frameBorderWidth:1,frameBorderStyle:'solid',frameBorderWidths:null,frameShadow:false,frameShadowColor:'#000000',frameShadowOpacity:0.14,frameShadowX:0,frameShadowY:0,frameShadowBlur:8,frameShadowSpread:0,arrowStyle:0,arrowSize:24,arrowPosition:'Снаружи',indicatorColor:'#8991a9',indicatorPosition:'Снаружи',source:'Файлы',items:samples.slice(0,5),count:0,fit:'cover',corners:null}
let s=structuredClone(defaults), saved=structuredClone(s), slide=0, timer, toast, scenario='', closed=false, deleted=false, external=[]
let appearance=false, expandedEditors=new Set()
let inlineFiles=false
const useInlineFiles=()=>inlineFiles&&s.source==='Файлы'&&s.items.length>0
let widgetRevision=0
let sizeMenuAnchor,toolbarPopupAnchor,inlineFileMenuAnchor,insertionBefore=null,galleryWidth=0,viewerIndex=0
let drag=null, highlightedZone=null, resizing=null
const dropIndicator=document.createElement('span')
dropIndicator.className='drop-indicator'
dropIndicator.setAttribute('aria-hidden','true')
const gapIndicator=document.createElement('button')
gapIndicator.className='gallery-gap-indicator'
gapIndicator.type='button'
gapIndicator.setAttribute('aria-label','Вставить изображение')
const gapPlus=document.createElement('span')
gapPlus.className='gallery-gap-plus'
gapPlus.setAttribute('aria-hidden','true')
gapIndicator.append(gapPlus)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(a,t,title='',cls='')=>`<button type="button" class="${cls}" data-a="${a}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${t}</button>`
// Text layers in the gallery toolbar and property editor, Figma 2640:83549.
const glyphs={tree:0xe9c1,collapsed:0xe9c2,star:0xe73b,clip:0xe671,plus:0xeb25,paint:0xebbb,gear:0xe75d,trash:0xeb72,more:0xeab4,
 reset:0xe629,check:0xe75e,close:0xe66c,corners:0xe95f,pic:0xe9a3,down:0xe9aa,
 fileAdd:0xeadd,fileRemove:0xe65c,fileMore:0xe9d9,fileUp:0xe9c1,fileDown:0xe9c1,fileFullscreen:0xe95f,fileReplace:0xebd1,
 computer:0xe730,documents:0xe607,data:0xebbc,scan:0xe626,mobile:0xe637,monitor:0xe731,minus:0xeb6e,edit:0xe660,folder:0xe96d,paste:0xe6fd}
const icon=k=>'<i aria-hidden="true" class="glyph '+k+'">'+String.fromCodePoint(glyphs[k])+'</i>'
function message(t){clearTimeout(toast);$('#notice').textContent=t;toast=setTimeout(()=>$('#notice').textContent='',2600)}
const inactivePhotoTools=[['clip','Файлы'],['edit','Переименовать'],['corners','Скругления']]
 .map(([symbol,label])=>'<button type="button" disabled aria-label="'+label+'">'+icon(symbol)+'</button>').join('')
function photo(f,i=-1,{height,weight,hiddenCount,openAt=i,standalone=false}={}){
 const indexed=i>=0
 const open=!standalone&&(hiddenCount||s.layout===4&&indexed)
 const overlay=hiddenCount?btn('view:'+openAt,'+ '+hiddenCount,'Открыть скрытые изображения','overflow-count'):
  open?btn('view:'+i,'','Открыть изображение на весь экран','open-photo'):''
 const attrs=indexed?'draggable="true" data-index="'+i+'"'+(open?'':' tabindex="0"'):''
 const img='<img draggable="false" alt="'+esc(f.name)+'" src="'+esc(photoSource(f))+'">'
 const detachedStyle=standalone&&f.detachedStyle
 return '<div class="photo'+(detachedStyle?' detached-photo':'')+'" '+attrs+' title="'+esc(f.name)+'" style="--ratio:'+f.ratio+
  (weight===undefined?'':';--row-weight:'+weight)+
  (height===undefined?'':';--photo-height:'+height+'px')+
  (detachedStyle?';'+esc(detachedStyle):'')+'">'+img+overlay+
  (indexed&&!standalone?'<div class="quick">'+inactivePhotoTools+btn('discard:'+i,icon('trash'),'Удалить изображение')+'</div>':'')+'</div>'
}
function emptyCell(){
 return '<svg class="empty-cell" aria-hidden="true"><rect x=".5" y=".5"/></svg>'
}
function emptyLayout(columns){
 const cell=emptyCell()
 const arrow=(direction)=>'<span class="empty-arrow '+direction+'" aria-hidden="true">'+
  (s.arrowStyle===0?'<img src="gallery-empty-arrow.svg" alt="" width="24" height="24">':arrowPreview(s.arrowStyle))+'</span>'
 const stripArrow=s.arrows&&s.layout===3?arrow('next'):''
 const addButton=btn('add','<span class="empty-upload-icon glyph" aria-hidden="true">&#xeae9;</span>'+stripArrow,'Добавить изображения','empty-upload')
 let preview
 switch(s.layout){
 case 0:
  preview=scenario===storeScenario?dataEmptyGallery():
   '<div class="empty-collage"><div>'+cell.repeat(2)+'</div><div>'+cell.repeat(3)+'</div></div>'
  break
 case 1:
  preview='<div class="empty-grid">'+cell.repeat(2*columns)+'</div>'
  break
 case 2:
  preview='<div class="empty-grid">'+('<div class="empty-column">'+cell.repeat(2)+'</div>').repeat(columns)+'</div>'
  break
 case 3:
  preview='<div class="empty-strip">'+cell.repeat(3)+'</div>'
  break
 case 4:{
  const indicators=[
   '<img src="gallery-empty-dots.svg" alt="" width="50" height="20">',
   '<span class="empty-page-number">1/4</span>',
   '<div class="empty-thumbs">'+cell.repeat(4)+'</div>',
   ''
  ]
  const footer=indicators[s.ind]
  const arrows=s.arrows?arrow('prev')+arrow('next'):''
  return '<div class="track empty-track"><div class="carousel-stage empty-stage">'+cell+addButton+arrows+'</div>'+
   (footer?'<div class="empty-pagination" aria-hidden="true">'+footer+'</div>':'')+'</div>'
 }
 }
 return '<div class="track empty-track">'+preview+addButton+'</div>'
}
function paint(resizeAxis){
 clearInterval(timer)
 const list=s.items,n=list.length,l=s.layout
 const trackScroll=gallery.querySelector('.strip-viewport .track')?.scrollLeft||0
 const thumbsScroll=gallery.querySelector('.dots:has(.mini)')?.scrollLeft||0
 const active=document.activeElement
 const activeAction=gallery.contains(active)?active.dataset.a:undefined
 slide=Math.min(Math.max(0,slide),Math.max(n-1,0))
 widget.classList.toggle('fluid',s.fill)
 widget.style.setProperty('width',s.fill?'100%':s.w+'px',s.fill?'':'important')
 const columns=l===2?masonryColumns():s.cols
 const shape=l===3?s.stripRatio:s.ratio
 const carouselPreset=l===4&&ratios.includes(s.fit)
 gallery.style.cssText=`--gap:${s.gap}px;--radius:${s.corners?s.corners.map(v=>v+'px').join(' '):(s.r===8?4:s.r)+'px'};--cols:${columns};--shape:${shape==='original'?'1':aspect(shape)};--height:${s.h}px;background:${s.bg||'transparent'}`
 gallery.style.setProperty('--effect-border-color',s.borderColor)
 gallery.style.setProperty('--effect-border-widths',(s.borderWidths||Array(4).fill(s.borderWidth)).map(value=>value+'px').join(' '))
 gallery.style.setProperty('--effect-border-style',s.borderStyle)
 gallery.style.setProperty('--effect-shadow-color',s.shadowColor)
 gallery.style.setProperty('--effect-shadow-opacity',s.shadowOpacity*100+'%')
 gallery.style.setProperty('--effect-shadow',shadowCss('shadow'))
 gallery.style.padding=(s.padSides||[s.padY,s.padX,s.padY,s.padX]).map(value=>value+'px').join(' ')
 if(s.frameRadius||s.frameCorners)gallery.style.borderRadius=(s.frameCorners||[s.frameRadius]).map(value=>value+'px').join(' ')
 if(s.frameBorder){
  gallery.style.border=s.frameBorderStyle+' '+s.frameBorderColor
  gallery.style.borderWidth=(s.frameBorderWidths||Array(4).fill(s.frameBorderWidth)).map(value=>value+'px').join(' ')
 }
 if(s.frameShadow)gallery.style.boxShadow=shadowCss('frameShadow')
 gallery.style.setProperty('--gallery-arrow-size',s.arrowSize+8+'px')
 gallery.style.setProperty('--gallery-indicator-color',s.indicatorColor)
 gallery.dataset.arrowStyle=s.arrowStyle
 gallery.dataset.arrowPosition=s.arrowPosition
 gallery.dataset.indicatorPosition=l===4&&s.ind===2?'Снаружи':s.indicatorPosition
 gallery.dataset.indicator=s.ind
 if(l===4){
  gallery.style.setProperty('--carousel-ratio',carouselPreset?aspect(s.fit):600/emptyCarouselHeight)
  gallery.style.setProperty('--carousel-media-ratio',carouselPreset?'var(--carousel-ratio)':list[slide]?.ratio||'var(--carousel-ratio)')
  gallery.style.setProperty('--fit',carouselPreset?'cover':'contain')
  if(s.ind===2)gallery.style.setProperty('--gap',s.thumbnailGap+'px')
 }
 gallery.className='layout'+l+(s.shadow?' shadow':'')+(s.border?' border':'')+(!s.auto?' fixed':'')+
  (l===3&&shape==='original'?' original-strip':'')
 const width=contentWidth()
 if(resizeAxis==='both'){
  const widthChange=Math.abs(width-resizing.contentWidth)
  const heightChange=Math.abs(s.h-resizing.height)
  if(widthChange>.01||heightChange>.01)s.resizeAxis=widthChange>heightChange?'width':'height'
 }else if(resizeAxis==='height'||resizeAxis==='width'&&Math.abs(width-galleryWidth)>.01)s.resizeAxis=resizeAxis
 galleryWidth=width
 if(l!==4)gallery.style.setProperty('--empty-height',(s.resizeAxis==='height'&&!s.auto?s.h:width/3)+'px')
 gallery.dataset.resizeAxis=s.resizeAxis
 let body=''
 if(!n&&l===0&&(scenario===dataCreation||scenario===dataBinding))body=dataEmptyGallery()
 else if(!n){
  if($('#workspace').classList.contains('news'))body=btn('add',icon('plus')+'Добавить изображения','','empty')
  else{gallery.innerHTML=emptyLayout(columns);updateSizeFields();return}
 }
 else if(l===0)body=n===1&&!s.auto?'<div class="single-photo-stage">'+photo(list[0],0)+'</div>':renderCollage(list,galleryWidth)
 else if(l===2)body=renderMasonry(list,galleryWidth,columns)
 else if(l===4){
  body='<div class="carousel-stage">'+photo(list[slide],slide)+sliderArrows(slide>0,slide<n-1)+'</div>'+carouselNavigation(list)
  if(s.play&&n>1)timer=setInterval(()=>{
   if(!drag&&!resizing&&!dlg.open&&!viewer.open&&!gallery.matches(':hover')&&!gallery.contains(document.activeElement)&&!document.hidden){
    slide=(slide+1)%n;paint()
   }
  },s.delay*1000)
 }else body=list.map((f,i)=>photo(f,i)).join('')
 const track='<div class="track'+(n?' populated':'')+'">'+body+'</div>'
 gallery.innerHTML=l===3&&n?'<div class="strip-viewport">'+track+'</div>'+sliderArrows(true,true):track
 const strip=gallery.querySelector('.strip-viewport .track')
 if(strip)strip.scrollLeft=trackScroll
 const thumbs=gallery.querySelector('.dots:has(.mini)')
 if(thumbs){
  thumbs.scrollLeft=thumbsScroll
  const current=thumbs.querySelector('.current')
  if(current.offsetLeft<thumbs.scrollLeft||current.offsetLeft+current.offsetWidth>thumbs.scrollLeft+thumbs.clientWidth)
   thumbs.scrollLeft=current.offsetLeft-(thumbs.clientWidth-current.offsetWidth)/2
 }
 if(activeAction){
  const control=gallery.querySelector('[data-a="'+activeAction+'"]')
  const fallback=l===4?gallery.querySelector('.dots .current, .open-photo'):null
  const focus=control||fallback
  focus?.focus({preventScroll:true})
 }
 updateStripEdges()
 updateSizeFields()
}

function updateStripEdges(){
 const viewport=gallery.querySelector('.strip-viewport')
 if(!viewport)return
 const track=viewport.firstElementChild
 const end=track.scrollWidth-track.clientWidth
 // At non-integer zoom the scroll offset and width can differ by a fraction of a pixel.
 viewport.toggleAttribute('data-more-left',track.scrollLeft>1)
 viewport.toggleAttribute('data-more-right',end-track.scrollLeft>1)
}
function showViewer(index){
 const count=s.items.length
 if(!count)return
 viewerIndex=Math.max(0,Math.min(index,count-1))
 const item=s.items[viewerIndex]
 const action=document.activeElement?.dataset.a
 viewer.innerHTML=btn('viewerClose',icon('close'),'Закрыть','viewer-close')+
  '<img src="'+esc(photoSource(item))+'" alt="'+esc(item.name)+'">'+
  (viewerIndex>0?btn('viewerPrev','‹','Предыдущее изображение','viewer-prev'):'')+
  (viewerIndex<count-1?btn('viewerNext','›','Следующее изображение','viewer-next'):'')+
  '<p aria-live="polite">'+(viewerIndex+1)+' / '+count+'</p>'
 if(!viewer.open)viewer.showModal()
 const focus=action&&viewer.querySelector('[data-a="'+action+'"]')||viewer.querySelector('.viewer-close')
 focus.focus({preventScroll:true})
}
const radio=(a,label,on,group)=>`<label class="radio"><input type="radio" name="${group}" data-a="${a}" ${on?'checked':''}>${label}</label>`
const uploadScenarios=['С компьютера','Смена источника','С диска','Файлы из папки','Папка-источник']
const reorderScenario='Перетаскивание картинок через dnd'
const articleDragScenarios=['В галерею','Из галереи']
const reorderArticleFrames=[[51,799],[58.6667,782],[104,693],[200,500],[51,799]]
function system(){
 const group=(labels,key,active)=>labels.map((t,i)=>radio(key+':'+i,t,i===active,key)).join('')
 const fileEditor='<small id="file-editor-title">Файлы</small><article role="radiogroup" aria-labelledby="file-editor-title">'+
  group(['В панели','В окне настроек'],'fileEditor',Number(inlineFiles))+'</article>'
 if(document.body.classList.contains('editor-entry')){
  $('#system').innerHTML=fileEditor
  return
 }
 const mechanics=(title,labels)=>'<small>'+title+'</small>'+labels.map(t=>radio('scene:'+t,t,t===scenario,'scene')).join('')
 $('#system').innerHTML=`<article>${group(['Пустое','Типовое'],'state',scenario?-1:+!!s.items.length)}</article>
 <h3>Компоновки</h3><article>${group(layouts.slice(0,4),'layout',s.layout)}<small>Карусель</small><div class="inline">${group(indicators.slice(0,3),'ind',s.layout===4?s.ind:-1)}</div></article>
 ${s.items.length&&!uploadScenarios.includes(scenario)?'<small>Количество изображений</small>'+select('count',s.count<0?[...counts,'Свои изображения']:counts,s.count<0?4:s.count):''}
 <h3>Механики</h3><article>${mechanics('', [reorderScenario])}</article>
 <small>Создание галереи</small><article>${mechanics('Добавление виджета',['Из палитры','Из магазина'])}${mechanics('Перетаскивание картинки',articleDragScenarios)}</article>
 ${fileEditor}
 <small>Загрузка изображений</small><article class="system-upload">${mechanics('',uploadScenarios)}</article>
 <small>Работа с данными</small><article class="system-data">${mechanics('',[dataCreation,dataBinding])}</article>`
}
function select(key,opts,val){return `<select aria-label="${key==='count'?'Количество изображений':key}" data-key="${key}">${opts.map((t,i)=>`<option value="${typeof val==='number'?i:t}" ${(typeof val==='number'?i:t)===val?'selected':''}>${t}</option>`).join('')}</select>`}
function numberValue(key){
 const group={r:'corners',frameRadius:'frameCorners',borderWidth:'borderWidths',frameBorderWidth:'frameBorderWidths',padX:'padSides',padY:'padSides'}[key]
 if(!s[group])return s[key]
 const values=key==='padX'?[s.padSides[1],s.padSides[3]]:key==='padY'?[s.padSides[0],s.padSides[2]]:s[group]
 return values.every(value=>value===values[0])?values[0]:''
}
function currentGallerySize(key){
 const width=key==='w'
 const element=width?widget:gallery.querySelector('.track, .data-empty-gallery')
 const size=element?parseFloat(getComputedStyle(element)[width?'width':'height']):0
 return size>0?size:s[key]
}
function parseSettingNumber(value){
 const text=value.trim()
 return /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)?Number(text):NaN
}
function writeSettingNumber(field,value){
 field.value=value
 if(value==='')field.removeAttribute('aria-valuenow')
 else field.setAttribute('aria-valuenow',value)
}
function moveSettingCaret(field){
 const end=field.value.length
 field.setSelectionRange(end,end)
}
function isGalleryDimension(field){
 return field.dataset.num==='w'||field.dataset.num==='h'
}
function automaticSize(key){
 return key==='w'?s.fill:key==='h'&&s.auto&&s.layout!==1
}
function sizeInputValue(key){
 if(key==='cols'&&s.layout===2)return masonryColumns()
 if(key==='h'&&s.layout===1&&s.items.length)return Math.round(gridHeight(contentWidth()))
 if(key==='w')return Math.round(s.fill?currentGallerySize(key):s.w)
 if(key==='h')return Math.round(s.auto&&s.layout!==1?currentGallerySize(key):s.h)
 return numberValue(key)
}
const settingNumber=(value,min,max,label,attrs)=>`<input class="setting-number" type="text" inputmode="numeric" role="spinbutton" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" ${value===''?'':'aria-valuenow="'+value+'"'} value="${value}" ${attrs}>`
const num=(k,min,max,label)=>settingNumber(sizeInputValue(k),min,max,label,'data-num="'+k+'"'+(automaticSize(k)?' data-automatic':''))
const line=(name,v)=>'<div class="line" data-field="'+name+'"><span>'+name+'</span>'+v+'</div>'
const alignedLine=(name,controls)=>line(name,'<div class="field-controls">'+controls+'</div>')
const toggle=(k,t)=>btn('toggle:'+k,t,'','pill '+(s[k]?'on':''))
const ratios=['1:1','4:3','3:4','3:2','2:3','16:9','9:16']
const sideNames=['Сверху','Справа','Снизу','Слева']
const cornerNames=['Верхний левый','Верхний правый','Нижний правый','Нижний левый']
const settingsIcon=name=>name.startsWith('inner-')?'<i class="settings-icon '+name+'" aria-hidden="true"></i>':'<img class="settings-icon '+name+'" src="settings-icons/'+name+'.svg" alt="">'
const linkButton=(action,caption,leadingIcon='',captionClass='')=>
 btn(action,leadingIcon+'<span class="link-button__caption '+captionClass+'">'+esc(caption)+'</span>','','link-button')
const menuLink=(action,label)=>btn(action,label,'','link').replace('<button ','<button aria-haspopup="menu" ')
const pressed=(a,t,label,cls,on)=>btn(a,t,label,cls).replace('<button ','<button aria-pressed="'+on+'" ')
const removeSetting=(a,label)=>btn(a,icon('close'),label,'effect-remove')
const detail=(action,body,label,expanded)=>btn(action,body,label,'right detail-button').replace('<button ','<button aria-expanded="'+expanded+'" ')
const iconNumber=(key,min,max,label,asset)=>'<label class="number-with-icon">'+settingsIcon(asset)+num(key,min,max,label)+'</label>'
function diagramEditor(key,labels,values,max,mode){
 const fields=values.map((value,i)=>{
  const decoration=mode==='corners'?settingsIcon(i===0||i===3?'radius-left':'radius-right'):'<i class="diagram-mark" aria-hidden="true"></i>'
  return '<label class="diagram-field position-'+i+'" title="'+labels[i]+'">'+decoration+
   settingNumber(value,0,max,labels[i],'data-values="'+key+'" data-index-value="'+i+'"')+'</label>'
 })
 return '<div class="diagram-editor diagram-'+mode+'">'+fields.join('')+'</div>'
}
function cornerEditor(frame){
 const key=frame?'frameRadius':'r', separate=frame?'frameCorners':'corners'
 const open=expandedEditors.has(separate)
 const row=frame?alignedLine:line
 return row('Скругления',(open?diagramEditor(separate,cornerNames,s[separate]||Array(4).fill(s[key]),200,'corners'):
  iconNumber(key,0,200,'Скругления','corners'))+
  detail('expandEditor:'+separate,icon('corners'),'По углам',open)+
  (frame?removeSetting('removeFrameRadius','Убрать скругления'):''))
}
function settingsSwatch(key,label){
 return btn('pickColor:'+key,'',label,'color-swatch').replace('<button ','<button style="--swatch:'+esc(s[key])+'" aria-haspopup="dialog" ')
}
function imageEffects(frame=false){
 const key=name=>frame?'frame'+name[0].toUpperCase()+name.slice(1):name
 const border=key('border'), style=key('borderStyle'), width=key('borderWidth'), borderColor=key('borderColor'), widths=key('borderWidths')
 const shadow=key('shadow'), shadowColor=key('shadowColor'), opacity=key('shadowOpacity')
 const open=expandedEditors.has(widths)
 const row=frame?alignedLine:line
 const borderRow=s[border]?row('Границы',settingsSwatch(borderColor,'Цвет границы')+
  btn('borderStyle:'+style,'<i class="line-sample '+s[style]+'"></i>','Тип линии','line-type')+
  (open?diagramEditor(widths,sideNames,s[widths]||Array(4).fill(s[width]),64,'sides'):num(width,0,64,'Толщина границы'))+
  detail('expandEditor:'+widths,'<i class="glyph border-sides">&#xebce;</i>','Стороны границы',open)+
  removeSetting('toggle:'+border,'Убрать границы')):''
 const shadowRow=s[shadow]?row('Тень',btn('editShadow:'+shadow,'<span class="shadow-swatch" style="--swatch:'+s[shadowColor]+'"></span>'+
  '<span data-shadow-summary>'+s[shadowColor].toUpperCase()+', '+s[opacity]+'</span>','Цвет и прозрачность тени','shadow-value')+
  removeSetting('toggle:'+shadow,'Убрать тень')):''
 const chips=(frame&&s.frameRadius===0&&!s.frameCorners?btn('frameRadius','Скругления','','pill'):'')+
  (s[border]?'':toggle(border,'Границы'))+(s[shadow]?'':toggle(shadow,'Тень'))
 return borderRow+shadowRow+(chips?'<div class="effect-chips">'+chips+'</div>':'')
}
const sizeModeButton=(key,current,label)=>btn('sizeMode:'+key,'<span class="size-mode-label">'+current+'</span>',label,'mode size-unit')
 .replace('<button ','<button aria-haspopup="menu" aria-controls="popup" aria-expanded="false" ')
const sizeLine=(label,input,unit)=>line(label,'<div class="size-field">'+input+unit+'</div>')
function positionSizeMenu(){
 if(!sizeMenuAnchor)return
 const scale=scaleUI()
 const bounds=sizeMenuAnchor.getBoundingClientRect()
 const label=sizeMenuAnchor.querySelector('.size-mode-label').getBoundingClientRect()
 // In Figma both menus start 27 px before the label and 9 px above the button.
 setPopupPosition(label.left/scale-27,bounds.top/scale-9,scale)
}
function openSizeMenu(anchor,key){
 const automatic=key==='fill'?'заполнить':'по контенту (auto)'
 const entries=['фиксированная (px)',automatic].map((label,i)=>{
  const checked=Boolean(i)===s[key]
  const marker=checked?settingsIcon('size-radio-fill'):'<span class="size-mode-marker" aria-hidden="true"></span>'
  return btn('setSizeMode:'+key+'|'+i,marker+label).replace('<button ','<button role="menuitemradio" aria-checked="'+checked+'" tabindex="-1" ')
 })
 sizeMenuAnchor=anchor
 menu(anchor,'<div class="size-mode-menu '+key+'" role="menu" aria-label="'+anchor.getAttribute('aria-label')+'">'+entries.join('')+'</div>')
 anchor.setAttribute('aria-expanded','true')
 pop.querySelector('[aria-checked=true]').focus({preventScroll:true})
}
function hidePopup(restoreFocus=false){
 if(pop.parentElement===dlg){
  const anchor=dlg.querySelector('[data-a=fileUpload]')
  pop.hidePopover()
  pop.removeAttribute('popover')
  dlg.before(pop)
  anchor?.setAttribute('aria-expanded','false')
  if(restoreFocus)anchor?.focus({preventScroll:true})
 }
 pop.hidden=true
 if(inlineFileMenuAnchor){
  const anchor=inlineFileMenuAnchor
  inlineFileMenuAnchor=null
  anchor.setAttribute('aria-expanded','false')
  if(restoreFocus){
   anchor.closest('.inline-file').querySelector('.inline-file-name').focus({preventScroll:true})
   anchor.focus({preventScroll:true})
  }
 }
 if(toolbarPopupAnchor){
  toolbarPopupAnchor.setAttribute('aria-expanded','false')
  if(restoreFocus)toolbarPopupAnchor.focus({preventScroll:true})
  toolbarPopupAnchor=null
 }
 if(!sizeMenuAnchor)return
 sizeMenuAnchor.setAttribute('aria-expanded','false')
 if(restoreFocus)sizeMenuAnchor.focus({preventScroll:true})
 sizeMenuAnchor=null
}

function settings(){
 if(!toolbar.firstElementChild){
  toolbar.innerHTML=btn('files','','Открыть содержимое')+btn('add',icon('plus'),'Добавить')+btn('layouts',icon('paint'),'Компоновка')+btn('settings',icon('gear'),'Настройки')+btn('delete',icon('trash'),'Удалить виджет','danger')+btn('more',icon('more'),'Ещё')
  toolbar.querySelector('[data-a=more]').disabled=true
  toolbar.querySelectorAll('[data-a=add],[data-a=layouts]').forEach(button=>{
   button.setAttribute('aria-controls',pop.id)
   button.setAttribute('aria-expanded','false')
  })
  toolbar.querySelector('[data-a=files]').setAttribute('aria-expanded','false')
 }
 const files=toolbar.querySelector('[data-a=files]')
 const linkedFolder=s.source===travelFolder
 files.classList.toggle('linked-folder',linkedFolder)
 files.classList.toggle('variable-source',vars.has(s.source))
 const sourceIcon=linkedFolder?documentGlyph(0xeb61):vars.has(s.source)?documentGlyph(0xea6e):icon('clip')
 const sourceMarkup=sourceIcon+'<span>'+esc(s.source)+'</span>'
 if(files.innerHTML!==sourceMarkup)files.innerHTML=sourceMarkup
 files.hidden=!s.items.length||useInlineFiles()
 if(scenario===storeScenario){
  panel.hidden=false
  if(!panel.querySelector('.store-catalog'))panel.replaceChildren()
  panel.querySelector(':scope > .card')?.remove()
  if(!closed&&!deleted)
   panel.insertAdjacentHTML('beforeend',settingsMarkup())
  return
 }
 panel.hidden=closed||deleted
 panel.innerHTML=settingsMarkup()
}
function columnButton(action,label){
 const boundary=action==='minus'?minColumns:maxColumns
 const button=btn(action,settingsIcon('columns-'+action),label,'round')
 return sizeInputValue('cols')===boundary?button.replace('<button ','<button disabled '):button
}
function setColumns(value){
 s.cols=Math.min(maxColumns,Math.max(minColumns,Math.trunc(value)))
 if(s.layout===2){
  s.masonryAuto=false
  delete s.masonryGroups
 }
 for(const [action,boundary] of [['minus',minColumns],['plus',maxColumns]]){
  const button=panel.querySelector('[data-a="'+action+'"]')
  if(button)button.disabled=s.cols===boundary
 }
}
function updateSizeFields(){
 const height=panel.querySelector('[data-num=h]')
 if(!height)return
 const width=panel.querySelector('[data-num=w]')
 for(const field of [height,width]){
  const key=field.dataset.num
  field.toggleAttribute('data-automatic',automaticSize(key))
  if(!field.hasAttribute('data-size-draft'))writeSettingNumber(field,sizeInputValue(key))
 }
 const widthMode=panel.querySelector('[data-a="sizeMode:fill"] .size-mode-label')
 if(widthMode)widthMode.textContent=s.fill?'заполнить':'px'
 const heightMode=panel.querySelector('[data-a="sizeMode:auto"] .size-mode-label')
 if(heightMode)heightMode.textContent=s.auto?'auto':'px'
}
function commitGallerySize(field){
 if(!field.hasAttribute('data-size-draft'))return
 delete field.dataset.sizeDraft
 const key=field.dataset.num
 const parsed=parseSettingNumber(field.value)
 if(!Number.isFinite(parsed)){
  writeSettingNumber(field,sizeInputValue(key))
  return
 }
 const min=+field.getAttribute('aria-valuemin'),max=+field.getAttribute('aria-valuemax')
 const value=Math.min(max,Math.max(min,Math.round(parsed)))
 s[key]=value
 if(key==='w')s.fill=false
 else{
  s.auto=false
  if(s.layout===1&&s.items.length)setGridHeight(value)
 }
 paint(key==='w'?'width':'height')
}
function backgroundSetting(){
 const row=appearance?alignedLine:line
 const swatch=btn('background',s.bg?'':settingsIcon('no-color'),'Цвет фона','color-swatch'+(s.bg?'':' no-color'))
  .replace('<button ','<button style="--swatch:'+esc(s.bg||'#fff')+'" aria-haspopup="dialog" ')
 return row('Фон',swatch+(s.bg?removeSetting('noBg','Убрать фон'):''))
}
function inlineFilesMarkup(){
 const rows=s.items.map((file,index)=>{
  const src=photoSource(file)
  const extension=file.extension||src.match(/\.([a-z0-9]+)$/i)?.[1]
  const filename=extension&&!file.name.toLowerCase().endsWith('.'+extension.toLowerCase())
   ? file.name+'.'+extension
   : file.name
  const name=esc(filename)
  return '<li class="inline-file" draggable="true" data-index="'+index+'">'+
   '<span class="inline-file-preview"><img src="'+esc(src)+'" alt="" draggable="false"></span>'+
   '<button type="button" class="inline-file-name" data-a="view:'+index+'" title="'+name+'">'+name+'</button>'+
   '<div class="inline-file-actions">'+btn('inlineRemove:'+index,icon('fileRemove'),'Удалить '+name,'inline-file-remove')+
   btn('inlineMore:'+index,icon('fileMore'),'Действия с файлом '+name,'inline-file-more')
    .replace('<button ','<button aria-haspopup="menu" aria-controls="popup" aria-expanded="false" ')+'</div></li>'
 }).join('')
 return '<article class="inline-content"><div class="inline-content-heading"><h3>Содержимое</h3>'+btn('add',icon('fileAdd'),'Добавить изображения','inline-file-add')+'</div>'+
  '<ul class="inline-file-list" aria-label="Загруженные файлы">'+rows+'</ul></article>'
}
function openInlineFileMenu(anchor,index){
 const choices=[
  ['inlineMove:'+index+'|-1','fileUp','Перенести вверх',index===0],
  ['inlineMove:'+index+'|1','fileDown','Перенести вниз',index===s.items.length-1],
  ['view:'+index,'fileFullscreen','Открыть на весь экран'],
  ['inlineRename:'+index,'edit','Редактировать'],
  ['inlineReplace:'+index,'fileReplace','Заменить'],
  ['inlineRemove:'+index,'fileRemove','Удалить']
 ]
 const items=choices.filter(([, , ,unavailable])=>!unavailable).map(([action,symbol,label])=>
  btn(action,icon(symbol)+label).replace('<button ','<button role="menuitem" tabindex="-1" ')
 ).join('')
 inlineFileMenuAnchor=anchor
 menu(anchor,'<div class="inline-file-menu" role="menu" aria-label="'+esc(s.items[index].name)+'">'+items+'</div>'+
  btn('hide',icon('close'),'Закрыть','inline-file-menu-close'))
 anchor.setAttribute('aria-expanded','true')
 pop.querySelector('[role=menuitem]').focus({preventScroll:true})
}
function chooseInlineReplacement(index){
 const target=s.items[index]
 const revision=widgetRevision
 const picker=document.createElement('input')
 picker.type='file'
 picker.accept='image/*'
 picker.addEventListener('change',()=>upload(picker.files,null,{target,revision}),{once:true})
 picker.click()
}
function settingsMarkup(){
 const l=s.layout
 const header='<header>'+(appearance?btn('appearance',settingsIcon('back'),'Назад','settings-back'):'')+
  '<span>'+(appearance?'Оформление':'Галерея')+'</span><div class="spacer"></div>'+
  btn('reset',icon('reset'),'Сбросить')+btn('save',icon('check'),'Применить','save')+btn('cancel',icon('close'),'Отменить')+'</header>'
 const layoutRow=line('Компоновка',menuLink('layouts',layouts[l])+
  (appearance?'':btn('appearance',settingsIcon('chevron'),'Оформление','round right')))
 const columns=l===1||l===2?line('Колонки',num('cols',minColumns,maxColumns,'Колонки')+
  columnButton('minus','Уменьшить число колонок')+columnButton('plus','Увеличить число колонок')):''
 const gap=iconNumber('gap',0,64,appearance?'Отступы между изображениями':'Отступы','gap')
 const arrow=(appearance?alignedLine:line)('Стрелки',btn('arrowOptions',arrowPreview(s.arrowStyle),'Оформление стрелок','arrow-trigger'+(s.arrows?'':' arrows-off')).replace('<button ','<button aria-haspopup="dialog" '))
 const indicatorChip='<div class="effect-chips">'+btn('restoreIndicators','Индикаторы','','pill')+'</div>'
 const pagination=s.ind===3?'':line('Индикаторы','<div class="indicator-buttons" role="group" aria-label="Вид индикаторов">'+
  [settingsIcon('indicator-dots'),'1/4',icon('pic')].map((t,i)=>pressed('ind:'+i,t,indicators[i],'indicator-button',s.ind===i)).join('')+
  '</div>'+removeSetting('ind:3','Без индикаторов'))
 const background=backgroundSetting()
 if(appearance){
  const paddingOpen=expandedEditors.has('padSides')
  const inner=line('Внутренние',(paddingOpen?diagramEditor('padSides',sideNames,s.padSides||[s.padY,s.padX,s.padY,s.padX],200,'sides'):
   iconNumber('padX',0,200,'Внутренние по горизонтали','inner-x')+
   iconNumber('padY',0,200,'Внутренние по вертикали','inner-y'))+
   detail('expandEditor:padSides','<i class="glyph border-sides">&#xebce;</i>','Отступы по сторонам',paddingOpen))
  const arrowFields=l>=3?'<article class="arrow-settings">'+arrow+
   alignedLine('Размер',btn('arrowSize:-1',settingsIcon('columns-minus'),'Уменьшить стрелки','round')+btn('arrowSize:1',settingsIcon('columns-plus'),'Увеличить стрелки','round'))+
   (l===4?alignedLine('Положение',menuLink('arrowPosition',s.arrowPosition)):'')+'</article>':''
  const thumbnailIndicators=s.ind===2
  const indicatorFields=l===4&&s.ind!==3?thumbnailIndicators?
   (s.ind===3?'':'<article>'+pagination+'</article>'):
   '<article>'+pagination+line('Цвет',settingsSwatch('indicatorColor','Цвет индикаторов'))+
   line('Положение',menuLink('indicatorPosition',s.indicatorPosition))+'</article>':''
  return '<div class="card appearance layout-settings-'+l+'">'+header+'<article class="appearance-layout">'+layoutRow+columns+'</article>'+
   '<article class="padding-section"><h3>Отступы</h3>'+(l===4?(s.ind===2?line('Между',iconNumber('thumbnailGap',0,64,'Отступ между','gap')):''):line('Между',gap))+inner+'</article>'+arrowFields+indicatorFields+
   '<article class="frame-effects">'+background+(s.frameRadius||s.frameCorners?cornerEditor(true):'')+imageEffects(true)+'</article>'+(l===4&&s.ind===3?'<footer class="play-footer">'+btn('restoreIndicators','Индикаторы','','pill')+'</footer>':'')+'</div>'
 }
 const sourceIcon=s.source===travelFolder?documentGlyph(0xeb61):icon('clip')
 const variableSource=vars.has(s.source)
 const source=s.items.length
  ? linkButton('files',variableSource?'['+s.source+']':s.source,variableSource?'':sourceIcon,variableSource?'variable-source':'')+
    removeSetting('clear','Убрать источник')
  : linkButton('add','Выбрать')
 return '<div class="card layout-settings-'+l+'">'+header+
  (useInlineFiles()?inlineFilesMarkup():'<article>'+line('Содержимое',source)+'</article>')+
  '<article class="layout-options">'+layoutRow+columns+(l===4?'':line('Отступы',gap))+(l>=3?arrow:'')+(l===4?pagination:'')+background+(l===4&&s.ind===3?indicatorChip:'')+'</article>'+
  '<article>'+sizeLine('Ширина',num('w',150,2400,'Ширина'),sizeModeButton('fill',s.fill?'заполнить':'px','Режим ширины'))+
  sizeLine('Высота',num('h',l===1?1:150,l===1?24000:1600,'Высота'),l===1||l>=3?'<span class="size-unit">px</span>':sizeModeButton('auto',s.auto?'auto':'px','Режим высоты'))+'</article>'+
  '<article class="image-settings"><h3>Изображения</h3>'+
  (l===1||l===3?line('Пропорции',menuLink('ratio',l===1?s.ratio:s.stripRatio==='original'?'Оригинальные':s.stripRatio)):l===4?line('Пропорции',menuLink('fit',ratios.includes(s.fit)?s.fit:'Оригинальные')):'')+
  cornerEditor(false)+imageEffects()+'</article>'+
  (l===4?(s.play?'<article>'+line('Автопрокрутка','<i class="play-info" title="Интервал между изображениями">i</i>'+num('delay',1,60,'Секунды')+'<span class="seconds-unit">с</span>'+removeSetting('toggle:play','Выключить автопрокрутку'))+'</article>':
   '<footer class="play-footer">'+toggle('play','Автопрокрутка')+'</footer>'):'')+'</div>'
}
function arrowPreview(index){
 return '<span class="arrow-preview arrow-style-'+index+'">'+settingsIcon(index%4===0&&index<8?'arrow-white':'chevron')+'</span>'
}
function arrowMenu(anchor){
 const group=(title,indices)=>'<fieldset><legend>'+title+'</legend><div>'+indices.map(i=>pressed('setArrow:'+i,arrowPreview(i),s.arrows&&s.arrowStyle===i?'Выключить стрелки':'Вариант '+(i+1),'arrow-tile',s.arrows&&s.arrowStyle===i)).join('')+'</div></fieldset>'
 return menu(anchor,'<div class="arrow-options" role="dialog" aria-label="Оформление стрелок"><header>Оформление'+
  '<button type="button" data-a="hide" aria-label="Закрыть">'+icon('close')+'</button></header>'+
  group('Круглая',[0,1,2,3])+group('Овальная',[4,5,6,7])+group('Прозрачная',[8])+'</div>',{x:-12,y:-10})
}
function ratioMenu(anchor){
 const selected=s.layout===4?s.fit==='cover'?'original':s.fit:s.layout===3?s.stripRatio:s.ratio
 const options=s.layout>=3?['original',...ratios]:ratios
 const row=value=>{
  const [w,h]=value==='original'?[1,1]:value.split(':').map(Number)
  return btn('setRatio:'+value,'<span class="ratio-slot"><i class="ratio-shape'+(value==='original'?' original':'')+'" style="--w:'+Math.round(40*Math.min(1,w/h))+'px;--h:'+Math.round(40*Math.min(1,h/w))+'px"></i></span>'+
   (value==='original'?'Оригинальные':value),'',selected===value?'chosen':'')
 }
 return menu(anchor,'<div class="ratio-options" aria-label="Пропорции">'+options.map(row).join('')+'</div>',{x:-30,y:-16})
}
function scaleUI(){
 const scale=Math.min(1,document.documentElement.clientWidth/(document.body.matches('.collapsed')?1366:1696))
 document.documentElement.style.setProperty('--scale',scale)
 if(dlg.open)dlg.style.setProperty('--start',$('main').getBoundingClientRect().left/scale+'px')
 return scale
}
function visibleSettingsCard(){
 return panel.hidden?null:panel.querySelector(':scope > .card')
}
function positionSettingsCard(){
 const card=visibleSettingsCard()
 if(!card?.offsetParent)return
 const bounds=gallery.getBoundingClientRect()
 const origin=card.offsetParent.getBoundingClientRect()
 const scale=parseFloat(document.documentElement.style.getPropertyValue('--scale'))||1
 const separateSettings=!document.body.classList.contains('site')&&!$('#workspace').classList.contains('news')
 card.style.left=(separateSettings?165:(bounds.right-origin.left)/scale+8)+'px'
 const top=(bounds.top-origin.top)/scale
 card.style.top=(scenario===storeScenario?Math.max(44,top):top)+'px'
 positionSizeMenu()
}
const settingsPositionObserver=new ResizeObserver(()=>{
 if(!deleted&&Math.abs(contentWidth()-galleryWidth)>.01){
  paint(galleryWidth>0?'width':undefined)
 }
 positionSettingsCard()
 updateStripEdges()
})
settingsPositionObserver.observe(gallery)
$('#workspace').addEventListener('scroll',()=>{
 if(scenario!==storeScenario){positionSizeMenu();return}
 if(toolbarPopupAnchor)positionToolbarPopup()
 else if(!sizeMenuAnchor)hidePopup()
 positionSettingsCard()
 if(backgroundPicker.matches(':popover-open'))placeBackgroundPicker()
})
const viewportObserver=new ResizeObserver(()=>{scaleUI();positionSettingsCard()})
viewportObserver.observe(document.documentElement)
function render(resizeAxis){
 scaleUI()
 cancelStoreDrag()
 hidePopup()
 $('#widget').hidden=deleted
 const workspace=$('#workspace')
 const articleDrag=articleDragScenarios.includes(scenario)
 const reorder=scenario===reorderScenario
 const news=scenario==='Из палитры'||uploadScenarios.includes(scenario)||articleDrag||reorder
 const inStore=scenario===storeScenario
 const storeScrollTop=inStore?workspace.scrollTop:0
 $('#demo-controls').hidden=!inStore||deleted
 document.querySelectorAll('#demo-controls :is([data-a=demoRemovePhoto],[data-a=demoClearPhotos])').forEach(button=>{
  button.disabled=!s.items.length
 })
 workspace.classList.toggle('news',news)
 workspace.classList.toggle('upload-news',uploadScenarios.includes(scenario))
 workspace.classList.toggle('document-result',uploadScenarios.includes(scenario)&&s.items.some(item=>documentPhotos.some(photo=>photo.url===item.url)))
 workspace.classList.toggle('reorder-news',reorder)
 workspace.classList.toggle('design-time',!news&&!inStore&&scenario!==dataCreation&&scenario!==dataBinding)
 workspace.classList.toggle('transfer-news',articleDrag)
 workspace.classList.toggle('standalone-photos',articleDrag&&deleted)
 if(reorder||articleDrag){
  const [top,height]=reorder?reorderArticleFrames[s.layout]:deleted?[83,770]:[151,598+external.length*364]
  workspace.style.setProperty('--article-top',top+'px')
  workspace.style.setProperty('--article-height',height+'px')
 }
 document.body.classList.toggle('shopping',inStore)
 $('#context').innerHTML=deleted&&scenario!=='Из палитры'&&!inStore&&!articleDrag?btn('restore',icon('plus')+'Добавить галерею','','primary'):scenario.includes('переменной')||scenario.includes('данным')?'<header>Название сайта <div class="spacer"></div>'+btn('variables','Данные','','link')+'</header>':reorder?'<h2>Добавили drag-n-drop в галерею</h2>':news?'<h2>Путешествуй с Тензором: за китами в Териберку</h2><p>Именно в июне к берегам Баренцева моря приплывают горбатые киты, финвалы и белухи. Проведём на берегу целых 2 дня и не забудем заглянуть в Мурманск. Нас ждут...</p>':''
 $('#outside').innerHTML=articleDrag?'<div id="dropzone" aria-label="Изображения в новости">'+
  external.map((f,i)=>photo(f,i)).join('')+'<div class="article-drop-line"></div></div>':''
 settings();system();paint(resizeAxis)
 if(news){
 if(!s.items.length||deleted||reorder||articleDrag||workspace.classList.contains('document-result'))$('#context').insertAdjacentHTML('beforeend','<div class="newsFoot"><span style="left:29px;top:12px" class="glyph"></span><span style="left:57px;top:18px" class="">Прикрепить</span><span style="left:163px;top:12px" class="glyph"></span><span style="left:191px;top:18px" class="">Стиль</span><span style="left:247px;top:13px" class="glyph"></span><span style="left:302px;top:12px" class="glyph"></span><span style="left:330px;top:18px" class="">Эмоджи</span><span style="left:402px;top:12px" class="glyph"></span><span style="left:430px;top:18px" class="">Инфоблок</span><span style="left:551px;top:18px" class="">SabyGPT</span><span style="left:628px;top:12px" class="glyph"></span><span style="left:656px;top:18px" class="">Ввод</span><span style="left:704px;top:13px" class="glyph"></span></div>')
 workspace.classList.toggle('waiting',!s.items.length&&!deleted&&!articleDrag&&!reorder)
 panel.hidden=closed||deleted||!s.items.length||!$('#workspace').classList.contains('editing')
 if(deleted&&!articleDrag)$('#context').insertAdjacentHTML('beforeend','<div class="newsActions">'+['','','','',''].map(g=>'<i class="glyph">'+g+'</i>').join('')+btn('palette','<i class="glyph"></i>','Добавить виджет')+'</div>')
 }
 if(!news)$('#workspace').classList.remove('waiting')
 const dataScene=scenario===dataCreation||scenario===dataBinding
 document.body.classList.toggle('data-scene',dataScene)
 $('#workspace').classList.toggle('creating-data',scenario===dataCreation)
 $('#workspace').classList.toggle('bound-data',dataScene&&s.items.length>0)
 document.body.classList.toggle('site',dataScene||inStore)
 if(document.body.classList.contains('site')){
 $('#context').insertAdjacentHTML('beforeend','<div class="siteMenu"><span>Меню</span><span>Заказы</span><span>О нас</span><span>Профиль</span><div class="spacer"></div><span>+7 (4852) 12-13-14</span></div>')
 }
 $('.data-site-top')?.remove()
 $('.store-editor-top')?.remove()
 $('.store-ghost')?.remove()
 if(dataScene){siteDataChrome();if(!deleted&&!$('#workspace').classList.contains('editing'))renderDataPanel()}
 if(inStore){
  renderStore()
  workspace.scrollTop=storeScrollTop
 }
 const gear=$('#tools [data-a=settings]')
 const settingsOpen=Boolean(visibleSettingsCard())
 gear.setAttribute('aria-expanded',String(settingsOpen))
 gear.setAttribute('aria-controls',panel.id)
 positionSettingsCard()
}
function layoutPreview(index){
 const rows=[
  [[2,3],'rows'],
  [[3,3],'rows'],
  [[2,2,2],'columns'],
  [[2],'rows'],
  [[1,3],'carousel']
 ]
 const [groups,orientation]=rows[index]
 const cells=groups.map(count=>'<span>'+'<b></b>'.repeat(count)+'</span>').join('')
 return '<span class="scheme s'+index+' '+orientation+'" aria-hidden="true">'+cells+'</span>'
}

const toolbarPopupOffsets={add:{x:-14,y:6},layouts:{x:-14,y:6}}
function setPopupPosition(left,top,scale){
 pop.style.left=Math.max(8,Math.min(innerWidth/scale-pop.offsetWidth-8,left))+'px'
 pop.style.top=Math.max(8,Math.min(innerHeight/scale-pop.offsetHeight-8,top))+'px'
}
function positionToolbarPopup(){
 const anchor=toolbarPopupAnchor
 const z=scaleUI(), bounds=anchor.getBoundingClientRect()
 const offset=toolbarPopupOffsets[anchor.dataset.a]
 const left=bounds.left/z+offset.x
 const top=bounds.bottom/z+offset.y
 pop.style.left=Math.max(8,Math.min(innerWidth/z-pop.offsetWidth-8,left))+'px'
 pop.style.top=top+'px'
 pop.style.maxHeight=Math.max(0,innerHeight/z-top-8)+'px'
}
function menu(anchor,html,offset){
 pop.innerHTML=html;pop.hidden=false
 pop.style.maxHeight=''
 if(anchor===sizeMenuAnchor){positionSizeMenu();return}
 let b=anchor.getBoundingClientRect(),z=scaleUI()
 if(anchor===inlineFileMenuAnchor){
  const trigger=anchor.querySelector('.glyph').getBoundingClientRect()
  const firstIcon=pop.querySelector('[role=menuitem] .glyph').getBoundingClientRect()
  const popupBounds=pop.getBoundingClientRect()
  const left=(trigger.left+trigger.width/2-firstIcon.left-firstIcon.width/2+popupBounds.left)/z
  const top=(trigger.top+trigger.height/2-firstIcon.top-firstIcon.height/2+popupBounds.top)/z
  setPopupPosition(Math.min(left,innerWidth/z-pop.offsetWidth-22),top,z)
  return
 }
 if(anchor.dataset.a==='fileUpload'){
  dlg.append(pop)
  pop.setAttribute('popover','manual')
  pop.showPopover()
  const clip=pop.querySelector('.uploadTitle .clip').getBoundingClientRect()
  const bounds=pop.getBoundingClientRect()
  pop.style.left=(b.left+b.width/2-(clip.left+clip.width/2-bounds.left))/z+'px'
  pop.style.top=(b.top+b.height/2-(clip.top+clip.height/2-bounds.top))/z+'px'
  anchor.setAttribute('aria-expanded','true')
  pop.querySelector('[data-a=local]').focus({preventScroll:true})
  return
 }
 if(anchor===gapPlus){
  pop.style.maxHeight='none'
  const clip=pop.querySelector('.uploadTitle .clip').getBoundingClientRect()
  const bounds=pop.getBoundingClientRect()
  pop.style.left=(b.left+b.width/2-(clip.left+clip.width/2-bounds.left))/z+'px'
  pop.style.top=(b.top+b.height/2-(clip.top+clip.height/2-bounds.top))/z+'px'
  return
 }
 if(toolbar.contains(anchor)&&toolbarPopupOffsets[anchor.dataset.a]&&anchor.getClientRects().length){
  toolbarPopupAnchor=anchor
  anchor.setAttribute('aria-expanded','true')
  positionToolbarPopup()
  return
 }
 if(anchor.dataset.a==='add'&&anchor.closest('.card')&&pop.querySelector('.uploadTitle')){
  // Figma 2640:83257 opens 2656:61983 relative to the Choose button.
  setPopupPosition(b.left/z-23,b.top/z-15,z)
  return
 }
 if(pop.querySelector('.data-upload-close')){const origin=$('#workspace').getBoundingClientRect();b={left:origin.left+88*z,bottom:origin.top+146*z}}
 if(pop.querySelector('.data-types'))b={left:b.left-28*z,bottom:b.top-13*z}
 if(pop.querySelector('.uploadTitle')&&$('#workspace').classList.contains('upload-news')){
 const origin=$('#workspace').getBoundingClientRect()
 const filled=$('#workspace').classList.contains('document-result')
 b={left:origin.left+(filled?334:895)*z,bottom:origin.top+(filled?282:447)*z}
 }
 if(pop.querySelector('.palette')){
 const origin=$('#workspace').getBoundingClientRect()
 b={left:origin.left+920*z,bottom:origin.top+454*z}
 }
 setPopupPosition(b.left/z+(offset?.x||0),offset?(b.top/z+offset.y):(b.bottom/z+4),z)
}
function modal(title,body,foot=''){
 hidePopup()
 dlg.removeAttribute('aria-label')
 dlg.className=title==='Данные'?'data':''
 dlg.style.setProperty('--start',$('main').getBoundingClientRect().left/scaleUI()+'px')
 dlg.innerHTML='<header>'+title+'<div class="spacer"></div>'+btn('close',icon('close'),'Закрыть')+'</header>'+body+'<footer>'+foot+'</footer>'
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
const ok=(a,t)=>btn(a,t,'','primary')
const search='<input id="search" type="search" placeholder="Найти" aria-label="Найти">'
let folder='',mode='',replace=false
function fileList(){
 const count=s.items.length
 const noun={one:'файл',few:'файла',many:'файлов'}[new Intl.PluralRules('ru').select(count)]
 const totalSize=s.items.every(item=>Number.isFinite(item.size))?s.items.reduce((sum,item)=>sum+item.size,0):0
 const size=totalSize?(' '+new Intl.NumberFormat('ru',{maximumFractionDigits:1}).format(totalSize<1e6?totalSize/1000:totalSize/1e6)+(totalSize<1e6?' КБ':' МБ')):''
 const tiles=s.items.map((file,index)=>{
  const source=photoSource(file)
  const name=esc(demoUploadPhotos.some(item=>item.url===source)?file.name.replace(/\.jpe?g$/i,'')+'.jpeg':file.name)
  const preview=esc(source)
  return '<div class="doc-image-tile file-tile" draggable="true" data-index="'+index+'" data-doc-name="'+name+'">'+
   '<img class="file-preview" src="'+preview+'" alt="'+name+'" draggable="false"><span class="doc-tile-select" aria-hidden="true"></span>'+
   '<div class="doc-tile-hover"><span class="doc-tile-name">'+name+'</span><div class="doc-tile-tools">'+
   [0xe660,0xe628,0xe6a7].map(glyph=>'<span aria-hidden="true">'+documentGlyph(glyph)+'</span>').join('')+
   '<button type="button" data-a="removeFile:'+index+'" aria-label="Удалить '+name+'">'+documentGlyph(0xe65c)+'</button>'+
   '</div></div></div>'
 }).join('')
 showDocumentPanel('doc-images file-panel','<div class="doc-shell">'+
  '<header class="doc-images-tools"><button type="button" class="doc-image-add" data-a="fileUpload" aria-label="Добавить файлы" aria-controls="popup" aria-expanded="false">'+
  icon('plus')+'</button>'+
  '<div class="spacer"></div>'+documentSearch('Найти в файлах')+'</header>'+
  '<div class="doc-images-title"><h2>Файлы</h2><span>'+count+' '+noun+size+'</span></div>'+
  '<div class="doc-image-grid">'+tiles+'</div></div>'+
  documentRail(true,{filePanel:true}),'Файлы',612)
}
function variable(){
 if(scenario===dataCreation){if(dlg.open)dlg.close();variableEditorOpen=true;return renderDataPanel()}
 modal('Новая переменная','<label>Название<input id="name" placeholder="Мероприятия" value="'+esc(varName)+'"></label><p>Тип　 Папка</p>'+btn('chooseFolder',folder||'Выбрать папку','','link'),ok('create','Создать'))
}
let varName=''
function variables(){
 if(scenario===dataBinding||scenario===storeScenario)return showDataBinding()
 modal('Данные',search+btn('newVar',icon('plus'),'Создать переменную','primary')+[...vars].map(([key,v],i)=>btn('bind:'+i,esc(key)+'　<span>'+v+'</span>','','item')).join(''))
}
function apply(items,source='Файлы',masonry,{keepDialog=false}={}){
 const current=s.items[slide]
 const nextIndex=items.indexOf(current)
 if(masonry)s.masonryGroups=masonry
 else delete s.masonryGroups
 s.items=[...items];s.source=source;s.count=-1
 saveStoreContent()
 mode='';slide=nextIndex>=0?nextIndex:Math.min(slide,Math.max(0,items.length-1))
 insertionBefore=null;deleted=articleDragScenarios.includes(scenario)&&!items.length;replace=false
 if(!keepDialog)dlg.close()
 render()
}
function add(items,before=insertionBefore,{showFiles=dlg.matches('.file-panel[open]')}={}){
 if(!items.length)return
 if(s.items.length&&s.source!=='Файлы'&&!replace){
 pending={items,showFiles}
 modal('Сменить источник?','<p>Галерея будет заполнена выбранными файлами. Связь с текущим источником отключится.</p>',btn('close','Отмена')+ok('replace','Сменить'));return
 }
 const masonry=!replace&&s.layout===2&&s.items.length?appendMasonry(items):undefined
 const index=replace?0:s.layout===0&&before!==null?before:s.items.length
 const nextItems=replace?items:[...s.items.slice(0,index),...items.map(item=>({...item})),...s.items.slice(index)]
 if(inlineFiles){showFiles=false;closed=false;appearance=false}
 apply(nextItems,'Файлы',masonry,{keepDialog:showFiles})
 if(showFiles){
  fileList()
  dlg.querySelector('[data-a=fileUpload]').focus({preventScroll:true})
  dlg.querySelector('.file-tile[data-index="'+index+'"]')?.scrollIntoView({block:'nearest'})
 }
}
let pending
async function upload(files,before=insertionBefore,replacement){
 if(scenario===storeScenario&&deleted)return
 const revision=replacement?.revision??widgetRevision
 const items=await Promise.all([...files].filter(f=>f.type.startsWith('image/')).map(async f=>{
 const url=URL.createObjectURL(f),img=new Image();img.src=url
 const extension=f.name.match(/\.([a-z0-9]+)$/i)?.[1]||f.type.slice(6).replace(/\+xml$/,'')
 try{await img.decode();return {name:f.name,url,extension,ratio:img.width/img.height,size:f.size}}catch{URL.revokeObjectURL(url)}
 }))
 if(revision!==widgetRevision||replacement&&!s.items.includes(replacement.target)){
  items.forEach(item=>{if(item)URL.revokeObjectURL(item.url)})
  return
 }
 const images=items.filter(Boolean)
 if(!images.length)return message('Выберите изображение, которое открывается в браузере')
 if(replacement)return apply(s.items.map(item=>item===replacement.target?images[0]:item),s.source)
 add(images,before)
}
function palette(){
 const items=["","Маркированный список","","Нумерованный список","","Чек-лист","","Ссылка","","Изображение","","Галерея","","2 колонки","","Таблица","","Эмоджи","","Блок кода","","Инфоблок","","Спойлер","","Цитата","","Медиаблок","","Иконка","","Кнопка","","Вкладки"]
 const commands=[]
 for(let i=0;i<items.length;i+=2){
 const title=items[i+1],content='<i aria-hidden="true" class="glyph">'+items[i]+'</i>'+title
 commands.push(title==='Галерея'?btn('insert',content):'<div class="other">'+content+'</div>')
 }
 menu($('#context [data-a=palette]'),'<div class="palette">'+commands.join('')+'</div>')
}
function scene(t,{preloaded=false}={}){
 widgetRevision++
 insertionBefore=null
 appearance=false;expandedEditors.clear()
 window.scrollTo(0,0)
 $('#workspace').scrollTop=0
 if(dlg.open)dlg.close()
 variableEditorOpen=false
 $('#workspace').classList.remove('editing','computer-choosing');scenario=t;closed=deleted=replace=false;external=[];mode='';slide=0;s=structuredClone(defaults)
 if([dataCreation,'В галерею','С компьютера','С диска','Файлы из папки','Папка-источник','Привязка галереи к данным'].includes(t))s.items=[]
 if(t==='Файлы из папки'||t==='Папка-источник'){s.items=[...documentPhotos];s.count=-1;s.source=t==='Папка-источник'?travelFolder:'Файлы'}
 if(t==='В галерею'){external=[documentPhotos[0],documentPhotos[3]];deleted=true}
 if(t==='Из галереи')s.items=[documentPhotos[0],documentPhotos[3]]
 if(t==='Смена источника'){s.source='Файлы';s.items=[...documentPhotos];s.count=-1}
 if(t==='Из палитры'){deleted=true;s.items=[]}
 if(t===storeScenario){
  deleted=!preloaded
  s.items=preloaded?structuredClone(demoStartingPhotos):[]
  external=[{name:'Пирог',url:'photo17.png',ratio:882/500}]
  if(preloaded)s.count=-1
  setStoreCatalog(true)
 }
 saved=structuredClone(s);render()
 if(t==='Из палитры')palette()
 else if(t==='Смена источника')openUploadMenu($('#tools [data-a=add]'),true)
 else if(t==='Привязка галереи к данным'||t==='С компьютера')$('#tools [data-a="add"]').click()
 else if(t==='С диска')$('#tools [data-a="add"]').click()

}
function layout(l){
 if(s.layout===l)return
 if(s.items.length&&s.count>=0&&s.source==='Файлы'&&s.items.every(item=>!item.url))s.items=gallerySamples(l,s.count)
 delete s.masonryGroups
 // Both column-based defaults in Figma are 3. Do not inherit a manual value.
 if(l===1||l===2)s.cols=3
 if(l===2)s.masonryAuto=true
 s.layout=l;s.auto=l!==3;s.h=defaultHeights[l];s.resizeAxis=l>=3?'initial':'height';slide=0;insertionBefore=null
}
function openUploadMenu(anchor, changing=false){
 replace=changing;mode=''
 const menuMarkup='<div class="uploadTitle">'+icon('clip')+'Загрузить'+btn('hide',icon('close'),'Закрыть')+'</div>'+btn('local',icon('computer')+'С компьютера')+btn('paste',icon('paste')+'Из буфера обмена'+documentGlyph(0xe6a2))+btn('mobile',icon('mobile')+'С мобильного устройства')+btn('disk',icon('star')+'Из документов')+btn('variables',icon('data')+'Из данных')+btn('scan',icon('scan')+'Скан')
 if(scenario===dataBinding&&anchor.dataset.a!=='fileUpload'){return menu(anchor,menuMarkup.replace(/^<div class="uploadTitle">.*?<\/div>/,btn('hide',icon('close'),'Закрыть','data-upload-close')))}
 // Figma 2640:83253 places the menu 7 px left and 8 px down from the hover plus.
 const offset=anchor.classList.contains('empty-upload-icon')?{x:-7,y:8}:undefined
 return menu(anchor,menuMarkup,offset)
}
function action(el){
 const at=el.dataset.a.indexOf(':')
 const a=at<0?el.dataset.a:el.dataset.a.slice(0,at),v=at<0?'':el.dataset.a.slice(at+1),i=Number(v)
 const sameSizeMenu=a==='sizeMode'&&sizeMenuAnchor===el&&!pop.hidden
 const sameToolbarMenu=toolbarPopupAnchor===el&&!pop.hidden
 const sameFileMenu=a==='fileUpload'&&pop.parentElement===dlg
 const sameInlineMenu=inlineFileMenuAnchor===el
 hidePopup(sameFileMenu||sameInlineMenu||Boolean(inlineFileMenuAnchor&&pop.contains(el))||a==='hide'&&pop.parentElement===dlg)
 if(sameToolbarMenu||sameInlineMenu)return
 switch(a){
 case 'collapse':document.body.classList.toggle('collapsed');scaleUI();return
 case 'fileEditor':
  if(inlineFiles===Boolean(i))return
  inlineFiles=Boolean(i)
  if(dlg.matches('.file-panel[open]'))dlg.close()
  closed=appearance=false
  render()
  $('input[name="fileEditor"]:checked').focus({preventScroll:true})
  return
 case 'scene':return scene(v)
 case 'state':widgetRevision++;appearance=false;expandedEditors.clear();scenario='';external=[];deleted=closed=false;delete s.masonryGroups;s.items=i?gallerySamples(s.layout):[];s.count=0;s.source='Файлы';slide=0;saved=structuredClone(s);break
 case 'layouts':return menu(el,layouts.map((t,j)=>btn('layout:'+j,layoutPreview(j)+'<div>'+t+'<p>'+descriptions[j]+'</p></div>','',s.layout===j?'chosen':'')).join(''),el.closest('.card')?{x:-12,y:-12}:undefined)
 case 'layout':closed=deleted=false;layout(i);break
 case 'ind':closed=deleted=false;if(s.layout!==4)layout(4);if(i===3&&s.ind!==3)s.lastIndicator=s.ind;else if(i!==3)s.lastIndicator=i;s.ind=i;break
 case 'restoreIndicators':s.ind=s.lastIndicator;break
 case 'toggle':if((v==='shadow'||v==='frameShadow')&&!s[v]){s[v]=true;render();return openShadowEditor(panel.querySelector('[data-a="editShadow:'+v+'"]'),v)}s[v]=!s[v];if(v==='border'||v==='frameBorder')expandedEditors.delete(v+'Widths');break
 case 'appearance':appearance=!appearance;break
 case 'sizeMode':if(!sameSizeMenu)openSizeMenu(el,v);return
 case 'setSizeMode':{
  const [key,auto]=v.split('|')
  const automatic=auto==='1'
  const dimension=key==='fill'?'w':'h'
  if(s[key]!==automatic){
   if(!automatic)s[dimension]=currentGallerySize(dimension)
   s[key]=automatic
   render(automatic&&dimension==='w'?'width':undefined)
  }
  const focus=automatic?panel.querySelector('[data-a="sizeMode:'+key+'"]'):panel.querySelector('[data-num="'+dimension+'"]')
  focus.focus({preventScroll:true})
  return
 }
 case 'ratio':case 'fit':return ratioMenu(el)
 case 'setRatio':if(s.layout===4)s.fit=v==='original'?'cover':v;else if(s.layout===3)s.stripRatio=v;else s.ratio=v;break
 case 'arrowOptions':return arrowMenu(el)
 case 'setArrow':s.arrows=!(s.arrows&&s.arrowStyle===i);s.arrowStyle=i;break
 case 'arrowSize':s.arrowSize=Math.max(12,Math.min(48,s.arrowSize+i*2));break
 case 'arrowPosition':case 'indicatorPosition':
  // Align the first label with the trigger using the popup and row insets.
  return menu(el,'<div class="settings-menu position-menu">'+
   ['Снаружи','Внутри'].map(position=>btn('setPosition:'+a+'|'+position,position,'',s[a]===position?'chosen':'')).join('')+'</div>',{x:-30,y:-12})
 case 'setPosition':{const [key,position]=v.split('|');s[key]=position;break}
 case 'borderStyle':return menu(el,'<div class="settings-menu">'+['solid','dashed','dotted'].map((style,index)=>btn('setBorderStyle:'+v+'|'+style,'<i class="line-sample '+style+'"></i>'+['Сплошная','Пунктирная','Точечная'][index],'',s[v]===style?'chosen':'')).join('')+'</div>')
 case 'setBorderStyle':{const [key,style]=v.split('|');s[key]=style;break}
 case 'expandEditor':if(expandedEditors.has(v))expandedEditors.delete(v);else expandedEditors.add(v);break
 case 'frameRadius':s.frameRadius=8;break
 case 'removeFrameRadius':s.frameRadius=0;s.frameCorners=null;expandedEditors.delete('frameCorners');break
 case 'editShadow':return openShadowEditor(el,v)
 case 'pickColor':return openBackgroundPicker(el,v)
 case 'plus':case 'minus':setColumns(sizeInputValue('cols')+(a==='plus'?1:-1));break
 case 'background':return openBackgroundPicker(el)
 case 'noBg':s.bg='';delete s.background;break
 case 'save':saved=structuredClone(s);closed=true;appearance=false;expandedEditors.clear();message('Изменения применены');break
 case 'cancel':s=structuredClone(saved);closed=true;appearance=false;expandedEditors.clear();break
 case 'reset':expandedEditors.clear();s={...structuredClone(defaults),items:s.items,source:s.source,count:s.count};slide=0;break
 case 'settings':
  closed=Boolean(visibleSettingsCard())
  if($('#workspace').classList.contains('news')||document.body.classList.contains('data-scene'))
   $('#workspace').classList.toggle('editing',!closed)
  break
 case 'delete':
  widgetRevision++;deleted=true
  if(scenario===storeScenario){
   render()
   return $(storeCatalogOpen?'#store':'[data-a=storeCatalog]')?.focus({preventScroll:true})
  }
  break
 case 'palette':return palette()
 case 'insert':dlg.close();s.items=[];saved=structuredClone(s);deleted=closed=false;break
 case 'storeInsert':return animateStoreInsertion()
 case 'storeCatalog':
  setStoreCatalog(!el.classList.contains('store-rail-button')||!storeCatalogOpen)
  if(storeCatalogOpen)return $(deleted?'#store':'#properties #search')?.focus({preventScroll:true})
  return
 case 'restore':deleted=closed=false;break
 case 'clear':return apply([])
 case 'next':case 'prev':{
 const d=a==='next'?1:-1,track=gallery.querySelector('.track')
 if(s.layout===3)return track.scrollBy({left:d*track.clientWidth*.8,behavior:'smooth'})
 slide+=d;return paint()}
 case 'slide':slide=i;return paint()
 case 'view':return showViewer(i)
 case 'viewerPrev':return showViewer(viewerIndex-1)
 case 'viewerNext':return showViewer(viewerIndex+1)
 case 'viewerClose':return viewer.close()
 case 'files':
  if(useInlineFiles()){closed=false;appearance=false;render();panel.querySelector('.inline-file-add')?.focus({preventScroll:true});return}
  if(vars.has(s.source))variables()
  else if(s.items.some(item=>documentPhotos.some(photo=>photo.url===item.url)))showDocumentImages(s.source!=='Файлы')
  else fileList()
  el.setAttribute('aria-expanded',String(dlg.open))
  return
 case 'add':
 insertionBefore=null
 if(uploadScenarios.includes(scenario)&&s.items.length&&!el.classList.contains('inline-file-add')){scenario='Смена источника';system();return openUploadMenu(el,true)}
 return openUploadMenu(el.querySelector('.empty-upload-icon')||el)
 case 'fileUpload':
  insertionBefore=null
  if(!sameFileMenu)return openUploadMenu(el)
  return
 case 'insertPhoto':
  insertionBefore=i
  return openUploadMenu(gapPlus)
 case 'hide':return
 case 'mobile':case 'scan':return message('В демке доступна загрузка с компьютера')
 case 'change':replace=true;mode='';return modal('Смена источника',btn('local','С компьютера','','item')+btn('disk','С диска','','item')+btn('variables','Из данных','','item'))
 case 'demoPhoto':{
  replace=false;insertionBefore=null
  const uploaded=s.items.filter(item=>demoUploadPhotos.some(photo=>photo.url===item.url))
  const next=demoUploadPhotos.find(photo=>!uploaded.some(item=>item.url===photo.url))
  add([next||demoUploadPhotos[uploaded.length%demoUploadPhotos.length]])
  if(!dlg.open)el.scrollIntoView({block:'nearest'})
  return
 }
 case 'demoRemovePhoto':case 'demoClearPhotos':{
  if(!s.items.length)return
  apply(a==='demoClearPhotos'?[]:s.items.slice(0,-1))
  const control=s.items.length?el:$('#demo-controls [data-a=demoPhoto]')
  control.focus({preventScroll:true})
  control.scrollIntoView({block:'nearest'})
  return
 }
 case 'local':
  if(scenario===storeScenario)return add(demoStartingPhotos)
  if(uploadScenarios.includes(scenario)&&!dlg.open)return openComputerPicker()
  $('#upload').click();return
 case 'computerSelect':return openComputerPicker(true)
 case 'computerCancel':closeComputerPicker();return openUploadMenu($('#tools [data-a=add]'),replace)
 case 'computerApply':if(!computerFilesSelected)return;closeComputerPicker();return add(documentPhotos)
 case 'paste':return pasteImage()
 case 'replace':replace=true;return add(pending.items,undefined,{showFiles:pending.showFiles})
 case 'close':dlg.close();replace=false;mode='';insertionBefore=null;return
 case 'disk':return openDocumentList()
 case 'docSelect':return selectDocumentFolder(i)
 case 'docFolder':diskSelection=i;return openDocumentList(false)
 case 'docReturn':return openDocumentList(false)
 case 'docContinue':return confirmDocumentFolder()
 case 'docCopy':return finishDocumentImport(false)
 case 'docConnect':return confirmDocumentAccess()
 case 'docFinishConnect':return finishDocumentImport(true)
 case 'docTileSelect':el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')==='false');return
 case 'docTileLink':{
  const url=el.closest('.doc-tile-tools').querySelector('a').href
  if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>message('Ссылка скопирована')).catch(()=>message('Не удалось скопировать ссылку'))
  else message('Копирование ссылки недоступно в этом браузере')
  return
 }
 case 'docTileInfo':return message(s.items[i].name)
 case 'inlineRemove':return apply(s.items.filter((_,index)=>index!==i),s.source)
 case 'inlineMore':return openInlineFileMenu(el,i)
 case 'inlineReplace':return chooseInlineReplacement(i)
 case 'inlineMove':{
  const [index,direction]=v.split('|').map(Number),next=index+direction
  if(next<0||next>=s.items.length)return
  const items=[...s.items]
  ;[items[index],items[next]]=[items[next],items[index]]
  apply(items,s.source)
  panel.querySelector('[data-a="inlineMore:'+next+'"]')?.focus({preventScroll:true})
  return
 }
 case 'inlineRename':return modal('Название файла','<input id="name" aria-label="Название файла" value="'+esc(s.items[i].name)+'">',ok('inlineRenamed:'+i,'Сохранить'))
 case 'inlineRenamed':{
  const name=$('#name').value.trim()||s.items[i].name
  return apply(s.items.map((file,index)=>index===i?{...file,name}:file),s.source)
 }
 case 'rename':return modal('Название файла','<input id="name" value="'+esc(s.items[i].name)+'">',ok('renamed:'+i,'Сохранить'))
 case 'renamed':s.count=-1;s.items[i]={...s.items[i],name:$('#name').value.trim()||s.items[i].name};saveStoreContent();render();return action(toolbar.querySelector('[data-a=files]'))
 case 'discard':return apply(s.items.filter((_,j)=>i!==j))
 case 'removeFile':apply(s.items.filter((_,j)=>i!==j));if(s.items.length)fileList();return
 case 'variables':return variables()
 case 'newVar':varName='';folder='';return scenario===dataCreation?variableTypes(el):variable()
 case 'dataFolderType':varName='Папка на диске';folder='';return variable()
 case 'dataReset':varName='Папка на диске';folder='';return variable()
 case 'dataCancel':variableEditorOpen=false;return renderDataPanel()
 case 'chooseFolder':varName=$('#name').value;mode='variable';return openDocumentList()
 case 'useFolder':mode='';return variable()
 case 'create':{
 const key=$('#name').value.trim()
 if(scenario===dataCreation){
  if(!key||!folder){message('Укажите название и папку');return}
  vars.set(key,folder);variableEditorOpen=false;return renderDataPanel()
 }
 if(!key||vars.has(key)||!folder){$('dialog footer').innerHTML='Укажите уникальное имя и папку '+ok('create','Создать');return}
 vars.set(key,folder);return variables()}
 case 'bind':{const [key,path]=[...vars][i];return apply(folders[path],key)}
 }
 render()
}


// PropertyGrid, shadow editor 24196:228659 (300 × 216).
const shadowEditor=document.createElement('section')
shadowEditor.id='shadow-editor'
shadowEditor.setAttribute('popover','manual')
shadowEditor.setAttribute('role','dialog')
shadowEditor.setAttribute('aria-label','Тень')
document.body.append(shadowEditor)
let shadowTarget,shadowAnchor,shadowOriginal
const shadowFields=[['X','X',-50,50],['Y','Y',-50,50],['Blur','Блюр',0,50],['Spread','Размах',-50,50]]
function shadowCss(key){
 return [s[key+'X'],s[key+'Y'],s[key+'Blur'],s[key+'Spread']].map(value=>value+'px').join(' ')+' color-mix(in srgb, '+s[key+'Color']+' '+s[key+'Opacity']*100+'%, transparent)'
}
function syncShadowColor(){
 if(!shadowTarget)return
 const color=s[shadowTarget+'Color'],opacity=s[shadowTarget+'Opacity']
 const controls=[...panel.querySelectorAll('[data-a="editShadow:'+shadowTarget+'"]'),...shadowEditor.querySelectorAll('[data-shadow-action="color"]')]
 for(const control of controls){
  control.querySelector('.shadow-swatch')?.style.setProperty('--swatch',color)
  control.querySelector('.shadow-swatch')?.style.setProperty('--swatch-opacity',opacity)
  const summary=control.querySelector('[data-shadow-summary]')
  if(summary)summary.textContent=color.toUpperCase()+', '+opacity
 }
}
function placeShadowEditor(){
 if(!shadowEditor.matches(':popover-open'))return
 if(!shadowAnchor?.isConnected){closeShadowEditor(true);return}
 const z=scaleUI(),box=shadowAnchor.closest('.line').getBoundingClientRect()
 shadowEditor.style.left=Math.max(8,Math.min(box.left/z-34,innerWidth/z-308))+'px'
 shadowEditor.style.top=Math.max(8,Math.min(box.top/z-52,innerHeight/z-224))+'px'
}
function openShadowEditor(anchor,target){
 if(shadowEditor.matches(':popover-open'))closeShadowEditor(true)
 shadowTarget=target;shadowAnchor=anchor
 shadowOriginal=Object.fromEntries(['Color','Opacity','X','Y','Blur','Spread'].map(field=>[target+field,s[target+field]]))
 shadowEditor.innerHTML='<header><strong>Тень</strong><div>'+ 
  '<button type="button" class="shadow-apply" data-shadow-action="apply" aria-label="Применить тень">'+icon('check')+'</button>'+ 
  '<button type="button" class="shadow-close" data-shadow-action="close" aria-label="Закрыть редактор тени">'+icon('close')+'</button></div></header>'+ 
  '<div class="shadow-editor-body"><div class="shadow-controls"><div class="shadow-control"><span>Цвет</span>'+ 
  '<button type="button" class="shadow-value" data-shadow-action="color" aria-label="Цвет и прозрачность тени"><span class="shadow-swatch"></span><span data-shadow-summary></span></button></div>'+ 
  shadowFields.map(([field,label,min,max])=>'<div class="shadow-control"><label for="shadow-'+field+'">'+label+'</label>'+ 
   '<input type="range" min="'+min+'" max="'+max+'" value="'+s[target+field]+'" data-shadow-field="'+field+'" aria-label="'+label+' тени, ползунок">'+ 
   '<input id="shadow-'+field+'" class="shadow-number" type="number" min="'+min+'" max="'+max+'" value="'+s[target+field]+'" data-shadow-field="'+field+'" aria-label="'+label+' тени"></div>').join('')+'</div></div>'
 syncShadowColor();syncShadowRanges()
 shadowEditor.showPopover({source:anchor});placeShadowEditor()
 shadowEditor.querySelector('.shadow-number').focus({preventScroll:true})
}
function syncShadowRanges(){
 for(const input of shadowEditor.querySelectorAll('[type=range]'))input.style.setProperty('--progress',((+input.value-input.min)/(input.max-input.min)*100)+'%')
}
function closeShadowEditor(apply=false){
 if(!shadowEditor.matches(':popover-open'))return
 if(backgroundPicker.matches(':popover-open')&&backgroundAnchor?.closest('#shadow-editor'))backgroundPicker.hidePopover()
 if(!apply)Object.assign(s,shadowOriginal)
 syncShadowColor();paint();shadowEditor.hidePopover()
 shadowAnchor?.focus({preventScroll:true})
}
shadowEditor.addEventListener('click',event=>{
 event.stopPropagation()
 const button=event.target.closest('[data-shadow-action]')
 if(!button)return
 if(button.dataset.shadowAction==='color')return openBackgroundPicker(button,shadowTarget+'Color')
 closeShadowEditor(button.dataset.shadowAction==='apply')
})
shadowEditor.addEventListener('input',event=>{
 const input=event.target,field=input.dataset.shadowField
 if(!field||input.value==='')return
 const value=Number(input.value)
 if(!Number.isFinite(value)||value<+input.min||value>+input.max)return
 s[shadowTarget+field]=value
 for(const other of shadowEditor.querySelectorAll('[data-shadow-field="'+field+'"]'))if(other!==input)other.value=value
 syncShadowRanges();paint()
})
shadowEditor.addEventListener('change',event=>{
 const input=event.target,field=input.dataset.shadowField
 if(!field)return
 input.value=s[shadowTarget+field]
})
shadowEditor.addEventListener('keydown',event=>{
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeShadowEditor()}
 if(event.key==='Enter'){event.preventDefault();closeShadowEditor(true)}
})
document.addEventListener('pointerdown',event=>{
 if(shadowEditor.matches(':popover-open')&&!shadowEditor.contains(event.target)&&!backgroundPicker.contains(event.target)&&!shadowAnchor?.contains(event.target))closeShadowEditor(true)
})
window.addEventListener('resize',placeShadowEditor)
$('#workspace').addEventListener('scroll',placeShadowEditor)

async function pasteImage(){
 try{for(const entry of await navigator.clipboard.read()){
 const type=entry.types.find(t=>t.startsWith('image/'))
 if(type)return upload([new File([await entry.getType(type)],'Из буфера',{type})])
 }}catch{}
 message('Вставьте скопированную картинку через ⌘V или Ctrl+V')
}
document.addEventListener('paste',e=>{if(e.clipboardData.files.length)upload(e.clipboardData.files)})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(el)action(el)
 else if(!pop.contains(e.target)&&!pop.hidden){insertionBefore=null;hidePopup()}
 if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){dlg.close();mode='';replace=false}}
})
document.addEventListener('mousedown',e=>{
 const field=e.target
 if(e.button!==0||field===document.activeElement||!field.matches('.setting-number:not(:disabled)'))return
 e.preventDefault()
 field.focus({preventScroll:true})
})
document.addEventListener('focusin',e=>{
 if(e.target.matches('.setting-number:not(:disabled)'))moveSettingCaret(e.target)
})
document.addEventListener('focusout',e=>{
 if(isGalleryDimension(e.target))commitGallerySize(e.target)
})
document.addEventListener('keydown',e=>{
 if(e.target.closest('#background-picker'))return
 const field=e.target
 if(e.key==='Enter'&&!e.isComposing&&isGalleryDimension(field)){
  e.preventDefault()
  commitGallerySize(field)
  moveSettingCaret(field)
  return
 }
 if(field.matches('.setting-number:not(:disabled)')&&['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  const min=+field.getAttribute('aria-valuemin'),max=+field.getAttribute('aria-valuemax')
  const value=parseSettingNumber(field.value)
  const next=Number.isFinite(value)?Math.round(value)+(e.key==='ArrowUp'?1:-1):min
  writeSettingNumber(field,Math.min(max,Math.max(min,next)))
  field.dispatchEvent(new Event('input',{bubbles:true}))
  moveSettingCaret(field)
  return
 }
 if(viewer.open&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault()
  return showViewer(viewerIndex+(e.key==='ArrowRight'?1:-1))
 }
 const sizeMenu=e.target.closest('.size-mode-menu')
 const fileMenu=e.target.closest('.inline-file-menu')
 if(inlineFileMenuAnchor&&e.key==='Tab')hidePopup(true)
 if(fileMenu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault()
  const choices=[...fileMenu.querySelectorAll('[role=menuitem]')]
  const current=choices.indexOf(e.target)
  const step=e.key==='ArrowDown'?1:-1
  const next=e.key==='Home'?0:e.key==='End'?choices.length-1:(current+step+choices.length)%choices.length
  choices[next].focus()
  return
 }
 if(sizeMenu&&e.key==='Tab')hidePopup(true)
 if(sizeMenu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault()
  const choices=[...sizeMenu.querySelectorAll('button')]
  const next=e.key==='Home'?0:e.key==='End'?choices.length-1:(choices.indexOf(e.target)+1)%choices.length
  choices[next].focus()
  return
 }
 if(e.key==='Escape'){
  if(pop.parentElement===dlg)e.preventDefault()
  hidePopup(true)
 }
 if((e.target.closest('#gallery')||e.target===document.body)&&['ArrowRight','ArrowLeft'].includes(e.key)){
  const control=gallery.querySelector('.'+(e.key==='ArrowRight'?'next':'prev'))
  if(control?.offsetWidth){e.preventDefault();control.click()}
 }
})
document.addEventListener('input',e=>{
 const t=e.target,k=t.dataset.num,values=t.dataset.values
 if(t.id==='search')t.closest('dialog,article,.catalogPanel').querySelectorAll('[data-name],.item').forEach(el=>el.hidden=!(el.dataset.name||el.textContent).toLowerCase().includes(t.value.toLowerCase()))
 if(t.id==='tips')document.body.classList.toggle('tips',t.checked)
 if(t.matches('.setting-number:not(:disabled)')){
  const value=parseSettingNumber(t.value)
  const inRange=value>=+t.getAttribute('aria-valuemin')&&value<=+t.getAttribute('aria-valuemax')
  if(!t.value)t.removeAttribute('aria-valuenow')
  if(isGalleryDimension(t)){
   t.dataset.sizeDraft=''
   if(inRange)t.setAttribute('aria-valuenow',value)
   return
  }
  if(!Number.isInteger(value)||!inRange)return
  t.setAttribute('aria-valuenow',value)
  if(k){
   if(k==='cols')setColumns(value)
   else s[k]=value
   const linked={r:'corners',frameRadius:'frameCorners',padX:'padSides',padY:'padSides',borderWidth:'borderWidths',frameBorderWidth:'frameBorderWidths'}[k]
   if(linked&&s[linked]){
    const indices=k==='padX'?[1,3]:k==='padY'?[0,2]:[0,1,2,3]
    for(const i of indices)s[linked][i]=s[k]
   }
  }else{
   const common={corners:'r',frameCorners:'frameRadius',borderWidths:'borderWidth',frameBorderWidths:'frameBorderWidth'}[values]
   s[values]??=values==='padSides'?[s.padY,s.padX,s.padY,s.padX]:Array(4).fill(s[common])
   s[values][t.dataset.indexValue]=value
   if(common&&s[values].every(value=>value===s[values][0]))s[common]=s[values][0]
  }
  paint()
 }
})
document.addEventListener('change',e=>{
 const t=e.target,k=t.dataset.key
 if(t.id==='upload'){upload([...t.files]);t.value=''}
 if(t.matches('.setting-number:not(:disabled)')&&!isGalleryDimension(t)){
  const value=parseSettingNumber(t.value)
  if(Number.isFinite(value)){
   const min=+t.getAttribute('aria-valuemin'),max=+t.getAttribute('aria-valuemax')
   writeSettingNumber(t,Math.min(max,Math.max(min,Math.round(value))))
   t.dispatchEvent(new Event('input',{bubbles:true}))
  }else if(t.value)writeSettingNumber(t,'')
 }
 if(t.dataset.num==='cols'&&t.value==='')writeSettingNumber(t,sizeInputValue('cols'))
 if(k==='count'&&t.value==='4')return
 if(k==='count'){delete s.masonryGroups;s.count=+t.value;s.items=gallerySamples(s.layout,s.count);s.source='Файлы';slide=0;render()}
 else if(k){s[k]=t.value;paint()}
})
function showGalleryGap(e){
 if(drag||resizing||e.pointerType==='touch'||s.layout===4)return gapIndicator.remove()
 if(e.target.closest('.gallery-gap-indicator'))return
 const track=e.target.closest('.track')
 if(!track||e.target.closest('.photo'))return gapIndicator.remove()
 const {clientX:x,clientY:y}=e
 const viewport=track.getBoundingClientRect()
 const bounds=gallery.getBoundingClientRect()
 const scale=Number(getComputedStyle(document.documentElement).getPropertyValue('--scale'))||1
 const photos=[...track.querySelectorAll('.photo[data-index]')]
 const gaps=photos.filter(photo=>photo.nextElementSibling?.matches('.photo[data-index]'))
  .map(photo=>({before:photo,after:photo.nextElementSibling,vertical:s.layout!==2}))
 for(const {before,after,vertical} of gaps){
  const a=before.getBoundingClientRect(),b=after.getBoundingClientRect()
  const gapStart=vertical?a.right:a.bottom
  const gapEnd=vertical?b.left:b.top
  const across=vertical?x:y,along=vertical?y:x
  if(gapEnd<=gapStart||across<gapStart||across>gapEnd)continue
  const start=vertical?Math.max(a.top,b.top):Math.max(a.left,b.left)
  const end=vertical?Math.min(a.bottom,b.bottom):Math.min(a.right,b.right)
  if(along<start||along>end||end-start<=8*scale)continue
  const center=(gapStart+gapEnd)/2
  const visibleStart=vertical?viewport.top:viewport.left
  const visibleEnd=vertical?viewport.bottom:viewport.right
  const lineStart=Math.max(start+4*scale,visibleStart)
  const lineEnd=Math.min(end-4*scale,visibleEnd)
  if(lineEnd<=lineStart)continue
  const left=((vertical?center:lineStart)-bounds.left)/scale
  const top=((vertical?lineStart:center)-bounds.top)/scale
  const length=(lineEnd-lineStart)/scale
  gapIndicator.classList.toggle('horizontal',!vertical)
  gapIndicator.classList.toggle('insertion',s.layout===0)
  gapIndicator.tabIndex=-1
  if(s.layout===0)gapIndicator.dataset.a='insertPhoto:'+after.dataset.index
  else delete gapIndicator.dataset.a
  gapIndicator.style.cssText=`left:${left}px;top:${top}px;width:${vertical?2:length}px;height:${vertical?length:2}px`
  if(!gapIndicator.isConnected)gallery.append(gapIndicator)
  return
 }
 gapIndicator.remove()
}
$('#gallery-frame').addEventListener('pointerdown',event=>{
 const handle=event.target.closest('.resize-handle')
 if(!handle||!event.isPrimary||event.button!==0)return
 const content=gallery.querySelector('.track')
 const scale=parseFloat(document.documentElement.style.getPropertyValue('--scale'))||1
 const grid=s.layout===1&&s.items.length>0
 resizing={
  id:event.pointerId,axis:handle.dataset.resize,scale,x:event.clientX,y:event.clientY,
  width:widget.getBoundingClientRect().width/scale,
  contentWidth:galleryWidth,
  height:content.getBoundingClientRect().height/scale,
  gridSlope:grid?gridHeight(galleryWidth+1)-gridHeight(galleryWidth):null
 }
 event.preventDefault()
 hidePopup()
 gapIndicator.remove()
 gallery.setPointerCapture(event.pointerId)
})
gallery.addEventListener('pointermove',event=>{
 if(event.pointerId!==resizing?.id)return
 const {axis,scale,x,y,width,height,gridSlope}=resizing
 const dx=(event.clientX-x)/scale
 const dy=(event.clientY-y)/scale
 const distance=axis==='width'?Math.abs(dx):axis==='height'?Math.abs(dy):Math.hypot(dx,dy)
 if(distance<1&&!gallery.dataset.resizing)return
 gallery.dataset.resizing=axis
 const previousHeight=s.h
 const previousAuto=s.auto
 const clamp=(value,min,max)=>Math.min(max,Math.max(min,Math.round(value)))
 if(gridSlope!==null&&axis==='both'){
  s.fill=false
  s.w=clamp(width+(dx+gridSlope*dy)/(1+gridSlope*gridSlope),150,2400)
 }else{
  if(axis!=='height'){
   s.fill=false
   s.w=clamp(width+dx,150,2400)
  }
  if(axis!=='width'&&!(s.layout===4&&axis==='both'&&s.auto&&Math.abs(dy)<1)){
   if(gridSlope!==null)setGridHeight(height+dy)
   else{
    s.auto=false
    s.h=clamp(height+dy,150,1600)
   }
  }
 }
 paint(axis==='height'&&s.h===previousHeight&&s.auto===previousAuto?undefined:axis)
 positionSettingsCard()
})
gallery.addEventListener('lostpointercapture',event=>{
 if(event.pointerId!==resizing?.id)return
 resizing=null
 delete gallery.dataset.resizing
})
gallery.addEventListener('pointermove',showGalleryGap)
gallery.addEventListener('pointerleave',()=>gapIndicator.remove())
gallery.addEventListener('scroll',()=>{
 gapIndicator.remove()
 updateStripEdges()
},true)
gallery.addEventListener('wheel',event=>{
 if(event.ctrlKey||event.shiftKey||event.deltaX||!event.deltaY)return
 if(!event.target.closest('.strip-viewport, .layout3 > .arrow'))return
 const direction=event.deltaY<0?'left':'right'
 const strip=gallery.querySelector('.strip-viewport')
 if(!strip?.hasAttribute('data-more-'+direction))return
 const track=strip.firstElementChild
 const unit=event.deltaMode===WheelEvent.DOM_DELTA_LINE?16:
  event.deltaMode===WheelEvent.DOM_DELTA_PAGE?track.clientWidth:1
 event.preventDefault()
 track.scrollBy({left:event.deltaY*unit,behavior:'instant'})
},{passive:false})

function galleryInsertion(x,y){
 const track=gallery.querySelector('.track'), viewport=track.getBoundingClientRect()
 const photos=[...track.querySelectorAll('.photo[data-index]')]
 let anchor=null, distance=Infinity
 for(const photo of photos){
  const rect=photo.getBoundingClientRect()
  if(rect.right<=viewport.left||rect.left>=viewport.right||rect.bottom<=viewport.top||rect.top>=viewport.bottom)continue
  const dx=Math.max(viewport.left-x,rect.left-x,0,x-rect.right,x-viewport.right)
  const dy=Math.max(viewport.top-y,rect.top-y,0,y-rect.bottom,y-viewport.bottom)
  const score=Math.hypot(dx,dy)
  if(score<distance){
   distance=score
   anchor={index:Number(photo.dataset.index),rect}
  }
 }
 if(!anchor)return {index:s.items.length}
 const {index,rect}=anchor, vertical=s.layout!==2
 const after=vertical?x>(rect.left+rect.right)/2:y>(rect.top+rect.bottom)/2
 return {index:index+Number(after),rect,viewport,vertical,after}
}
function showDropIndicator({rect,viewport,vertical,after}){
 const bounds=gallery.getBoundingClientRect()
 const scale=Number(getComputedStyle(document.documentElement).getPropertyValue('--scale'))||1
 const half=scale, inset=4*scale, gap=s.gap*scale/2
 const edge=vertical?(after?rect.right:rect.left):(after?rect.bottom:rect.top)
 const min=vertical?viewport.left:viewport.top
 const max=vertical?viewport.right:viewport.bottom
 const position=Math.min(max-half,Math.max(min+half,edge+(after?gap:-gap)))-half
 const start=vertical?Math.max(viewport.top,rect.top+inset):Math.max(viewport.left,rect.left+inset)
 const end=vertical?Math.min(viewport.bottom,rect.bottom-inset):Math.min(viewport.right,rect.right-inset)
 if(end<=start)return dropIndicator.remove()
 const left=((vertical?position:start)-bounds.left)/scale
 const top=((vertical?start:position)-bounds.top)/scale
 const length=(end-start)/scale
 dropIndicator.style.cssText=`left:${left}px;top:${top}px;width:${vertical?2:length}px;height:${vertical?length:2}px`
 if(!dropIndicator.isConnected)gallery.append(dropIndicator)
}
function highlightDropZone(zone){
 if(highlightedZone===zone)return
 highlightedZone?.classList.remove('drop-active')
 highlightedZone=zone
 highlightedZone?.classList.add('drop-active')
}
function clearDropHighlight(){
 dropIndicator.remove()
 highlightDropZone(null)
 document.querySelectorAll('[data-file-drop]').forEach(tile=>tile.removeAttribute('data-file-drop'))
}
function finishDrag(){
 drag?.element.classList.remove('dragging')
 drag=null
 clearDropHighlight()
}
document.addEventListener('dragstart',e=>{
 gapIndicator.remove()
 const photo=e.target.closest('#gallery .photo[data-index], #dropzone .photo[data-index], .file-panel .file-tile, .inline-file')
 if(!photo)return
 const fromFiles=photo.classList.contains('file-tile')
 const fromInline=photo.classList.contains('inline-file')
 if(fromFiles&&e.target.closest('button')||fromInline&&e.target.closest('.inline-file-actions'))return
 drag={fromInline,index:Number(photo.dataset.index),fromOutside:!!photo.closest('#dropzone'),fromFiles,element:photo}
 e.dataTransfer.effectAllowed='move'
 e.dataTransfer.setData('text/plain',fromFiles?photo.dataset.docName:photo.title)
 requestAnimationFrame(()=>{if(drag?.element===photo)photo.classList.add('dragging')})
})
document.addEventListener('dragend',finishDrag)
document.addEventListener('dragleave',e=>{
 const tile=e.target.closest('.file-tile, .inline-file')
 if(tile&&!tile.contains(e.relatedTarget))tile.removeAttribute('data-file-drop')
 const zone=e.target.closest('#gallery, #dropzone')
 if(zone&&!zone.contains(e.relatedTarget))clearDropHighlight()
})
function fileDropSlot(event,source){
 const tile=event.target.closest(source.fromInline?'.inline-file':'.file-panel .file-tile')
 if(!tile||!source.element.isConnected)return null
 const bounds=tile.getBoundingClientRect()
 const after=source.fromInline?event.clientY>bounds.top+bounds.height/2:event.clientX>bounds.left+bounds.width/2
 const slot=Number(tile.dataset.index)+Number(after)
 const index=slot-Number(source.index<slot)
 return {tile,after,index}
}
function photoDropZone(target){
 return target.closest('#gallery, #dropzone')||target.closest('.store-about')?.querySelector('#dropzone')
}
function detachedPhotoStyle(element,item){
 const tile=getComputedStyle(element)
 const image=getComputedStyle(element.querySelector('img'))
 const preset=[null,s.ratio,null,s.stripRatio,s.fit][s.layout]
 const ratio=ratios.includes(preset)?aspect(preset):item.ratio
 const appearance=`--detached-ratio:${ratio};--radius:${tile.borderRadius};--fit:${image.objectFit};`+
  `background-color:${tile.backgroundColor};box-shadow:${tile.boxShadow}`
 if(!s.border)return appearance
 const borderProperties=['--effect-border-widths','--effect-border-style','--effect-border-color']
 return appearance+borderProperties.map(property=>';'+property+':'+gallery.style.getPropertyValue(property)).join('')
}
document.addEventListener('dragover',e=>{
 e.preventDefault()
 gapIndicator.remove()
 if(drag?.fromFiles||drag?.fromInline){
  const slot=fileDropSlot(e,drag)
  const marker=document.querySelector('[data-file-drop]')
  const canMove=slot&&slot.index!==drag.index
  if(marker&&(!canMove||marker!==slot.tile))marker.removeAttribute('data-file-drop')
  if(canMove)slot.tile.dataset.fileDrop=slot.after?'after':'before'
  e.dataTransfer.dropEffect=slot?'move':'none'
  return
 }
 const zone=photoDropZone(e.target)
 if(drag&&zone===gallery){
  const slot=galleryInsertion(e.clientX,e.clientY)
  e.dataTransfer.dropEffect='move'
  if(slot.rect){highlightDropZone(null);showDropIndicator(slot);return}
  dropIndicator.remove()
  highlightDropZone(gallery)
  return
 }
 dropIndicator.remove()
 const hovered=zone?.id==='dropzone'&&e.target.closest('.photo')
 const outside=zone?.id==='dropzone'&&drag&&(!drag.fromOutside||hovered&&hovered!==drag.element)
 if(outside)e.dataTransfer.dropEffect='move'
 highlightDropZone(outside||zone===gallery&&e.dataTransfer.types.includes('Files')?zone:null)
})
document.addEventListener('drop',e=>{
 e.preventDefault()
 const source=drag
 finishDrag()
 if(source?.fromInline){
  const slot=fileDropSlot(e,source)
  if(!slot||slot.index===source.index)return
  const items=[...s.items], [file]=items.splice(source.index,1)
  items.splice(slot.index,0,file)
  return apply(items,s.source)
 }
 if(source?.fromFiles){
  const slot=fileDropSlot(e,source)
  if(!slot||slot.index===source.index)return
  const search=dlg.querySelector('[data-doc-search]')
  const query=search.value
  const scrollTop=dlg.querySelector('.doc-image-grid').scrollTop
  const items=[...s.items]
  const [photo]=items.splice(source.index,1)
  items.splice(slot.index,0,photo)
  apply(items,s.source,undefined,{keepDialog:true})
  fileList()
  const field=dlg.querySelector('[data-doc-search]')
  field.value=query
  field.dispatchEvent(new Event('input',{bubbles:true}))
  dlg.querySelector('.doc-image-grid').scrollTop=scrollTop
  return
 }
 if(e.dataTransfer.files.length){
  if(scenario!==storeScenario||e.target.closest('#gallery')){
   const before=s.layout===0&&s.items.length&&e.target.closest('#gallery')?galleryInsertion(e.clientX,e.clientY).index:null
   return upload(e.dataTransfer.files,before)
  }
  return
 }
 if(!source)return
 const {index,fromOutside}=source
 const items=[...s.items]
 const zone=photoDropZone(e.target)
 const articlePhoto=e.target.closest('#dropzone .photo[data-index]')
 if(scenario!==storeScenario&&fromOutside&&articlePhoto&&articlePhoto!==source.element){
  const targetIndex=Number(articlePhoto.dataset.index)
  const pair=[external[targetIndex],external[index]]
  external=external.filter((_,position)=>position!==targetIndex&&position!==index)
  apply([...items,...pair])
  return
 }
 if(zone?.id==='dropzone'&&!fromOutside&&source.element.isConnected){
  const [photo]=items.splice(index,1)
  if(photo){
   external.push(scenario===storeScenario?{...photo,detachedStyle:detachedPhotoStyle(source.element,photo)}:photo)
   apply(items)
  }
  return
 }
 if(zone!==gallery||!source.element.isConnected)return
 const slot=galleryInsertion(e.clientX,e.clientY).index
 const insertion=slot-Number(!fromOutside&&index<slot)
 if(!fromOutside&&index===insertion)return
 const [photo]=(fromOutside?external:items).splice(index,1)
 if(!photo)return
 if(fromOutside)delete photo.detachedStyle
 items.splice(insertion,0,photo)
 apply(items,fromOutside?'Файлы':s.source)
})
dlg.addEventListener('cancel',()=>{$('#workspace').classList.remove('computer-choosing');replace=false;mode='';insertionBefore=null})
dlg.addEventListener('close',()=>{
 if(!dlg.open)toolbar.querySelector('[data-a=files]')?.setAttribute('aria-expanded','false')
})
window.addEventListener('resize',()=>{
 if(toolbarPopupAnchor)positionToolbarPopup()
 else if(sizeMenuAnchor){scaleUI();positionSettingsCard()}
 else hidePopup()
})
window.addEventListener('scroll',positionSizeMenu)
document.addEventListener('scroll',event=>{
 if(inlineFileMenuAnchor&&!pop.contains(event.target))hidePopup()
},true)
if(new URLSearchParams(location.search).has('scenarios'))render()
else{
 document.body.classList.add('editor-entry')
 scene(storeScenario,{preloaded:true})
}
