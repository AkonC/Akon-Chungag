import fs from "node:fs";
import readline from "node:readline/promises";
import {
  matchField, isEssayField, pickEssay, getProfileValue, formatValue, pickOption, fileKey,
} from "./fieldMatch.js";

const SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
const IGNORED_TYPES = new Set(["hidden", "submit", "button", "reset", "image", "password", "search"]);
const FILLED_OUTLINE = "3px solid #2e7d32";
const MANUAL_OUTLINE = "3px solid #f9a825";

// Runs inside the browser page, so it must not reference anything outside itself.
function describeFields(elements) {
  const text = (node) => (node?.innerText || node?.textContent || "").replace(/\s+/g, " ").trim();
  return elements.map((el, index) => {
    el.setAttribute("data-sa-index", String(index));
    const editable = el.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const style = window.getComputedStyle(el);
    const visible = style.display !== "none" && style.visibility !== "hidden"
      && (el.offsetWidth > 0 || el.offsetHeight > 0);

    let label = "";
    if (el.labels?.length) label = text(el.labels[0]);
    if (!label && el.getAttribute("aria-labelledby")) {
      label = el.getAttribute("aria-labelledby").split(/\s+/)
        .map((id) => text(document.getElementById(id))).join(" ").trim();
    }
    if (!label) label = el.getAttribute("aria-label") || "";
    if (!label) {
      const prev = el.previousElementSibling;
      if (prev && !/^(INPUT|TEXTAREA|SELECT)$/.test(prev.tagName)) label = text(prev);
    }
    if (!label && el.tagName !== "SELECT" && el.parentElement) {
      const parentText = text(el.parentElement);
      if (parentText.length <= 80) label = parentText;
    }

    const tag = editable ? "textarea" : el.tagName.toLowerCase();
    let value = editable ? text(el) : el.value || "";
    if (el.tagName === "SELECT") value = el.selectedIndex > 0 ? el.value : "";

    return {
      index,
      tag,
      type: (el.getAttribute("type") || "").toLowerCase(),
      name: el.getAttribute("name") || "",
      id: el.id || "",
      placeholder: el.getAttribute("placeholder") || "",
      autocomplete: (el.getAttribute("autocomplete") || "").toLowerCase(),
      label: label.slice(0, 300),
      group: text(el.closest("fieldset")?.querySelector("legend")),
      maxlength: el.maxLength > 0 ? el.maxLength : null,
      required: Boolean(el.required) || el.getAttribute("aria-required") === "true",
      value,
      checked: Boolean(el.checked),
      visible,
      disabled: Boolean(el.disabled || el.readOnly),
      options: el.tagName === "SELECT"
        ? [...el.options].map((o) => ({ value: o.value, text: o.textContent.trim() }))
        : null,
    };
  });
}

function displayName(field) {
  return field.label || field.placeholder || field.name || field.id || `(unlabeled ${field.tag})`;
}

async function fillOne(locator, field, { profile, essays, used }) {
  if (field.type === "file") {
    const key = fileKey(field);
    const file = key && profile.files?.[key];
    if (file && fs.existsSync(file)) {
      await locator.setInputFiles(file);
      return { filled: `uploaded ${key}` };
    }
    return field.required ? { manual: "upload a file" } : {};
  }

  const key = matchField(field);
  if (key) {
    const value = formatValue(key, getProfileValue(profile, key), field);
    if (!value) return field.required ? { manual: `add ${key} to profile.yaml, or type it` } : {};
    if (field.tag === "select") {
      const option = pickOption(field.options, value);
      if (!option) return { manual: `no option matching "${value}"` };
      await locator.selectOption(option.value);
      return { filled: key };
    }
    await locator.fill(value);
    return { filled: key };
  }

  if (isEssayField(field)) {
    const essay = pickEssay(field, essays, used);
    if (!essay) return field.required ? { manual: "no essay matches this box" } : {};
    if (essay.gaps.length) {
      return { manual: `essay ${essay.n} still has [NEED] markers. Edit ${essay.file} first` };
    }
    if (field.maxlength && essay.text.length > field.maxlength) {
      return { manual: `essay ${essay.n} is ${essay.text.length} characters, box allows ${field.maxlength}` };
    }
    await locator.fill(essay.text);
    used.add(essay.n);
    return { filled: `essay ${essay.n}` };
  }

  return field.required ? { manual: "no matching info in your profile" } : {};
}

/**
 * Fills every field it can on the current page (and its frames) and outlines
 * what it filled in green and what needs you in yellow. It never clicks
 * submit, ticks checkboxes, or picks radio buttons: those are left to you.
 */
export async function fillPage(page, { profile, essays, used = new Set() }) {
  const report = { filled: [], manual: [], optionalBlank: 0 };

  for (const frame of page.frames()) {
    let fields;
    try {
      fields = await frame.$$eval(SELECTOR, describeFields);
    } catch {
      continue; // detached or inaccessible frame
    }
    const checkedGroups = new Set(fields.filter((f) => f.checked && f.name).map((f) => f.name));
    const reportedGroups = new Set();

    for (const field of fields) {
      if (!field.visible || field.disabled || IGNORED_TYPES.has(field.type)) continue;
      const locator = frame.locator(`[data-sa-index="${field.index}"]`);

      if (field.type === "checkbox" || field.type === "radio") {
        const group = field.type === "radio" && field.name ? field.name : `#${field.index}`;
        if (field.checked || checkedGroups.has(group) || reportedGroups.has(group)) continue;
        reportedGroups.add(group);
        if (field.required) {
          const label = field.type === "radio" ? field.group || displayName(field) : displayName(field);
          report.manual.push({ label, why: `choose this yourself (${field.type})` });
          await locator.evaluate((el, o) => { el.style.outline = o; }, MANUAL_OUTLINE);
        } else {
          report.optionalBlank++;
        }
        continue;
      }

      if (field.value) continue; // already filled in, by you or the site

      const result = await fillOne(locator, field, { profile, essays, used });
      if (result.filled) {
        report.filled.push({ label: displayName(field), what: result.filled });
        await locator.evaluate((el, o) => { el.style.outline = o; }, FILLED_OUTLINE);
      } else if (result.manual) {
        report.manual.push({ label: displayName(field), why: result.manual });
        await locator.evaluate((el, o) => { el.style.outline = o; }, MANUAL_OUTLINE);
      } else {
        report.optionalBlank++;
      }
    }
  }
  return report;
}

export function formatReport(report) {
  const short = (s) => (s.length > 70 ? `${s.slice(0, 67)}...` : s);
  const lines = [];
  lines.push(`Filled ${report.filled.length} field(s) (green outline):`);
  for (const f of report.filled) lines.push(`  ✓ ${short(f.label)}  ←  ${f.what}`);
  if (report.manual.length) {
    lines.push(`Needs you (yellow outline):`);
    for (const m of report.manual) lines.push(`  • ${short(m.label)}: ${m.why}`);
  }
  if (report.optionalBlank) lines.push(`${report.optionalBlank} optional field(s) left blank.`);
  lines.push("Nothing was submitted. Check every field, then click submit on the site yourself.");
  return lines.join("\n");
}

/**
 * Opens a real browser window on the application, fills each page when you
 * press Enter, and asks at the end whether you submitted. Logins are kept in
 * a local browser profile, so you only sign in to each site once.
 */
export async function runFill({ scholarship, profile, essays, browserProfileDir, log = console.log }) {
  const { chromium } = await import("playwright");
  const context = await chromium.launchPersistentContext(browserProfileDir, { headless: false, viewport: null });
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const used = new Set();
  let filledAny = false;

  try {
    const page = context.pages()[0] ?? (await context.newPage());
    if (scholarship.apply_url) {
      await page.goto(scholarship.apply_url, { waitUntil: "domcontentloaded" }).catch((err) => {
        log(`Couldn't open ${scholarship.apply_url} (${err.message}). Navigate there yourself.`);
      });
    }
    log("\nA browser window is open. Sign in if the site asks, then open the application form.");
    log("Multi-page form? Fill a page, click the site's Next button, then press Enter here again.");

    for (;;) {
      const answer = await rl.question("\nPress Enter to fill the page that's open now, or type q when you're done: ");
      if (answer.trim().toLowerCase() === "q") break;
      const pages = context.pages();
      const target = pages[pages.length - 1];
      await target.bringToFront();
      const report = await fillPage(target, { profile, essays, used });
      if (report.filled.length) filledAny = true;
      log(formatReport(report));
    }

    const submitted = (await rl.question("Did you click submit on the site? (y/N): "))
      .trim().toLowerCase().startsWith("y");
    return { submitted, filledAny };
  } finally {
    rl.close();
    await context.close();
  }
}
