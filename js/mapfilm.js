// فيلم الخريطة (data/mapfilms): خريطة مصر بتتحرك مع الكلام، وكل كنز بيتعلّم بدبوس ويفضل لآخر الفيلم.
// المشهد يا إما بيتقال ويعدّي لوحده، يا إما وقفة (سؤال اختيار، أو «دوس على المكان في الخريطة»).
// الصوت من data/voice-manifest.js (tools/voice.py). لو المشهد مالوش صوت: صوت المتصفح، ولو مفيش: بالوقت والترجمة.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

  function play(film, ui) {
    const { h, render, sfx } = ui;
    const M = window.MAPS.egypt;
    const proj = ([lat, lon]) => [(lon - M.P.lon0) * M.P.c * M.P.k, (M.P.lat0 - lat) * M.P.k];
    const voice = (window.VOICE_MANIFEST || {})[film.id] || [];
    const placeVoice = (window.VOICE_MANIFEST || {})[film.id + "-places"] || [];
    const placeIds = Object.keys(film.places);

    // ── الخريطة ──
    const map = svg("svg", { viewBox: `0 0 ${M.W} ${M.H}`, class: "mf-map", role: "img", "aria-label": "خريطة مصر" });
    map.append(svg("rect", { x: -2000, y: -2000, width: 5000, height: 5000, class: "mf-sea" }),
      svg("path", { d: M.others, class: "mf-land" }), svg("path", { d: M.egypt, class: "mf-egypt" }));
    const seaLabels = [["البحر المتوسط", [31.9, 29.3]], ["البحر الأحمر", [25.6, 35.4]], ["ليبيا", [26.5, 24.9]], ["السودان", [21.6, 30.5]]];
    const labelLayer = svg("g", { class: "mf-geo" });
    for (const [t, at] of seaLabels) { const [x, y] = proj(at); const tx = svg("text", { x, y }); tx.textContent = t; labelLayer.append(tx); }
    const pathLayer = svg("g");
    const pinLayer = svg("g");
    map.append(pathLayer, labelLayer, pinLayer);

    const drawn = {};
    function drawPath(id, animate) {
      if (drawn[id]) return;
      const pts = film.paths[id].map(proj);
      const line = svg("polyline", { points: pts.map((p) => p.join(",")).join(" "), class: `mf-path mf-${id}` });
      pathLayer.append(line);
      drawn[id] = line;
      if (animate && line.getTotalLength) {
        const len = line.getTotalLength();
        line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
        requestAnimationFrame(() => { line.style.transition = "stroke-dashoffset 2.2s ease"; line.style.strokeDashoffset = 0; });
        setTimeout(() => { line.style.strokeDasharray = ""; }, 2600); // القطر والقناة ليهم شرطة بتاعتهم
      }
    }

    const pins = {};
    let zoom = 1;
    function addPin(id, animate) {
      if (pins[id]) return;
      const p = film.places[id];
      const [x, y] = proj(p.at);
      const g = svg("g", { class: "mf-pin" + (animate ? " drop" : ""), "data-id": id });
      const dot = svg("circle", { r: 13, class: "mf-dot" });
      const icon = svg("text", { class: "mf-icon", y: 1 }); icon.textContent = p.icon;
      const label = svg("text", { class: "mf-label", y: 27 }); label.textContent = p.name;
      g.append(dot, icon, label);
      g.addEventListener("click", (e) => { e.stopPropagation(); onPin(id); });
      pinLayer.append(g);
      pins[id] = { g, x, y };
      placePin(id);
      if (animate) sfx("tap");
    }
    const placePin = (id) => pins[id].g.setAttribute("transform", `translate(${pins[id].x} ${pins[id].y}) scale(${zoom})`);

    // الزوم: بنحرّك الـ viewBox، والدبابيس بتصغر معاه عشان تفضل بنفس الحجم على الشاشة
    let vb = [0, 0, M.W, M.H];
    function boxFor(focus) {
      if (!focus || focus === "egypt") return [0, 0, M.W, M.H];
      const pts = focus.map((id) => proj(film.places[id].at));
      let x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
      let y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
      const pad = 70;
      let w = Math.max(x1 - x0 + pad * 2, 260), hh = Math.max(y1 - y0 + pad * 2, 250);
      const ar = M.W / M.H;
      if (w / hh > ar) hh = w / ar; else w = hh * ar;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      return [cx - w / 2, cy - hh / 2, w, hh];
    }
    let anim = 0;
    function zoomTo(box, ms = 1100) {
      const from = vb.slice(), t0 = performance.now(), my = ++anim;
      const set = (b) => {
        vb = b; zoom = b[2] / M.W;
        map.setAttribute("viewBox", b.map((n) => n.toFixed(1)).join(" "));
        Object.keys(pins).forEach(placePin);
        map.style.setProperty("--z", zoom);
        // الخريطة كلها وعليها دبابيس كتير: الأسامي بتركب على بعض في الدلتا، فبتستخبى (الدبوس لما يتداس بيقول اسمه)
        map.classList.toggle("far", zoom > 0.8 && Object.keys(pins).length > 10);
      };
      const step = (now) => {
        if (my !== anim) return;
        const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        set(from.map((v, i) => v + (box[i] - v) * e));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (my === anim) set(box); }, ms + 200); // لو الصفحة في الخلفية والأنيميشن واقف
    }

    // ── الشاشة ──
    const overlay = h("div", { class: "mf-overlay" });
    const stage = h("div", { class: "mf-stage" }, map, overlay);
    const caption = h("div", { class: "mf-caption", dir: "rtl" });
    const action = h("div", { class: "mf-action" });
    const chapterTag = h("span", { class: "mf-chapter" });
    const bar = h("div", { class: "mf-bar" }, h("div"));
    const playBtn = h("button", { class: "btn small", onclick: () => (paused ? resume() : pause()) }, "⏸");
    const controls = h("div", { class: "row mf-controls" },
      h("button", { class: "btn ghost small", onclick: () => go(i - 1) }, "⏮"), playBtn,
      h("button", { class: "btn ghost small", onclick: () => go(i + 1) }, "⏭"),
      h("select", { class: "mf-chapters", "aria-label": "الفصول", onchange: (e) => go(film.scenes.findIndex((s) => s.ch === +e.target.value)) },
        film.chapters.map((c, k) => h("option", { value: k }, `${k + 1}. ${c}`))));
    render(h("div", { class: "topbar" },
        h("button", { class: "btn ghost small", onclick: () => { stop(); ui.onExit(); } }, "↩ خروج"),
        h("span", {}, "🗺️ ", film.title), chapterTag),
      h("div", { class: "card stack mf" }, stage, bar, caption, action, controls));
    map.addEventListener("click", onMapClick);

    // ── التشغيل ──
    let i = -1, paused = false, audio = null, timer = null, waiting = null, explore = false, sayId = 0;
    const score = { right: 0, total: 0 };
    function stop() {
      sayId += 1;
      clearTimeout(timer); timer = null;
      if (audio) { audio.onended = null; audio.pause(); audio = null; }
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    }
    function say(text, file, finished) {
      stop();
      const my = sayId; // إلغاء الكلام القديم ممكن ينادي نهايته متأخر: مانعدّيش مشهد زيادة
      const done = () => { if (my !== sayId) return; sayId += 1; clearTimeout(timer); finished(); };
      const muted = ui.muted && ui.muted();
      if (file && !muted) {
        audio = new Audio(`assets/voice/${file}`);
        audio.onended = () => { audio = null; done(); };
        audio.onerror = () => { audio = null; fallback(); };
        audio.play().catch(fallback);
        return;
      }
      fallback();
      function fallback() {
        // من غير صوت: الترجمة قدامه، والوقت على قد طول الجملة
        const ms = Math.max(2500, text.length * 70);
        timer = setTimeout(done, ms + 4000);
        // لو مفيش صوت عربي في ويندوز الكلام بيخلص على طول: نستنى على الأقل وقت قراية الجملة
        const t0 = Date.now(), least = text.length * 55;
        if (!muted && ui.speak) ui.speak(text, () => setTimeout(done, Math.max(300, least - (Date.now() - t0))));
      }
    }
    function pause() { paused = true; playBtn.textContent = "▶"; if (audio) audio.pause(); if ("speechSynthesis" in window) speechSynthesis.pause(); clearTimeout(timer); }
    function resume() {
      paused = false; playBtn.textContent = "⏸";
      if ("speechSynthesis" in window) speechSynthesis.resume();
      if (audio) audio.play().catch(() => next());
      else if (!waiting) next();
    }
    const next = () => { if (!paused && !waiting) go(i + 1); };

    // المشاهد اللي قبل المشهد ده: الدبابيس والخطوط تتحط من غير أنيميشن (لما يقفز لفصل)
    function rebuild(upto) {
      for (let k = 0; k < upto; k += 1) {
        const s = film.scenes[k];
        (s.pins || []).forEach((id) => addPin(id, false));
        (s.path || []).forEach((id) => drawPath(id, false));
      }
    }

    function go(n) {
      if (n < 0) n = 0;
      if (n >= film.scenes.length) return finish();
      stop(); waiting = null; explore = false;
      map.classList.remove("asking");
      if (n !== i + 1) rebuild(n);
      i = n;
      const s = film.scenes[i];
      chapterTag.textContent = film.chapters[s.ch];
      controls.querySelector("select").value = s.ch;
      bar.firstChild.style.width = ((i + 1) / film.scenes.length) * 100 + "%";
      (s.path || []).forEach((id) => drawPath(id, true));
      (s.pins || []).forEach((id, k) => setTimeout(() => addPin(id, true), 500 + k * 350));
      if (s.focus) zoomTo(boxFor(s.focus === "egypt" ? "egypt" : s.focus));
      else if (s.pins) zoomTo(boxFor(s.pins));
      const glow = s.glow === "all" ? Object.keys(pins) : s.glow || [];
      pinLayer.querySelectorAll(".mf-pin").forEach((g) => g.classList.toggle("glow", glow.includes(g.dataset.id)));
      // صورة المشهد بدل الإيموجي الكبير، ولو المشهد بيحط دبوس: صورة كنز أول دبوس
      const img = s.img || (!s.big && s.pins && film.places[s.pins[0]].img);
      overlay.replaceChildren(...[
        img ? pic(img, s.big) : s.big ? h("div", { class: "mf-big" }, s.big) : null,
        s.card ? h("div", { class: "mf-card" }, s.card.map((c) => h("div", {}, c))) : null,
        s.chart ? waterChart() : null].filter(Boolean));
      caption.textContent = s.say;
      action.replaceChildren();
      if (s.quiz) return askQuiz(s);
      if (s.tap) return askTap(s);
      say(s.say, voice[i], () => setTimeout(next, 700));
    }

    function askQuiz(s) {
      waiting = "quiz";
      say(s.say, voice[i], () => {});
      const fb = h("div", { class: "reaction-slot" });
      const why = h("div");
      action.replaceChildren(h("div", { class: "prompt" }, s.quiz.q),
        h("div", { class: "choices" }, s.quiz.choices.map((c) => h("button", { class: "choice", onclick: (e) => {
          if (waiting !== "quiz") return;
          waiting = "answered";
          const ok = c === s.quiz.answer;
          score.total += 1; if (ok) score.right += 1;
          e.currentTarget.classList.add(ok ? "right" : "wrong");
          action.querySelectorAll(".choice").forEach((b) => { b.disabled = true; if (b.textContent === s.quiz.answer) b.classList.add("right"); });
          why.replaceChildren(h("div", { class: "feedback " + (ok ? "good" : "bad") }, ok ? "✅ صح! " : "❌ لأ، ", s.quiz.why), continueBtn());
          react(ok, fb);
        } }, c))), fb, why);
    }

    let tries = 0;
    function askTap(s) {
      waiting = "tap"; tries = 0;
      map.classList.add("asking"); // الأسامي بتستخبى، والدبابيس بأيقوناتها بس
      zoomTo(boxFor("egypt"));
      say(s.say, voice[i], () => {});
      action.replaceChildren(h("div", { class: "prompt" }, "👆 ", s.tap.q), h("div", { class: "reaction-slot" }), h("div"));
    }
    function onMapClick(e) {
      if (waiting !== "tap") return;
      // تحويل مكان الدوسة لإحداثيات الخريطة (الخريطة ممكن تبقى متوسّطة بفراغ لو الشاشة عريضة)
      const pt = map.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const { x, y } = pt.matrixTransform(map.getScreenCTM().inverse());
      let best = null, bd = Infinity;
      for (const [id, p] of Object.entries(pins)) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = id; } }
      if (best) onPin(best, bd);
    }
    function onPin(id, dist = 0) {
      const s = film.scenes[i];
      if (waiting === "tap") {
        if (dist > 40 * zoom) return sfx("tap");
        const ok = id === s.tap.place;
        const [, slot, why] = action.children;
        if (!ok && tries < 1) { tries += 1; sfx("wrong"); why.replaceChildren(h("div", { class: "feedback bad" }, `ده «${film.places[id].name}». جرّب تاني!`)); return; }
        waiting = "answered"; map.classList.remove("asking");
        score.total += 1; if (ok) score.right += 1;
        pins[s.tap.place].g.classList.add("glow");
        why.replaceChildren(h("div", { class: "feedback " + (ok ? "good" : "bad") }, ok ? "✅ برافو! " : "❌ المكان الصح بينوّر قدامك: ", film.places[s.tap.place].info), continueBtn());
        return react(ok, slot);
      }
      if (explore || !waiting) {
        // في خريطة الكنوز (أو في أي وقت): الدبوس بيحكي حكايته
        const p = film.places[id];
        pinLayer.querySelectorAll(".mf-pin").forEach((g) => { g.classList.toggle("glow", g.dataset.id === id); g.classList.toggle("picked", g.dataset.id === id); });
        if (explore) {
          caption.textContent = `${p.icon} ${p.name}: ${p.info}`;
          overlay.replaceChildren(...(p.img ? [pic(p.img, null)] : []));
          say(p.info, placeVoice[placeIds.indexOf(id)], () => {});
        }
      }
    }
    // صورة الشرح فوق الخريطة؛ لو ماتحمّلتش يرجع الإيموجي (أو تختفي)
    const pic = (src, emoji) => h("img", { class: "explain-img mf-img", src, alt: "",
      onerror: (e) => e.currentTarget.replaceWith(emoji ? h("div", { class: "mf-big" }, emoji) : "") });
    const continueBtn = () => h("div", { class: "row", style: "justify-content:center;margin-top:10px" },
      h("button", { class: "btn", onclick: () => { waiting = null; go(i + 1); } }, "كمّل ▶"));
    function react(ok, slot) {
      if (ui.meme) ui.meme({ event: ok ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: film.id, response_ms: 4000 }, slot);
      else sfx(ok ? "hit" : "wrong");
    }

    function waterChart() {
      // نصيب الفرد من المية العذبة (متر مكعب في السنة) — الكتاب صفحة 81
      const years = [["1962", 2000], ["2022", 530], ["2032", 450]];
      const water = h("div", { class: "mf-water" });
      const label = h("div", { class: "mf-glass-label" }, "1962: 2000 م³");
      const box = h("div", { class: "mf-chart" }, h("div", { class: "mf-glass" }, water), label);
      water.style.height = "100%";
      years.forEach(([y, v], k) => setTimeout(() => { water.style.height = (v / 2000) * 100 + "%"; label.textContent = `${y}: ${v} م³`; }, 1500 + k * 7000));
      return box;
    }

    function finish() {
      stop(); waiting = null; explore = true;
      map.classList.remove("asking");
      zoomTo(boxFor("egypt"));
      pinLayer.querySelectorAll(".mf-pin").forEach((g) => g.classList.remove("glow"));
      overlay.replaceChildren();
      caption.textContent = "🗺️ دي خريطة كنوزك. دوس على أي دبوس يحكيلك حكايته.";
      action.replaceChildren(h("div", { class: "muted", style: "text-align:center" }, `جاوبت ${score.right} من ${score.total} صح`),
        h("div", { class: "row", style: "justify-content:center" }, h("button", { class: "btn big", onclick: () => { stop(); ui.onDone(); } }, "🏁 خلصت الفيلم")));
    }

    document.addEventListener("keydown", function key(e) {
      if (!map.isConnected) return document.removeEventListener("keydown", key);
      if (e.code === "Space" && e.target === document.body) { e.preventDefault(); paused ? resume() : pause(); }
    });
    go(0);
  }

  window.MapFilm = { play };
})();
