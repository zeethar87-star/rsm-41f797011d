// رحلة العلامة العشرية لأسلم (11 نوفمبر، طلب بابا): الرقم قطر 🚃 وكل رقم عربية، والعلامة العشرية ضفدعة 🐸 قاعدة بين العربيات.
// × 10 = نطة يمين (الرقم يكبر)، ÷ 10 = نطة شمال (الرقم يصغر)، وعدد الأصفار = عدد النطات، ولو مفيش عربية بنحط عربية فيها صفر.
// كل حاجة مكتوبة في سطر أفقي واحد. 12 محطة من «تحرّك الضفدعة بإيدك» لحد سلاسل وتحويل وحدات و 0.1 و 10³.
// المرونة: الأسئلة بتتولّد بأرقام جديدة كل مرة، في حدود منهج الصف الخامس (قوى العشرة لحد 1,000، ولحد 3 أرقام عشرية).
// الحساب كله بالنص (string) مش بالكسور العشرية للكمبيوتر، عشان مايطلعش 0.30000000004.
(function (root) {
  "use strict";

  // ── الحساب ──
  const parse = (s) => { s = String(s); const i = s.indexOf("."); return { digits: s.replace(".", ""), p: i < 0 ? s.length : i }; };
  // نحرك العلامة k خطوة (موجب = يمين = ضرب)، ونرجّع الرقم في صورته العادية
  function shift(s, k) {
    let { digits, p } = parse(s);
    p += k;
    if (p > digits.length) digits += "0".repeat(p - digits.length);
    if (p < 0) { digits = "0".repeat(-p) + digits; p = 0; }
    const int = digits.slice(0, p).replace(/^0+(?=\d)/, "") || "0";
    const frac = digits.slice(p).replace(/0+$/, "");
    return frac ? `${int}.${frac}` : int;
  }
  // إجابة الولد: أرقام عربي أو إنجليزي، فاصلة الآلاف، الفاصلة العشرية العربي
  function clean(v) {
    const s = String(v).trim().replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[٫]/g, ".").replace(/[,،\s]/g, "");
    return /^\d*\.?\d+$|^\d+\.?$/.test(s) ? shift(s.replace(/\.$/, ""), 0) : null;
  }
  const POW = { 1: "10", 2: "100", 3: "1,000" };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (l) => l[rnd(0, l.length - 1)];
  const nz = () => String(rnd(1, 9));
  // رقم عشري: intDigits أرقام قبل العلامة و places بعدها، وآخر رقم مش صفر
  function dec(intDigits, places) {
    let int = intDigits ? nz() + Array.from({ length: intDigits - 1 }, () => rnd(0, 9)).join("") : "0";
    if (!places) return int;
    const frac = Array.from({ length: places - 1 }, () => rnd(0, 9)).join("") + nz();
    return `${int}.${frac}`;
  }
  const fmt = (s) => { const { digits, p } = parse(s); const int = digits.slice(0, p); return int.length > 3 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + s.slice(p) : s; };

  // ── المحطات ──
  // type: jump = يحرّك الضفدعة بإيده، fill = يكتب، mcq = يختار. gen() بيرجّع سؤال جديد.
  const jumpQ = (n, k) => ({ type: "jump", n, k, text: `${fmt(n)} ${k > 0 ? "×" : "÷"} ${POW[Math.abs(k)]} = ?`, answer: shift(n, k) });
  const fillQ = (text, answer, n, k) => ({ type: "fill", text, answer, n, k });
  const STATIONS = [
    { icon: "🐸", title: "النطة الأولى: × 10",
      teach: ["الرقم ده قطر 🚃، وكل رقم فيه عربية.", "العلامة العشرية ضفدعة 🐸 قاعدة بين العربيات.",
        "لما نضرب في 10، الضفدعة بتنط نطة واحدة ناحية اليمين ➡️، والرقم بيكبر."],
      demo: ["2.48", 1], gen: () => jumpQ(dec(1, 2), 1) },
    { icon: "🔙", title: "النطة للشمال: ÷ 10",
      teach: ["القسمة عكس الضرب.", "لما نقسم على 10، الضفدعة بتنط نطة ناحية الشمال ⬅️، والرقم بيصغر."],
      demo: ["35.6", -1], gen: () => jumpQ(dec(2, 1), -1) },
    { icon: "👣", title: "نطتين وتلاتة: × 100 و × 1,000",
      teach: ["عدّ الأصفار: 100 فيها صفرين يعني نطتين، و 1,000 فيها 3 أصفار يعني 3 نطات.", "الاتجاه زي ما هو: الضرب يمين ➡️."],
      demo: ["4.256", 2], gen: () => { const k = pick([2, 3]); return jumpQ(dec(1, 3), k); } },
    { icon: "↩️", title: "نطات للشمال: ÷ 100 و ÷ 1,000",
      teach: ["القسمة على 100 = نطتين شمال ⬅️، وعلى 1,000 = 3 نطات شمال.", "الرقم بيصغر، فلازم الإجابة تطلع أصغر من الأول."],
      demo: ["356.2", -2], gen: () => { const k = pick([2, 3]); return jumpQ(dec(3, 1), -k); } },
    { icon: "🚃", title: "عربيات فاضية: الصفر",
      teach: ["ساعات الضفدعة تنط ومتلاقيش عربية! ساعتها بنزوّد عربية فيها صفر 0.",
        "3.7 × 100: نطة أولى بعد الـ 7، والنطة التانية مفيش عربية، فنحط 0: يبقى 370.",
        "وفي القسمة: 4 ÷ 100 = 0.04، زوّدنا صفر شمال، وصفر قبل العلامة."],
      demo: ["3.7", 2], gen: () => pick([() => jumpQ(dec(1, 1), pick([2, 3])), () => jumpQ(dec(1, 0), -pick([2, 3])), () => jumpQ(dec(0, 1), pick([2, 3]))])() },
    { icon: "✏️", title: "من غير ضفدعة: اكتب الإجابة",
      teach: ["دلوقتي الضفدعة في دماغك 🧠.", "اقرا العملية، عدّ الأصفار، اعرف الاتجاه، واكتب الإجابة."],
      demo: ["6.25", 2], gen: () => { const k = pick([1, 2, 3, -1, -2, -3]); const n = k > 0 ? dec(rnd(1, 2), rnd(1, 3)) : dec(rnd(1, 3), rnd(0, 2)); return fillQ(`${fmt(n)} ${k > 0 ? "×" : "÷"} ${POW[Math.abs(k)]} = ___`, shift(n, k), n, k); } },
    { icon: "🕵️", title: "المحقق: إيه اللي اتضرب فيه؟",
      teach: ["هنا عارف البداية والنهاية، ومش عارف العملية.", "عدّ الضفدعة نطت كام نطة وفي أنهي اتجاه: النطات = عدد الأصفار."],
      demo: ["0.48", 2],
      gen: () => { const k = pick([1, 2, 3, -1, -2, -3]); const n = k > 0 ? dec(0, 3) : dec(2, 1); const sign = k > 0 ? "×" : "÷";
        return { type: "mcq", text: `${fmt(n)} ${sign} ___ = ${fmt(shift(n, k))}`, answer: POW[Math.abs(k)], choices: ["10", "100", "1,000"], n, k }; } },
    { icon: "⏪", title: "الرحلة بالعكس: الرقم الأولاني كان كام؟",
      teach: ["لو عارف النتيجة وعايز البداية، اعمل العكس:", "___ ÷ 100 = 0.36 ← نرجّع الضفدعة نطتين يمين: 36."],
      demo: ["0.36", 2],
      gen: () => { const k = pick([1, 2, 3, -1, -2, -3]); const res = k < 0 ? dec(0, 2) : dec(2, 1); const start = shift(res, -k);
        return fillQ(`___ ${k > 0 ? "×" : "÷"} ${POW[Math.abs(k)]} = ${fmt(res)}`, start, res, -k); } },
    { icon: "💎", title: "قيمة الرقم بعد النطة",
      teach: ["الرقم نفسه مابيتغيرش، اللي بيتغير قيمته حسب مكانه.", "2.48 × 10 = 24.8: الـ 4 كانت 0.4، بقت 4."],
      demo: ["2.48", 1],
      gen: () => { const n = dec(1, 2); const k = pick([1, 2, -1]); const { digits, p } = parse(n); const i = pick([...digits].map((c, j) => (c !== "0" ? j : -1)).filter((j) => j >= 0)); // الصفر قيمته صفر في أي مكان
        const exp = p + k - 1 - i; const val = (e) => shift(digits[i], e);
        return { type: "mcq", text: `${fmt(n)} ${k > 0 ? "×" : "÷"} ${POW[Math.abs(k)]}: الرقم ${digits[i]} بقت قيمته كام؟`, answer: val(exp),
          choices: [val(exp - 1), val(exp), val(exp + 1)], n, k }; } },
    { icon: "🎩", title: "حيل الساحر: 0.1 و 10²",
      teach: ["× 0.1 هي نفسها ÷ 10 (نطة شمال)، و × 0.01 هي ÷ 100 (نطتين شمال).", "10² يعني 100 (نطتين)، و 10³ يعني 1,000 (3 نطات)."],
      demo: ["5.6", -1],
      gen: () => pick([
        () => { const n = dec(1, 1); const k = pick([1, 2]); return fillQ(`${fmt(n)} × 0.${"0".repeat(k - 1)}1 = ___`, shift(n, -k), n, -k); },
        () => { const n = dec(1, 2); const k = pick([2, 3]); return fillQ(`${fmt(n)} × 10${k === 2 ? "²" : "³"} = ___`, shift(n, k), n, k); },
        () => { const n = dec(2, 1); const k = pick([2, 3]); return fillQ(`${fmt(n)} ÷ 10${k === 2 ? "²" : "³"} = ___`, shift(n, -k), n, -k); },
      ])() },
    { icon: "⚖️", title: "الضفدعة في السوق: الوحدات",
      teach: ["الكيلو = 1,000 جرام، واللتر = 1,000 مللي، والمتر = 100 سم، والكيلومتر = 1,000 متر.",
        "من الكبير للصغير نضرب (نطات يمين)، ومن الصغير للكبير نقسم (نطات شمال)."],
      demo: ["2.5", 3],
      gen: () => { const u = pick([["kg", "g", 3], ["L", "mL", 3], ["m", "cm", 2], ["km", "m", 3]]); const big = Math.random() < 0.5;
        if (big) { const n = dec(1, rnd(1, 2)); return fillQ(`${fmt(n)} ${u[0]} = ___ ${u[1]}`, shift(n, u[2]), n, u[2]); }
        const n = dec(rnd(2, 3), 0); return fillQ(`${fmt(n)} ${u[1]} = ___ ${u[0]}`, shift(n, -u[2]), n, -u[2]); } },
    { icon: "🐉", title: "الزعيم: سلاسل النطات",
      teach: ["أكتر من عملية؟ احسب النطات كلها مرة واحدة:", "0.072 × 1,000 ÷ 10 = 3 نطات يمين، ونطة شمال = نطتين يمين = 7.2."],
      demo: ["0.072", 2],
      gen: () => { const a = pick([2, 3]); const b = pick([1, 2]); const n = dec(0, 3);
        return pick([
          () => fillQ(`${fmt(n)} × ${POW[a]} ÷ ${POW[b]} = ___`, shift(n, a - b), n, a - b),
          () => { const m = dec(1, 2); return fillQ(`${fmt(m)} × ${POW[a]} × 0.1 = ___`, shift(m, a - 1), m, a - 1); },
          () => { const m = dec(2, 1); return fillQ(`___ × ${POW[b]} = ${fmt(m)}`, shift(m, -b), m, -b); },
        ])(); } },
  ];
  const PER = 4; // أسئلة كل محطة، والعبور بـ 3 صح

  function play(opts) {
    const { h, render, sfx, speak, react, onExit } = opts;
    let best = opts.best || 0; // عدد المحطات اللي خلّصها
    const say = (lines) => speak(lines.join(" "), "ar");

    // القطر في سطر أفقي: عربيات الأرقام، والضفدعة بعد p عربية، والعربيات الزيادة (الأصفار) باهتة
    function train(n, p, opt = {}) {
      const { digits } = parse(n);
      const padL = Math.max(0, -p) + (p <= 0 ? 1 : 0); // لو الضفدعة في الأول خالص نحط صفر قبلها
      const padR = Math.max(0, p - digits.length);
      const cars = [];
      for (let j = 0; j < padL; j += 1) cars.push({ d: "0", ghost: true });
      for (const d of digits) cars.push({ d });
      for (let j = 0; j < padR; j += 1) cars.push({ d: "0", ghost: true });
      const at = p + padL; // الضفدعة قبل العربية رقم at
      const row = [h("span", { class: "jr-engine" }, "🚂")];
      cars.forEach((c, j) => {
        if (j === at) row.push(h("span", { class: "jr-frog" + (opt.hop ? " hop" : "") }, "🐸"));
        row.push(h("span", { class: "jr-car" + (c.ghost ? " ghost" : "") }, c.d));
      });
      if (at >= cars.length) row.push(h("span", { class: "jr-frog end" + (opt.hop ? " hop" : "") }, "🐸"));
      return h("div", { class: "jr-train", dir: "ltr" }, row);
    }
    const signText = (k) => (k > 0 ? `× ${POW[Math.abs(k)] || ""}` : `÷ ${POW[Math.abs(k)] || ""}`);

    // نطات الضفدعة متحركة: من غير ما الولد يعمل حاجة (للشرح والحل)
    function animate(box, n, k, done) {
      const p0 = parse(n).p;
      let step = 0;
      const total = Math.abs(k);
      const line = h("div", { class: "jr-line", dir: "ltr" });
      const tick = () => {
        box.replaceChildren(train(n, p0 + Math.sign(k) * step, { hop: step > 0 }),
          h("div", { class: "muted" }, step ? `نطة ${step} ${k > 0 ? "➡️ يمين" : "⬅️ شمال"}` : `${total} نطات ${k > 0 ? "➡️ يمين" : "⬅️ شمال"}`), line);
        if (step >= total) { line.textContent = `${fmt(n)} ${signText(k)} = ${fmt(shift(n, k))}`; if (done) done(); return; }
        step += 1;
        sfx("tap");
        setTimeout(tick, 900);
      };
      setTimeout(tick, 400);
    }

    function map() {
      render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: onExit }, "↩ الرياضة"), h("span", {}, "🐸 رحلة العلامة العشرية")),
        h("div", { class: "card stack", style: "text-align:center" },
          h("h2", {}, "🐸 رحلة الضفدعة على القطر"),
          h("p", { class: "muted" }, `خلّصت ${best} من ${STATIONS.length} محطة. كل محطة أصعب من اللي قبلها.`),
          h("div", { class: "jr-map" }, STATIONS.map((s, i) => h("button", {
            class: "level" + (i < best ? " done" : ""), disabled: i > best,
            onclick: () => station(i) }, h("span", { class: "level-num" }, i < best ? "✓" : i === best ? s.icon : "🔒"), h("span", { class: "level-name" }, `${i + 1}. ${s.title}`)))),
          h("button", { class: "btn big", onclick: () => station(Math.min(best, STATIONS.length - 1)) }, best ? "▶ كمّل الرحلة" : "▶ يلا نبدأ")));
    }

    function station(i) {
      const s = STATIONS[i];
      const box = h("div", { class: "jr-stage" });
      const btn = h("button", { class: "btn big", disabled: true, onclick: () => quiz(i) }, "فهمت، يلا نتمرّن ▶");
      render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: map }, "↩ الخريطة"), h("span", {}, `${s.icon} محطة ${i + 1}: ${s.title}`)),
        h("div", { class: "card stack", style: "text-align:center" },
          s.teach.map((t) => h("p", { class: "deep-say" }, t)),
          h("button", { class: "btn ghost small", onclick: () => say(s.teach) }, "🔊 اسمع"),
          box,
          h("button", { class: "btn ghost small", onclick: () => animate(box, s.demo[0], s.demo[1]) }, "🔁 شوف النطات تاني"),
          btn));
      animate(box, s.demo[0], s.demo[1], () => { btn.disabled = false; });
    }

    function quiz(i) {
      const s = STATIONS[i];
      let n = 0;
      let right = 0;
      const seen = new Set();
      const next = () => {
        if (n >= PER) return end();
        let q;
        for (let t = 0; t < 20; t += 1) { q = s.gen(); if (!seen.has(q.text)) break; }
        seen.add(q.text);
        n += 1;
        ask(q);
      };
      const ask = (q) => {
        const fb = h("div");
        const slot = h("div", { class: "reaction-slot" });
        let done = false;
        const finish = (ok, shown) => {
          if (done) return;
          done = true;
          if (ok) right += 1;
          sfx(ok ? "hit" : "wrong");
          react(ok, slot);
          const sol = h("div", { class: "jr-stage" });
          fb.replaceChildren(h("div", { class: "feedback " + (ok ? "good" : "bad") }, ok ? "✅ صح! " : "❌ ", ok || !shown ? null : h("span", {}, "كتبت ", h("b", { dir: "ltr" }, shown), " — "), ok ? null : "الصح: ",
            h("b", { dir: "ltr" }, fmt(q.answer))), ok ? null : sol,
            h("div", { class: "row", style: "justify-content:center;margin-top:8px" }, h("button", { class: "btn", onclick: next }, n >= PER ? "النتيجة ▶" : "اللي بعده ▶")));
          if (!ok) animate(sol, q.n, q.k);
          document.querySelectorAll(".jr-q button.choice, .jr-q .answer-input, .jr-ctrl button").forEach((b) => { b.disabled = true; });
        };
        let area;
        if (q.type === "jump") {
          const p0 = parse(q.n).p;
          let p = p0;
          const stage = h("div", { class: "jr-stage" });
          const draw = () => stage.replaceChildren(train(q.n, p, { hop: true }), h("div", { class: "muted" }, p === p0 ? "حرّك الضفدعة بالأسهم" : `نطّت ${Math.abs(p - p0)} ${p > p0 ? "يمين ➡️" : "شمال ⬅️"}`));
          draw();
          area = h("div", { class: "stack" }, stage, h("div", { class: "row jr-ctrl", style: "justify-content:center", dir: "ltr" },
            h("button", { class: "btn", "aria-label": "نطة شمال", onclick: () => { p -= 1; sfx("tap"); draw(); } }, "⬅️ شمال"),
            h("button", { class: "btn good", onclick: () => finish(p === p0 + q.k, p === p0 ? "" : fmt(shift(q.n, p - p0))) }, "✅ خلصت"),
            h("button", { class: "btn", "aria-label": "نطة يمين", onclick: () => { p += 1; sfx("tap"); draw(); } }, "يمين ➡️")));
        } else if (q.type === "mcq") {
          area = h("div", { class: "choices" }, [...new Set(q.choices)].sort(() => Math.random() - 0.5).map((c) =>
            h("button", { class: "choice", dir: "ltr", onclick: (e) => { e.currentTarget.classList.add(c === q.answer ? "right" : "wrong"); finish(c === q.answer, c === q.answer ? "" : c); } }, fmt(c))));
        } else {
          const input = h("input", { class: "answer-input", dir: "ltr", inputmode: "decimal", autocomplete: "off", "aria-label": "الإجابة" });
          const send = () => { if (!input.value.trim()) return; const v = clean(input.value); finish(v !== null && v === q.answer, input.value.trim()); };
          input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
          setTimeout(() => input.focus(), 50);
          area = h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: send }, "💥 اضرب"));
        }
        render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: map }, "↩ الخريطة"),
            h("span", {}, `${s.icon} محطة ${i + 1}`), h("span", { class: "dots" }, Array.from({ length: PER }, (_, k) => (k < n - 1 ? "●" : k === n - 1 ? "◉" : "○")).join(" "))),
          h("div", { class: "card stack jr-q", style: "text-align:center" },
            h("div", { class: "prompt jr-eq", dir: "ltr" }, q.text), area, slot, fb));
      };
      const end = async () => {
        const passed = right >= PER - 1;
        if (passed && i + 1 > best) { best = i + 1; await opts.onProgress(best, i, right); } else await opts.onProgress(best, i, right);
        const last = i + 1 >= STATIONS.length;
        render(h("div", { class: "card stack", style: "text-align:center" },
          h("div", { class: "monster" }, passed ? (last ? "🏆" : "🐸") : "💪"),
          h("h2", {}, passed ? (last ? "خلّصت الرحلة كلها! انت بطل العلامة العشرية 🏆" : `عدّيت محطة ${i + 1}!`) : "قربت! نعيد المحطة دي تاني"),
          h("p", {}, `${right} من ${PER} صح`),
          h("div", { class: "row", style: "justify-content:center" },
            passed && !last ? h("button", { class: "btn big", onclick: () => station(i + 1) }, "▶ المحطة اللي بعدها") : null,
            !passed ? h("button", { class: "btn big", onclick: () => station(i) }, "🔁 اشرحلي تاني") : null,
            h("button", { class: "btn ghost", onclick: map }, "🗺️ الخريطة"))));
        sfx(passed ? "win" : "tap");
      };
      next();
    }

    map();
  }

  const api = { shift, clean, STATIONS, play };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DecimalJourney = api;
})(typeof window !== "undefined" ? window : globalThis);
