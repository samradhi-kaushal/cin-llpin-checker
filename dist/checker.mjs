import {states,pendingStates,types} from './reference-data.mjs'

// Project plausibility policy, not MCA rules.
const earliestYear = 1850 // first Indian company registration law
const earlyYearThreshold = 1857

export function indiaYear() {
  return Number(new Intl.DateTimeFormat('en-IN',{year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date()))
}

const upper = s => s.replace(/[a-z]/g, c => c.toUpperCase())

export function check(raw, maxYear = indiaYear()) {
  const result = validate(raw, maxYear)
  const changes = []
  if (raw !== raw.trim()) changes.push('Removed surrounding whitespace.')
  if (upper(raw) !== raw) changes.push('Changed letters to uppercase.')
  result.changes = changes
  if (!result.valid) {
    const suggestion = suggest(result.id, maxYear)
    if (suggestion) result.suggestion = suggestion
  }
  return result
}

// Proposes a value only if it would pass. Never changes the checked identifier.
function suggest(id, maxYear) {
  if (id.length > 200) return
  const passes = v => v !== id && validate(v, maxYear).valid
  const notes = []
  let v = id
  const fix = (label, next) => { if (next !== v) { v = next; notes.push(label) } }
  fix('remove invisible characters', v.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, ''))
  fix('use standard letters and digits', upper(v.normalize('NFKC'))
    .replace(/[АВЕКМНОРСТХ]/g, c => 'ABEKMHOPCTX'['АВЕКМНОРСТХ'.indexOf(c)]))
  fix('use a standard hyphen', v.replace(/[\u2010-\u2015\u2212]/g, '-'))
  fix('remove quotes or end punctuation', v.replace(/^=?["'“‘]+|["'”’,;.]+$/g, '').trim())
  const found = v.match(/(?<![A-Z0-9])(?:[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|[A-Z]{3}-\d{4})(?![A-Z0-9])/g) || []
  // Count occurrences, even when two identifiers are identical.
  const splitHint = {text:'Check the whole line for multiple records. Put each identifier on its own line.'}
  if (found.length > 1) return splitHint
  if (found.length && found[0] !== v) {
    // Only suggest extracting an ID beside a plain text label.
    // Even a malformed second identifier can contain digits.
    const rest = v.replace(found[0], '')
    if (/\p{N}|[-–—]/u.test(rest)) return splitHint
    fix('take the identifier out of the other text', found[0])
  }
  else fix('remove inner spaces', v.replace(/\s+/g, ''))
  fix('add the hyphen', v.replace(/^([A-Z]{3})(\d{4})$/, '$1-$2'))
  if (v.length === 21) {
    const digits = s => s.replace(/O/g, '0').replace(/I/g, '1')
    fix('use digits instead of the letters O or I',
      v[0] + digits(v.slice(1, 6)) + v.slice(6, 8) + digits(v.slice(8, 12)) + v.slice(12, 15) + digits(v.slice(15)))
  }
  if (passes(v)) return {value: v, text: 'Possible value: ' + v + ' (' + notes.join(', ') + '). Check your source, then edit the line and check again.'}
}

function validate(raw, maxYear) {
  const id = upper(raw.trim())
  const errors = []
  const result = {raw, id, errors, warnings:[], entity:'Unknown'}
  const size = id.length
  if (!size) errors.push('Enter a CIN or LLPIN.')
  else if (size > 21) errors.push('Too long ('+size+' characters). Use one 21-character CIN or 8-character LLPIN per line.')
  else if (/\s/.test(id)) errors.push('Spaces or tabs detected. Check for separate records first. Enter one identifier per line.')
  else if (size <= 12 && (id.includes('-') || size===8 || /^[A-Z]{3}\d/.test(id))) {
    result.entity = 'LLP'
    const dash = id.indexOf('-')
    const prefix = id.slice(0, dash < 0 ? 3 : dash)
    const suffix = id.slice(dash < 0 ? 3 : dash + 1)
    if (!/^[A-Z]{3}$/.test(prefix))
      errors.push('LLPIN prefix must contain exactly three letters A–Z. Found “' + prefix + '”.')
    if (dash < 0)
      errors.push('Use a standard hyphen (-) at position 4, as in AAA-1234.')
    else if (dash !== id.lastIndexOf('-'))
      errors.push('Use only one hyphen (-), at position 4.')
    else if (dash !== 3)
      errors.push('The hyphen belongs at position 4, after the three letters.')
    if (!/^\d{4}$/.test(suffix))
      errors.push('LLPIN suffix must contain exactly four digits. Found “' + suffix + '”.')
  } else if (size!==21) {
    errors.push('Found '+size+' characters. Expected a 21-character CIN or an LLPIN like AAA-1234.')
  } else {
    result.entity='Company'
    const activity=id.slice(1,6), state=id.slice(6,8), year=id.slice(8,12)
    const type=id.slice(12,15), registration=id.slice(15)
    if (/^[LU]/.test(id)) result.listing=id[0]==='L'?'Listed':'Unlisted'
    else errors.push('Position 1 must be L (listed) or U (unlisted).')

    if (/^\d{5}$/.test(activity)) result.activity=activity
    else errors.push('Industry code (2–6) must contain five digits.')

    if (!/^[A-Z]{2}$/.test(state)) errors.push('State code (7–8) must contain two letters A–Z.')
    else if (Object.prototype.hasOwnProperty.call(pendingStates,state)) {
      result.state = pendingStates[state]+' (unconfirmed)'
      result.warnings.push('Reference check pending: state code “'+state+'” is seen in company directories but not yet confirmed with MCA. Verify this identifier.')
    }
    else if (!Object.prototype.hasOwnProperty.call(states,state)) errors.push('State code “'+state+'” (7–8) is outside the supported list. Check with MCA.')
    else result.state=states[state]

    if (!/^\d{4}$/.test(year)) errors.push('Year (9–12) must contain four digits.')
    else if (year==='0000') errors.push('Year (9–12) cannot be 0000.')
    else if (+year<earliestYear) errors.push('Year '+year+' is before '+earliestYear+', the earliest this checker accepts. This is our plausibility limit, not an MCA rule.')
    else if (+year>maxYear) errors.push('Year '+year+' is after the current year in India ('+maxYear+').')
    else {
      result.year=year
      if (+year<earlyYearThreshold) result.warnings.push('Unusually early year ('+year+'). Check the source record.')
    }

    if (!/^[A-Z]{3}$/.test(type)) errors.push('Company type (13–15) must contain three letters A–Z.')
    else if (!Object.prototype.hasOwnProperty.call(types,type)) errors.push('Company type “'+type+'” (13–15) is outside the supported list. Check with MCA.')
    else result.type=types[type]

    if (/^\d{6}$/.test(registration)) result.registration=registration
    else errors.push('Registration number (16–21) must contain six digits.')
  }
  result.valid = !errors.length
  return result
}

// Only offer fields actually decoded from a fixed-length CIN.
export function hasPartialData(r) {
  return !r.valid && r.entity==='Company' &&
    Boolean(r.listing || r.activity || r.state || r.year || r.type || r.registration)
}

export function batch(text) {
  const year=indiaYear(), rows=[], firstLine=new Map()
  text.split(/\r\n?|\n/).forEach((raw,i)=>{
    if (!raw.trim()) return
    const row=check(raw,year)
    row.line=i+1
    if (firstLine.has(row.id)) row.duplicateOf=firstLine.get(row.id)
    else firstLine.set(row.id,row.line)
    rows.push(row)
  })
  return rows
}

export function csv(rows) {
  const quote = value => {
    const s=String(value??'')
    return '"' + (/^\s*[=+@-]/.test(s)?"'":'') + s.replace(/"/g,'""') + '"'
  }
  return ['Line,Identifier,Format,Entity,Listing,State,Year,Type,Industry,Registration,Errors,Original input,Warnings,Duplicate of line,Extraction,Changes made,Suggestion',
    ...rows.map(r=>[r.line,r.id,r.valid?'Valid':'Invalid',r.entity,r.listing,r.state,r.year,
      r.type,r.activity,r.registration,r.errors.join(' '),r.raw,r.warnings.join(' '),r.duplicateOf,
      hasPartialData(r)?'Partial - unverified':r.valid?'Format only':'',(r.changes||[]).join(' '),r.suggestion?.text].map(quote).join(','))].join('\r\n')
}
