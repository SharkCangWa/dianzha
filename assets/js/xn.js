/* 整站共用：拉闸（6 个开关，localStorage 记数）、暗色跨页、进度、已读、音效开关 */
(function () {
  var KEY = 'dzq_switches_v1';
  var DARK_KEY = 'dzq_dark_v1';
  var SEEN_KEY = 'dzq_seen_v1';
  var SOUND_KEY = 'dzq_sound_v1';
  var DONE_KEY = 'dzq_done_v1';
  var TOTAL = 6;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function getSet() {
    try {
      var a = JSON.parse(lsGet(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(s) { lsSet(KEY, JSON.stringify(s)); }

  function baseHref() {
    var sc = document.querySelector('script[src*="assets/js/xn.js"]');
    if (sc && sc.src) return sc.src.replace(/assets\/js\/xn\.js.*$/, '');
    return null;
  }
  function routeOf(href) {
    var b = baseHref();
    if (!b) return null;
    var bp, p;
    try {
      bp = new URL(b).pathname;
      p = new URL(href, location.href).pathname;
    } catch (e) { return null; }
    if (p.indexOf(bp) !== 0) return null;
    return p.slice(bp.length);
  }

  /* ---- 已读：首页目录上的“已看” / “已看 n/25” ---- */
  var SUB_TOTAL = { 'riji/': 25, 'panjue/': 12 };
  function readSeen() {
    var seen = [];
    try { seen = JSON.parse(lsGet(SEEN_KEY) || '[]'); } catch (e) { seen = []; }
    return Array.isArray(seen) ? seen : [];
  }
  function markSeen() {
    var r = routeOf(location.href);
    if (r === null) return;
    var seen = readSeen();
    if (seen.indexOf(r) < 0) { seen.push(r); lsSet(SEEN_KEY, JSON.stringify(seen)); }
  }
  function markDirectory() {
    var links = document.querySelectorAll('.xu-index a[href]');
    if (!links.length) return;
    var seen = readSeen();
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var r = routeOf(a.href);
      if (!r) continue;
      var li = a.closest ? a.closest('li') : null;
      if (!li) continue;
      var total = SUB_TOTAL[r];
      if (total) {
        /* 有子页的目录（日记 25 篇 / 判决书 12 页）：读满才标“已看”，读了一部分显示“已看 n/总数” */
        var n = 0;
        for (var k = 0; k < seen.length; k++) {
          var x = seen[k];
          if (typeof x === 'string' && x.length > r.length && x.indexOf(r) === 0) n++;
        }
        if (n >= total) li.classList.add('seen');
        else if (n > 0) {
          li.classList.add('part');
          var sm = li.querySelector ? li.querySelector('small') : null;
          if (sm) {
            sm.setAttribute('data-seen', String(n));
            sm.setAttribute('data-total', String(total));
          }
        }
      } else if (seen.indexOf(r) >= 0) {
        li.classList.add('seen');
      }
    }
  }

  /* ---- 声音：合成的短促“咔”，可静音 ---- */
  var AC = null;
  function soundOn() { return lsGet(SOUND_KEY) !== '0'; }
  function clack(turnOff) {
    if (!soundOn()) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      if (!AC) AC = new C();
      if (AC.state === 'suspended' && AC.resume) AC.resume();
      var t = AC.currentTime;
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(turnOff ? 170 : 120, t);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.07);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g); g.connect(AC.destination);
      o.start(t); o.stop(t + 0.12);
      var len = Math.max(1, Math.floor(AC.sampleRate * 0.035));
      var buf = AC.createBuffer(1, len, AC.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = AC.createBufferSource(), ng = AC.createGain();
      src.buffer = buf; ng.gain.value = 0.07;
      src.connect(ng); ng.connect(AC.destination); src.start(t);
    } catch (e) {}
  }
  function soundBtn() {
    var b = document.getElementById('dz-sound');
    if (b) b.textContent = soundOn() ? '声音：开' : '声音：关';
  }

  /* ---- 灯光：拉下后跨页保持，直到再点合闸 ---- */
  function isDark() { return lsGet(DARK_KEY) === '1'; }
  function flick(on) {
    var h = document.documentElement;
    h.classList.remove('dz-flick', 'dz-flick-on');
    void h.offsetWidth;
    h.classList.add(on ? 'dz-flick' : 'dz-flick-on');
    setTimeout(function () { h.classList.remove('dz-flick', 'dz-flick-on'); }, 620);
  }

  /* ---- 进度角标 / 解锁红条 / 声音开关 ---- */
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
      a.textContent = '灯都关过了 · 那天早上，老张看见了什么 →';
      d.appendChild(a);
      document.body.appendChild(d);
    }
    if (!document.getElementById('dz-light')) {
      var lb = document.createElement('button');
      lb.id = 'dz-light';
      lb.type = 'button';
      lb.textContent = '开灯';
      lb.addEventListener('click', function () {
        if (!isDark()) return;
        lsSet(DARK_KEY, '0');
        clack(false);
        flick(false);
        apply();
      });
      document.body.appendChild(lb);
    }
    if (document.querySelector('.pull-btn') && !document.getElementById('dz-sound')) {
      var sb = document.createElement('button');
      sb.id = 'dz-sound';
      sb.type = 'button';
      sb.addEventListener('click', function () {
        lsSet(SOUND_KEY, soundOn() ? '0' : '1');
        soundBtn();
      });
      document.body.appendChild(sb);
    }
  }

  function apply() {
    var s = getSet();
    var n = s.length > TOTAL ? TOTAL : s.length;
    var dark = isDark();
    document.documentElement.classList.toggle('dark', dark);
    document.body.classList.toggle('dark', dark);

    ensureUI();

    var btn = document.querySelector('.pull-btn[data-switch]');
    var hereId = btn ? btn.getAttribute('data-switch') : null;
    var hereOn = !!(hereId && s.indexOf(hereId) >= 0);
    document.body.classList.toggle('swon', dark && hereOn);
    if (btn) {
      btn.classList.toggle('on', dark && hereOn);
      var txt = btn.querySelector('.pull-txt');
      if (txt) txt.textContent = (dark && hereOn) ? '合闸' : '拉闸';
    }
    /* 没有电闸的页：暗着的时候左下角给一个“开灯”，省得绕回电闸页 */
    var lb = document.getElementById('dz-light');
    if (lb) lb.style.display = (dark && !btn) ? 'block' : 'none';

    var t = document.getElementById('dz-tally');
    if (t) {
      if (n > 0 && n < TOTAL) { t.textContent = '已拉闸 ' + n + ' / ' + TOTAL; t.style.display = 'block'; }
      else { t.textContent = ''; t.style.display = 'none'; }
    }
    if (n >= TOTAL) document.body.classList.add('unlocked');

    soundBtn();

    var fin = document.getElementById('dz-fin');
    if (fin) fin.style.display = (lsGet(DONE_KEY) === '1') ? 'block' : 'none';

    if (routeOf(location.href) === 'zuihou/' && document.body.classList.contains('unlocked')) {
      lsSet(DONE_KEY, '1');
    }
  }

  /* 把按钮换成“开关 + 文字”的结构 */
  function initButtons() {
    var btns = document.querySelectorAll('.pull-btn[data-switch]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.querySelector('.pull-txt')) continue;
      var label = b.textContent;
      b.textContent = '';
      var sw = document.createElement('span');
      sw.className = 'pull-sw';
      sw.setAttribute('aria-hidden', 'true');
      sw.appendChild(document.createElement('i'));
      var tx = document.createElement('span');
      tx.className = 'pull-txt';
      tx.textContent = label;
      b.appendChild(sw);
      b.appendChild(tx);
    }
  }

  markSeen();
  initButtons();
  apply();
  markDirectory();

  // 首页本来就有那条解锁链接，不让提示条遮着；/zuihou/ 读完了也没有“下一件事”了，也不显示
  var done = document.getElementById('dz-done');
  if (done) {
    var root = baseHref();
    var here = location.href.split('#')[0].split('?')[0];
    if ((root && here === root) || routeOf(location.href) === 'zuihou/') done.style.display = 'none';
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-switch]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-switch') || '';
    var s = getSet();
    var dark = isDark();
    var had = s.indexOf(id) >= 0;
    if (!had) {
      s.push(id); save(s);
      lsSet(DARK_KEY, '1');
      clack(true);
      flick(true);
    } else {
      lsSet(DARK_KEY, dark ? '0' : '1');
      clack(!dark);
      if (!dark) flick(true); else flick(false);
    }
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
