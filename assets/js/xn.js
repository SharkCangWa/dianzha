/* 整站共用：拉闸（6 个开关，localStorage 记数） */
(function () {
  var KEY = 'dzq_switches_v1';
  function getSet() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function apply() {
    var s = getSet();
    if (s.length >= 6) document.body.classList.add('unlocked');
  }
  apply();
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
