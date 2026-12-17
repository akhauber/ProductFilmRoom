// Each episode keeps the same stripe colour however many are added later.
// Returns an index into a palette of `size` colours.
export const accentIndex = (episode, size = 6) => (((3 - episode.id) % size) + size) % size
