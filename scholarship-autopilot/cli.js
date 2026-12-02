#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import {
  ROOT, UserError, projectPaths, loadProfile, loadScholarships, findScholarship, setStatus,
} from "./src/config.js";
import { essayPath, limitsFor, loadEssays } from "./src/essays.js";
import { draftEssay, hasEssayMaterial } from "./src/drafter.js";
import { formatStatus } from "./src/tracker.js";

const HELP = `Scholarship Autopilot

  node cli.js status                 Every scholarship, soonest deadline first
  node cli.js draft [id] [--force]   Draft essays for all "todo" scholarships, or just one
  node cli.js fill <id>              Open the application and fill it in (you click submit)
  node cli.js mark <id> <status>     Set a status: todo drafted filled submitted skipped won lost

Setup: copy profile.example.yaml to profile.yaml and scholarships.example.yaml to
scholarships.yaml, then fill both in. See README.md.`;

const rel = (file) => path.relative(process.cwd(), file) || file;

function explainApiError(err) {
  if (err instanceof Anthropic.AuthenticationError) {
    return new UserError("Your Anthropic API key was rejected. Check ANTHROPIC_API_KEY (see README.md).");
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new UserError("Hit the API rate limit. Wait a minute and run the same command again.");
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new UserError("Couldn't reach the Anthropic API. Check your internet connection.");
  }
  if (err instanceof Anthropic.APIError) {
    return new UserError(`API error ${err.status}: ${err.message}`);
  }
  return new UserError(`${err.message}\nIf this is about authentication, set ANTHROPIC_API_KEY (see README.md).`);
}

async function draft(paths, id, force) {
  const profile = loadProfile(paths.profile);
  if (!hasEssayMaterial(profile)) {
    throw new UserError(
      "profile.yaml has no essay material yet. Fill in at least your goals, background, activities, or stories first.",
    );
  }
  const list = loadScholarships(paths.scholarships);
  const targets = id ? [findScholarship(list, id)] : list.filter((s) => s.status === "todo");
  if (!targets.length) {
    console.log('Nothing to draft: no scholarships have status "todo".');
    return;
  }

  const client = new Anthropic();
  for (const s of targets) {
    if (!s.prompts.length) {
      console.log(`${s.id}: no essay prompts listed, skipping.`);
      continue;
    }
    for (const [i, prompt] of s.prompts.entries()) {
      const file = essayPath(paths.essays, s.id, i + 1);
      if (fs.existsSync(file) && !force) {
        console.log(`${s.id} #${i + 1}: already drafted (${rel(file)}). Use --force to redo it.`);
        continue;
      }
      process.stdout.write(`${s.id} #${i + 1}: drafting... `);
      let result;
      try {
        result = await draftEssay(client, { profile, scholarship: s, prompt });
      } catch (err) {
        console.log("failed.");
        throw explainApiError(err);
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${result.text}\n`);
      const limits = limitsFor(prompt);
      const unit = prompt.format === "video" ? "spoken words" : "words";
      const size = [`${result.words}${limits.words ? ` / ${limits.words}` : ""} ${unit}`];
      if (limits.chars) size.push(`${result.chars} / ${limits.chars} characters`);
      console.log(`${size.join(", ")} → ${rel(file)}`);
      for (const gap of result.gaps) console.log(`    [NEED] ${gap}`);
      if (result.overLimit) console.log("    Still over the limit. Trim it by hand.");
    }
    const allDrafted = loadEssays(paths.essays, s).every((e) => e.text);
    if (allDrafted && s.status === "todo") setStatus(paths.scholarships, s.id, "drafted");
  }
  console.log("\nRead every draft. Replace any [NEED: ...] marker with the real detail before running fill.");
}

async function fill(paths, id) {
  if (!id) throw new UserError("Usage: node cli.js fill <id>");
  const profile = loadProfile(paths.profile);
  const s = findScholarship(loadScholarships(paths.scholarships), id);
  const essays = loadEssays(paths.essays, s);

  for (const e of essays.filter((x) => !x.text)) {
    console.log(`Warning: essay ${e.n} isn't drafted yet (node cli.js draft ${s.id}).`);
  }
  for (const e of essays.filter((x) => x.gaps.length && x.format !== "video")) {
    console.log(`Warning: essay ${e.n} has ${e.gaps.length} [NEED] marker(s) and won't be filled until you fix ${rel(e.file)}.`);
  }
  for (const e of essays.filter((x) => x.format === "video")) {
    console.log(`Note: prompt ${e.n} is a video. Record it from ${rel(e.file)} and upload it on the site yourself.`);
  }

  const { runFill } = await import("./src/autofill.js");
  const { submitted, filledAny } = await runFill({
    scholarship: s, profile, essays, browserProfileDir: paths.browserProfile,
  });
  if (submitted) {
    setStatus(paths.scholarships, s.id, "submitted");
    console.log(`Marked ${s.id} as submitted.`);
  } else if (filledAny && ["todo", "drafted"].includes(s.status)) {
    setStatus(paths.scholarships, s.id, "filled");
    console.log(`Marked ${s.id} as filled. Run "node cli.js mark ${s.id} submitted" once you submit.`);
  }
}

async function main(argv) {
  const [command, ...rest] = argv;
  const flags = new Set(rest.filter((a) => a.startsWith("--")));
  const args = rest.filter((a) => !a.startsWith("--"));
  const paths = projectPaths(ROOT);

  switch (command) {
    case "status":
      console.log(formatStatus(loadScholarships(paths.scholarships), paths.essays));
      return;
    case "draft":
      await draft(paths, args[0], flags.has("--force"));
      return;
    case "fill":
      await fill(paths, args[0]);
      return;
    case "mark":
      if (args.length < 2) throw new UserError("Usage: node cli.js mark <id> <status>");
      findScholarship(loadScholarships(paths.scholarships), args[0]);
      setStatus(paths.scholarships, args[0], args[1]);
      console.log(`${args[0]} → ${args[1]}`);
      return;
    default:
      console.log(HELP);
  }
}

main(process.argv.slice(2)).catch((err) => {
  if (err instanceof UserError) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
});
