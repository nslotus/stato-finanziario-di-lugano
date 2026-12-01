// node scripts/og-card.js — renders scripts/og-card.html to docs/og-2026.jpg (1200×630, the social preview card) with headless
// Chrome through the DevTools protocol; no dependencies. CHROME=path overrides where Chrome is looked for.
const { spawn } = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const CHROME = process.env.CHROME ?? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
if (!CHROME) { console.error("og-card: Chrome not found; set CHROME"); process.exit(1); }
const page = "file:///" + path.resolve(__dirname, "og-card.html").replace(/\\/g, "/"), out = path.resolve(__dirname, "..", "docs", "og-2026.jpg");
const port = 9400 + Math.floor(Math.random() * 400), profile = fs.mkdtempSync(path.join(os.tmpdir(), "og-card-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, "--hide-scrollbars", `--user-data-dir=${profile}`, "about:blank"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let tabs; for (let i = 0; i < 50 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); } }
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d); };
  const send = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await new Promise((r) => (ws.onopen = r));
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: page }); await sleep(800);
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => document.fonts.size)", awaitPromise: true });
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  fs.writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  console.log(`docs/og-2026.jpg ${Math.round(fs.statSync(out).size / 1024)} KB`);
  // the profile is removed once Chrome has let go of it (Windows keeps its files locked until then)
  chrome.once("exit", async () => { for (let i = 0; i < 10; i++) { try { fs.rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(300); } } process.exit(0); });
  chrome.kill();
})();
