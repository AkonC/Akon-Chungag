// Circuit Path practice: one question at a time from the 18 subjects of the Circuit Path study app,
// 3 answer tiles, the reason after a pick, and Next for another. Each question is a short form of a quiz step in the app.
const M = Modifier, P = ColorProvider, { Normal, SemiBold } = FontWeight;
const K = { ground: P("#FFC2E2", "#4A1738"), ink: P("#3D0F2C", "#FFFFFF"), soft: P("#774563", "#CEC0C9"), box: P("#FFDDEF", "#5A2C4A"), line: P("#B57E9D", "#8F6F84"), accent: P("#7A2A5C", "#FFC2E2"), onAccent: P("#FFFFFF", "#4A1738"), track: P("#DEA4C3", "#693E5A") };

// from start.js and parts.js, as they are
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// The 18 subjects in the app's order: [id, name, a shorter name for narrow cells]
const SUBJECTS = [["el", "Electronics", "Electronics"], ["emb", "Embedded systems", "Embedded"], ["semi", "Semiconductors", "Devices"], ["phys", "Physics", "Physics"], ["logic", "Digital logic", "Logic"], ["arch", "Computer architecture", "CPU design"], ["pcb", "PCB design", "PCB design"], ["robo", "Robotics", "Robotics"], ["rf", "RF & wireless", "RF"], ["ca", "Circuit analysis", "Circuits"], ["analog", "Analog electronics", "Analog"], ["power", "Power electronics", "Power"], ["calc1", "Calculus I", "Calculus 1"], ["calc2", "Calculus II", "Calculus 2"], ["calc3", "Calculus III", "Calculus 3"], ["ai", "AI & machine learning", "AI & ML"], ["py", "Python", "Python"], ["cpp", "C++", "C++"]];
// [subject, question, 3 answers, the right one, why]: one round through all 18 subjects, then a second
const Q = [
  [0, "Two 6 V cells in series give", ["3 V", "6 V", "12 V"], 2, "Cells in series add: 6 V + 6 V = 12 V."],
  [1, "RELOAD = 4: ticks a cycle?", ["4", "5", "3"], 1, "SysTick counts 4, 3, 2, 1, 0: five ticks."],
  [2, "Which type has majority holes?", ["N", "i", "P"], 2, "Acceptors such as boron leave holes: P-type."],
  [3, "Same force, twice the mass. a is", ["×2", "÷2", "same"], 1, "a = F/m: twice the mass, half the acceleration."],
  [4, "A + 1 in Boolean algebra", ["A", "0", "1"], 2, "OR with 1 is always 1, whatever A is."],
  [5, "A half adder's sum bit is", ["XOR", "AND", "OR"], 0, "The sum is 1 when the bits differ: XOR. The carry is AND."],
  [6, "Silkscreen letter of an LED", ["D", "L", "R"], 0, "An LED is a diode, so D. L marks an inductor."],
  [7, "Raise Kp. The settling time is", ["less", "more", "same"], 0, "More Kp pushes harder on the same error, so it settles sooner."],
  [8, "+3 dB multiplies power by", ["×3", "×2", "×10"], 1, "10·log₁₀ 2 ≈ 3, so +3 dB is about double."],
  [9, "0.004 A in mA is", ["0.4", "4", "40"], 1, "Milli is a thousandth: 0.004 A = 4 mA."],
  [10, "10:1 divider gain in dB", ["−10", "+20", "−20"], 2, "20·log₁₀(0.1) = −20 dB: a loss."],
  [11, "Bridge on 60 Hz: pulses a second", ["60", "120", "30"], 1, "2 pulses a cycle × 60 cycles = 120."],
  [12, "d/dx of x⁵", ["5x⁴", "x⁴", "5x⁵"], 0, "Power rule: n·xⁿ⁻¹ gives 5x⁴."],
  [13, "1 + ⅓ + ⅑ + … equals", ["3", "2", "3/2"], 2, "a/(1 − r) = 1/(1 − ⅓) = 3/2."],
  [14, "∂/∂x of 4xy", ["4x", "4y", "4"], 1, "Hold y fixed: 4xy = (4y)·x, so the slope is 4y."],
  [15, "Linear score −0.7. Class?", ["0", "1", "tie"], 0, "Below 0 is the class-0 side of the boundary."],
  [16, "Python: 6 / 2 gives", ["3", "3.00", "3.0"], 2, "/ always gives a float, so 3.0."],
  [17, "C++: int(7.9) is", ["7.9", "7", "8"], 1, "The cast drops the .9; it does not round."],
  [0, "Silicon diode drop when it's on", ["0.7 V", "0.3 V", "7 V"], 0, "A conducting silicon diode keeps about 0.7 V."],
  [1, "Pressed, pull-up input reads", ["0", "1", "float"], 0, "The button ties the pin to ground, so it reads 0."],
  [2, "VBE up by how many mV for 10× IC?", ["6", "60", "700"], 1, "26 mV × ln 10 ≈ 60 mV for each ×10 in IC."],
  [3, "Speed ×2. Kinetic energy is", ["×2", "×4", "×8"], 1, "K = ½mv²: (2v)² is 4 times v²."],
  [4, "1 only when both inputs are 1", ["AND", "OR", "XOR"], 0, "That is AND. OR needs just one 1; XOR needs them to differ."],
  [5, "4-bit two's complement: 7 + 1", ["8", "0", "−8"], 2, "8 is past the top, 7, so it wraps to −8: overflow."],
  [6, "Wider trace: resistance", ["more", "same", "less"], 2, "R = ρL/A: more width, more area, less R."],
  [7, "Overshoot. Raise which gain?", ["Kp", "Ki", "Kd"], 2, "Kd damps the swing; Kp and Ki push it further."],
  [8, "f doubles. Wavelength is", ["×2", "÷2", "same"], 1, "λ = c/f: twice the f, half the λ."],
  [9, "V stays, R doubles. The current is", ["÷2", "×2", "same"], 0, "I = V/R: twice the R, half the current."],
  [10, "Rf = R1, non-inverting. Gain?", ["2", "1", "−1"], 0, "Gain = 1 + Rf/R1 = 1 + 1 = 2."],
  [11, "Duty cycle with the most ripple", ["10 %", "90 %", "50 %"], 2, "Ripple goes as D(1 − D), largest at D = 0.5."],
  [12, "Slope equals height everywhere", ["x²", "eˣ", "sin x"], 1, "d/dx eˣ = eˣ at every point."],
  [13, "Mean of sin x over a period", ["0", "½", "2/π"], 0, "The two halves cancel, so the mean is 0."],
  [14, "Curl of an electrostatic field", ["E", "ρ/ε₀", "0"], 2, "∮E·dl = 0 round any loop, so curl E = 0."],
  [15, "Squared loss: off by 3 vs by 1", ["3×", "9×", "same"], 1, "3² = 9 times 1²: big misses cost much more."],
  [16, "Python: 7 // 2 gives", ["3", "3.5", "4"], 0, "// rounds down to a whole number: 3."],
  [17, "C++: int a = 2 / 5; a is", ["0", "0.4", "1"], 0, "Both are ints, so 2 / 5 is integer division: 0."],
];

// Widths in em, and how many lines a text takes in a room (dp) at a size (sp, with the person's text size).
const wide = t => [...String(t)].reduce((w, c) => w + (/[a-z]/.test(c) ? 0.55 : /[A-Z]/.test(c) ? 0.7 : /\d/.test(c) ? 0.6 : /[\s.,:;'’()\/|!-]/.test(c) ? 0.33 : 0.65), 0);
const lines = (t, px, room) => { let n = 1, x = 0; for (const w of String(t).split(" ")) { const ww = wide(w) * px; if (x > 0 && x + 0.33 * px + ww > room * 0.9) { n++; x = ww; } else x += (x > 0 ? 0.33 * px : 0) + ww; } return n; };
const TILE_EM = Math.max(...Q.flatMap(q => q[2].map(wide)));
const GAP = 6, R = RoundedCornerShape(12);

widget = {
  initialState: { n: 0, pick: null, log: {}, won: {} },   // log: by day, [right, tried]; won: subjects with a right answer
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // "right today" starts again at midnight
  actions: {
    pick(ctx, a) {
      const s = ctx.state, q = Q[s.n % Q.length], i = a?.i;
      if (s.pick !== null || !(i >= 0 && i < 3)) return;
      s.pick = i;
      const day = dayOf(ctx.now, ctx.timeZone), got = i === q[3] ? 1 : 0, t = s.log[day] ?? [0, 0];
      s.log[day] = [t[0] + got, t[1] + 1];
      for (const k of Object.keys(s.log)) if (+k < day - 30) delete s.log[k];
      if (got) s.won[SUBJECTS[q[0]][0]] = 1;
    },
    next(ctx) { ctx.state.n = (ctx.state.n + 1) % Q.length; ctx.state.pick = null; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), fs = ctx.fontScale, s = ctx.state, w = W - 2 * E;
    const n = s.n % Q.length, q = Q[n], done = s.pick !== null, hit = s.pick === q[3];
    const today = s.log[dayOf(ctx.now, ctx.timeZone)] ?? [0, 0], won = SUBJECTS.filter(x => s.won[x[0]]).length;
    const tall = (k, size) => (size * 1.17 + (k - 1) * size * (size < 20 ? 1.3 : 1.17)) * fs;   // the height of k lines
    // Each part keeps the room of the longest text that it can hold, so nothing moves from one question to the next.
    const most = (texts, size, room) => Math.max(...texts.map(t => lines(t, size * fs, room)));
    const qLines = (size, room) => most(Q.map(x => x[1]), size, room);
    const sLines = (size, room) => most([...Q.map(x => "Not quite. " + x[4]), "Question 36 of 36", "188 of 199 right today"], size, room);
    const name = (size, room) => { const [, full, short] = SUBJECTS[q[0]]; return wide(full) * size * fs <= room * 0.9 ? full : short; };
    const label = (size, room, verdict) => { const t = name(size, room), z = wide(t) * size * fs <= room * 0.9 ? size : 13; return verdict && done ? say(hit ? "Right" : "Not quite", size, SemiBold, K.ink) : say(t, z, Normal, K.soft); };
    const ask = (size, k) => Box(M.fillMaxWidth().heightIn({ min: tall(k, size) }), say(q[1], size, FontWeight.Bold, K.ink, M, { maxLines: k }));
    const pre = today[1] ? today[0] + " of " + today[1] + " right today" : "Question " + (n + 1) + " of " + Q.length;
    const slot = (size, k) => Box(M.fillMaxWidth().heightIn({ min: tall(k, size) }), say(done ? (hit ? "Right. " : "Not quite. ") + q[4] : pre, size, Normal, done ? K.ink : K.soft, M, { maxLines: k }));
    // An answer tile: open in the track's tone; once answered the right one is lit with a check, a wrong pick is ringed with an x.
    const tile = (i, tw, ts) => {
      const o = q[2][i], good = i === q[3], mine = i === s.pick, state = done && good ? "Right answer" : done && mine ? "Your pick, not right" : null;
      const fill = !done ? K.track : good ? K.accent : mine ? K.ground : K.box, ink = done && good ? K.onAccent : done && !mine ? K.soft : K.ink;
      const mark = state && tw >= wide(o) * ts * fs + 6 + 20 + 12;
      let m = M.weight(1).fillMaxHeight().clip(R).background(fill);
      if (done && mine && !good) m = m.border(2, K.ink, R);
      m = m.clickable(action("pick", { i }), { enabled: !done });
      if (state && !mark) m = m.semantics({ contentDescription: o + ", " + state });
      return Box(m.padding({ horizontal: 4 }), { contentAlignment: Alignment.Center }, Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, say(o, ts, done && good ? FontWeight.Bold : SemiBold, ink), mark ? Icon(good ? "check" : "x", M.size(20), { tint: ink, bold: true, contentDescription: state }) : null));
    };
    const next = (tw, ts) => {
      const words = tw >= 2.35 * ts * fs + 6 + 20 + 12;
      return Box(M.weight(1).fillMaxHeight().clip(R).border(done ? 2 : 1, done ? K.ink : K.line, R).clickable(action("next")).padding({ horizontal: 4 }), { contentAlignment: Alignment.Center }, Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, words ? say("Next", ts, SemiBold, K.ink) : null, Icon("arrowRight", M.size(20), { tint: K.ink, bold: true, contentDescription: words ? null : "Next question" })));
    };
    // The board: 2 by 2 (the 3 answers and Next), or 1 column of 4 in a high, narrow cell.
    const board = (m, bw, stack) => {
      const cols = stack ? 1 : 2, tw = (bw - (cols - 1) * GAP) / cols, ts = tw >= TILE_EM * 15 * fs + 12 ? 15 : 13;
      const row = (...kids) => Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(GAP) }, kids);
      return Column(m, { verticalArrangement: Arrangement.spacedBy(GAP) }, stack ? [row(tile(0, tw, ts)), row(tile(1, tw, ts)), row(tile(2, tw, ts)), row(next(tw, ts))] : [row(tile(0, tw, ts), tile(1, tw, ts)), row(tile(2, tw, ts), next(tw, ts))]);
    };
    const root = (...parts) => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), parts));
    const inner = H - 2 * E;

    if (f === "wide" && H < 160) {   // a phone on its side: 1 row, the question and the board
      const bw = Math.ceil(2 * (TILE_EM * 13 * fs + 12) + GAP), cw = w - bw - 12, qs = qLines(15, cw) * 15 * 1.3 * fs <= H - 24 ? 15 : 13;
      return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, Box(M.weight(1), ask(qs, qLines(qs, cw))), board(M.width(bw).fillMaxHeight(), bw, false)));
    }
    if (f === "small") {   // the question and the board; the verdict takes the label's line
      const qs = W >= 150 && tall(qLines(15, w), 15) + 8 + 2 * 36 + GAP <= inner ? 15 : 13, k = qLines(qs, w), withLabel = inner - tall(k, qs) - 8 - (2 * 34 + GAP) >= tall(1, qs) + 4;
      return root(withLabel ? [label(qs, w, true), Spacer(M.height(4))] : null, ask(qs, k), Spacer(M.height(8)), board(M.weight(1).fillMaxWidth(), w, false));
    }
    if (f === "wide") {   // the question and the reason at the start, the board at the end
      const bw = Math.ceil(Math.max(2 * (TILE_EM * 13 * fs + 12) + GAP, w * 0.42)), cw = w - bw - 16, qs = qLines(17, cw) <= 3 ? 17 : 15, ls = H < 180 ? 13 : 15, ss = 13;
      const k = qLines(qs, cw), sk = sLines(ss, cw), head = tall(1, ls) + 4 + tall(k, qs), withLabel = head <= inner, withSlot = inner - (withLabel ? head : tall(k, qs)) - 8 >= tall(sk, ss);
      return root(Row(M.fillMaxSize(), { horizontalArrangement: Arrangement.spacedBy(16) }, Column(M.weight(1).fillMaxHeight(), withLabel ? [label(ls, cw), Spacer(M.height(4))] : null, ask(qs, k), Spacer(M.weight(1)), withSlot ? slot(ss, sk) : null), board(M.width(bw).fillMaxHeight(), bw, false)));
    }
    const ls = W < 150 ? 13 : 15, ss = W < 150 ? 13 : 15, qs = f === "large" ? (qLines(20, w) <= 3 ? 20 : 17) : qLines(17, w) <= 4 ? 17 : 15;
    const k = qLines(qs, w), sk = sLines(ss, w), head = tall(1, ls) + 4 + tall(k, qs), slotH = 8 + tall(sk, ss), boardMin = 2 * 44 + GAP;
    const withSlot = inner - head - 12 - boardMin >= slotH;
    if (f === "tall") {   // the question, the reason, then the board takes the rest
      const region = inner - head - (withSlot ? slotH : 0) - 12, stack = region >= 4 * 44 + 3 * GAP && w < region * 0.6;
      return root(label(ls, w), Spacer(M.height(4)), ask(qs, k), withSlot ? [Spacer(M.height(8)), slot(ss, sk)] : null, Spacer(M.height(12)), board(M.weight(1).fillMaxWidth(), w, stack));
    }
    // large: also the 18 subjects as dots, lit where a question was answered right, the current one marked
    const cols = H >= 480 ? 6 : 18, dotsH = Math.ceil(18 / cols) * w / cols, stripH = 12 + tall(1, 13) + 6 + dotsH;
    const withStrip = inner - head - (withSlot ? slotH : 0) - 12 - boardMin >= stripH;
    const strip = Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(6) }, say(won ? won + " of 18 subjects right" : "18 subjects", 13, Normal, K.soft), Dots(M.fillMaxWidth().semantics({ contentDescription: won + " of 18 subjects answered right, now " + SUBJECTS[q[0]][1] }), { data: SUBJECTS.map(x => (s.won[x[0]] ? 1 : 0)), columns: cols, gap: 0.3, shape: "circle", color: K.accent, today: q[0] }));
    return root(label(ls, w), Spacer(M.height(4)), ask(qs, k), withSlot ? [Spacer(M.height(8)), slot(ss, sk)] : null, withStrip ? [Spacer(M.height(12)), strip] : null, Spacer(M.height(12)), board(M.weight(1).fillMaxWidth(), w, false));
  },
};
