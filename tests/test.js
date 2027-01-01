'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { analyze, levenshtein, registrable } = require('../checker.js');

let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }
function has(r, id) { return r.indicators.some(i => i.id === id); }

// Levenshtein / registrable
ok(levenshtein('paypal', 'paypal') === 0, 'lev 0');
ok(levenshtein('paypa1', 'paypal') === 1, 'lev 1');
ok(levenshtein('google', 'gogle') === 1, 'lev deletion');
ok(registrable('www.google.com') === 'google.com', 'reg com');
ok(registrable('shop.example.com.eg') === 'example.com.eg', 'reg com.eg');
ok(registrable('185.220.10.4') === '185.220.10.4', 'reg ip');

// Clean official sites: no indicators, level none (never "safe")
for (const u of ['https://www.google.com', 'https://www.paypal.com/signin',
                 'https://www.vodafone.com.eg', 'https://github.com/Mahmoudayad0',
                 'https://www.amazon.eg/dp/B123']) {
  const r = analyze(u);
  ok(r.level === 'none' && r.score === 0, 'clean: ' + u + ' got ' + JSON.stringify(r.indicators));
}

// Brand impersonation variants
ok(has(analyze('https://paypa1-secure-login.xyz/verify'), 'brandImpersonation'), 'paypa1 impersonation');
ok(has(analyze('https://paypal-secure.com/login'), 'brandImpersonation'), 'paypal-secure impersonation');
ok(has(analyze('https://g00gle-verify.top/'), 'brandImpersonation'), 'g00gle impersonation');
ok(has(analyze('https://vodafone-eg-bonus.click/claim'), 'brandImpersonation'), 'vodafone impersonation');
ok(has(analyze('https://paypal.com.evil-site.com/login'), 'brandInSubdomain'), 'brand in subdomain');
ok(analyze('https://paypa1-secure-login.xyz/verify').level === 'high', 'impersonation combo = high');

// Scheme / structure attacks
ok(has(analyze('javascript:alert(1)'), 'dangerousScheme'), 'javascript scheme');
ok(has(analyze('data:text/html;base64,PHNjcmlwdD4='), 'dangerousScheme'), 'data scheme');
ok(has(analyze('https://google.com@evil.com/login'), 'credentials'), '@ trick');
ok(has(analyze('http://185.220.10.4/whatsapp-otp'), 'ipHost'), 'ip host');
ok(analyze('http://185.220.10.4/whatsapp-otp').level === 'high', 'ip+http+otp = high');
ok(has(analyze('https://xn--pypal-4ve.com/'), 'punycode'), 'punycode');
ok(has(analyze('http://example.com/login'), 'http'), 'http flagged');
ok(!has(analyze('https://example.com/'), 'http'), 'https not flagged');

// TLD / shortener / hosting / port / download / redirect / keywords
ok(has(analyze('https://free-prize-winner.xyz/claim'), 'suspiciousTld'), 'xyz tld');
ok(has(analyze('https://bit.ly/3abcXYZ'), 'shortener'), 'bit.ly shortener');
ok(has(analyze('https://login-verify.blogspot.com/'), 'freeHosting'), 'blogspot hosting');
ok(has(analyze('https://example.com:8443/login'), 'oddPort'), 'odd port');
ok(!has(analyze('https://example.com:443/'), 'oddPort'), '443 ok');
ok(has(analyze('https://example.com/update.apk'), 'download'), 'apk download');
ok(has(analyze('https://example.com/setup.exe?x=1'), 'download'), 'exe download');
ok(has(analyze('https://example.com/?redirect=https://evil.com'), 'redirectParam'), 'redirect param');
ok(has(analyze('https://example.com/wallet-seed-recovery'), 'keywords'), 'wallet keywords');
ok(has(analyze('https://a.b.c.d.example.com/'), 'manySubdomains'), 'many subdomains');
ok(has(analyze('https://secure-login-verify-2026.com/'), 'hyphensNumbers'), 'hyphens/numbers');
ok(has(analyze('https://example.com/' + 'a'.repeat(140)), 'longUrl'), 'long url');
ok(has(analyze('https://example.com/%41%42%43%44%45%46%47%48'), 'encoded'), 'encoded chars');

// Invalid input
ok(analyze('').level === 'high', 'empty = high');
ok(has(analyze('not a link at all'), 'invalid'), 'spaces invalid');
ok(has(analyze('https://nodot'), 'invalid'), 'no dot invalid');

// Bare domain input is accepted
ok(analyze('google.com').level === 'none', 'bare domain');
ok(analyze('paypa1.xyz').level !== 'none', 'bare suspicious domain');

// Score/level sanity + never claims safe/scam
const r = analyze('https://bit.ly/abc');
ok(r.level === 'verify', 'shortener alone = verify');
ok(!JSON.stringify(r).match(/"safe"|"scam"/), 'no safe/scam verdict strings');

// ---- i18n: every one of the 51 languages has every key ----
const LANGS = ['ar','fa','af','id','ms','ca','cs','da','de','et','en','es','fil','fr','hr','it','ku','lv','lt','hu','nl','no','pl','pt','ru','ro','sq','sl','sk','fi','sv','sw','vi','tr','ur','el','bg','mk','sr','uk','ka','he','ne','hi','bn','ml','th','ko','ja','zh-CN','zh-TW'];
ok(LANGS.length === 51, '51 languages listed');
const en = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'langs', 'en.json'), 'utf8'));
const enKeys = Object.keys(en).sort();
ok(enKeys.length >= 100, 'en has >=100 keys: ' + enKeys.length);
for (const code of LANGS) {
  const file = path.join(__dirname, '..', 'langs', code + '.json');
  ok(fs.existsSync(file), 'lang file exists: ' + code);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepStrictEqual(Object.keys(data).sort(), enKeys, 'key set mismatch: ' + code); n++;
  for (const k of enKeys) ok(typeof data[k] === 'string' && data[k].trim().length > 0, code + ' empty key ' + k);
  // indicator explanations present for every indicator id the checker can emit
  for (const id of ['invalid','dangerousScheme','credentials','ipHost','punycode','nonAscii','http','brandImpersonation','brandInSubdomain','suspiciousTld','shortener','freeHosting','manySubdomains','hyphensNumbers','longUrl','keywords','oddPort','download','redirectParam','encoded']) {
    ok(data['ind_' + id + '_t'] && data['ind_' + id + '_d'], code + ' indicator text ' + id);
  }
}

// PWA assets
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
ok(manifest.display === 'standalone', 'manifest standalone');
ok(manifest.icons.length >= 3, 'manifest icons');
for (const icon of manifest.icons) ok(fs.existsSync(path.join(root, icon.src)), 'icon exists ' + icon.src);
ok(fs.existsSync(path.join(root, 'sw.js')), 'service worker exists');
ok(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('manifest.json'), 'index links manifest');

console.log('ALL TESTS PASSED: ' + n + ' assertions');
