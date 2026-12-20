// دوائر نسبة الإنجاز لكل مادة ونقاط القوة والضعف: دوال صافية للحساب + مكوّن SVG جذاب للموبايل.
(function (root) {
  "use strict";

  function compute(kid, banks, kidData) {
    const d = kidData || {};
    const stars = d.stars || {};
    const states = d.states || {};
    const attempts = Array.isArray(d.attempts) ? d.attempts.filter((a) => !a.flagged) : [];

    // حساب دقة كل سؤال ومهارة
    const qSkill = {};
    for (const b of (banks || [])) {
      for (const q of (b.questions || [])) qSkill[q.id] = q.skill;
    }
    const accBySkill = {};
    for (const a of attempts) {
      const sk = qSkill[a.q];
      if (!sk) continue;
      const rec = accBySkill[sk] || (accBySkill[sk] = { right: 0, total: 0 });
      rec.total += 1;
      if (a.correct) rec.right += 1;
    }

    const subjects = [];
    const skillScores = [];

    for (const b of (banks || [])) {
      if (b.quest && (!b.skills || !b.skills.length)) {
        const qState = ((d.quest || {})[b.id]) || {};
        const cleared = Object.keys(qState.cleared || {}).filter((k) => qState.cleared[k]).length;
        const pct = qState.bossWon ? 100 : Math.min(90, cleared * 15);
        subjects.push({
          id: b.id, subject: b.subject, icon: b.icon || "🗺️",
          pct, remainingPct: Math.max(0, 100 - pct),
          closed: pct >= 100, closedSkills: qState.bossWon ? 1 : 0, totalSkills: 1,
          stars: 0, maxStars: 0, attempts: attempts.filter((a) => a.bank === b.id).length,
        });
        continue;
      }

      const skills = b.skills || [];
      const n = skills.length || 1;
      let scoreSum = 0;
      let closedSkills = 0;
      let earnedStars = 0;

      for (const sk of skills) {
        const st = states[sk.id] || {};
        const starCount = Math.min(3, Number(stars[sk.id]) || 0);
        earnedStars += starCount;
        const locked = st.status === "locked";
        const mastered = locked || starCount >= 3;
        if (mastered) {
          scoreSum += 1;
          closedSkills += 1;
        } else if (starCount > 0) {
          scoreSum += starCount / 3;
        } else {
          const rec = accBySkill[sk.id];
          if (rec && rec.right > 0) scoreSum += Math.min(0.25, (rec.right / Math.max(3, rec.total)) * 0.25);
        }

        const rec = accBySkill[sk.id];
        const acc = rec && rec.total >= 2 ? Math.round((rec.right / rec.total) * 100) : null;
        skillScores.push({
          bankId: b.id, subject: b.subject, skillId: sk.id, name: sk.name,
          mastered, starCount, status: st.status || "none",
          acc, attempts: rec ? rec.total : 0,
        });
      }

      const pct = Math.min(100, Math.round((scoreSum / n) * 100));
      const closed = closedSkills === skills.length && skills.length > 0;
      // الدروس اللي لسه ناقصة عشان المادة تقفل 100%
      const missing = skillScores.filter((x) => x.bankId === b.id && !x.mastered)
        .map((x) => ({ name: x.name, stars: x.starCount }));
      subjects.push({
        missing,
        id: b.id,
        subject: b.subject,
        icon: b.icon || "📘",
        pct: closed ? 100 : pct,
        remainingPct: closed ? 0 : Math.max(0, 100 - pct),
        closed,
        closedSkills,
        totalSkills: skills.length,
        stars: earnedStars,
        maxStars: skills.length * 3,
        attempts: attempts.filter((a) => a.bank === b.id).length,
      });
    }

    const totalPct = subjects.length
      ? Math.round(subjects.reduce((s, x) => s + x.pct, 0) / subjects.length)
      : 0;
    const closedCount = subjects.filter((s) => s.closed).length;

    // نقاط القوة: أعلى المهارات إتقانًا أو دقة
    const strengths = skillScores
      .filter((s) => s.mastered || (s.acc !== null && s.acc >= 85 && s.attempts >= 3))
      .sort((a, b) => (b.mastered - a.mastered) || ((b.acc || 0) - (a.acc || 0)) || (b.attempts - a.attempts))
      .slice(0, 4);

    // نقاط الضعف: وحوش زومبي/عايشة أو دقة < 75% أو مواد لسه ماتفتحتش
    const weaknesses = skillScores
      .filter((s) => !s.mastered && (s.status === "zombie" || s.status === "alive" || (s.acc !== null && s.acc < 75)))
      .sort((a, b) => ((a.acc === null ? 50 : a.acc) - (b.acc === null ? 50 : b.acc)))
      .slice(0, 4);

    return {
      kid,
      totalPct,
      closedCount,
      totalSubjects: subjects.length,
      subjects,
      strengths,
      weaknesses,
    };
  }

  function ringColor(pct) {
    if (pct >= 100) return "#10b981";
    if (pct >= 50) return "#6c4ce0";
    if (pct > 0) return "#f59e0b";
    return "#9ca3af";
  }

  function createSvgRing(pct, size = 68, stroke = 7) {
    const ns = "http://www.w3.org/2000/svg";
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const offset = c - (clamped / 100) * c;
    const color = ringColor(clamped);

    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("class", "pr-svg");
    svg.setAttribute("aria-hidden", "true");

    const bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", String(size / 2));
    bg.setAttribute("cy", String(size / 2));
    bg.setAttribute("r", String(r));
    bg.setAttribute("fill", "none");
    bg.setAttribute("stroke", "currentColor");
    bg.setAttribute("stroke-opacity", "0.12");
    bg.setAttribute("stroke-width", String(stroke));

    const fg = document.createElementNS(ns, "circle");
    fg.setAttribute("cx", String(size / 2));
    fg.setAttribute("cy", String(size / 2));
    fg.setAttribute("r", String(r));
    fg.setAttribute("fill", "none");
    fg.setAttribute("stroke", color);
    fg.setAttribute("stroke-width", String(stroke));
    fg.setAttribute("stroke-linecap", "round");
    fg.setAttribute("stroke-dasharray", String(c));
    fg.setAttribute("stroke-dashoffset", String(offset));
    fg.setAttribute("transform", `rotate(-90 ${size / 2} ${size / 2})`);

    const txt = document.createElementNS(ns, "text");
    txt.setAttribute("x", "50%");
    txt.setAttribute("y", "52%");
    txt.setAttribute("dominant-baseline", "middle");
    txt.setAttribute("text-anchor", "middle");
    txt.setAttribute("fill", "currentColor");
    txt.setAttribute("font-size", size < 60 ? "13" : "15");
    txt.setAttribute("font-weight", "800");
    txt.textContent = clamped >= 100 ? "🏆" : `${clamped}%`;

    svg.append(bg, fg, txt);
    return svg;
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

  // شريط الدوائر السريع جوه كارت الولد أو شاشة المواد
  function renderCompactStrip(summary, onClickBank) {
    if (!summary || !summary.subjects.length) return null;
    const grid = el("div", { class: "pr-strip" });
    for (const s of summary.subjects) {
      const card = el(onClickBank ? "button" : "div", {
        class: "pr-mini" + (s.closed ? " closed" : ""),
        title: s.closed ? `${s.subject}: قفّلها 100%!` : `${s.subject}: خلّص ${s.pct}% وفاضل ${s.remainingPct}%` + ((s.missing || []).length ? ` — ناقص: ${s.missing.map((m) => m.name).join("، ")}` : ""),
        onclick: onClickBank ? (e) => { e.stopPropagation(); onClickBank(s.id); } : null,
      },
      createSvgRing(s.pct, 52, 6),
      el("span", { class: "pr-mini-name" }, `${s.icon} ${s.subject}`),
      el("span", { class: "pr-mini-sub" }, s.closed ? "قفّلها ✓" : `فاضل ${s.remainingPct}%`),
      s.closed ? null : el("span", { class: "pr-siren", "aria-hidden": "true" }, "🚨"));
      grid.append(card);
    }
    const wrap = el("div", {}, grid);
    // قرّب يقفل (85% وفوق): إنذار بوليس أحمر/أزرق بيقول إيه الدروس اللي ناقصة بالاسم
    const near = summary.subjects.filter((s) => !s.closed && s.pct >= 85 && (s.missing || []).length);
    for (const s of near) {
      wrap.append(el("div", { class: "pr-alarm", role: "alert" },
        el("b", {}, `🚨 ${s.icon} ${s.subject}: فاضل ${s.remainingPct}% وتقفل 100%`),
        el("ul", {}, s.missing.slice(0, 6).map((m) => el("li", {}, `${m.name} — ${m.stars}/3 ⭐`))),
        el("span", { class: "muted", style: "font-size:13px" }, "افتح المادة والعب الدروس دي لحد ما تاخد 3 نجوم.")));
    }
    return wrap;
  }

  // اللوحة الكاملة في تقرير بابا
  function renderParentPanel(summary, kidName) {
    const wrap = el("div", { class: "pr-panel stack" });
    const header = el("div", { class: "pr-head" },
      createSvgRing(summary.totalPct, 78, 8),
      el("div", { class: "pr-head-info" },
        el("h3", {}, `تقدّم ${kidName} في المنهج الكلّي: ${summary.totalPct}%`),
        el("p", { class: "muted" }, summary.closedCount === summary.totalSubjects && summary.totalSubjects > 0
          ? "🏆 ما شاء الله! قفّل كل المواد المفتوحة!"
          : `قفّل ${summary.closedCount} من ${summary.totalSubjects} مادة — فاضل ${100 - summary.totalPct}% عشان يقفل المنهج.`)));
    wrap.append(header);

    const grid = el("div", { class: "pr-grid" });
    for (const s of summary.subjects) {
      grid.append(el("div", { class: "pr-card" + (s.closed ? " closed" : "") },
        createSvgRing(s.pct, 68, 7),
        el("div", { class: "pr-card-body" },
          el("div", { class: "pr-card-title" }, `${s.icon} ${s.subject}`),
          el("div", { class: "pr-card-status" },
            s.closed ? "✅ قفّل المادة كلها!" : `خلّص ${s.pct}% · فاضل ${s.remainingPct}%`),
          el("div", { class: "muted", style: "font-size:13px" },
            s.totalSkills > 1 ? `${s.closedSkills}/${s.totalSkills} درس مقفول · ⭐ ${s.stars}/${s.maxStars}` : `${s.attempts} محاولة`))));
    }
    wrap.append(grid);

    if (summary.strengths.length || summary.weaknesses.length) {
      const sw = el("div", { class: "pr-sw" });
      if (summary.strengths.length) {
        sw.append(el("div", { class: "pr-sw-box good" },
          el("b", {}, "💪 نقاط القوة:"),
          el("ul", {}, summary.strengths.map((x) => el("li", {}, `${x.subject}: ${x.name}${x.acc !== null ? ` (${x.acc}% صح)` : ""}`)))));
      }
      if (summary.weaknesses.length) {
        sw.append(el("div", { class: "pr-sw-box warn" },
          el("b", {}, "🎯 محتاج تركيز:"),
          el("ul", {}, summary.weaknesses.map((x) => el("li", {}, `${x.subject}: ${x.name}${x.acc !== null ? ` (${x.acc}% صح)` : " (وحش مستني)"}`)))));
      }
      wrap.append(sw);
    }
    return wrap;
  }

  const api = { compute, createSvgRing, renderCompactStrip, renderParentPanel };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ProgressRings = api;
})(typeof window !== "undefined" ? window : globalThis);
