# Security

This project is a static page: it has no accounts, no server code, no forms and no tracking, and it stores nothing about
visitors (the browser keeps only whether the introduction, or on phones the offer of the tour, was already seen, and
whether the sky or the tiles were chosen on a computer; an amount
or a search typed on a phone stays on the phone and is sent nowhere). The page loads only its own files and sets a
Content Security Policy that blocks everything else.

To report a vulnerability, please use GitHub's **private vulnerability reporting** (the "Report a vulnerability" button
under the repository's *Security* tab) rather than a public issue.

In scope: the page in `docs/`, the build and verification code in `src/`, the workflow in `.github/`. Errors in figures
are not security issues; please report them in a public issue so that everyone can see the correction.

## What the page enforces, and what the hosting cannot

The Content Security Policy in `docs/index.html` is `default-src 'none'; script-src 'self'; style-src 'self';
font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'`: no inline script or style, no `eval`, no
request to any other origin. `npm test` fails if it loosens, or if a style, script or event-handler attribute appears in
the page or its scripts. The one way an amount reaches the address bar is the share link of *Le mie imposte*, made only
when the visitor asks for it; the page reads it once and replaces it with plain `#imposte` in the address bar and in the tab's back/forward entry. The
browser's own history list still records the link that was opened, as it does any address.

GitHub Pages serves the site and does not let a repository set HTTP response headers. Because the policy is a `<meta>`
tag, it cannot carry `frame-ancestors`, `report-uri` or `sandbox`, and there is no `X-Frame-Options`,
`Permissions-Policy` or `Cross-Origin-Opener-Policy` header. Another site can therefore frame the page. The page has no
account, no form that submits and nothing to steal, so framing exposes no data; moving to a host that sets headers
would close it.

The build is reproducible offline: `npm run verify` rebuilds every generated file from the archived sources and checks
it is byte-identical, every source is pinned by SHA-256 in `sources/MANIFEST.json`, npm packages are installed from
the lockfile with their integrity hashes, pypdf by hash, and the GitHub Actions are pinned to commit SHAs.

The SHA-256 values detect a changed file; they do not authenticate it. The manifest is in the same repository as the
files, so anyone with commit access can change a file and its fingerprint together; the record of that is the
repository's commit history, and the commits are not signed. The retrieval times in the manifest are stated, not
timestamped. The seven files from `dati-di-lugano` are named after abbreviated commits; the full commit IDs are in
[`PROVENANCE.md`](PROVENANCE.md), and the file's SHA-256, not the commit, is what pins it.
