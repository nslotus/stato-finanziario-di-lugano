// Run: npm test   (node:test, no dependencies)
// The page's CSP (docs/index.html) allows no inline script or style. A style="" or on…="" attribute in a markup string
// would be blocked silently in the browser, so these checks fail the build instead.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../docs/${p}`, import.meta.url), "utf8");
const html = read("index.html");
const code = ["index.html", ...fs.readdirSync(new URL("../docs/assets/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => `assets/${f}`)];

test("CSP: no 'unsafe-inline', no 'unsafe-eval', nothing but the page's own origin", () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  assert.ok(csp, "CSP meta tag");
  assert.doesNotMatch(csp, /unsafe-|https?:|\*/);
  for (const d of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "base-uri 'none'", "form-action 'none'"]) assert.ok(csp.includes(d), d);
});

test("no inline style, script or event-handler attributes in the page or its scripts", () => {
  for (const f of code) {
    const src = read(f);
    assert.doesNotMatch(src, /\sstyle=["'$]/, `${f}: style attribute (use data-css and inlineCss)`);
    assert.doesNotMatch(src, /<style[\s>]/, `${f}: <style> element`);
    assert.doesNotMatch(src, /\son[a-z]+=["']/, `${f}: inline event handler`);
    assert.doesNotMatch(src, /\b(?:eval\s*\(|new\s+Function\b|document\.write\s*\()/, `${f}: dynamic code or document.write`);
    assert.doesNotMatch(src, /javascript:/i, `${f}: javascript: URI`);
  }
  assert.doesNotMatch(html.replace(/<script src="[^"]+"><\/script>/g, ""), /<script/, "inline <script>");
});
