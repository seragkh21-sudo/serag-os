/* One history entry per screen, so the phone's Back button steps back inside
   Serag OS instead of leaving the site. The app switched screens in memory
   only (showPage hides and shows .page sections), so there was nothing for the
   browser to go back to. */
(() => {
  if (typeof window === 'undefined' || window.__soHistoryInstalled) return;
  window.__soHistoryInstalled = true;

  const MARK = 'soScreen';
  const hasHistory = typeof history !== 'undefined' && typeof history.pushState === 'function';

  let current = { page: 'today', tab: null };
  let applying = false;   // true while a Back/Forward restore is running
  let inPageCall = false; // true while showPage is running
  let nestedTab = null;   // tab opened from inside showPage
  let wrote = false;      // an entry exists for this load

  const same = (a, b) => !!a && !!b && a.page === b.page && (a.tab || null) === (b.tab || null);

  function write(screen, force) {
    if (applying) return;
    if (!force && same(current, screen)) return;
    current = screen;
    if (!hasHistory) return;
    const state = { [MARK]: 1, page: screen.page, tab: screen.tab || null };
    try {
      if (!wrote) { history.replaceState(state, ''); wrote = true; }
      else history.pushState(state, '');
    } catch (e) { /* private mode or a browser that refuses: stay silent */ }
  }

  function restore(screen) {
    applying = true;
    try {
      if (typeof window.showPage === 'function') window.showPage(screen.page);
      const academy = window.SERAG_ACADEMY_V12;
      if (screen.tab && academy && typeof academy.open === 'function') academy.open(screen.tab);
    } catch (e) { /* a broken restore must never trap the user */ }
    finally { applying = false; current = screen; }
  }

  function onPop(event) {
    const state = event && event.state;
    if (!state || !state[MARK]) return; // a real page change (leaving the site)
    restore({ page: state.page || 'today', tab: state.tab || null });
  }

  function wrapShowPage() {
    const real = window.showPage;
    if (typeof real !== 'function' || real.__soWrapped) return false;
    const wrapped = function (page) {
      inPageCall = true;
      nestedTab = null;
      let result;
      try { result = real.apply(this, arguments); }
      finally { inPageCall = false; }
      const name = String(page || 'today');
      write({ page: name, tab: nestedTab }, false);
      nestedTab = null;
      return result;
    };
    wrapped.__soWrapped = true;
    window.showPage = wrapped;
    return true;
  }

  function wrapAcademy() {
    const academy = window.SERAG_ACADEMY_V12;
    if (!academy || typeof academy.open !== 'function' || academy.open.__soWrapped) return false;
    const real = academy.open;
    const wrapped = function (section) {
      const result = real.apply(academy, arguments);
      const tab = String(section || 'today');
      if (inPageCall) nestedTab = tab;
      else write({ page: current.page === 'engoplay' ? 'english' : current.page, tab }, false);
      return result;
    };
    wrapped.__soWrapped = true;
    academy.open = wrapped;
    return true;
  }

  // A practice session is a screen of its own: Back should return to the tab it
  // started from, not out of the site.
  function wrapPractice() {
    const practice = window.SERAG_WORD_PRACTICE;
    if (!practice) return false;
    let changed = false;
    ['start', 'startJourney', 'open'].forEach(name => {
      const real = practice[name];
      if (typeof real !== 'function' || real.__soWrapped) return;
      const wrapped = function () {
        const result = real.apply(practice, arguments);
        if (!applying && !inPageCall) write({ page: current.page, tab: current.tab }, true);
        return result;
      };
      wrapped.__soWrapped = true;
      practice[name] = wrapped;
      changed = true;
    });
    return changed;
  }

  if (typeof window.addEventListener === 'function') window.addEventListener('popstate', onPop);

  // The app builds its screens while booting, so wrap whatever exists now and
  // try again shortly for the scripts that load later.
  write({ page: current.page, tab: current.tab }, true);
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    wrapShowPage();
    wrapAcademy();
    wrapPractice();
    if (tries > 40 || (window.showPage && window.SERAG_ACADEMY_V12)) clearInterval(timer);
  }, 250);
  wrapShowPage();
  wrapAcademy();
  wrapPractice();

  window.SERAG_HISTORY = {
    get screen() { return { page: current.page, tab: current.tab }; },
    back() { if (hasHistory) history.back(); }
  };
})();
