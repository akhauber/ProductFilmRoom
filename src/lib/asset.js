// Files in /public are served from the site's base path, which on GitHub Pages
// is "/ProductFilmRoom/" rather than "/". Wrap every /public path in asset().
export const asset = (path) => import.meta.env.BASE_URL + path.replace(/^\//, '')
