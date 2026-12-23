// بوابة الدخول بحساب جوجل (Google Identity Services).
// الغرض: التعرّف على صاحبة الحساب عشان كل حساب ياخد تقدّمه الخاص على جهازه. مش حماية أمنية: الموقع كله بيشتغل في المتصفح.
// معرّف العميل (Client ID) علني بطبيعته مش سر. ممنوع نحط هنا أي مفتاح سري.
(function () {
  "use strict";
  const CLIENT_ID = "105556114275-ikt6flluaicu4qir0ui1kl80lopu1qei.apps.googleusercontent.com";
  const V = window.SITE_BUILD || "dev";
  const SCRIPTS = [
    "data/rose-social.js", "data/rose-social-exams.js", "data/rose-behavior.js", "data/rose-behavior-plus.js","data/rose-problems.js", "data/rose-problems-plus.js","data/rose-clinical.js", "data/rose-clinical-plus.js", "data/episodes/rose-social.js", "data/voice-manifest.js", "data/full/behavior-a.js", "data/full/behavior-b.js", "data/full/problems-a.js", "data/full/problems-b.js", "data/full/problems-c.js", "data/full/clinical.js", "data/full/social.js",
    "js/engine.js", "js/episodes.js", "js/router.js", "js/retired-units.js", "js/version.js",
    "js/mechanics.js", "js/session.js", "js/sync.js", "js/insights.js", "js/progress-rings.js", "js/store.js", "js/siren.js", "js/full.js", "js/upload.js", "js/app.js",
  ];
  const USER_KEY = "rose:user";

  function decodeJwt(t) {
    const p = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(p))));
  }
  function loadSeq(list, i) {
    if (i >= list.length) return;
    const s = document.createElement("script");
    s.src = list[i] + "?v=" + V;
    s.onload = () => loadSeq(list, i + 1);
    s.onerror = () => loadSeq(list, i + 1); // ملف اختياري ناقص مايوقفش الموقع
    document.body.appendChild(s);
  }
  const AVATARS = ["rose", "🌸", "🌻", "🦋", "🐱", "🦊", "🐼", "🐰", "🌙", "⭐", "🍀", "🦄", "🐢", "🍓"];
  const ROSE_SVG = document.getElementById("gate-rose-svg") ? document.getElementById("gate-rose-svg").innerHTML : "";
  const profKey = (sub) => "rose:profile:" + sub;
  function getProfile(sub) { try { return JSON.parse(localStorage.getItem(profKey(sub)) || "null"); } catch (e) { return null; } }
  window.RoseAvatarHtml = (avatar) => (avatar && avatar !== "rose" ? '<span class="av-emoji">' + String(avatar).slice(0, 8).replace(/[<>&"']/g, "") + "</span>" : '<span class="av-rose">' + ROSE_SVG + "</span>");

  // شاشة اختيار الاسم والشكل (أول دخول، أو من «حسابي»)
  function showSetup(user, existing, onDone) {
    const cur = existing || { name: "", avatar: "rose" };
    const ov = document.createElement("div");
    ov.className = "gate setup";
    ov.innerHTML = '<div class="gate-card"><h2>اختاري اسمك وشكلك 🌸</h2>'
      + '<p class="muted">ده اللي هيظهر في الموقع ليكي. تقدر تغيّريه بعدين.</p>'
      + '<label class="block">الاسم<input id="su-name" type="text" maxlength="30" autocomplete="off"></label>'
      + '<div class="chips" id="su-chips"><button type="button" class="btn ghost small" data-name="هدى حسن">هدى حسن</button></div>'
      + '<p class="muted">الشكل:</p><div class="avatars" id="su-av"></div>'
      + '<p id="su-err" class="muted"></p>'
      + '<div class="row" style="justify-content:center"><button id="su-ok" class="btn" type="button">يلا نبدأ</button>'
      + (existing ? '<button id="su-cancel" class="btn ghost" type="button">إلغاء</button>' : "") + "</div></div>";
    document.body.appendChild(ov);
    const nameEl = ov.querySelector("#su-name");
    nameEl.value = cur.name || user.name || "";
    let chosen = cur.avatar || "rose";
    const box = ov.querySelector("#su-av");
    function paint() {
      box.innerHTML = "";
      AVATARS.forEach((av) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "av-btn" + (av === chosen ? " on" : ""); b.setAttribute("aria-label", av === "rose" ? "وردة" : av);
        b.innerHTML = window.RoseAvatarHtml(av);
        b.onclick = () => { chosen = av; paint(); };
        box.appendChild(b);
      });
    }
    paint();
    ov.querySelector("#su-chips").onclick = (e) => { const n = e.target && e.target.dataset && e.target.dataset.name; if (n) nameEl.value = n; };
    ov.querySelector("#su-ok").onclick = () => {
      const name = nameEl.value.trim();
      if (!name) { ov.querySelector("#su-err").textContent = "اكتبي اسمك الأول."; return; }
      const prof = { name, avatar: chosen };
      try { localStorage.setItem(profKey(user.sub), JSON.stringify(prof)); } catch (e) { /* مش مهم */ }
      ov.remove(); onDone(prof);
    };
    const c = ov.querySelector("#su-cancel"); if (c) c.onclick = () => ov.remove();
  }
  window.RoseProfileEdit = function (done) { const u = saved(); if (!u) return; showSetup(u, getProfile(u.sub), (p) => { window.ROSE_PROFILE = p; if (done) done(p); }); };

  function start(user) {
    try { localStorage.setItem("rose:uid", user.sub); } catch (e) { /* مش مهم */ }
    window.ROSE_USER = user;
    const go = (prof) => { window.ROSE_PROFILE = prof; const gt = document.getElementById("gate"); if (gt) gt.remove(); loadSeq(SCRIPTS, 0); };
    const p = getProfile(user.sub);
    if (p) go(p); else showSetup(user, null, go);
  }
  function saved() { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch (e) { return null; } }

  window.roseSignOut = function () {
    try { localStorage.removeItem(USER_KEY); localStorage.removeItem("rose:uid"); } catch (e) { /* مش مهم */ }
    if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
    location.reload();
  };

  const u = saved();
  if (u && u.sub) { start(u); return; }

  const note = document.getElementById("gate-note");
  const btn = document.getElementById("gate-btn");
  function onCredential(resp) {
    try {
      const c = decodeJwt(resp.credential);
      const user = { sub: c.sub, name: c.name || c.given_name || "", picture: c.picture || "", email: c.email || "" };
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      start(user);
    } catch (e) { note.textContent = "حصلت مشكلة في الدخول. جرّبي تاني."; }
  }
  function initGoogle() {
    if (!window.google || !google.accounts) { note.textContent = "مش قادرة أحمّل زرار جوجل. اتأكدي من النت وحدّثي الصفحة."; return; }
    google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCredential, ux_mode: "popup" });
    google.accounts.id.renderButton(btn, { theme: "filled_blue", size: "large", text: "signin_with", shape: "pill", locale: "ar", width: 280 });
    note.textContent = "";
  }
  const g = document.createElement("script");
  g.src = "https://accounts.google.com/gsi/client";
  g.async = true; g.defer = true;
  g.onload = initGoogle;
  g.onerror = () => { note.textContent = "مفيش نت، مش هقدر أفتح دخول جوجل دلوقتي."; };
  document.head.appendChild(g);
})();
