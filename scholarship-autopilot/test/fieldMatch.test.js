import { test } from "node:test";
import assert from "node:assert/strict";
import {
  matchField, pickEssay, pickOption, formatValue, getProfileValue, fileKey,
} from "../src/fieldMatch.js";

const field = (props) => ({ tag: "input", type: "text", label: "", placeholder: "", name: "", id: "", autocomplete: "", ...props });

test("matches common applicant fields by label, name, placeholder, or autocomplete", () => {
  const cases = [
    [{ label: "First Name *" }, "first_name"],
    [{ name: "applicant[last_name]" }, "last_name"],
    [{ name: "firstName" }, "first_name"],
    [{ placeholder: "Email address" }, "email"],
    [{ label: "Confirm email" }, "email"],
    [{ label: "Mobile phone" }, "phone"],
    [{ label: "Date of Birth" }, "date_of_birth"],
    [{ label: "High school graduation year" }, "grad_year"],
    [{ label: "Unweighted GPA" }, "gpa"],
    [{ label: "Intended major" }, "intended_major"],
    [{ label: "Current school" }, "school"],
    [{ label: "Name of college or university" }, "school"],
    [{ label: "ZIP code" }, "address.zip"],
    [{ label: "State" }, "address.state"],
    [{ label: "Street address" }, "address.street"],
    [{ label: "Country of citizenship" }, "citizenship"],
    [{ label: "Full legal name" }, "full_name"],
    [{ autocomplete: "section-billing postal-code", label: "Code" }, "address.zip"],
  ];
  for (const [props, expected] of cases) {
    assert.equal(matchField(field(props)), expected, JSON.stringify(props));
  }
});

test("never fills fields about other people or secrets", () => {
  for (const label of ["Parent/Guardian name", "Parent email", "Recommender email", "Counselor name", "Emergency contact phone", "Signature"]) {
    assert.equal(matchField(field({ label })), null, label);
  }
  assert.equal(matchField(field({ type: "password", label: "Email" })), null);
});

test('does not mistake "personal statement" for the state field', () => {
  assert.equal(matchField(field({ tag: "textarea", label: "Personal statement" })), null);
});

const essays = [
  { n: 1, prompt: "Tell us about your academic and career goals.", text: "Goals essay", gaps: [] },
  { n: 2, prompt: "Describe your involvement in your community.", text: "Community essay", gaps: [] },
];

test("matches essays to boxes by the prompt wording", () => {
  const box = (label) => field({ tag: "textarea", label });
  assert.equal(pickEssay(box("Describe your involvement in your community (250 words)"), essays).n, 2);
  assert.equal(pickEssay(box("In 300 words or fewer, tell us about your academic and career goals."), essays).n, 1);
});

test("falls back to the next unused essay only for essay-like boxes", () => {
  const box = (label) => field({ tag: "textarea", label });
  assert.equal(pickEssay(box("Personal statement"), essays, new Set([1])).n, 2);
  assert.equal(pickEssay(box("Anything else you would like to share?"), essays), null);
  assert.equal(pickEssay(box("Mailing instructions"), essays), null);
  assert.equal(pickEssay(box("Essay"), essays, new Set([1, 2])), null);
});

test("picks dropdown options for state codes and names", () => {
  const options = [
    { value: "", text: "Select" },
    { value: "CA", text: "California" },
    { value: "TX", text: "Texas" },
  ];
  assert.equal(pickOption(options, "TX").value, "TX");
  assert.equal(pickOption(options, "tx").value, "TX");
  assert.equal(pickOption(options, "Texas").value, "TX");
  assert.equal(pickOption([{ value: "tx", text: "TX" }], "Texas").value, "tx");
  assert.equal(pickOption(options, "Ohio"), null);
  assert.equal(pickOption([{ value: "us", text: "United States of America" }], "United States").value, "us");
});

test("formats dates and states for the field", () => {
  assert.equal(formatValue("date_of_birth", "2008-03-09", field({ placeholder: "MM/DD/YYYY" })), "03/09/2008");
  assert.equal(formatValue("date_of_birth", "2008-03-09", field({ type: "date" })), "2008-03-09");
  assert.equal(formatValue("address.state", "TX", field({ maxlength: 2 })), "TX");
});

test("reads nested profile values and builds the full name", () => {
  const profile = { first_name: "Ada", last_name: "Okafor", address: { city: "Houston" }, gpa: 3.8 };
  assert.equal(getProfileValue(profile, "full_name"), "Ada Okafor");
  assert.equal(getProfileValue(profile, "address.city"), "Houston");
  assert.equal(getProfileValue(profile, "gpa"), "3.8");
  assert.equal(getProfileValue(profile, "address.zip"), "");
});

test("knows which upload is the resume and which is the transcript", () => {
  assert.equal(fileKey(field({ label: "Upload your resume" })), "resume");
  assert.equal(fileKey(field({ name: "official_transcript" })), "transcript");
  assert.equal(fileKey(field({ label: "Headshot" })), null);
});

test("never pastes a video script into a text box", () => {
  const box = field({ tag: "textarea", label: "Personal statement" });
  const video = [{ n: 1, prompt: "What's your passion?", text: "[SHOT: me] Hi!", gaps: [], format: "video" }];
  assert.equal(pickEssay(box, video), null);
});
