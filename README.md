# CIN & LLPIN Checker

[Open the checker](https://cin-llpin-checker-delta.vercel.app) · Independent FileSure take-home project

Paste one Indian company CIN or domestic LLPIN per line. Choose **Check identifiers** or press Ctrl/Command + Enter. Select Invalid to isolate mistakes. The export button shows the selected filter and matching row count. Export CSV includes every row in the selected filter across pages. Import registration and industry columns as text to preserve leading zeros in spreadsheets.

## Run and test

No dependencies, API keys, server logic or build step. Serve only the dist directory.

    python -m http.server 8000 --directory dist

Open http://localhost:8000. Run the tests with Node 20 or newer from the project root.

    node --test

## How it works

- dist/index.html and style.css provide the responsive form, guide and result area.
- dist/app.mjs tracks input changes, clears stale results and displays 25 records per page. It inserts pasted text with textContent. Only the visible page is rendered. The full input and parsed rows remain in browser memory, so very large pastes can still slow down the main thread.
- dist/checker.mjs handles parsing, batch checks and CSV serialization. The batch function skips blank lines, keeps original line numbers and preserves duplicates. It trims outer whitespace and uppercases ASCII letters. Internal spaces are errors. CSV fields are quoted and formula-like prefixes are escaped.
- dist/reference-data.mjs holds the location and company classification tables. Add an evidenced code there, document the source below and add a regression case. No parser change is needed for a new code of the same shape.
- tests/checker.test.mjs exercises valid and malformed inputs, date boundaries, code tables, CSV and a 10,000-row batch.

For L17110MH1973PLC019786 the parser reads L (listed), 17110 (industry), MH (Maharashtra), 1973 (year), PLC (public limited) and 019786 (registration). Each segment is checked separately so a single line can report multiple issues. AAA-1234 identifies an LLP. It does not carry a state or year.

## Scope and evidence

Valid means the identifier passed the supported structural, year and reference checks. An unfamiliar code fails these checks even if the identifier exists in MCA records. The checker does not query MCA, check whether industry or registration numbers were assigned, enforce historical combinations of codes or confirm current listing status. Years before 1850 and future years in India fail; 1850–1856 carry a warning. This is a project plausibility policy (Act XLIII of 1850 is cited as India's first company registration law), not an MCA rule. Only case and surrounding whitespace are normalised; other fixes are shown as suggestions. Historical identifiers, new codes and foreign LLP identifiers may need manual review. Verify records at [MCA](https://www.mca.gov.in/).

- [Annual Survey of Industries manual, section 3.3.3](https://delhiplanning.delhi.gov.in/sites/default/files/Planning/asi_instruction_manual_2015-16.pdf#page=24) for the CIN fields and ownership codes, including FLC and FTC.
- [CIN code tables](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/) and [LLPIN structure](https://www.inspex.in/what-is-llpin).
- Additional location evidence for [Pune](https://www.trimoorty.com/wp-content/uploads/2025/09/COI-2025.pdf#page=3) and [Ladakh](https://www.zaubacorp.com/companies-list/city-LEH/companytype-PTC/roc-ROC%20Jammu-company.html). The older Pune certificate illustrates the location code only. The checker expects a six-digit registration field.

## Reading the results

- Valid and Invalid partition the batch. Warnings and Duplicates are overlapping filters. Each repeat points to the first original line for that normalized string, including invalid entries.
- Invalid CINs show errors first. When the 21 positions are usable, expand **Partial data · unverified** to inspect only intact fields. Wrong lengths and internal whitespace suppress partial decoding. Matching segments do not authenticate any part of a record.
- CSV keeps the previous eleven columns in order and appends Original input, Warnings, Duplicate of line and Extraction. Identifier is normalized. For spreadsheet safety, a leading apostrophe protects formula-like input, including after whitespace. An invalid row with decoded fields is marked Partial - unverified.
- GOI, SGC and NPL alone do not establish public or private class. FTC and FLC describe the encoded classification only. They do not establish present ownership.

## Additional reference evidence

Preserve the supplied code without rewriting aliases or imposing transition dates. The working tables are not exhaustive. CG, LA, DH, and UK remain outside the supported list pending stronger evidence.

- [OD, government announcement](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2022344&lang=2&reg=48) and [OR, GRIDCO](https://greenenergyinvest.odisha.gov.in/wp-content/uploads/2025/12/CORRIGENDUM_1_Rengali-FSPV-1.pdf).
- [TG, MCA historical register](https://www.mca.gov.in/Ministry/pdf/AP_to_TG.pdf) and [TS, Softnautics tribunal order](https://nsearchives.nseindia.com/corporate/MOSCHIP_28032026111155_NCLT_order_intimation_to_Stock_Exchange_-_Certified_True_Copy.pdf#page=5).
- [UT, IGL Spirits information memorandum](https://nsearchives.nseindia.com/corporates/offerdocument/scheme/IM_IGLSPIRITS.pdf) and [UR, annual return](https://cdnbbsr.s3waas.gov.in/s303412aef4dcdee4f934f7bf599f89783/uploads/2025/05/202505051552373008.pdf#page=3).
- [TZ, MCA Coimbatore records](https://www.mca.gov.in/MCA21/dca/EES_Companies_List/List_of_companies_from_LTOQ.pdf).
- [Classification descriptions, ASI 2024–25 section 3.3.3.1](https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf#page=25). OPC is separately supported by the Companies Act 2013, section 3, and MCA records such as U74999DL2015OPC281353.

## 2026 location codes
S.O. 4850(E) creates the new Registrar offices but, in the copy reviewed, defines no CIN codes. State mappings below are inferred from office jurisdiction.

- DC (Delhi): [BSE filing, U72100DC2026PTC476416](https://www.bseindia.com/xml-data/corpfiling/AttachHis/4e5807a4-d6e6-480c-95e9-d7bf1a0d6800.pdf).
- UW (Uttar Pradesh): [BSE filing, U64990UW2026PTC261195](https://www.bseindia.com/xml-data/corpfiling/AttachLive/97e873af-587b-487e-aa74-f770080ef4c8.pdf).
- ME, MR, WR: directory records only. Accepted with a “Reference check pending” warning. Move to the supported list after an MCA lookup.

Filing text was read through search results; BSE blocked a direct download.

## Project records

The [ai-chats](ai-chats/) directory contains conversation transcripts and is excluded from the deployed site.

Run `node --test` to run all 60 tests. The export test uses simulated DOM controls. The optional `node tools/mutate.mjs` experiment edits mappings temporarily, so run it in a disposable copy.

### Multiple records on one line

Repeated identifiers on a single line count as separate occurrences. If another part of the line contains a digit or dash, the checker avoids suggesting a single extracted value. Separate records manually and rerun the check. Suggestions never change the pasted input.
