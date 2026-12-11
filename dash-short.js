// ⚡ الاختصارات: تنضاف تحت صفحة الأوامر — يكتب كلمة ويختار وش يسوي البوت
(function () {
  var KINDS = [['reply', '💬 يرد برسالة'], ['role', '🎭 يعطي/يشيل رتبة'], ['react', '😀 يحط رياكشن'], ['delete', '🗑️ يحذف الرسالة'], ['timeout', '⏱️ تايم أوت (دقائق) + حذف']];
  var HINT = { reply: 'نص الرد — {user} منشن الشخص • {server} السيرفر • {members} عدد الأعضاء', role: 'اختار الرتبة', react: 'الإيموجي مثل 🔥', delete: 'ما يحتاج قيمة', timeout: 'كم دقيقة (1 - 1440)' };
  function mk(tag, attrs, kids) { var e = document.createElement(tag); attrs = attrs || {}; Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'class') e.className = attrs[k]; else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]); }); (kids || []).forEach(function (c) { if (c != null) e.append(c); }); return e; }
  function send(payload) {
    return db.collection('commands').add({ uid: auth.currentUser.uid, gid: GID, type: 'saveShortcuts', payload: JSON.parse(JSON.stringify(payload)), status: 'pending', at: Date.now() }).then(function (ref) {
      return new Promise(function (ok, no) {
        var t = setTimeout(function () { un(); no(new Error('البوت ما رد — تأكد إنه شغّال')); }, 25000);
        var un = ref.onSnapshot(function (s) { var d = s.data(); if (!d) return; if (d.status === 'done') { clearTimeout(t); un(); ok(d.result || {}); } else if (d.status === 'error') { clearTimeout(t); un(); no(new Error(d.error)); } });
      });
    });
  }
  function roles() { return ((typeof SNAP !== "undefined" && SNAP && SNAP.roles) || []).filter(function (r) { return r.editable && !r.admin; }); }

  function row(x) {
    x = x || { word: '', kind: 'reply', value: '', match: 'exact' };
    var word = mk('input', { placeholder: 'الكلمة مثل: سلام', maxlength: '60', 'aria-label': 'الاختصار' }); word.value = x.word;
    var kind = mk('select', { 'aria-label': 'وش يسوي' }); KINDS.forEach(function (k) { var o = mk('option', { value: k[0], text: k[1] }); kind.append(o); }); kind.value = x.kind;
    var match = mk('select', { 'aria-label': 'طريقة المطابقة' }, [mk('option', { value: 'exact', text: 'الرسالة = الكلمة' }), mk('option', { value: 'contains', text: 'الرسالة فيها الكلمة' })]); match.value = x.match || 'exact';
    var val = mk('input', { maxlength: '1500', 'aria-label': 'القيمة' }); var roleSel = mk('select', { 'aria-label': 'الرتبة' });
    roles().forEach(function (r) { roleSel.append(mk('option', { value: r.id, text: r.name })); });
    var del = mk('button', { type: 'button', class: 'btn danger sm', text: '🗑️', 'aria-label': 'احذف الاختصار' });
    var wrap = mk('div', { class: 'short-row', style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0;padding-bottom:8px;border-bottom:1px solid rgba(0,0,0,.08)' }, [word, match, kind, val, roleSel, del]);
    function sync() { var r = kind.value === 'role'; roleSel.hidden = !r; val.hidden = r; val.placeholder = HINT[kind.value]; val.disabled = kind.value === 'delete'; }
    if (x.kind === 'role') roleSel.value = x.value; else val.value = x.value || '';
    kind.addEventListener('change', sync); sync();
    del.addEventListener('click', function () { wrap.remove(); });
    wrap.get = function () { return { word: word.value.trim(), match: match.value, kind: kind.value, value: kind.value === 'role' ? roleSel.value : val.value }; };
    return wrap;
  }

  function panel() {
    var list = (typeof SNAP !== "undefined" && SNAP && SNAP.settings && SNAP.settings.shortcuts) || [];
    var box = mk('div', { id: 'rows' });
    list.forEach(function (x) { box.append(row(x)); });
    var add = mk('button', { type: 'button', class: 'btn sm', text: '➕ اختصار جديد' });
    var save = mk('button', { class: 'btn primary', text: 'احفظ الاختصارات' });
    var f = mk('form', { class: 'panel', id: 'shortPanel', novalidate: '', style: 'margin-top:18px' }, [
      mk('h2', { text: '⚡ الاختصارات' }),
      mk('p', { class: 'hint', text: 'اكتب كلمة، واختار وش يسوي البوت لما أحد يكتبها في السيرفر. (حد أقصى 50)' }),
      box, mk('div', { class: 'btn-row' }, [add, save])
    ]);
    add.addEventListener('click', function () { if (box.children.length >= 50) return toast('وصلت الحد (50)', true); var r = row(); box.append(r); r.querySelector('input').focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); save.disabled = true;
      var items = Array.prototype.map.call(box.children, function (r) { return r.get(); }).filter(function (x) { return x.word; });
      send({ list: items }).then(function (r) { toast('✅ انحفظ ' + (r.count || 0) + ' اختصار'); if (SNAP.settings) SNAP.settings.shortcuts = items; })
        .catch(function (err) { toast(err.message, true); }).then(function () { save.disabled = false; });
    });
    return f;
  }

  function attach() {
    var s = document.querySelector('main > section[data-page="commands"]');
    if (!s) return;
    new MutationObserver(function () { if (!s.querySelector('#shortPanel') && s.children.length) s.append(panel()); }).observe(s, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(attach, 0); }); else setTimeout(attach, 0);
})();
