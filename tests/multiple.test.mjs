import test from 'node:test'
import assert from 'node:assert/strict'
import {check} from '../dist/checker.mjs'

for(const raw of ['AAA-1234 AAA-1234','AAA-1234 BBB1234','BBB1234\tAAA-1234','AAA-1234,AAA-1234','L17110MH1973PLC019786 BBB-123X','AAA-1234 BBB-1234','AAA-1234 AAA-1234'.repeat(15)]){
  test('Keep all possible records: '+raw.slice(0,40),()=>{
    const row=check(raw)
    assert.equal(row.valid,false)
    assert.equal(row.raw,raw)
    assert.equal(row.suggestion?.value,undefined)
    assert.doesNotMatch(row.errors.join(' '),/Remove spaces or tabs/i)
    assert.match([row.errors,row.suggestion?.text].join(' '),/per line|separate line|own line/i)
  })
}
