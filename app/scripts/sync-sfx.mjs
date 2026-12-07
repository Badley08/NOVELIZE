import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const source = resolve(root, 'SFX')
const destination = resolve(root, 'app/public/sfx')

await mkdir(destination, { recursive: true })
const entries = await readdir(source, { withFileTypes: true }).catch(() => [])
for (const entry of entries) {
  if (entry.isFile() && /\.(mp3|ogg|wav)$/i.test(entry.name)) {
    await copyFile(resolve(source, entry.name), resolve(destination, entry.name))
  }
}

// Remove public/piper-wasm if present so Vite never throws on dynamic public JS imports
await rm(resolve(root, 'app/public/piper-wasm'), { recursive: true, force: true }).catch(() => null)
