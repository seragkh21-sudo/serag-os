import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('app-history-v1.js', 'utf8');

// A stand-in for the running app: a history stack, a window with showPage,
// and the popstate listeners the module registers.
function boot(options = {}) {
  const stack = [];
  const calls = [];
  const history = {
    pushState(state) { stack.push(state); },
    replaceState(state) { if (stack.length) stack[stack.length - 1] = state; else stack.push(state); },
    back() { stack.pop(); }
  };
  const listeners = {};
  const window = {
    showPage: options.showPage || function (page) { calls.push({ kind: 'page', page }); },
    addEventListener(name, fn) { (listeners[name] = listeners[name] || []).push(fn); },
    location: { href: 'https://serag-os.vercel.app/' }
  };
  window.window = window;
  if (options.academy) window.SERAG_ACADEMY_V12 = options.academy;
  const context = {
    window,
    history,
    location: window.location,
    setInterval: () => 0,
    clearInterval: () => {},
    URL
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  const pop = state => (listeners.popstate || []).forEach(fn => fn({ state }));
  return { window, history, stack, calls, pop };
}

test('loading the app records one entry and renders nothing', () => {
  const app = boot();
  assert.equal(app.stack.length, 1, 'the screen the app opened on is the first entry');
  assert.equal(app.stack[0].page, 'today');
  assert.equal(app.calls.length, 0, 'installing must not re-render anything');
});

test('each screen change adds one entry and repeats are dropped', () => {
  const app = boot();
  app.window.showPage('english');
  app.window.showPage('english');
  app.window.showPage('tasks');
  assert.deepEqual(app.stack.map(s => s.page), ['today', 'english', 'tasks']);
});

test('a tab the page opens for itself stays one entry', () => {
  const tabs = [];
  const academy = { open(tab) { tabs.push(tab); } };
  const app = boot({
    academy,
    showPage() { academy.open('overview'); }
  });
  app.window.showPage('english');
  assert.equal(app.stack.length, 2, 'one entry for the whole jump, not page plus tab');
  assert.deepEqual({ page: app.stack[1].page, tab: app.stack[1].tab }, { page: 'english', tab: 'overview' });
});

test('Back restores the previous screen instead of leaving the site', () => {
  const app = boot();
  app.window.showPage('english');
  app.window.showPage('tasks');
  app.calls.length = 0;
  app.pop(app.stack[1]);
  assert.deepEqual(app.calls, [{ kind: 'page', page: 'english' }], 'the previous screen is shown again');
  assert.equal(app.stack.length, 3, 'restoring does not add another entry');
});

test('Back into a tab restores that tab', () => {
  const tabs = [];
  const academy = { open(tab) { tabs.push(tab); } };
  const app = boot({ academy });
  app.window.showPage('english');
  academy.open('words');
  assert.equal(app.stack[2].tab, 'words', 'opening a tab from the page itself is its own entry');
  tabs.length = 0;
  app.pop(app.stack[1]);
  assert.deepEqual(tabs, [], 'the entry had no tab, so no tab is reopened');
  assert.equal(app.calls.at(-1).page, 'english', 'Back lands on the English page, not outside the app');
});

test('a history state the app did not write is left alone', () => {
  const app = boot();
  app.window.showPage('english');
  app.calls.length = 0;
  app.pop(null);
  app.pop({ some: 'other-page' });
  assert.deepEqual(app.calls, [], 'leaving the site still works when the user really leaves');
});
