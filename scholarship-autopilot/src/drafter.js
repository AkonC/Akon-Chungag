import YAML from "yaml";
import { clean } from "./config.js";
import { findGaps, limitsFor, measure } from "./essays.js";

export const MODEL = "claude-opus-5-5";

export const INSTRUCTIONS = `You write scholarship essays for one student, using the profile below.

Hard rule: use only facts that appear in the profile. Do not invent experiences, people, places, numbers, awards, hardships, dates, quotes, or outcomes, and do not inflate the ones that are there (a club member is not a founder; three hours a week is not "countless hours"). If the prompt needs something the profile doesn't contain, write [NEED: short description of the missing fact] at that spot and keep going. A draft with honest gaps is useful to the student. A draft with invented details can get an award revoked.

What you can do freely: pick the facts that best fit the prompt, decide the order and structure, describe real events vividly, and connect them to the student's stated goals and reasons.

Style:
- First person, in the student's own voice. If the profile has a voice_sample, match its tone, vocabulary, and sentence length.
- Plain, specific, and concrete. It should sound like a thoughtful student, not a brochure.
- Open with a specific moment or detail, not a quote, a dictionary definition, or "Ever since I was young".
- Answer the prompt that was asked. If it has several parts, address each one.
- If the scholarship description says what the sponsor values, connect to it where the profile honestly supports that.
- Avoid: "tapestry", "delve", "testament to", "journey" as a metaphor, "passion" more than once, "in today's world", "I have always", rhetorical-question openers, and a final line that just restates the essay.
- Stay within the length limit given (words or characters), aiming for 85-100% of it.

Video scripts: when the prompt asks for a video, write the words the student will say out loud, in short conversational sentences, with brief [SHOT: what's on screen] notes on their own lines. The spoken-word limit doesn't count the [SHOT] notes.

Explaining a topic: when a prompt asks the student to teach or explain a subject (for example, a science concept), the explanation may use well-established general knowledge and must be accurate. Facts about the student still come only from the profile.

Output only the essay or script: no title, no preamble, no notes before or after.`;

// Contact and identity details only matter for forms, so they never go to the model.
const FORM_ONLY = ["email", "phone", "date_of_birth", "files"];

export function essayProfile(profile) {
  const copy = structuredClone(profile ?? {});
  for (const key of FORM_ONLY) delete copy[key];
  if (copy.address) {
    delete copy.address.street;
    delete copy.address.zip;
  }
  return clean(copy) ?? {};
}

const ESSAY_MATERIAL = [
  "background", "goals", "financial_need", "activities", "work_experience",
  "awards", "stories", "challenges",
];

/** True once the profile has something real to write essays from. */
export function hasEssayMaterial(profile) {
  const sent = essayProfile(profile);
  return ESSAY_MATERIAL.some((key) => sent[key] !== undefined);
}

export function buildSystem(profile) {
  return [
    { type: "text", text: INSTRUCTIONS },
    {
      type: "text",
      text: `<profile>\n${YAML.stringify(essayProfile(profile))}</profile>`,
      cache_control: { type: "ephemeral" },
    },
  ];
}

export function buildUserMessage(scholarship, prompt) {
  const lines = [`Scholarship: ${scholarship.name ?? scholarship.id}`];
  if (scholarship.about) lines.push(`About the scholarship: ${String(scholarship.about).trim()}`);
  if (scholarship.amount) lines.push(`Award: ${scholarship.amount}`);
  const video = prompt.format === "video";
  const { seconds, words, chars } = limitsFor(prompt);
  lines.push("", `${video ? "Video prompt" : "Essay prompt"}: ${prompt.text}`);
  if (video) {
    lines.push(`Format: script for a video of at most ${seconds} seconds, so at most ${words} spoken words.`);
  } else if (words) {
    lines.push(`Word limit: ${words} words.`);
  }
  if (chars) lines.push(`Character limit: ${chars} characters, counting spaces.`);
  if (!words && !chars) lines.push("No length limit was given; aim for about 400 words.");
  return lines.join("\n");
}

/** How the text breaks the prompt's limits, e.g. ["310 words and the limit is 250"]. */
function overLimits(text, prompt) {
  const limits = limitsFor(prompt);
  const size = measure(text, prompt);
  const problems = [];
  if (limits.words && size.words > limits.words) {
    problems.push(`${size.words} ${prompt.format === "video" ? "spoken words" : "words"} and the limit is ${limits.words}`);
  }
  if (limits.chars && size.chars > limits.chars) {
    problems.push(`${size.chars} characters and the limit is ${limits.chars}`);
  }
  return problems;
}

function requestParams(system, messages) {
  return {
    model: MODEL,
    max_tokens: 16000,
    // If a safety classifier declines, the API retries on a fallback model in the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high" },
    system,
    messages,
  };
}

function essayText(response) {
  if (response.stop_reason === "refusal") {
    const why = response.stop_details?.explanation;
    throw new Error(`The model declined to write this essay${why ? `: ${why}` : "."}`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("The essay was cut off before it finished. Try again.");
  }
  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
}

/**
 * Drafts one essay. `client` is an Anthropic client (or anything with the same
 * beta.messages.create shape, which is how the tests stub it).
 */
export async function draftEssay(client, { profile, scholarship, prompt }) {
  const system = buildSystem(profile);
  const messages = [{ role: "user", content: buildUserMessage(scholarship, prompt) }];
  let response = await client.beta.messages.create(requestParams(system, messages));
  let text = essayText(response);

  const problems = overLimits(text, prompt);
  if (problems.length) {
    const kind = prompt.format === "video" ? "script" : "essay";
    messages.push({ role: "assistant", content: response.content });
    messages.push({
      role: "user",
      content: `That is ${problems.join(", and ")}. Shorten it to fit without adding anything new. Output only the ${kind}.`,
    });
    response = await client.beta.messages.create(requestParams(system, messages));
    text = essayText(response);
  }

  const { words, chars } = measure(text, prompt);
  return { text, words, chars, gaps: findGaps(text), overLimit: overLimits(text, prompt).length > 0 };
}
