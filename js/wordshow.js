// «🎬 كلمات بالصور»: كل كلمة صعبة بمشهد متحرك + صوت أمريكي (ليفن لابس v4) + حروف نيون بتنوّر مع تهجّيها، من غير ترجمة عربي.
// الكلمات في window.WORDLIB (data/words/*.js)، والتوقيت في window.WORD_TIMING (words/timing*.js)، والصوت words/audio/<id>.mp3.
// الحالة (حفظ واسترجاع) في d.words[id] = { box, due, seen, right, wrong, t }: تتراجع بعد 0،1،3،7،14 يوم، والغلط يرجّعها للأول.
(function () {
  const INTERVALS = [0, 1, 3, 7, 14];
  const LINEAR = new Set(["walk", "drift", "spin", "phase", "slide", "fly"]);
  const lib = () => window.WORDLIB || {};
  const has = (id) => !!(window.WORD_TIMING || {})[id];

  // ── حالة الحفظ والاسترجاع ──
  function schedule(st, ok, day) {
    const s = Object.assign({ box: 0, due: day, seen: 0, right: 0, wrong: 0 }, st || {});
    s.seen += 1; s.t = Date.now();
    if (ok) { s.right += 1; s.box = Math.min(INTERVALS.length - 1, s.box + 1); } else { s.wrong += 1; s.box = 0; }
    s.due = day + INTERVALS[s.box]; // الغلط (صندوق 0) بيرجع مستحق في نفس اليوم
    return s;
  }
  const isDue = (st, day) => !!st && (st.due || 0) <= day;
  const level = (st) => (st ? st.box : 0);
  // الكلمات اللي ليها صوت (جاهزة)، لولد معيّن وكتاب معيّن
  const forBank = (kid, bankId) => Object.values(lib()).filter((w) => w.kid === kid && (!bankId || w.bank === bankId) && has(w.id));
  const dueWords = (d, kid, bankId, day) => forBank(kid, bankId).filter((w) => isDue((d.words || {})[w.id], day));
  const newWords = (d, kid, bankId) => forBank(kid, bankId).filter((w) => !(d.words || {})[w.id]);

  // ── رسم المشهد ──
  function sceneHTML(s) {
    if (s === "sea") return '<div class="ws-wave"></div><div class="ws-wave"></div><div class="ws-wave"></div><div class="ws-wave"></div><div class="ws-sun">☀️</div>';
    if (s === "sky" || s === "grass") return '<div class="ws-cloud" style="top:12%">☁️</div><div class="ws-cloud" style="top:62%;font-size:34px;animation-duration:13s">☁️</div><div class="ws-sun">☀️</div>';
    if (s === "sand") return '<div class="ws-sun">☀️</div>';
    if (s === "night") return '<div class="ws-cloud" style="top:70%;font-size:30px;opacity:.4">☁️</div>';
    if (s === "rainy") return '<div class="ws-rain"></div>';
    if (s === "rails" || s === "road") return '<div class="ws-dash"></div><div class="ws-cloud" style="top:10%">☁️</div>';
    return "";
  }
  function artHTML(w) {
    if (!w.art) return `<div class="ws-hero single"><span>${w.emoji || "❓"}</span></div>`;
    return '<div class="ws-hero">' + w.art.map((a) => {
      const pos = [a.x != null ? `left:${a.x}%` : "", a.r != null ? `right:${a.r}%` : "", a.y != null ? `top:${a.y}%` : "", a.b != null ? `bottom:${a.b}%` : ""].filter(Boolean).join(";");
      const anim = a.a ? `animation:ws-${a.a} ${a.d || 1.5}s ${LINEAR.has(a.a) ? "linear" : "ease-in-out"} ${a.dl != null ? a.dl + "s " : ""}infinite;` : "";
      return `<span class="ws-ac" style="${pos};font-size:${a.s || 70}px;${a.o != null ? "opacity:" + a.o + ";" : ""}${anim}${a.a === "phase" ? "opacity:0;" : ""}">${a.e}</span>`;
    }).join("") + "</div>";
  }
  function confetti(root) {
    for (let k = 0; k < 20; k++) {
      const e = document.createElement("div"); e.className = "ws-conf"; e.textContent = ["⭐", "✨", "🎉", "💙"][k % 4];
      e.style.left = Math.random() * 100 + "%"; e.style.animationDelay = Math.random() * 0.8 + "s"; root.appendChild(e); setTimeout(() => e.remove(), 3500);
    }
  }

  // ── الجلسة: تعلّم (كل كلمة بمشهدها) ثم اختبار (اسمع واختار الصورة) ──
  // opts: { words, mode: "learn"|"review", day, h?, onResult(word, ok), onDone({score,n}), onExit(), sfx, pool }
  function session(opts) {
    const root = document.createElement("div"); root.className = "ws";
    root.innerHTML = '<div class="ws-top"><button class="btn ghost small" data-x>↩ خروج</button><span class="ws-dots"></span><span></span></div>' +
      '<div class="ws-stage"><div class="ws-scene"></div><div class="ws-slot"></div></div>' +
      '<div><div style="display:flex;justify-content:center"><div class="ws-frame"><div class="ws-word"></div></div></div><div class="ws-sent"></div></div>' +
      '<div class="ws-btns"><button class="ghost" data-again>▶ Again</button><button data-next>Next ➜</button></div><div class="ws-choices hide"></div>';
    (document.getElementById("app") || document.body).appendChild(root);
    const $ = (s) => root.querySelector(s);
    let audio = new Audio(), raf = 0, i = 0, alive = true;
    const words = opts.words.slice();
    const quizOrder = words.slice().sort(() => Math.random() - 0.5);
    const stop = () => { cancelAnimationFrame(raf); try { audio.pause(); } catch (e) {} };
    const close = () => { alive = false; stop(); root.remove(); };
    $("[data-x]").onclick = () => { close(); opts.onExit && opts.onExit(); };
    const dots = (n, at) => { $(".ws-dots").innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < at ? "done" : k === at ? "now" : ""}"></i>`).join(""); };
    const showWord = (w) => {
      $(".ws-scene").className = "ws-scene " + (w.scene || "sky"); $(".ws-scene").innerHTML = sceneHTML(w.scene || "sky");
      $(".ws-slot").innerHTML = artHTML(w);
      $(".ws-word").className = "ws-word"; $(".ws-word").innerHTML = w.word.split("").map((c) => `<span>${c === " " ? "&nbsp;" : c}</span>`).join("");
      // الكلمة الطويلة تصغر عشان تدخل في سطر واحد جوه الإطار
      $(".ws-word").style.fontSize = Math.min(78, Math.floor((Math.min(window.innerWidth, 520) - 90) / (w.word.length * 0.72))) + "px";
      $(".ws-sent").innerHTML = "";
    };
    function teach() {
      stop(); const w = words[i]; const t = window.WORD_TIMING[w.id]; showWord(w); dots(words.length, i);
      const hero = $(".ws-hero"); hero.classList.add("go"); hero.onclick = teach;
      audio = new Audio("words/audio/" + w.id + ".mp3"); audio.play().catch(() => {});
      const L = [...$(".ws-word").children].filter((x) => x.textContent.trim());
      const tick = () => {
        if (!alive) return;
        const c = audio.currentTime;
        const inSay = c >= t.say[0] && c <= t.say[1] + 0.15, inW2 = c >= t.word2[0] - 0.05 && c <= t.word2[1] + 0.2;
        $(".ws-word").classList.toggle("lit", inSay || inW2 || c > t.word2[1]);
        L.forEach((s, k) => { const ab = t.letters[k] || [0, 0]; const on = (c >= ab[0] && c <= ab[1] + 0.18) || inSay || inW2; s.classList.toggle("on", on); });
        if (c >= t.sentence - 0.05 && !$(".ws-sent").innerHTML) {
          $(".ws-sent").innerHTML = w.sentence.replace(new RegExp("\\b(" + w.word + ")\\b", "i"), "<b>$1</b>") + (w.prep ? `<br><span class="ws-chip">${w.prep}</span>` : "");
        }
        if (audio.ended || c >= t.end) { hero.classList.remove("go"); $(".ws-word").classList.add("lit"); L.forEach((s) => s.classList.remove("on")); if (!$(".ws-sent").innerHTML) $(".ws-sent").textContent = w.sentence; return; }
        raf = requestAnimationFrame(tick);
      };
      tick();
    }
    $("[data-again]").onclick = () => (opts.mode === "quiz" ? null : teach());
    $("[data-next]").onclick = () => { if (i < words.length - 1) { i++; teach(); } else quiz(); };

    function quiz() {
      stop(); $(".ws-btns").classList.add("hide"); $(".ws-choices").classList.remove("hide");
      let q = 0, score = 0;
      const pool = (opts.pool && opts.pool.length > 2 ? opts.pool : words).filter((w) => has(w.id));
      const ask = () => {
        if (!alive) return;
        dots(quizOrder.length, q);
        if (q >= quizOrder.length) return finish();
        const w = quizOrder[q];
        const others = pool.filter((x) => x.id !== w.id).sort(() => Math.random() - 0.5).slice(0, 2);
        const choices = [w].concat(others).sort(() => Math.random() - 0.5);
        $(".ws-scene").className = "ws-scene night"; $(".ws-scene").innerHTML = sceneHTML("night");
        $(".ws-slot").innerHTML = '<div class="ws-hero single"><span>🎧</span></div>';
        $(".ws-word").className = "ws-word"; $(".ws-word").innerHTML = "<span>?</span>"; $(".ws-sent").textContent = `Listen, then tap the picture! (${q + 1}/${quizOrder.length})`;
        const box = $(".ws-choices");
        box.innerHTML = choices.map((o) => `<div class="ws-choice${o.icon ? " icon" : ""}" data-id="${o.id}">${o.icon || o.emoji || "❓"}</div>`).join("");
        const say = () => { stop(); audio = new Audio("words/audio/" + w.id + ".mp3"); audio.play().catch(() => {}); const end = window.WORD_TIMING[w.id].say[1] + 0.1; const chk = () => { if (!alive) return; if (audio.currentTime >= end || audio.ended) audio.pause(); else setTimeout(chk, 30); }; chk(); };
        say(); $(".ws-hero").onclick = say;
        let locked = false, missed = false;
        [...box.children].forEach((el) => el.onclick = () => {
          if (locked) return;
          if (el.dataset.id === w.id) {
            locked = true; el.classList.add("good"); if (!missed) score++;
            opts.onResult && opts.onResult(w, !missed);
            opts.sfx && opts.sfx("good");
            $(".ws-word").innerHTML = w.word.split("").map((c) => `<span class="on">${c}</span>`).join(""); $(".ws-word").classList.add("lit"); confetti(root);
            // الغلط بيرجّع الكلمة تتعلّم تاني قبل ما نكمّل
            setTimeout(() => { q++; ask(); }, missed ? 1100 : 1500);
          } else { el.classList.add("bad"); missed = true; opts.sfx && opts.sfx("bad"); say(); }
        });
      };
      ask();
    }
    function finish() {
      stop(); $(".ws-choices").classList.add("hide");
      const n = quizOrder.length;
      $(".ws-slot").innerHTML = '<div class="ws-hero single go"><span>🏆</span></div>';
      $(".ws-word").innerHTML = "<span>✔</span>"; $(".ws-word").classList.add("lit"); $(".ws-sent").textContent = "Great job!"; confetti(root);
      const b = root.querySelector(".ws-btns"); b.classList.remove("hide"); b.innerHTML = '<button data-done>تمام ✔</button>';
      b.querySelector("[data-done]").onclick = () => { close(); opts.onDone && opts.onDone({ n }); };
    }
    if (opts.mode === "review") { opts.mode = "quiz"; quiz(); } else teach();
    return { close };
  }

  // ── كلمات كأسئلة عادية (للامتحان والوحوش): «اسمع واضغط الصورة». id = wp-<الكلمة>، وهتدخل محرك الوحوش زي أي سؤال اختيار ──
  const shuf = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  function questions(bankId) {
    const ws = Object.values(lib()).filter((w) => w.bank === bankId && has(w.id));
    const look = (w) => w.icon || w.emoji;
    return ws.map((w) => {
      const pool = ws.filter((x) => x.id !== w.id && look(x) !== look(w));
      const others = shuf(pool.filter((x) => x.skill === w.skill)).concat(shuf(pool.filter((x) => x.skill !== w.skill))).slice(0, 2);
      return { id: "wp-" + w.id, wp: w.id, bank: bankId, skill: w.skill, form: "mcq", say: w.word, prompt: "🎧 Listen, then tap the picture",
        choices: shuf([w].concat(others)).map((x) => ({ value: x.word, pic: look(x) })), answer: w.word, explain: w.sentence, answerNote: "صورة وصوت" };
    });
  }
  // نطق الكلمة بس (من أول الملف لحد آخر الكلمة)، وعند أي مشكلة بنرجع لـ onFail
  function say(id, onDone, onFail) {
    const t = (window.WORD_TIMING || {})[id]; const a = new Audio("words/audio/" + id + ".mp3"); const end = t ? t.say[1] + 0.1 : 3;
    let done = false;
    const fin = (ok) => { if (done) return; done = true; try { a.pause(); } catch (e) { /* مش مهم */ } if (ok) { onDone && onDone(); } else if (onFail) onFail(); else onDone && onDone(); };
    a.addEventListener("ended", () => fin(true), { once: true }); a.addEventListener("error", () => fin(false), { once: true });
    a.play().catch(() => fin(false));
    const chk = () => { if (done) return; if (a.currentTime >= end) fin(true); else setTimeout(chk, 30); };
    chk();
  }
  // الكلمات اللي في درس معيّن
  const forSkill = (kid, bankId, skill) => forBank(kid, bankId).filter((w) => w.skill === skill);

  window.WordShow = { schedule, isDue, level, forBank, forSkill, dueWords, newWords, session, questions, say, INTERVALS };
})();
