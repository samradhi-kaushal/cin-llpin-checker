# CIN & LLPIN Checker

[Open the checker](https://cin-check-samradhi.greenaura64.chatgpt.site) · Independent FileSure take-home project

Paste one Indian company CIN or domestic LLPIN per line. Choose **Check identifiers** or press Ctrl/Command + Enter. Select Invalid to isolate mistakes. Export CSV includes every row in the selected filter across pages. Import registration and industry columns as text to preserve leading zeros in spreadsheets.

## Run and test

No dependencies, API keys, server logic or build step. Serve only the dist directory.

    python -m http.server 8000 --directory dist

Open http://localhost:8000. Run the tests with Node 20 or newer from the project root.

    node --test

## How it works

- dist/index.html and style.css provide the responsive form, guide and result area.
- dist/app.mjs tracks input changes, clears stale results and displays 25 records per page. It inserts pasted text with textContent. Only the visible page is rendered. The full input and parsed rows remain in browser memory, so very large pastes can still slow down the main thread.
- dist/checker.mjs contains the code tables and pure parsing and CSV functions. The batch function skips blank lines, keeps original line numbers and preserves duplicates. It trims outer whitespace and uppercases ASCII letters. Internal spaces are errors. CSV fields are quoted and formula-like prefixes are escaped.
- tests/checker.test.mjs exercises valid and malformed inputs, date boundaries, code tables, CSV and a 10,000-row batch.

For L17110MH1973PLC019786 the parser reads L (listed), 17110 (industry), MH (Maharashtra), 1973 (year), PLC (public limited) and 019786 (registration). Each segment is checked separately so a single line can report multiple issues. AAA-1234 identifies an LLP. It does not carry a state or year.

## Scope and evidence

Valid means the identifier fits the supported format. The checker does not query MCA, check whether industry or registration numbers were assigned, enforce historical combinations of codes or confirm current listing status. The year range of 1850 through the current Indian calendar year is a plausibility policy. Historical identifiers, new codes and foreign LLP identifiers may need manual review. Verify records at [MCA](https://www.mca.gov.in/).

- [Annual Survey of Industries manual, section 3.3.3](https://delhiplanning.delhi.gov.in/sites/default/files/Planning/asi_instruction_manual_2015-16.pdf#page=24) for the CIN fields and ownership codes, including FLC and FTC.
- [CIN code tables](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/) and [LLPIN structure](https://www.inspex.in/what-is-llpin).
- Additional location evidence for [Pune](https://www.trimoorty.com/wp-content/uploads/2025/09/COI-2025.pdf#page=3) and [Ladakh](https://www.zaubacorp.com/companies-list/city-LEH/companytype-PTC/roc-ROC%20Jammu-company.html). The older Pune certificate illustrates the location code only. The checker expects a six-digit registration field.

## Project records

The ai-chats directory is reserved for original Markdown exports. It is outside the public site directory.
