# KonoLab website

**Knowledge-Oriented Numerical Observation Laboratory**  
Instituto Federal de São Paulo, Campus Matão

This is the bilingual (PT/EN) KonoLab research-group website. The deployed site
is fully static and includes interactive scientific explanations for its four
research directions. The static files live in `dist/`.

## Publishing

The workflow `.github/workflows/pages.yml` deploys `dist/` on each push to
`main`. In the repository's **Settings → Pages**, set **Build and deployment →
Source** to **GitHub Actions**. The repository should be public if GitHub Pages
on the current GitHub plan requires public repositories.

No build step or API secret is necessary. `dist/publications.js` queries public
OpenAlex endpoints in the visitor's browser and uses
`dist/publications-snapshot.json` as a fallback. Its bibliography should be
reviewed for scientific accuracy independently of the hosting platform.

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
