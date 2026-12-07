#!/usr/bin/env python3
"""Produce the KonoLab's public, reproducible daily OpenAlex data bundle.

Runs in GitHub Actions before publishing Pages. No credentials or dependencies.
A validated OpenAlex snapshot supports deployment when the source is unavailable.
"""

import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ORCID = "0000-0001-7062-5450"
VALID_TYPES = {"article", "review", "book-chapter", "preprint"}
ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / "dist" / "openalex-daily.json"
SNAPSHOT = ROOT / "dist" / "openalex-snapshot.json"
AUTHOR_PATTERN = re.compile(r"^https://openalex.org/A[0-9]+$")
COUNTRY_PATTERN = re.compile(r"^[A-Z]{2}$")
DOI_PATTERN = re.compile(r"^10\.\d{4,9}/\S+$", re.IGNORECASE)


def request_json(url):
    request = Request(url, headers={
        "Accept": "application/json",
        "User-Agent": "KonoLab/1.0 (scientific bibliography; mailto:fdlima@ifsp.edu.br)",
    })
    for attempt in range(4):
        try:
            with urlopen(request, timeout=35) as response:
                return json.load(response)
        except HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
            delay = min(int(exc.headers.get("Retry-After", "2") or "2"), 15)
        except (TimeoutError, URLError):
            if attempt == 3:
                raise
            delay = 2 * (attempt + 1)
        time.sleep(delay)
    raise RuntimeError("OpenAlex request failed")


def has_orcid(author):
    candidates = [author.get("orcid"), *(author.get("observed_orcids") or [])]
    return any(str(candidate or "").endswith(ORCID) for candidate in candidates)


def coauthors(work, author_id):
    people = {}
    for entry in work.get("authorships") or []:
        author = entry.get("author") or {}
        identity = author.get("id") or ""
        name = str(author.get("display_name") or "").strip()
        if has_orcid(author) or identity == author_id or not AUTHOR_PATTERN.fullmatch(identity) or not name:
            continue
        person = people.setdefault(identity, {"id": identity, "name": name, "affiliations": []})
        institutions = set()
        for institution in entry.get("institutions") or []:
            country = institution.get("country_code") or ""
            name = institution.get("display_name") or ""
            if COUNTRY_PATTERN.fullmatch(country):
                institutions.add((country, name))
        for country in entry.get("countries") or []:
            if COUNTRY_PATTERN.fullmatch(country) and not any(code == country for code, _ in institutions):
                institutions.add((country, ""))
        known = {tuple(row) for row in person["affiliations"]} | institutions
        person["affiliations"] = sorted((code, name) for code, name in known
                                         if name or not any(c == code and n for c, n in known))
    return list(people.values())


def validate_bundle(bundle):
    records = bundle.get("records")
    citations = bundle.get("annual_citations")
    if not (bundle.get("schema_version") == 2 and bundle.get("source") == "OpenAlex"
            and bundle.get("orcid") == ORCID and AUTHOR_PATTERN.fullmatch(bundle.get("author_id", ""))
            and dt.datetime.fromisoformat(bundle["fetched_at"]).tzinfo
            and isinstance(records, list) and len(records) >= 10 and isinstance(citations, list) and citations):
        raise ValueError("Invalid OpenAlex bundle")
    if any(type(row["year"]) is not int or type(row["citations"]) is not int or row["citations"] < 0
           for row in citations):
        raise ValueError("Invalid annual citation data")
    dois = set()
    covered = False
    for work in records:
        doi = work["doi"].removeprefix("https://doi.org/").lower()
        if (doi in dois or not DOI_PATTERN.fullmatch(doi) or work["type"] not in VALID_TYPES
                or not work["title"].strip() or type(work["year"]) is not int
                or not isinstance(work["coauthors"], list)):
            raise ValueError("Invalid or duplicate OpenAlex work")
        dois.add(doi)
        people = set()
        for person in work["coauthors"]:
            identity = person["id"]
            if (identity in people or identity == bundle["author_id"] or not AUTHOR_PATTERN.fullmatch(identity)
                    or not person["name"].strip() or not isinstance(person["affiliations"], list)
                    or any(not COUNTRY_PATTERN.fullmatch(code) or not isinstance(name, str)
                           for code, name in person["affiliations"])):
                raise ValueError("Invalid coauthor evidence")
            people.add(identity)
            covered |= bool(person["affiliations"])
    if not covered:
        raise ValueError("OpenAlex bundle lacks coauthor affiliation evidence")
    return bundle


def fetch_bundle():
    author = request_json(f"https://api.openalex.org/authors/orcid:{ORCID}")
    if not has_orcid(author) or not str(author.get("id", "")).startswith("https://openalex.org/A"):
        raise ValueError("OpenAlex author identity did not match the expected ORCID")

    params = urlencode({
        "filter": f"authorships.author.orcid:{ORCID}",
        "per_page": 100,
        "sort": "publication_date:desc",
    })
    results = []
    cursor = "*"
    while cursor:
        page = request_json(f"https://api.openalex.org/works?{params}&{urlencode({'cursor': cursor})}")
        batch = page.get("results")
        if not isinstance(batch, list):
            raise ValueError("OpenAlex returned no works list")
        results.extend(batch)
        cursor = page["meta"].get("next_cursor") if batch else None
        if len(results) >= int(page["meta"]["count"]):
            break
    if len(results) != int(page["meta"]["count"]):
        raise ValueError("Incomplete OpenAlex result set")


    papers = []
    seen = set()
    for work in results:
        if work.get("type") not in VALID_TYPES:
            continue
        if not any(has_orcid(entry.get("author") or {}) for entry in work.get("authorships") or []):
            continue
        doi = str(work.get("doi") or "").replace("https://doi.org/", "").lower()
        if not DOI_PATTERN.match(doi) or doi in seen:
            continue
        seen.add(doi)
        papers.append({
            "title": str(work.get("title") or work.get("display_name") or "").strip(),
            "year": work.get("publication_year"),
            "date": work.get("publication_date"),
            "type": work["type"],
            "venue": ((work.get("primary_location") or {}).get("source") or {}).get("display_name") or "",
            "doi": f"https://doi.org/{doi}",
            "citations": max(0, int(work.get("cited_by_count") or 0)),
            "coauthors": coauthors(work, author["id"]),
        })
    if len(papers) < 10:
        raise ValueError(f"Only {len(papers)} DOI-bearing works; refusing an incomplete update")

    year_now = dt.datetime.now(dt.timezone.utc).year
    yearly = {}
    for row in author.get("counts_by_year") or []:
        year = int(row.get("year") or 0)
        if 2012 <= year <= year_now:
            yearly[year] = max(0, int(row.get("cited_by_count") or 0))
    if not yearly:
        raise ValueError("OpenAlex author lacks annual citation data")

    return {
        "schema_version": 2,
        "source": "OpenAlex",
        "orcid": ORCID,
        "fetched_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "author_id": author["id"],
        "annual_citations": [{"year": year, "citations": yearly.get(year, 0)}
                             for year in range(2012, year_now + 1)],
        "records": papers,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-snapshot", action="store_true",
                        help="Write a validated repository fallback from a successful live refresh")
    args = parser.parse_args()
    try:
        bundle = validate_bundle(fetch_bundle())
    except (OSError, ValueError, TypeError, KeyError) as error:
        if args.refresh_snapshot:
            raise
        print(f"OpenAlex refresh failed ({type(error).__name__}); using validated repository snapshot")
        bundle = validate_bundle(json.loads(SNAPSHOT.read_text(encoding="utf-8")))
        bundle["snapshot_fallback"] = True
    if args.refresh_snapshot:
        SNAPSHOT.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    temporary = DESTINATION.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(bundle, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(temporary, DESTINATION)
    print(f"OpenAlex: {len(bundle['records'])} DOI records; "
          f"{len(bundle['annual_citations'])} annual citation points; "
          f"updated {bundle['fetched_at']}")


if __name__ == "__main__":
    main()
