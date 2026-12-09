# Faruk Ajanović portfolio, drill-down version (site-v2)

A separate copy of the portfolio, built as an interactive "drill-down" site.
The live site (`ajanovicfaruk.github.io`, repo in `D:\Brain\Portfolio\site`) is **not** changed by this folder.

Plain HTML, CSS and JS. No framework, no build step.

## Levels
1. **Landing** (`#/`): name, title, numbers, 6 tiles. Hover a tile for a one-line preview.
2. **Section** (`#/projects`, `#/tools`, `#/approach`, `#/experience`, `#/about`, `#/contact`): click a tile and it grows to full screen.
3. **Item** (`#/projects/uqda`, `#/tools/clashreport`, `#/experience/fdp`): large image, side panel, tabs at the bottom.

Always visible: **All projects** (plain list, `#/list`) and **Download CV**.
Every view has its own link, e.g. `#/projects/uqda/ext` opens the Al Uqda exterior images.
Old links from the previous site (`#project-uqda`, `#tools-revit`, `#design` ...) are forwarded.

## Editing content
All text, projects, tools, experience and image names are in **`data/portfolio.json`**. You don't need to touch the code.

- Project image: `{"src": "uqda-1", "tab": "ext", "size": [800, 533], "alt": "..."}`.
  `src` is the base name in `assets/img` (the site loads `uqda-1-800.webp` / `uqda-1-1600.webp`).
  `tab` decides which bottom tab it appears in: `ext` Exterior, `int` Interiors, `site` Site, `dwg` Drawings (shown on a light background).
  A tab only appears when it has at least one image. The first image is the cover.
- Text in `[square brackets]` shows as a yellow placeholder, so it's easy to find what still needs filling in.
- Tool images are full paths (`assets/img/clashreport-2.webp`).

After editing, check the JSON is still valid (VS Code underlines mistakes in red).

## Running it on your PC
The site loads `data/portfolio.json`, which browsers block when you double-click `index.html`. Start a small local server instead:

```powershell
py -3 -m http.server 8765 --directory D:\Brain\Portfolio\site-v2
```

Then open http://localhost:8765/ . Stop the server with Ctrl+C.

## Files
```
index.html            short shell + fallback text (name, CV, email, phone) if the script can't load
data/portfolio.json   ALL content
assets/css/app.css    styling (colours at the top in :root)
assets/js/app.js      links, views, transitions
assets/img, cv, downloads, terms.html   copied from the live site
```
After changing `app.css` or `app.js`, bump `?v=` in `index.html` so browsers fetch the new file.
