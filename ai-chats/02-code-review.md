# Code review

## 1 · You

~~~~~~text
I'm working on a take-home assignment for FileSure to build
a bulk CIN and LLPIN checker for Indian companies and LLPs.

I've already completed the research and architecture discussion
and implemented an initial working version. I'm attaching the
project handover document containing our original decisions.

Repository:
https://github.com/samradhi-kaushal/cin-llpin-checker

Live application:
https://cin-llpin-checker-delta.vercel.app/

I want you to act as a senior frontend engineer and review
the implementation against our original architecture and the
company's requirements.

Before making any changes:

1. Understand the existing codebase and explain how the
   different modules interact.
2. Compare the implementation with the handover document.
3. Identify any deviations from the original decisions and
   explain whether they are justified.
4. Review the separation of concerns, validation logic,
   maintainability and scalability.
5. Evaluate the user experience from the perspective of a CA,
   lawyer or business owner working with hundreds of records.

Don't assume that our original decisions or existing code are
necessarily correct. Challenge them wherever appropriate.

I want to work incrementally and understand the reasoning
behind important decisions rather than blindly accepting
generated code.

For now, don't modify any files or generate a rewritten
application. First give me your understanding of the current
implementation, its strengths, weaknesses and recommended
priorities. We'll discuss them before proceeding.
~~~~~~

## ChatGPT

~~~~~~text
Senior frontend engineering review — FileSure CIN & LLPIN Checker

I've reviewed your GitHub repository, inspected the source code, tested the live application and compared it with 
FileSure-V1-Handover.md
.

I also tested the deployed application with malformed identifiers, historical years, alternative state codes, duplicates and a batch of 500 synthetic records.

No files have been modified, and no implementation changes have been made.

One limitation is that FileSure's original careers page requires your application-specific email link. I've used the company requirements you previously shared alongside the handover document. I have distinguished those requirements from additional features we planned ourselves.

1. Executive assessment

My overall assessment is that the application has a solid architectural foundation, but the implementation has simplified several important decisions from the research phase.

The biggest concern is validation correctness, followed by the usability of bulk results.

You have already made several sensible engineering decisions.

Browser-only processing.
Dependency-free architecture.
Independent validation functions.
Segmented CIN validation.
Pagination.
CSV export.
Preservation of original line numbers.
Automated regression tests.
Clear separation between format checking and MCA verification.

However, some of the most valuable decisions from the handover are missing in the deployed version.

Area	Assessment	Priority
Technology stack	Strong	Keep
Overall architecture	Good foundation	Medium
CIN validation	Important correctness gaps	Critical
LLPIN validation	Good, with some diagnostic gaps	Medium
Reference data	Incomplete against handover	Critical
Error handling	Useful but overly restrictive	High
Duplicate management	Incomplete	High
Bulk processing	Good foundation	Medium
User experience	Clean but inefficient for large batches	High
CSV export	Functional but incomplete	High
Testing	Good starting point	High
Maintainability	Reasonable at current scale	Medium
Scalability	Suitable for intended workload	Low

I would keep the existing technology stack and improve the implementation incrementally. A framework migration or complete rewrite would introduce unnecessary work at this stage.

2. Understanding the existing codebase

The current repository has a compact structure.

File	Responsibility
dist/index.html	Application structure, input controls, results container and format guide
dist/style.css	Styling and responsive presentation
dist/app.mjs	Application state, event handling, rendering, filtering, pagination and downloads
dist/checker.mjs	Reference mappings, normalization, validation, batch processing and CSV serialization
tests/checker.test.mjs	Automated tests for validation and batch behaviour
README.md	Usage, architecture, sources and limitations
ai-chats/	Assignment-related AI conversation records

The repository documents a dependency-free application that runs entirely in the browser. 
GitHub

2.1 How the modules interact

There are effectively two main JavaScript layers.

Layer 1 — Validation engine

checker.mjs

This contains the domain logic. It understands what a CIN or LLPIN is and how it should be processed.

Layer 2 — Application controller and presentation

app.mjs

This handles user interaction and decides how validation results appear on screen.

This separation is one of the strongest aspects of your implementation.

For instance, the validation engine can be tested in Node.js without opening a browser. You could also reuse it in another interface later.

3. Detailed walkthrough of the validation engine
3.1 Reference data

At the beginning of checker.mjs, you maintain two lookup objects.

states
types

These map identifier segments to human-readable descriptions.

For example:

Code	Meaning
MH	Maharashtra
KA	Karnataka
TG	Telangana
PTC	Private limited
PLC	Public limited
OPC	One-person company
What is good

Using direct lookups is appropriate here.

The mappings are small, deterministic and rarely change. Introducing a database would provide little benefit.

What concerns me

The mapping tables live inside the validation module, and the current mappings differ from the handover.

There is also no clear distinction between:

Primary codes.
Alternative codes.
Historical codes.
Unverified codes.

These categories have different levels of supporting evidence, even if they currently receive the same validation outcome.

I would eventually separate reference data from validation behaviour.

3.2 indiaYear()

This function determines the current year using the Asia/Kolkata timezone.

This is a thoughtful implementation detail.

Consider a user in another country checking Indian corporate identifiers around midnight on New Year's Eve. Their local calendar year might differ from India's.

Using Indian time makes the validation consistent with the intended domain.

Another good decision is that batch() calculates the year once and passes it to individual checks.

Recommendation — Keep this implementation.

3.3 check()

This is the core validation function.

Its current responsibilities include:

Removing surrounding whitespace.
Converting lowercase ASCII letters to uppercase.
Detecting empty or oversized identifiers.
Rejecting internal whitespace.
Identifying likely LLPINs.
Checking CIN length and segments.
Collecting errors.
Determining validity.
Returning extracted information.

For example, consider:

L17110MH1973PLC019786

The function breaks it into:

Position	Value	Interpretation
1	L	Listed
2–6	17110	Industry code
7–8	MH	Maharashtra
9–12	1973	Incorporation year
13–15	PLC	Public limited
16–21	019786	Registration number
Why segmented validation is a good decision

A single large regular expression could tell you whether the entire identifier matches a pattern.

However, FileSure explicitly expects users to understand what is wrong with an invalid identifier.

Consider:

X72A00ZZ20ABXYZ12345A

Multiple fields are incorrect.

Segmented validation allows the application to independently identify problems with listing, industry, state, year, company type and registration.

That is much more useful to a CA correcting a spreadsheet.

Where the function becomes problematic

check() currently handles candidate detection, structural validation, reference lookups, business policy and result construction together.

It is still manageable at its current size. Adding warnings, historical mappings and more detailed diagnostics will make the function increasingly difficult to reason about.

This is where I would introduce clearer internal boundaries.

3.4 batch()

This function:

Splits the input into lines.
Ignores blank lines.
Preserves original line numbers.
Calls check() for each nonblank identifier.
Returns an array of results.

For example:

The resulting line references are 1, 3 and 4.

This is correct and important.

A professional working with spreadsheet data needs to know which original record requires correction. Renumbering after removing blank lines would introduce confusion.

However, batch() currently lacks two planned responsibilities.

Retaining the original unmodified identifier.
Detecting duplicate occurrences.

I consider both significant omissions.

3.5 csv()

This function converts result objects into CSV.

The current export includes:

Line number.
Identifier.
Format validity.
Entity.
Listing.
State.
Year.
Company type.
Industry.
Registration.
Errors.

The implementation also handles quoted values and common spreadsheet formula prefixes.

These are good defensive engineering decisions.

However, the export is limited by the information available in the result object. Since the engine discards original input and partial decoded fields, CSV cannot recover them later.

That illustrates an important architectural principle:

The quality of downstream features depends on the quality of the underlying result model.

4. Comparison against the original handover

This is where I found the largest discrepancies.

4.1 Architecture and technology
Original decision	Current implementation	Verdict
Vanilla JavaScript	Implemented	✅ Aligned
ES modules	Implemented	✅ Aligned
Frontend-only architecture	Implemented	✅ Aligned
No database	Implemented	✅ Aligned
In-memory processing	Implemented	✅ Aligned
DOM-independent validation	Implemented	✅ Aligned
Static reference data	Implemented	✅ Aligned
Separate reference-data responsibility	Embedded in checker	🟡 Partial
Separate CSV responsibility	Embedded in checker	🟡 Partial
Modular UI responsibilities	Combined in app.mjs	🟡 Partial
Standalone offline HTML	Not present in inspected repository	🟡 Pending
Public deployment	Vercel	✅ Aligned

The handover's folder structure was illustrative. I would not penalize the implementation simply because it uses fewer files.

The relevant question is whether responsibilities remain understandable and independently testable.

Currently, they mostly do.

4.2 Validation behaviour
Original decision	Current behaviour	Verdict
Normalize lowercase letters	Yes	✅
Trim surrounding spaces	Yes	✅
Reject internal spaces	Yes	✅
Preserve leading zeros	Yes, within parser	✅
Preserve original input	Normalized value retained only	❌
Preserve original line numbers	Yes	✅
Ignore blank lines	Yes	✅
Collect multiple CIN errors	Yes	✅
Unknown state produces warning	Invalid	❌
Unknown classification produces warning	Invalid	❌
Historical year produces warning	Hard cutoff at 1850	❌
Reject future year	Yes	✅
Reject year 0000	Yes	✅
Accept alternative state codes	Incomplete	❌
Preserve reliable partial information	Discarded for invalid CINs	❌
Detect duplicate occurrences	Duplicates retained without flags	❌
Three validation statuses	Two statuses	❌
Separate warnings from errors	Missing	❌

These are substantive deviations because they affect what users are told about their data.

4.3 User interface
Original decision	Current behaviour	Verdict
Multiline input	Available	✅
Sample identifiers	Available	✅
Clear button	Available	✅
Format reference	Available	✅
Input line numbers	Available	✅
Total count	Available through All	✅
Valid and invalid filters	Available	✅
Warning filter	Missing	❌
Duplicate filter	Missing	❌
Detailed decoded information	Limited	🟡
50 records per page	25 records	🟡
Export filtered results	Implemented	✅
Clear stale results on edit	Implemented	✅
Excessive input feedback	Limited	🟡
Format-only disclaimer	Available	✅

The live application already communicates its purpose and explains the difference between format checking and registration verification. 
FileSure concept

5. Critical validation findings

These findings deserve attention before visual redesign.

Finding 1 — Alternative state codes are rejected

Severity — Critical

I tested three identifiers taken directly from the handover against the deployed application.

Identifier	Handover expectation	Actual live result
U24201TS2025PLC203148	Valid, Telangana	❌ Unknown state TS
U23935OD2024GOI045884	Valid, Odisha	❌ Unknown state OD
U11011UT2024PLC018229	Valid, Uttarakhand	❌ Unknown state UT

The handover explicitly supported these pairs.

State	Planned codes	Current support
Odisha	OR, OD	OR
Telangana	TG, TS	TG
Uttarakhand	UR, UT	UR
Why this matters

Suppose a CA pastes 500 company identifiers collected from different incorporation periods.

If the application rejects supported alternative codes, the CA may spend time investigating records that should have passed the agreed checks.

This undermines trust in the entire application.

Recommendation

Restore evidence-backed alternative mappings and retain the exact original code in results.

I would also review the current PN mapping for Maharashtra separately. It is an addition beyond the handover, and the README provides historical Pune evidence. That makes it a potentially justified extension, subject to confirming its intended scope.

I have verified the implementation discrepancy here. I have not independently re-established the complete official MCA codebook during this review.

Finding 2 — Unknown codes are treated as definitive errors

Severity — High

Test input:

U72900ZZ2020XYZ123456

The deployed application returns:

Invalid.
Unknown state code ZZ.
Unknown company type XYZ.

The original handover expected a structurally valid identifier with two warnings.

The underlying problem

The implementation assumes that its lookup tables contain every permissible code.

That assumption requires stronger evidence than we currently have.

There is an important difference between the following inputs.

Input segment	Problem	Suggested treatment
K1	State contains a digit	Hard error
ZZ	Structurally correct but unmapped state	Warning
P1C	Classification contains a digit	Hard error
XYZ	Structurally correct but unmapped classification	Warning

Currently, a malformed code and an unfamiliar code go through the same lookup-based rejection.

Challenging our original decision

I agree with separating unknown codes from structural errors. However, I would reconsider displaying an unfamiliar identifier as simply Valid with warnings.

A lawyer or business owner could interpret that as confirmation that the identifier is legitimate.

I would consider a more explicit presentation.

Display status	Meaning
Valid	All supported format and reference checks passed
Valid with warnings	Structure passed, but some information requires review
Invalid	At least one mandatory structural or plausibility check failed

Because FileSure asks for valid/invalid output, the underlying result should also retain a clear binary format verdict alongside the review status.

That would satisfy the assignment while communicating uncertainty honestly.

Finding 3 — The year policy is arbitrary

Severity — High

The current implementation rejects years before 1850.

The handover proposed:

Reject 0000.
Reject future years.
Warn on unusually early nonzero years, provisionally before 1857.

I verified the following behaviour.

Year	Current behaviour	Handover behaviour
0000	Invalid	Invalid
1849	Invalid	Warning
1850	Valid	Warning
1862	Valid	Valid
2026	Valid	Valid
2027	Invalid	Invalid

The current tests explicitly enforce the 1850 cutoff.

That means this deviation exists in both production logic and automated tests.

My recommendation

Remove unsupported historical hard cutoffs.

I would also challenge our proposed 1857 threshold. Unless we establish an authoritative minimum, it should remain a documented and configurable plausibility heuristic.

The distinction matters because the project checks identifiers, and historical business records may predate modern regulatory frameworks.

Finding 4 — A single error discards reliable information

Severity — High

Consider:

U72900KA2020PTC12345A

Only the registration number is malformed.

The application could still reliably determine:

Field	Extractable value
Entity	Company
Listing	Unlisted
Industry	72900
State	Karnataka
Year	2020
Company type	Private limited
Registration	Invalid

However, the current validator assigns all decoded CIN fields only when there are no errors.

The UI also returns early when rendering an invalid record.

Consequently, the user sees the error while losing useful context.

Why this is an architectural issue

There are two independent questions.

Can a particular field be extracted reliably?
Does the complete identifier pass validation?

The current implementation treats them as one decision.

I recommend separating extraction from the final validity verdict.

There is an important exception. If the identifier has the wrong length and character positions may have shifted, we should avoid presenting unreliable extracted information.

Finding 5 — Duplicate detection has not been implemented

Severity — High

I tested the following batch.

The application correctly produced:

Four processed records.
Two valid records.
Two invalid records.
Original line references 1, 3, 4 and 5.

However, neither repeated record was flagged.

The intended result is:

Line	Identifier	Status	Duplicate reference
1	ABC-1234	Valid	—
3	ABC-1234	Valid	Duplicate of line 1
4	XYZ	Invalid	—
5	XYZ	Invalid	Duplicate of line 4
Why duplicate detection belongs in batch processing

An individual validation function should determine whether an identifier passes supported checks.

It cannot know whether the same identifier appeared earlier unless it receives batch context.

That makes duplicate detection a responsibility of batch() or a dedicated batch-processing layer.

A first-occurrence Map would provide efficient lookup without changing individual validation rules.

Duplicates should remain in the results and should never independently change validity.

Finding 6 — The original input is lost

Severity — High for spreadsheet workflows

Suppose a user enters:

abc-1234

The application correctly normalizes it to:

ABC-1234

However, the returned result contains only the normalized value.

This creates problems when:

Comparing exported results against source data.
Investigating whitespace or casing issues.
Reconciling records with another system.
Understanding why two entries were considered duplicates.

I would retain both values.

Field	Purpose
Original identifier	Traceability and reconciliation
Normalized identifier	Validation and comparison

The CSV should also retain the original value with appropriate spreadsheet escaping.

Finding 7 — LLPIN candidate detection can be misleading

Severity — Medium

The LLPIN validation itself has several good features.

It independently examines:

Alphabetic prefix.
Hyphen.
Numeric suffix.

For example, the live application correctly explains that ABC1234 requires a hyphen at position four.

However, the candidate detection treats any eight-character input as a potential LLPIN.

Examples include:

12345678
PASSWORD
U72900KA

The last example could easily be an incomplete CIN.

An LLPIN-specific explanation may confuse the user.

I would refine candidate detection to distinguish:

Likely incomplete CIN.
Likely malformed LLPIN.
Unrecognized input.

This should remain a small heuristic. We should avoid building a complicated guessing system that introduces additional false classifications.

6. Separation of concerns and maintainability
6.1 What is currently good

The separation between the DOM and validation engine is sound.

Responsibility	DOM-dependent?
Normalization	No
CIN parsing	No
LLPIN parsing	No
Batch validation	No
CSV serialization	No
Rendering	Yes
Event handling	Yes
Browser download	Yes

This makes the core engine reusable and testable.

The application also uses textContent when inserting user-supplied information into dynamically created elements, which is a sensible defensive rendering practice.

6.2 Where responsibilities are becoming crowded
checker.mjs

Currently contains:

Reference data.
Timezone configuration.
Normalization.
Candidate detection.
CIN validation.
LLPIN validation.
Batch processing.
CSV serialization.
app.mjs

Currently contains:

Application state.
DOM references.
Input management.
Line-number rendering.
Sample data.
Dialog handling.
Result rendering.
Filtering.
Pagination.
CSV downloads.

For a small initial implementation, this is acceptable.

Once we introduce warnings, duplicates, expandable details and richer exports, these modules will become harder to maintain.

6.3 Recommended responsibility boundaries

I would consider the following organization during a later refactoring stage.

Module	Responsibility
app.mjs	Coordinate user actions and application state
reference-data.mjs	State mappings, classifications and policy configuration
validator.mjs	Normalize, identify and validate individual identifiers
batch.mjs	Process lines, preserve source information and detect duplicates
results.mjs	Render summaries, records, filters and pagination
csv.mjs	Serialize results for spreadsheet export

This is a proposed direction, not a requirement to create six files immediately.

The first improvement should be establishing a consistent result model. Splitting existing code into more files without addressing that model would provide limited benefit.

7. The most important architectural improvement
Establish a single result model

Currently, the result has a boolean valid property and an array of errors.

That was sufficient for the initial application.

It becomes restrictive when supporting uncertainty, partial extraction and duplicate tracking.

I would propose that every result consistently represent the following information.

Property	Purpose
Original input	Preserve source data
Normalized identifier	Validation and comparison
Line number	Source traceability
Entity	Company, LLP or unknown
Status	Valid, warning or invalid
Errors	Mandatory rule failures
Warnings	Uncertain or unusual information
Duplicate reference	Original occurrence
Listing	Decoded when available
State and state code	Decoded when available
Incorporation year	Decoded when available
Company type and code	Decoded when available
Industry	Preserve five-digit string
Registration	Preserve six-digit string

Every feature should consume this same information.

This prevents scenarios where the UI considers a record valid, the CSV labels it invalid and the summary includes it in a different category.

A single source of truth for validation outcomes is more important than the precise folder structure.

8. Scalability and performance review

I tested the deployed application with 500 synthetic identifiers, including 45 intentionally malformed records.

Actual browser test results
Test	Expected	Observed
Total processed	500	500
Valid	455	455
Invalid	45	45
Records per page	25	25
Total pages	20	20
Invalid filter pages	2	2
Invalid records on first page	25	25
Invalid records on second page	20	20
Original line references retained	Yes	Yes
Previous results cleared after editing	Yes	Yes

This is a successful functional bulk-processing test. I have not measured execution timings or memory consumption.

8.1 Current complexity

Let:

𝑁
N represent the number of identifiers.
𝑀
M represent the total number of input characters.
𝑃
P represent the page size.
Operation	Approximate complexity
Splitting and normalizing input	O(M)
Validating standard-length identifiers	O(N)
Reference lookups	O(1) average per lookup
Preparing filters	O(N)
Rendering a page	O(P), for bounded record size
CSV generation	O(total exported characters)
Result storage	O(M + N)
Proposed duplicate detection	O(N) average for standard identifiers

This is appropriate for the intended workload.

8.2 What the application does particularly well

The application maintains:

rows — complete batch results.
visible — selected filtered results.
page — current page.

It slices the filtered collection before rendering.

Changing a page does not revalidate the input.

Switching filters does not revalidate the input.

CSV export uses the filtered collection before pagination. I verified this in the source code, although I did not download and inspect the generated CSV during this review.

These are all correct architectural decisions.

8.3 Remaining scalability concerns
A. Full input processing on every edit

The input handler splits and scans the complete textarea value to count identifiers.

For hundreds of records, this is reasonable.

For very large pastes, repeated editing can become expensive.

B. No clear total input safeguard

The application rejects individual identifiers longer than the supported format.

However, that does not prevent a user from pasting several megabytes of content into the textarea.

An individual identifier limit and a total input safeguard solve different problems.

C. Main-thread processing

Validation, filtering and CSV serialization occur synchronously.

At sufficiently large volumes, this could temporarily freeze the browser.

Should we introduce Web Workers?

I would defer them.

The intended workload is approximately 100–500 identifiers, and the existing architecture handled my 500-record test successfully.

We should introduce additional complexity only after measuring a practical bottleneck.

A backend, Web Workers, queues and database pagination would currently be difficult to justify for this assignment.

9. User experience review from a professional's perspective

I would evaluate this application by asking how quickly someone can complete a real task.

Imagine a CA who receives an Excel sheet containing 500 company identifiers and needs to find incorrect records before sharing a corrected file with a client.

Their workflow is likely to be:

Copy a spreadsheet column.
Paste it into the application.
Validate all identifiers.
Identify incorrect and uncertain records.
Locate their original spreadsheet rows.
Check duplicates.
Export the problematic records.
Correct the source spreadsheet.

Your current application supports much of this workflow.

The biggest remaining opportunity is reducing the amount of effort needed to review the results.

9.1 What works well
The purpose of the application is immediately understandable.
The sample-data button reduces first-use friction.
The format guide helps unfamiliar users.
Local processing is valuable for confidential client data.
Original line numbers help users locate source records.
Invalid records contain actionable explanations.
Keyboard shortcuts improve repeated use.
The disclaimer sets appropriate expectations.
Editing input clears obsolete results.

These features should be retained.

9.2 Result cards are inefficient for bulk comparison

The current application renders individual result cards.

Cards are useful for reviewing a small number of records and for mobile interfaces.

However, on desktop, a CA reviewing hundreds of identifiers benefits from aligned columns.

I would recommend a compact table on larger screens.

An illustrative layout could look like this.

Line	Identifier	Status	Entity	Listing	State	Year	Type	Issue
1	L17110MH1973PLC019786	🟢 Valid	Company	Listed	Maharashtra	1973	PLC	—
2	ABC-1234	🟢 Valid	LLP	N/A	Not encoded	Not encoded	N/A	—
3	U72900ZZ2020PTC123456	🟠 Warning	Company	Unlisted	Unknown	2020	PTC	Unknown state
4	U72900KA2020PTC12345A	🔴 Invalid	Company	Unlisted	Karnataka	2020	PTC	Registration must contain digits
5	ABC-1234	🟢 Valid	LLP	N/A	Not encoded	Not encoded	N/A	Duplicate of line 2

This is a proposed presentation of the handover policy, rather than the current application's output.

A table would allow users to scan vertically, compare adjacent values and identify recurring mistakes.

On mobile, I would retain stacked record cards.

9.3 Summary counts need greater prominence

The current filter buttons already show counts, which is a useful starting point.

For a professional bulk checker, I would make the summary more prominent and interactive.

Total	Valid	With warnings	Invalid	Duplicates
500	420	35	45	18

An important detail is that duplicates overlap the other categories.

The correct relationship is:

500
=
420
+
35
+
45
500=420+35+45

The 18 duplicates remain part of those 500 records.

Clicking a summary item could filter the displayed records and avoid maintaining a second set of redundant controls.

9.4 Detailed information should be available on demand

The application currently extracts industry and registration codes for valid CINs, but they are only available through export.

I would make them available through expandable details.

For example:

L17110MH1973PLC019786

Segment	Value	Interpretation
Listing	L	Listed
Industry	17110	Industry code
State	MH	Maharashtra
Year	1973	Incorporation year
Classification	PLC	Public limited
Registration	019786	RoC registration number

This provides transparency without making every row excessively wide.

9.5 CSV export should communicate its scope

Currently, users see an Export CSV button.

If a user filters 500 records down to 45 invalid identifiers and sees 25 on the first page, they may wonder which records will be exported.

The source code correctly uses all 45 filtered records.

The interface could communicate this more clearly through a label such as:

Export CSV (45 records)

This reduces uncertainty without introducing additional functionality.

9.6 Spreadsheet compatibility

CSV does not guarantee that spreadsheet software will preserve leading zeros.

For example, a registration number of 019786 may be interpreted as the number 19786.

The README already acknowledges this issue.

I would also provide a concise export instruction in the interface for users who never read the repository documentation.

10. Testing review

The inspected checker.test.mjs contains ten top-level automated test definitions, several of which iterate over multiple test cases.

The suite covers:

Extraction of CIN fields.
Leading zeros.
LLPIN-specific fields.
Multiple simultaneous errors.
Malformed identifiers.
Year boundaries.
Company classifications.
Selected state codes.
Blank-line handling.
Duplicate preservation.
A 10,000-record batch.
CSV escaping.
LLPIN diagnostic messages.

I inspected these tests but did not execute the Node.js suite. Therefore, I am not claiming a passing test count.

The biggest testing weakness

Some tests confirm implementation decisions that contradict the handover.

For example, the year test explicitly considers 1849 invalid and 1850 valid.

A passing test suite can still represent incorrect product behaviour when the expected results themselves are wrong.

This is why we need to distinguish testing the implementation from testing the requirements.

Additional regression tests I recommend
Test case	Expected behaviour under handover
U24201TS2025PLC203148	Valid Telangana
U23935OD2024GOI045884	Valid Odisha
U11011UT2024PLC018229	Valid Uttarakhand
U72900K12020PTC123456	Invalid state structure
U72900ZZ2020PTC123456	Unknown-state warning
U72900KA2020XYZ123456	Unknown-classification warning
U72900ZZ2099XYZ123456	Invalid year with both warnings retained
U72900KA1850PTC123456	Historical-year warning
U72900KA0000PTC123456	Invalid year
U72900KA2020PTC12345A	Invalid registration with remaining fields preserved
ABC-1234 and abc-1234	Second occurrence flagged
Two repeated invalid entries	Duplicate and invalid simultaneously
ABC–1234	Reject nonstandard hyphen
Whitespace-only input	Request input
Extremely long pasted batch	Clear feedback without silent truncation
Browser-level regression tests

I would also maintain a separate set of workflow tests.

Sample data and clear.
Filtering and pagination.
Editing after validation.
Duplicate references across pages.
CSV export across multiple pages.
Keyboard navigation.
Mobile result readability.
Screen-reader announcements for validation outcomes.
Large-paste handling.
Spreadsheet formula escaping.

I have not completed a full accessibility audit, mobile viewport audit or spreadsheet application compatibility test during this initial review.

11. Evaluation against FileSure's requirements

Based on the company brief you previously shared, FileSure's core requirements are relatively focused.

Company requirement	Current assessment
Bulk identifiers, one per line	✅ Implemented
CIN and LLPIN support	✅ Implemented
Validity for every record	✅ Implemented, with correctness concerns
Exact reason for invalidity	🟡 Good foundation, some ambiguous diagnostics
Company or LLP identification	🟡 Available for valid records, limited invalid display
Listed or unlisted status	✅ Available for valid CINs
State	🟡 Incomplete mappings
Incorporation year	🟡 Extracted with questionable minimum-year policy
Company type	✅ Planned twelve classifications represented
Research into identifier formats	🟡 Documented, inconsistently reflected in implementation
Free online deployment	✅ Live on Vercel
Professional and responsive UX	🟡 Needs further bulk-workflow review
Empty, incorrect and very long input	🟡 Partial
Public GitHub repository	✅ Available
Important distinction

Features such as duplicate detection, warnings, CSV export, detailed breakdowns and pagination go beyond parts of the minimum functional brief.

Their value is that they demonstrate product thinking and engineering judgment.

We should still prioritize the company's mandatory requirements above enhancements.

FileSure's evaluation criteria

According to the evaluation breakdown you previously shared:

Category	Weight	My current assessment
AI steering	35	Requires review of complete conversation records
System architecture	20	Strong direction, result model needs improvement
Functionality	20	Core workflow works, important correctness gaps
Presentation	15	Requires assessment of the final demo
Design	10	Good foundation, bulk review needs improvement
Total	100	

I would avoid assigning an artificial numerical score at this stage. Half the available marks depend on AI steering and presentation, which cannot be fairly evaluated from application source code alone.

One important submission consideration is that the brief you shared requires unedited AI conversations, Markdown exports and a demonstration video. I have not audited those deliverables in this review.

12. Decisions I would actively challenge

Here is where I would challenge both the application and some of our previous planning.

Decision	My recommendation	Reason
Use vanilla JavaScript	Keep	Appropriate for deterministic local processing
Avoid a backend	Keep	No current server-side responsibility
Use segmented validation	Keep	Produces precise diagnostics
Reject all unknown codes	Change	Reference completeness is unproven
Reject years before 1850	Change	Unsupported hard cutoff
Warn before 1857	Reconsider and document	Still a heuristic
Preserve duplicates	Keep	Required for traceability
Leave duplicates unmarked	Change	Reduces bulk-review usefulness
Render desktop cards	Reconsider	Inefficient for comparisons
Display 25 rows per page	Acceptable deviation	Smaller DOM and manageable navigation
Insist on exactly 50 rows	Reconsider	Page size is a UX choice
Separate every function into a file	Avoid	Unnecessary fragmentation
Add React	Avoid for V1	Limited benefit at this scope
Add Web Workers immediately	Avoid	No demonstrated performance requirement
Maintain a separate offline implementation	Avoid	Creates inconsistent validation behaviour
Add live MCA verification	Keep out of scope	Fundamentally different product capability
13. Recommended implementation priorities

I recommend working in the following order.

Priority 1 — Validation correctness

Highest priority.

Reconcile state-code mappings with the research.
Distinguish malformed codes from unknown codes.
Establish warning and error policies.
Revisit the historical-year rule.
Review company classification descriptions.
Preserve reliably decoded fields.

Reason: Everything displayed or exported depends on these decisions.

Priority 2 — Result model and batch processing
Preserve original and normalized identifiers.
Introduce consistent result statuses.
Add duplicate detection.
Preserve source references.
Establish shared summary-count rules.

Reason: This creates a reliable foundation for the remaining features.

Priority 3 — Maintainability
Separate reference mappings.
Clarify individual validation responsibilities.
Isolate CSV serialization.
Reduce duplication between UI and validation logic.
Document policy decisions.

Reason: Future changes should remain localized and understandable.

Priority 4 — Professional bulk-review experience
Desktop results table.
Mobile record cards.
Interactive summary counts.
Warning and duplicate filters.
Expandable details.
More explicit export scope.
Improved large-input feedback.

Reason: This is where the application can demonstrate an understanding of professional users.

Priority 5 — Regression testing and submission readiness
Expand validation tests.
Add adversarial input cases.
Verify complete browser workflows.
Check accessibility.
Verify CSV behaviour.
Review README accuracy.
Confirm deployment and submission materials.

Tests for each behaviour should be written alongside the earlier changes, with this final stage covering end-to-end verification.

14. My recommendation for our next discussion

Before touching the implementation, I suggest we resolve one fundamental product question:

What exactly should the application mean when it calls an identifier valid?

Consider these three identifiers.

Identifier	Situation
U72900KA2020PTC123456	Recognized structure and reference codes
U72900ZZ2020PTC123456	Correct structure with an unfamiliar state
U72900K12020PTC123456	Structurally malformed state

The current application groups the second and third identifiers together as invalid.

Our handover treats them differently.

This decision influences the validator, result model, summary counts, filters, CSV export, test expectations and ultimately how much users can trust the application.

I would start by reviewing that distinction, along with the evidence supporting our reference mappings, before making any code changes.

My final verdict: retain the architecture, strengthen the validation model, and then improve the bulk-review experience. The existing application is a credible starting point, but I would resolve the correctness gaps before considering it submission-ready.
~~~~~~

### Links

- <https://github.com/samradhi-kaushal/cin-llpin-checker?utm_source=chatgpt.com>
- <https://cin-llpin-checker-delta.vercel.app/?utm_source=chatgpt.com>
- <https://github.com/samradhi-kaushal/cin-llpin-checker/blob/main/dist/checker.mjs>
- <https://github.com/samradhi-kaushal/cin-llpin-checker/blob/main/dist/app.mjs>
- <https://github.com/samradhi-kaushal/cin-llpin-checker/blob/main/tests/checker.test.mjs>

## 2 · You

~~~~~~text
I was thinking about the three examples you mentioned. K1 is clearly wrong because a state code should contain two letters, but I'm a little confused about ZZ.

Just because a state code isn't present in our lookup table, can we confidently say that the entire CIN is invalid? What if our mapping is incomplete or MCA introduces a new code?

But at the same time, if we start accepting every two-letter combination with a warning, wouldn't that make our validation too lenient?

Also, FileSure explicitly asks for valid or invalid. Would introducing a third status create confusion or affect their automated evaluation?

Can we look at some real historical CIN examples before deciding how to handle this? I want to understand where we should draw the line between structural validity and reference data validation.
~~~~~~

## ChatGPT

~~~~~~text

You've identified a fundamental problem in validation systems — does the absence of information prove that something is invalid?

Before deciding how to handle ZZ, I independently checked historical MCA records, government publications and company filings. I found some particularly interesting examples that challenge our current implementation.

1. What real historical CINs tell us
Case 1 — Telangana formation and changing CINs

When Telangana was formed in 2014, MCA updated the CINs of approximately 73,000 companies, replacing their Andhra Pradesh state code, AP, with TG. 
37

MCA published an actual list containing both the old and revised CINs.

Company	Previous CIN	Revised CIN
Andhra Engineering Co Pvt Ltd	U74999AP1929PTC000060	U74999TG1929PTC000060
Hyderabad Construction Company Limited	U45200AP1934PLC000081	U45200TG1934PLC000081
India Fruits Ltd.	U99999AP1937PLC000108	U99999TG1937PLC000108

Source — MCA's official AP-to-TG conversion records. 
mca.gov.in

What makes this interesting?

Consider:

U74999TG1929PTC000060

The company was incorporated in 1929, but Telangana was created in 2014.

Suppose we introduced an intelligent-looking validation rule:

If state is TG and incorporation year is before 2014, reject the CIN.

We would incorrectly reject a CIN explicitly documented by MCA.

This demonstrates why we should avoid introducing cross-field validation rules without authoritative evidence.

It also demonstrates that a CIN's state code can change while its incorporation year remains unchanged.

Case 2 — Odisha uses both OR and OD

I found two independently documented examples.

Company	CIN	Code
GRIDCO Limited	U40109OR1995SGC003960	OR
Bharat Coal Gasification & Chemicals Limited	U23935OD2024GOI045884	OD

The first appears in an Odisha government-hosted GRIDCO document. The second appears in an official Press Information Bureau announcement dated May 2024. 
greenenergyinvest.odisha.gov.in
+1

Your currently deployed application accepts OR and rejects OD.

This is a concrete example of a false negative caused by incomplete reference data.

The OD identifier was documented by the Government of India despite being rejected by our checker.

Case 3 — Telangana uses TG and TS

I also found an NSE-hosted corporate disclosure containing:

U24201TS2025PLC203148

The filing identifies Tieramet Limited and contains the TS state code. 
nsearchives.nseindia.com

Our existing application rejects it because it only recognizes TG.

Again, the lookup table is incomplete.

Case 4 — Uttarakhand uses UR and UT

IGL Spirits Limited's NSE-hosted information memorandum contains:

U11011UT2024PLC018229

The document also confirms its incorporation in Uttarakhand in November 2024. 
nsearchives.nseindia.com

Our implementation recognizes UR but rejects UT.

Research conclusion
State	Existing support	Additional observed code	Evidence
Telangana	TG	TS	NSE corporate filing
Odisha	OR	OD	Government publication
Uttarakhand	UR	UT	NSE information memorandum

These examples establish that the additional codes have appeared in real corporate records. They do not establish an exhaustive official code list or a universal transition timeline.

That distinction is important.

2. Where should we draw the line?

I would divide validation into three conceptual layers.

The final registry verification layer is outside our current application's scope.

Layer 1 — Structural validation

This checks mandatory formatting rules.

Example	Result	Reason
K1	Invalid	Contains a digit
1A	Invalid	Contains a digit
K@	Invalid	Contains a symbol
KA	Pass	Two English letters
ZZ	Pass	Two English letters

Here, we can confidently reject K1.

Our lookup table's completeness has no bearing on this decision.

Layer 2 — Reference data validation

This checks whether a structurally correct code exists in our supported reference data.

Code	Structure	Reference lookup
KA	Pass	Recognized
MH	Pass	Recognized
TS	Pass	Supported by evidence
OD	Pass	Supported by evidence
ZZ	Pass	Unknown
XX	Pass	Unknown

At this layer, we have uncertainty.

There are several possible explanations for an unknown code:

The user made a typing mistake.
Our reference data is incomplete.
The identifier contains a historical code.
A new code has been introduced.
The identifier is fabricated.

An offline lookup alone cannot distinguish all these possibilities.

Layer 3 — Registration verification

Even consider this identifier:

U72900KA2020PTC123456

Every segment looks correct.

But can we guarantee that a company with this CIN exists?

No.

A fabricated identifier can satisfy every structural rule and reference lookup.

Confirming actual registration requires an authoritative registry lookup, which our application does not perform.

3. Would accepting every two-letter combination be too lenient?

Yes. This is where I would challenge our original handover decision.

There are:

26
×
26
=
676
26×26=676

possible combinations of two English letters.

Our current state lookup contains only a small fraction of those combinations.

If we allow every other combination to receive a positive validity verdict, extremely suspicious identifiers could still pass.

Consider:

U72900ZZ2020XYZ123456

Listing — correct structure.
Industry — correct structure.
State — unknown.
Year — plausible.
Company type — unknown.
Registration — correct structure.

Calling this Valid with warnings could be misleading, particularly if a business owner only looks at the main status.

Your concern about leniency is justified.

4. Comparing three possible strategies
Strategy A — Strict lookup validation

Reject every unknown state and classification code.

Code	Result
KA	Valid
OD, if missing from lookup	Invalid
ZZ	Invalid
K1	Invalid

Advantages

Simple binary results.
Strong rejection of suspicious inputs.
Straightforward automated testing.

Disadvantages

Genuine identifiers may be rejected.
Requires actively maintained reference data.
Can imply more certainty than the application possesses.
Strategy B — Permissive validation with warnings

Accept every structurally correct code and issue warnings for unknown values.

Code	Result
KA	Valid
OD, if missing from lookup	Valid with warnings
ZZ	Valid with warnings
K1	Invalid

Advantages

More tolerant of incomplete reference data.
Reduces rejection of unfamiliar legitimate identifiers.
Supports future codes gracefully.

Disadvantages

Fabricated identifiers may receive a positive verdict.
Users may ignore warnings.
Introduces a third status beyond FileSure's explicit wording.
Strategy C — Binary validation with precise failure reasons

Maintain two primary statuses while distinguishing structural errors from unsupported reference codes.

Code	Result	Explanation
KA	Valid	Recognized state code
OD	Valid	Recognized alternative code
TS	Valid	Recognized alternative code
UT	Valid	Recognized alternative code
ZZ	Invalid	State code is absent from the supported reference list. Verify with MCA.
K1	Invalid	State code must contain exactly two English letters.

Internally, we distinguish why validation failed.

Issue category	Example
Structural error	K1
Unrecognized reference	ZZ
Plausibility error	Future incorporation year
Advisory warning	Unusually early incorporation year
Informational flag	Duplicate occurrence

This gives the application a binary verdict while preserving the distinction between confirmed formatting errors and reference uncertainty.

5. What about FileSure's automated evaluation?

This is particularly important for your assignment.

FileSure explicitly asks whether each identifier is valid or invalid, with an exact explanation of what is wrong.

We do not know whether they use automated tests, manual evaluation or a combination of both. We also do not know their expected output schema.

Suppose an evaluator tests:

U72900ZZ2020PTC123456

And expects an invalid result because ZZ is an unknown state.

Our previous warning-based approach could fail that expectation.

Similarly, an evaluator could test a genuine TS identifier to assess research quality.

Test input	Strict existing lookup	Permissive warnings	Evidence-backed binary approach
KA	Valid	Valid	Valid
TS	Invalid	Warning	Valid
OD	Invalid	Warning	Valid
UT	Invalid	Warning	Valid
ZZ	Invalid	Warning	Invalid
K1	Invalid	Invalid	Invalid

The third approach is the most defensible for this particular assignment, given the available information.

We should avoid designing around an imagined hidden test suite. The explicit binary requirement is sufficient reason to keep the primary outcome binary.

6. My revised recommendation for FileSure

After examining the historical evidence and considering your concerns, I would revise our original three-status decision.

I recommend:

Primary validity
🟢 Valid
🔴 Invalid
Independent additional information
🟠 Warning
🔵 Duplicate
🔍 Reference verification recommended

These additional indicators can coexist with the primary verdict.

For example:

Identifier	Status	Additional information
U72900KA2020PTC123456	🟢 Valid	—
U24201TS2025PLC203148	🟢 Valid	Telangana
U72900ZZ2020PTC123456	🔴 Invalid	Unrecognized state code. Verify with MCA.
U72900K12020PTC123456	🔴 Invalid	State code must contain two letters.
U72900KA1850PTC123456	🟢 Valid	🟠 Unusually early incorporation year
U72900KA2099PTC123456	🔴 Invalid	Future incorporation year
ABC-1234	🟢 Valid	🔵 Duplicate of line 2

We should also explicitly define what our verdict means in the interface.

Valid means the identifier passes the supported format, reference-code and plausibility checks. Registration and current company status have not been verified with MCA.

This makes the limitation transparent.

7. One more decision we should make carefully

I would apply the same reasoning to company classification codes.

For example:

PTC — recognized.
PLC — recognized.
P1C — structurally malformed.
XYZ — structurally correct but unrecognized.

Before finalizing strict reference validation, we should independently investigate whether our twelve company classification codes cover historical and less common categories adequately.

Otherwise, we risk repeating the same mistake we discovered with state codes.

My conclusion: An unknown code does not prove that a CIN is fictitious. It does mean the identifier has failed our supported reference checks.

For FileSure, I recommend keeping the binary validity requirement, expanding our evidence-backed mappings, distinguishing unknown codes from malformed codes in error messages, and retaining warnings as independent information.

That gives us a reasonable balance between strictness, historical compatibility, transparency and assignment compliance.

I haven't changed any code. We should settle this validation policy before implementing it.
~~~~~~

### Links

- <https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf?utm_source=chatgpt.com#page=2>
- <https://www.mca.gov.in/Ministry/pdf/AP_to_TG.pdf?utm_source=chatgpt.com#page=1>
- <https://greenenergyinvest.odisha.gov.in/wp-content/uploads/2025/12/CORRIGENDUM_1_Rengali-FSPV-1.pdf?utm_source=chatgpt.com#page=1>
- <https://nsearchives.nseindia.com/corporate/TIERAMET_11122026150803_TierametSEIntimationFinancialResultsQ2H12026.pdf?utm_source=chatgpt.com#page=1>
- <https://nsearchives.nseindia.com/corporates/offerdocument/scheme/IM_IGLSPIRITS.pdf?utm_source=chatgpt.com#page=23>

## 3 · You

~~~~~~text
Okay, the Telangana example is interesting because our current implementation would actually reject that CIN despite it appearing in a company filing.

But how do we know whether TS is officially recognised by MCA or whether it's simply a typo in that particular filing? Can we cross-check it with other independent records before adding it?

Also, I agree with keeping the primary result binary and treating warnings separately.

Let's investigate the company classification codes now. I'm particularly curious whether these 12 codes are exhaustive and whether we are interpreting their meanings correctly. For example, can we always determine that a company is public or private from its classification code alone?

Please verify these using actual company records and clearly distinguish confirmed mappings from assumptions. Don't change the code yet.
~~~~~~

## ChatGPT

~~~~~~text

I investigated both questions using MCA publications, National Company Law Tribunal (NCLT) orders, government manuals, company filings and individual company records.

There are three important findings:

TS has considerably stronger supporting evidence than a single company filing.
All 12 company classification codes have supporting evidence, but we cannot establish that the list is exhaustive.
A company's classification code does not always reveal whether it is public or private.

I also discovered another location code missing from both our original research and current implementation.

No code has been changed.

1. Is TS officially recognised for Telangana?

Your concern about a typographical error is reasonable. A company publishing something in an annual report does not automatically establish that MCA recognises it.

I therefore looked for evidence involving different companies, different documents and different incorporation events.

Evidence 1 — MCA's original Telangana notification

MCA's official 2014 records establish that companies transferred to Telangana following the bifurcation of Andhra Pradesh received revised CINs containing TG.

For example:

Company	Previous CIN	Revised CIN
Hyderabad Construction Company Limited	U45200AP1934PLC000081	U45200TG1934PLC000081

This directly establishes TG as a recognised historical code. 
37

Evidence 2 — Tieramet Limited

CIN: U24201TS2025PLC203148

I found an NCLT proceeding concerning the corporate restructuring of Bhagyanagar India Limited.

The document identifies Tieramet Limited as a public limited company incorporated in Telangana on 29 August 2025 and records its CIN with TS. 
nsearchives.nseindia.com

This is stronger supporting evidence than an ordinary letterhead because the identifier appears in a formal corporate restructuring proceeding.

Evidence 3 — Softnautics Private Limited

CIN: U62013TS2025FTC196543

This is an entirely different company.

An NCLT Hyderabad order dated 25 March 2026 documents the following history:

The company was originally incorporated in Gujarat in 2016.
It subsequently converted into an LLP.
Its registered office moved to Telangana in February 2025.
On 4 April 2025, it converted into a private limited company with the above TS CIN.

The order also references the incorporation certificate submitted with the application. 
nsearchives.nseindia.com

A separate company directory also records the same CIN and Registrar of Companies, Hyderabad. 
ZaubaCorp

Evidence 4 — Additional company records

I found several other CINs containing TS across different businesses.

CIN	Incorporation year	Classification
U24201TS2025PLC203148	2025	PLC
U62013TS2025FTC196543	2025	FTC
U22113TS2025PTC204452	2025	PTC
U22201TS2025PTC201617	2025	PTC
U21001TS2025PTC205811	2025	PTC

The additional examples appear in company registration directories. 
zaubacorp.com
+2

How confident should we be?
Claim	Evidence strength
TG was officially used by MCA	Confirmed
TS appears across multiple independent companies	Confirmed
TS appears in formal NCLT proceedings	Confirmed
TS is attributable to Telangana in these records	Strong evidence
MCA issued a universal notification replacing TG with TS	Not established
Every CIN issued after a particular date must use TS	Not established
TG is no longer valid	Not established

I could not locate a definitive MCA circular establishing a universal TG-to-TS transition or directly inspect the original MCA-issued incorporation certificates for these companies.

Nevertheless, the evidence is sufficiently strong to support TS in our checker.

Recommended decision
Code	Display	Validation
TG	Telangana	Valid
TS	Telangana	Valid

We should accept both without warnings, preserve the original code and avoid imposing incorporation-year restrictions.

We should document TS as an observed and supported alternative code.

2. An additional discovery — TZ

While researching Telangana and alternative codes, I discovered another assumption worth challenging.

Our current implementation recognises TN for Tamil Nadu.

However, MCA's own historical company records contain identifiers such as:

Company	CIN
Limat Soft Technologies India	U72200TZ2007PTC013890

The corresponding MCA record identifies Tamil Nadu and Coimbatore. 
|

Other MCA records also contain:

U03699TZ1996PTC007392
U17111TZ1993PTC004480
U17111TZ2007PTC013321 
|
+2

This suggests that the location segment can contain historical or jurisdiction-specific codes beyond the familiar state abbreviation.

We should investigate TZ alongside our existing PN mapping for Pune.

This is another reason to maintain evidence for every supported alternative mapping.

3. Are the 12 company classification codes exhaustive?

I found an important government reference.

The Annual Survey of Industries 2024–25 instruction manual, section 3.3.3.1, explicitly provides a table of CIN ownership codes.

It contains the following eleven codes:

Code	Government manual interpretation
GOI	Union government company
SGC	State government company
PLC	Public limited Indian non-government company
PTC	Private limited Indian non-government company
FLC	Public limited foreign company incorporated in India
FTC	Private limited foreign company incorporated in India
ULL	Public company with unlimited liability
ULT	Private company with unlimited liability
GAP	Public guarantee and association company
GAT	Private guarantee and association company
NPL	Section 25 company

Source — Government ASI manual, section 3.3.3.1. 
mahaces.maharashtra.gov.in

The same classification structure also appears in earlier government survey manuals. 
mospi.gov.in
+1

But notice something missing.

OPC is absent from that table.

We know One Person Companies exist, and actual MCA company records contain OPC identifiers.

For example:

Company	CIN
121 Logistics OPC Private Limited	U74999DL2015OPC281353

This appears directly in an MCA publication. 
mca.gov.in

Section 3 of the Companies Act, 2013 also establishes a One Person Company as a private company. 
indiacode.nic.in

Why this matters

We have an official government reference containing eleven codes and actual MCA records demonstrating a twelfth.

Therefore, even an authoritative government manual may be incomplete for our particular validation use case.

Our research supports all twelve codes, but I could not establish that twelve is the complete historical and current universe of MCA classification codes.

The distinction should be documented clearly.

The checker supports twelve evidence-backed company classification codes. Its reference list may require updates for additional historical or newly introduced classifications.

4. Verifying the 12 classifications against actual companies

I wanted to go beyond checking the theoretical definitions, particularly for the less familiar codes such as ULL, ULT, GAP and GAT.

The following examples combine MCA publications, tribunal proceedings and secondary company registration records. Secondary records are useful corroboration, although they do not carry the same authority as an original incorporation certificate.

4.1 PLC — Public limited company

Example: Tieramet Limited

U24201TS2025PLC203148

Property	Value
Listing	Unlisted
Classification	PLC
Company class	Public

Supported by the NCLT proceeding. 
nsearchives.nseindia.com

This also confirms an important validation rule.

A public company can be unlisted.

We must never introduce a restriction requiring every PLC identifier to begin with L.

4.2 PTC — Private limited company

Example: 11 Lifepal India Private Limited

U74140DL2013PTC260440

The identifier appears in MCA's published company records. 
mca.gov.in

The interpretation is consistent with the government manual.

Recommended display: Private limited company.

4.3 OPC — One Person Company

Example: 121 Logistics OPC Private Limited

U74999DL2015OPC281353

MCA records confirm the identifier. The Companies Act establishes the private nature of an OPC. 
mca.gov.in
+1

Recommended display: One Person Company (Private).

We should preserve the OPC distinction because it contains more information than simply displaying Private Limited.

4.4 GOI — Union government company

This is where company classification becomes particularly interesting.

I found two companies sharing the same classification code.

Company	CIN	Recorded class
NTPC Limited	L40101DL1975GOI007966	Public
Bharat Coal Gasification and Chemicals Limited	U23935OD2024GOI045884	Private

The company records identify both as Union government companies while reporting different classes. 
ZaubaCorp
+1

Therefore:

GOI identifies government ownership.
GOI does not independently establish public or private class.
GOI does not independently establish listing status.

Recommended display: Union government company.

4.5 SGC — State government company

The same issue appears with SGC.

Company	CIN	Recorded class
GRIDCO Limited	U40109OR1995SGC003960	Public
Telangana State Industrial Development Corporation Limited	U74999TG2014SGC096436	Private

Both records identify state government companies with different company classes. 
ZaubaCorp
+1

Recommended display: State government company.

We should not automatically display Public Limited for every government company.

4.6 FTC — Private company with foreign parentage

Example: Softnautics Private Limited

U62013TS2025FTC196543

The tribunal proceeding documents its private limited incorporation. The corresponding company directory describes it as a subsidiary of a company incorporated outside India. 
nsearchives.nseindia.com
+1

Our current implementation displays:

Foreign-owned private company

That wording deserves refinement.

Under Section 2(42) of the Companies Act, a foreign company has a specific legal definition involving incorporation outside India and other conditions. 
indiacode.nic.in

An Indian-incorporated subsidiary of a foreign corporation should not automatically be described as a foreign company in that statutory sense.

Recommended display: Private limited company (FTC — foreign-linked classification).

We should avoid implying that the CIN establishes current foreign ownership percentages or control.

4.7 FLC — Public company with foreign parentage

Example: BASF Agricultural Solutions India Limited

U20219MH2025FLC440513

Its company record identifies it as a public company and a subsidiary of a company incorporated outside India. 
ZaubaCorp

Recommended display: Public limited company (FLC — foreign-linked classification).

The same ownership caveat applies here.

4.8 ULL — Unlimited liability public company

Example: Technocraft Industries (India)

U99999MH1991ULL063700

The company record identifies:

Company class — Public.
Company category — Unlimited company. 
ZaubaCorp

This supports the government manual's ULL interpretation.

Recommended display: Public company with unlimited liability.

4.9 ULT — Unlimited liability private company

Example: Pepsi Cola India Marketing Company (Pvt. Co. with Unlimited Liability)

U15549DL1994ULT059453

The registration record identifies its private class and explicitly references unlimited liability. 
ZaubaCorp

Recommended display: Private company with unlimited liability.

4.10 GAP — Public guarantee and association company

Example: Indian Oilseeds and Produce Export Promotion Council

U91110MH1976GAP019243

The company record identifies:

Public company.
Guarantee and association classification. 
ZaubaCorp

Recommended display: Guarantee and association company (Public).

4.11 GAT — Private guarantee and association company

Example: Aman Gymkhana Private Limited

U92412GJ2010GAT062611

Its registration record identifies the guarantee and association classification. 
ZaubaCorp

Recommended display: Guarantee and association company (Private).

4.12 NPL — Not-for-profit company

This classification provides another important counterexample.

Company	CIN	Recorded class
TCS Foundation	U74999MH2015NPL262710	Public
Carewiz Helping Hand Foundation	U85500BR2024NPL071214	Private

Both use NPL, but their recorded company classes differ. 
ZaubaCorp
+1

There is also a historical terminology issue.

The government manual describes NPL using Section 25 of the Companies Act, 1956. The corresponding modern not-for-profit framework is Section 8 of the Companies Act, 2013. 
mahaces.maharashtra.gov.in
+1

Our current implementation displays:

Not-for-profit (Section 8)

I would simplify that to:

Not-for-profit company

The format guide can explain the historical Section 25 and current Section 8 terminology.

This avoids making an unnecessarily specific legal claim from the identifier alone.

5. Can we determine public or private status from the classification?

Sometimes. The classification codes encode different kinds of information.

Some describe company class, some describe ownership, some describe liability and others describe purpose.

Here is the consolidated mapping I would recommend.

Code	Classification	Public/private inference from code
PLC	Public limited	Public
PTC	Private limited	Private
OPC	One Person Company	Private
GOI	Union government company	Cannot determine
SGC	State government company	Cannot determine
FTC	Private limited, foreign-linked classification	Private
FLC	Public limited, foreign-linked classification	Public
ULL	Unlimited liability, public	Public
ULT	Unlimited liability, private	Private
GAP	Guarantee and association, public	Public
GAT	Guarantee and association, private	Private
NPL	Not-for-profit	Cannot determine

These are interpretations of the encoded classification. Current legal status still requires registry verification.

Summary
4 codes encode a public classification.
5 codes encode a private classification.
3 codes do not independently determine public/private class.

Those three are GOI, SGC and NPL.

6. Listing status and company class are separate concepts

This distinction is particularly important for FileSure's assignment.

Consider three actual identifiers.

Company	CIN	Listing	Classification
Tieramet Limited	U24201TS2025PLC203148	Unlisted	Public limited
NTPC Limited	L40101DL1975GOI007966	Listed	Union government
TCS Foundation	U74999MH2015NPL262710	Unlisted	Not-for-profit

The first character and the three-character classification answer different questions.

For our application, we should extract these fields independently.

I would avoid introducing cross-field rejection rules unless a reliable source establishes that a particular combination is impossible across the supported historical formats.

7. What should we change in our original decisions?

Based on this research, I recommend the following policy.

Decision	Recommendation
Accept TG and TS	Yes
Accept OR and OD	Yes
Accept UR and UT	Yes
Investigate and support TZ	Yes, based on MCA location evidence
Impose historical state-code year restrictions	No
Retain all twelve classification codes	Yes
Describe the twelve codes as exhaustive	No
Infer public/private for GOI	No
Infer public/private for SGC	No
Infer public/private for NPL	No
Preserve binary validity	Yes
Keep warnings independent	Yes
Reject malformed classification segments	Yes
Reject unsupported classifications under our documented policy	Yes, with a precise reference-data explanation

For an unfamiliar classification such as XYZ, I would recommend the following message:

Unrecognised company classification code “XYZ” at positions 13–15. This code is absent from the checker's supported reference list. Verify against MCA records.

For a malformed classification such as P1C:

Company classification at positions 13–15 must contain exactly three English letters. Found “P1C”.

Both produce an invalid result under our agreed policy, but the explanations communicate different levels of certainty.

8. One architectural implication

This research strengthens the argument for separating reference data from validation logic.

Our mappings now have different kinds of evidence.

Mapping	Evidence category
TG	Direct MCA publication
TS	Tribunal proceedings and company records
OD	Government publication
UT	Corporate information memorandum
TZ	Historical MCA company records
PLC, PTC and other standard classifications	Government instruction manual
OPC	MCA records and Companies Act

I would maintain a small, documented reference dataset containing the supported code, display meaning, relevant aliases and supporting sources.

That will make future updates easier to review and defend without introducing a backend or database.

My conclusion is that we should retain all twelve classifications, refine their descriptions, and avoid claiming that our reference data is exhaustive.

The most valuable discovery is that CIN classification represents several different dimensions of a company. Treating every classification as a public/private indicator would introduce incorrect information into the application.

Before implementation, I would complete one remaining research step — investigate the less familiar location codes, particularly TZ, PN, CG, LA, DH, UK and DC, using the same evidence standard we applied to Telangana.

That would give us a much stronger foundation for finalising the reference mappings.
~~~~~~

### Links

- <https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf?utm_source=chatgpt.com#page=2>
- <https://nsearchives.nseindia.com/corporate/BHAGYANGR_30012026115353_BILNCLTOUTCOME29012026__1_.pdf?utm_source=chatgpt.com#page=9>
- <https://nsearchives.nseindia.com/corporate/MOSCHIP_28032026111155_NCLT_order_intimation_to_Stock_Exchange_-_Certified_True_Copy.pdf?utm_source=chatgpt.com#page=5>
- <https://www.zaubacorp.com/SOFTNAUTICS-PRIVATE-LIMITED-U62013TS2025FTC196543?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/companies-list/city-HYDERABAD/state-TELANGANA/companytype-PTC/age-A/roc-ROC%20Hyderabad-company.html?utm_source=chatgpt.com>
- <https://www.mca.gov.in/MCA21/dca/EES_Companies_List/List_of_companies_from_LTOQ.pdf?utm_source=chatgpt.com#page=1>
- <https://www.mca.gov.in/MCA21/dca/EES_Companies_List/List_of_companies_from_RTOZ.pdf?utm_source=chatgpt.com#page=8>
- <https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf?utm_source=chatgpt.com#page=25>
- <https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf?utm_source=chatgpt.com#page=23>
- <https://www.mca.gov.in/Ministry/pdf/DelhiSTK5_13082019.pdf?utm_source=chatgpt.com#page=2>
- <https://www.indiacode.nic.in/bitstream/123456789/2114/5/A2013-18.pdf?v=20260517064838&utm_source=chatgpt.com#page=27>
- <https://www.zaubacorp.com/NTPC-LIMITED-L40101DL1975GOI007966?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/GRIDCO-LIMITED-U40109OR1995SGC003960?utm_source=chatgpt.com>
- <https://www.indiacode.nic.in/bitstream/123456789/15198/1/the_companies_act%2C_2013_no._18_of_2013_date_29.08.2013.pdf?utm_source=chatgpt.com#page=18>
- <https://www.zaubacorp.com/BASF-AGRICULTURAL-SOLUTIONS-INDIA-LIMITED-U20219MH2025FLC440513?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/TECHNOCRAFT-INDUSTRIES-INDIA-U99999MH1991ULL063700?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/PEPSI-COLA-INDIA-MARKETING-COMPANY-PVT-CO-WITH-ULTD-LIABILITY-U15549DL1994ULT059453?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/INDIAN-OILSEEDS-AND-PRODUCE-EXPORT-PROMOTION-COUNCIL-U91110MH1976GAP019243?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/AMAN-GYMKHANA-PRIVATE-LIMITED-U92412GJ2010GAT062611?utm_source=chatgpt.com>
- <https://www.zaubacorp.com/TCS-FOUNDATION-U74999MH2015NPL262710?utm_source=chatgpt.com>

## 4 · You

~~~~~~text
I think we should be careful about how much complexity we're introducing, considering this is supposed to be a three-hour assignment.

Let's verify the remaining location codes you mentioned, but only include mappings that have sufficient supporting evidence.

Also, I'm curious about the architectural change you suggested. Since our lookup tables are relatively small, does separating reference data into another module actually improve maintainability, or are we overengineering something simple?

What happens if MCA introduces a new code tomorrow? Ideally, I should be able to update the mapping without touching the validation logic.

Considering everything we've discovered so far, what would be the smallest set of changes that meaningfully improves correctness and maintainability without unnecessarily complicating the application?

Let's finalise those changes before implementing anything.
~~~~~~

## ChatGPT

~~~~~~text

I agree that we need to control the scope now. For a three-hour assignment, every additional abstraction should solve a problem we have actually encountered.

After reviewing the remaining location codes, I would recommend one additional JavaScript module, targeted validation improvements and a focused set of regression tests.

We can retain the existing application architecture.

1. Final verification of location codes

I prioritised MCA records, tribunal documents and government publications over commercial company directories.

1.1 Confirmed and supported mappings
Code	Location	Actual CIN example	Decision
PN	Maharashtra (Pune)	U24233PN2003PTC017563	✅ Retain
TZ	Tamil Nadu (Coimbatore)	U34300TZ1984PTC001458	✅ Add
CT	Chhattisgarh	U85110CT2010SGC022089	✅ Retain
LH	Ladakh	U74999LH2021GOI011282	✅ Retain
DN	Dadra and Nagar Haveli	U65999DN1993GOI000051	✅ Retain
DD	Daman and Diu	U22202DD2024PTC010046	✅ Retain
UR	Uttarakhand	U40109UR2001SGC025867	✅ Retain
UT	Uttarakhand	U24232UT1998PLC016093	✅ Add
DL	Delhi	U74899DL1990PTC039324	✅ Retain
PN — Pune

An NCLT Mumbai document explicitly identifies a certificate of incorporation issued by the Registrar of Companies, Pune, Maharashtra, containing the CIN U24233PN2003PTC017563. 
efiling.nclt.gov.in

Our existing implementation already supports this mapping correctly.

TZ — Coimbatore

An NCLT Chennai proceeding identifies Roots Industries India Private Limited, registered in Coimbatore, Tamil Nadu, with CIN U34300TZ1984PTC001458. MCA records independently contain additional TZ examples. 
nclt.gov.in
+1

This provides sufficient evidence to add TZ.

CT and LH

Chhattisgarh government records contain CT identifiers, while Ladakh government-hosted records contain LH identifiers. 
cgmsc.gov.in
+1

DN and DD

Government records demonstrate continued use of DN following the territorial merger. Company directories also contain recently incorporated companies using DD. 
cdn.s3waas.gov.in
+2

We should preserve these original codes instead of automatically converting them into a combined territorial abbreviation.

UR and UT

Both codes appear in documented company records, including government-hosted annual returns and SEBI documents. 
cdnbbsr.s3waas.gov.in
+1

1.2 Codes requiring further evidence
Code	Proposed location	Research finding	V1 decision
CG	Chhattisgarh	CT appears consistently in examined records	Exclude
LA	Ladakh	LH supported by government records	Exclude
DH	Dadra and Nagar Haveli and Daman and Diu	DN and DD observed	Exclude
UK	Uttarakhand	UR and UT supported	Exclude
DC	Delhi	Multiple recent secondary records found	Defer

We cannot conclude that these codes have never been used. We can conclude that our current evidence does not justify adding them under the stricter reference policy.

DC deserves special attention

I found multiple company directories reporting 2026 registrations containing DC.

Company or registration	CIN
Quaraura Ventures Private Limited	U93190DC2026PTC469745
Additional Delhi registration	U22208DC2026PTC471613
Additional Delhi registration	U20234DC2026PTC468990

One directory explicitly associates a DC identifier with RoC Delhi II. 
Company Profile
+2

This is stronger evidence than we previously had. However, these directories may share an underlying data source, and I could not independently confirm DC through an original MCA certificate or comparable government filing.

Given your preference for sufficient supporting evidence, I would defer DC for V1 and document the limitation. This carries a known risk of rejecting genuine recent Delhi identifiers.

1.3 Final changes to the existing state mapping

Considering our earlier research as well, we only need to add four entries to the current implementation.

New code	Display value
OD	Odisha
TS	Telangana
UT	Uttarakhand
TZ	Tamil Nadu

We retain OR, TG, UR, TN, PN and the other existing supported codes.

No year-dependent mapping rules. No automatic rewriting. No speculative alternative codes.

2. Are we overengineering by separating reference data?

This is a good point to reconsider my earlier architectural recommendation.

Your current application has approximately two main JavaScript modules, and neither is particularly large.

Splitting everything into six or seven modules would create additional navigation and coordination overhead.

However, separating reference data has a specific benefit in this project.

Consider what has changed during our research

Since reviewing the existing implementation, we have identified potential changes to:

Four location mappings.
Several classification descriptions.
Historical-year policy.
Unknown-code behaviour.
Duplicate handling.

Some of these are data changes, while others are behaviour changes.

Change	Nature
Add TS	Reference data
Add TZ	Reference data
Update NPL description	Reference data
Recognise malformed state codes	Validation logic
Detect duplicates	Batch logic
Reject future years	Validation logic

The reference data and validation behaviour have different reasons to change.

That is the practical justification for separating them.

Comparing our options
Consideration	Existing two modules	Three modules	Six or more modules
Simplicity	Excellent	Excellent	Moderate
Updating mappings	Easy	Very easy	Very easy
Independent testing	Good	Good	Good
Navigation overhead	Minimal	Minimal	Higher
Separation of concerns	Reasonable	Strong	Strong
Appropriate for three hours	Yes	Yes	Questionable

My recommendation is three JavaScript modules.

3. Final proposed architecture
File	Responsibility
index.html	Application structure
style.css	Styling and responsiveness
app.mjs	Events, state, rendering, filtering, pagination and downloads
checker.mjs	Normalization, validation, batch processing and CSV serialization
reference-data.mjs	Supported location codes and company classifications
checker.test.mjs	Automated regression tests
README.md	Usage, design decisions, references and limitations

Only one new application module is required.

I would keep CSV serialization inside checker.mjs for now. It is a small, independently testable function.

Similarly, we can retain filtering and pagination inside app.mjs.

There is no immediate need for:

A separate state management module.
Individual files for CIN and LLPIN validation.
A configuration management system.
A database.
An API.
A frontend framework.
A build tool.
4. What happens if MCA introduces a new code tomorrow?

Suppose MCA introduces a hypothetical new location code, XY.

Assume we have verified it through an authoritative publication.

With the proposed architecture, the maintenance workflow would be:

Add the verified mapping to reference-data.mjs.
Add a regression test using an authentic example.
Document the supporting source.
Run the existing tests and redeploy.

The following components should require no modification.

Component	Modification required?
Reference data	Yes
Regression tests	Yes
Documentation	Yes
CIN parsing logic	No
LLPIN validation	No
Results rendering	No
Filtering	No
Pagination	No
CSV serialization	No

This assumes MCA introduces another code following the existing two-letter structure. A change to the identifier format itself would require validation changes.

An additional clarification is that the application would still require a redeployment for updates. We are building a maintainable static application, and it will not automatically discover new MCA rules.

For this assignment, that is an acceptable trade-off.

5. Smallest meaningful validation improvements

I would finalise the following changes.

Change 1 — Separate structural checks from reference lookups
Input	Result	Reason
KA	Valid	Recognised location
TS	Valid	Supported alternative
K1	Invalid	State must contain two English letters
ZZ	Invalid	Unrecognised location in supported reference data
PTC	Valid	Recognised classification
P1C	Invalid	Classification must contain three English letters
XYZ	Invalid	Unrecognised classification

This requires a small adjustment to our existing segmented validation.

No sophisticated validation engine is necessary.

Change 2 — Keep binary validity and independent warnings

The primary result remains:

Valid
Invalid

Additional information remains independent.

Situation	Primary result	Additional information
Correct identifier	Valid	None
Unusually early year	Valid	Warning
Future year	Invalid	Error
Unknown state	Invalid	Reference error
Repeated valid identifier	Valid	Duplicate
Repeated invalid identifier	Invalid	Duplicate

This preserves FileSure's requested binary output.

Change 3 — Remove the arbitrary historical-year rejection

I recommend finalising the following simple policy.

Year	Decision
Non-numeric	Invalid
0000	Invalid
Future year	Invalid
0001–1856	Valid with independent plausibility warning, if other checks pass
1857–current year	No year-related error or warning

The 1857 threshold remains a documented product heuristic. It is not an official MCA minimum.

We should retain the existing dynamic Indian calendar year calculation.

Change 4 — Preserve original input

Every processed identifier should retain:

Original input.
Normalized identifier.
Original line number.

This improves spreadsheet reconciliation and duplicate analysis with minimal additional complexity.

Change 5 — Detect duplicates using a Map

The existing batch loop is already the correct place to implement this.

We only need to maintain the first occurrence of each normalized identifier.

Line	Input	Duplicate reference
1	ABC-1234	—
2	abc-1234	Line 1
3	XYZ-4567	—
4	ABC-1234	Line 1

This preserves average linear processing complexity.

We should also detect repeated invalid entries.

Change 6 — Preserve reliably extractable fields

When a correctly sized CIN contains one malformed segment, retain the remaining reliable fields.

Example:

U72900KA2020PTC12345A

Field	Output
Status	Invalid
Entity	Company
Listing	Unlisted
State	Karnataka
Year	2020
Classification	Private limited
Error	Registration must contain six digits

For incorrect-length identifiers, avoid extracting potentially shifted fields.

Change 7 — Refine classification descriptions

Retain all twelve supported codes.

Code	Recommended display
PLC	Public limited
PTC	Private limited
OPC	One Person Company
GOI	Union government company
SGC	State government company
FTC	Private limited, foreign-linked classification
FLC	Public limited, foreign-linked classification
ULL	Unlimited liability (Public)
ULT	Unlimited liability (Private)
GAP	Guarantee and association (Public)
GAT	Guarantee and association (Private)
NPL	Not-for-profit company

We do not need an additional public/private column. The classification field already communicates the information available from the identifier.

6. What I would deliberately leave unchanged

This is equally important for a time-constrained assignment.

Existing decision	Verdict
Vanilla JavaScript	Keep
ES modules	Keep
Browser-only processing	Keep
Segmented validation	Keep
Existing LLPIN validation	Keep, refine diagnostics only if necessary
Indian timezone calculation	Keep
Current pagination of 25 records	Keep
Filter before pagination	Keep
Export filtered records across pages	Keep
Clear stale results after edits	Keep
Formula escaping in CSV	Keep
Existing deployment approach	Keep

I would also postpone advanced features such as sorting, configurable page sizes, Web Workers, file imports, virtual scrolling and live registry integration.

They are unnecessary for the current assignment scope.

7. Minimum regression testing plan

Before considering these changes complete, I would require focused regression coverage.

Category	Essential cases
Location mappings	OD, OR, TS, TG, UT, UR, TZ, TN, PN
Unknown locations	ZZ, K1, 1A
Classifications	All twelve supported codes
Unknown classifications	XYZ, P1C
Years	0000, 1850, 1857, current, future
Normalization	Lowercase and surrounding whitespace
Duplicates	Valid, invalid and normalized duplicates
Partial extraction	One malformed CIN segment
Batch processing	Blank lines, original line numbers, mixed records
CSV	Original input, warnings, duplicate references, escaping
Performance	Existing 10,000-row regression test
Browser workflow	500 records, filters, pagination and editing

These tests provide more value than introducing additional architectural layers.

8. Final agreed implementation scope

I would freeze the scope at this point.

Priority	Change	Estimated effort
P0	Reference-data module and verified mappings	10 min
P0	Structural and reference validation distinction	10 min
P0	Year policy and independent warnings	5–10 min
P1	Original input and duplicate tracking	10 min
P1	Partial field extraction	10 min
P1	Integrate results with UI and CSV	15–20 min
P1	Regression tests	20–30 min
P2	Documentation updates	5–10 min
	Estimated total	85–110 min

These are planning estimates for improving your existing implementation, excluding a substantial visual redesign.

Final engineering decision

Add one module. Retain the existing architecture. Improve the correctness and consistency of the data flowing through it.

That gives you a straightforward explanation for your evaluator:

During research, I discovered that historical and alternative CIN codes were more complex than my initial lookup table suggested. I separated reference data from validation logic so that newly verified codes could be supported without rewriting the parser. I retained binary validity, introduced independent warnings and preserved source information for bulk spreadsheet workflows. I kept the application dependency-free because all required checks could be performed locally.

That is a proportionate engineering solution for a three-hour assignment.

No implementation changes have been made. The proposed scope is now finalised for discussion.
~~~~~~

### Links

- <https://efiling.nclt.gov.in/nclt/public/order_view.php?path=L0VmaWxlX0RvY3VtZW50L25jbHRkb2MvY2FzZWRvYy8yNzA5MTM4MTI2NTQyMDIxLzA0L09yZGVyLUNoYWxsZW5nZS8wNF9vcmRlci1DaGFsbGFuZ2VfMDA0XzE3NjYxMjEyMjM0MDQ2MTQyODQ2OTQ0ZGYwN2RiZTFmLnBkZg%3D%3D&utm_source=chatgpt.com#page=14>
- <https://nclt.gov.in/gen_pdf.php?filepath=%2FEfile_Document%2Fncltdoc%2Fcasedoc%2F3305118010152024%2F04%2FOrder-Challenge%2F04_order-Challange_004_1715341366536105094663e083665713.pdf&utm_source=chatgpt.com#page=3>
- <https://cgmsc.gov.in/AboutCGMSC?utm_source=chatgpt.com>
- <https://cdn.s3waas.gov.in/s35878a7ab84fb43402106c575658472fa/uploads/2024/01/2024011260.pdf?utm_source=chatgpt.com#page=1>
- <https://cdnbbsr.s3waas.gov.in/s303412aef4dcdee4f934f7bf599f89783/uploads/2025/05/202505051552373008.pdf?utm_source=chatgpt.com#page=3>
- <https://www.thecompanycheck.com/company/quaraura-ventures-private-limited/U93190DC2026PTC469745?utm_source=chatgpt.com>

## 5 · You

~~~~~~text
I'm comfortable with separating the reference data now because we have an actual reason to maintain it independently.

Let's proceed with the proposed changes. Keep the existing UI design and architecture intact, and avoid introducing unnecessary dependencies.

One thing I'm concerned about is partial field extraction. If an identifier is invalid but we're still displaying some decoded information, could that mislead users into trusting it? Make sure the interface clearly distinguishes extracted information from verified validity.

Also, duplicates and warnings should remain independent of the primary validity status.

Before implementing the fixes, write regression tests that demonstrate the existing failures. Then implement the changes and rerun those tests so we can see what actually improved.

Finally, explain which files changed, why they changed, and whether any existing functionality was affected. Don't deploy anything until we've reviewed the results.
~~~~~~

## ChatGPT

~~~~~~text

Implemented the agreed changes against GitHub commit 9c9d1ad, keeping the existing design, vanilla JavaScript architecture and dependency-free application.

All 29 regression tests now pass. Nothing has been pushed to GitHub or deployed to Vercel.

The ZIP includes the updated application, regression tests, before-and-after test logs, browser checks and a patch showing every code change.

1. Regression testing — Before and after

I followed the test-first approach you requested.

Testing stage	Total	Passed	Failed
Original implementation and original tests	10	10	0
Original implementation and expanded tests	29	14	15
Updated implementation and expanded tests	29	29	0

The expanded test file remained unchanged between the failing and passing runs. I verified this using its SHA-256 checksum.

Two original test expectations were updated to reflect our revised year policy and expanded result structure. Nineteen additional tests were introduced.

What actually improved?
Regression case	Before	After
OD — Odisha	❌	✅
TS — Telangana	❌	✅
UT — Uttarakhand	❌	✅
TZ — Tamil Nadu	❌	✅
Distinguishing malformed and unknown codes	❌	✅
Historical-year warnings	❌	✅
Preserving reliable partial information	❌	✅
Preserving original input	❌	✅
Normalized duplicate detection	❌	✅
Independent warnings and duplicates	❌	✅
Revised classification descriptions	❌	✅
CSV duplicate and warning information	❌	✅
Spreadsheet formula protection after whitespace	❌	✅
Existing 10,000-record test	✅	✅

The 15 failing tests represent overlapping scenarios, rather than 15 distinct software defects.

2. Partial extraction and user trust

Your concern about displaying partial information influenced the implementation directly.

Consider this identifier:

U72900KA2020PTC12345A

The registration number contains a letter.

Previously, the application discarded all decoded fields.

The updated interface presents the following information in the existing result card.

Line 1 — U72900KA2020PTC12345A — 🔴 Invalid

Registration number (16–21) must contain six digits.

▸ Partial data · unverified

The partial information is collapsed by default. When the user expands it, they see an explicit qualification.

This CIN failed validation. These fields come from the entered text only. Check the source record before use.

Extracted field	Value
Listing	Unlisted
State	Karnataka
Year	2020
Company type	Private limited
Industry	72900

The damaged registration field is omitted.

Safeguards implemented
Invalid status remains visible.
Errors appear before partial information.
Partial fields require deliberate expansion.
Only successfully decoded segments are displayed.
Incorrect-length identifiers receive no partial decoding.
Identifiers containing internal whitespace receive no partial decoding.
CSV explicitly labels partial results as unverified.

This prevents extracted information from appearing equivalent to a successful validation.

Even valid identifiers remain subject to the existing MCA verification disclaimer.

3. Warnings and duplicates remain independent

The application continues to use exactly two primary validity outcomes.

🟢 Valid
🔴 Invalid

Warnings and duplicates are separate attributes.

For example, consider this batch:

The resulting behaviour is:

Line	Validity	Warning	Duplicate
1	Valid	Early year	—
2	Valid	Early year	Line 1
3	Invalid	Early year	—
4	Invalid	Early year	Line 3
5	Valid	—	—

The summary counts are:

All	Valid	Invalid	Warnings	Duplicates
5	3	2	4	2

The primary counts always satisfy:

Total
=
Valid
+
Invalid
Total=Valid+Invalid

Warnings and duplicates overlap these categories.

I added Warnings and Duplicates filters using the existing filter-button design.

4. Updated architecture

Only one new application module was introduced.

Module	Responsibility
reference-data.mjs	Supported location and classification mappings
checker.mjs	Parsing, validation, duplicate detection and CSV serialization
app.mjs	Events, state, rendering, filtering and pagination

No React, backend, database, external runtime dependencies or build tools were introduced.

What happens when MCA introduces a new code?

For a new code following the existing structure, you only need to:

Add its verified mapping to reference-data.mjs.
Add a regression case.
Document the supporting evidence.

The parser, rendering, filters and CSV logic remain unchanged.

This is the maintainability improvement we were targeting.

5. Files changed

Seven project files were affected, including one new application file.

File	Change	Reason
dist/reference-data.mjs	New	Independently maintain mappings
dist/checker.mjs	Updated	Validation, warnings, partial extraction, duplicates and CSV
dist/app.mjs	Updated	Display new information and independent filters
dist/index.html	Minor update	Explain validation policies in the format guide
dist/style.css	Minor update	Style warnings and expandable partial information
tests/checker.test.mjs	Expanded	Regression coverage
README.md	Updated	Document architecture, evidence and limitations

The review package also includes an evidence/ directory containing:

baseline.txt — original test run.
before.txt — expanded failing test run.
after.txt — expanded passing test run.
browser.txt — browser verification results.
browser-check.js — reproducible browser checks.
changes.patch — exact source changes.
REVIEW.txt — local review instructions.

I verified that applying the patch to the original source reproduces the updated project files.

6. Browser and bulk-processing verification

I tested the updated application locally using an embedded Chromium 83 browser after discovering that the standalone Chromium installation was unavailable.

Browser scenario	Result
Sample identifiers	✅ Passed
Clear input	✅ Passed
Empty input handling	✅ Passed
Format guide	✅ Passed
Ctrl + Enter shortcut	✅ Passed
Independent validity counts	✅ Passed
Overlapping warnings and duplicates	✅ Passed
Partial information hidden by default	✅ Passed
Expanding reliable fields	✅ Passed
Malformed-length handling	✅ Passed
Warning and duplicate filters	✅ Passed
Stale results cleared after editing	✅ Passed
500-record batch	✅ Passed
Filtered pagination	✅ Passed
CSV containing all 45 filtered records	✅ Passed
Bulk test results
Metric	Observed
Total identifiers	500
Valid	455
Invalid	45
Records per page	25
Total pages	20
Invalid filter pages	2
Records exported under Invalid filter	45

The browser test inspected the generated CSV content before the download save action.

I have not independently verified the final visual rendering on mobile devices or imported the CSV into Microsoft Excel. Those remain review items.

7. Was existing functionality affected?

The existing application workflow is preserved.

Existing functionality	Outcome
Browser-only processing	Preserved
Original visual design	Preserved, with small additions
Result cards	Preserved
Sample data	Preserved
Existing LLPIN validation	Preserved
Keyboard shortcut	Preserved
Pagination	Preserved
Filtered export	Preserved
Leading-zero handling	Preserved
Dynamic Indian calendar year	Preserved
Existing deployment	Unchanged

There are three intentional behavioural changes worth highlighting.

A. Historical years

Years from 0001 through 1856 now produce an independent warning, provided the other validation checks pass.

0000 and future years remain invalid.

B. Location mappings

OD, TS, UT and TZ are now supported.

CG, LA, DH, UK and DC remain outside the supported reference list pending stronger evidence.

C. CSV structure

The original eleven columns remain in their existing order. Four additional columns have been appended:

Original input
Warnings
Duplicate of line
Extraction

This preserves the existing column positions, although consumers requiring exactly eleven columns will need to accommodate the additional fields.

8. How to review locally

Extract the ZIP and open its root directory.

Run the automated tests:

Bash
node --test

Start the application:

Bash
python -m http.server 8000 --bind 127.0.0.1 --directory dist

Open http://127.0.0.1:8000.

I recommend reviewing this particular batch first because it demonstrates most of our important decisions together.

Plain text
L17110MH1973PLC019786
U24201TS2025PLC203148
U23935OD2024GOI045884
U34300TZ1984PTC001458
U72900KA1850PTC123456
U72900KA1850PTC12345A
u72900ka1850ptc12345a
U72900ZZ2020PTC123456
U72900K12020PTC123456
ABC-1234
abc-1234
ABC1234

Expected counts:

Total	Valid	Invalid	Warnings	Duplicates
12	7	5	3	2
Final assessment

The implementation now has stronger validation, independently maintainable reference data, safer partial extraction and improved spreadsheet traceability without substantially increasing architectural complexity.

The updated version is ready for your review. Your GitHub repository and live Vercel application remain untouched.

Confirmed browser network isolation
ChatGPT’s browser
Completed
FileSure-regression-review.zip
~~~~~~
