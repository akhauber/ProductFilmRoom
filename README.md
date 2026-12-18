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

Save artwork as WebP, about 1200px wide for `graphicPath` and 1024px for `coverPath`. The
original PNGs are 20 times heavier and are kept only as masters.

Put `[CHART1]` on its own line in `content` to place a chart, and start the closing paragraph
with `Takeaway:` to turn it into the yellow note. New chart pages in `public/charts/` should
link `paper.css` after their own styles to match the page.

## The 3D home page

`src/components/home3d/`

- `RoomScene.js`: camera, lights and the zoom into the bookcase
- `props.js`: TV, cart and VCRs
- `board.js`: the wall of logos, notes, photos and string. Edit what it says in `src/data/board.js`
- `screen.js`: the title card, static and episode artwork on the TV
- `walls.js`: panelling, carpet and light through the blinds

## The 3D shelf

`src/components/shelf3d/`

- `layouts.js`: Shelf, Skewed and Arc, one small function each
- `bookcase.js`: the bookcase, shared with the home page
- `tapeCase.js`: the case, cassette and plastic
- `textures.js`: printed labels, covers and wear
- `hologram.js`: the rainbow seal
- `ShelfScene.js`: movement, dragging and the close-up

`MIN_TAPES` in `layouts.js` sets how many blank tapes pad the row.

Browsers without WebGL get the original flat home page and shelf.
