#!/usr/bin/env node
/**
 * Upload dist/ to:
 *   1) R2 26-nj-gl-bid-assets
 *   2) R2 allworld-sites/26-nj-gl-bid/
 * 仅写入本站点对象键，不删除 allworld-sites 下其他站点前缀。
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const dist = join(root, 'dist')
const siteId = process.argv[2] || '26-nj-gl-bid'
const projectBucket = '26-nj-gl-bid-assets'
const sitesBucket = 'allworld-sites'

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.assetsignore' || name === '.DS_Store') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

function put(bucket, key, file, ct) {
  console.log(`PUT ${bucket}/${key}`)
  const result = spawnSync(
    'npx',
    ['wrangler', 'r2', 'object', 'put', `${bucket}/${key}`, `--file=${file}`, `--content-type=${ct}`],
    { cwd: root, encoding: 'utf8' },
  )
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout || 'upload failed')
    process.exit(result.status || 1)
  }
}

if (!existsSync(dist)) {
  console.error('dist/ missing. Run npm run build first.')
  process.exit(1)
}

const files = walk(dist)
if (!files.length) {
  console.error('dist/ is empty. Run npm run build first.')
  process.exit(1)
}

let i = 0
for (const file of files) {
  i += 1
  const rel = relative(dist, file).replace(/\\/g, '/')
  const ct = mime[extname(file).toLowerCase()] || 'application/octet-stream'
  console.log(`[${i}/${files.length}] ${rel}`)
  put(projectBucket, rel, file, ct)
  put(sitesBucket, `${siteId}/${rel}`, file, ct)
}

console.log(`\nUploaded ${files.length} files`)
console.log(`→ Host: https://${siteId}.softwarelink.net/`)
console.log(`→ R2:   ${projectBucket} + ${sitesBucket}/${siteId}/`)
