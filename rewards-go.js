// رجوع الدخول من ديسكورد: المكينة هنا، ولوحة التحكم موقع منفصل (ديسكورد يرجّع على dash.html بس)
if (/[#&]state=rwa-/.test(location.hash)) location.replace('/aq-control/' + location.hash);
else if (/[#&]state=rws-/.test(location.hash)) location.replace('staff.html' + location.hash);
else if (/[#&]state=rw-/.test(location.hash)) location.replace('rewards.html' + location.hash);
