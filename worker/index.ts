/**
 * Cloudflare Worker — allworld
 * 多站点 R2 静态托管 + 26-nj-gl-bid (D1 Allworld / R2 26-nj-gl-bid-assets / ASSETS) 主机分流
 * 仅对本站主机处理 API；其他站点只读 allworld-sites/<slug>/，不删改其他前缀对象。
 */
import type { Env, JwtPayload } from './utils'
import { corsPreflight, json, verifyJwt } from './utils'
import {
  handleAcknowledge,
  handleDashboardStats,
  handleLogin,
  handlePatients,
  handleRrtDispatch,
  handleVitalsStream,
} from './handlers/api'

const PROJECT_SLUG = '26-nj-gl-bid'

function siteIdFromHost(hostname: string, rootDomain: string) {
  const host = hostname.toLowerCase()
  const root = rootDomain.toLowerCase()
  if (host === root) return '_root'
  if (host === `www.${root}`) return 'www'
  if (host.endsWith(`.${root}`)) return host.slice(0, -(root.length + 1))
  return host
}

function isProjectHost(hostname: string, env: Env) {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  const root = (env.ROOT_DOMAIN || 'softwarelink.net').toLowerCase()
  const slug = (env.PROJECT_SLUG || env.SITE_SLUG || PROJECT_SLUG).toLowerCase()
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) return true
  if (host.endsWith('.workers.dev')) return true
  if (host === '26-nj-gl-bid.softwarelink.net') return true
  if (host === `${slug}.${root}`) return true
  if (host.startsWith(`${slug}.`)) return true
  return false
}

function contentTypeFor(path: string) {
  const ext = path.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, string> = {
    html: 'text/html; charset=utf-8',
    js: 'application/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    ico: 'image/x-icon',
    txt: 'text/plain; charset=utf-8',
    map: 'application/json',
    xml: 'application/xml; charset=utf-8',
    woff: 'font/woff',
    woff2: 'font/woff2',
  }
  return map[ext] || 'application/octet-stream'
}

function sitesBucket(env: Env) {
  return env.SITES || env.SITES_BUCKET
}

function storageBucket(env: Env) {
  return env.STORAGE || env.ASSETS_BUCKET
}

function emptySitePage(siteId: string) {
  if (siteId === '_root' || siteId === 'www') {
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>allworld · softwarelink.net</title>
  <style>
    :root { --ink:#0f172a; --muted:#64748b; --bg:#fef2f2; }
    body { margin:0; font-family:"Segoe UI",system-ui,sans-serif; color:var(--ink);
      background: radial-gradient(1000px 500px at 0% 0%,#fecaca,transparent 55%),
                  radial-gradient(800px 400px at 100% 0%,#bfdbfe,transparent 50%), var(--bg);
      min-height:100vh; }
    main { max-width:42rem; margin:0 auto; padding:4rem 1.25rem; }
    h1 { font-size:clamp(2rem,5vw,3rem); letter-spacing:-0.04em; margin:0 0 .75rem; }
    p,li { color:var(--muted); line-height:1.7; }
    code { background:#e2e8f0; padding:.15em .4em; border-radius:4px; font-size:.92em; }
    a { color:#991b1b; }
  </style>
</head>
<body>
  <main>
    <h1>allworld</h1>
    <p>softwarelink.net 多站点边缘托管入口（Worker <code>allworld</code> + R2 <code>allworld-sites</code>）。</p>
    <ul>
      <li>子域站点：<code>{site}.softwarelink.net</code> → R2 前缀 <code>{site}/</code></li>
      <li>南京鼓楼医院高危病人筛查：<a href="https://26-nj-gl-bid.softwarelink.net/">26-nj-gl-bid.softwarelink.net</a></li>
    </ul>
  </main>
</body>
</html>`
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  }

  const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"/><title>${siteId}</title></head>
<body style="font-family:system-ui;padding:2rem"><h1>${siteId}</h1><p>R2 尚无静态文件。</p></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

async function serveR2Site(request: Request, env: Env) {
  const url = new URL(request.url)
  const siteId = siteIdFromHost(url.hostname, env.ROOT_DOMAIN || 'softwarelink.net')
  const bucket = sitesBucket(env)

  if (url.pathname.startsWith('/api/')) {
    return json({ success: false, error: 'Not Found' }, 404)
  }

  let pathname = decodeURIComponent(url.pathname)
  if (pathname.endsWith('/')) pathname += 'index.html'
  if (pathname === '') pathname = '/index.html'

  const candidates = [
    `${siteId}${pathname}`,
    `${siteId}${pathname}.html`,
    `${siteId}${pathname}/index.html`,
    `${siteId}/index.html`,
  ]

  for (const key of candidates) {
    const obj = await bucket?.get(key)
    if (!obj) continue
    const headers = new Headers()
    headers.set('Content-Type', obj.httpMetadata?.contentType || contentTypeFor(key))
    if (obj.httpEtag) headers.set('ETag', obj.httpEtag)
    return new Response(obj.body, { headers })
  }

  if (!pathname.split('/').pop()?.includes('.')) {
    const indexObj = await bucket?.get(`${siteId}/index.html`)
    if (indexObj) {
      return new Response(indexObj.body, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }
  }

  return emptySitePage(siteId)
}

async function serveProjectStorage(request: Request, env: Env) {
  const storage = storageBucket(env)
  if (!storage) return null
  const url = new URL(request.url)
  let pathname = decodeURIComponent(url.pathname)
  if (pathname.endsWith('/') || pathname === '') pathname = '/index.html'
  const key = pathname.replace(/^\//, '')
  const slug = env.PROJECT_SLUG || env.SITE_SLUG || PROJECT_SLUG
  const keys = [key, `${slug}/${key}`]
  if (!key.includes('.')) keys.push('index.html', `${slug}/index.html`)

  for (const candidate of keys) {
    const obj = await storage.get(candidate)
    if (!obj) continue
    const headers = new Headers()
    headers.set('Content-Type', obj.httpMetadata?.contentType || contentTypeFor(candidate))
    if (obj.httpEtag) headers.set('ETag', obj.httpEtag)
    return new Response(obj.body, { headers })
  }
  return null
}

async function serveProjectSitesFallback(request: Request, env: Env) {
  const url = new URL(request.url)
  const slug = env.PROJECT_SLUG || env.SITE_SLUG || PROJECT_SLUG
  const bucket = sitesBucket(env)
  let pathname = decodeURIComponent(url.pathname)
  if (pathname.endsWith('/') || pathname === '') pathname = '/index.html'

  const sitePath = `${slug}${pathname}`
  const fromSites = await bucket?.get(sitePath)
  if (fromSites) {
    return new Response(fromSites.body, {
      headers: {
        'Content-Type': fromSites.httpMetadata?.contentType || contentTypeFor(sitePath),
      },
    })
  }

  if (!pathname.includes('.') || pathname.endsWith('/')) {
    const spa = await bucket?.get(`${slug}/index.html`)
    if (spa) {
      return new Response(spa.body, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }
  }
  return null
}

async function requireAuth(request: Request, env: Env): Promise<JwtPayload | Response> {
  const header = request.headers.get('Authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return json({ message: '未登录或 Token 缺失' }, 401)
  const payload = await verifyJwt(token, env.JWT_SECRET)
  if (!payload) return json({ message: 'Token 无效或已过期' }, 401)
  return payload
}

async function handleProjectApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)

  if (url.pathname === '/api/health' && request.method === 'GET') {
    return json({ ok: true, site: env.SITE_SLUG || PROJECT_SLUG, worker: 'allworld' })
  }

  if (url.pathname === '/api/auth/login' && request.method === 'POST') {
    return await handleLogin(request, env)
  }

  const auth = await requireAuth(request, env)
  if (auth instanceof Response) return auth

  if (url.pathname === '/api/patients' && request.method === 'GET') {
    return await handlePatients(request, env, auth)
  }

  const vitalsMatch = url.pathname.match(/^\/api\/patients\/([^/]+)\/vitals-stream$/)
  if (vitalsMatch && request.method === 'GET') {
    return await handleVitalsStream(request, env, auth, vitalsMatch[1])
  }

  const ackMatch = url.pathname.match(/^\/api\/alerts\/([^/]+)\/acknowledge$/)
  if (ackMatch && request.method === 'POST') {
    return await handleAcknowledge(request, env, auth, ackMatch[1])
  }

  if (url.pathname === '/api/rrt/dispatch' && request.method === 'POST') {
    return await handleRrtDispatch(request, env, auth)
  }

  if (url.pathname === '/api/dashboard/stats' && request.method === 'GET') {
    return await handleDashboardStats(env, auth)
  }

  return json({ message: 'API Not Found', path: url.pathname }, 404)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      return corsPreflight()
    }

    // 本项目主机：API + 本站静态（项目桶 / 共享站点前缀 / ASSETS）
    if (isProjectHost(url.hostname, env)) {
      if (url.pathname.startsWith('/api/')) {
        try {
          return await handleProjectApi(request, env)
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Internal Error'
          return json({ message }, 500)
        }
      }

      const fromR2 = await serveProjectStorage(request, env)
      if (fromR2) return fromR2

      const fromSites = await serveProjectSitesFallback(request, env)
      if (fromSites) return fromSites

      if (env.ASSETS) {
        return env.ASSETS.fetch(request)
      }
      return new Response('R2 26-nj-gl-bid-assets / ASSETS not configured', { status: 500 })
    }

    // 其他子域：仅从 allworld-sites/{siteId}/ 读取，绝不写入或覆盖
    try {
      return await serveR2Site(request, env)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error'
      return json({ message }, 500)
    }
  },
}
