# Patent Attic

[Search Patent Attic](https://coolcode.ca/patentattic/) by application number, applicant, title or IPC classification. The default collection is CIPO’s weekly pre-grant queue. A separate collection preserves 22 selected Canadian technology publications and their drawings.

<!-- coolcode:guide -->
Choose Patent families and search 3016489 to compare publication dates for the Gearing System in Canada and 11 other offices. Choose an office in the chart to filter comparisons, or use Espacenet to look up a different invention worldwide. In Canadian patents, enter G01S to find applications in that IPC subclass. Each queue entry identifies the final fee date, applicant, classification and queue position. Enter CA 116463 in the stamped-number finder to read the Robertson screw grant of February 2, 1909. For the historical collection choose Selected technology publications and search Autofocus.
Open Inventions through time. Compare telecommunications with computer technology, switch from US grants to patent families, and drag the year control. Follow an individual family to the publication documents.
<!-- /coolcode:guide -->

## Inventions through time

[Explore the historical view](https://coolcode.ca/patentattic/?view=inventions). A dated OECD comparison uses Canada as the inventor location. The Technology fields view combines two related OECD classifications. Use one series at a time. The measures differ across patent offices, dates and family definitions. The field groups can overlap. Missing cells stay blank and fractional allocations are retained. Application and grant counts cannot establish commercial success.

Run `python3 scripts/inventions.py` to reproduce the chart offline. Every Pages build tests that these archived observations reproduce all seven series, including the original edition date. The historical edition stays available when a hosted runner cannot access OECD SDMX. To prepare a new edition on a network with access, run `python3 scripts/inventions.py --refresh` and review the changes together. A failed request leaves the existing edition in place.

The two compressed tables in `data/oecd` are extracts adapted by CoolCode from OECD Patent Statistics, [Patents by WIPO technology domains](https://sdmx.oecd.org/public/rest/data/OECD.STI.PIE,DSD_PATENTS@DF_PATENTS_WIPO,1.0/.....CAN.....?format=csvfilewithlabels) and [Patents in OECD selected technologies](https://sdmx.oecd.org/public/rest/data/OECD.STI.PIE,DSD_PATENTS@DF_PATENTS_OECDSPECIFIC,1.0/.....CAN.....?format=csvfilewithlabels). See [edition date](data/oecd/edition.txt) and [OECD terms](https://www.oecd.org/en/about/terms-conditions.html). Only Canadian inventor observations for the selected series and the columns used to rebuild the chart are retained. No token or visitor input is sent. The same Canadian figures can inform a funding or science timeline. Historical examples are editorial selections from CIPO and the existing catalogue. These selections are separate from the OECD totals and weekly CIPO queue. The IP Horizons bulk archive could not be verified over TLS during this review and was excluded. Individual family dates are reused directly from this tool’s EPO comparisons.


The November 17 workbook contained 14,556 distinct applications. CIPO updates the queue as applications are processed, so a later edition may drop a number. Check the linked Canadian Patents Database record for later grants and status. A queue position is specific to that edition. The date displayed on a queue card is the final fee receipt date. Dates in the separate curated collection are publication dates.

[Look up a stamp](https://coolcode.ca/patentattic/date-my-find/) by issuing country and exact number. Canadian matches cover the selected publications, the current weekly queue, and two historical grants with source-specific date labels. The [Robertson screw](https://coolcode.ca/patentattic/date-my-find/robertson-screw/) and [Woodward–Evans electric light](https://coolcode.ca/patentattic/date-my-find/woodward-evans-light/) each have a readable historical record. US utility numbers open the official USPTO document. Other countries and US design/reissue numbers are outside this finder. Historical grants are an editorial snapshot. A document date cannot establish the manufacture date of an individual object.

## International patent families

Open [Patent families](https://coolcode.ca/patentattic/?view=families) for a local search of the current Canadian queue and retained comparisons. Try [CA 3016489](https://coolcode.ca/patentattic/?view=families&ca=3016489). Changing tabs keeps the original filters. Choosing the external Espacenet link sends the entered search to the European Patent Office. No public API proxy is required.

The trusted main-branch Pages workflow supplies the GitHub Actions secrets `EPO_OPS_CONSUMER_KEY` and `EPO_OPS_CONSUMER_SECRET` only to `scripts/families.py`. The workflow uses OAuth client credentials at `POST https://ops.epo.org/3.2/auth/accesstoken` and checks `GET https://ops.epo.org/3.2/rest-services/family/publication/docdb/CA.{number}.A1`. It attempts up to 48 previously unseen CIPO application numbers per new edition in queue order, alternating among IPC sections. Requests are spaced by at least 2.25 seconds. A provider error or failed authorization preserves previous results. Rebuilding an already captured edition uses the saved comparisons.

Each comparison requires a matching Canadian A1 publication. The index joins the CIPO number, title, applicant, IPC and edition to the Canadian publication date and the earliest dated publication identifier per other authority with an offset in days. Dates and offices reflect what was available when checked. Counts overlap between offices. WO and EP are publication routes that span countries. Missing matches or later changes are possible. No grant or legal status is inferred.

A separate job with no OPS secrets commits the derived index to `web/family-index.json`. Raw OPS responses and tokens are never published. The existing Canadian CSV excludes the comparisons. See the European Patent Office’s [OPS terms](https://www.epo.org/en/service-support/ordering/terms-and-conditions/ops-terms-and-conditions) before reusing these comparisons in another tool.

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
