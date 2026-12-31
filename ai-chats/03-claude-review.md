# CIN and LLPIN checker review

[Claude shared conversation](https://claude.ai/share/311aaaab-21c4-46aa-88a7-e3d7716e9e37)

## User

~~~~~~text
I'm working on a take-home assignment for FileSure where I had to build a bulk CIN and LLPIN checker for Indian companies and LLPs.
I've used ChatGPT for research, architecture and implementation so far, but I wanted an independent perspective before submitting my project.
Repository: https://github.com/samradhi-kaushal/cin-llpin-checker
Live application: https://cin-llpin-checker-delta.vercel.app/
I've attached the original assignment requirements and the latest implementation. The ZIP contains some improvements that haven't been deployed yet, so consider it the latest version.
One thing I've been wondering about is whether passing all 29 regression tests actually means my validation logic is correct. Since the same AI helped me write both the implementation and the tests, isn't there a possibility that both share the same incorrect assumptions?
Can you approach this as an independent evaluator and come up with your own test cases before looking at the existing ones?
I'm particularly interested in situations where the application might accept an invalid identifier or reject a genuine one. Also, what happens when users paste messy spreadsheet data, unusual characters, historical identifiers or extremely large datasets?
I'd also like you to evaluate the application from the perspective of a CA or lawyer who might use it regularly. Is there anything that seems technically correct but could be confusing or misleading in practice?
Please challenge my decisions wherever necessary and support your findings with reproducible examples. Clearly mention what you've actually tested and what you've only identified through code inspection.
Don't modify anything yet. Let's understand the problems first and then decide which ones are worth fixing.
~~~~~~

- <https://github.com/samradhi-kaushal/cin-llpin-checker>
- <https://cin-llpin-checker-delta.vercel.app/>

## Claude

~~~~~~text
I’ll write my own test cases from the identifier rules first, then run your code against them, and only after that open your tests. Nothing in your project will be modified.

Read a file, ran a command

Before reading any code or tests, I’ll check the identifier formats against outside sources, so my expected results don’t come from your implementation.

Searched the web

Those results mention new RoC codes from February 2026. If that’s right it matters a lot, so I’ll confirm it and check LLPIN and FCRN formats too.

Searched the web

The new codes are real: several 2026 company records carry DC, MR, UW and WR, and also PN and TZ. Now I’ll write down my expected verdicts, before opening a single file of yours.

Ran a command

Your code is open now; your tests still aren’t. One gap already stands out in the state table, so next I’ll run all my cases.

Ran a command

Two things in the GitHub history need a look: the newest commits say “Change greeting from Hello to Goodbye”, which doesn’t sound like this project. I’ll check those, then your tests.

Ran a command

Your tests confirm the concern: one of them asserts that DC must be rejected. Next I’ll measure how much the 29 tests would catch, then drive the real UI in a browser.

Ran 4 commands, read a file

Last, I’ll check what’s actually deployed, because GitHub is behind your ZIP.

Read a page, ran a command

No, 29 passing tests don’t show your validation is correct. Your latest code rejects real company numbers, and one test requires it to.

I wrote 57 cases from outside sources before opening your code or tests. I changed nothing in your project.

Fix before submitting

1. New 2026 codes are rejected (tested). Since 16 February 2026, new CINs can carry DC, MR, ME, UW and WR. All four that I tried came back Invalid: 
falconebiz

Paste this	Outside evidence
U62020UW2026PTC256589	Listed as a company incorporated in July 2026
U46410DC2026PTC469901	Incorporated March 2026
U46909MR2026PTC483047	Incorporated November 2026
U82910WR2026PTC293823	In an April 2026 registration list 
XCENTIC TECHNOLOGIES PRIVATE LIMITED - 2026 Company Profile - Tracxn
 +3

These sources are company directories, not MCA itself, so check one or two on the MCA portal. I saw no sample record for ME.

2. The live site is behind your ZIP (tested). GitHub’s code also rejects TS, OD, UT and TZ, so genuine Telangana and Odisha companies can fail. The live page text matches that older version, though I couldn’t run the live checker itself.

3. Impossible years get a green “Valid” (tested). L17110MH1700PLC019786 passes with a warning, and so does year 0001. The older code rejected anything before 1850, which I’d restore.

Why the tests missed this
One test asserts that DC is unsupported, so fixing the bug will “break” the suite.
I deleted each state and company-type code one at a time. For 34 of 54, including Delhi, Gujarat and West Bengal, all 29 tests still passed.
Your chats show ChatGPT found DC records, then advised deferring them. I found no mention of UW. This is a strong, honest “what the AI got wrong” story for your video.
Messy pastes (tested)
Input	What the user sees
CIN with quotes, or a trailing , or ;	“Too long”
CIN with an invisible zero-width space	“Too long (22 characters)”, though it looks like 21
Name and CIN copied from two Excel columns	“Too long”
AAA–1234 (Word’s dash)	Two errors for one problem
Letter O typed for zero	“Must contain digits”, without pointing to the O

I’d strip quotes, trailing punctuation and invisible characters, and say what was removed.

As a CA would see it
“Valid” overstates it. A made-up number with a plausible shape passes. “Format OK” is safer.
Export follows the selected filter (tested). With Invalid selected you get only those 3 rows, but the button just says “Export CSV”.
Excel may drop leading zeros from industry and registration numbers (inspection only; I didn’t open it in Excel).
Listing and state can be out of date. They reflect what’s written in that CIN, so label them that way.
All-zero serials pass (AAA-0000, ...PLC000000). I’d add a warning.
What held up
Ordinary valid and malformed CINs behaved as expected, apart from the problems above.
At 1280px and 375px there was no sideways scrolling, and the layout looked clean. I saw no page errors or outside network requests.
10,000 rows were quick. At 100,000, one keystroke took 1.8 s, and at 300,000 about 5 s. I’d leave that or add a row limit.
Before you send it (due tomorrow night, 1 January)
Your two commits that add the AI chats are titled “Change greeting from ‘Hello’ to ‘Goodbye’” and similar. A reviewer will notice, so be ready to explain it.
The assignment asks for every AI conversation, so export this one into ai-chats too.

My suggested order is the new codes and their test, the year limit, deploy, then paste cleanup and the “Format OK” and export labels. Which of these do you want to take on?
~~~~~~

- <https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html>
- <https://tracxn.com/d/legal-entities/india/xcentic-technologies-private-limited/__cdBr0ordeuaYvnIB6MbrDqizEqtzXq4zqO-W7eRMy8c>

## User

~~~~~~text
The finding about 34 out of 54 mappings is particularly interesting. I was assuming that 29 passing tests gave us reasonably good coverage, but clearly that's not necessarily true.
Can you explain how you performed that experiment? Is this essentially mutation testing? How can we improve our tests without simply copying the entire lookup table into the test file and potentially repeating the same mistakes?
Regarding the new 2026 codes, ChatGPT had previously recommended excluding DC because the supporting evidence was insufficient. Now you're suggesting including it along with several other codes.
Before we change anything, can you independently verify these against MCA notifications, government publications or actual incorporation certificates? I'm particularly curious about ME because you mentioned that you couldn't find a real example.
Also, why exactly are we choosing 1850 as the minimum incorporation year? Is there historical or regulatory evidence supporting that boundary, or are we introducing another arbitrary assumption into our validator?
I'd like us to establish the evidence behind these decisions first. Let's leave the UI improvements and paste handling for the next discussion. Don't modify the code yet.
~~~~~~

## Claude

~~~~~~text
I’ll check primary sources for both the new codes and the 1850 date, and re-check the experiment so I can explain exactly what it measured.

Searched the web, read a page

The notification creates the offices but never mentions two-letter CIN codes, so it can’t settle this alone. Next I’m looking for documents that show the codes themselves.

Searched the web

ME does have examples, so my earlier gap was a search gap. These are still directories, though, so I’ll look for official or first-party documents.

Searched the web

That BSE filing is strong: a listed company quoting a UW CIN from its subsidiary’s certificate. I’ll look for the same kind of filing for the other four.

Searched the web

Last, the 1850 boundary: whether there’s a legal basis for it, and whether any real CIN predates it.

Searched the web

Before explaining the experiment I’ll re-run it in a scratch copy, adding a nastier variant: keep each code but give it the wrong name.

Ran a command

Yes, it was a small, hand-made form of mutation testing. On evidence, DC and UW now have solid support, MR, ME and WR have weaker support, and 1850 is a policy choice, not a rule I can find.

The experiment

A script made one deliberate error in reference-data.mjs, ran node --test, restored the file and moved to the next code. If the tests still passed, the error “survived”. I re-ran it just now on a scratch copy:

Deliberate error	Survived, out of 54
Delete a code	34
Keep the code, give it the wrong name	37

With the second kind, PTC, the most common type in your samples, can show the wrong label and everything passes. One test loops through all 12 company types but checks only state and listing.

This mutated only the lookup tables, not the parser, and says how sensitive your tests are, not how many mappings are wrong.

Better tests
Use sourced examples. For each code, keep a real CIN, the expected label and the source link. You still write expectations down, but they come from a record, not from your table.
Run a large MCA dataset through the checker and group rejections by code. This can find codes nobody thought to add, if the data is recent enough.
Assert valid and type in that loop, and stop asserting that DC is unsupported.
The new codes

The official notification establishes the new Registrar offices, including Delhi-II, Mumbai-II, Nagpur and Kolkata-II. I read a republished copy, and it defines no two-letter CIN codes. I found no MCA publication that does. 
ibclaw

Code	Best evidence found	Strength
UW	A BSE filing giving U64990UW2026PTC261195 for a new subsidiary	Strong
DC	A BSE filing giving U72100DC2026PTC476416	Strong
ME	Directory entries such as U62011ME2026PTC477614, RoC Nagpur	Moderate
MR	A directory entry for U46909MR2026PTC483047	Moderate
WR	Directory lists such as U10612WR2026PTC297722	Moderate 
(CIN: L67120GJ1994PLC115132) Member: NSE, BSE, MCX, NCDEX & MSEI Depository
 +4

I was wrong to leave ME in doubt; a better search found several examples. I haven’t seen a certificate image or queried the MCA portal. Matching each code to an office is my inference.

I’d accept all five, since calling a real company “Invalid” is the worse error. For a stricter standard, look up the ME, MR and WR examples on MCA first. ChatGPT’s caution on DC was reasonable if directories and a newspaper notice were all it had, but the filing changes that.

1850

I suggested it because your older code used it, without checking. What I found since:

A legal history article says Act XLIII of 1850 was India’s earliest company registration law. I haven’t read the Act itself. 
vidhiadda
One dataset of registered companies starts at 1857. 
dataful
I found no MCA rule setting a minimum year.

So 1850 is defensible but not proven. My recommendation is to mark years before 1850 Invalid, document it as your own policy, keep the warning for 1850–1856, and word the error as “predates India’s first company registration law”. If you’d rather not reject without an MCA rule, use a “Needs review” status instead.

The two decisions for you are whether directory evidence is enough for ME, MR and WR, and whether early years are “Invalid” or “Needs review”.
~~~~~~

- <https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/>
- <https://www.bseindia.com/xml-data/corpfiling/AttachLive/97e873af-587b-487e-aa74-f770080ef4c8.pdf>
- <https://vidhiadda.com/from-colonial-legacy-to-modern-regulation-tracing-the-legislative-evolution-of-mismanagement-and-oppression-of-minority-in-company-law-vis-a-vis-england-and-india/>
- <https://dataful.in/datasets/21564/>

## User

~~~~~~text
I think the mutation testing results are a good reminder that we should be testing the correctness of the decoded information as well as the validity of the identifier.
Let's include DC and UW after documenting the supporting filings. For ME, MR and WR, I'm still hesitant to rely entirely on commercial directories. Is there a possibility that multiple directories are actually pulling information from the same underlying dataset, making them look like independent sources when they aren't?
Also, regarding the year restriction, I don't think we should present 1850 as an official MCA rule when we haven't established that. Let's treat it as a documented plausibility policy, reject years before 1850 and retain warnings for 1850–1856.
I'd also like to improve our regression tests using independently sourced examples and rerun the mutation testing afterwards to measure the improvement.
Coming back to your earlier suggestion about messy spreadsheet inputs, wouldn't automatically removing quotes, punctuation and invisible characters introduce a risk of silently correcting an identifier that the user actually entered incorrectly?
Where should we draw the line between helpful normalization and modifying user data? How would you handle this while preserving the original input for auditability?
Let's discuss these remaining decisions before implementing the fixes.
~~~~~~

## Claude

~~~~~~text
Yes, that risk is real. Before answering, I’ll make one more attempt to find first-party documents for the three codes, so we aren’t deciding on directories alone.

Searched the web

Yes, they very likely share one source. The directories present their records as MCA data, so five of them agreeing is one witness repeated, not five. My “Moderate” rating for ME, MR and WR shouldn’t rise with the number of listings.

I searched again and found no first-party filing for those three.

ME, MR and WR

Look up one of each on the MCA portal, and record the date and result:

U62011ME2026PTC477614
U46909MR2026PTC483047
U10612WR2026PTC297722

If you can’t, I’d show these as “Needs review”: the code is reported in directories but we haven’t confirmed it. Calling them Invalid would claim more than we know.

One caveat on DC and UW too: the filings show the codes are in use, but don’t by themselves prove which office or state each means. Document “code exists” and “code maps to this state” separately, with the second resting on inference.

Year rule

Agreed. The tests should pin 1849 as invalid, 1850 and 1856 as valid with a warning, and 1857 as valid without one. The message could read: “Year 1700 is before 1850, the earliest this checker accepts. This is our plausibility limit, not an MCA rule.”

Tests

Take each expected value from the source document, never from your table, and write the tests before changing the code, so DC and UW fail first. Then run the same two mutation checks against the baseline of 34 and 37 survivors out of 54. Some rare codes may have no good source. Leave those surviving and list them.

Cleanup versus correction

You’re right, and my earlier suggestion was too broad. I’d never change a letter or digit automatically.

Input problem	Action
Outer spaces, lowercase	Accept, as now
Zero-width characters	Remove and say so
One matching pair of outer quotes, or one trailing , or ;	Remove and say so
Unusual dash, missing hyphen, inner spaces	Keep Invalid and suggest a value
O for 0, look-alike letters from other alphabets	Keep Invalid and point to the character
Several columns or identifiers on a line	Keep Invalid and suggest the likely identifier, without picking it silently

Even the “safe” removals can hide a problem in the source spreadsheet, which is why each one should be visible on the row.

For audit:

Leave the text box exactly as pasted.
Keep Original input, Identifier checked, Changes made and Suggestion as separate fields.
Name invisible characters, such as “removed zero-width space (U+200B)”, because the before and after look identical.
Note that your CSV adds an apostrophe to formula-like input for safety, so that column isn’t always character-for-character original.

A suggestion should only become the checked value when the user edits the input and runs it again. That is less convenient than a one-click fix, but much easier to defend to a CA.

Proposed order
Add the sourced tests.
Add DC and UW, and apply the year rule.
Settle the other three codes.
Re-run the mutation checks, then deploy.
Do paste cleanup only if time remains, since the submission is due tomorrow night.

Shall I start with steps 1 and 2, leaving ME, MR and WR until you’ve tried the MCA lookup?
~~~~~~

## User

~~~~~~text
Yes, let's proceed with steps 1 and 2.
For now, leave ME, MR and WR pending verification. I don't want to introduce a third primary status because FileSure explicitly asks for valid or invalid. Could we retain the binary verdict while displaying a separate reference verification warning for these cases?
Regarding input normalization, let's keep automatic changes limited to lowercase conversion and surrounding whitespace. For everything else, provide actionable suggestions without modifying the original identifier. I think preserving data integrity is more important here than saving the user an extra click.
Also, while improving the tests, I want to understand whether achieving a 100% mutation score is even a meaningful goal for this application. Could we end up writing unnecessarily rigid tests just to improve that number?
Please implement the agreed changes, rerun the regression and mutation tests, and compare the results before and after. Explain any surviving mutations and whether they represent genuine risks.
Keep the application dependency-free and preserve the existing design. Don't push or deploy anything yet. I want to review the final changes first.
~~~~~~

## Claude

~~~~~~text
I’ll work on a copy of your ZIP: read the two filings, find example data that wasn’t derived from your table, write the tests first, then make the changes. Nothing will be pushed or deployed.

Read a file, used a tool,
 1 failed

BSE blocks direct fetching, so I’ll document the filings from the search text and say so. Next, I’m looking for MCA company data that’s reachable from here.

Ran 3 commands

Those repositories are mostly API clients or other applicants’ work, so I won’t use them as evidence. Registry listing pages that print the state in its own column are a better independent source.

Read a page

That page publishes MCA monthly data with state in its own column, which makes a useful second source. Two more searches for the rarer company types and states.

Searched the web

I’ve stopped searching: there are no good independent records for several rare codes, so those gaps will be listed, not papered over. Tests come first.

Ran a command

The new tests fail for the right reasons: DC, UW, the year rule, pending codes and suggestions. Now the changes.

Ran a command

Both failures come from the new changes field and CSV columns, so these are deliberate shape changes. I’ll update those two assertions and then run the mutation comparison.

Ran a command

All 52 tests pass. One last check in a real browser, including speed with many invalid lines since each now gets a suggestion attempt, then I’ll package it.

Ran a command, read a file, shared files

I’ve made the changes: all 52 tests pass, and far fewer mapping errors now go unnoticed. Nothing has been pushed or deployed. The updated project is in FileSure-updated-for-review.zip, and the diff is in review-changes.patch.

What changed
DC and UW are accepted, with their filings noted in the README.
Years before 1850 are Invalid, and 1850–1856 carry a warning, both described as our own policy.
ME, MR and WR show Valid with a “Reference check pending” warning, and the state is marked “(unconfirmed)”. You asked for a binary verdict but didn’t say which one, so please confirm this.
Only case and surrounding spaces are changed. Other problems stay Invalid, with a suggested value where one would pass.

It’s still dependency-free and looks the same apart from the new suggestion text. I checked it at phone width, not desktop.

Before and after
Planted error	Before	After
Code deleted, not noticed	34 of 54	17 of 59
Wrong label, not noticed	37 of 54	22 of 59

The total grew because of the five new codes, all of which are covered. I also planted a few logic errors; two survived.

What survived
Survivor	Real risk?
States AN AR AS CH CT DD DN GA HP LD MN ML MZ NL PY SK TR	Yes. A typo in these would ship. I didn’t get an independent record for them.
Wrong labels for GOI GAP GAT ULL ULT	Yes, though I expect these types are less common.
Registration number “any length”	No. The 21-character check already forces six digits, so behaviour is identical.
Removing the 200-character cap on suggestions	Minor. It mainly protects speed.
Is 100% worth chasing?

No. The registration survivor can’t be killed by any test without changing the code. You could also kill every mapping error by pasting the table into a test, which would score well and prove nothing.

A better goal is that every survivor is explained, and common codes have an independent record. CT, CH, AS, GA and HP are the ones I’d source next.

A “killed” error also doesn’t mean the value is right. Some older tests pin labels that came from the same AI as the code. Sources disagree on FLC (“financial lease” or “foreign subsidiary”), so verify it.

Limits of the evidence
BSE blocked direct downloads, so I read the filing text through search results. Open the DC and UW links and save copies.
The filings show those codes exist. Mapping them to Delhi and Uttar Pradesh is inferred from the Registrar notification.
Several new test records come from one commercial republisher of MCA data. That is independent of your table, but it isn’t MCA itself.

I also updated a few old tests: they expected DC to fail and pre-1850 years to pass, or didn’t include the new output fields. I added a validity check to the company-type loop. Please review those edits in the patch.

FileSure updated for review
ZIP
Review changes
PATCH
~~~~~~

## User

~~~~~~text
I reviewed the updated implementation and noticed something interesting while testing the suggestion logic.
When I enter AAA-1234 BBB-1234, it correctly tells me to separate the identifiers. But when I enter AAA-1234 AAA-1234, it suggests extracting just one identifier.
Is this happening because we're using a Set to remove duplicate matches before counting them? Wouldn't following that suggestion potentially cause someone to lose a record?
Also, what if one identifier is valid and the other is slightly malformed, like AAA-1234 BBB1234? I don't think we should suggest extracting only the valid one without acknowledging the remaining input.
Regarding ME, MR and WR, I'm comfortable retaining the binary verdict with a prominent reference verification warning, provided we explicitly explain that validity refers to format checks and the state mapping remains unconfirmed.
I'm satisfied with the mutation testing improvement. I don't think chasing 100% coverage is justified for this assignment.
Please investigate these suggestion edge cases, add regression tests, and perform one final desktop and mobile usability review. Also check whether the filtered CSV export button clearly communicates what will be downloaded.
Keep the changes minimal. Once everything is verified, provide the final project ZIP, updated README and test results. Don't deploy anything yet.
~~~~~~

## Claude

~~~~~~text
You’re right about the Set, so I’ll reproduce both cases, check for related ones, and then fix them.

Ran 2 commands, read a file

The phone view shows another problem: “Remove spaces or tabs inside the identifier” sits above a two-record line, and following it could merge the records. I’ll reword it and then check desktop.

Ran a command
~~~~~~
