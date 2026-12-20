// مشغّل «الحلقات»: فيديو شرح لكل وحدة بيتعرض جوه الموقع (من غير رندر).
// كل مشهد: جملة بصوت مصري (ملف mp3 متولّد مسبقًا) + إيموجي كبير + كلام على الشاشة + حركة قطع سريعة (jump cut) + صوت مؤثر.
// وفي النص «سؤال فجأة» من بنك المادة. الترجمة دايمًا ظاهرة، فلو الصوت مش موجود الحلقة بتمشي بالوقت.
(function (root) {
  "use strict";

  const FX = ["zoom", "shake", "slide", "glitch", "pop", "spin", "flash", "tilt"];
  const VOICES = { n: "الشرح", t: "الشرح", en: "Ana" };

  // الإيموجي الكبير: سطر واحد ومن الشمال لليمين (عشان «🚫👉 ✅👈» مايتقلبش)، وبيصغر لما يكتر
  function bigEmoji(h, text) {
    const n = [...String(text).replace(/\s/g, "")].filter((c) => !/[‍️]/.test(c)).length;
    return h("div", { class: "ep-big" + (n > 6 ? " xs" : n > 3 ? " sm" : ""), dir: "ltr" }, text);
  }
  // صورة المشهد (img) بدل الإيموجي لو موجودة، ولو ماتحمّلتش يرجع الإيموجي
  function bigPic(h, scene, fallback) {
    const emoji = bigEmoji(h, scene.big || fallback);
    return scene.img ? h("img", { class: "explain-img ep-img", src: scene.img, alt: "", onerror: (e) => e.currentTarget.replaceWith(emoji) }) : emoji;
  }

  // مدة المشهد لو مفيش صوت: على قد طول الكلام، بحد أدنى وأقصى
  const readSeconds = (text) => Math.min(9, Math.max(2.2, String(text || "").length / 14));

  function play(ep, ui) {
    const { h, render, sfx, answerArea, bank, onDone, onExit } = ui;
    const manifest = (root.VOICE_MANIFEST || {})[ep.id] || [];
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const byId = Object.fromEntries(bank.questions.map((q) => [q.id, q]));
    // الحلقة اللي ليها فيلم متحرك: الفيلم الأول، وبعده أسئلتها الحقيقية بالميمز. ولو الفيلم ماشتغلش، المشاهد العادية
    const film = (root.FILMS || {})[ep.id];
    let scenes = film ? [{ film }].concat(ep.scenes.filter((s) => s.quiz)) : ep.scenes;
    let i = 0;
    let paused = false;
    let audio = null;
    let timer = null;
    let lastFx = "";

    let token = 0; // كل مشهد ليه رقم، عشان رد صوت متأخر من مشهد قديم مايقلبش المشهد الحالي
    function stop() {
      token += 1;
      if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
      if (timer) { clearTimeout(timer); timer = null; }
      if ("speechSynthesis" in root) speechSynthesis.cancel();
    }
    function next() { stop(); i += 1; show(); }
    function prev() { stop(); i = Math.max(0, i - 1); show(); }
    function exit() { stop(); onExit(); }

    function controls() {
      const pauseBtn = h("button", { class: "btn ghost small", "aria-label": "إيقاف مؤقت" }, paused ? "▶" : "⏸");
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? "▶" : "⏸";
        if (paused) { if (audio) audio.pause(); if (timer) { clearTimeout(timer); timer = null; } }
        else if (audio) audio.play(); else scheduleNext(1.2);
      });
      return h("div", { class: "ep-controls" },
        h("button", { class: "btn ghost small", onclick: exit, "aria-label": "خروج" }, "✕"),
        h("button", { class: "btn ghost small", onclick: prev, "aria-label": "اللي فات" }, "⏮"), pauseBtn,
        h("button", { class: "btn ghost small", onclick: next, "aria-label": "اللي بعده" }, "⏭"),
        h("div", { class: "ep-progress" }, h("div", { style: `width:${(i / scenes.length) * 100}%` })));
    }

    function scheduleNext(seconds) {
      if (paused) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(next, seconds * 1000);
    }

    function speak(scene) {
      const file = manifest[i];
      const mine = token;
      let settled = false;
      const advance = (seconds) => { if (mine === token && !settled) { settled = true; scheduleNext(seconds); } };
      if (file) {
        audio = new Audio(`assets/voice/${file}`);
        audio.onended = () => advance(0.25);
        audio.onerror = () => { audio = null; advance(readSeconds(scene.say)); };
        audio.play().catch(() => { audio = null; advance(readSeconds(scene.say)); });
      } else advance(readSeconds(scene.say));
    }

    function show() {
      if (i >= scenes.length) return finish();
      const scene = scenes[i];
      if (scene.film) return movie(scene.film);
      if (scene.quiz) return quiz(scene);
      // القطع: حركة مختلفة كل مشهد (ماتتكررش ورا بعض) + وميض صغير
      // الآية بتظهر بهدوء: من غير قطع ولا وميض ولا مؤثر، وبخط أوضح
      const sacred = /[﴿﴾]/.test(scene.text || "");
      let fx = scene.fx;
      if (sacred) fx = "calm";
      else if (!fx || fx === lastFx) { const pool = FX.filter((f) => f !== lastFx); fx = pool[Math.floor(Math.random() * pool.length)]; }
      lastFx = fx;
      const stage = h("div", { class: `ep-stage fx-${fx}` },
        scene.meme ? h("div", { class: "ep-meme" },
          h("div", { class: "meme-top" }, scene.meme.top || ""), bigPic(h, scene, "😐"),
          h("div", { class: "meme-bottom" }, scene.meme.bottom || ""))
          : [scene.big || scene.img ? bigPic(h, scene, "") : null,
            scene.text ? h("div", { class: "ep-text" + (sacred ? " sacred" : ""), dir: scene.v === "en" ? "ltr" : "auto" }, scene.text) : null]);
      render(h("div", { class: "ep" }, controls(), sacred ? null : h("div", { class: "ep-flash" }), stage,
        h("div", { class: "ep-sub", dir: scene.v === "en" ? "ltr" : "rtl" },
          h("span", { class: "ep-who" }, VOICES[scene.v || "n"] + ": "), scene.say)));
      if (scene.sfx && !sacred) sfx(scene.sfx);
      if (!paused) speak(scene);
    }

    // الفيلم: بيشتغل لوحده، وزرار الإيقاف بيوقفه (audio هنا هو الفيديو). لما يخلص تبدأ الأسئلة
    function movie(src) {
      const mine = token;
      const video = h("video", { class: "ep-film", src, autoplay: true, playsinline: true, controls: true });
      audio = video;
      video.onended = () => { if (mine === token) next(); };
      video.onerror = () => { if (mine !== token) return; stop(); scenes = ep.scenes; i = 0; show(); }; // من غير الفيلم: المشاهد زي الأول
      render(h("div", { class: "ep" }, controls(), video));
      if (paused) video.pause();
    }

    // سؤال فجأة: الحلقة بتستنى الإجابة، والرد فيه «تحفيل» لطيف
    function quiz(scene) {
      const q = byId[scene.quiz];
      if (!q) { i += 1; return show(); }
      sfx("horn");
      const feedback = h("div");
      const go = (given, el) => {
        if (feedback.childNodes.length) return;
        const ok = root.Engine.checkAnswer(q, given);
        document.querySelectorAll(".ep .choice, .ep .tile").forEach((b) => { b.disabled = true; });
        if (el && el.classList) el.classList.add(ok ? "right" : "wrong");
        const slot = h("div", { class: "reaction-slot" });
        if (!ui.meme) sfx(ok ? "win" : "wrong");
        feedback.replaceChildren(slot, h("div", { class: "feedback " + (ok ? "good" : "bad") },
          ok ? (scene.yes || "🔥 جامد! كمّل كده") : [scene.no || "😏 قريبة… بس لأ.", " الصح: ", h("b", { dir }, q.answer)]),
          h("div", { class: "row", style: "justify-content:center;margin-top:10px" }, h("button", { class: "btn", onclick: next }, "كمّل الحلقة ▶")));
        if (ui.meme) ui.meme({ event: ok ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: 4000 }, slot); // ميم مع الإجابة زي المستويات
      };
      render(h("div", { class: "ep" }, controls(),
        h("div", { class: "ep-stage fx-pop" }, h("div", { class: "ep-big" }, "⏸️❓"), h("div", { class: "ep-text" }, scenes[0].film ? `دورك! سؤال ${i} من ${scenes.length - 1}` : "استنى! سؤال فجأة")),
        h("div", { class: "card stack" }, h("div", { class: "prompt", dir: q.say ? "ltr" : dir }, q.prompt), answerArea(q, dir, go), feedback,
          q.say && ui.sayWord ? h("div", { class: "tools" }, h("button", { class: "btn small", onclick: () => ui.sayWord(q) }, "🔊 اسمعي تاني")) : null)));
      // سؤال سماع (زي الكرسي): الكلمة تتنطق لوحدها بعد صوت البوق، زي المستويات (رأي يقين 19 ديسمبر)
      const mine = token;
      if (q.say && ui.sayWord) setTimeout(() => { if (mine === token) ui.sayWord(q); }, 700);
    }

    function finish() {
      stop();
      sfx("win");
      onDone();
    }

    show();
    return stop;
  }

  root.Episodes = { play, FX, VOICES };
})(typeof window !== "undefined" ? window : globalThis);
