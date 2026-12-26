// Zero-dependency deterministic generator for Lugano budget calendar artifacts.
// Reads src/calendar.json and writes:
//   - docs/data/agent/calendar.json
//   - docs/calendar.ics
//
// Run: node tools/build-calendar.mjs
// Never uses current clock time (no new Date()) so repeated runs are byte-identical.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_REL = "src/calendar.json";
const OUT_JSON_REL = "docs/data/agent/calendar.json";
const OUT_ICS_REL = "docs/calendar.ics";

const PROJECT = "stato-finanziario-di-lugano";
const SCHEMA_VERSION = "1.0.0";
const LICENSE = "CC-BY-4.0";

const writeFile = (rel, content) => {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
};

const parseIsoDate = (value, fieldName, eventId) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) {
    throw new Error(`Invalid ${fieldName} "${value}" for event "${eventId}" (expected YYYY-MM-DD)`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date "${value}" for event "${eventId}"`);
  }
  return { year, month, day, ms };
};

const pad2 = (n) => String(n).padStart(2, "0");
const formatYmd = (year, month, day) => `${year}${pad2(month)}${pad2(day)}`;

// Returns YYYYMMDD for the day after isoDate (RFC 5545 exclusive DTEND for VALUE=DATE).
const nextDayYmd = (isoDate, fieldName, eventId) => {
  const { ms } = parseIsoDate(isoDate, fieldName, eventId);
  const next = new Date(ms + 86400000);
  return formatYmd(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
};

const startDateYmd = (isoDate, fieldName, eventId) => {
  const { year, month, day } = parseIsoDate(isoDate, fieldName, eventId);
  return formatYmd(year, month, day);
};

// RFC 5545 §3.3.11 text escaping.
const escapeIcsText = (value) =>
  String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");

// RFC 5545 §3.1 content line folding at 75 octets without splitting UTF-8 code points.
const foldIcsLine = (line) => {
  const MAX_OCTETS = 75;
  if (Buffer.byteLength(line, "utf8") <= MAX_OCTETS) {
    return line;
  }
  const chunks = [];
  let current = "";
  let currentBytes = 0;
  let limit = MAX_OCTETS;

  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, "utf8");
    if (currentBytes + chBytes > limit && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
      limit = MAX_OCTETS - 1; // Leading space on continuation line counts toward 75 octets.
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks.join("\r\n ");
};

const rawEvents = JSON.parse(fs.readFileSync(path.join(ROOT, SOURCE_REL), "utf8"));
if (!Array.isArray(rawEvents)) {
  throw new Error(`${SOURCE_REL} must contain a JSON array`);
}

const seenIds = new Set();
const events = rawEvents.map((ev) => {
  if (!ev || typeof ev !== "object") {
    throw new Error("Each calendar entry must be an object");
  }
  if (!ev.id || seenIds.has(ev.id)) {
    throw new Error(`Missing or duplicate event id: "${ev.id}"`);
  }
  seenIds.add(ev.id);

  const start = parseIsoDate(ev.startDate, "startDate", ev.id);
  const end = parseIsoDate(ev.endDate, "endDate", ev.id);
  if (end.ms < start.ms) {
    throw new Error(`endDate (${ev.endDate}) precedes startDate (${ev.startDate}) for "${ev.id}"`);
  }

  const alarmDays = Number.isInteger(ev.alarmDaysBefore) && ev.alarmDaysBefore >= 0
    ? ev.alarmDaysBefore
    : 0;

  return {
    id: ev.id,
    title: {
      it: ev.title?.it ?? "",
      en: ev.title?.en ?? "",
    },
    window: ev.window ?? "",
    startDate: ev.startDate,
    endDate: ev.endDate,
    datePrecision: ev.datePrecision ?? "window",
    source: ev.source ?? "",
    relatedAction: ev.relatedAction ?? "",
    alarmDaysBefore: alarmDays,
  };
});

// 1. Write docs/data/agent/calendar.json
const agentCalendar = {
  schemaVersion: SCHEMA_VERSION,
  project: PROJECT,
  license: LICENSE,
  events,
};
writeFile(OUT_JSON_REL, JSON.stringify(agentCalendar, null, 2) + "\n");

// 2. Write docs/calendar.ics (RFC 5545, deterministic, CRLF line endings)
const icsLines = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  `PRODID:-//${PROJECT}//Budget Calendar//EN`,
  "CALSCALE:GREGORIAN",
  "METHOD:PUBLISH",
  "X-WR-CALNAME:Lugano Budget & Data Calendar",
  "X-WR-TIMEZONE:Europe/Zurich",
];

for (const ev of events) {
  const isSpan = ev.datePrecision === "day";
  const dtStart = startDateYmd(ev.startDate, "startDate", ev.id);
  // Only exact-day events (Council sessions, statutory deadlines) span multiple days in the ICS grid.
  // Month/window/season release windows render as a single-day marker on startDate so they don't
  // clutter every day of the month; the full startDate..endDate range stays in DESCRIPTION and calendar.json.
  const dtEndExclusive = isSpan
    ? nextDayYmd(ev.endDate, "endDate", ev.id)
    : nextDayYmd(ev.startDate, "startDate", ev.id);
  const dtStamp = `${dtStart}T000000Z`;
  const summary = isSpan ? ev.title.en : `[Expected] ${ev.title.en}`;
  const descriptionParts = [
    `IT: ${ev.title.it}`,
    `Expected window: ${ev.window} (${ev.startDate}${ev.endDate !== ev.startDate ? ` to ${ev.endDate}` : ""})`,
    `Date precision: ${ev.datePrecision}`,
    `Action: ${ev.relatedAction}`,
    `Source: ${ev.source}`,
  ];
  const trigger = ev.alarmDaysBefore > 0 ? `-P${ev.alarmDaysBefore}D` : "PT0S";

  icsLines.push(
    "BEGIN:VEVENT",
    `UID:${ev.id}@${PROJECT}`,
    "SEQUENCE:1",
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEndExclusive}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    "STATUS:CONFIRMED",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(summary)}`,
    `TRIGGER:${trigger}`,
    "END:VALARM",
    "END:VEVENT"
  );
}

icsLines.push("END:VCALENDAR");
const icsContent = icsLines.map(foldIcsLine).join("\r\n") + "\r\n";
writeFile(OUT_ICS_REL, icsContent);

console.log(`Generated ${OUT_JSON_REL} and ${OUT_ICS_REL} (${events.length} events).`);
