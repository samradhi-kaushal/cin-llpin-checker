import test from 'node:test'
import assert from 'node:assert/strict'
import {batch,check,csv} from '../dist/checker.mjs'
const sample='L17110MH1973PLC019786'
test('all fields and leading zeroes',()=>assert.deepEqual(check(sample),{
  id:sample,entity:'Company',listing:'Listed',year:'1973',state:'Maharashtra',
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
  for(const year of [1849,1850,2026,2027]) assert.equal(check(sample.replace('1973',year),2026).valid,[1850,2026].includes(year))
})
test('unlisted, additional locations and classes',()=>{
  for(const [state,name] of [['PN','Maharashtra'],['LH','Ladakh'],['TG','Telangana'],['UR','Uttarakhand']]){
    for(const type of ['GOI','SGC','PLC','PTC','NPL','OPC','FTC','FLC','GAP','GAT','ULL','ULT']){
      const r=check('U12345'+state+'2020'+type+'000001')
      assert.equal(r.state,name)
      assert.equal(r.listing,'Unlisted')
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
