import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { fillPage, formatReport } from "../src/autofill.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const formUrl = pathToFileURL(path.join(here, "fixtures", "sample-form.html")).href;

const profile = {
  first_name: "Ada",
  last_name: "Okafor",
  email: "ada@example.com",
  phone: "555-0100",
  date_of_birth: "2008-03-09",
  address: { street: "1 Main St", city: "Houston", state: "TX", zip: "77001" },
  school: "Lamar High School",
  grad_year: "2027",
  gpa: "3.8",
  intended_major: "Civil Engineering",
};

const essays = [
  { n: 1, prompt: "Tell us about your academic and career goals.", text: "Goals essay text.", gaps: [], file: "essays/x/prompt-1.md" },
  { n: 2, prompt: "Describe your involvement in your community.", text: "Community essay text.", gaps: [], file: "essays/x/prompt-2.md" },
];

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function openForm() {
  const page = await browser.newPage();
  await page.goto(formUrl);
  return page;
}

test("fills the applicant's fields and matching essays, and nothing else", async () => {
  const page = await openForm();
  const report = await fillPage(page, { profile, essays });

  const value = (sel) => page.inputValue(sel);
  assert.equal(await value("#fn"), "Ada");
  assert.equal(await value("#ln"), "Okafor");
  assert.equal(await value("input[name=email]"), "ada@example.com");
  assert.equal(await value("input[name=contactPhone]"), "555-0100");
  assert.equal(await value("#dob"), "03/09/2008");
  assert.equal(await value("input[name=street1]"), "1 Main St");
  assert.equal(await value("#city"), "Houston");
  assert.equal(await value("#st"), "TX");
  assert.equal(await value("#zip"), "77001");
  assert.equal(await value("#hs"), "Lamar High School");
  assert.equal(await value("#gy"), "2027");
  assert.equal(await value("#gpa"), "3.8");
  assert.equal(await value("#major"), "Civil Engineering");
  assert.equal(await value("#e1"), "Goals essay text.");
  assert.equal(await value("#e2"), "Community essay text.");

  // Left alone: other people's info, the "anything else" box, and what the site prefilled.
  assert.equal(await value("#pn"), "");
  assert.equal(await value("#pe"), "");
  assert.equal(await value("#e3"), "");
  assert.equal(await value("input[name=already]"), "prefilled by site");

  // Never ticks boxes, picks radio answers, or submits.
  assert.equal(await page.isChecked("#certify"), false);
  assert.equal(await page.isChecked("input[name=firstgen][value=yes]"), false);
  assert.equal(await page.evaluate(() => window.__submitted ?? false), false);

  const manual = report.manual.map((m) => m.label);
  assert.ok(manual.includes("Are you a first-generation college student?"), manual.join(" | "));
  assert.ok(manual.some((l) => l.startsWith("I certify")), manual.join(" | "));
  assert.equal(report.manual.length, 2, "only the radio group and the certification need the user");
  assert.equal(report.filled.length, 15);
  assert.match(formatReport(report), /Nothing was submitted/);
  await page.close();
});

test("won't paste an essay that still has [NEED] markers", async () => {
  const page = await openForm();
  const withGap = [{ ...essays[0], text: "I led [NEED: team name].", gaps: ["team name"] }, essays[1]];
  const report = await fillPage(page, { profile, essays: withGap });

  assert.equal(await page.inputValue("#e1"), "");
  assert.equal(await page.inputValue("#e2"), "Community essay text.");
  assert.ok(report.manual.some((m) => /NEED/.test(m.why)));
  await page.close();
});

test("asks the user for required fields the profile doesn't cover", async () => {
  const page = await openForm();
  const report = await fillPage(page, { profile: { ...profile, first_name: "" }, essays });
  assert.equal(await page.inputValue("#fn"), "");
  assert.ok(report.manual.some((m) => m.label.startsWith("First Name")));
  await page.close();
});
