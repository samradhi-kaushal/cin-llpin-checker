import {batch,csv,hasPartialData} from './checker.mjs'
const $=id=>document.getElementById(id)
const input=$('ids'), results=$('results'), pageSize=25
let rows=[], visible=[], page=0

function element(tag,text) {
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function gutter(){
  const first=Math.floor(input.scrollTop/28)
  $('nums').textContent=Array.from({length:9},(_,i)=>first+i+1).join('\n')
  $('nums').style.paddingTop=(16-input.scrollTop%28+28)+'px'
  $('nums').scrollTop=28
}
input.onscroll=gutter
function reset(){
  rows=visible=[]
  $('list').textContent=''
  $('filters').textContent=''
  $('error').textContent=''
  $('empty').hidden=false
  $('output').hidden=$('export').hidden=true
  const lines=input.value.split('\n').filter(line=>line.trim()).length
  $('count').textContent=lines?lines.toLocaleString('en-IN')+' identifier'+(lines===1?'':'s'):'One CIN or LLPIN per line'
  $('clear').hidden=!input.value
  $('sample').hidden=!!input.value
  gutter()
}
input.oninput=reset
$('clear').onclick=()=>{input.value='';reset();input.focus()}
$('sample').onclick=()=>{
  input.value=['L17110MH1973PLC019786','AAA-1234','U72900KA2020PTC123456','U62010DL2023OPC000012','L17110ZZ1973PLC019786'].join('\n')
  reset()
  $('run').focus()
}
$('help').onclick=()=>document.querySelector('dialog').showModal()
function card(r){
  const article=element('article',''), header=element('div','')
  header.className='bar'
  const status=element('b',r.valid?'Valid':'Invalid')
  if(!r.valid) status.className='bad'
  header.append(element('small','Line '+r.line),element('code',r.id.length>120?r.id.slice(0,120)+'…':r.id),status)
  article.append(header)
  for(const error of r.errors) article.append(element('p',error))
  for(const warning of r.warnings){
    const note=element('p','Warning: '+warning)
    note.className='warning'
    article.append(note)
  }
  if(r.suggestion){
    const hint=element('p',r.suggestion.text)
    hint.className='hint'
    article.append(hint)
  }
  if(r.duplicateOf) article.append(element('small','Duplicate of line '+r.duplicateOf))

  let container=article
  if(!r.valid){
    if(!hasPartialData(r)) return article
    container=element('details','')
    container.append(element('summary','Partial data · unverified'),
      element('small','This CIN failed validation. These fields come from the entered text only. Check the source record before use.'))
    article.append(container)
  }
  const fields=element('dl','')
  const data=r.valid
    ? {'Entity':r.entity,'Listing':r.listing??'N/A','State':r.state??'Not encoded',
       'Incorporated':r.year??'Not encoded','Company type':r.type??'N/A'}
    : {'Listing':r.listing,'State':r.state,'Year':r.year,'Company type':r.type,
       'Industry':r.activity,'Registration':r.registration}
  for(const [name,value] of Object.entries(data)){
    if(value===undefined) continue
    const field=element('div','')
    field.append(element('dt',name),element('dd',value))
    fields.append(field)
  }
  container.append(fields)
  return article
}
function render(){
  const start=page*pageSize
  $('list').textContent=''
  $('list').append(...visible.slice(start,start+pageSize).map(card))
  const pager=$('paging')
  pager.textContent=''
  if(visible.length<=pageSize) return
  function move(label,step,disabled){
    const button=element('button',label)
    button.disabled=disabled
    button.onclick=()=>{page+=step;render();results.focus();results.scrollIntoView()}
    return button
  }
  pager.append(move('Previous',-1,!page),element('span','Page '+(page+1)+' of '+Math.ceil(visible.length/pageSize)),
    move('Next',1,start+pageSize>=visible.length))
}
$('run').onclick=()=>{
  rows=batch(input.value)
  if(!rows.length){
    $('error').textContent='Enter at least one CIN or LLPIN to check.'
    input.focus()
    return
  }
  $('empty').hidden=true
  $('output').hidden=$('export').hidden=false
  $('filters').textContent=''
  const filters=[
    ['All',rows],['Valid',rows.filter(r=>r.valid)],['Invalid',rows.filter(r=>!r.valid)],
    ['Warnings',rows.filter(r=>r.warnings.length)],['Duplicates',rows.filter(r=>r.duplicateOf)]
  ]
  for(const [label,items] of filters){
    const button=element('button',label+' ('+items.length+')')
    button.disabled=!items.length
    button.onclick=()=>{
      for(const child of $('filters').children) child.setAttribute('aria-pressed',String(child===button))
      visible=items
      $('exportLabel').textContent = 'Export CSV · ' + label + ' (' + items.length + ')'
      page=0
      render()
    }
    $('filters').append(button)
  }
  $('filters').firstChild.click()
  results.focus({preventScroll:true})
  results.scrollIntoView({block:'start'})
}
input.onkeydown=e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('run').click()}
}
$('export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv(visible)],{type:'text/csv;charset=utf-8'}))
  a.download='identifier-results.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}