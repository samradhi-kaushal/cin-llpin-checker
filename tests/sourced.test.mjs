// Expected values come from the named source, not from reference-data.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {check} from '../dist/checker.mjs'

// F: listed company's stock-exchange filing (BSE), read as search-result text.
// C: scanned certificate of incorporation. L: Bloomberg LEI record.
// R: taxcaller.com September 2026 list of MCA monthly data, state in its own column.
const PTC='Private limited', PLC='Public limited'
const records=[
  ['U64990UW2026PTC261195','Uttar Pradesh',PTC,'F Share India subsidiary; state inferred from S.O. 4850(E)'],
  ['U72100DC2026PTC476416','Delhi',PTC,'F Jeena Sikho subsidiary; state inferred from S.O. 4850(E)'],
  ['U66190DL2026PLC472748','Delhi',PLC,'F PTC India subsidiary'],
  ['U59110GJ2026PTC187943','Gujarat',PTC,'F Padam subsidiary'],
  ['U35200MP2026PTC087947','Madhya Pradesh',PTC,'F Dollex subsidiary'],
  ['U35100WB2026PTC288781','West Bengal',PTC,'F Purvah subsidiary'],
  ['U66309MH2026PTC471440','Maharashtra',PTC,'F Monarch subsidiary'],
  ['U25200TS2026PTC221997','Telangana',PTC,'F MIC Electronics subsidiary'],
  ['U74900BR2015PTC025390','Bihar',PTC,'C Inet Websource'],
  ['U45203WB2012SGC180687','West Bengal','State government company','L WB Highway Development Corporation'],
  ['U46497KL2026OPC106849','Kerala','One Person Company','R'],
  ['U88900JK2026NPL020056','Jammu and Kashmir','Not-for-profit company','R'],
  ['U62011HR2026PTC151270','Haryana',PTC,'R'],
  ['U47300UP2026PTC253320','Uttar Pradesh',PTC,'R'],
  ['U62090TN2026PTC198669','Tamil Nadu',PTC,'R'],
  ['U47640KA2026PTC229000','Karnataka',PTC,'R'],
  ['U62090RJ2026PTC118558','Rajasthan',PTC,'R'],
  ['U85499PB2026PTC068191','Punjab',PTC,'R April 2026 list'],
  ['U62099JH2026PTC027549','Jharkhand',PTC,'R March 2026 list'],
  ['U68100AP2026PTC125611','Andhra Pradesh',PTC,'R April 2026 list'],
]
for(const [id,state,type,source] of records) test('record '+id+' ('+source+')',()=>{
  const r=check(id,2026)
  assert.deepEqual([r.valid,r.state,r.type,r.year],[true,state,type,id.slice(8,12)])
  assert.deepEqual(r.warnings,[])
})

test('year policy boundaries (project plausibility limit)',()=>{
  for(const [year,valid,warnings] of [['0001',false,0],['1849',false,0],['1850',true,1],['1856',true,1],['1857',true,0],['2026',true,0],['2027',false,0]]){
    const r=check('L17110MH'+year+'PLC019786',2026)
    assert.deepEqual([r.valid,r.warnings.length],[valid,warnings],year)
  }
  assert.match(check('L17110MH1700PLC019786').errors[0],/not an MCA rule/)
})

test('pending codes keep a binary verdict and carry a reference warning',()=>{
  for(const [code,state] of [['ME','Maharashtra'],['MR','Maharashtra'],['WR','West Bengal']]){
    const r=check('U62011'+code+'2026PTC477614',2026)
    assert.equal(r.valid,true)
    assert.equal(r.state,state+' (unconfirmed)')
    assert.match(r.warnings[0],/^Reference check pending/)
  }
})

test('only case and surrounding whitespace are changed; other problems get a suggestion',()=>{
  const good='L17110MH1973PLC019786'
  assert.deepEqual([check(' '+good.toLowerCase()+'\t').valid,check(' aaa-1234').id],[true,'AAA-1234'])
  for(const [input,value] of [
    ['"'+good+'"',good],[good+',',good],[good+';',good],[good+'\u200b',good],
    ['L17110 MH 1973 PLC 019786',good],['Reliance Industries\t'+good,good],
    ['L1711OMH1973PLCO19786','L17110MH1973PLC019786'.replace('019786','019786')],
    ['L17110\u041cH1973PLC019786',good],['AAA\u20131234','AAA-1234'],['AAA1234','AAA-1234']]){
    const r=check(input)
    assert.equal(r.valid,false,input)
    assert.equal(r.id,input.trim().replace(/[a-z]/g,c=>c.toUpperCase()),'identifier must not be rewritten')
    assert.equal(r.suggestion?.value,value,input)
  }
  for(const input of [good+' AAA-1234','hello','<img src=x>','AAA-12345'])
    assert.equal(check(input).suggestion?.value,undefined,input)
})
