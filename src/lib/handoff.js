// Carries the last frame of the home page's zoom to the archive, which shows it
// until its own scene is ready. That makes two pages feel like one camera move.
let frame = null

export const leaveFrame = (url) => { frame = { url, at: Date.now() } }
export const peekFrame = () => (frame && Date.now() - frame.at < 5000 ? frame.url : null)
export const clearFrame = () => { frame = null }
