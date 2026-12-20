// شرح مرئي متحرك (Motion Graphic) للقسمة المطولة: قاعدة 4 خطوات (اقسم ← اضرب ← اطرح ← نزّل)
// مصمم لأسلم بشرح سهل ولذيذ وغير مركّب، مع أمثلة منهجه والتحقق بالضرب.
(function (root) {
  "use strict";

  const PRESETS = [
    { a: 84, b: 4, label: "84 ÷ 4 (سهلة)" },
    { a: 612, b: 3, label: "612 ÷ 3 (سرّ الصفر!)" },
    { a: 726, b: 22, label: "726 ÷ 22" },
    { a: 3813, b: 31, label: "3,813 ÷ 31" },
    { a: 7371, b: 29, label: "7,371 ÷ 29 (بباقي)" },
  ];

  function buildSteps(dividend, divisor) {
    const a = Math.floor(Number(dividend));
    const b = Math.floor(Number(divisor));
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b <= 0 || a > 999999 || b > 999) {
      throw new Error("أرقام القسمة مش مظبوطة");
    }
    const digits = String(a).split("").map(Number);
    const quotient = Math.floor(a / b);
    const remainder = a % b;

    const steps = [];
    // كل صف في العرض: { kind: "sub"|"rem", value, endCol, bringDigit? }
    const rows = [];

    if (a < b) {
      steps.push({
        phase: "divide", col: digits.length - 1, qIndex: 0, qDigit: 0,
        qText: "0", rowsCount: 0, activeVal: a,
        title: "الرقم أصغر من المقسوم عليه!",
        say: `الـ ${a} أصغر من ${b}، يبقى الـ ${b} ما تدخلش فيها ولا مرة ← الناتج 0 والباقي ${a}.`,
      });
      steps.push({
        phase: "done", col: digits.length - 1, qText: "0", rowsCount: 0,
        title: "خلصنا! 🎉",
        say: `الناتج = 0 والباقي = ${a}.`,
      });
      return { dividend: a, divisor: b, quotient, remainder, digits, steps, rows };
    }

    // نبدأ من أول جزء يكفي للقسمة عشان مانلخبطش الولد بأصفار على الشمال
    let idx = 0;
    let cur = digits[0];
    while (cur < b && idx + 1 < digits.length) {
      idx += 1;
      cur = cur * 10 + digits[idx];
    }

    if (idx > 0) {
      steps.push({
        phase: "pick", col: idx, qText: "", rowsCount: 0, activeVal: cur,
        title: "نبدأ بأول رقمين",
        say: `الرقم الأول (${digits.slice(0, idx).join("")}) أصغر من ${b}، فناخد معاه اللي جنبه: نبدأ بـ ${cur} 💡`,
      });
    }

    let qText = "";
    for (let pos = idx; pos < digits.length; pos++) {
      const qDigit = Math.floor(cur / b);
      const prod = qDigit * b;
      const diff = cur - prod;
      qText += String(qDigit);

      steps.push({
        phase: "divide",
        col: pos,
        qDigit,
        qText,
        rowsCount: rows.length,
        activeVal: cur,
        title: "1) اقسم 🔵",
        say: cur < b
          ? `الـ ${cur} أصغر من ${b}! ماينفعش تتقسم ← نحط 0 فوق عشان نحفظ الخانة!`
          : `كام ${b} جوه الـ ${cur}؟ → ${qDigit} (عشان ${b} × ${qDigit} = ${prod})`,
      });

      rows.push({ kind: "sub", value: prod, endCol: pos });
      steps.push({
        phase: "multiply",
        col: pos,
        qDigit,
        qText,
        rowsCount: rows.length,
        prod,
        title: "2) اضرب 🟣",
        say: `اضرب ${qDigit} × ${b} = ${prod}، واكتبها تحت الـ ${cur}.`,
      });

      rows.push({ kind: "rem", value: diff, endCol: pos });
      steps.push({
        phase: "subtract",
        col: pos,
        qDigit,
        qText,
        rowsCount: rows.length,
        diff,
        title: "3) اطرح 🟠",
        say: `اطرح: ${cur} − ${prod} = ${diff}${diff < b ? ` (أصغر من ${b} ✓)` : ""}.`,
      });

      if (pos + 1 < digits.length) {
        const nextD = digits[pos + 1];
        const nextCur = diff * 10 + nextD;
        rows[rows.length - 1] = { kind: "rem", value: diff, endCol: pos, brought: nextD, combined: nextCur };
        steps.push({
          phase: "bringdown",
          col: pos + 1,
          qText,
          rowsCount: rows.length,
          brought: nextD,
          combined: nextCur,
          title: "4) نزّل 🟢",
          say: `نزّل الرقم اللي عليه الدور (${nextD}) جنب الـ ${diff} ← بقت ${nextCur}!`,
        });
        cur = nextCur;
      } else {
        cur = diff;
      }
    }

    const check = `${quotient} × ${b}${remainder ? ` + ${remainder}` : ""} = ${a}`;
    steps.push({
      phase: "done",
      col: digits.length - 1,
      qText,
      rowsCount: rows.length,
      title: "ممتاز! خلصنا 🏆",
      say: `الناتج = ${quotient}${remainder ? ` والباقي = ${remainder}` : " (من غير باقي!)"}. نتأكد بالضرب: ${check} ✅`,
    });

    return { dividend: a, divisor: b, quotient, remainder, digits, steps, rows };
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "onclick") node.addEventListener("click", v);
        else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, String(v));
      }
    }
    for (const ch of children.flat(Infinity)) {
      if (ch === null || ch === undefined || ch === false) continue;
      node.append(typeof ch === "string" || typeof ch === "number" ? document.createTextNode(String(ch)) : ch);
    }
    return node;
  }

  function renderTableau(model, step) {
    const cols = model.digits.length;
    const leadCols = cols - model.qTextPrefixLen;
    const grid = el("div", { class: "ld-tableau", dir: "ltr" });

    // صف الناتج فوق
    const qRow = el("div", { class: "ld-qrow" });
    qRow.append(el("span", { class: "ld-div-spacer" }));
    const qDigits = step.qText || "";
    const firstCol = cols - String(model.quotient).length;
    for (let c = 0; c < cols; c++) {
      const qi = c - firstCol;
      const ch = qi >= 0 && qi < qDigits.length ? qDigits[qi] : "";
      const isNew = ch && qi === qDigits.length - 1 && step.phase === "divide";
      qRow.append(el("span", { class: "ld-cell ld-q" + (isNew ? " pop" : "") }, ch));
    }
    grid.append(qRow);

    // صف المقسوم عليه والمقسوم
    const dRow = el("div", { class: "ld-drow" });
    dRow.append(el("span", { class: "ld-divisor" }, String(model.divisor)));
    const bracket = el("div", { class: "ld-bracket" });
    for (let c = 0; c < cols; c++) {
      const hl = step.phase === "pick" && c <= step.col ? " hl"
        : step.phase === "bringdown" && c === step.col ? " drop-src" : "";
      bracket.append(el("span", { class: "ld-cell" + hl }, String(model.digits[c])));
    }
    dRow.append(bracket);
    grid.append(dRow);

    // صفوف الطرح والباقي والتنزيل لحد rowsCount الحالي
    const visibleRows = model.rows.slice(0, step.rowsCount || 0);
    visibleRows.forEach((r, idx) => {
      const isLatest = idx === visibleRows.length - 1;
      const rowEl = el("div", { class: `ld-wrow ${r.kind}` + (isLatest ? " latest" : "") });
      rowEl.append(el("span", { class: "ld-op" }, r.kind === "sub" ? "−" : ""));

      const showBrought = r.kind === "rem" && r.brought !== undefined && (!isLatest || step.phase !== "subtract");
      const valStr = String(r.value);
      const startCol = r.endCol - valStr.length + 1;

      for (let c = 0; c < cols; c++) {
        if (c >= startCol && c <= r.endCol) {
          rowEl.append(el("span", { class: "ld-cell" }, valStr[c - startCol]));
        } else if (showBrought && c === r.endCol + 1) {
          rowEl.append(el("span", { class: "ld-cell ld-brought" + (isLatest && step.phase === "bringdown" ? " drop" : "") }, String(r.brought)));
        } else {
          rowEl.append(el("span", { class: "ld-cell empty" }, ""));
        }
      }
      grid.append(rowEl);
    });

    return grid;
  }

  function render(container, initialA = 7371, initialB = 29) {
    let model = buildSteps(initialA, initialB);
    model.qTextPrefixLen = String(model.quotient).length;
    let stepIdx = 0;
    let playing = false;
    let timer = null;
    let slow = true;

    const stopPlay = () => {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
    };

    const loadProblem = (a, b) => {
      stopPlay();
      model = buildSteps(a, b);
      model.qTextPrefixLen = String(model.quotient).length;
      stepIdx = 0;
      paint();
    };

    const rootEl = el("div", { class: "ld-box stack" });
    container.replaceChildren(rootEl);

    function paint() {
      const step = model.steps[stepIdx] || model.steps[0];
      const phases = [
        ["divide", "1. اقسم", "blue"],
        ["multiply", "2. اضرب", "purple"],
        ["subtract", "3. اطرح", "orange"],
        ["bringdown", "4. نزّل", "green"],
      ];

      const pills = el("div", { class: "ld-phases" }, phases.map(([id, label, clr]) =>
        el("span", { class: `ld-phase ${clr}` + (step.phase === id ? " on" : "") }, label)));

      const presets = el("div", { class: "ld-presets" }, PRESETS.map((p) =>
        el("button", {
          class: "btn small" + (model.dividend === p.a && model.divisor === p.b ? "" : " ghost"),
          onclick: () => loadProblem(p.a, p.b),
        }, p.label)));

      const inA = el("input", { type: "number", min: "1", max: "999999", value: String(model.dividend), "aria-label": "المقسوم", style: "width:110px" });
      const inB = el("input", { type: "number", min: "1", max: "999", value: String(model.divisor), "aria-label": "المقسوم عليه", style: "width:86px" });
      const customForm = el("div", { class: "ld-custom row", dir: "ltr" },
        inA, el("b", {}, "÷"), inB,
        el("button", { class: "btn small", onclick: () => {
          const na = Number(inA.value), nb = Number(inB.value);
          if (na >= 1 && nb >= 1 && na <= 999999 && nb <= 999) loadProblem(na, nb);
        } }, "جرّب!"));

      const explain = el("div", { class: `ld-explain phase-${step.phase}` },
        el("div", { class: "ld-explain-title" }, step.title),
        el("p", { class: "ld-explain-say" }, step.say),
        el("div", { class: "muted", style: "font-size:13px" }, `خطوة ${stepIdx + 1} من ${model.steps.length}`));

      const controls = el("div", { class: "ld-controls row" },
        el("button", { class: "btn small ghost", disabled: stepIdx <= 0, onclick: () => { stopPlay(); stepIdx = Math.max(0, stepIdx - 1); paint(); } }, "⏮ ارجع"),
        el("button", { class: "btn glow", onclick: () => {
          if (playing) { stopPlay(); paint(); return; }
          if (stepIdx >= model.steps.length - 1) stepIdx = 0;
          playing = true;
          paint();
          timer = setInterval(() => {
            if (stepIdx < model.steps.length - 1) { stepIdx += 1; paint(); }
            else { stopPlay(); paint(); }
          }, slow ? 1900 : 1000);
        } }, playing ? "⏸ وقف" : "▶ شغّل بالحركة"),
        el("button", { class: "btn small", disabled: stepIdx >= model.steps.length - 1, onclick: () => { stopPlay(); stepIdx = Math.min(model.steps.length - 1, stepIdx + 1); paint(); } }, "⏭ التالي"),
        el("button", { class: "btn small ghost", onclick: () => { stopPlay(); stepIdx = 0; paint(); } }, "🔄 الأول"),
        el("button", { class: "btn small ghost", onclick: () => {
          slow = !slow;
          if (playing) { stopPlay(); }
          paint();
        } }, slow ? "🐢 سرعة هادية" : "⚡ سرعة أسرع"));

      rootEl.replaceChildren(
        el("div", { class: "ld-hero-head" },
          el("h2", {}, "🎬 القسمة المطولة بالحركة"),
          el("p", { class: "muted" }, "4 خطوات بس بيتكرروا زي اللعبة: اقسم ← اضرب ← اطرح ← نزّل!")),
        pills,
        presets,
        customForm,
        el("div", { class: "ld-stage" }, renderTableau(model, step)),
        explain,
        controls
      );
    }

    paint();
    return { destroy: stopPlay };
  }

  const api = { PRESETS, buildSteps, render };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LongDivisionMotion = api;
})(typeof window !== "undefined" ? window : globalThis);
