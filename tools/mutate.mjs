// Run from the project root: node tools/mutate.mjs
// Plants one error at a time, runs the tests, restores the file.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {spawnSync} from 'node:child_process'
const survived = (file, next) => {
  const original = read(file,'utf8')
  if (next === original) return null
  try { write(file,next); return spawnSync(process.execPath,['--test']).status === 0 }
  finally { write(file,original) }
}
const data='dist/reference-data.mjs', text=read(data,'utf8')
const codes=[...text.matchAll(/\b([A-Z]{2,3}):'/g)].map(m=>m[1])
for (const [mode,value] of [['delete',()=>''],['wrong label',c=>c+":'WRONG',"]]) {
  const left=codes.filter(c=>survived(data,text.replace(new RegExp('\\b'+c+":'[^']*',?"),value(c))))
  console.log(mode+': '+left.length+' of '+codes.length+' survived: '+left.join(' '))
}
const logic='dist/checker.mjs'
for (const [name,a,b] of [
  ['year floor off by one','+year<earliestYear','+year<=earliestYear'],
  ['warning limit off by one','+year<earlyYearThreshold','+year<=earlyYearThreshold'],
  ['current year rejected','+year>maxYear','+year>=maxYear'],
  ['listing swapped',"==='L'?'Listed':'Unlisted'","==='L'?'Unlisted':'Listed'"],
  ['LLPIN suffix any length','/^\\d{4}$/.test(suffix)','/^\\d+$/.test(suffix)'],
  ['CIN registration any length','/^\\d{6}$/.test(registration)','/^\\d+$/.test(registration)'],
  ['duplicates never flagged','row.duplicateOf=firstLine.get(row.id)','void 0'],
  ['CSV formula guard removed','/^\\s*[=+@-]/','/^$x/'],
  ['suggestion not validated',"v !== id && validate(v, maxYear).valid",'v !== id'],
  ['long-line cap removed','if (id.length > 200) return','']]) {
  const src=read(logic,'utf8'); const s=survived(logic,src.replace(a,b))
  console.log((s===null?'NOT APPLIED ':s?'SURVIVED ':'killed ')+name)
}
