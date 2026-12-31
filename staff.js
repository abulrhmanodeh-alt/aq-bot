// 💼 موقع الإدارة: كل إداري يشوف راتبه وتفاعله وأفعاله
(function () {
  'use strict';
  var R = window.RW, $ = R.$, mk = R.mk, fmt = R.fmt, ME = null, cur = 0, PER = { day: 'كل يوم', week: 'كل جمعة', month: 'أول كل شهر' };
  function date(t, o) { return new Date(t).toLocaleString('ar-SA-u-ca-gregory-nu-latn', o || { dateStyle: 'medium', timeStyle: 'short' }); }
  function left(t) { var m = Math.max(0, Math.round((t - Date.now()) / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? 'بعد ' + d + ' يوم و' + h + ' ساعة' : h ? 'بعد ' + h + ' ساعة و' + m % 60 + ' دقيقة' : 'بعد ' + m + ' دقيقة'; }
  function dl(k, v) { return mk('div', {}, [mk('dt', { text: k }), mk('dd', { text: v })]); }
  function box(t, kids) { return mk('section', { class: 'box' }, [mk('h2', { text: t })].concat(kids)); }
  function prog(v, max, text) { var p = mk('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': v, 'aria-label': text }, [mk('i')]); p.firstChild.style.setProperty('--v', Math.min(1, v / max)); return mk('div', {}, [p, mk('small', { text: text })]); }
  function slip(s) {
    var into = s.kind === 'msgs' ? s.open % s.per : s.open, need = s.kind === 'msgs' ? s.per : s.min, rem = Math.max(0, need - into);
    var how = s.kind === 'msgs' ? 'كل ' + fmt(s.per) + ' رسالة = ' + fmt(s.amount) + ' ستارد' : s.fixed.length ? s.fixed.sort(function (a, b) { return b.n - a.n; })[0].r + ' = ' + fmt(s.fixed[0].n) + ' ستارد' : 'رتبتك ما لها راتب محدد';
    return mk('article', { class: 'slip', 'aria-label': 'قسيمة راتبك' }, [
      mk('header', {}, [s.icon ? mk('img', { src: s.icon, alt: '' }) : null, mk('div', {}, [mk('b', { text: s.name }), mk('small', { text: 'قسيمة راتب ' + ME.name })])]),
      mk('div', { class: 'due' }, [mk('small', { text: 'لك الحين' }), mk('strong', { text: fmt(s.due) }), mk('span', { text: 'ستارد ⭐' })]),
      s.payer ? mk('p', { class: 'none', text: 'أنت صاحب السيرفر، والرواتب تنخصم من رصيدك.' }) : need && (s.kind === 'msgs' || rem) ? prog(into, need, s.kind === 'msgs' ? 'باقي ' + fmt(rem) + ' رسالة ويزيد راتبك' : 'باقي ' + fmt(rem) + ' رسالة عشان تستحق الراتب') : null,
      mk('dl', { class: 'lines' }, [dl('طريقة الحساب', how), dl('الصرف', PER[s.period] + ' 8 مساءً'), dl('الصرف الجاي', left(s.next)), dl('رسائلك من آخر صرف', fmt(s.open)), s.max ? dl('أعلى راتب', fmt(s.max)) : null, s.link ? dl('مع قيمة ستارد', '×' + s.mult) : null, dl('مجموع اللي استلمته', fmt(s.got)), dl('رصيدك', fmt(ME.bal) + ' ⭐')]),
      s.hold ? mk('p', { class: 'hold', text: '⏸️ الصرف معلّق مؤقتًا. حقك محفوظ، وصاحب السيرفر وصله تنبيه.' }) : null]);
  }
  function show() {
    var s = ME.list[cur]; $('#srv').hidden = ME.list.length < 2;
    $('#srv').replaceChildren.apply($('#srv'), ME.list.map(function (x, i) { return mk('button', { type: 'button', 'aria-pressed': String(i === cur), click: function () { cur = i; show(); } }, [x.icon ? mk('img', { src: x.icon, alt: '' }) : null, mk('span', { text: x.name })]); }));
    if (!s) { $('#lead').textContent = 'أهلًا ' + ME.name; return $('#view').replaceChildren(mk('div', { class: 'gate' }, [mk('h2', { text: 'ما عندك راتب مفعّل' }), mk('p', { text: 'إما إنك مب ضمن رتب الإدارة، أو صاحب السيرفر ما فعّل الرواتب للحين.' }), mk('p', { text: 'صاحب السيرفر يفعّلها من الداش بورد: الإدارة والرواتب.' })])); }
    $('#lead').textContent = 'ترتيبك هالأسبوع ' + s.rank + ' من ' + s.of + ' في الإدارة.';
    var top = Math.max.apply(null, s.days.map(function (d) { return d[1]; }).concat(1));
    var bars = mk('ul', { class: 'bars', 'aria-label': 'رسائلك آخر 14 يوم' }, s.days.map(function (d, i) { var b = mk('i'), n = Number(d[0].slice(8)); b.style.setProperty('--v', d[1] / top); return mk('li', { class: (d[1] ? '' : 'z') + (i === 13 ? ' now' : ''), title: d[0] + ': ' + fmt(d[1]) + ' رسالة', 'aria-label': 'يوم ' + n + ': ' + fmt(d[1]) + ' رسالة' }, [b, mk('span', { text: String(n), 'aria-hidden': 'true' })]); }));
    function tri(v, t) { return mk('div', {}, [mk('b', { text: v }), mk('span', { text: t })]); }
    $('#view').replaceChildren(mk('div', { class: 'pg' }, [slip(s), mk('div', { class: 'side2' }, [
      box('تفاعلك', [mk('div', { class: 'tri3' }, [tri(fmt(s.t[0]), 'رسالة اليوم'), tri(fmt(s.w[0]), 'رسالة هالأسبوع'), tri(fmt(s.w[1]), 'دقيقة فويس'), tri(fmt(s.w[2]), 'فعل إداري')]), bars]),
      box('رواتبك السابقة', [s.hist.length ? mk('ul', { class: 'rows' }, s.hist.map(function (h) { return mk('li', {}, [mk('span', {}, [mk('b', { text: fmt(h.n) + ' ⭐' }), h.msgs ? ' عن ' + fmt(h.msgs) + ' رسالة' : '']), mk('time', { text: date(h.at) })]); })) : mk('p', { class: 'none', text: 'أول راتب لك ينزل هنا بعد الصرف.' })]),
      box('آخر أفعالك', [s.log.length ? mk('ul', { class: 'rows' }, s.log.map(function (l) { return mk('li', {}, [mk('span', { text: l.t }), mk('time', { text: date(l.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })]); })) : mk('p', { class: 'none', text: 'أي باند أو تايم أو تذكرة تستلمها يطلع هنا.' })])])]));
  }
  function load() { return R.send('me', { view: 'staff' }).then(function (m) { if (!m.list) throw new Error('البوت يتحدث الحين، جرّب بعد دقيقة'); ME = m; $('#login').hidden = true; $('#me').hidden = false; $('#meName').textContent = m.name || ''; if (m.avatar) $('#meAv').src = m.avatar; R.note(''); show(); }); }
  R.start(function () { $('#login').hidden = true; $('#view').replaceChildren(mk('div', { class: 'load', 'aria-hidden': 'true' })); return load().catch(function (e) { $('#view').replaceChildren(); $('#login').hidden = false; throw e; }); });
  setInterval(function () { if (ME && !document.hidden) load().catch(function () {}); }, 300000);
})();
