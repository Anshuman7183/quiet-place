/** "Moby Dick; Or, The Whale" becomes "Moby Dick". */
export const mainTitle = (title: string) =>
  (title.split(/[;:]/)[0] ?? title).trim() || title

/** Two titles that differ only in signs, capitals and the subtitle are the same. */
export const sameness = (title: string) =>
  mainTitle(title)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
