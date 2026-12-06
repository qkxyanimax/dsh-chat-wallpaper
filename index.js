// Host half.
//
// Wallpapers live in `~/.dsh/backgrounds/` so reinstalling or upgrading the
// plugin never touches them. The browser can only fetch files that sit inside
// the package (the asset route serves image extensions from `wallpapers/`), so
// that folder becomes a mirror kept in sync with the user's real directory,
// plus the generated JSON manifest wearing a .png name.
//
// Images that used to live inside the package are migrated once, on startup.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SOURCE = path.join(os.homedir(), '.dsh', 'backgrounds')
const MIRROR = path.join(HERE, 'wallpapers')
const MANIFEST = path.join(MIRROR, 'index.png')
const IMAGE = /\.(png|jpe?g|webp|svg|gif|avif|bmp)$/i
const isImage = (name) => IMAGE.test(name) && name.toLowerCase() !== 'index.png'

function listNames() {
  try {
    return fs
      .readdirSync(SOURCE)
      .filter((name) => isImage(name))
      // Natural order: 2.jpg comes after 1.jpg, not after 12.jpg.
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
  } catch {
    return []
  }
}

function migrateFromPackage() {
  // Only on the first run, when the user directory does not exist yet: a
  // repeated merge would resurrect images the user deleted.
  if (fs.existsSync(SOURCE)) return
  try {
    fs.mkdirSync(SOURCE, { recursive: true })
    let names = []
    try {
      names = fs.readdirSync(MIRROR)
    } catch {
      return
    }
    for (const name of names) {
      if (!isImage(name)) continue
      const from = path.join(MIRROR, name)
      const to = path.join(SOURCE, name)
      if (fs.existsSync(to)) continue
      try {
        fs.copyFileSync(from, to)
      } catch {
        // A read-only install simply skips the migration.
      }
    }
  } catch {
    // No home directory access: fall back to whatever the mirror holds.
  }
}

function syncMirror(names) {
  try {
    fs.mkdirSync(MIRROR, { recursive: true })
    let existing = []
    try {
      existing = fs.readdirSync(MIRROR)
    } catch {
      existing = []
    }
    for (const name of existing) {
      if (!isImage(name)) continue
      if (names.includes(name)) continue
      try {
        fs.unlinkSync(path.join(MIRROR, name))
      } catch {
        // Leave it; the manifest decides what the client sees.
      }
    }
    for (const name of names) {
      const from = path.join(SOURCE, name)
      const to = path.join(MIRROR, name)
      let stale = true
      try {
        const a = fs.statSync(from)
        const b = fs.statSync(to)
        stale = a.size !== b.size || a.mtimeMs > b.mtimeMs
      } catch {
        stale = true
      }
      if (!stale) continue
      try {
        fs.copyFileSync(from, to)
      } catch {
        // Keep the previous copy when this one cannot be written.
      }
    }
  } catch {
    // Mirror unavailable; the manifest still lists the source names.
  }
}

export function apply(ctx) {
  const write = () => {
    try {
      fs.mkdirSync(MIRROR, { recursive: true })
      const images = listNames()
      syncMirror(images)
      const payload = { dir: SOURCE, images, updatedAt: Date.now() }
      fs.writeFileSync(MANIFEST, JSON.stringify(payload), 'utf8')
    } catch {
      // A read-only install keeps the last manifest.
    }
  }

  migrateFromPackage()
  write()

  ctx.effect(() => {
    let debounce
    const schedule = () => {
      clearTimeout(debounce)
      debounce = setTimeout(write, 300)
    }
    let watcher
    try {
      fs.mkdirSync(SOURCE, { recursive: true })
      watcher = fs.watch(SOURCE, schedule)
    } catch {
      watcher = undefined
    }
    const poll = setInterval(write, 30000)
    return () => {
      clearTimeout(debounce)
      clearInterval(poll)
      if (watcher) watcher.close()
    }
  })
}
