#!/usr/bin/env python3
"""Idempotent SEO patch for Verify Before Pay. Edits existing files in place,
preserving Search Console verification meta and AdSense script."""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent
BASE = "https://verify-before-pay.vercel.app"
LANGS = "ar fa af id ms ca cs da de et en es fil fr hr it ku lv lt hu nl no pl pt ru ro sq sl sk fi sv sw vi tr ur el bg mk sr uk ka he ne hi bn ml th ko ja zh-CN zh-TW".split()
GUIDES = ["whatsapp-code-scam","fake-bank-sms","fake-job-scam","crypto-wallet-scam","fake-shopping-offers"]

def read(p): return (ROOT/p).read_text(encoding="utf-8")
def write(p,s): (ROOT/p).write_text(s,encoding="utf-8"); print("edited",p)

# ---- index.html ----
s = read("index.html")
if "hreflang" not in s:
    alts = "\n".join(f'<link rel="alternate" hreflang="{c}" href="{BASE}/?lang={c}">' for c in LANGS)
    alts += f'\n<link rel="alternate" hreflang="x-default" href="{BASE}/">'
    s = s.replace("</head>", alts + "\n</head>", 1)
if 'rel="canonical"' not in s:
    s = s.replace("</head>", f'<link rel="canonical" href="{BASE}/">\n</head>', 1)
# complete OG/Twitter with absolute URLs
s = s.replace('content="og-cover.svg"', f'content="{BASE}/og-cover.svg"')
extra = []
if "og:url" not in s: extra.append(f'<meta property="og:url" content="{BASE}/">')
if "og:locale" not in s: extra.append('<meta property="og:locale" content="ar_EG">\n<meta property="og:locale:alternate" content="en_US">')
if "og:site_name" not in s: extra.append('<meta property="og:site_name" content="Verify Before Pay">')
if "twitter:title" not in s: extra.append('<meta name="twitter:title" content="Verify Before Pay — اتأكد قبل ما تدفع">\n<meta name="twitter:description" content="Free scam-link checker in 51 languages. Paste a suspicious link and see its risk signs before you pay or type your password.">\n<meta name="twitter:image" content="%s/og-cover.svg">' % BASE)
if "keywords" not in s: extra.append('<meta name="keywords" content="scam link checker, phishing checker, verify link, fake bank sms, whatsapp code scam, فحص روابط النصب, اتأكد قبل ما تدفع">')
if extra: s = s.replace("</head>", "\n".join(extra) + "\n</head>", 1)
# richer JSON-LD: WebApplication (all 51 langs) + FAQPage
if "FAQPage" not in s:
    faq = ('<script type="application/ld+json">\n'
      '{"@context":"https://schema.org","@type":"FAQPage","inLanguage":["ar","en"],"mainEntity":['
      '{"@type":"Question","name":"Does this checker say a site is safe or a scam?","acceptedAnswer":{"@type":"Answer","text":"No. It shows observable risk signs in the link itself. No signs is not a guarantee of safety, and signs are not proof of a scam, but they are a strong reason to verify with the official source before paying."}},'
      '{"@type":"Question","name":"Is the link I check stored anywhere?","acceptedAnswer":{"@type":"Answer","text":"No. The analysis runs entirely in your browser with JavaScript. Nothing is sent to a server."}},'
      '{"@type":"Question","name":"I already paid or typed my password. What should I do?","acceptedAnswer":{"@type":"Answer","text":"Change your password immediately from the official site, enable two-step verification, call your bank using the number on the back of your card to stop transactions, and report it to your local cybercrime unit."}},'
      '{"@type":"Question","name":"Is Verify Before Pay free?","acceptedAnswer":{"@type":"Answer","text":"Yes, checking is completely free in 51 languages, with no sign-up. The site may show ads to keep running; ads never affect the check result."}}]}\n</script>')
    s = s.replace("</head>", faq + "\n</head>", 1)
s = s.replace('"inLanguage":["ar","en"]', '"inLanguage":[' + ",".join(f'"{c}"' for c in LANGS) + ']')
if '"url":"https://verify-before-pay.vercel.app/"' not in s:
    s = s.replace('"operatingSystem":"Web"', f'"operatingSystem":"Web","url":"{BASE}/","browserRequirements":"Requires JavaScript"')
# English guide links next to Arabic ones (both languages visible)
en_titles = {"whatsapp-code-scam":"WhatsApp code theft","fake-bank-sms":"Fake bank SMS","fake-job-scam":"Fake job ads","crypto-wallet-scam":"Crypto wallet scams","fake-shopping-offers":"Fake shopping offers"}
for g in GUIDES:
    if f"guides/en/{g}.html" not in s:
        s = s.replace(f'href="guides/{g}.html">اقرأ الدليل ←</a>',
                      f'href="guides/{g}.html">اقرأ الدليل ←</a> · <a class="more" href="guides/en/{g}.html" hreflang="en">English: {en_titles[g]} →</a>')
write("index.html", s)

# ---- Arabic guides: canonical + hreflang pair + og:url/image + twitter ----
for g in GUIDES:
    p = f"guides/{g}.html"; s = read(p)
    add = []
    if 'rel="canonical"' not in s: add.append(f'<link rel="canonical" href="{BASE}/guides/{g}.html">')
    if "hreflang" not in s:
        add.append(f'<link rel="alternate" hreflang="ar" href="{BASE}/guides/{g}.html">')
        add.append(f'<link rel="alternate" hreflang="en" href="{BASE}/guides/en/{g}.html">')
        add.append(f'<link rel="alternate" hreflang="x-default" href="{BASE}/guides/en/{g}.html">')
    if "og:url" not in s: add.append(f'<meta property="og:url" content="{BASE}/guides/{g}.html">\n<meta property="og:image" content="{BASE}/og-cover.svg">\n<meta name="twitter:card" content="summary_large_image">')
    if add: s = s.replace("</head>", "\n".join(add) + "\n</head>", 1)
    s = s.replace("الأدلة التفصيلية متاحة حاليًا بالعربية",
                  f'الأدلة التفصيلية بالعربية والإنجليزية • <a href="en/{g}.html" hreflang="en">Read in English</a>')
    write(p, s)

# ---- app.js: share link carries checked url + language (share-result landing) ----
s = read("app.js")
old = "lines.push(location.href.split('#')[0]);"
new = ("lines.push(location.origin + location.pathname + '?lang=' + lang + '&url=' + encodeURIComponent(r.input));")
if old in s: s = s.replace(old, new); write("app.js", s)
print("SEO patch applied.")
