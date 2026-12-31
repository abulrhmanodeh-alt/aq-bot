// 👮 الإدارة والرواتب: متابعة تفاعل الإدارة، سجل أفعالها، ورواتبها (تنخصم من رصيد صاحب السيرفر)
(function () {
  'use strict';
  var A = window.AQP, mk = A.mk, op = A.op, field = A.field, fmt = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var PER = { day: 'كل يوم', week: 'كل جمعة', month: 'أول كل شهر' };
  function ago(t) { if (!t) return 'ما فيه'; var m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.floor(m / 60) + ' س' : 'قبل ' + Math.floor(m / 1440) + ' يوم'; }
  function dur(m) { return m < 60 ? m + ' د' : Math.floor(m / 60) + ' س ' + (m % 60 ? (m % 60) + ' د' : ''); }
  function svg(d) { var top = Math.max.apply(null, d.concat(1)), ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 112 30'); s.setAttribute('class', 'st-spark'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'رسائله آخر 14 يوم، أعلى يوم ' + top); d.forEach(function (n, i) { var h = n ? Math.max(3, Math.round(n / top * 28)) : 1.5, r = document.createElementNS(ns, 'rect'); r.setAttribute('x', i * 8 + 1); r.setAttribute('y', 30 - h); r.setAttribute('width', 6); r.setAttribute('height', h); r.setAttribute('rx', 1.5); if (!n) r.setAttribute('class', 'z'); s.append(r); }); return s; }
  function stat(k, v, s) { return mk('div', { class: 'st-n' }, [mk('small', { text: k }), mk('b', { text: v }), s ? mk('span', { text: s }) : null]); }
  function fail(pane) { return function (e) { pane.replaceChildren(A.empty(e.message)); }; }
  var logOf = '';

  function watch(pane) {
    A.loading(pane); op('staffView').then(function (r) {
      if (!r.rows.length) return pane.replaceChildren(A.empty('ما لقينا إدارة. حدد رتب الإدارة من تبويب «الرواتب».'));
      var quiet = r.rows.filter(function (x) { return !x.w[0] && !x.w[2]; }).length, sum = function (i) { return r.rows.reduce(function (s, x) { return s + x.w[i]; }, 0); };
      pane.replaceChildren(mk('div', { class: 'cards' }, [['الإدارة', fmt(r.rows.length), 'شخص'], ['رسائلهم', fmt(sum(0)), 'آخر 7 أيام'], ['أفعالهم', fmt(sum(2)), 'آخر 7 أيام'], ['بدون تفاعل', fmt(quiet), 'آخر 7 أيام']].map(function (c) { return mk('div', { class: 'card' }, [mk('div', { class: 'k', text: c[0] }), mk('div', { class: 'v', text: c[1] }), mk('div', { class: 's', text: c[2] })]); })),
        r.auto ? mk('p', { class: 'px-note', text: 'نعرض كل اللي عنده صلاحية إشراف. تقدر تحدد الرتب من تبويب «الرواتب». العدّ يبدأ من أول تشغيل للميزة.' }) : null,
        mk('div', { class: 'st-list' }, r.rows.map(function (x, i) {
          return mk('article', { class: 'st-row' + (!x.w[0] && !x.w[2] ? ' quiet' : '') }, [
            mk('div', { class: 'st-who' }, [mk('span', { class: 'st-rank', text: String(i + 1) }), mk('img', { src: x.av, alt: '', width: 44, height: 44, loading: 'lazy' }), mk('div', {}, [mk('b', { text: x.name }), mk('small', { text: (x.on ? '🟢 متصل' : '⚪ غير متصل') + (x.role ? ' • ' + x.role : '') })])]),
            mk('div', { class: 'st-chart' }, [svg(x.d), mk('small', { text: 'رسائله آخر 14 يوم' })]),
            mk('div', { class: 'st-nums' }, [stat('رسائل اليوم', fmt(x.t[0])), stat('هالأسبوع', fmt(x.w[0])), stat('فويس', dur(x.w[1]), 'بالأسبوع'), stat('أفعال', fmt(x.w[2]), 'بالأسبوع'), x.due == null ? null : stat('له الحين', fmt(x.due) + ' ⭐')]),
            mk('div', { class: 'st-last' }, [mk('span', {}, [mk('small', { text: 'آخر فعل: ' }), x.la ? x.lt + ' (' + ago(x.la) + ')' : 'ما سوى شي للحين']), mk('span', {}, [mk('small', { text: 'آخر رسالة: ' }), ago(x.lm)]), mk('button', { class: 'ib', type: 'button', text: 'سجل أفعاله', 'aria-label': 'سجل أفعال ' + x.name, on: { click: function () { logOf = x.id; TAB(1); } } })])]);
        })));
    }).catch(fail(pane));
  }

  function log(pane) {
    var box = mk('div', { class: 'px-log' }), sel = mk('select', { 'aria-label': 'اختار الإداري', on: { change: function () { logOf = sel.value; load(); } } }, [mk('option', { value: '', text: 'كل الإدارة' })]);
    pane.replaceChildren(mk('div', { class: 'panel' }, [mk('h2', { text: '📜 سجل أفعال الإدارة' }), mk('p', { class: 'hint', text: 'الباند والطرد والتايم والرتب والرومات والتذاكر وتعديلات الداش بورد. آخر 120 فعل.' }), sel, box]));
    op('staffView').then(function (r) { r.rows.forEach(function (x) { sel.append(mk('option', { value: x.id, text: x.name })); }); sel.value = logOf; }).catch(function () {});
    function load() { A.loading(box); op('staffLog', { id: logOf }).then(function (r) { box.replaceChildren.apply(box, r.list.length ? r.list.map(function (l) { return mk('div', {}, [mk('time', { text: A.date(l.at) }), mk('span', {}, [mk('b', { text: l.n + ' ' }), l.t])]); }) : [A.empty('ما فيه أفعال مسجلة للحين. أي فعل جديد يطلع هنا.')]); }).catch(fail(box)); }
    load();
  }

  function pay(pane) {
    A.loading(pane); op('payGet').then(function (r) {
      var c = r.cfg || { roles: [], channel: '', kind: 'msgs', period: 'week', per: 100, amount: 500, fixed: {}, min: 50, max: 0, cap: 20000, link: false }, on = !!(r.cfg && r.cfg.on), out = [];
      if (on) out.push(mk('div', { class: 'panel st-state' + (r.hold ? ' hold' : '') }, [mk('h2', { text: r.hold ? '⏸️ الرواتب معلّقة' : '✅ الرواتب شغالة' }), r.hold ? mk('p', { class: 'st-why', text: 'السبب: ' + r.hold + '. حقوق الإدارة محفوظة.' }) : null,
        mk('div', { class: 'st-nums' }, [stat('المستحق الحين', fmt(r.due) + ' ⭐'), stat('الصرف الجاي', A.date(r.next)), stat('انصرف هالشهر', fmt(r.spent) + ' ⭐', 'من ' + fmt(c.cap)), r.own ? stat('رصيدك', fmt(r.bal) + ' ⭐') : null, c.link ? stat('مع قيمة ستارد', '×' + r.mult) : null]),
        r.own ? mk('div', { class: 'btn-row' }, [act('💸 اصرف الحين', 'btn', 'تصرف ' + fmt(r.due) + ' ستارد من رصيدك للإدارة الحين؟', 'اصرف', 'payNow', function (x) { return '✅ انصرف ' + fmt(x.total) + ' ستارد لـ ' + x.n; }), act('⏹️ أوقف الرواتب', 'btn danger', 'توقف الرواتب؟ اللي ما انصرف للحين ما راح ينصرف.', 'أوقفها', 'payOff', function () { return 'توقفت الرواتب'; }), mk('a', { class: 'btn', href: 'staff.html', target: '_blank', rel: 'noopener', text: '💼 موقع الإدارة' })]) : null]));
      function act(label, cls, q, yes, name, done) { var b = mk('button', { class: cls, type: 'button', text: label, on: { click: function () { A.ask(q, yes).then(function (k) { if (k) A.busy(b, op(name).then(function (x) { A.toast(done(x)); pay(pane); })); }); } } }); return b; }
      if (!r.own) { out.push(A.empty('الرواتب يتحكم فيها مالك السيرفر بس، لأنها تنخصم من رصيده.')); return pane.replaceChildren.apply(pane, out.concat(hist(r))); }
      if (r.old && !on) out.push(mk('p', { class: 'px-note', text: '⚠️ AQ Studio عنده نظام «-راتب» في بوت aq. شغّل واحد منهم بس، عشان ما ينحسب الراتب مرتين.' }));
      out.push(form(r, c, on)); pane.replaceChildren.apply(pane, out.concat(hist(r)));
    }).catch(fail(pane));
    function hist(r) { return r.hist.length ? [mk('div', { class: 'panel' }, [mk('h2', { text: '🧾 آخر الرواتب' }), mk('div', { class: 'px-log' }, r.hist.map(function (h) { return mk('div', {}, [mk('time', { text: A.date(h.at) }), mk('span', {}, [mk('b', { text: h.nm }), ' استلم ' + fmt(h.n) + ' ستارد' + (h.msgs ? ' عن ' + fmt(h.msgs) + ' رسالة' : '')])]); }))])] : []; }
  }

  function form(r, c, on) {
    var S = { roles: c.roles.slice(), kind: c.kind, period: c.period, fixed: Object.assign({}, c.fixed) };
    function num(v, min, max) { return mk('input', { type: 'number', inputmode: 'numeric', min: min, max: max, value: v || '', on: { input: draw } }); }
    var per = num(c.per, 10, 10000), amount = num(c.amount, 1, 1e7), min = num(c.min, 1, 100000), max = num(c.max, 0, 1e8), cap = num(c.cap, 1, 1e9), ch = A.chSel(['text', 'announcement'], 'روم الإدارة', '— اختار الروم —'), link = A.check('الراتب يتغير مع قيمة ستارد (من النص إلى الضعف)', c.link), pin = mk('input', { type: 'password', autocomplete: 'off', maxlength: 32 });
    ch.value = c.channel; ch.required = true; max.placeholder = 'بدون حد';
    var chips = mk('div', { class: 'px-chips' }), money = mk('div'), sum = mk('p', { class: 'st-sum', 'aria-live': 'polite' }), pinBox = mk('div', { class: 'st-pin' }, [field('🔑 كلمة سر محفظتك', pin, 'تكتبها مرة وحدة، وبعدها الرواتب تنخصم لحالها. ما تنطلب منك مرة ثانية إلا إذا رفعت الحد الشهري أو غيّرت الكلمة.')]), go = mk('button', { class: 'btn primary', text: on ? 'احفظ التعديل' : 'فعّل الرواتب' });
    function seg(name, label, opts, key) { return mk('fieldset', { class: 'st-seg' }, [mk('legend', { text: label })].concat(opts.map(function (o) { return mk('label', {}, [mk('input', { type: 'radio', name: name, value: o[0], checked: S[key] === o[0], on: { change: function () { S[key] = o[0]; draw(true); } } }), mk('span', {}, [mk('b', { text: o[1] }), mk('small', { text: o[2] })])]); }))); }
    function fixedIn(id) { var x = A.roles().find(function (k) { return k.id === id; }), i = mk('input', { type: 'number', inputmode: 'numeric', min: 0, max: 1e7, value: S.fixed[id] || '', placeholder: '0', on: { input: function () { S.fixed[id] = Number(i.value) || 0; draw(); } } }); return field('راتب ' + (x ? x.name : 'رتبة'), i); }
    function draw(full) {
      if (full !== undefined && full === true) {
        chips.replaceChildren.apply(chips, A.roles().filter(function (x) { return !x.managed; }).map(function (x) { return mk('button', { class: 'px-chip pick', type: 'button', 'aria-pressed': String(S.roles.indexOf(x.id) > -1), text: x.name, on: { click: function () { var k = S.roles.indexOf(x.id); if (k > -1) S.roles.splice(k, 1); else if (S.roles.length < 10) S.roles.push(x.id); draw(true); } } }); }));
        if (S.kind === 'msgs') money.replaceChildren(mk('div', { class: 'row' }, [field('كل كم رسالة؟', per), field('كم ستارد؟', amount)]));
        else money.replaceChildren(S.roles.length ? mk('div', { class: 'row' }, S.roles.map(fixedIn)) : mk('p', { class: 'hint', text: 'اختار الرتب فوق عشان تحدد راتب كل رتبة.' }), field('أقل عدد رسائل في الفترة', min, 'اللي ما يوصلها ما ينصرف له راتب.'));
      }
      var a = Number(amount.value) || 0, p = Number(per.value) || 100, need = !r.authed || Number(cap.value) > c.cap; pinBox.hidden = !need; pin.required = need;
      sum.textContent = S.kind === 'msgs' ? 'مثال: إداري كتب 500 رسالة ياخذ ' + fmt(Math.floor(500 / p) * a) + ' ستارد، وينصرف له ' + PER[S.period] + ' الساعة 8 مساءً.' : 'ينصرف الراتب ' + PER[S.period] + ' الساعة 8 مساءً، لكل إداري كتب ' + fmt(min.value || 1) + ' رسالة أو أكثر.';
    }
    var f = mk('form', { class: 'panel' }, [mk('h2', { text: on ? '⚙️ إعدادات الرواتب' : '💼 فعّل رواتب الإدارة' }), on ? null : mk('p', { class: 'px-note', text: 'الرواتب بالستارد وتنخصم من رصيدك (' + fmt(r.bal) + ' ⭐). لما تفعّلها، البوت يرسل للإدارة التفاصيل ورابط موقعهم.' }), r.pin ? null : mk('p', { class: 'st-why', text: 'ما عندك كلمة سر للمحفظة. اكتب /stard-password في ديسكورد وسوّها أول.' }),
      mk('h3', { text: 'رتب الإدارة' }), chips, field('روم الإدارة', ch, 'ينرسل فيه الموقع والتفاصيل وإشعار الصرف. الأفضل روم خاص بالإدارة.'),
      seg('st-k', 'كيف ينحسب الراتب؟', [['msgs', 'حسب الرسائل', 'كل ما تفاعل زاد راتبه'], ['fixed', 'راتب ثابت', 'مبلغ محدد لكل رتبة']], 'kind'), money,
      seg('st-p', 'متى ينصرف؟', [['day', 'يومي', 'كل يوم 8 مساءً'], ['week', 'أسبوعي', 'كل جمعة 8 مساءً'], ['month', 'شهري', 'أول الشهر 8 مساءً']], 'period'),
      mk('div', { class: 'row' }, [field('أعلى راتب للشخص', max, 'في كل صرف. خله فاضي لو ما تبي حد.'), field('الحد الشهري من رصيدك', cap, 'ما ينخصم منك أكثر منه بالشهر.')]), link.el, sum, pinBox, mk('div', { class: 'btn-row' }, [go])]);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = { roles: S.roles, channel: ch.value, kind: S.kind, period: S.period, per: per.value, amount: amount.value, fixed: S.fixed, min: min.value, max: max.value, cap: cap.value, link: link.input.checked }; if (!pinBox.hidden) d.pin = pin.value; pin.value = '';
      (on && S.kind !== c.kind ? A.ask('إذا غيّرت طريقة الحساب، يبدأ عدّ الرسائل من الصفر واللي ما انصرف يروح. تكمل؟', 'كمّل') : Promise.resolve(true)).then(function (k) { if (k) A.busy(go, op('paySave', d).then(function (x) { A.toast(x.first ? '✅ تفعّلت الرواتب' + (x.sent ? ' ووصلت التفاصيل للإدارة' : '، بس ما قدرنا نرسل في الروم') : '✅ انحفظ التعديل'); TAB(2); })); });
    });
    draw(true); return f;
  }

  var TAB = function () {}, box0 = null;
  A.page('staff', '👮', 'الإدارة والرواتب', 'تفاعل إدارتك، آخر أفعالهم، ورواتبهم.', function (box) {
    box0 = box; A.tabs(box, [['👁️ المتابعة', watch], ['📜 السجل', function (p) { log(p); }], ['💰 الرواتب', pay]]);
    TAB = function (i) { box0.querySelectorAll('.tabs .tab')[i].click(); };
  });
  var side = document.querySelector('#side'), mine = side.querySelector('[data-page=staff]'), set = side.querySelector('[data-page=settings]'); if (mine && set) side.insertBefore(mine, set);
})();
