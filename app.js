(function () {
  'use strict';
  // 51 Pi languages: code -> native name. Language files lazy-load from langs/<code>.json
  var LANGS = {
    ar:'العربية', fa:'فارسی', af:'Afrikaans', id:'Bahasa Indonesia', ms:'Bahasa Melayu',
    ca:'Català', cs:'Čeština', da:'Dansk', de:'Deutsch', et:'Eesti', en:'English',
    es:'Español', fil:'Filipino', fr:'Français', hr:'Hrvatski', it:'Italiano',
    ku:'کوردی', lv:'Latviešu', lt:'Lietuvių', hu:'Magyar', nl:'Nederlands',
    no:'Norsk', pl:'Polski', pt:'Português', ru:'Русский', ro:'Română',
    sq:'Shqip', sl:'Slovenščina', sk:'Slovenčina', fi:'Suomi', sv:'Svenska',
    sw:'Kiswahili', vi:'Tiếng Việt', tr:'Türkçe', ur:'اردو', el:'Ελληνικά',
    bg:'Български', mk:'Македонски', sr:'Српски', uk:'Українська', ka:'ქართული',
    he:'עברית', ne:'नेपाली', hi:'हिन्दी', bn:'বাংলা', ml:'മലയാളം', th:'ไทย',
    ko:'한국어', ja:'日本語', 'zh-CN':'简体中文', 'zh-TW':'繁體中文'
  };
  var RTL = { ar:1, fa:1, ku:1, ur:1, he:1 };
  var ALIASES = { tl:'fil', ckb:'ku', nb:'no', nn:'no', in:'id', iw:'he', zh:'zh-CN',
    'zh-hans':'zh-CN', 'zh-hant':'zh-TW', 'zh-hk':'zh-TW', 'zh-mo':'zh-TW', 'pt-br':'pt', 'es-419':'es' };

  function detect() {
    var param = new URLSearchParams(location.search).get('lang');
    if (param && LANGS[param]) return param;
    var saved = localStorage.getItem('vbp-lang');
    if (saved && LANGS[saved]) return saved;
    var prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ar'];
    for (var i = 0; i < prefs.length; i++) {
      var p = String(prefs[i]).toLowerCase();
      if (ALIASES[p]) return ALIASES[p];
      var exact = Object.keys(LANGS).find(function (c) { return c.toLowerCase() === p; });
      if (exact) return exact;
      var base = p.split('-')[0];
      if (ALIASES[base]) return ALIASES[base];
      if (LANGS[base]) return base;
    }
    return 'ar';
  }

  var lang = detect();
  var strings = {};
  var fallback = {};
  var lastResult = null;

  function t(key) { return strings[key] || fallback[key] || key; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  function loadLang(code) {
    return fetch('langs/' + code + '.json').then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
    document.title = t('brand') + ' — Verify Before Pay';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    var sel = document.getElementById('langSelect');
    if (sel) sel.value = lang;
    localStorage.setItem('vbp-lang', lang);
    if (lastResult) render(lastResult);
  }

  function setLang(code) {
    lang = code;
    var jobs = [loadLang(code).catch(function () { return {}; })];
    if (!Object.keys(fallback).length) jobs.push(loadLang('en').catch(function () { return {}; }));
    Promise.all(jobs).then(function (res) {
      strings = res[0];
      if (res[1]) fallback = res[1];
      if (code === 'en') fallback = strings;
      applyLang();
    });
  }

  function shareText(r) {
    var level = r.level === 'high' ? t('levelHigh') : r.level === 'verify' ? t('levelVerify') : t('levelNone');
    var lines = [t('shareTitle'), level, t('scoreLabel') + ': ' + r.score + '/100',
      t('domainLabel') + ' ' + (r.registrableDomain || r.input)];
    r.indicators.slice(0, 5).forEach(function (i) { lines.push('• ' + t('ind_' + i.id + '_t')); });
    lines.push(location.origin + location.pathname + '?lang=' + lang + '&url=' + encodeURIComponent(r.input));
    return lines.join('\n');
  }

  function render(r) {
    lastResult = r;
    var box = document.getElementById('result');
    var levelText = r.level === 'high' ? t('levelHigh') : r.level === 'verify' ? t('levelVerify') : t('levelNone');
    var advice = r.level === 'high' ? t('adviceHigh') : r.level === 'verify' ? t('adviceVerify') : t('adviceNone');
    var color = r.level === 'high' ? 'var(--red)' : r.level === 'verify' ? 'var(--amber)' : 'var(--green)';
    var sevLabel = { high: t('sevHigh'), medium: t('sevMedium'), low: t('sevLow') };
    var inds = r.indicators.map(function (i) {
      return '<div class="ind ' + i.severity + '"><b>' + esc(t('ind_' + i.id + '_t')) +
        '<span class="sev ' + i.severity + '">' + esc(sevLabel[i.severity]) + '</span></b><p>' +
        esc(t('ind_' + i.id + '_d')) + '</p>' +
        (i.detail ? '<div class="detail">' + esc(i.detail) + '</div>' : '') + '</div>';
    }).join('');
    box.innerHTML =
      '<div class="result-head">' +
        '<div class="gauge" style="--p:' + r.score + ';--gc:' + color + '"><div class="gauge-inner"><div><b>' +
          r.score + '</b><span>' + esc(t('scoreLabel')) + ' /100</span></div></div></div>' +
        '<div><div class="level ' + r.level + '">' + esc(levelText) + '</div>' +
        '<div class="host-line">' + esc(t('domainLabel')) + ' <b>' + esc(r.registrableDomain || '—') + '</b></div>' +
        '<div class="host-line">' + esc(r.input) + '</div></div>' +
      '</div>' +
      (inds ? '<div class="indicators">' + inds + '</div>' : '') +
      '<div class="advice">' + esc(advice) + '</div>' +
      '<div class="share-row">' +
        '<button class="btn secondary" type="button" id="copyBtn">' + esc(t('copyBtn')) + '</button>' +
        '<a class="btn secondary" target="_blank" rel="noopener" href="https://wa.me/?text=' +
          encodeURIComponent(shareText(r)) + '">' + esc(t('waBtn')) + '</a>' +
        '<a class="btn secondary" href="report.html?url=' + encodeURIComponent(r.input) + '">' + esc(t('reportBtn')) + '</a>' +
      '</div>';
    box.classList.add('show');
    document.getElementById('copyBtn').addEventListener('click', function () {
      var btn = this;
      navigator.clipboard.writeText(shareText(r)).then(function () {
        btn.textContent = t('copied');
        setTimeout(function () { btn.textContent = t('copyBtn'); }, 2000);
      });
    });
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function run() {
    var v = document.getElementById('urlInput').value.trim();
    if (!v) { alert(t('emptyAlert')); return; }
    render(window.VerifyChecker.analyze(v));
  }

  // Language selector
  var sel = document.getElementById('langSelect');
  if (sel) {
    Object.keys(LANGS).forEach(function (code) {
      var o = document.createElement('option');
      o.value = code; o.textContent = LANGS[code];
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { setLang(sel.value); });
  }

  document.getElementById('checkBtn').addEventListener('click', run);
  document.getElementById('urlInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') run();
  });
  document.querySelectorAll('[data-example]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.getElementById('urlInput').value = b.getAttribute('data-example');
      run();
    });
  });

  // PWA install prompt
  var deferredPrompt = null;
  var installBtn = document.getElementById('installBtn');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) installBtn.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () {
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  });
  window.addEventListener('appinstalled', function () {
    if (installBtn) installBtn.hidden = true;
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  setLang(lang);
  var preset = new URLSearchParams(location.search).get('url');
  if (preset) {
    document.getElementById('urlInput').value = preset;
    setTimeout(run, 600);
  }
})();
