// صفحات إضافية للداش بورد: الأوامر (تشغيل/إيقاف) + تصميم الرومات (تعديل ومعاينة وتطبيق)
(function () {
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function mk(tag, attrs, kids) { var e = document.createElement(tag); attrs = attrs || {}; Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'class') e.className = attrs[k]; else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]); }); (kids || []).forEach(function (c) { if (c != null) e.append(c); }); return e; }

  // أمر للبوت مع مهلة أطول (التجهيز ياخذ وقت)
  function send(type, payload, wait) {
    return new Promise(function (ok, no) {
      if (!GID) return no(new Error('اختار سيرفر'));
      db.collection('commands').add({ uid: auth.currentUser.uid, gid: GID, type: type, payload: JSON.parse(JSON.stringify(payload || {})), status: 'pending', at: Date.now() }).then(function (ref) {
        var t = setTimeout(function () { un(); no(new Error('البوت ما رد — تأكد إنه شغّال')); }, wait || 25000);
        var un = ref.onSnapshot(function (s) { var d = s.data(); if (!d) return; if (d.status === 'done') { clearTimeout(t); un(); ok(d.result || {}); } else if (d.status === 'error') { clearTimeout(t); un(); no(new Error(d.error)); } });
      }).catch(no);
    });
  }

  // ===== الصفحات والقائمة =====
  var side = q('#side'), meBox = q('#side .me'), main = q('#main');
  function navBtn(page, icon, label) { var b = mk('button', { class: 'nav-btn', 'data-page': page }, [mk('span', { 'aria-hidden': 'true', text: icon }), ' ' + label]); side.insertBefore(b, meBox); return b; }
  var bCmds = navBtn('commands', '🤖', 'الأوامر'), bLay = navBtn('layout', '🏗️', 'تصميم الرومات');
  function head(title, sub) { return mk('div', { class: 'top' }, [mk('div', {}, [mk('button', { class: 'btn sm menu-btn', type: 'button', 'aria-label': 'القائمة', text: '☰' }), mk('h1', { text: title }), mk('p', { text: sub })])]); }
  var sCmds = mk('section', { 'data-page': 'commands', hidden: '' }), sLay = mk('section', { 'data-page': 'layout', hidden: '' });
  main.append(sCmds, sLay);
  [sCmds, sLay].forEach(function (s) { s.addEventListener('click', function (e) { if (e.target.closest('.menu-btn')) side.classList.toggle('open'); }); });
  function open(page) {
    qa('.nav-btn').forEach(function (b) { if (b.dataset.page === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    qa('main > section').forEach(function (s) { s.hidden = s.dataset.page !== page; });
    side.classList.remove('open'); scrollTo({ top: 0 });
    try { localStorage.setItem('aq_page', 'overview'); } catch (e) {}
    if (!SNAP) return toast('لسا ما وصلت بيانات السيرفر — ثواني…', true);
    if (page === 'commands') renderCmds(); else renderLayout();
  }
  bCmds.addEventListener('click', function () { open('commands'); });
  bLay.addEventListener('click', function () { open('layout'); });

  // ===== الأوامر =====
  var GROUPS = [
    ['⚙️ الإدارة والتجهيز', ['setup-server', 'dashboard', 'ticket-panel', 'close', 'welcome-set', 'security', 'lockdown', 'broadcast', 'say', 'poll', 'set-level']],
    ['🎈 العامة والترفيه', ['help', 'ping', 'avatar', 'user', 'server', 'roll', 'choose', 'ask', 'love', 'suggest']],
    ['📈 المستويات والدعوات', ['rank', 'top', 'invites', 'invites-top']],
    ['🎉 الفعاليات', ['event']]
  ];
  function renderCmds() {
    var list = SNAP.commands || [], byName = {}; list.forEach(function (c) { byName[c.name] = c; });
    var used = {}; GROUPS.forEach(function (g) { g[1].forEach(function (n) { used[n] = 1; }); });
    var other = list.filter(function (c) { return !used[c.name]; }).map(function (c) { return c.name; });
    var groups = GROUPS.concat(other.length ? [['🧩 أخرى', other]] : []);
    var on = list.filter(function (c) { return c.on; }).length;
    var form = mk('form', { class: 'panel', novalidate: '' });
    var counter = mk('span', { class: 'pill', text: on + ' / ' + list.length + ' شغّال' });
    form.append(mk('h2', {}, [mk('span', { text: '🤖 كل الأوامر' }), counter]));
    form.append(mk('p', { class: 'hint', text: 'كل الأوامر شغّالة افتراضياً. شيل الصح عن أي أمر وما يطلع في سيرفرك. (الأوامر المقفلة 🔒 أساسية وما تنطفي)' }));
    var tools = mk('div', { class: 'btn-row' }, [mk('button', { type: 'button', class: 'btn sm', 'data-all': '1', text: '✅ شغّل الكل' }), mk('button', { type: 'button', class: 'btn sm', 'data-all': '0', text: '⛔ طفّي الكل' })]);
    form.append(tools);
    groups.forEach(function (g) {
      var items = g[1].map(function (n) { return byName[n]; }).filter(Boolean); if (!items.length) return;
      form.append(mk('h2', { text: g[0], style: 'margin-top:22px' }));
      var grid = mk('div', { class: 'row' });
      items.forEach(function (c) {
        var cb = mk('input', { type: 'checkbox', 'data-cmd': c.name }); cb.checked = c.on || c.locked; cb.disabled = !!c.locked;
        grid.append(mk('label', { class: 'check', style: 'align-items:flex-start' }, [cb, mk('span', {}, [mk('b', { text: '/' + c.name, style: 'direction:ltr;display:inline-block' }), c.locked ? ' 🔒' : '', mk('span', { class: 'hint', text: c.desc || '', style: 'display:block;margin:0' })])]));
      });
      form.append(grid);
    });
    var save = mk('button', { class: 'btn primary', text: 'احفظ الأوامر' });
    form.append(mk('div', { class: 'btn-row' }, [save]));
    function count() { var n = qa('[data-cmd]', form).filter(function (x) { return x.checked; }).length; counter.textContent = n + ' / ' + list.length + ' شغّال'; }
    form.addEventListener('change', count);
    tools.addEventListener('click', function (e) { var b = e.target.closest('[data-all]'); if (!b) return; qa('[data-cmd]', form).forEach(function (x) { if (!x.disabled) x.checked = b.dataset.all === '1'; }); count(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); save.disabled = true;
      var off = qa('[data-cmd]', form).filter(function (x) { return !x.checked && !x.disabled; }).map(function (x) { return x.dataset.cmd; });
      send('setCommands', { disabled: off }).then(function (r) { toast('✅ انحفظت — ' + r.active + ' أمر شغّال في السيرفر'); }).catch(function (x) { toast(x.message, true); }).finally(function () { save.disabled = false; });
    });
    sCmds.replaceChildren(head('الأوامر', 'شغّل أو طفّي أي أمر لسيرفرك — التغيير يوصل الديسكورد خلال ثواني.'), form);
  }

  // ===== تصميم الرومات =====
  var L = null;
  var ACC = [['rw', '👥 الكل يكتب'], ['read', '👀 قراءة بس'], ['staff', '🔒 الإدارة']];
  function renderLayout() {
    L = JSON.parse(JSON.stringify(SNAP.layout || []));
    var wrap = mk('div', { class: 'grid-ed' });
    var ed = mk('div', { class: 'panel' }), pv = mk('div', { class: 'panel' }, [mk('h2', {}, [mk('span', { text: '👀 المعاينة' }), mk('span', { class: 'small muted', text: 'كذا بيطلع السيرفر' })]), mk('div', { class: 'dside', id: 'lyPrev' })]);
    wrap.append(ed, pv);
    var badge = SNAP.layoutCustom ? 'تصميمك المعدّل' : 'التصميم الافتراضي';
    sLay.replaceChildren(head('تصميم الرومات', 'هذا التصميم اللي يسويه /setup-server. عدّل الأسماء، احذف أو ضيف رومات وأقسام، وبعدها طبّقه على السيرفر. (' + badge + ')'), wrap);
    function draw() {
      ed.replaceChildren();
      ed.append(mk('h2', {}, [mk('span', { text: '🏗️ الأقسام والرومات' }), mk('span', { class: 'pill', text: L.length + ' قسم' })]));
      L.forEach(function (c, ci) {
        var box = mk('div', { style: 'border:2px solid #16161d;border-radius:14px;padding:12px;margin:12px 0;background:#faf6ef' });
        var name = mk('input', { type: 'text', value: c.cat, maxlength: '90', 'aria-label': 'اسم القسم' });
        name.addEventListener('input', function () { c.cat = name.value; prev(); });
        var staff = mk('input', { type: 'checkbox' }); staff.checked = !!c.staff; staff.addEventListener('change', function () { c.staff = staff.checked; prev(); });
        var del = mk('button', { type: 'button', class: 'btn danger sm', text: 'حذف القسم' }); del.addEventListener('click', function () { L.splice(ci, 1); draw(); });
        var up = mk('button', { type: 'button', class: 'btn sm', text: '↑', 'aria-label': 'لفوق' }); up.addEventListener('click', function () { if (ci > 0) { L.splice(ci - 1, 0, L.splice(ci, 1)[0]); draw(); } });
        box.append(mk('div', { style: 'display:flex;gap:8px;align-items:center' }, [mk('span', { text: '📁' }), name, up, del]));
        box.append(mk('label', { class: 'check' }, [staff, ' قسم مخفي (للإدارة بس)']));
        (c.ch || []).forEach(function (x, xi) {
          var row = mk('div', { style: 'display:grid;grid-template-columns:minmax(0,1fr) 110px 120px auto;gap:6px;margin:6px 0;align-items:center' });
          var n = mk('input', { type: 'text', value: x.name, maxlength: '90', 'aria-label': 'اسم الروم' }); n.addEventListener('input', function () { x.name = n.value; prev(); });
          var t = mk('select', { 'aria-label': 'النوع' }, [mk('option', { value: 'text', text: '💬 كتابي' }), mk('option', { value: 'voice', text: '🔊 صوتي' })]); t.value = x.type === 'voice' ? 'voice' : 'text'; t.addEventListener('change', function () { if (t.value === 'voice') x.type = 'voice'; else delete x.type; prev(); });
          var a = mk('select', { 'aria-label': 'الصلاحية' }, ACC.map(function (o) { return mk('option', { value: o[0], text: o[1] }); })); a.value = x.access || 'rw'; a.addEventListener('change', function () { x.access = a.value; prev(); });
          var d = mk('button', { type: 'button', class: 'btn danger sm', text: '✕', 'aria-label': 'حذف الروم' }); d.addEventListener('click', function () { c.ch.splice(xi, 1); draw(); });
          row.append(n, t, a, d); box.append(row);
        });
        var add = mk('button', { type: 'button', class: 'btn sm', text: '+ روم' }); add.addEventListener('click', function () { (c.ch = c.ch || []).push({ key: 'c_' + Math.random().toString(36).slice(2, 9), name: '💬・روم-جديد', access: 'rw' }); draw(); });
        box.append(add); ed.append(box);
      });
      var addCat = mk('button', { type: 'button', class: 'btn sm', text: '+ قسم جديد' }); addCat.addEventListener('click', function () { L.push({ cat: '📁 ・ قسم جديد', ch: [] }); draw(); });
      var save = mk('button', { type: 'button', class: 'btn primary', text: '💾 احفظ التصميم' });
      var apply = mk('button', { type: 'button', class: 'btn', text: '🚀 احفظ وطبّق على السيرفر' });
      var reset = mk('button', { type: 'button', class: 'btn danger', text: '↺ الافتراضي' });
      ed.append(mk('div', { class: 'btn-row' }, [addCat]), mk('div', { class: 'btn-row' }, [save, apply, reset]));
      ed.append(mk('p', { class: 'hint', text: 'الرومات الأساسية (الترحيب، القوانين، التكت…) تبقى مربوطة بأنظمة البوت حتى لو غيّرت اسمها. «طبّق» يسوي اللي ناقص ويعدّل الموجود — ما يحذف شي.' }));
      save.addEventListener('click', function () { save.disabled = true; send('saveLayout', { layout: L }).then(function () { toast('✅ انحفظ التصميم — بيتطبّق لما تسوي /setup-server أو «طبّق»'); }).catch(function (x) { toast(x.message, true); }).finally(function () { save.disabled = false; }); });
      apply.addEventListener('click', function () {
        confirmBox('بيسوي البوت الرومات والرتب حسب هذا التصميم في سيرفرك الحين. متأكد؟').then(function (yes) {
          if (!yes) return; apply.disabled = true; toast('⏳ جاري التطبيق… ممكن ياخذ دقيقة');
          send('saveLayout', { layout: L }).then(function () { return send('runSetup', {}, 180000); }).then(function () { toast('✅ تطبّق التصميم على السيرفر'); }).catch(function (x) { toast(x.message, true); }).finally(function () { apply.disabled = false; });
        });
      });
      reset.addEventListener('click', function () { confirmBox('ترجّع التصميم الافتراضي؟ (ما يحذف شي من السيرفر)').then(function (yes) { if (!yes) return; send('resetLayout', {}).then(function () { toast('↺ رجع الافتراضي'); setTimeout(function () { if (SNAP) renderLayout(); }, 2500); }).catch(function (x) { toast(x.message, true); }); }); });
      prev();
    }
    function prev() {
      var box = q('#lyPrev'); if (!box) return; box.replaceChildren(mk('div', { class: 'srv', text: (SNAP && SNAP.name) || 'السيرفر' }));
      L.forEach(function (c) {
        box.append(mk('div', { class: 'cat', text: '⌄ ' + (c.cat || '') + (c.staff ? ' 🔒' : '') }));
        (c.ch || []).forEach(function (x) { box.append(mk('div', { class: 'ch' }, [mk('span', { class: 'i', text: x.type === 'voice' ? '🔊' : '#' }), mk('span', { text: x.type === 'voice' ? x.name : String(x.name).replace(/\s+/g, '-').toLowerCase() }), x.access === 'staff' ? mk('span', { class: 'lock', text: '🔒' }) : null])); });
      });
    }
    draw();
  }
})();
