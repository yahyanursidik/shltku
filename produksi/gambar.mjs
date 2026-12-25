import { readFile, readdir } from 'node:fs/promises'

// Many sitting poses are identical until the index finger starts moving.
// Keep all named URLs usable, but only embed or cache each image once.
export async function repeatedPoses(root) {
  const seen = new Map()
  const aliases = {}
  for (const name of (await readdir(root + '/pose')).sort()) {
    if (!name.endsWith('.webp')) continue
    const path = '/pose/' + name
    const data = await readFile(root + path)
    const group = seen.get(data.length) ?? []
    const same = group.find((entry) => entry.data.equals(data))
    if (same) aliases[path] = same.path
    else {
      group.push({ path, data })
      seen.set(data.length, group)
    }
  }
  return aliases
}
