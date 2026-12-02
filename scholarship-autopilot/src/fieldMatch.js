// Pure logic for deciding what goes in each form field. No browser code here,
// so it can be tested on its own.

export const US_STATES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico",
};

const AUTOCOMPLETE = {
  "given-name": "first_name",
  "family-name": "last_name",
  name: "full_name",
  nickname: "preferred_name",
  email: "email",
  tel: "phone",
  "tel-national": "phone",
  bday: "date_of_birth",
  "street-address": "address.street",
  "address-line1": "address.street",
  "address-level2": "address.city",
  "address-level1": "address.state",
  "postal-code": "address.zip",
  country: "address.country",
  "country-name": "address.country",
};

// Fields about someone other than the applicant, or that must never be auto-filled.
const SKIP = /\b(parent|guardian|mother|father|reference|recommender|counsel+or|teacher|emergency|sibling|spouse|password|captcha|signature|initials|promo|coupon|search)\b/;

// First match wins, so specific rules come before general ones
// (e.g. "high school graduation year" must hit grad_year before school).
const RULES = [
  [/e ?mail/, "email"],
  [/phone|mobile|\bcell\b|\btel\b/, "phone"],
  [/first ?name|given ?name|\bfname\b/, "first_name"],
  [/last ?name|surname|family ?name|\blname\b/, "last_name"],
  [/preferred ?name|nickname/, "preferred_name"],
  [/birth|\bdob\b/, "date_of_birth"],
  [/grad(uation)? ?(year|date)|class of|year of graduation|expected graduation/, "grad_year"],
  [/\bgpa\b|grade point/, "gpa"],
  [/major|field of study|area of study|intended (field|study)/, "intended_major"],
  [/\bzip\b|zip ?code|postal/, "address.zip"],
  [/\bcity\b|\btown\b/, "address.city"],
  [/\bstate\b|province/, "address.state"],
  [/citizen/, "citizenship"],
  [/country/, "address.country"],
  [/street|address ?(line)? ?1|^address$|mailing address|home address/, "address.street"],
  [/(plan|intend)\w* to attend|college you (will|plan)|future (college|school)/, "planned_college"],
  [/school|college|university|institution/, "school"],
  [/full ?name|^name$|your name|applicant name|student name|legal name/, "full_name"],
];

// Textareas that aren't essays: don't put an essay there.
const NOT_ESSAY = /anything else|additional (info|information|comments)|optional comments|other comments/;
const ESSAY_CUE = /essay|statement|prompt|response|describe|explain|why|tell us|discuss|how (has|have|did|do|will)|what (is|are|was|were|would)/;

const STOP = new Set([
  "your", "what", "that", "this", "with", "have", "from", "about", "which", "would",
  "there", "their", "they", "been", "were", "will", "into", "more", "when", "where",
  "does", "describe", "please", "words", "word", "essay", "response", "answer",
  "limit", "maximum", "minimum", "characters", "explain", "tell", "write",
]);

export function normalize(text) {
  return String(text ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[_\-[\].:*()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Which profile key belongs in this field, or null if none does. */
export function matchField(field) {
  if (field.type === "password") return null;
  const sources = [field.label, field.placeholder, field.name, field.id].map(normalize).filter(Boolean);
  if (sources.some((s) => SKIP.test(s))) return null;

  const auto = AUTOCOMPLETE[(field.autocomplete ?? "").split(/\s+/).pop()];
  if (auto) return auto;

  for (const source of sources) {
    for (const [pattern, key] of RULES) {
      if (pattern.test(source)) return key;
    }
  }
  return null;
}

export function isEssayField(field) {
  return field.tag === "textarea" || (field.maxlength ?? 0) >= 500;
}

function tokens(text) {
  return new Set(normalize(text).split(/[^a-z]+/).filter((w) => w.length >= 4 && !STOP.has(w)));
}

function overlap(a, b) {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const w of ta) if (tb.has(w)) shared++;
  return shared / Math.min(ta.size, tb.size);
}

/**
 * Picks which drafted essay belongs in an essay-like field. Prefers the prompt
 * whose wording matches the field's label; falls back to the next unused essay
 * only when the label looks like an essay question.
 */
export function pickEssay(field, essays, used = new Set()) {
  // Video scripts are for recording, not for pasting into a text box.
  const candidates = essays.filter((e) => e.text && e.format !== "video" && !used.has(e.n));
  if (!candidates.length) return null;
  const label = normalize(field.label || field.placeholder || "");
  if (NOT_ESSAY.test(label)) return null;

  let best = null;
  let bestScore = 0;
  for (const essay of candidates) {
    const score = overlap(label, essay.prompt);
    if (score > bestScore) [best, bestScore] = [essay, score];
  }
  if (best && bestScore >= 0.3) return best;
  if (!label || ESSAY_CUE.test(label)) return candidates[0];
  return null;
}

export function getProfileValue(profile, key) {
  if (key === "full_name") {
    return [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
  }
  const value = key.split(".").reduce((obj, part) => obj?.[part], profile);
  return value == null ? "" : String(value).trim();
}

/** Adjusts a profile value to the format a field expects. */
export function formatValue(key, value, field) {
  if (!value) return "";
  const hint = `${field.placeholder ?? ""} ${field.label ?? ""}`.toLowerCase();
  if (key === "date_of_birth" && field.type !== "date") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m && /mm.?dd/.test(hint)) return `${m[2]}/${m[3]}/${m[1]}`;
  }
  if (key === "address.state" && field.tag !== "select") {
    const code = value.toUpperCase();
    if (field.maxlength && field.maxlength <= 2) return US_STATES[code] ? code : value;
    if (US_STATES[code] && /full|spell/.test(hint)) return US_STATES[code];
  }
  return value;
}

/** Finds the dropdown option matching a value ("TX" matches "Texas" too). */
export function pickOption(options, value) {
  const real = (options ?? []).filter((o) => o.value !== "" && normalize(o.text) !== "");
  const wanted = new Set([normalize(value)]);
  const code = value.toUpperCase();
  if (US_STATES[code]) wanted.add(normalize(US_STATES[code]));
  for (const [abbr, name] of Object.entries(US_STATES)) {
    if (normalize(name) === normalize(value)) wanted.add(abbr.toLowerCase());
  }

  const exact = real.find((o) => wanted.has(normalize(o.text)) || wanted.has(normalize(o.value)));
  if (exact) return exact;
  const v = normalize(value);
  if (v.length < 3) return null;
  return real.find((o) => {
    const t = normalize(o.text);
    return t.length >= 3 && (t.startsWith(v) || v.startsWith(t));
  }) ?? null;
}

/** Which file from profile.files an upload field wants, if any. */
export function fileKey(field) {
  const text = normalize(`${field.label} ${field.name} ${field.id}`);
  if (/resume|\bcv\b/.test(text)) return "resume";
  if (/transcript/.test(text)) return "transcript";
  return null;
}
