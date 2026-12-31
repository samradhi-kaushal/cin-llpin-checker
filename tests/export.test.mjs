import test from 'node:test'
import assert from 'node:assert/strict'

// Minimal DOM doubles exercise the real handlers without a browser dependency.
test('CSV label and exported rows follow the active filter across pages', async t=>{
  let download
  class Element {
    children=[]
    style={}
    set textContent(value){ this.text=value; this.children=[] }
    get textContent(){ return this.text }
    get firstChild(){ return this.children[0] }
    append(...items){ this.children.push(...items) }
    setAttribute(name,value){ this[name]=value }
    click(){ if(this.href) download=this.href; else this.onclick() }
    focus(){}
    scrollIntoView(){}
  }
  const nodes={}
  const get=id=>nodes[id]??=new Element()
  globalThis.document={getElementById:get,createElement:()=>new Element()}
  t.after(()=>{delete globalThis.document})
  await import('../dist/app.mjs')
  get('ids').value='AAA-1234\n'+'AAA1234\n'.repeat(30)
  get('run').click()
  assert.equal(get('exportLabel').textContent,'Export CSV · All (31)')
  get('filters').children[2].click()
  get('paging').children[2].click()
  assert.equal(get('list').children.length,5)
  assert.equal(get('exportLabel').textContent,'Export CSV · Invalid (30)')
  get('export').click()
  const lines=(await (await fetch(download)).text()).split('\r\n')
  assert.equal(lines.length,31)
  assert.ok(lines.slice(1).every((line,i)=>line.startsWith('"'+(i+2)+'","AAA1234"')))
  get('ids').oninput()
  assert.equal(get('export').hidden,true)
})
