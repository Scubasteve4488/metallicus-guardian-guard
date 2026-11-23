Animal records prototype: Colorado data file (co.json)

What it is
  USDA Animal Welfare Act inspection records for Colorado sites: licence holder name as USDA lists it,
  certificate number and type, city, and for each inspection the date, type, USDA's own counts
  (Direct, Critical, Non-critical, Teachable moments), citation section codes and headings,
  animal counts, and links to the report.

Where it comes from
  The Data Liberation Project and Big Local News collect USDA APHIS inspection reports:
  https://github.com/data-liberation-project/aphis-inspection-reports
  This file was built on 2026-11-23 from their processed files at commit e2ed0c2246 (2026-11-22),
  with docs/animal-records/build-data.py in this repository.
  The official record is USDA's Animal Care Public Search Tool: https://www.aphis.usda.gov/awa/public-search

What was left out on purpose
  Street addresses, ZIP codes and the inspectors' narrative text.

Licence
  The Data Liberation Project shares its processed files under CC BY-SA 4.0
  (https://creativecommons.org/licenses/by-sa/4.0/) and describes USDA's raw files and reports as public domain.
  This derived file is shared under the same CC BY-SA 4.0 terms. Credit: Data Liberation Project and Big Local News.

If a record here differs from USDA's report, USDA's report is right.
