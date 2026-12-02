import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { draftEssay, essayProfile, buildUserMessage, hasEssayMaterial, MODEL } from "../src/drafter.js";
import { loadProfile } from "../src/config.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const profile = {
  first_name: "Ada",
  email: "ada@example.com",
  phone: "555-0100",
  date_of_birth: "2008-03-09",
  address: { street: "1 Main St", city: "Houston", state: "TX", zip: "77001" },
  files: { resume: "/home/ada/resume.pdf" },
  goals: "Study civil engineering to fix flooding in my neighborhood.",
  activities: [{ name: "Robotics", role: "", years: "" }],
  awards: [""],
};

const scholarship = { id: "s1", name: "Flood Futures Award", about: "Supports Gulf Coast students." };

/** A stand-in for the Anthropic client that records requests and replays canned replies. */
function stubClient(replies) {
  const requests = [];
  return {
    requests,
    beta: {
      messages: {
        create: async (params) => {
          requests.push(structuredClone(params));
          const reply = replies.shift();
          return { stop_reason: "end_turn", ...reply, content: reply.content ?? [{ type: "text", text: reply.text }] };
        },
      },
    },
  };
}

test("contact details and blank template fields never reach the model", () => {
  const sent = essayProfile(profile);
  assert.equal(sent.email, undefined);
  assert.equal(sent.phone, undefined);
  assert.equal(sent.date_of_birth, undefined);
  assert.equal(sent.files, undefined);
  assert.deepEqual(sent.address, { city: "Houston", state: "TX" });
  assert.deepEqual(sent.activities, [{ name: "Robotics" }]);
  assert.equal(sent.awards, undefined);
  assert.equal(profile.email, "ada@example.com", "the original profile is not modified");
});

test("sends the profile in the system prompt and the prompt in the user turn", async () => {
  const client = stubClient([{ text: "My street flooded twice." }]);
  const result = await draftEssay(client, { profile, scholarship, prompt: { text: "Why engineering?", word_limit: 300 } });

  assert.equal(result.text, "My street flooded twice.");
  assert.equal(client.requests.length, 1);
  const req = client.requests[0];
  assert.equal(req.model, MODEL);
  assert.match(req.system[0].text, /use only facts that appear in the profile/);
  assert.match(req.system[1].text, /civil engineering/);
  assert.doesNotMatch(req.system[1].text, /ada@example\.com|555-0100|1 Main St/);
  assert.match(req.messages[0].content, /Why engineering\?/);
  assert.match(req.messages[0].content, /Word limit: 300/);
});

test("reports [NEED] markers instead of hiding them", async () => {
  const client = stubClient([{ text: "I led [NEED: name of the team you led] to state finals." }]);
  const result = await draftEssay(client, { profile, scholarship, prompt: { text: "Leadership?" } });
  assert.deepEqual(result.gaps, ["name of the team you led"]);
});

test("asks for a shorter version when the draft is over the word limit", async () => {
  const long = Array(40).fill("word").join(" ");
  const client = stubClient([{ text: long }, { text: "short enough now" }]);
  const result = await draftEssay(client, { profile, scholarship, prompt: { text: "Goals?", word_limit: 10 } });

  assert.equal(client.requests.length, 2);
  assert.match(client.requests[1].messages.at(-1).content, /40 words and the limit is 10/);
  assert.equal(client.requests[1].messages[1].role, "assistant");
  assert.equal(result.words, 3);
  assert.equal(result.overLimit, false);
});

test("surfaces a refusal as an error instead of saving an empty essay", async () => {
  const client = stubClient([{ stop_reason: "refusal", content: [], stop_details: { explanation: "nope" } }]);
  await assert.rejects(
    draftEssay(client, { profile, scholarship, prompt: { text: "x" } }),
    /declined to write this essay: nope/,
  );
});

test("includes what the sponsor values in the request", () => {
  const msg = buildUserMessage(scholarship, { text: "Why you?" });
  assert.match(msg, /Supports Gulf Coast students/);
  assert.match(msg, /aim for about 400 words/);
});

test("the untouched profile template sends no made-up placeholder text", () => {
  const template = loadProfile(path.join(root, "profile.example.yaml"));
  assert.deepEqual(essayProfile(template), { address: { country: "United States" } });
  assert.equal(hasEssayMaterial(template), false);
  assert.equal(hasEssayMaterial(profile), true);
});

test("video prompts ask for a script sized to the time limit", async () => {
  const msg = buildUserMessage(scholarship, { format: "video", seconds: 120, text: "What's your passion?" });
  assert.match(msg, /Video prompt: What's your passion\?/);
  assert.match(msg, /at most 120 seconds, so at most 276 spoken words/);
  assert.doesNotMatch(msg, /Word limit/);
});

test("[SHOT] notes don't count toward a video's spoken-word limit", async () => {
  const shots = Array(10).fill("[SHOT: wide view of the lab bench with the robot]").join("\n");
  const client = stubClient([{ text: `${shots}\nThis is me building it.` }]);
  const result = await draftEssay(client, { profile, scholarship, prompt: { format: "video", seconds: 3, text: "x" } });
  assert.equal(client.requests.length, 1, "no trim pass: only 5 spoken words against a limit of 6");
  assert.equal(result.words, 5);
});

test("character limits are sent and enforced", async () => {
  const client = stubClient([{ text: "x".repeat(120) }, { text: "short" }]);
  const result = await draftEssay(client, { profile, scholarship, prompt: { text: "Why college?", char_limit: 100 } });
  assert.match(client.requests[0].messages[0].content, /Character limit: 100 characters/);
  assert.match(client.requests[1].messages.at(-1).content, /120 characters and the limit is 100/);
  assert.equal(result.chars, 5);
  assert.equal(result.overLimit, false);
});
