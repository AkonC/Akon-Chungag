import fs from "node:fs";
import path from "node:path";

const NEED = /\[NEED:\s*([^\]]+)\]/g;

/** The [NEED: ...] markers the drafter left where the profile was missing a fact. */
export function findGaps(text) {
  return [...(text ?? "").matchAll(NEED)].map((m) => m[1].trim());
}

export function countWords(text) {
  return (text ?? "").split(/\s+/).filter(Boolean).length;
}

export function essayPath(essaysDir, id, n) {
  return path.join(essaysDir, id, `prompt-${n}.md`);
}

/** One entry per prompt of the scholarship, with the saved draft if there is one. */
export function loadEssays(essaysDir, scholarship) {
  return scholarship.prompts.map((prompt, i) => {
    const n = i + 1;
    const file = essayPath(essaysDir, scholarship.id, n);
    const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : null;
    return { n, prompt: prompt.text, wordLimit: prompt.word_limit, file, text, gaps: findGaps(text) };
  });
}
