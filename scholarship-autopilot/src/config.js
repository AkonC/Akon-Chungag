import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const STATUSES = ["todo", "drafted", "filled", "submitted", "skipped", "won", "lost"];
export const CLOSED_STATUSES = new Set(["submitted", "skipped", "won", "lost"]);

/** An error caused by the user's files or input: printed without a stack trace. */
export class UserError extends Error {}

export function projectPaths(root = ROOT) {
  return {
    profile: path.join(root, "profile.yaml"),
    scholarships: path.join(root, "scholarships.yaml"),
    essays: path.join(root, "essays"),
    browserProfile: path.join(root, ".browser-profile"),
  };
}

function readYaml(file, exampleName) {
  const name = path.basename(file);
  if (!fs.existsSync(file)) {
    throw new UserError(`Missing ${name}. Copy ${exampleName} to ${name} and fill it in.`);
  }
  try {
    return YAML.parse(fs.readFileSync(file, "utf8")) ?? {};
  } catch (err) {
    throw new UserError(`${name} has a formatting error: ${err.message}`);
  }
}

export function loadProfile(file) {
  return readYaml(file, "profile.example.yaml");
}

export function loadScholarships(file) {
  const data = readYaml(file, "scholarships.example.yaml");
  const list = data.scholarships ?? [];
  if (!Array.isArray(list)) {
    throw new UserError("scholarships.yaml needs a top-level 'scholarships:' list.");
  }
  const seen = new Set();
  list.forEach((s, i) => {
    if (!s?.id) throw new UserError(`Scholarship #${i + 1} in scholarships.yaml has no id.`);
    if (seen.has(s.id)) throw new UserError(`Two scholarships share the id "${s.id}".`);
    seen.add(s.id);
    s.prompts = (s.prompts ?? [])
      .map((p) => (typeof p === "string" ? { text: p } : p))
      .filter((p) => p?.text);
    s.status ??= "todo";
    if (s.deadline != null) s.deadline = String(s.deadline);
  });
  return list;
}

export function findScholarship(list, id) {
  const found = list.find((s) => s.id === id);
  if (!found) {
    throw new UserError(`No scholarship with id "${id}". Run "node cli.js status" to see the ids.`);
  }
  return found;
}

/** Updates one scholarship's status in place, keeping the file's comments and layout. */
export function setStatus(file, id, status) {
  if (!STATUSES.includes(status)) {
    throw new UserError(`Unknown status "${status}". Use one of: ${STATUSES.join(", ")}`);
  }
  const doc = YAML.parseDocument(fs.readFileSync(file, "utf8"));
  const items = doc.get("scholarships")?.items ?? [];
  const index = items.findIndex((item) => item?.get?.("id") === id);
  if (index < 0) throw new UserError(`No scholarship with id "${id}" in ${path.basename(file)}.`);
  doc.setIn(["scholarships", index, "status"], status);
  fs.writeFileSync(file, doc.toString());
}

/** Drops blank strings, nulls, and empty lists/objects (the unfilled parts of the template). */
export function clean(value) {
  if (Array.isArray(value)) {
    const out = value.map(clean).filter((v) => v !== undefined);
    return out.length ? out : undefined;
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      const c = clean(v);
      if (c !== undefined) out[key] = c;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}
