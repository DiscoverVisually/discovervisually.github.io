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
