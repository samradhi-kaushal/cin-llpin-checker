import test from 'node:test'
import assert from 'node:assert/strict'
import {batch,check,csv} from '../dist/checker.mjs'
const sample='L17110MH1973PLC019786'
test('all fields and leading zeroes',()=>assert.deepEqual(check(sample),{
  raw:sample,warnings:[],changes:[],id:sample,entity:'Company',listing:'Listed',year:'1973',state:'Maharashtra',
  type:'Public limited',activity:'17110',registration:'019786',valid:true,errors:[]
}))
test('LLPIN has no company fields',()=>{
  const result=check(' aaa-1234 ')
  assert.equal(result.entity,'LLP')
  assert.ok(result.valid && !result.year && !result.state && !result.listing)
})
test('multiple errors together',()=>assert.equal(check('X1Z110ZZ20O3XYZ01978A').errors.length,6))
test('common typos and malformed input',()=>{
  for(const value of ['', 'AAA1234','AB-1234','ABC-123','ABC-12345','AAA–1234','A1A-1234',
    'AAB-12O4','AAA-1234-','A A-1234','ABß-1234',sample+'0',sample.slice(1),sample.repeat(2000)])
    assert.equal(check(value).valid,false,value)
})
test('year policy',()=>{
  for(const year of ["0000","0001",1849,1850,1856,1857,2026,2027]) assert.equal(check(sample.replace('1973',year),2026).valid,+year>=1850 && year!==2027)
})
test('unlisted, additional locations and classes',()=>{
  for(const [state,name] of [['PN','Maharashtra'],['LH','Ladakh'],['TG','Telangana'],['UR','Uttarakhand']]){
    for(const type of ['GOI','SGC','PLC','PTC','NPL','OPC','FTC','FLC','GAP','GAT','ULL','ULT']){
      const r=check('U12345'+state+'2020'+type+'000001')
      assert.equal(r.state,name)
      assert.equal(r.listing,'Unlisted')
      assert.ok(r.valid && r.type,type)
    }
  }
})
test('line mapping, duplicates and blanks',()=>{
  const rows=batch(' aaa-1234\r\n\r\nAAA-1234\n ')
  assert.deepEqual(rows.map(r=>r.line),[1,3])
  assert.equal(rows[0].id,rows[1].id)
})
test('10,000 rows',()=>assert.equal(batch((sample+'\n').repeat(10000)).filter(r=>r.valid).length,10000))
test('escape CSV formulas and quotes',()=>assert.ok(csv(batch('=1+"2"')).includes(`"'=1+""2"""`)))

test('LLPIN corrections identify each malformed segment',()=>{
  const errors = id => check(id).errors.join(' ')
  assert.match(errors('ABCD-1234'), /three letters.*ABCD/)
  assert.doesNotMatch(errors('ABCD-1234'), /Insert/)
  assert.match(errors('ABC12345'), /hyphen.*four digits.*12345/)
  assert.match(errors('ABC--1234'), /only one hyphen/)
  assert.match(errors('ABC-12X4'), /four digits.*12X4/)
  assert.equal(check('ABC1234').errors.length, 1)
  assert.ok(check('ABC-1234').valid)
})

for (const [id,state] of [
  ['U23935OD2024GOI045884','Odisha'], ['U40109OR1995SGC003960','Odisha'],
  ['U24201TS2025PLC203148','Telangana'], ['U45200TG1934PLC000081','Telangana'],
  ['U11011UT2024PLC018229','Uttarakhand'], ['U40109UR2001SGC025867','Uttarakhand'],
  ['U34300TZ1984PTC001458','Tamil Nadu'], ['U12345TN2020PTC000001','Tamil Nadu'],
  ['U24233PN2003PTC017563','Maharashtra']
]) test('location '+id.slice(6,8),()=>{
  const row=check(id)
  assert.equal(row.state,state)
  assert.ok(row.valid)
  assert.equal(row.id,id)
})

test('malformed codes fail structure before lookup',()=>{
  const r=check('U72900K12020P1C123456')
  assert.equal(r.valid,false)
  assert.match(r.errors[0],/two letters/i)
  assert.match(r.errors[1],/three letters/i)
})
test('unsupported codes identify the reference limitation',()=>{
  for(const code of ['ZZ','CG','LA','DH','UK']){
    const r=check('U72900'+code+'2020XYZ123456')
    assert.equal(r.valid,false)
    assert.equal(r.errors.length,2)
    assert.match(r.errors[0],new RegExp(code+'.*supported','i'))
    assert.match(r.errors[1],/XYZ.*supported/i)
    assert.equal(r.state,undefined)
    assert.equal(r.type,undefined)
  }
})
test('early years warn independently of hard errors',()=>{
  for(const year of ['0000','0001','1850','1856','1857','2026','2027']){
    for(const suffix of ['123456','12345A']){
      const r=check('U72900KA'+year+'PTC'+suffix,2026)
      assert.equal(r.warnings.length,+ (+year>=1850 && +year<1857))
      assert.equal(r.valid,suffix==='123456' && +year>=1850 && +year<=2026)
    }
  }
})
test('one damaged segment leaves only other fields decoded',()=>{
  const good=check(sample)
  for(const [key,start,bad] of [['listing',0,'X'],['activity',1,'x'],['state',6,'K1'],
    ['year',8,'0000'],['type',12,'XYZ'],['registration',20,'A']]){
    const r=check(sample.slice(0,start)+bad+sample.slice(start+bad.length))
    assert.equal(r.valid,false)
    for(const field of ['listing','activity','state','year','type','registration'])
      assert.equal(r[field],field===key?undefined:good[field],field)
  }
})
test('no partial decoding when positions are unreliable',()=>{
  for(const id of [sample.slice(1),sample+'0',sample.replace('M',' '),'ABC-123']){
    const r=check(id)
    assert.ok(!r.valid && !r.year && !r.state && !r.listing && !r.type && !r.registration)
  }
})
test('original input and normalized duplicates include invalid lines',()=>{
  const rows=batch(' abc-1234 \r\n\nABC-1234\nxyz\nXYZ\nabc-1234')
  assert.equal(rows[0].raw,' abc-1234 ')
  assert.deepEqual(rows.map(r=>r.duplicateOf),[undefined,1,undefined,4,1])
  assert.deepEqual(rows.map(r=>r.valid),[true,true,false,false,true])
})
test('duplicate, warning and invalid can overlap without changing counts',()=>{
  const id='U72900KA1850PTC12345A'
  const rows=batch(id+'\n'+id+'\n'+id.replace('KA','TN'))
  assert.deepEqual(rows.map(r=>r.duplicateOf),[undefined,1,undefined])
  assert.ok(rows.every(r=>!r.valid && r.warnings.length===1 && r.errors.length===1))
})
test('classification labels avoid unsupported ownership and section claims',()=>{
  for(const [code,label] of [['NPL','Not-for-profit company'],['OPC','One Person Company'],
    ['FTC','Private limited (foreign-linked)'],['FLC','Public limited (foreign-linked)']])
    assert.equal(check(sample.replace('PLC',code)).type,label)
})
test('CSV keeps original columns, flags and partial disclosure',()=>{
  const raw=' u72900ka1850ptc12345a '
  const rows=batch(raw+'\n'+raw)
  const [header,line]=csv(rows.slice(1)).split('\r\n')
  assert.ok(header.endsWith(',Original input,Warnings,Duplicate of line,Extraction,Changes made,Suggestion'))
  assert.ok(line.includes('"Invalid"') && line.includes('"Karnataka"'))
  assert.ok(line.includes('"'+raw+'"') && line.includes(rows[1].warnings[0]))
  assert.match(line,/"1","Partial.*unverified/i)
})
test('CSV protects raw formula prefixes even after whitespace',()=>{
  for (const prefix of ['=','+','-','@']){
    const raw=' \t'+prefix+'1,"a"'
    assert.ok(csv(batch(raw)).includes('"'+"'"+' \t'+prefix+'1,""a"""'))
  }
})
