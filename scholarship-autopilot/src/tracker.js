import { CLOSED_STATUSES } from "./config.js";
import { loadEssays } from "./essays.js";

const DAY = 24 * 60 * 60 * 1000;

/** Whole days from today until the deadline (0 = due today, negative = past). */
export function daysUntil(deadline, today = new Date()) {
  if (!deadline) return null;
  const due = new Date(`${deadline}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due - start) / DAY);
}

function leftLabel(days) {
  if (days == null) return "-";
  if (days < 0) return "past";
  if (days === 0) return "TODAY";
  return `${days}d`;
}

export function formatStatus(list, essaysDir, today = new Date()) {
  if (!list.length) return "No scholarships yet. Add some to scholarships.yaml.";

  const rows = list.map((s) => {
    const essays = loadEssays(essaysDir, s);
    const drafted = essays.filter((e) => e.text).length;
    const gaps = essays.reduce((n, e) => n + e.gaps.length, 0);
    const days = daysUntil(s.deadline, today);
    return {
      closed: CLOSED_STATUSES.has(s.status),
      days,
      cells: [
        s.deadline ?? "-",
        leftLabel(days),
        s.status,
        s.id,
        essays.length ? `${drafted}/${essays.length}${gaps ? ` (${gaps} NEED)` : ""}` : "none",
        s.name ?? "",
      ],
    };
  });

  // Open applications first, soonest deadline first; no-deadline ones last.
  rows.sort((a, b) => (a.closed - b.closed) || ((a.days ?? Infinity) - (b.days ?? Infinity)));

  const header = ["Deadline", "Left", "Status", "ID", "Essays", "Name"];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r.cells[i]).length)));
  const line = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join("  ").trimEnd();

  const out = [line(header), line(widths.map((w) => "-".repeat(w))), ...rows.map((r) => line(r.cells))];
  const urgent = rows.filter((r) => !r.closed && r.days != null && r.days >= 0 && r.days <= 7).length;
  if (urgent) out.push("", `${urgent} open application(s) due within 7 days.`);
  return out.join("\n");
}
