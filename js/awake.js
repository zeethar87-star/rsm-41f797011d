// خطوط دفاع عشان الشاشة تفضل منوّرة وأسلم بيفكر (بيشتغل في كل صفحات الموقع، من غير أي زرار):
// 1) Wake Lock: الطريقة الرسمية في كروم وسفاري. 2) لو اتفكّت (قفل الشاشة، تبديل تاب، توفير بطارية) بنطلبها تاني لوحدنا.
// 3) فيديو صغير صامت من رسمة حيّة (زي ما الفيديو بيخلّي الشاشة منوّرة) لو الطريقة الرسمية مش مدعومة أو اترفضت.
// 4) حارس كل 10 ثواني بيتأكد إن واحدة منهم شغالة، ولو لأ بيعيد المحاولة. أول لمسة على الشاشة بتفعّلهم (المتصفح بيشترط لمسة).
(function () {
  var sentinel = null, video = null, canvas = null, timer = null, started = false;
  var log = { lock: false, video: false, tries: 0, lastError: "" };

  function visible() { return document.visibilityState !== "hidden"; }

  function takeLock() {
    if (!("wakeLock" in navigator) || !visible()) return;
    if (sentinel && !sentinel.released) { log.lock = true; return; }
    navigator.wakeLock.request("screen").then(function (s) {
      sentinel = s; log.lock = true;
      s.addEventListener("release", function () { log.lock = false; sentinel = null; if (visible()) setTimeout(ensure, 300); });
    }).catch(function (e) { log.lock = false; log.lastError = String((e && e.name) || e); });
  }

  function makeVideo() {
    if (video || !document.body) return;
    try {
      canvas = document.createElement("canvas"); canvas.width = 16; canvas.height = 16;
      if (!canvas.captureStream) return;
      var ctx = canvas.getContext("2d"), tick = 0;
      setInterval(function () { tick = (tick + 1) % 2; ctx.fillStyle = tick ? "#010101" : "#000000"; ctx.fillRect(0, 0, 16, 16); }, 1000);
      video = document.createElement("video");
      video.setAttribute("playsinline", ""); video.setAttribute("muted", ""); video.muted = true; video.loop = true;
      video.srcObject = canvas.captureStream(2);
      video.style.cssText = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.02;pointer-events:none;z-index:-1";
      video.setAttribute("aria-hidden", "true");
      document.body.appendChild(video);
    } catch (e) { log.lastError = String(e); }
  }

  function playVideo() {
    makeVideo();
    if (!video) return;
    var p = video.paused ? video.play() : null;
    log.video = !video.paused;
    if (p && p.then) p.then(function () { log.video = true; }, function (e) { log.video = false; log.lastError = String((e && e.name) || e); });
  }

  function ensure() {
    if (!visible()) return;
    log.tries += 1;
    takeLock();
    // الفيديو احتياطي: بنشغّله بس لو الطريقة الرسمية مش شغالة، عشان مانسحبش بطارية من غير لازمة
    if (!log.lock) playVideo();
    else if (video && !video.paused) { video.pause(); log.video = false; }
  }

  function start() {
    if (started) return; started = true;
    ensure();
    timer = setInterval(ensure, 10000);
  }

  ["visibilitychange", "focus", "pageshow", "resume"].forEach(function (ev) {
    (ev === "visibilitychange" ? document : window).addEventListener(ev, ensure);
  });
  // المتصفح مابيسمحش بالفيديو والقفل أحيانًا غير بعد لمسة: أول لمسة تفعّل، وكل لمسة بعدها بتجدّد لو اتفكّت
  ["touchstart", "pointerdown", "click", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, function () { start(); if (!log.lock && !log.video) ensure(); }, { passive: true });
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.Awake = { status: function () { return { lock: log.lock, video: log.video, tries: log.tries, lastError: log.lastError, supported: "wakeLock" in navigator }; } };
})();
