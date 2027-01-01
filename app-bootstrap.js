(async()=>{
  try{
    const V='122';
    const res=await fetch(`/legacy.html?v=${V}`,{cache:'no-store',headers:{'Cache-Control':'no-cache'}});
    if(!res.ok)throw new Error('Legacy app failed to load');
    let html=await res.text();
    html=html.replace('<script src="/app.js"></script>',`<script src="/app.js?v=${V}"></script>`);
    html=html.replace('href="/styles.css"',`href="/styles.css?v=${V}"`);
    html=html.replace('<body>',`<body><div id="seragBootScreen" role="status" aria-live="polite">Serag OS · جاري تجهيز مساحة العمل…</div>`);

    html=html.replace('</head>',`<link rel="stylesheet" href="/dashboard-v2.css?v=${V}"/>
<link rel="stylesheet" href="/home-studio-v18.css?v=${V}"/>
<link rel="stylesheet" href="/english-learning-v6.css?v=${V}"/>
<link rel="stylesheet" href="/english-focus-v7.css?v=${V}"/>
<link rel="stylesheet" href="/english-v8.css?v=${V}"/>
<link rel="stylesheet" href="/english-v9.css?v=${V}"/>
<link rel="stylesheet" href="/english-grammar-v10.css?v=${V}"/>
<link rel="stylesheet" href="/english-academy-v12.css?v=${V}"/>
<link rel="stylesheet" href="/arcane-vocabulary-v1.css?v=${V}"/>
<link rel="stylesheet" href="/genz-creative-v1.css?v=${V}"/>
<link rel="stylesheet" href="/creative-terms-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-supplement-v13.css?v=${V}"/>
<link rel="stylesheet" href="/english-layout-v14.css?v=${V}"/>
<link rel="stylesheet" href="/english-reading-library-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-reading-studio-v2.css?v=${V}"/>
<link rel="stylesheet" href="/english-dictionary-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-tatoeba-explorer-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-mistakes-bank-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-grammar-examples-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-voice-library-v1.css?v=${V}"/>
<link rel="stylesheet" href="/engoplay-v19.css?v=${V}"/>
<link rel="stylesheet" href="/english-daily-path-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-notebook-course-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-skill-evidence-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-pronunciation-v1.css?v=${V}"/>
<link rel="stylesheet" href="/pwa-install-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-content-import-v1.css?v=${V}"/>
<link rel="stylesheet" href="/engoplay-quests-v1.css?v=${V}"/>
<link rel="stylesheet" href="/workflow-v21.css?v=${V}"/>
<link rel="stylesheet" href="/creative-workspace.css?v=${V}"/>
<link rel="stylesheet" href="/creative-workspace-tools.css?v=${V}"/>
<link rel="stylesheet" href="/creative-library-v2.css?v=${V}"/>
<style>
#appView.hidden~#v5BottomNav,#appView.hidden~#v5MobileMore{display:none!important}
.resource-category-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:16px 0 4px;padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft,#f6f6f8)}
.resource-category-head strong{font-size:11px}.resource-category-head span{font-size:9px;color:var(--muted)}
#resourcesList>.resource-category-head:first-child{margin-top:8px}
@media(max-width:820px){.v5-resource-toolbar{position:sticky;top:6px;z-index:5;background:var(--bg,#fff);padding:6px;border-radius:12px}.resource-category-head{margin-top:12px}}
</style>
<link rel="stylesheet" href="/english-video-v17.css?v=${V}"/>
<link rel="stylesheet" href="/english-pathways-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-natural-audio-v1.css?v=${V}"/>
<link rel="stylesheet" href="/english-free-services-v1.css?v=${V}"/>
<style id="serag-boot-guard">
#seragBootScreen{display:none;position:fixed;inset:0;z-index:2147483647;align-items:center;justify-content:center;background:#fff;color:#273044;font:600 14px system-ui,sans-serif}
html.serag-booting #seragBootScreen{display:flex}
html.serag-booting #authView,html.serag-booting #appView{visibility:hidden!important}
html.serag-ready #seragBootScreen{display:none!important}
</style></head>`);

    const tasksNav='<button data-page="tasks" type="button">المهام</button>';
    html=html.replace(tasksNav,tasksNav+'\n      <button data-page="calendar" type="button">التقويم</button>');

    const tipCard='<section class="card span4"><h3>ملاحظة اليوم</h3><div id="homeTip" class="notice">سجّل أكلك ومياهك، والملخص هيتحدث تلقائيًا.</div></section>';
    const homeV2=`${tipCard}
        <section class="card span8 weekly-card">
          <div class="section-head v2-section-head">
            <div><h3>تقدم الأسبوع</h3><p class="muted">آخر 7 أيام — شارت واحد بدل زحمة أرقام.</p></div>
            <div id="weeklyMetricTabs" class="metric-tabs" aria-label="اختيار الشارت">
              <button class="metric-tab active" data-metric="water" type="button">المياه</button>
              <button class="metric-tab" data-metric="calories" type="button">السعرات</button>
              <button class="metric-tab" data-metric="tasks" type="button">المهام</button>
              <button class="metric-tab" data-metric="workouts" type="button">الجيم</button>
            </div>
          </div>
          <div class="weekly-summary"><strong id="weeklyHeadline">—</strong><span id="weeklyInsight" class="muted">بيتحسب من بياناتك الفعلية.</span></div>
          <div id="weeklyChartCanvas" class="weekly-chart" aria-label="شارت تقدم الأسبوع"></div>
        </section>
        <section class="card span4 mini-calendar-card">
          <div class="section-head"><div><h3>الأيام الجاية</h3><p class="muted">المواعيد والـdeadlines في مكان واحد.</p></div><button id="openCalendarFromHome" class="text-btn" type="button">عرض الكل</button></div>
          <div id="homeWeekStrip" class="week-strip"></div>
          <div id="homeUpcomingList" class="home-upcoming"></div>
        </section>`;
    html=html.replace(tipCard,homeV2);

    const calendarPage=`
    <section id="page-calendar" class="page hidden">
      <header class="top">
        <div><h2>التقويم</h2><p class="muted">المهام، الجيم، الـdeadlines والتذكيرات في View واحدة.</p></div>
        <button id="openGoogleCalendar" class="btn desktop-only" type="button">فتح Google Calendar ↗</button>
      </header>
      <div class="calendar-layout">
        <section class="card calendar-main">
          <div class="calendar-toolbar">
            <button id="calendarPrev" class="icon-btn calendar-arrow" type="button" aria-label="الشهر السابق">›</button>
            <div><h3 id="calendarMonthTitle">—</h3><button id="calendarToday" class="text-btn" type="button">اليوم</button></div>
            <button id="calendarNext" class="icon-btn calendar-arrow" type="button" aria-label="الشهر التالي">‹</button>
          </div>
          <div class="calendar-weekdays"><span>السبت</span><span>الأحد</span><span>الاثنين</span><span>الثلاثاء</span><span>الأربعاء</span><span>الخميس</span><span>الجمعة</span></div>
          <div id="calendarGrid" class="calendar-grid"></div>
        </section>
        <aside class="calendar-side">
          <section class="card">
            <div class="section-head"><div><h3>إضافة موعد</h3><p class="muted">هيتحفظ ويتزامن مع حسابك على كل الأجهزة.</p></div></div>
            <form id="calendarEventForm" class="form">
              <input id="calendarEventTitle" required placeholder="اسم الموعد"/>
              <input id="calendarEventAt" type="datetime-local" required/>
              <select id="calendarEventCategory"><option value="general">عام</option><option value="work">شغل</option><option value="english">English</option><option value="fitness">Gym</option><option value="creative">Creative</option></select>
              <button class="btn primary" type="submit">إضافة للتقويم</button>
            </form>
          </section>
          <section class="card">
            <div class="section-head"><div><h3 id="selectedDayTitle">مواعيد اليوم</h3><p class="muted">اضغط على أي يوم في الشهر.</p></div></div>
            <div id="selectedDayEvents" class="calendar-events-list"></div>
          </section>
          <section class="card google-lite-card">
            <div class="google-lite-head"><span class="google-mark">G</span><div><strong>Google Calendar</strong><div class="muted">تقدر تضيف أي موعد إلى Google بنقرة واحدة. المزامنة التلقائية الكاملة محتاجة Google OAuth.</div></div></div>
          </section>
        </aside>
      </div>
    </section>`;

    const mainClose='\n  </main>\n</div>\n\n<button id="quickFab"';
    html=html.replace(mainClose,calendarPage+mainClose);
    html=html.replace('</body>',`<script src="/dashboard-v2.js?v=${V}"></script>
<script src="/english-v3.js?v=${V}"></script>
<script src="/english-audio-v4.js?v=${V}"></script>
<script>window.SERAG_ENGLISH_FREE_ONLY=true;</script>
<script src="/microsoft-tts-v1.js?v=${V}"></script>
<script src="/english-natural-audio-v1.js?v=${V}"></script>
<script src="/english-free-services-v1.js?v=${V}"></script>
<script src="/serag-v5.js?v=${V}"></script>
<script src="/english-content-v9.js?v=${V}"></script>
<script src="/english-vocab-v24.js?v=${V}"></script>
<script src="/book-pilot-v1-data.js?v=${V}"></script><script src="/english-vocab-v25.js?v=${V}"></script><script src="/book-batches-v1-data.js?v=${V}"></script><script src="/english-vocab-v26.js?v=${V}"></script>
<script src="/english-expansion-v1.js?v=${V}"></script>
<script src="/english-telegram-verified-v1.js?v=${V}"></script>
<script src="/english-telegram-reviewed-v2.js?v=${V}"></script>
<script src="/english-practice-state-v1.js?v=${V}"></script>
<script src="/english-grammar-v10.js?v=${V}"></script>
<script src="/english-c1-advanced-v1.js?v=${V}"></script>
<script src="/english-supplement-v13.js?v=${V}"></script>
<script src="/english-writing-v13.js?v=${V}"></script>
<script src="/english-levels-v14.js?v=${V}"></script>
<script src="/english-source-curriculum-v1.js?v=${V}"></script><script src="/english-grammar-focus-v1.js?v=${V}"></script><script src="/english-open-sentences-v1.js?v=${V}"></script><script src="/english-context-v15.js?v=${V}"></script><script src="/english-phrases-v16.js?v=${V}"></script><script src="/arcane-vocabulary-v1-data.js?v=${V}"></script><script src="/arcane-vocabulary-v1.js?v=${V}"></script><script src="/genz-creative-v1-data.js?v=${V}"></script><script src="/genz-creative-v1.js?v=${V}"></script><script src="/creative-terms-v1-data.js?v=${V}"></script><script src="/creative-terms-v1.js?v=${V}"></script><script src="/english-video-v17.js?v=${V}"></script>
<script src="/english-learning-v6.js?v=${V}"></script>
<script src="/english-review-v10-data.js?v=${V}"></script>
<script src="/english-review-v10.js?v=${V}"></script>
<script src="/english-review-v10-fallback.js?v=${V}"></script>
<script src="/english-attempt-sync-v11.js?v=${V}"></script>
<script src="/engoplay-open-interactions-v1.js?v=${V}"></script>
<script src="/assets/importer/ui.js?v=${V}"></script>
<script src="/english-notebook-course-v1.js?v=${V}"></script>
<script src="/english-skill-evidence-v1.js?v=${V}"></script>
<script src="/english-daily-path-v1.js?v=${V}"></script>
<script src="/english-pronunciation-v1.js?v=${V}"></script>
<script src="/pwa-install-v1.js?v=${V}"></script>
<script src="/word-practice-v21.js?v=${V}"></script>
<script src="/engoplay-media-bank-v1.js?v=${V}"></script>
<script src="/engoplay-v19.js?v=${V}"></script>
<script src="/english-listening-v1.js?v=${V}"></script>
<script src="/english-tatoeba-explorer-v1.js?v=${V}"></script>
<script src="/english-mistakes-bank-v1.js?v=${V}"></script>
<script src="/english-grammar-examples-v1.js?v=${V}"></script>
<script src="/engoplay-grammar-batch-bank-v1.js?v=${V}"></script>
<script src="/engoplay-advanced-batch-01-v1.js?v=${V}"></script>
<script src="/engoplay-advanced-batch-02-v1.js?v=${V}"></script>
<script src="/english-voice-library-v1.js?v=${V}"></script>
<script src="/english-b2-c1-practice-v1.js?v=${V}"></script>
<script src="/english-academy-v12.js?v=${V}"></script>
<script src="/engoplay-quests-v1.js?v=${V}"></script>
<script src="/english-reading-library-v1.js?v=${V}"></script>
<script src="/english-reading-studio-v2.js?v=${V}"></script>
<script src="/english-dictionary-v1.js?v=${V}"></script>
<script src="/english-writing-flow-v1.js?v=${V}"></script>
<script src="/english-pdf-library-v1.js?v=${V}"></script>
<script src="/english-focus-v7.js?v=${V}"></script>
<script src="/voice-commands-v1.js?v=${V}"></script>
<script src="/creative-workspace.js?v=${V}"></script>
<script src="/creative-workspace-tools.js?v=${V}"></script>
<script src="/creative-library-v2.js?v=${V}"></script>
<script src="/home-studio-v18.js?v=${V}"></script>
<script src="/workflow-v21.js?v=${V}"></script>
<script src="/app-history-v1.js?v=${V}"></script>
<script>document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-open-article]")){var p=document.getElementById("articleViewPane");if(p)p.dataset.v5Words=""}},true);</script>
<script>
(()=>{
  const cats=['Inspiration','Motion','Editing','Assets','Stock','3D','Audio','Typography','Color','Learning','AI'];
  const labels={Inspiration:'Inspiration & References',Motion:'Motion Design',Editing:'Editing & Post',Assets:'Assets & Templates',Stock:'Stock Footage & Photos','3D':'3D Resources',Audio:'Audio & SFX',Typography:'Typography & Fonts',Color:'Color Tools',Learning:'Learning',AI:'AI Creative Tools'};
  let scheduled=false;
  function rowType(row){const meta=row.querySelector('.row-meta');if(!meta)return '';const text=meta.textContent.trim();return cats.find(c=>text===c||text.startsWith(c+' ')||text.startsWith(c+'#'))||'';}
  function groupRows(){
    const list=document.getElementById('resourcesList');if(!list||list.querySelector(':scope > .resource-category-head'))return;
    const rows=[...list.children].filter(x=>x.classList.contains('row'));if(!rows.length)return;
    const buckets=new Map(cats.map(c=>[c,[]])),other=[];
    rows.forEach(row=>{const type=rowType(row);(buckets.get(type)||other).push(row)});
    const frag=document.createDocumentFragment();
    cats.forEach(cat=>{const items=buckets.get(cat);if(!items.length)return;const head=document.createElement('div');head.className='resource-category-head';head.innerHTML='<strong>'+labels[cat]+'</strong><span>'+items.length+' sources</span>';frag.appendChild(head);items.forEach(row=>frag.appendChild(row));});
    if(other.length){const head=document.createElement('div');head.className='resource-category-head';head.innerHTML='<strong>Other</strong><span>'+other.length+' sources</span>';frag.appendChild(head);other.forEach(row=>frag.appendChild(row));}
    list.replaceChildren(frag);
  }
  function upgrade(){
    scheduled=false;
    const toolbar=document.getElementById('v5ResourceToolbar'),select=document.getElementById('v5ResourceType');
    if(toolbar&&select&&!select.dataset.fullCreativeTypes){select.dataset.fullCreativeTypes='1';select.innerHTML='<option value="all">All categories</option>'+cats.map(c=>'<option value="'+c+'">'+labels[c]+'</option>').join('');}
    const typeInput=document.getElementById('resourceType');if(typeInput){typeInput.placeholder='Inspiration / Motion / Editing / Assets / Stock / 3D / Audio / Typography / Color / Learning / AI';}
    groupRows();
  }
  function schedule(){if(scheduled)return;scheduled=true;setTimeout(upgrade,0);}
  const page=document.getElementById('page-creative');if(page)new MutationObserver(schedule).observe(page,{childList:true,subtree:true});
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-page="creative"],[data-v5-page="creative"]'))setTimeout(upgrade,80)});
  setTimeout(upgrade,350);
})();
</script>
</body>`);

    // Replace the initial boot document without parser-blocking document.write.
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const pendingScripts = Array.from(parsed.querySelectorAll('script'));
    // Start fetching same-origin scripts together, then execute them in their original dependency order.
    for (const source of pendingScripts) {
      const src = source.getAttribute('src') || '';
      if (!src.startsWith('/') || src.startsWith('//')) continue;
      const preload = parsed.createElement('link');
      preload.rel = 'preload';
      preload.as = 'script';
      preload.href = src;
      parsed.head.appendChild(preload);
    }
    parsed.documentElement.classList.add('serag-booting');
    pendingScripts.forEach(node => node.remove());
    const nextDocument = document.importNode(parsed.documentElement, true);
    document.replaceChild(nextDocument, document.documentElement);

    // Load legacy dependencies sequentially so globals exist before dependants run.
    // Only explicitly optional enhancements may fail without blocking the whole workspace.
    const optionalScriptPatterns = [
      /^\/dashboard-v2\.js(?:\?|$)/,
      /^\/english-audio-v4\.js(?:\?|$)/,
      /^\/microsoft-tts-v1\.js(?:\?|$)/,
      /^\/english-source-curriculum-v1\.js(?:\?|$)/,
      /^\/english-grammar-focus-v1\.js(?:\?|$)/,
      /^\/english-open-sentences-v1\.js(?:\?|$)/,
      /^\/english-context-v15\.js(?:\?|$)/,
      /^\/english-phrases-v16\.js(?:\?|$)/,
      /^\/english-video-v17\.js(?:\?|$)/,
      /^\/english-review-v10-fallback\.js(?:\?|$)/,
      /^\/english-tatoeba-explorer-v1\.js(?:\?|$)/,
      /^\/english-grammar-examples-v1\.js(?:\?|$)/,
      /^\/engoplay-grammar-batch-bank-v1\.js(?:\?|$)/,
      /^\/engoplay-advanced-batch-01-v1\.js(?:\?|$)/,
      /^\/engoplay-advanced-batch-02-v1\.js(?:\?|$)/,
      /^\/english-dictionary-v1\.js(?:\?|$)/,
      /^\/voice-commands-v1\.js(?:\?|$)/,
      /^\/english-listening-v1\.js(?:\?|$)/
    ];
    for (const source of pendingScripts) {
      const script = document.createElement('script');
      const scriptSrc = source.getAttribute('src') || '';
      const isOptional = optionalScriptPatterns.some(pattern => pattern.test(scriptSrc));
      for (const attr of Array.from(source.attributes)) script.setAttribute(attr.name, attr.value);
      try {
        if (source.hasAttribute('src')) {
          script.async = false;
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = () => reject(new Error('Failed to load ' + scriptSrc));
            document.body.appendChild(script);
          });
        } else {
          script.textContent = source.textContent || '';
          document.body.appendChild(script);
        }
        if (scriptSrc.startsWith('/engoplay-grammar-batch-bank-v1.js')) {
          const bankReady = window.SERAG_GRAMMAR_BATCH_BANK_V1_READY;
          if (bankReady && typeof bankReady.then === 'function') await bankReady;
        }
        if (scriptSrc.startsWith('/engoplay-advanced-batch-01-v1.js')) {
          const pilotReady = window.SERAG_ADVANCED_BATCH01_V1_READY;
          if (pilotReady && typeof pilotReady.then === 'function') await pilotReady;
        }
        if (scriptSrc.startsWith('/engoplay-advanced-batch-02-v1.js')) {
          const batch2Ready = window.SERAG_ADVANCED_BATCH02_V1_READY;
          if (batch2Ready && typeof batch2Ready.then === 'function') await batch2Ready;
        }
      } catch (scriptError) {
        if (!isOptional) throw scriptError;
        console.warn('Optional Serag OS enhancement failed to load:', scriptSrc, scriptError);
      }
    }
    document.documentElement.classList.remove('serag-booting');
    document.documentElement.classList.add('serag-ready');
    document.getElementById('seragBootScreen')?.remove();
  }catch(err){
    document.body.innerHTML='<div class="boot"><div class="boot-card"><div class="boot-logo">Serag OS</div><div class="boot-sub">حصلت مشكلة في تحميل الواجهة. جرّب Refresh.</div></div></div>';
    console.error(err);
  }
})();
