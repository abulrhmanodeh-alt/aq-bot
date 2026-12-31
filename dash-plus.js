// 🧰 توسعة الداش بورد: الصلاحيات، إدارة الرومات، الأعضاء، الإشراف، الأدوات، إعدادات السيرفر
(function () {
  'use strict';
  function q(s, r) { return (r || document).querySelector(s); }
  function mk(tag, a, kids) {
    var e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach(function (k) { var v = a[k]; if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k === 'on') Object.keys(v).forEach(function (n) { e.addEventListener(n, v[n]); }); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = true; else e.setAttribute(k, v === true ? '' : v); });
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.append(c); }); return e;
  }
  // بعض الأوامر تاخذ وقت (استرجاع نسخة، رومات كثيرة، قفل) — ننتظرها أطول
  var SLOW = { backupBack: 1, chBulkAdd: 1, chBulkDel: 1, lockdown: 1 };
  function send(name, data) {
    if (!SLOW[name]) return cmd('plus', { op: name, data: data });
    return db.collection('commands').add({ uid: auth.currentUser.uid, gid: GID, type: 'plus', payload: JSON.parse(JSON.stringify({ op: name, data: data })), status: 'pending', at: Date.now() }).then(function (ref) { return new Promise(function (ok, no) {
      var un, t = setTimeout(function () { un(); no(new Error('الأمر طوّل — ممكن لسا شغّال، شيّك على السيرفر بعد دقيقة')); }, 240000);
      un = ref.onSnapshot(function (x) { var d = x.data(); if (!d || (d.status !== 'done' && d.status !== 'error')) return; clearTimeout(t); un(); if (d.status === 'done') ok(d.result || {}); else no(new Error(d.error)); }, function (e) { clearTimeout(t); no(e); });
    }); });
  }
  function op(name, data) { return send(name, data || {}).catch(function (e) { if (e && /resource-exhausted|quota/i.test(e.code + ' ' + e.message)) throw new Error('قاعدة البيانات وصلت حدها اليومي — يرجع بكرة الظهر'); if (e && e.code === 'permission-denied') throw new Error('ما انسمح بالأمر — سجّل خروج وادخل من جديد'); throw e; }); }
  function bad(e) { toast(e.message || String(e), true); }
  // زر ينشغل لين يخلص الأمر
  function busy(b, p) { b.disabled = true; return p.catch(bad).finally(function () { b.disabled = false; }); }
  function ask(text, yes) { var b = q('#confirm button[value=yes]'), old = b.textContent; b.textContent = yes || 'نعم، متأكد'; return confirmBox(text).then(function (r) { b.textContent = old; return r; }); }
  function date(t) { return new Date(t).toLocaleString('ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'short', timeStyle: 'short' }); }
  function roles() { return (SNAP && SNAP.roles) || []; }
  function roleBy(id) { return roles().find(function (r) { return r.id === id; }); }
  function chans(types) { var c = (SNAP && SNAP.channels) || { loose: [], cats: [] }, out = c.loose.slice(); c.cats.forEach(function (k) { out = out.concat(k.channels); }); return types ? out.filter(function (x) { return types.indexOf(x.type) > -1; }) : out; }
  function chSel(types, label, empty) { return mk('select', { 'aria-label': label }, (empty ? [mk('option', { value: '', text: empty })] : []).concat(chans(types).map(function (c) { return mk('option', { value: c.id, text: (c.type === 'voice' ? '🔊 ' : '# ') + c.name }); }))); }
  function dot(color) { var d = mk('span', { class: 'dot', 'aria-hidden': 'true' }); if (color) d.style.background = color; return d; }
  var uid = 0;
  function field(label, input, hint) { input.id = input.id || 'px' + (++uid); return mk('div', {}, [mk('label', { for: input.id, text: label }), input, hint ? mk('p', { class: 'hint', text: hint }) : null]); }
  function check(label, on) { var i = mk('input', { type: 'checkbox', checked: on }); return { el: mk('label', { class: 'check' }, [i, ' ' + label]), input: i }; }
  function empty(t) { return mk('div', { class: 'empty', text: t }); }
  function loading(box) { box.replaceChildren(mk('div', { class: 'skel' }), mk('div', { class: 'skel' })); }

  // ===== القائمة والصفحات =====
  var side = q('#side'), meBox = q('#side .me'), main = q('#main'), PAGES = {};
  side.insertBefore(mk('div', { class: 'nav-sep', text: 'تحكم متقدم' }), meBox);
  function page(id, icon, label, sub, draw) {
    var body = mk('div'), b = mk('button', { class: 'nav-btn', type: 'button', 'data-page': id }, [mk('span', { 'aria-hidden': 'true', text: icon }), ' ' + label]);
    var s = mk('section', { 'data-page': id, hidden: true }, [mk('div', { class: 'top' }, [mk('div', {}, [mk('button', { class: 'btn sm menu-btn', type: 'button', 'aria-label': 'القائمة', text: '☰', on: { click: function () { side.classList.toggle('open'); } } }), mk('h1', { text: label }), mk('p', { text: sub })])]), body]);
    side.insertBefore(b, meBox); main.append(s);
    PAGES[id] = function () { draw(body); };
    b.addEventListener('click', function () { go(id); if (!SNAP) return toast('لسا ما وصلت بيانات السيرفر — ثواني…', true); PAGES[id](); });
  }
  function tabs(box, list) {
    var bar = mk('div', { class: 'tabs', role: 'tablist' }), pane = mk('div');
    list.forEach(function (t, i) { bar.append(mk('button', { class: 'tab', type: 'button', role: 'tab', 'aria-selected': String(!i), text: t[0], on: { click: function (e) { Array.prototype.forEach.call(bar.children, function (x) { x.setAttribute('aria-selected', String(x === e.currentTarget)); }); t[1](pane); } } })); });
    box.replaceChildren(bar, pane); list[0][1](pane);
  }

  // ===== 🔐 الصلاحيات =====
  // [المفتاح، الاسم، الشرح، ينفع بالروم، خطيرة]
  var PERMS = [
    ['👁️ أساسية', [['ViewChannel', 'يشوف الرومات', '', 1], ['ReadMessageHistory', 'يقرأ الرسائل القديمة', '', 1], ['CreateInstantInvite', 'يسوي روابط دعوة', '', 1], ['ChangeNickname', 'يغيّر لقبه'], ['UseApplicationCommands', 'يستخدم أوامر البوتات', 'أوامر /', 1]]],
    ['💬 الكتابة', [['SendMessages', 'يرسل رسائل', '', 1], ['SendMessagesInThreads', 'يكتب في الثريدات', '', 1], ['CreatePublicThreads', 'يفتح ثريد عام', '', 1], ['CreatePrivateThreads', 'يفتح ثريد خاص', '', 1], ['EmbedLinks', 'تطلع معاينة روابطه', '', 1], ['AttachFiles', 'يرسل صور وملفات', '', 1], ['AddReactions', 'يحط رياكشن', '', 1], ['UseExternalEmojis', 'إيموجي من سيرفرات ثانية', '', 1], ['UseExternalStickers', 'ملصقات من سيرفرات ثانية', '', 1], ['SendPolls', 'يسوي تصويت', '', 1], ['SendVoiceMessages', 'يرسل رسالة صوتية', '', 1]]],
    ['🔊 الفويس', [['Connect', 'يدخل الفويس', '', 1], ['Speak', 'يتكلم', '', 1], ['Stream', 'يفتح كام أو يشارك الشاشة', '', 1], ['UseVAD', 'يتكلم بدون زر', '', 1], ['UseSoundboard', 'يستخدم الساوندبورد', '', 1], ['PrioritySpeaker', 'متحدث له الأولوية', '', 1]]],
    ['🛡️ الإشراف', [['ManageMessages', 'يحذف رسائل غيره', '', 1, 1], ['ManageThreads', 'يدير الثريدات', '', 1, 1], ['MentionEveryone', 'يمنشن everyone وكل الرتب', '', 1, 1], ['ModerateMembers', 'يعطي تايم أوت', '', 0, 1], ['KickMembers', 'يطرد أعضاء', '', 0, 1], ['BanMembers', 'يبند أعضاء', '', 0, 1], ['ManageNicknames', 'يغيّر ألقاب غيره', '', 0, 1], ['MuteMembers', 'يكتم بالفويس', '', 1, 1], ['DeafenMembers', 'يصمّخ بالفويس', '', 1, 1], ['MoveMembers', 'ينقل بين الفويسات', '', 1, 1], ['ViewAuditLog', 'يشوف سجل السيرفر', '', 0, 1]]],
    ['👑 الإدارة', [['ManageChannels', 'يدير الرومات', 'يسوي ويعدّل ويحذف', 1, 1], ['ManageRoles', 'يدير الرتب والصلاحيات', 'اللي تحت رتبته بس', 1, 1], ['ManageWebhooks', 'يدير الويبهوك', '', 1, 1], ['ManageGuildExpressions', 'يدير الإيموجي والملصقات', '', 0, 1], ['ManageEvents', 'يدير الفعاليات', '', 1, 1], ['ManageGuild', 'يدير السيرفر', 'ويقدر يدخل الداش بورد', 0, 1], ['Administrator', 'أدمن كامل', 'كل الصلاحيات بدون استثناء — مالك السيرفر بس يعطيها', 0, 1]]]
  ];
  function saveBar(onSave, onReset) {
    var t = mk('span'), s = mk('button', { class: 'btn primary sm', type: 'button', text: 'احفظ' }), bar = mk('div', { class: 'px-save', hidden: true, role: 'status' }, [t, s, mk('button', { class: 'btn ghost sm', type: 'button', text: 'تراجع', on: { click: onReset } })]);
    s.addEventListener('click', function () { busy(s, onSave()); });
    return { el: bar, set: function (n) { bar.hidden = !n; t.textContent = n ? 'عندك ' + n + ' تعديل ما انحفظ' : ''; } };
  }
  var pick = { role: null, ch: null };
  function toEd(ed) { if (matchMedia('(max-width:980px)').matches) ed.scrollIntoView({ block: 'start' }); }
  function permRoles(pane) {
    var ed = mk('div', { class: 'panel' }, [empty('اختار رتبة من القائمة')]), list = mk('div', { class: 'px-list' }), find = mk('input', { type: 'search', placeholder: 'دوّر رتبة…', 'aria-label': 'بحث الرتب' });
    var all = roles().concat([{ id: SNAP.id, name: '@everyone', editable: true, members: SNAP.overview.members }]);
    function draw() { var v = find.value.trim().toLowerCase(); list.replaceChildren.apply(list, all.filter(function (r) { return r.name.toLowerCase().indexOf(v) > -1; }).map(function (r) { return mk('button', { class: 'px-item', type: 'button', 'aria-pressed': String(pick.role === r.id), disabled: !r.editable, title: r.editable ? null : r.managed ? 'رتبة بوت' : 'فوق رتبة البوت', on: { click: function () { pick.role = r.id; draw(); load(r.id); toEd(ed); } } }, [dot(r.color), mk('span', { text: r.name }), mk('span', { class: 'pill', text: r.managed ? 'بوت' : r.admin ? 'أدمن' : fmt(r.members) })]); })); }
    find.addEventListener('input', draw); draw();
    pane.replaceChildren(mk('div', { class: 'px-split' }, [mk('div', { class: 'panel' }, [mk('h2', { text: '🎭 الرتب' }), find, list]), ed]));
    function load(id) { loading(ed); op('roleGet', { id: id }).then(function (r) { if (pick.role === id) form(r); }).catch(function (e) { ed.replaceChildren(empty(e.message)); }); }
    function form(r) {
      var set = {}, meta = {}, bar = saveBar(function () { return op('roleSave', Object.assign({ id: r.id, set: set }, meta)).then(function () { toast('✅ انحفظت الرتبة'); load(r.id); }); }, function () { form(r); });
      function dirty() { bar.set(Object.keys(set).length + Object.keys(meta).length); }
      function m(k, v) { if (v === r[k]) delete meta[k]; else meta[k] = v; dirty(); }
      var kids = [mk('h2', {}, [mk('span', { text: r.name }), r.everyone ? null : mk('span', { class: 'px-acts' }, ['up', 'down'].map(function (d) { return mk('button', { class: 'ib', type: 'button', text: d === 'up' ? '⬆' : '⬇', 'aria-label': d === 'up' ? 'ارفع الرتبة' : 'نزّل الرتبة', on: { click: function (e) { busy(e.currentTarget, op('roleMove', { id: r.id, dir: d }).then(function () { toast('✅ تحركت الرتبة'); })); } } }); }))])];
      if (r.everyone) kids.push(mk('p', { class: 'px-note', text: 'هذي الصلاحيات تنطبق على كل الأعضاء في السيرفر.' }));
      else {
        var n = mk('input', { type: 'text', maxlength: 100, value: r.name, on: { input: function () { m('name', n.value.trim() || r.name); } } }), c = mk('input', { type: 'color', value: r.color, on: { input: function () { m('color', c.value); } } });
        var h = check('تظهر لحالها في قائمة الأعضاء', r.hoist), me = check('الكل يقدر يمنشنها', r.mentionable);
        h.input.addEventListener('change', function () { m('hoist', h.input.checked); }); me.input.addEventListener('change', function () { m('mentionable', me.input.checked); });
        kids.push(mk('div', { class: 'row' }, [field('الاسم', n), field('اللون', c)]), h.el, me.el);
      }
      PERMS.forEach(function (g) {
        kids.push(mk('div', { class: 'px-group' }, [mk('h3', { text: g[0] })].concat(g[1].map(function (p) {
          var on = r.perms.indexOf(p[0]) > -1, lock = (r.mine && r.mine.indexOf(p[0]) < 0) || (r.everyone && p[4] && !on);
          var b = mk('button', { class: 'sw', type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': p[1], disabled: lock, title: lock ? 'ما تقدر تعطي هذي الصلاحية' : null, on: { click: function () { var v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); if (v === on) delete set[p[0]]; else set[p[0]] = v; dirty(); } } });
          return mk('div', { class: 'px-perm' + (p[0] === 'Administrator' ? ' warn' : '') }, [mk('div', {}, [mk('b', { text: p[1] }), p[2] ? mk('small', { text: p[2] }) : null]), b]);
        }))));
      });
      kids.push(bar.el); ed.replaceChildren.apply(ed, kids);
    }
    if (pick.role && all.some(function (r) { return r.id === pick.role && r.editable; })) load(pick.role);
  }
  function permRooms(pane) {
    var ed = mk('div', { class: 'panel' }, [empty('اختار روم أو قسم من القائمة')]), list = mk('div', { class: 'px-list' }), find = mk('input', { type: 'search', placeholder: 'دوّر روم…', 'aria-label': 'بحث الرومات' }), who = null;
    var all = SNAP.channels.loose.slice(); SNAP.channels.cats.forEach(function (c) { all.push({ id: c.id, name: c.name, type: 'category', private: c.private }); all = all.concat(c.channels); });
    function draw() { var v = find.value.trim().toLowerCase(); list.replaceChildren.apply(list, all.filter(function (c) { return c.name.toLowerCase().indexOf(v) > -1; }).map(function (c) { return mk('button', { class: 'px-item', type: 'button', 'aria-pressed': String(pick.ch === c.id), on: { click: function () { pick.ch = c.id; who = null; draw(); load(c.id); toEd(ed); } } }, [mk('span', { 'aria-hidden': 'true', text: ICON[c.type] || '#' }), mk('span', { text: c.name }), c.private ? mk('span', { class: 'pill', text: '🔒' }) : null]); })); }
    find.addEventListener('input', draw); draw();
    pane.replaceChildren(mk('div', { class: 'px-split' }, [mk('div', { class: 'panel' }, [mk('h2', { text: '📂 الرومات' }), find, list]), ed]));
    function load(id) { loading(ed); op('chGet', { id: id }).then(function (c) { if (pick.ch === id) form(c); }).catch(function (e) { ed.replaceChildren(empty(e.message)); }); }
    function form(c) {
      if (!c.list.some(function (o) { return o.id === SNAP.id; })) c.list.unshift({ id: SNAP.id, type: 'role', name: '@everyone', allow: [], deny: [] });
      if (!who || !c.list.some(function (o) { return o.id === who; })) who = c.list[0].id;
      var o = c.list.find(function (x) { return x.id === who; }), set = {};
      var bar = saveBar(function () { return op('chPerm', { id: c.id, target: o.id, type: o.type, set: set }).then(function () { toast('✅ انحفظت صلاحيات الروم'); load(c.id); }); }, function () { form(c); });
      var add = mk('select', { 'aria-label': 'ضيف رتبة للروم', on: { change: function () { var r = roleBy(add.value); if (!r) return; c.list.push({ id: r.id, type: 'role', name: r.name, allow: [], deny: [] }); who = r.id; form(c); } } }, [mk('option', { value: '', text: '+ ضيف رتبة' })].concat(roles().filter(function (r) { return !c.list.some(function (x) { return x.id === r.id; }); }).map(function (r) { return mk('option', { value: r.id, text: r.name }); })));
      var kids = [mk('h2', {}, [mk('span', { text: c.name }), c.synced === null ? null : c.synced ? mk('span', { class: 'pill', text: 'نفس صلاحيات القسم' }) : mk('button', { class: 'btn sm', type: 'button', text: '🔄 زامن مع القسم', on: { click: function (e) { var b = e.currentTarget; ask('بتصير صلاحيات الروم نفس القسم، والصلاحيات الخاصة فيه تنمسح.', 'زامن').then(function (y) { if (y) busy(b, op('chSync', { id: c.id }).then(function () { toast('✅ تزامن'); load(c.id); })); }); } } })]),
        mk('p', { class: 'hint', text: 'اختار مين، وبعدها حدد: ✓ مسموح • – حسب رتبته • ✕ ممنوع' }),
        mk('div', { class: 'px-chips' }, c.list.map(function (x) { return mk('button', { class: 'px-chip pick', type: 'button', 'aria-pressed': String(x.id === who), text: (x.type === 'member' ? '👤 ' : '') + x.name, on: { click: function () { who = x.id; form(c); } } }); }).concat([add]))];
      PERMS.forEach(function (g) {
        var ps = g[1].filter(function (p) { return p[3]; }); if (!ps.length) return;
        kids.push(mk('div', { class: 'px-group' }, [mk('h3', { text: g[0] })].concat(ps.map(function (p) {
          var was = o.allow.indexOf(p[0]) > -1 ? 'allow' : o.deny.indexOf(p[0]) > -1 ? 'deny' : 'none', tri = mk('div', { class: 'tri', role: 'group', 'aria-label': p[1] });
          [['allow', '✓', 'مسموح'], ['none', '–', 'حسب الرتبة'], ['deny', '✕', 'ممنوع']].forEach(function (v) { tri.append(mk('button', { type: 'button', 'data-v': v[0], 'aria-pressed': String(was === v[0]), 'aria-label': v[2], title: v[2], text: v[1], on: { click: function (e) { Array.prototype.forEach.call(tri.children, function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); if (v[0] === was) delete set[p[0]]; else set[p[0]] = v[0]; bar.set(Object.keys(set).length); } } })); });
          return mk('div', { class: 'px-perm' }, [mk('div', {}, [mk('b', { text: p[1] })]), tri]);
        }))));
      });
      if (o.id !== SNAP.id) kids.push(mk('div', { class: 'btn-row' }, [mk('button', { class: 'btn danger sm', type: 'button', text: 'شيل «' + o.name + '» من الروم', on: { click: function (e) { busy(e.currentTarget, op('chPermDel', { id: c.id, target: o.id }).then(function () { who = null; toast('🗑️ انشالت'); load(c.id); })); } } })]));
      kids.push(bar.el); ed.replaceChildren.apply(ed, kids);
    }
    if (pick.ch && all.some(function (c) { return c.id === pick.ch; })) load(pick.ch);
  }
  page('perms', '🔐', 'الصلاحيات', 'تحكم بصلاحيات كل رتبة، ومين يقدر يسوي وش في كل روم.', function (b) { tabs(b, [['🎭 صلاحيات الرتب', permRoles], ['📂 صلاحيات الرومات', permRooms]]); });

  // ===== 🛠️ إدارة الرومات =====
  page('rooms', '🛠️', 'إدارة الرومات', 'اقفل، اخفِ، انسخ، رتّب، وسوّ أو احذف رومات كثيرة دفعة وحدة.', function (box) {
    var sel = {}, bar = mk('div', { class: 'px-save', hidden: true }), cnt = mk('span'), del = mk('button', { class: 'btn danger sm', type: 'button', text: '🗑️ احذف المختار' });
    bar.append(cnt, del);
    del.addEventListener('click', function () { var ids = Object.keys(sel); ask('بتنحذف ' + ids.length + ' روم مع كل رسائلها، وما ترجع: ' + ids.map(function (i) { return sel[i]; }).join('، '), 'احذفها').then(function (y) { if (y) busy(del, op('chBulkDel', { ids: ids }).then(function (r) { toast('🗑️ انحذف ' + r.n + ' روم'); reload(); })); }); });
    function reload() { setTimeout(function () { if (!q('section[data-page=rooms]').hidden) PAGES.rooms(); }, 3500); }
    function act(c, a, icon, label, more) { return mk('button', { class: 'ib', type: 'button', text: icon, title: label, 'aria-label': label + ' — ' + c.name, on: { click: function (e) { var v; if (a === 'limit') { v = prompt('كم أقصى عدد في الروم؟ (0 = بدون حد)', '0'); if (v === null) return; } busy(e.currentTarget, op('chQuick', { id: c.id, act: a, value: v }).then(function () { toast('✅ ' + label); if (more) reload(); })); } } }); }
    function line(c, cat) {
      var v = c.type === 'voice' || c.type === 'stage', cb = cat ? null : mk('input', { type: 'checkbox', 'aria-label': 'اختار ' + c.name, on: { change: function () { if (cb.checked) sel[c.id] = c.name; else delete sel[c.id]; var n = Object.keys(sel).length; if (n > 20) { cb.checked = false; delete sel[c.id]; return toast('أقصى شي 20 روم بالمرة', true); } bar.hidden = !n; cnt.textContent = 'اخترت ' + n + ' روم'; } } });
      return mk('div', { class: 'px-room' + (cat ? ' cat' : '') }, [cb, mk('span', { 'aria-hidden': 'true', text: cat ? '📁' : ICON[c.type] || '#' }), mk('span', { class: 'nm', text: c.name }), c.private ? mk('span', { class: 'pill', text: '🔒 مخفي' }) : null,
        mk('div', { class: 'px-acts' }, [act(c, 'up', '⬆', 'ارفعه', 1), act(c, 'down', '⬇', 'نزّله', 1), cat ? null : act(c, 'lock', '🔒', v ? 'اقفل الدخول' : 'اقفل الكتابة'), cat ? null : act(c, 'unlock', '🔓', v ? 'افتح الدخول' : 'افتح الكتابة'), act(c, 'hide', '🙈', 'اخفه عن الكل', 1), act(c, 'show', '👁️', 'اظهره للكل', 1), cat ? null : act(c, 'clone', '📄', 'انسخه', 1), v ? act(c, 'limit', '👥', 'حدد العدد') : null, cat || v ? null : act(c, 'nsfw', '🔞', 'بدّل تقييد العمر')])]);
    }
    var rows = mk('div', { class: 'px-rooms' }, SNAP.channels.loose.map(function (c) { return line(c); })); SNAP.channels.cats.forEach(function (k) { rows.append(line(k, true)); k.channels.forEach(function (c) { rows.append(line(c)); }); });
    var names = mk('textarea', { rows: 5, placeholder: 'روم في كل سطر\n💬・سوالف\n🎮・قيمنق' }), type = mk('select', {}, [mk('option', { value: 'text', text: '💬 كتابي' }), mk('option', { value: 'voice', text: '🔊 صوتي' })]), par = mk('select', {}, [mk('option', { value: '', text: '— بدون قسم —' })].concat(SNAP.channels.cats.map(function (c) { return mk('option', { value: c.id, text: c.name }); }))), acc = mk('select', {}, [mk('option', { value: 'rw', text: '👥 الكل يكتب' }), mk('option', { value: 'read', text: '👀 قراءة بس' }), mk('option', { value: 'staff', text: '🔒 الإدارة' })]), add = mk('button', { class: 'btn primary', text: 'سوّ الرومات' });
    var f = mk('form', { class: 'panel' }, [mk('h2', { text: '➕ رومات كثيرة دفعة وحدة' }), field('الأسماء (حتى 20)', names), mk('div', { class: 'row' }, [field('النوع', type), field('داخل قسم', par), field('مين يكتب', acc)]), mk('div', { class: 'btn-row' }, [add])]);
    f.addEventListener('submit', function (e) { e.preventDefault(); busy(add, op('chBulkAdd', { names: names.value.split('\n'), type: type.value, parentId: par.value, access: acc.value }).then(function (r) { toast('✅ انسوى ' + r.n + ' روم'); names.value = ''; reload(); })); });
    box.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '📂 كل الرومات' }), rows, bar]), f);
  });

  // ===== 👤 الأعضاء =====
  function membersTab(pane) {
    var find = mk('input', { type: 'search', placeholder: 'الاسم أو اليوزر أو الـ ID' }), rf = mk('select', {}, [mk('option', { value: '', text: 'كل الرتب' })].concat(roles().map(function (r) { return mk('option', { value: r.id, text: r.name }); }))), out = mk('div'), sb = mk('button', { class: 'btn primary', text: '🔎 دوّر' });
    var f = mk('form', { class: 'panel' }, [mk('div', { class: 'row' }, [field('دوّر عضو', find), field('رتبته', rf)]), mk('div', { class: 'btn-row' }, [sb])]);
    function load() { loading(out); return op('members', { q: find.value, roleId: rf.value }).then(function (r) { out.replaceChildren.apply(out, [mk('p', { class: 'hint', text: fmt(r.total) + ' عضو' + (r.total > 40 ? ' — يطلع أول 40، حدد البحث أكثر' : '') })].concat(r.list.length ? r.list.map(card) : [empty('ما لقيت أحد')])); }).catch(function (e) { out.replaceChildren(empty(e.message)); }); }
    f.addEventListener('submit', function (e) { e.preventDefault(); busy(sb, load()); });
    function card(k) {
      var form = mk('div', { class: 'px-form', hidden: true }), chips = mk('div', { class: 'px-chips' }), el = mk('div', { class: 'px-mem' });
      function drawRoles() {
        var add = mk('select', { 'aria-label': 'عطه رتبة', on: { change: function () { var id = add.value; if (!id) return; add.disabled = true; op('memberRole', { id: k.id, roleId: id, on: true }).then(function () { k.roles.push(id); toast('✅ أخذ الرتبة'); }).catch(bad).finally(drawRoles); } } }, [mk('option', { value: '', text: '+ عطه رتبة' })].concat(roles().filter(function (r) { return r.editable && k.roles.indexOf(r.id) < 0; }).map(function (r) { return mk('option', { value: r.id, text: r.name }); })));
        chips.replaceChildren.apply(chips, k.roles.map(function (id) { var r = roleBy(id); if (!r) return ''; return mk('span', { class: 'px-chip' }, [dot(r.color), r.name, r.editable ? mk('button', { type: 'button', text: '✕', 'aria-label': 'شيل رتبة ' + r.name, on: { click: function (e) { busy(e.currentTarget, op('memberRole', { id: k.id, roleId: id, on: false }).then(function () { k.roles = k.roles.filter(function (x) { return x !== id; }); toast('➖ انشالت'); drawRoles(); })); } } }) : null]); }).concat([add]));
      }
      function open(kind) {
        var why = mk('input', { type: 'text', maxlength: 300, placeholder: 'اختياري' }), kids = [], b = mk('button', { class: 'btn sm ' + (kind === 'memberNick' ? 'primary' : 'danger'), type: 'button', text: { timeout: 'عطه تايم أوت', kick: 'اطرده', ban: 'بنده', memberNick: 'احفظ اللقب' }[kind] }), data = function () { return { id: k.id, reason: why.value }; };
        if (kind === 'memberNick') { var n = mk('input', { type: 'text', maxlength: 32, value: k.nick }); kids.push(field('اللقب (فاضي = يرجع اسمه)', n)); data = function () { return { id: k.id, nick: n.value }; }; }
        else {
          if (kind === 'timeout') { var m = mk('select', {}, [[1, 'دقيقة'], [10, '10 دقايق'], [60, 'ساعة'], [1440, 'يوم'], [10080, 'أسبوع'], [40320, '28 يوم']].map(function (x) { return mk('option', { value: x[0], text: x[1] }); })); m.value = '10'; kids.push(field('المدة', m)); data = function () { return { id: k.id, minutes: m.value, reason: why.value }; }; }
          if (kind === 'ban') { var c = check('امسح رسائله آخر يوم'); kids.push(c.el); data = function () { return { id: k.id, reason: why.value, clean: c.input.checked }; }; }
          kids.push(field('السبب', why));
        }
        b.addEventListener('click', function () { busy(b, op(kind, data()).then(function () { toast('✅ تم'); form.hidden = true; if (kind === 'kick' || kind === 'ban') el.remove(); else load(); })); });
        form.replaceChildren.apply(form, kids.concat([mk('div', { class: 'btn-row' }, [b, mk('button', { class: 'btn ghost sm', type: 'button', text: 'إلغاء', on: { click: function () { form.hidden = true; } } })])])); form.hidden = false; var i = q('input,select', form); if (i) i.focus();
      }
      function ib(t, l, fn, cls) { return mk('button', { class: 'ib' + (cls ? ' ' + cls : ''), type: 'button', text: t, title: l, 'aria-label': l + ' — ' + k.name, on: { click: fn } }); }
      el.append(mk('div', { class: 'hd' }, [mk('img', { src: k.avatar, alt: '', loading: 'lazy' }), mk('div', { class: 'nm' }, [mk('b', { text: k.name + (k.owner ? ' 👑' : '') + (k.bot ? ' 🤖' : '') }), mk('small', { text: '@' + k.tag + ' • دخل ' + date(k.joined).split('،')[0].split(',')[0] + (k.muted ? ' • 🔇 تايم أوت لين ' + date(k.muted) : '') })]),
        k.owner ? null : mk('div', { class: 'px-acts' }, [ib('✏️', 'غيّر لقبه', function () { open('memberNick'); }), k.muted ? ib('🔊', 'فك التايم أوت', function (e) { busy(e.currentTarget, op('timeout', { id: k.id, minutes: 0 }).then(function () { toast('🔊 انفك'); load(); })); }) : ib('🔇', 'تايم أوت', function () { open('timeout'); }), ib('👢', 'طرد', function () { open('kick'); }, 'bad'), ib('🔨', 'باند', function () { open('ban'); }, 'bad')])]), chips, form);
      drawRoles(); return el;
    }
    pane.replaceChildren(f, out); load();
  }
  function bansTab(pane) {
    loading(pane);
    op('bans').then(function (r) { pane.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '🔨 المبندين' }), r.list.length ? mk('ul', { class: 'list' }, r.list.map(function (k) { var li = mk('li', {}, [mk('img', { src: k.avatar, alt: '' }), mk('span', { text: k.name + (k.reason ? ' — ' + k.reason : '') }), mk('button', { class: 'btn sm', type: 'button', text: 'فك الباند', on: { click: function (e) { busy(e.currentTarget, op('unban', { id: k.id }).then(function () { li.remove(); toast('🔓 انفك الباند'); })); } } })]); return li; })) : empty('ما فيه أحد مبند 🎉')])); }).catch(function (e) { pane.replaceChildren(empty(e.message)); });
  }
  page('members', '👤', 'الأعضاء', 'دوّر أي عضو، عطه رتبة أو شيلها، وعاقبه لو لزم.', function (b) { tabs(b, [['👥 الأعضاء', membersTab], ['🔨 المبندين', bansTab]]); });

  // ===== 🛡️ الإشراف =====
  function pickRoles(ids) {
    var on = {}; (ids || []).forEach(function (i) { on[i] = 1; }); var rs = roles().filter(function (r) { return r.editable && !r.admin; });
    return { el: mk('div', { class: 'px-chips' }, rs.length ? rs.map(function (r) { return mk('button', { class: 'px-chip pick', type: 'button', 'aria-pressed': String(!!on[r.id]), on: { click: function (e) { if (on[r.id]) delete on[r.id]; else on[r.id] = 1; e.currentTarget.setAttribute('aria-pressed', String(!!on[r.id])); } } }, [dot(r.color), r.name]); }) : [empty('ما فيه رتب يقدر البوت يعطيها')]), get: function () { return Object.keys(on); } };
  }
  function modTab(pane) {
    loading(pane);
    op('load').then(function (x) {
      var w = mk('textarea', { rows: 5, placeholder: 'كلمة في كل سطر', value: x.words.list.join('\n') }), wa = mk('select', {}, [mk('option', { value: 'delete', text: '🗑️ يحذف الرسالة' }), mk('option', { value: 'timeout', text: '🔇 يحذف + تايم أوت 5 دقايق' })]), wb = mk('button', { class: 'btn primary', text: 'احفظ الكلمات' }); wa.value = x.words.action;
      var wf = mk('form', { class: 'panel' }, [mk('h2', { text: '🤬 كلمات ممنوعة' }), field('الكلمات (حتى 100)', w, 'تنمسك الكلمة كاملة بس، والإدارة ما تنطبق عليها.'), field('وش يسوي البوت', wa), mk('div', { class: 'btn-row' }, [wb])]);
      wf.addEventListener('submit', function (e) { e.preventDefault(); busy(wb, op('words', { list: w.value.split('\n'), action: wa.value }).then(function (r) { toast('✅ انحفظت ' + r.n + ' كلمة'); })); });
      var pc = chSel(['text', 'announcement'], 'الروم'), pn = mk('input', { type: 'number', min: 1, max: 100, value: 20 }), pu = mk('input', { type: 'text', dir: 'ltr', inputmode: 'numeric', placeholder: 'اختياري' }), pb = mk('button', { class: 'btn danger', text: '🧹 امسح' });
      var pf = mk('form', { class: 'panel' }, [mk('h2', { text: '🧹 مسح رسائل' }), field('الروم', pc), mk('div', { class: 'row' }, [field('كم رسالة (حتى 100)', pn), field('من شخص معيّن (ID)', pu)]), mk('p', { class: 'hint', text: 'الرسائل المثبتة ما تنمسح، وديسكورد ما يسمح بمسح أقدم من 14 يوم.' }), mk('div', { class: 'btn-row' }, [pb])]);
      pf.addEventListener('submit', function (e) { e.preventDefault(); ask('بتنمسح لين ' + pn.value + ' رسالة من ' + pc.selectedOptions[0].textContent + '، وما ترجع.', 'امسحها').then(function (y) { if (y) busy(pb, op('purge', { channelId: pc.value, count: pn.value, userId: pu.value }).then(function (r) { toast('🧹 انمسح ' + r.n + (r.old ? ' (و ' + r.old + ' أقدم من 14 يوم)' : '')); })); }); });
      var ar = pickRoles(x.autoroles), ab = mk('button', { class: 'btn primary', type: 'button', text: 'احفظ', on: { click: function () { busy(ab, op('autorole', { ids: ar.get() }).then(function (r) { toast('✅ ' + r.n + ' رتبة تنعطى تلقائياً'); })); } } });
      var lb = mk('button', { class: 'btn ' + (x.locked ? 'primary' : 'danger'), type: 'button', text: x.locked ? '🔓 افتح السيرفر' : '🔒 اقفل كل الرومات', on: { click: function () { ask(x.locked ? 'بترجع الكتابة لكل الرومات.' : 'محد بيقدر يكتب في الرومات العامة لين تفتحها.', x.locked ? 'افتحه' : 'اقفله').then(function (y) { if (y) busy(lb, op('lockdown', { on: !x.locked }).then(function () { toast(x.locked ? '🔓 انفتح' : '🔒 انقفل'); modTab(pane); })); }); } } });
      pane.replaceChildren(mk('div', { class: 'px-2' }, [wf, pf, mk('div', { class: 'panel' }, [mk('h2', { text: '🎭 رتبة تلقائية' }), mk('p', { class: 'hint', text: 'أي عضو جديد ياخذها أول ما يدخل (حتى 5، وبدون رتب إدارية).' }), ar.el, mk('div', { class: 'btn-row' }, [ab])]), mk('div', { class: 'panel' }, [mk('h2', { text: '🚨 قفل الطوارئ' }), mk('p', { text: x.locked ? 'السيرفر مقفل الحين.' : 'لو صار هجوم أو سبام، اقفل الكتابة بضغطة.' }), mk('div', { class: 'btn-row' }, [lb])])]));
    }).catch(function (e) { pane.replaceChildren(empty(e.message)); });
  }
  function logTab(pane) {
    loading(pane);
    op('log').then(function (r) { pane.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '📜 آخر 50 تعديل' }), r.list.length ? mk('div', { class: 'px-log' }, r.list.map(function (e) { return mk('div', {}, [mk('time', { text: date(e.at) }), mk('span', {}, [mk('b', { text: e.who }), ' ' + e.act + (e.what ? ' «' + e.what + '»' : ''), e.reason ? mk('span', { class: 'hint', text: ' — ' + e.reason }) : null])]); })) : empty('السجل فاضي')])); }).catch(function (e) { pane.replaceChildren(empty(e.message)); });
  }
  page('mod', '🛡️', 'الإشراف', 'كلمات ممنوعة، مسح رسائل، قفل السيرفر، وسجل مين سوى وش.', function (b) { tabs(b, [['🛡️ أدوات الإشراف', modTab], ['📜 سجل السيرفر', logTab]]); });

  // ===== 🧰 الأدوات =====
  function schedTab(pane) {
    loading(pane);
    op('load').then(function (x) {
      var box = mk('div'), save = mk('button', { class: 'btn primary', type: 'button', text: 'احفظ الجدولة' });
      function row(s) {
        s = s || { text: '', every: 60, on: true }; var c = chSel(['text', 'announcement'], 'الروم'), e = mk('select', {}, [[10, 'كل 10 دقايق'], [30, 'كل نص ساعة'], [60, 'كل ساعة'], [180, 'كل 3 ساعات'], [360, 'كل 6 ساعات'], [720, 'كل 12 ساعة'], [1440, 'كل يوم'], [10080, 'كل أسبوع']].map(function (k) { return mk('option', { value: k[0], text: k[1] }); })), t = mk('textarea', { maxlength: 1800, rows: 3, value: s.text }), o = check('شغّالة', s.on); if (s.channelId) c.value = s.channelId; e.value = String(s.every);
        var el = mk('div', { class: 'px-sched' }, [mk('div', { class: 'row' }, [field('الروم', c), field('كل كم', e)]), field('الرسالة', t), o.el, s.next && s.on ? mk('p', { class: 'hint', text: 'الجاية: ' + date(s.next) }) : null, mk('button', { class: 'btn danger sm', type: 'button', text: 'شيلها', on: { click: function () { el.remove(); } } })]);
        el.get = function () { return { id: s.id, channelId: c.value, every: e.value, text: t.value, on: o.input.checked }; }; return el;
      }
      x.schedules.forEach(function (s) { box.append(row(s)); });
      save.addEventListener('click', function () { busy(save, op('schedules', { list: Array.prototype.map.call(box.children, function (k) { return k.get(); }) }).then(function (r) { toast('✅ انحفظت ' + r.n + ' رسالة مجدولة'); schedTab(pane); })); });
      pane.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '⏰ رسائل مجدولة' }), mk('p', { class: 'hint', text: 'رسالة تتكرر لحالها في الروم (حتى 10). المنشن فيها ما يرسل إشعار.' }), box, mk('div', { class: 'btn-row' }, [mk('button', { class: 'btn', type: 'button', text: '+ رسالة', on: { click: function () { if (box.children.length >= 10) return toast('أقصى شي 10', true); box.append(row()); } } }), save])]));
    }).catch(function (e) { pane.replaceChildren(empty(e.message)); });
  }
  function postTab(pane) {
    var c = chSel(['text', 'announcement'], 'الروم'), t = mk('input', { type: 'text', maxlength: 256, placeholder: '🎭 اختار رتبتك' }), d = mk('textarea', { maxlength: 2000, rows: 3 }), rs = pickRoles(), b = mk('button', { class: 'btn primary', text: 'انشر اللوحة' });
    var f = mk('form', { class: 'panel' }, [mk('h2', { text: '🎛️ لوحة رتب بالأزرار' }), field('الروم', c), field('العنوان', t), field('الوصف', d), mk('p', { class: 'hint', text: 'اختار الرتب (حتى 20) — العضو يضغط الزر ياخذها، ويضغطه مرة ثانية تنشال.' }), rs.el, mk('div', { class: 'btn-row' }, [b])]);
    f.addEventListener('submit', function (e) { e.preventDefault(); busy(b, op('rolePanel', { channelId: c.value, title: t.value, desc: d.value, roles: rs.get() }).then(function () { toast('✅ انتشرت اللوحة'); })); });
    var pc = chSel(['text', 'announcement'], 'الروم'), pq = mk('input', { type: 'text', maxlength: 300, required: true }), pa = mk('textarea', { rows: 4, placeholder: 'خيار في كل سطر' }), ph = mk('select', {}, [[1, 'ساعة'], [8, '8 ساعات'], [24, 'يوم'], [72, '3 أيام'], [168, 'أسبوع']].map(function (k) { return mk('option', { value: k[0], text: k[1] }); })), pm = check('يقدر يختار أكثر من خيار'), pb = mk('button', { class: 'btn primary', text: 'انشر التصويت' }); ph.value = '24';
    var p = mk('form', { class: 'panel' }, [mk('h2', { text: '📊 تصويت' }), field('الروم', pc), field('السؤال', pq), field('الخيارات (2 - 10)', pa), field('المدة', ph), pm.el, mk('div', { class: 'btn-row' }, [pb])]);
    p.addEventListener('submit', function (e) { e.preventDefault(); busy(pb, op('poll', { channelId: pc.value, question: pq.value, answers: pa.value.split('\n'), hours: ph.value, multi: pm.input.checked }).then(function () { toast('✅ انتشر التصويت'); p.reset(); ph.value = '24'; })); });
    pane.replaceChildren(mk('div', { class: 'px-2' }, [f, p]));
  }
  function invTab(pane) {
    var c = chSel(['text', 'announcement', 'voice'], 'الروم'), h = mk('select', {}, [[0, 'ما تنتهي'], [1, 'ساعة'], [24, 'يوم'], [168, 'أسبوع']].map(function (k) { return mk('option', { value: k[0], text: k[1] }); })), u = mk('input', { type: 'number', min: 0, max: 100, value: 0 }), b = mk('button', { class: 'btn primary', text: 'سوّ رابط' }), out = mk('div');
    var f = mk('form', { class: 'panel' }, [mk('h2', { text: '📨 رابط دعوة جديد' }), mk('div', { class: 'row' }, [field('الروم', c), field('ينتهي بعد', h), field('كم مرة ينستخدم (0 = مفتوح)', u)]), mk('div', { class: 'btn-row' }, [b])]);
    f.addEventListener('submit', function (e) { e.preventDefault(); busy(b, op('inviteMake', { channelId: c.value, hours: h.value, uses: u.value }).then(function (r) { if (navigator.clipboard) navigator.clipboard.writeText(r.url).catch(function () {}); toast('✅ ' + r.url); load(); })); });
    function load() { loading(out); op('invites').then(function (r) { out.replaceChildren(mk('h2', { text: '🔗 الروابط الحالية' }), r.list.length ? mk('ul', { class: 'list' }, r.list.map(function (k) { var li = mk('li', {}, [mk('span', { class: 'px-code', text: k.code }), mk('span', { class: 'hint', text: k.by + ' • #' + k.ch + (k.exp ? ' • تنتهي ' + date(k.exp) : '') }), mk('span', { class: 'n', text: fmt(k.uses) + (k.max ? ' / ' + k.max : '') + ' دخول' }), mk('button', { class: 'btn danger sm', type: 'button', text: 'احذف', 'aria-label': 'احذف ' + k.code, on: { click: function (e) { var x = e.currentTarget; ask('الرابط ' + k.code + ' بيوقف وما يرجع.', 'احذفه').then(function (y) { if (y) busy(x, op('inviteDel', { code: k.code }).then(function () { li.remove(); toast('🗑️ انحذف'); })); }); } } })]); return li; })) : empty('ما فيه روابط')); }).catch(function (e) { out.replaceChildren(empty(e.message)); }); }
    pane.replaceChildren(f, mk('div', { class: 'panel' }, [out])); load();
  }
  function bakTab(pane) {
    loading(pane);
    op('load').then(function (x) {
      var b = mk('button', { class: 'btn primary', type: 'button', text: '💾 سوّ نسخة الحين', on: { click: function () { busy(b, op('backupMake').then(function () { toast('✅ انحفظت النسخة'); bakTab(pane); })); } } });
      pane.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '💾 نسخة من هيكل السيرفر' }), mk('p', { class: 'hint', text: 'تحفظ الرتب والرومات وصلاحياتها (آخر 3 نسخ). الاسترجاع يسوي الناقص بس وما يحذف شي — والرسائل ما تنحفظ.' }), mk('div', { class: 'btn-row' }, [b]),
        x.backups.length ? mk('ul', { class: 'list' }, x.backups.map(function (k) { return mk('li', {}, [mk('span', { text: date(k.at) + ' — ' + k.by }), mk('span', { class: 'n', text: k.roles + ' رتبة • ' + k.channels + ' روم' }), mk('button', { class: 'btn sm', type: 'button', text: 'استرجع', on: { click: function (e) { var z = e.currentTarget; ask('بيسوي البوت الرتب والرومات اللي كانت بالنسخة ومب موجودة الحين.', 'استرجع').then(function (y) { if (y) busy(z, op('backupBack', { id: k.id }).then(function (r) { toast('✅ رجع ' + r.roles + ' رتبة و ' + r.channels + ' روم' + (r.failed ? ' (فشل ' + r.failed + ')' : '')); })); }); } } }), mk('button', { class: 'btn danger sm', type: 'button', text: 'احذف', on: { click: function (e) { var z = e.currentTarget; ask('تحذف هذي النسخة؟ ما ترجع.', 'احذفها').then(function (y) { if (y) busy(z, op('backupDel', { id: k.id }).then(function () { bakTab(pane); })); }); } } })]); })) : empty('ما عندك نسخ للحين')]));
    }).catch(function (e) { pane.replaceChildren(empty(e.message)); });
  }
  page('tools', '🧰', 'الأدوات', 'رسائل مجدولة، لوحات رتب، تصويت، دعوات، ونسخ احتياطية.', function (b) { tabs(b, [['⏰ مجدولة', schedTab], ['🎛️ لوحات وتصويت', postTab], ['📨 الدعوات', invTab], ['💾 النسخ', bakTab]]); });

  // ===== 🏠 إعدادات السيرفر =====
  page('server', '🏠', 'إعدادات السيرفر', 'اسم السيرفر ومستوى التحقق والرومات الأساسية.', function (box) {
    loading(box);
    op('serverGet').then(function (s) {
      function opts(l, v) { var e = mk('select', {}, l.map(function (k) { return mk('option', { value: k[0], text: k[1] }); })); e.value = String(v); return e; }
      var n = mk('input', { type: 'text', minlength: 2, maxlength: 100, required: true, value: s.name }), v = opts([[0, 'بدون'], [1, 'منخفض — إيميل موثق'], [2, 'متوسط — حساب عمره 5 دقايق'], [3, 'عالي — عضو من 10 دقايق'], [4, 'أعلى شي — جوال موثق']], s.verify), nt = opts([[0, 'كل الرسائل'], [1, 'المنشن بس']], s.notif), a = chSel(['voice'], 'روم AFK', '— بدون —'), at = opts([[60, 'دقيقة'], [300, '5 دقايق'], [900, 'ربع ساعة'], [1800, 'نص ساعة'], [3600, 'ساعة']], s.afkTime), sy = chSel(['text'], 'روم النظام', '— بدون —'), b = mk('button', { class: 'btn primary', text: 'احفظ' }); a.value = s.afk; sy.value = s.system;
      var f = mk('form', { class: 'panel' }, [field('اسم السيرفر', n), mk('div', { class: 'row' }, [field('مستوى التحقق', v), field('الإشعارات الافتراضية', nt)]), mk('div', { class: 'row' }, [field('روم الـ AFK', a), field('ينقله بعد', at)]), field('روم رسائل النظام', sy, 'تنزل فيه رسائل ديسكورد مثل البوست.'), mk('div', { class: 'btn-row' }, [b])]);
      f.addEventListener('submit', function (e) { e.preventDefault(); busy(b, op('serverSave', { name: n.value, verify: v.value, notif: nt.value, afk: a.value, afkTime: at.value, system: sy.value }).then(function () { toast('✅ انحفظت الإعدادات'); })); });
      box.replaceChildren(f);
    }).catch(function (e) { box.replaceChildren(empty(e.message)); });
  });

  // البوت ينشر بيانات السيرفر لما نطلبها بس: نطلب تحديث عند فتح السيرفر وعند زر التحديث
  function refresh() { if (GID && auth.currentUser) op('refresh').catch(function () {}); }
  var lastG = null; setInterval(function () { if (GID !== lastG) { lastG = GID; pick = { role: null, ch: null }; if (GID) refresh(); } }, 700);
  q('#refresh').addEventListener('click', refresh);
  window.AQP = { page: page, op: op, mk: mk, field: field, check: check, empty: empty, loading: loading, tabs: tabs, busy: busy, ask: ask, toast: function (m, b) { toast(m, b); }, roles: roles, chSel: chSel, date: date };   // لملف الإدارة والرواتب
})();
