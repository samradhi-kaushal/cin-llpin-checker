// Supported CIN codes. See README for sources and scope. Keep aliases as separate keys.
export const states = {
  AN:'Andaman and Nicobar Islands', AP:'Andhra Pradesh', AR:'Arunachal Pradesh',
  AS:'Assam', BR:'Bihar', CH:'Chandigarh', CT:'Chhattisgarh', DD:'Daman and Diu',
  DN:'Dadra and Nagar Haveli', DL:'Delhi', DC:'Delhi', UW:'Uttar Pradesh', GA:'Goa', GJ:'Gujarat', HR:'Haryana',
  HP:'Himachal Pradesh', JK:'Jammu and Kashmir', JH:'Jharkhand', KA:'Karnataka',
  KL:'Kerala', LH:'Ladakh', LD:'Lakshadweep', MP:'Madhya Pradesh', MH:'Maharashtra',
  PN:'Maharashtra', MN:'Manipur', ML:'Meghalaya', MZ:'Mizoram', NL:'Nagaland',
  OD:'Odisha', OR:'Odisha', PY:'Puducherry', PB:'Punjab', RJ:'Rajasthan', SK:'Sikkim',
  TN:'Tamil Nadu', TG:'Telangana', TR:'Tripura', UP:'Uttar Pradesh', UR:'Uttarakhand',
  TS:'Telangana', UT:'Uttarakhand', TZ:'Tamil Nadu', WB:'West Bengal'
}
// Seen in company directories only. Accepted with a warning until checked on MCA.
export const pendingStates = {ME:'Maharashtra', MR:'Maharashtra', WR:'West Bengal'}
export const types = {
  PLC:'Public limited', PTC:'Private limited', OPC:'One Person Company',
  NPL:'Not-for-profit company', GOI:'Union government company',
  SGC:'State government company', FTC:'Private limited (foreign-linked)',
  FLC:'Public limited (foreign-linked)', GAP:'Guarantee & association (public)',
  GAT:'Guarantee & association (private)', ULL:'Unlimited liability (public)',
  ULT:'Unlimited liability (private)'
}
