// وحدات اتلغت من المنهج الرسمي: بتتشال بعد ما كل الداتا تتحمّل، فالنسبة بتتحسب على اللي لسه مطلوب بس.
// (19 ديسمبر) Tree Tops الصف الخامس: Unit 4 اتلغت من عند المدرسة. prefix = بداية رقم مهارات الوحدة.
(function () {
  "use strict";
  var RETIRED = [{ bank: "aslam-treetops", unit: "Unit 4: Global Festivals and Events", prefix: "tt5-u4-" }];
  window.RETIRED_UNITS = RETIRED;
  RETIRED.forEach(function (r) {
    var qgone = {};
    var b = window.BANKS && window.BANKS[r.bank];
    if (b) {
      b.skills = b.skills.filter(function (s) { return s.unit !== r.unit; });
      b.questions = b.questions.filter(function (q) { if (q.skill.indexOf(r.prefix) === 0) { qgone[q.id] = true; return false; } return true; });
    }
    var lib = window.WORDLIB;
    if (lib) Object.keys(lib).forEach(function (k) { if (lib[k].bank === r.bank && lib[k].skill.indexOf(r.prefix) === 0) delete lib[k]; });
    var tr = window.TR;
    if (tr) Object.keys(tr).forEach(function (k) { if (qgone[k] || k.indexOf("lesson:" + r.prefix) === 0) delete tr[k]; });
    var eps = window.EPISODES && window.EPISODES[r.bank];
    if (eps) window.EPISODES[r.bank] = eps.filter(function (e) { return e.unit !== r.unit; });
  });
})();
