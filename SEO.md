# SEO instructions for https://www.dudins.lv/

One item = one commit, in this order. "OWNER" items wait for the owner's decision (section B).
Match on the quoted markup, not line numbers, because the files are being edited.

## Checked on 2026-12-28
- `https://www.dudins.lv/` returns 200 with a valid certificate on GitHub's IPs; `http` redirects (301). Public DNS (1.1.1.1, 8.8.8.8) is correct. The analysis PC still resolved an old server (208.94.118.249: certificate error, 503), so "not secure" there is most likely a stale DNS cache (`ipconfig /flushdns`, or wait). No certificate needs to be bought.
- `/bubble-fix/bubble.html`: 404. `/robots.txt`, `/sitemap.xml`: 404. `/README.md`: 200.
- CodePen links return 403 to scripts (bot protection), so check them by hand in a browser.

## A. Ready to do

1. **Fix the broken bubble-fix link.** Pages is off for `edudins/bubble-fix`, and this custom domain belongs to the `portfolio` repo, so `/bubble-fix/...` on it will not serve that repo. Replace `href="/bubble-fix/bubble.html"` with `href="https://github.com/edudins/bubble-fix"`. (A live demo instead: see B1.)

2. **Title.** Replace `<title>dudonart</title>` with
   `<title>Edgars Dūdiņš | Agentic Solutions Engineer</title>`

3. **Language.** Replace `<html>` with `<html lang="lv">` (owner's choice).

4. **Meta description.** Add after `<title>`:
   `<meta name="description" content="Portfolio of Edgars Dūdiņš, a professional agentic solutions engineer. See selected web projects and get in touch by email, GitHub or LinkedIn.">`

5. **Canonical.** Add: `<link rel="canonical" href="https://www.dudins.lv/">`

6. **Open Graph and Twitter card.** Add to `<head>`:
   ```html
   <meta property="og:type" content="website">
   <meta property="og:url" content="https://www.dudins.lv/">
   <meta property="og:title" content="Edgars Dūdiņš | Agentic Solutions Engineer">
   <meta property="og:description" content="Portfolio of Edgars Dūdiņš: selected web projects and contact details.">
   <meta property="og:image" content="https://www.dudins.lv/img/profile.png">
   <meta property="og:image:alt" content="Portrait of Edgars Dūdiņš">
   <meta name="twitter:card" content="summary">
   ```

7. **Structured data.** Add to `<head>`:
   ```html
   <script type="application/ld+json">
   {
     "@context": "https://schema.org",
     "@type": "Person",
     "name": "Edgars Dūdiņš",
     "jobTitle": "Agentic Solutions Engineer",
     "url": "https://www.dudins.lv/",
     "image": "https://www.dudins.lv/img/profile.png",
     "sameAs": [
       "https://github.com/edudins",
       "https://www.linkedin.com/in/edgars-dudins-42a98217/",
       "https://twitter.com/Ed64064277",
       "https://codepen.io/dudonart"
     ]
   }
   </script>
   ```

8. **Alt text.** Replace each `alt`:
   - `screen1.png`: `alt="bubble-fix: coloured circles scattered on a pale blue canvas"`
   - `screen2.png`: `alt="talent-application: a four-step application form for a fictional talent agency, with thorough input checks"`
   - `screen3.png`: `alt="product-landing-page: a Tesla product page with a video and three pricing cards"`
   - `screen4.png`: `alt="technical-documentation-page: PHP documentation with a sidebar menu and code examples"`
   - `profile.png`: `alt="Portrait of Edgars Dūdiņš"`

9. **robots.txt.** New file in the root:
   ```
   User-agent: *
   Allow: /

   Sitemap: https://www.dudins.lv/sitemap.xml
   ```

10. **sitemap.xml.** New file in the root:
    ```xml
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://www.dudins.lv/</loc></url>
    </urlset>
    ```

11. **Landmarks.** Change `<section id="navbar">...</section>` to `<nav id="navbar" aria-label="Main">...</nav>`. Wrap the three other sections in `<main>...</main>`. Ids stay, so CSS keeps working.

12. **Headings.** Replace `<h2 class="work-title">&emsp;Some of my projects:&emsp;</h2>` with `<h2 class="work-title">Some of my projects</h2>`. Add `padding: 0 1rem;` to `.work-title`.

13. **Image dimensions and lazy loading** (less layout shift).
    - Each screenshot: add `width="1000" height="475" loading="lazy"` (screen1: `height="474"`).
    - Portrait: add `width="400" height="602" loading="lazy"`.
    - In CSS add `height: auto;` to the `img` rule and check the tiles and portrait at desktop and below 900px.

14. **Compress images** (about 790 KB of PNG). Convert to WebP: screenshots resized to 800px wide (quality about 80), portrait kept at 400x602. Aim for under 200 KB total. Update `src` and the `width`/`height` from item 13 (800x380; 800x379 for screen1). Keep `img/profile.png`, which items 6 and 7 use.

15. **Font loading.** Before the Google Fonts `<link>` add:
    ```html
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    ```

16. **Drop the render-blocking Font Awesome kit.** Replace the four `<em class="fa...">` icons with inline SVGs (`aria-hidden="true" width="1em" height="1em" fill="currentColor"`; Font Awesome Free SVGs, keep their licence comment), then delete the `kit.fontawesome.com` script. Downloading the SVG files needs the owner's OK.

17. **External link safety.** Add `rel="noopener"` to every `target="_blank"` link.

18. **Reduced motion** (accessibility; little SEO effect). Add to `stylesheet.css`:
    ```css
    @media (prefers-reduced-motion: reduce) {
        html { scroll-behavior: auto; }
        * { transition: none !important; }
    }
    ```

19. **After publishing (owner, in a browser).** Add the site to Google Search Console (DNS verification), submit `sitemap.xml`, request indexing, and test the page in Google's Rich Results Test.

## B. OWNER decisions

1. **bubble-fix live demo?** Turn on Pages in the `bubble-fix` repo, then link `https://edudins.github.io/bubble-fix/bubble.html` (replaces A1's URL).
2. **README.md is public at `/README.md` and says "junior software developer"**, which conflicts with the page. Give new wording, or add `- README.md` to `exclude` in `_config.yml` (the text stays visible on GitHub).
3. **Name in the H1?** Proposed: `Hello, my name is <em>Edgars Dūdiņš</em>.` (helps name searches).
4. **Share image.** A 1200x630 `img/og-image.png` would preview better than the portrait. If approved, update `og:image` and set `twitter:card` to `summary_large_image`.
5. **Real content.** The page has very little text. A short "About" paragraph and one line per project, written or approved by the owner, would help ranking most. Agents must not invent it.
6. **Projects.** Keep the CodePen exercises (one uses Tesla branding), or feature work that reflects the current job title?
7. **Email in structured data.** Item 7 leaves it out to limit scraping. Add an `email` property only if the owner wants it there.
