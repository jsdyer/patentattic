# Patent Attic

[Search Patent Attic](https://coolcode.ca/patentattic/) by application number, applicant, title or IPC classification. The default collection is CIPO’s weekly pre-grant queue. A separate collection preserves 22 selected Canadian technology publications and their drawings.

<!-- coolcode:guide -->
Search 3016489 to inspect the Gearing System application in the November 17, 2026 pre-grant edition, or G01S to find applications in its IPC subclass. Each queue entry identifies the final fee date, applicant, classification and queue position. Enter CA 116463 in the stamped-number finder to read the Robertson screw grant of February 2, 1909. For the historical collection choose Selected technology publications and search Autofocus.
<!-- /coolcode:guide -->

The November 17 workbook contained 14,556 distinct applications. CIPO updates the queue as applications are processed, so a later edition may drop a number. Check the linked Canadian Patents Database record for later grants and status. A queue position is specific to that edition. The date displayed on a queue card is the final fee receipt date. Dates in the separate curated collection are publication dates.

[Look up a stamp](https://coolcode.ca/patentattic/date-my-find/) by issuing country and exact number. Canadian matches cover the selected publications, the current weekly queue, and two historical grants with source-specific date labels. The [Robertson screw](https://coolcode.ca/patentattic/date-my-find/robertson-screw/) and [Woodward–Evans electric light](https://coolcode.ca/patentattic/date-my-find/woodward-evans-light/) each have a readable historical record. US utility numbers open the official USPTO document. Other countries and US design/reissue numbers are outside this finder. Historical grants are an editorial snapshot. A document date cannot establish the manufacture date of an individual object.

## Build and reproduce

Install `requirements.txt` and run `python3 scripts/build.py`. The build downloads the spreadsheet linked from [CIPO’s weekly pre-grant page](https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/patents/pre-grant-patent-applications-xlsx), validates application identifiers and relevant fields, and preserves the internal edition date, exact workbook URL and SHA-256 in `dist/manifest.json`. English titles fall back to the French title when necessary. Applicant names and classifications follow the workbook. CIPO sometimes leaves descriptive fields blank; those applications remain searchable by number, with missing values explicitly shown as unavailable. Both the older hyphenated workbook filenames and the newer `Weekly_Pre_Grant_Completed` filenames are supported. The published interface searches locally after loading. The weekly Pages workflow keeps the previous deployment if the source cannot be read or validated.

The historical collection is independently maintained in `data/curated.json`. Its titles, dates and publication numbers were checked against the individual published documents. Its topic labels are editorial.

For nineteenth-century inventions, the interface links to [Library and Archives Canada’s 1869–1919 patent collection](https://www.canada.ca/en/library-archives/collection/research-help/science-technology/canadian-patents.html). It supports title, patent holder, place and number searches, with digitized images for some records.

## Data

- [CIPO Canadian Patents Database](https://cipo-opic.ic.gc.ca/opic-cipo/cpd/eng/introduction.html)
- [CIPO IP Horizons bulk data](https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/canadian-intellectual-property-statistics/ip-horizons-download-intellectual-property-data)
- [Canadian Intellectual Property Data terms](https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/terms-and-conditions-use-canadian-intellectual-property-data)

Contains data licensed by Her Majesty the Queen in right of Canada, as represented by the Minister of Industry, the minister responsible for the administration of the Canadian Intellectual Property Office.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->

## Published freshness

`manifest.json.retrieved_at` records successful download and validation of the CIPO pre-grant workbook. Its `date` remains the publisher’s edition date. The watchdog checks retrieval, not the editorial review date of the historical examples.
