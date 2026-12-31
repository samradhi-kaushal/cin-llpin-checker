const states = {
  AN:'Andaman and Nicobar Islands', AP:'Andhra Pradesh', AR:'Arunachal Pradesh',
  AS:'Assam', BR:'Bihar', CH:'Chandigarh', CT:'Chhattisgarh', DD:'Daman and Diu',
  DN:'Dadra and Nagar Haveli', DL:'Delhi', GA:'Goa', GJ:'Gujarat', HR:'Haryana',
  HP:'Himachal Pradesh', JK:'Jammu and Kashmir', JH:'Jharkhand', KA:'Karnataka',
  KL:'Kerala', LH:'Ladakh', LD:'Lakshadweep', MP:'Madhya Pradesh', MH:'Maharashtra',
  PN:'Maharashtra', MN:'Manipur', ML:'Meghalaya', MZ:'Mizoram', NL:'Nagaland',
  OR:'Odisha', PY:'Puducherry', PB:'Punjab', RJ:'Rajasthan', SK:'Sikkim',
  TN:'Tamil Nadu', TG:'Telangana', TR:'Tripura', UP:'Uttar Pradesh', UR:'Uttarakhand',
  WB:'West Bengal'
}
const types = {
  PLC:'Public limited', PTC:'Private limited', OPC:'One-person company',
  NPL:'Not-for-profit (Section 8)', GOI:'Union government company',
  SGC:'State government company', FTC:'Foreign-owned private company',
  FLC:'Foreign-owned public company', GAP:'Guarantee & association (public)',
  GAT:'Guarantee & association (private)', ULL:'Unlimited liability (public)',
  ULT:'Unlimited liability (private)'
}
export function indiaYear() {
  return Number(new Intl.DateTimeFormat('en-IN',{year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date()))
}

export function check(raw, maxYear = indiaYear()) {
  const id = raw.trim().replace(/[a-z]/g, c => c.toUpperCase())
  const errors = []
  const result = {id, errors, entity:'Unknown'}
  const size = id.length
  if (!size) errors.push('Enter a CIN or LLPIN.')
  else if (size > 21) errors.push('Too long ('+size+' characters). Use one 21-character CIN or 8-character LLPIN per line.')
  else if (/\s/.test(id)) errors.push('Remove spaces or tabs inside the identifier.')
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
    if (!/^[LU]/.test(id)) errors.push('Position 1 must be L (listed) or U (unlisted).')
    if (!/^\d{5}$/.test(activity)) errors.push('Industry code (2–6) must contain five digits.')
    if (!states[state]) errors.push('Unknown state code “'+state+'” at positions 7–8.')
    if (!/^\d{4}$/.test(year)) errors.push('Year (9–12) must contain four digits.')
    else if (+year<1850 || +year>maxYear) errors.push('Year '+year+' is outside the supported range 1850–'+maxYear+'.')
    if (!types[type]) errors.push('Unknown company type “'+type+'” at positions 13–15.')
    if (!/^\d{6}$/.test(registration)) errors.push('Registration number (16–21) must contain six digits.')
    if (!errors.length) Object.assign(result,{listing:id[0]==='L'?'Listed':'Unlisted',
      state:states[state],year,type:types[type],activity,registration})
  }
  result.valid = !errors.length
  return result
}

export function batch(text) {
  const year=indiaYear(), rows=[]
  text.split(/\r\n?|\n/).forEach((raw,i)=>{
    if(raw.trim()) rows.push({...check(raw,year),line:i+1})
  })
  return rows
}

export function csv(rows) {
  const quote = value => {
    const s=String(value??'')
    return '"' + (/^[=+@-]/.test(s)?"'":'') + s.replaceAll('"','""') + '"'
  }
  return ['Line,Identifier,Format,Entity,Listing,State,Year,Type,Industry,Registration,Errors',
    ...rows.map(r=>[r.line,r.id,r.valid?'Valid':'Invalid',r.entity,r.listing,r.state,r.year,
      r.type,r.activity,r.registration,r.errors.join(' ')].map(quote).join(','))].join('\r\n')
}
