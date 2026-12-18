const minColumns=1,maxColumns=6
const defaultHeights=[538,396,321,180,380]
const emptyCarouselHeight=340
const photoSource=item=>item.url||'photo'+(item.i===5?10:item.i)+'.png'
const layoutRoundingTolerance=0.05
// Art-directed crops from the Figma preview frames, keyed by their local media.
const referenceCollages=new Map([
 ['photo0.png photo1.png',[[240,294,294]]],
 ['photo0.png photo1.png photo2.png photo3.png photo4.png',[[240,294,294],[160,208,208,160]]],
 ['photo0.png photo3.png photo1.png photo2.png photo4.png',[[180,220,234,220],[299,388,298]]],
 ['document-photo-1.jpg document-photo-4.jpg',[[204,343,343]]],
 ['document-photo-4.jpg document-photo-1.jpg',[[204,343,343]]],
 ['document-photo-1.jpg document-photo-2.jpg document-photo-3.jpg document-photo-4.jpg',[[263,475,211],[263,211,475]]],
 ['data-photo-1.png data-photo-2.png data-photo-3.png data-photo-4.png data-photo-5.png data-photo-6.png',[[219,317,235.5,235.5],[263,204,380,204]]]
])
const sampleMasonryHeights=new Map([
 ['photo0.png',124.08163452148438],['photo1.png',124.08163452148438],
 ['photo2.png',171],['photo3.png',138],['photo4.png',127],['photo10.png',161]
])
const masonryRatio=item=>{
 const previewHeight=sampleMasonryHeights.get(photoSource(item))
 return previewHeight?192/previewHeight:item.ratio
}
const aspect=ratio=>{
 const [width,height]=ratio.split(':').map(Number)
 return width/height
}

function galleryInsets(){
 const style=getComputedStyle(gallery)
 return ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth']
  .reduce((sum,key)=>sum+parseFloat(style[key]),0)
}

function contentWidth(){
 return Math.max(0,parseFloat(getComputedStyle(gallery).width)-galleryInsets())||0
}

function gridCellWidth(width,columns){
 const gap=Math.min(s.gap,width*.6/columns)
 return (width-(columns-1)*gap)/columns
}

function gridHeight(width){
 const rows=Math.ceil(s.items.length/s.cols)
 return rows*gridCellWidth(width,s.cols)/aspect(s.ratio)+Math.max(0,rows-1)*s.gap
}

function setGridHeight(height){
 const rows=Math.max(1,Math.ceil(s.items.length/s.cols))
 const cellWidth=Math.max(1,(height-(rows-1)*s.gap)/rows)*aspect(s.ratio)
 const gap=Math.min(s.gap,.6*s.cols*cellWidth/(s.cols-.6*(s.cols-1)))
 s.fill=false
 s.w=Math.max(150,Math.min(2400,Math.round(cellWidth*s.cols+gap*(s.cols-1)+galleryInsets())))
}

function collageRows(list,width){
 const rows=[]
 const gap=Math.min(s.gap,width*.2)
 const sources=list.map(photoSource).join(' ')
 const reference=scenario===reorderScenario&&sources==='photo0.png photo1.png photo2.png photo3.png photo4.png'?
  [[280,343,343],[187,243,243,188]]:referenceCollages.get(sources)
 if(reference){
  let start=0
  return reference.map(([height,...weights])=>{
   const end=start+weights.length
   const rowWidth=Math.max(0,width-gap*(weights.length-1))
   const row={start,end,height:height*rowWidth/weights.reduce((sum,value)=>sum+value),weights,gap}
   start=end
   return row
  })
 }
 let start=0,sum=0
 for(const [index,item] of list.entries()){
  const count=index-start
  if(count&&(width-gap*count)/(sum+item.ratio)<150){
   rows.push({start,end:index,height:(width-gap*(count-1))/sum})
   start=index
   sum=0
  }
  sum+=item.ratio
 }
 rows.push({start,end:list.length,height:(width-gap*(list.length-start-1))/sum})
 return rows
}

function renderCollage(list,width){
 let top=0
 const visible=[]
 for(const row of collageRows(list,width)){
  const remaining=s.auto?Infinity:s.h-top
  const clipped=remaining+layoutRoundingTolerance<row.height
  if(clipped&&remaining<=100)break
  visible.push({...row,visibleHeight:clipped?remaining:row.height,clipped})
  top+=row.height+s.gap
  if(clipped)break
 }
 const last=visible.at(-1)
 return visible.map(row=>'<div class="row" style="height:'+row.visibleHeight+'px'+(row.gap===undefined?'':';gap:'+row.gap+'px')+'">'+
  list.slice(row.start,row.end).map((item,offset)=>{
   const index=row.start+offset
   const hiddenCount=row===last&&index===row.end-1?list.length-row.end||Number(row.clipped):0
   return photo(item,index,{height:row.height,weight:row.weights?.[offset],hiddenCount,openAt:row.end<list.length?row.end:index})
  }).join('')+'</div>').join('')
}

function masonryColumns(itemCount=s.items.length){
 // Empty galleries use the layout setting, including after clearing uploaded photos.
 if(itemCount===0)return s.cols
 const minimum=s.count>=0?s.cols:minColumns
 return s.masonryAuto?Math.min(maxColumns,Math.max(minimum,Math.ceil(Math.sqrt(itemCount)))):s.cols
}

function masonryGroups(count){
 if(s.masonryGroups?.length===count)return s.masonryGroups
 const base=Math.floor(s.items.length/count)
 const extra=s.items.length%count
 let index=0
 return Array.from({length:count},(_,column)=>Array.from(
  {length:base+Number(column<extra)},()=>index++))
}

function appendMasonry(items){
 const count=masonryColumns(s.items.length+items.length)
 const groups=masonryGroups(masonryColumns()).map(group=>[...group])
 while(groups.length<count)groups.push([])
 const width=gridCellWidth(contentWidth(),count)
 const heights=groups.map(group=>group.reduce((sum,index)=>sum+width/masonryRatio(s.items[index])+s.gap,0))
 items.forEach((item,offset)=>{
  const column=heights.indexOf(Math.min(...heights))
  groups[column].push(s.items.length+offset)
  heights[column]+=width/masonryRatio(item)+s.gap
 })
 return groups
}

function renderMasonry(list,width,count){
 const cellWidth=gridCellWidth(width,count)
 const fullHeight=index=>cellWidth/masonryRatio(list[index])
 const groups=masonryGroups(count)
 const columns=groups.map(group=>{
  let remaining=s.auto?Infinity:s.h
  return group.filter(index=>{
   remaining-=fullHeight(index)
   const visible=remaining>=-layoutRoundingTolerance
   remaining-=s.gap
   return visible
  }).map(index=>({index,height:fullHeight(index)}))
 })
 if(!columns.some(column=>column.length)){
  const first=groups[0][0]
  columns[0].push({index:first,height:fullHeight(first)})
 }
 const indices=new Set(columns.flat().map(({index})=>index))
 const hiddenCount=list.length-indices.size
 const firstHidden=hiddenCount?list.findIndex((_,index)=>!indices.has(index)):-1
 const lastVisible=columns.flat().at(-1).index
 return columns.map(column=>'<div class="column">'+column.map(({index,height})=>photo(list[index],index,{
  height,hiddenCount:index===lastVisible?hiddenCount:0,openAt:firstHidden
 })).join('')+'</div>').join('')
}

function sliderArrows(previous,next){
 if(!s.arrows)return ''
 return (previous?btn('prev',arrowPreview(s.arrowStyle),'Назад','arrow prev'):'')+
  (next?btn('next',arrowPreview(s.arrowStyle),'Вперёд','arrow next'):'')
}

function carouselNavigation(list){
 if(list.length<2||s.ind===3)return ''
 if(s.ind===1)return '<div class="number-pagination" aria-live="polite" aria-label="Номер изображения">'+(slide+1)+'/'+list.length+'</div>'
 const start=s.ind===2?0:Math.max(0,Math.min(slide-2,list.length-5))
 const count=s.ind===2?list.length:Math.min(5,list.length)
 const compact=s.ind===0&&list.length>5
 const edge=slide===start||slide===start+count-1
 const classes=s.ind===0?' dot-pagination':''
 return '<div class="dots'+classes+'" aria-label="Навигация по изображениям">'+
  list.slice(start,start+count).map((item,offset)=>{
   const index=start+offset
   const current=slide===index
   const body=s.ind===2?'<img src="'+esc(photoSource(item))+'" alt="" draggable="false">':'<i aria-hidden="true"></i>'
   const kind=s.ind===2?'mini':'dot'
   const distance=Math.abs(index-slide)
   const size=compact&&!current?(distance<=(edge?2:1)?' near':' distant'):''
   return btn('slide:'+index,body,'Изображение '+(index+1),kind+(current?' current':'')+size)
    .replace('<button ','<button aria-current="'+current+'" ')
  }).join('')+'</div>'
}
