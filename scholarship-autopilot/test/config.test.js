import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadScholarships, setStatus, clean, UserError, ROOT } from "../src/config.js";
import { formatStatus, daysUntil } from "../src/tracker.js";

function tempFile(contents) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sa-test-"));
  const file = path.join(dir, "scholarships.yaml");
  fs.writeFileSync(file, contents);
  return { dir, file };
}

const YAML_TEXT = `# my list
scholarships:
  - id: later
    name: Later One
    deadline: 2027-03-01
    prompts:
      - "Why you?"
    # keep this comment
  - id: soon
    name: Soon One
    deadline: 2026-12-05
    status: drafted
    prompts:
      - text: "Goals?"
        word_limit: 200
`;

test("loads scholarships with defaults filled in", () => {
  const { file } = tempFile(YAML_TEXT);
  const [later, soon] = loadScholarships(file);
  assert.equal(later.status, "todo");
  assert.deepEqual(later.prompts, [{ text: "Why you?" }]);
  assert.equal(later.deadline, "2027-03-01");
  assert.equal(soon.prompts[0].word_limit, 200);
});

test("rejects duplicate ids and missing files with a readable message", () => {
  const { file } = tempFile("scholarships:\n  - id: a\n  - id: a\n");
  assert.throws(() => loadScholarships(file), (e) => e instanceof UserError && /share the id "a"/.test(e.message));
  assert.throws(() => loadScholarships("/nonexistent/scholarships.yaml"), /Copy scholarships.example.yaml/);
});

test("updates a status without wiping the user's comments", () => {
  const { file } = tempFile(YAML_TEXT);
  setStatus(file, "later", "submitted");
  const text = fs.readFileSync(file, "utf8");
  assert.match(text, /# keep this comment/);
  assert.match(text, /# my list/);
  assert.equal(loadScholarships(file)[0].status, "submitted");
  assert.throws(() => setStatus(file, "later", "maybe"), /Unknown status/);
});

test("clean() drops the blank parts of the template", () => {
  assert.deepEqual(clean({ a: "", b: [""], c: { d: " " }, e: "x", f: [{ g: "" , h: 1 }] }), { e: "x", f: [{ h: 1 }] });
});

test("status table lists open applications soonest first", () => {
  const { dir, file } = tempFile(YAML_TEXT);
  const today = new Date(2026, 11, 1);
  assert.equal(daysUntil("2026-12-05", today), 4);
  const table = formatStatus(loadScholarships(file), path.join(dir, "essays"), today);
  const lines = table.split("\n");
  assert.match(lines[2], /2026-12-05\s+4d\s+drafted\s+soon/);
  assert.match(lines[3], /later/);
  assert.match(table, /1 open application\(s\) due within 7 days/);
});

test("the starter list loads cleanly, soonest deadline first", () => {
  const list = loadScholarships(path.join(ROOT, "scholarships.example.yaml"));
  assert.deepEqual(list.map((s) => s.id), [
    "science-ambassador", "burger-king", "unigo-10k", "niche-no-essay", "cirkled-in-no-sweat",
    "afsa-hs-senior", "taco-bell-live-mas", "dell-scholars", "pelican-first-gen",
    "horatio-alger-national", "citizens-sweepstakes",
  ]);
  for (const s of list) {
    assert.match(s.deadline, /^\d{4}-\d{2}-\d{2}$/, s.id);
    assert.ok(s.apply_url.startsWith("https://"), s.id);
    assert.equal(s.status, "todo");
  }
  const deadlines = list.map((s) => s.deadline);
  assert.deepEqual([...deadlines].sort(), deadlines);
  assert.equal(list.find((s) => s.id === "taco-bell-live-mas").prompts[0].format, "video");
});
