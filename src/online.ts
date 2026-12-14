// npm run verify:online — are the archived sources still what their URLs publish? Downloads every file listed in
// sources/MANIFEST.json (about 134 MB, one at a time) and compares its SHA-256 with the manifest. Nothing is written to
// disk. npm run verify stays offline: check 1 proves that the archive is unchanged, check 3 that each pinned file names
// the commit of its URL; neither looks at what the URL serves today. This does, and says, for each file:
//
//   same         the URL serves the archived bytes
//   changed      the URL serves other bytes: the publisher replaced the document. The archived copy, with its fingerprint,
//                stays the evidence for the figures; the new one has to be read before any figure is updated
//   live         a page or a data export that changes by design (an HTML page, an API, a query result): the archive is a
//                dated snapshot, so different bytes are expected and only reported
//   unreachable  no answer, or an HTTP error (the document was moved or removed)
//   not fetched  a query endpoint, which serves nothing without its query (the query is archived as a .rq file)
//
// A file pinned to a commit of github.com/nslotus/dati-di-lugano is expected to match its manifest SHA-256: if it differs, or cannot be fetched,
// this exits with 1. Everything else is reported and exits with 0.
//   --file=<text>       only the files whose name contains <text>
//   --manifest=<path>   another manifest (to see a failure: a copy with one fingerprint changed)

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const manifest: any[] = JSON.parse(readFileSync(arg("manifest") ?? "sources/MANIFEST.json", "utf8")).filter((m: any) => m.file.includes(arg("file") ?? ""));
const AGENT = "stato-finanziario-di-lugano verify:online (+https://github.com/nslotus/stato-finanziario-di-lugano)";

// a GitHub page at a commit, fetched as the file itself; the commit in the name is resolved to its full hash
const pinned = (m: any) => /dati-di-lugano@/.test(m.file);
const rawUrl = (url: string) => url.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//, "https://github.com/$1/raw/");
const live = (m: any) => /\.html$/.test(m.file) || /\/api\/|\/rest\/|[?&]format=/.test(m.url);
const query = (m: any) => /\/query$/.test(new URL(m.url).pathname);

async function fetchBytes(url: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": AGENT }, redirect: "follow", signal: AbortSignal.timeout(180_000) });
      if (!r.ok) return { error: `HTTP ${r.status}`, final: r.url };
      return { bytes: Buffer.from(await r.arrayBuffer()), final: r.url };
    } catch (e: any) {
      if (attempt === 2) return { error: e.name === "TimeoutError" ? "no answer in 3 minutes" : e.cause?.code ?? e.message, final: url };
    }
  }
}

(async () => {
  const counts: Record<string, number> = {}, failures: string[] = [];
  for (const m of manifest) {
    const name = m.file.replace(/^sources\//, "");
    let status: string, note = "";
    if (query(m)) { status = "not fetched"; note = "a query endpoint"; }
    else {
      const got = await fetchBytes(pinned(m) ? rawUrl(m.url) : m.url);
      if (got.error) { status = "unreachable"; note = got.error; }
      else {
        const sha = createHash("sha256").update(got.bytes!).digest("hex");
        status = sha === m.sha256 ? "same" : live(m) ? "live" : "changed";
        if (status !== "same") note = `${got.bytes!.length} bytes now, ${m.bytes} archived on ${m.retrieved.slice(0, 10)}`;
        const commit = got.final.match(/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([0-9a-f]{40})\//)?.[1];
        if (pinned(m) && commit) note = `commit ${commit}${note ? `; ${note}` : ""}`;
      }
      if (pinned(m) && status !== "same") failures.push(`${name}: ${status}${note ? ` (${note})` : ""}`);
    }
    counts[status] = (counts[status] ?? 0) + 1;
    console.log(`${status.padEnd(12)} ${name}${note ? `  — ${note}` : ""}`);
  }
  console.log(`\n${manifest.length} files: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}`);
  if (failures.length) { console.log(`\nFAIL  pinned files that differ from their commit: ${failures.join("; ")}`); process.exit(1); }
  console.log(`every file pinned to a commit of dati-di-lugano is the one its commit serves`);
})();
