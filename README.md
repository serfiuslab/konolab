# KonoLab website

**Knowledge-Oriented Numerical Observation Laboratory**  
Instituto Federal de São Paulo, Campus Matão

This is the bilingual (PT/EN) KonoLab research-group website. The deployed site
is fully static and includes interactive scientific explanations for its four
research directions. The static files live in `dist/`.

## Publishing

The workflow `.github/workflows/pages.yml` deploys `dist/` on each push to
`main` **and every morning at 06:17 in Matão (09:17 UTC)**. In the repository's
**Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
GitHub Actions scheduled runs can occasionally be delayed or skipped.

Before each deployment, `scripts/update_openalex.py` fetches Filipe's OpenAlex
author profile and DOI-bearing works matched by ORCID `0000-0001-7062-5450`.
It produces `dist/openalex-daily.json` inside the deployed Pages artifact.
Neither an API key nor any Python dependencies are required at this scale.
If the fetch or validation fails, the script validates and serves the dated
`dist/openalex-snapshot.json`. The workflow fails if that fallback is invalid.
Refresh the repository fallback with
`python3 scripts/update_openalex.py --refresh-snapshot` after a successful fetch.

The public `dist/publications.js` uses the daily data first and merges it with
the editorially reviewed `dist/publications-snapshot.json` for papers not yet
indexed by OpenAlex. The list only includes Filipe's ORCID-matched works.
DOI/year corrections, duplicate suppression and research-line tags are preserved
in `publications.js` across updates.

The animated annual production chart counts records in the curated website
bibliography. The citation chart uses the author's OpenAlex `counts_by_year`
(citations received per calendar year, coverage starting in 2012), which may
include additional works and will **not** equal Google Scholar figures. The
Google Scholar indicators remain a dated, researcher-provided snapshot.

## Collaboration views

The publications page shows journal covers, personal indicators and charts,
KonoLab Global, the catalog, graphical abstracts, and the national observatory.
Both collaboration views use coauthor IDs and affiliations on the OpenAlex
work record. The catalog's editorial DOI, year, and topic rules also apply.
Catalog-only papers without OpenAlex authorship evidence do not generate edges.
KonoLab Global counts a DOI once per country and uses Matão as the present-day
reference. The basemap uses public-domain Natural Earth 1:110m data.

Maintain the manually checked IC roster in `dist/collaborations.js`.
Include current and former students with confirmed evidence, including
co-supervision. Keep a mentee visible independently of the publication
filters and associate an OpenAlex ID only after checking the person's
identity. Historical records are incomplete.

## Planned institutional domain

The proposed institutional host name is `konolab.mto.ifsp.edu.br`, subject to
IFSP authorization. After confirmation, add it under **Settings → Pages →
Custom domain** and ask the IFSP DNS administration to add a CNAME record
from `konolab.mto.ifsp.edu.br` to `serfiuslab.github.io` (without a path).

For a GitHub Actions deployment, the custom domain belongs in the Pages
repository settings; a `CNAME` file is not required. GitHub Pages can provision
HTTPS after the DNS record resolves and the domain is verified.

## Site files

All URLs inside the site use relative assets, including animated research
modules embedded as iframes. The navigation uses fragments such as `#research`,
so the same website works on a temporary GitHub Pages project path and at the
eventual institutional domain.
