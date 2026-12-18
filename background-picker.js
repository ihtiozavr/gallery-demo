const backgroundPalette = [
  '', '#999999', '#e0564b', '#e59544', '#e5cb45', '#019919', '#27b5cf', '#326094', '#4c3294', '#943288',
  '#943253', '#ededed', '#ffe5e3', '#fff1e2', '#fffade', '#e3ffe8', '#e3faff', '#e3f1ff', '#ebe2ff', '#ffe3f9',
  '#ffe3ec'
]
const backgroundPicker = document.querySelector('#background-picker')
let backgroundTarget, backgroundDraft, backgroundAnchor, backgroundMode, backgroundExtra, backgroundFormat

function openBackgroundPicker(anchor, target='bg') {
  backgroundAnchor = anchor
  backgroundTarget = target
  const opacityKey=target.replace(/Color$/, 'Opacity')
  backgroundDraft = target==='bg' ? {...(s.background || {color:'',opacity:100,image:'',gradient:''})} : {color:s[target],opacity:Math.round((s[opacityKey]??1)*100),image:'',gradient:''}
  backgroundMode = backgroundDraft.image ? 'image' : 'color'
  backgroundExtra = backgroundDraft.gradient ? 'gradient' : ''
  backgroundFormat = 'HEX'
  renderBackgroundPicker()
  backgroundPicker.showPopover({source: anchor})
  placeBackgroundPicker()
}

function placeBackgroundPicker() {
  const box = backgroundAnchor.getBoundingClientRect()
  const zoom = scaleUI()
  const viewport = document.documentElement.clientWidth
  const pickerWidth = backgroundPicker.offsetWidth * zoom
  const pickerHeight = backgroundPicker.offsetHeight * zoom
  backgroundPicker.style.left = Math.max(8, Math.min(box.left, viewport - pickerWidth - 8)) / zoom + 'px'
  backgroundPicker.style.top = Math.max(8, Math.min(box.bottom + 4 * zoom, innerHeight - pickerHeight - 8)) / zoom + 'px'
}

function backgroundCss(draft) {
  if (draft.image) return 'center / cover no-repeat url("' + draft.image + '")'
  if (draft.gradient) return 'linear-gradient(90deg, ' + (draft.color || '#ffffff') + ', ' + draft.gradient + ')'
  if (!draft.color) return ''
  return draft.opacity === 100 ? draft.color : draft.color + Math.round(draft.opacity * 2.55).toString(16).padStart(2, '0')
}

function colorChannels(hex) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16))
}

function renderBackgroundPicker() {
  const iconButton = (action, glyph, label, cls = '') => '<button type="button" class="picker-command '+cls+'" data-picker="'+action+'" aria-label="'+label+'" title="'+label+'">'+glyph+'</button>'
  const tab = (mode, label) => '<button type="button" role="tab" data-picker="'+mode+'" aria-selected="'+(backgroundMode===mode)+'">'+label+'</button>'
  const swatches = backgroundPalette.map(color => '<button type="button" class="picker-swatch '+(color?'':'picker-none')+'" data-picker="sample" data-sample="'+color+'" style="--sample:'+(color||'#fff')+'" aria-label="'+(color||'Без цвета')+'" aria-pressed="false"></button>').join('')
  const isBackground=backgroundTarget==='bg'
  const hasOpacity=isBackground||/ShadowColor|shadowColor/.test(backgroundTarget)
  backgroundPicker.setAttribute('aria-label',isBackground?'Фон':'Цвет')
  backgroundPicker.innerHTML = '<header class="picker-header"><span>'+(isBackground?'Фон':'Цвет')+'</span>'+(isBackground?'<div class="picker-tabs" role="tablist" aria-label="Тип фона">'+tab('color','Цвет')+tab('image','Картинка')+'</div>':'')+'<div class="picker-commands">'+
    iconButton('sampleScreen','<i class="picker-pipette" aria-hidden="true"></i>','Пипетка')+
    iconButton('reset',icon('reset'),'Сбросить цвет','picker-reset')+
    iconButton('apply',icon('check'),'Применить цвет','picker-apply')+
    iconButton('close',icon('close'),'Закрыть выбор цвета')+'</div></header>'+
    (backgroundMode==='image'?'<div class="picker-secondary"><label>Картинка <input data-picker-field="image" type="file" accept="image/*"></label></div>':
    '<div class="picker-fields"><span class="picker-preview picker-none"></span><div class="picker-format"><select data-picker-field="format" aria-label="Формат цвета"><option>HEX</option><option>RGB</option></select>'+icon('down')+'</div>'+
    '<label class="picker-code"><span data-hex-prefix>#</span><input data-picker-field="code" aria-label="Код цвета" spellcheck="false"></label>'+
    '<label class="picker-opacity" '+(hasOpacity?'':'hidden')+'><input data-picker-field="opacity" aria-label="Непрозрачность" inputmode="numeric" maxlength="3"><span>%</span></label></div>'+
    '<div class="picker-palette"><div class="picker-swatches">'+swatches+'</div><footer><button type="button" data-picker="custom">Другой цвет</button>'+(isBackground?'<button type="button" data-picker="gradient">Градиент</button>':'')+'</footer>'+
    (backgroundExtra==='custom'?'<div class="picker-secondary">'+['Красный','Зелёный','Синий'].map((label,index)=>'<label>'+label+' <input type="range" min="0" max="255" data-picker-field="channel" data-channel="'+index+'"></label>').join('')+'</div>':
    backgroundExtra==='gradient'?'<div class="picker-secondary"><label>Второй цвет <input data-picker-field="gradient" aria-label="HEX второго цвета" maxlength="7" spellcheck="false" value="'+backgroundDraft.gradient+'"></label></div>':'')+'</div>')
  syncBackgroundFields()
}

function syncBackgroundFields(skip) {
  if(backgroundAnchor?.closest('#shadow-editor')){
    s[backgroundTarget]=backgroundDraft.color||defaults[backgroundTarget]
    s[backgroundTarget.replace(/Color$/, 'Opacity')]=backgroundDraft.opacity/100
    syncShadowColor();paint()
  }
  const field = name => backgroundPicker.querySelector('[data-picker-field="'+name+'"]')
  const color = backgroundDraft.color || '#ffffff'
  if (field('code')) {
    field('format').value = backgroundFormat
    backgroundPicker.querySelector('[data-hex-prefix]').hidden = backgroundFormat==='RGB'
    field('code').maxLength = backgroundFormat==='HEX'?6:13
    if (skip!==field('code')) field('code').value = backgroundFormat==='HEX'?color.slice(1).toUpperCase():colorChannels(color).join(', ')
    field('code').classList.toggle('is-empty',!backgroundDraft.color)
    if (skip!==field('opacity')) field('opacity').value = backgroundDraft.opacity
    const preview = backgroundPicker.querySelector('.picker-preview')
    preview.classList.toggle('picker-none',!backgroundDraft.color && !backgroundDraft.gradient)
    preview.style.backgroundColor = backgroundDraft.color ? backgroundCss({...backgroundDraft,gradient:''}) : ''
    preview.style.backgroundImage = backgroundDraft.gradient ? backgroundCss(backgroundDraft) : ''
    backgroundPicker.querySelectorAll('[data-sample]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sample===backgroundDraft.color)))
    backgroundPicker.querySelectorAll('[data-channel]').forEach(input=>input.value=colorChannels(color)[input.dataset.channel])
  }
  backgroundPicker.querySelector('[data-picker="reset"]').disabled = !backgroundDraft.color && !backgroundDraft.image && !backgroundDraft.gradient && backgroundDraft.opacity===100
}

backgroundPicker.addEventListener('click', async event => {
  const control = event.target.closest('[data-picker]')
  if (!control) return
  switch (control.dataset.picker) {
    case 'close': backgroundPicker.hidePopover(); return
    case 'apply': {
      const target=backgroundTarget
      const anchor=backgroundAnchor
      if(target==='bg'){
        s.background={...backgroundDraft}
        s.bg=backgroundCss(backgroundDraft)
      }else{
        s[target]=backgroundDraft.color||defaults[target]
        const opacityKey=target.replace(/Color$/, 'Opacity')
        if(opacityKey in s)s[opacityKey]=backgroundDraft.opacity/100
      }
      backgroundPicker.hidePopover()
      if(anchor.closest('#shadow-editor'))syncShadowColor()
      if(anchor.isConnected){
        if(target==='bg') anchor.closest('.line').outerHTML=backgroundSetting()
        else anchor.style.setProperty('--swatch',s[target])
      }
      paint()
      const focus=target==='bg'?panel.querySelector('[data-a="background"]'):anchor
      focus?.focus({preventScroll:true})
      return
    }
    case 'color':
      backgroundMode = 'color'
      backgroundDraft.image = ''
      break
    case 'image':
      backgroundMode = 'image'
      break
    case 'sample':
      backgroundDraft.color = control.dataset.sample
      backgroundDraft.image = ''
      if (!backgroundDraft.color) backgroundDraft.gradient = ''
      syncBackgroundFields()
      return
    case 'reset':
      backgroundDraft = {color:'',opacity:100,image:'',gradient:''}
      backgroundExtra = ''
      break
    case 'custom':
      backgroundExtra = backgroundExtra==='custom'?'':'custom'
      break
    case 'gradient':
      backgroundExtra = backgroundExtra==='gradient'?'':'gradient'
      backgroundDraft.gradient = backgroundExtra ? backgroundDraft.gradient || '#ffffff' : ''
      break
    case 'sampleScreen':
      if (!window.EyeDropper) {
        backgroundExtra = 'custom'
        break
      }
      try {
        const {sRGBHex} = await new EyeDropper().open()
        if (backgroundPicker.matches(':popover-open')) {
          backgroundDraft.color = sRGBHex.toLowerCase()
          backgroundDraft.image = ''
          syncBackgroundFields()
        }
      } catch { /* The browser closes the eyedropper when the user cancels. */ }
      return
  }
  const action = control.dataset.picker
  renderBackgroundPicker()
  placeBackgroundPicker()
  backgroundPicker.querySelector('[data-picker="'+action+'"]')?.focus()
})

backgroundPicker.addEventListener('input', event => {
  const field = event.target
  switch (field.dataset.pickerField) {
    case 'code': {
      const value = field.value.trim()
      if (backgroundFormat==='HEX' && /^[a-f\d]{6}$/i.test(value)) backgroundDraft.color='#'+value.toLowerCase()
      else if (backgroundFormat==='RGB' && /^\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}$/.test(value) && value.split(',').every(n=>Number(n)<=255))
        backgroundDraft.color='#'+value.split(',').map(n=>Number(n).toString(16).padStart(2,'0')).join('')
      else return
      break
    }
    case 'opacity':
      if (!/^\d{1,3}$/.test(field.value) || Number(field.value)>100) return
      backgroundDraft.opacity=Number(field.value)
      break
    case 'channel': {
      const channels=colorChannels(backgroundDraft.color || '#ffffff')
      channels[field.dataset.channel]=Number(field.value)
      backgroundDraft.color='#'+channels.map(n=>n.toString(16).padStart(2,'0')).join('')
      break
    }
    case 'gradient':
      if (!/^#?[a-f\d]{6}$/i.test(field.value)) return
      backgroundDraft.gradient='#'+field.value.replace('#','').toLowerCase()
      break
    default: return
  }
  syncBackgroundFields(field)
})

backgroundPicker.addEventListener('change', event => {
  const field=event.target
  if (field.dataset.pickerField==='format') backgroundFormat=field.value
  if (field.dataset.pickerField==='image' && field.files[0]?.type.startsWith('image/'))
    backgroundDraft.image=URL.createObjectURL(field.files[0])
  syncBackgroundFields()
})

window.addEventListener('resize', () => {
  if (backgroundPicker.matches(':popover-open')) placeBackgroundPicker()
})
