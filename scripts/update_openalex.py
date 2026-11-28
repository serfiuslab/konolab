#!/usr/bin/env python3
"""Produce the KonoLab's public, reproducible daily OpenAlex data bundle.

Runs in GitHub Actions before publishing Pages. No credentials or dependencies.
The existing manually reviewed bibliography remains a fallback in the browser.
"""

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


def fetch_bundle():
    author = request_json(f"https://api.openalex.org/authors/orcid:{ORCID}")
    if not has_orcid(author) or not str(author.get("id", "")).startswith("https://openalex.org/A"):
        raise ValueError("OpenAlex author identity did not match the expected ORCID")

    params = urlencode({
        "filter": f"authorships.author.orcid:{ORCID}",
        "per_page": 100,
        "sort": "publication_date:desc",
    })
    works = request_json(f"https://api.openalex.org/works?{params}")
    if not isinstance(works.get("results"), list):
        raise ValueError("OpenAlex returned no works list")
    if int(works.get("meta", {}).get("count", 0)) > 100:
        raise ValueError("More than 100 indexed works: implement paginated retrieval before continuing")

    papers = []
    seen = set()
    for work in works["results"]:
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
        "schema_version": 1,
        "source": "OpenAlex",
        "orcid": ORCID,
        "fetched_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "author_id": author["id"],
        "annual_citations": [{"year": year, "citations": yearly.get(year, 0)}
                             for year in range(2012, year_now + 1)],
        "records": papers,
    }


def main():
    bundle = fetch_bundle()
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    temporary = DESTINATION.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(bundle, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(temporary, DESTINATION)
    print(f"OpenAlex: {len(bundle['records'])} DOI records; "
          f"{len(bundle['annual_citations'])} annual citation points; "
          f"updated {bundle['fetched_at']}")


if __name__ == "__main__":
    main()
