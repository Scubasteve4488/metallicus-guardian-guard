#!/usr/bin/env python3
"""Build the Colorado slice used by the Animal records prototype (/tools/animal-records).

Input : three processed CSV files from the Data Liberation Project / Big Local News repository
        https://github.com/data-liberation-project/aphis-inspection-reports (data/combined/):
        inspections.csv, inspections-citations.csv, inspections-species.csv
Output: one JSON file with licensee name, certificate, city, and each inspection's date, type,
        USDA's own counts, citation codes and headings, species counts and links to the report.

Deliberately left out: street addresses, ZIP codes and the inspectors' narrative text.
Run   : python3 -I build-data.py <folder with the three CSVs> <repo commit> <commit date> <out.json>
Licence of the output: CC BY-SA 4.0, the same as the processed files it is derived from.
"""
import csv, json, sys, collections, datetime

STATE = "Colorado"

def num(x):
    try:
        return int(x)
    except (TypeError, ValueError):
        return 0

def main(src, commit, commit_date, out):
    csv.field_size_limit(10 ** 9)
    rows = []
    with open(f"{src}/inspections.csv", newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["web_state"] == STATE:
                rows.append(r)
    wanted = {r["hash_id"] for r in rows}

    cites = collections.defaultdict(list)
    with open(f"{src}/inspections-citations.csv", newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["hash_id"] in wanted:
                c = {"code": r["code"].strip(), "desc": " ".join(r["desc"].split())}
                if r["kind"].strip():
                    c["kind"] = r["kind"].strip()
                if r["repeat"].strip().lower() == "true":
                    c["repeat"] = True
                cites[r["hash_id"]].append(c)

    species = collections.defaultdict(list)
    with open(f"{src}/inspections-species.csv", newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["hash_id"] in wanted:
                species[r["hash_id"]].append([" ".join(r["common"].split()), num(r["count"])])

    groups = collections.OrderedDict()
    for r in rows:
        key = r["web_certNumber"].strip() or ("name:" + r["web_legalName"].strip())
        g = groups.setdefault(key, {"cert": r["web_certNumber"].strip(), "type": r["web_certType"].strip(),
                                    "name": " ".join(r["web_legalName"].split()), "cities": [], "sites": [], "insp": []})
        city = " ".join(r["web_city"].split()).title()
        if city and city not in g["cities"]:
            g["cities"].append(city)
        site = " ".join(r["web_siteName"].split())
        if site and site not in g["sites"]:
            g["sites"].append(site)
        i = {"d": r["web_inspectionDate"], "t": " ".join(r["pdf_insp_type"].split()),
             "dir": num(r["web_direct"]), "crit": num(r["web_critical"]), "non": num(r["web_nonCritical"]),
             "tm": num(r["web_teachableMoments"])}
        if r["pdf_animals_total"].strip() != "":
            i["animals"] = num(r["pdf_animals_total"])
        if r["web_reportLink"].strip():
            i["pdf"] = r["web_reportLink"].strip()
        if r["doccloud_url"].strip():
            i["dc"] = r["doccloud_url"].strip()
        if cites.get(r["hash_id"]):
            i["cit"] = cites[r["hash_id"]]
        if species.get(r["hash_id"]):
            i["sp"] = sorted(species[r["hash_id"]], key=lambda s: (-s[1], s[0]))
        g["insp"].append(i)

    licensees = []
    for g in groups.values():
        g["insp"].sort(key=lambda i: i["d"], reverse=True)
        licensees.append(g)
    licensees.sort(key=lambda g: g["name"].lower())

    dates = sorted(i["d"] for g in licensees for i in g["insp"] if i["d"])
    doc = {"meta": {"state": STATE,
                    "source_repo": "https://github.com/data-liberation-project/aphis-inspection-reports",
                    "source_commit": commit, "source_commit_date": commit_date,
                    "official_tool": "https://www.aphis.usda.gov/awa/public-search",
                    "first_inspection": dates[0], "last_inspection": dates[-1],
                    "licensees": len(licensees), "inspections": sum(len(g["insp"]) for g in licensees),
                    "built": datetime.date.today().isoformat(),
                    "licence": "CC BY-SA 4.0 (derived from the Data Liberation Project's processed files; the underlying USDA records are public domain)",
                    "left_out": "street addresses, ZIP codes, inspectors' narrative text"},
           "licensees": licensees}
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, ensure_ascii=False, separators=(",", ":"))
    print(json.dumps(doc["meta"], indent=1))

if __name__ == "__main__":
    main(*sys.argv[1:5])
