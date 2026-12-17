# Discover Visually — The Open Page

Static HTML for GitHub Pages. Edit scripts/catalog.py for the book list, edition identifiers, age ranges and sample sequences. scripts/build.py generates the published HTML, assets/catalog-data.js and sitemap. Run from the repository root with Python 3.10+ and Node 20+.

    python3 -B scripts/build.py
    npm run validate
    npm run check:commerce
    git diff --check
    npm run dev

The initial six home slots are set by featured in scripts/build.py. Keep data, output, images and tests in sync. Never invent reviews or show sample pages from a different edition. Local cover files use the numerical edition key. Original full resolution spreads are used by the viewer.
The single active CSS and JS entrypoints are assets/homepage.css and assets/homepage.js. Legacy shelf and bundle scripts are not part of this design. Test the menu, carousel, filters, links, zoom and sticky purchase bar in a browser before release. Main deploys with .github/workflows/pages.yml.

Anonymous browser session counters can be inspected with DVCommerceMetrics.snapshot(). The dv:commerce event includes placement, book ID and action. No external analytics collector is configured. The newsletter uses FormSubmit.

## Book discovery

The catalogue at /books/ has a carousel and grid. The browser stores favourite IDs and the layout preference locally. /books/?saved=1 shows favourites and /books/?gift=1 runs the three-question gift finder. The page history retains filters and carousel position. Use /books/?book=slug to select a book on a fresh carousel.

Edit scripts/experience.py for themes, synonyms, activities and preview information. Use assets/scenes for decorative illustrations and assets/shares for social cards. Only verified edition spreads should use the Sample pages label. Illustration galleries and original Web previews live in assets/studio. Replace these with full spreads when the relevant final edition becomes available. Check the mobile single-page split and desktop spread before publishing.

## Book page search and editorial checks

Edit scripts/reader_guides.txt to change a book’s search title, summary, family reading prompt, questions and three related titles. Match the numeric key in scripts/catalog.py. Review the content against the current edition whenever its ASIN changes. Keep sample captions in scripts/reader_guides.py in the same order as the images. The build renders visible answers in native HTML disclosures and generates Book and BreadcrumbList JSON-LD from the same catalogue. Run npm run check:commerce after rebuilding to check links, preview counts, guide uniqueness and metadata.

## Featured books on the homepage

The hero advances every three seconds, with eight seconds after a manual selection. Vertical touch scrolling does not disable playback. Explicit pauses and reduced motion take precedence. The selected
book is retained in browser history. The lens uses the full spread from
data-original, which must correspond to the displayed preview. To update the
art, replace the matching assets/living/panorama-{edition number}.webp.

Use console.table(DVCommerceMetrics.heroReport()) to inspect this tab's session.
Rows are grouped by book and viewport (mobile up to 820 CSS pixels). A scene
counts after 500 ms at 35% visibility or more. Manual selections, sample opens,
page changes and Amazon clicks have separate counts. The after-browse count
requires navigating the preview for that title before clicking a hero or reader
Amazon link on this page. Clicks per 100 views is a ratio, not a unique-visitor
conversion rate. No purchase data is available.

The local dataLayer queue exposes dv_hero_impression, dv_hero_book_select,
dv_hero_sample_open, dv_hero_sample_browse and dv_hero_amazon_click, with
book_id, device_type, placement and after_browse. No central collector is
configured. Before enabling network analytics, update the privacy notice and
configure consent as appropriate.

### Navigation and discovery

Edit the shared header, age ranges, book section links and footer in `scripts/navigation.py`. Run `python -B scripts/build.py` after catalog changes. It also regenerates the inline search directory in `assets/homepage.js`. The reader age lasts for one tab session. Recent books and saved IDs stay in this browser. Shared links use a snapshot of numeric catalog IDs in `/books/?list=14.6`, so keep these IDs stable.
