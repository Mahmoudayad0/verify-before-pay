# SEO patch — Verify Before Pay
Apply in Termux (preserves Search Console meta + AdSense code):
  cd ~/verify-before-pay
  unzip -o ~/storage/downloads/verify-before-pay-seo-patch.zip
  python3 apply-seo.py
  git add -A && git commit -m "SEO: hreflang 51 langs, English guides, sitemap" && git push && npx -y vercel deploy --prod --yes
Then resubmit sitemap in Search Console.
