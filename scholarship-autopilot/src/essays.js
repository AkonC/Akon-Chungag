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

const SPEAKING_WORDS_PER_SECOND = 2.3; // about 140 words a minute, a relaxed pace on camera
const DEFAULT_VIDEO_SECONDS = 120;

/** Length limits for a prompt. Video limits are spoken words, worked out from seconds. */
export function limitsFor(prompt) {
  if (prompt.format === "video") {
    const seconds = prompt.seconds ?? DEFAULT_VIDEO_SECONDS;
    return { seconds, words: Math.floor(seconds * SPEAKING_WORDS_PER_SECOND), chars: null };
  }
  return { seconds: null, words: prompt.word_limit ?? null, chars: prompt.char_limit ?? null };
}

/** Word and character counts. For video scripts, [SHOT: ...] notes aren't spoken, so they don't count. */
export function measure(text, prompt) {
  const counted = prompt.format === "video" ? (text ?? "").replace(/\[SHOT:[^\]]*\]/g, " ") : text;
  return { words: countWords(counted), chars: (text ?? "").length };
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
    return {
      n, prompt: prompt.text, format: prompt.format ?? "essay", file, text, gaps: findGaps(text),
    };
  });
}
