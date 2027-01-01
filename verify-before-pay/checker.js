/* Verify Before Pay — client-side URL risk-indicator analysis.
   No network requests. Never declares a site "safe" or "scam":
   it only reports observable risk indicators with explanations. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VerifyChecker = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SUSPICIOUS_TLDS = ['zip','mov','top','xyz','click','loan','work','buzz','gq','tk','ml','cf','ga','icu','rest','quest','cyou','sbs','cfd','bond','lol','mom','pics','monster','cam','country','kim','men','party','review','science','trade','webcam','win','bid','date','download','faith','racing','stream','accountant','cricket','xin','wang','su','pw','cc'];

  var SHORTENERS = ['bit.ly','tinyurl.com','t.co','goo.gl','ow.ly','is.gd','buff.ly','rebrand.ly','cutt.ly','shorturl.at','rb.gy','tiny.cc','s.id','v.gd','qr.ae','adf.ly','bc.vc','shorte.st','clk.sh','za.gl','soo.gd','t.ly','bl.ink','short.io','dub.sh','x.co','yourls.org'];

  var FREE_HOSTING = ['blogspot.com','wordpress.com','github.io','vercel.app','netlify.app','pages.dev','web.app','firebaseapp.com','wixsite.com','weebly.com','000webhostapp.com','repl.co','replit.app','glitch.me','herokuapp.com','azurewebsites.net','cloudfront.net','s3.amazonaws.com','storage.googleapis.com','sites.google.com','docs.google.com','forms.gle','typeform.com','jotform.com','surveymonkey.com','wufoo.com','formstack.com'];

  var BRANDS = {
    paypal:['paypal.com'], google:['google.com','google.com.eg','youtube.com','gmail.com'],
    facebook:['facebook.com','fb.com','meta.com'], instagram:['instagram.com'],
    whatsapp:['whatsapp.com','wa.me'], amazon:['amazon.com','amazon.eg','amazon.sa','amazon.ae'],
    apple:['apple.com','icloud.com'], microsoft:['microsoft.com','live.com','outlook.com','office.com'],
    netflix:['netflix.com'], binance:['binance.com'], vodafone:['vodafone.com.eg','vodafone.com'],
    orange:['orange.eg','orange.com'], etisalat:['etisalat.eg','eand.com.eg'],
    telegram:['telegram.org','t.me'], tiktok:['tiktok.com'], linkedin:['linkedin.com'],
    ebay:['ebay.com'], alibaba:['alibaba.com'], dhl:['dhl.com'], fedex:['fedex.com'],
    aramex:['aramex.com'], steam:['steampowered.com','steamcommunity.com'],
    roblox:['roblox.com'], minepi:['minepi.com'], cib:['cibeg.com'],
    nbe:['nbe.com.eg'], banque:['banquemisr.com'], instapay:['instapay.eg'],
    fawry:['fawry.com'], shopee:['shopee.com'], noon:['noon.com'],
    jumia:['jumia.com.eg','jumia.com'], talabat:['talabat.com'], uber:['uber.com'],
    careem:['careem.com'], booking:['booking.com'], airbnb:['airbnb.com'],
    spotify:['spotify.com'], twitter:['twitter.com','x.com'], snapchat:['snapchat.com'],
    discord:['discord.com'], twitch:['twitch.tv'], adobe:['adobe.com'],
    samsung:['samsung.com'], huawei:['huawei.com'], xiaomi:['mi.com','xiaomi.com']
  };

  var KEYWORDS = ['login','signin','sign-in','verify','verification','wallet','password','passwd','otp','seed','recovery','prize','winner','free','bonus','claim','airdrop','urgent','suspended','locked','confirm','update-account','secure-login','banking','gift-card','giveaway','lottery','jackpot','earn-money','double-your','investment-return','guaranteed-profit','kyc','unlock','reactivate','validate','authenticate','credential'];

  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    }
    return d[m][n];
  }

  function registrable(host) {
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host;
    var parts = host.split('.');
    if (parts.length <= 2) return host;
    // common two-part public suffixes
    var two = parts.slice(-2).join('.');
    if (/^(com|net|org|gov|edu|co|ac)\.[a-z]{2}$/.test(two)) return parts.slice(-3).join('.');
    return two;
  }

  var SEVERITY = { invalid:'high', dangerousScheme:'high', credentials:'high', ipHost:'high',
    punycode:'high', nonAscii:'medium', http:'medium', brandImpersonation:'high',
    brandInSubdomain:'high', suspiciousTld:'medium', shortener:'medium', freeHosting:'low',
    manySubdomains:'medium', hyphensNumbers:'low', longUrl:'low', keywords:'medium',
    oddPort:'medium', download:'high', redirectParam:'medium', encoded:'low' };

  function analyze(input) {
    var raw = String(input == null ? '' : input).trim();
    var indicators = [];
    function add(id, detail) {
      indicators.push({ id: id, severity: SEVERITY[id] || 'medium', detail: detail || '' });
    }
    if (!raw || /\s/.test(raw)) { add('invalid'); return finish(raw, null, indicators); }

    var schemeMatch = raw.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
    if (schemeMatch && !/^https?$/i.test(schemeMatch[1])) {
      add('dangerousScheme', schemeMatch[1] + ':');
      return finish(raw, null, indicators);
    }
    var candidate = schemeMatch ? raw : 'https://' + raw;
    var url;
    try { url = new URL(candidate); } catch (e) { add('invalid'); return finish(raw, null, indicators); }
    if (!url.hostname || url.hostname.indexOf('.') === -1 && url.hostname !== 'localhost') {
      add('invalid'); return finish(raw, url, indicators);
    }

    var host = url.hostname.toLowerCase();
    var reg = registrable(host);
    var labels = host.split('.');
    var regLabels = reg.split('.');
    var mainLabel = regLabels[0];
    var tld = labels[labels.length - 1];
    var subLabels = labels.slice(0, labels.length - regLabels.length);

    if (url.username || url.password || /^[^/]*@/.test(candidate.replace(/^https?:\/\//, ''))) add('credentials');
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.indexOf(':') !== -1) add('ipHost', host);
    if (labels.some(function (l) { return l.indexOf('xn--') === 0; })) add('punycode', host);
    else if (/[^\x00-\x7F]/.test(host)) add('nonAscii', host);
    if (url.protocol === 'http:') add('http');
    if (SUSPICIOUS_TLDS.indexOf(tld) !== -1) add('suspiciousTld', '.' + tld);
    if (SHORTENERS.indexOf(reg) !== -1 || SHORTENERS.indexOf(host) !== -1) add('shortener', reg);
    if (FREE_HOSTING.some(function (h) { return host === h || host.endsWith('.' + h); })) add('freeHosting', reg);
    if (subLabels.length >= 3) add('manySubdomains', subLabels.join('.'));
    var hyphens = (mainLabel.match(/-/g) || []).length;
    var digits = (mainLabel.match(/\d/g) || []).length;
    if (hyphens >= 2 || digits >= 4 || (hyphens >= 1 && digits >= 2)) add('hyphensNumbers', mainLabel);
    if (raw.length > 120) add('longUrl', String(raw.length));
    if (url.port && url.port !== '80' && url.port !== '443') add('oddPort', url.port);
    if (/\.(apk|exe|scr|bat|cmd|msi|dmg|pkg|jar|com|pif|vbs|js)(\?|#|$)/i.test(url.pathname)) add('download', url.pathname.split('/').pop());
    var isOfficial = Object.keys(BRANDS).some(function (b) { return BRANDS[b].indexOf(reg) !== -1; });
    var hay = (host + url.pathname + url.search).toLowerCase();
    var foundKw = KEYWORDS.filter(function (k) { return hay.indexOf(k) !== -1; });
    if (foundKw.length && !isOfficial) add('keywords', foundKw.slice(0, 4).join(', '));
    if (/[?&](url|redirect|next|return|goto|dest|destination|target|link)=https?(%3a|:)/i.test(url.search)) add('redirectParam');
    var enc = (raw.match(/%[0-9a-fA-F]{2}/g) || []).length;
    if (enc >= 6) add('encoded', String(enc));

    // Brand impersonation
    var official = isOfficial;
    if (!official) {
      var squashed = mainLabel.replace(/[^a-z0-9]/g, '');
      Object.keys(BRANDS).forEach(function (brand) {
        if (indicators.some(function (i) { return i.id === 'brandImpersonation'; })) return;
        var dist = levenshtein(squashed, brand);
        var swapped = squashed.replace(/0/g,'o').replace(/1/g,'l').replace(/3/g,'e').replace(/5/g,'s');
        var contains = (squashed.indexOf(brand) !== -1 || swapped.indexOf(brand) !== -1) && squashed !== brand;
        if (contains || (brand.length >= 4 && dist > 0 && dist <= 2) || (swapped !== squashed && levenshtein(swapped, brand) <= 1)) {
          add('brandImpersonation', mainLabel + ' ~ ' + brand);
        }
      });
      var subJoined = subLabels.join('-').replace(/[^a-z0-9]/g, '');
      Object.keys(BRANDS).forEach(function (brand) {
        if (indicators.some(function (i) { return i.id === 'brandInSubdomain'; })) return;
        if (brand.length >= 4 && subJoined.indexOf(brand) !== -1) add('brandInSubdomain', subLabels.join('.') + ' ~ ' + brand);
      });
    }

    return finish(raw, url, indicators);
  }

  function finish(raw, url, indicators) {
    var weights = { high: 35, medium: 15, low: 5 };
    var score = Math.min(100, indicators.reduce(function (s, i) { return s + weights[i.severity]; }, 0));
    var hasHigh = indicators.some(function (i) { return i.severity === 'high'; });
    var level = (score >= 50 || (hasHigh && score >= 35)) ? 'high'
      : (indicators.length ? 'verify' : 'none');
    return {
      input: raw,
      host: url ? url.hostname : '',
      registrableDomain: url ? registrable(url.hostname.toLowerCase()) : '',
      protocol: url ? url.protocol.replace(':', '') : '',
      score: score,
      level: level, // 'high' | 'verify' | 'none' — never "safe"
      indicators: indicators
    };
  }

  return { analyze: analyze, levenshtein: levenshtein, registrable: registrable };
});
