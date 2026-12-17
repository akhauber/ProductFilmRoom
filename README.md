# Product Film Room

React and Vite site for Product Film Room episodes.

```
npm install
npm run dev      # local site
npm run build    # production build in dist/
```

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.
One-time setup: in the repository, open Settings > Pages and set Source to **GitHub Actions**.

Files in `public/` must be referenced through `asset('/path')` from `src/lib/asset.js`,
because Pages serves the site from `/ProductFilmRoom/`.

## Adding an episode

Add an entry to the top of `src/data/episodes.js`. Its tape is drawn from that data:
spine (`spineTitle`), cover (`coverPath` or `graphicPath`, `title`, `subtitle`), back
(`description`), and inside the lid (the first paragraph of `content`).

## The 3D shelf

`src/components/shelf3d/`

- `layouts.js`: Shelf, Skewed, Wave and Arc, one small function each
- `tapeCase.js`: the case, cassette and plastic
- `textures.js`: printed labels, covers and wear
- `hologram.js`: the rainbow seal
- `ShelfScene.js`: movement, dragging and the close-up. `MIN_TAPES` sets how many blank tapes pad the row.

Browsers without WebGL get the original flat shelf.
