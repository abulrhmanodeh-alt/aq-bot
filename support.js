// 🛟 الدعم الفني: البوت يحدّث الرابط في قاعدة البيانات، والصفحة تاخذ آخر واحد وتنقلك له
(function () {
  'use strict';
  var t = document.getElementById('t'), go = document.getElementById('go');
  function fail() { t.textContent = 'ما قدرنا نجيب رابط السيرفر الحين. حدّث الصفحة بعد دقيقة.'; }
  fetch('https://firestore.googleapis.com/v1/projects/aq-bot-c6c93/databases/(default)/documents/meta/public?mask.fieldPaths=support', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var u = d && d.fields && d.fields.support && d.fields.support.stringValue;
      if (!u || !/^https:\/\/discord\.gg\/[\w-]+$/.test(u)) return fail();
      go.href = u; go.removeAttribute('aria-disabled'); t.textContent = 'إذا ما انتقلت لحالك، اضغط الزر.'; location.href = u;
    }).catch(fail);
})();
