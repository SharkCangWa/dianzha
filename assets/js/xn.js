/* 整站共用：拉闸（6 个开关，localStorage 记数） */
(function () {
  var KEY = 'dzq_switches_v1';
  var TOTAL = 6;
  function getSet() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function baseHref() {
    var sc = document.querySelector('script[src*="assets/js/xn.js"]');
    if (sc && sc.src) return sc.src.replace(/assets\/js\/xn\.js.*$/, '');
    return null;
  }
  function ensureUI() {
    if (!document.getElementById('dz-tally')) {
      var t = document.createElement('div');
      t.id = 'dz-tally';
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    if (!document.getElementById('dz-done')) {
      var d = document.createElement('div');
      d.id = 'dz-done';
      var a = document.createElement('a');
      a.href = baseHref() || '../';
      a.textContent = '灯都关过了 · 还有一件事 →';
      d.appendChild(a);
      document.body.appendChild(d);
    }
  }
  function apply() {
    var s = getSet();
    var n = s.length > TOTAL ? TOTAL : s.length;
    ensureUI();
    var t = document.getElementById('dz-tally');
    if (t) {
      if (n > 0 && n < TOTAL) { t.textContent = '已拉闸 ' + n + ' / ' + TOTAL; t.style.display = 'block'; }
      else { t.textContent = ''; t.style.display = 'none'; }
    }
    if (n >= TOTAL) document.body.classList.add('unlocked');
  }
  apply();
  // 首页本来就有那条解锁链接，不让提示条遮着
  var done = document.getElementById('dz-done');
  if (done) {
    var root = baseHref();
    var here = location.href.split('#')[0].split('?')[0];
    if (root && here === root) done.style.display = 'none';
  }
  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-switch]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-switch') || '';
    var s = getSet();
    if (s.indexOf(id) < 0) { s.push(id); save(s); }
    var isDark = document.documentElement.classList.toggle('dark');
    document.body.classList.toggle('dark', isDark);
    btn.textContent = isDark ? '合闸' : '拉闸';
    apply();
  });
  // 电费户号查询：无论输入什么，都落到 402
  var qf = document.getElementById('qform');
  if (qf) {
    qf.addEventListener('submit', function (e) {
      e.preventDefault();
      window.location.href = qf.getAttribute('data-go');
    });
  }
})();
