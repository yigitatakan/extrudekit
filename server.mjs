import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { parseProject, bundle, dxf, properties } from './src/project.js'

export function createApp(env = process.env, request = fetch) {
  const hosted = env.BILLING_MODE === 'polar',
    org = env.POLAR_ORGANIZATION_ID,
    benefit = env.POLAR_LICENSE_BENEFIT_ID
  const base = env.PUBLIC_URL && new URL(env.PUBLIC_URL).origin
  if (hosted && !['sandbox', 'production'].includes(env.POLAR_SERVER))
    throw Error('Select the Polar environment')
  const sandbox = env.POLAR_SERVER === 'sandbox',
    api = sandbox ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh'
  const checkout = env.POLAR_CHECKOUT_URL,
    portal = env.POLAR_PORTAL_URL
  const allowed = (url) => {
    const u = new URL(url)
    return (
      u.protocol === 'https:' &&
      u.host === (sandbox ? 'sandbox.polar.sh' : 'polar.sh') &&
      !u.username &&
      !u.password
    )
  }
  if (env.BILLING_MODE && !['off', 'polar'].includes(env.BILLING_MODE)) throw Error('Invalid billing mode')
  if (
    hosted &&
    (!org || !benefit || !base?.startsWith('https://') || !allowed(checkout) || !allowed(portal))
  )
    throw Error('Missing or invalid Polar configuration')
  const sessions = new Map(),
    rates = new Map()
  const guard = setInterval(() => {
    for (const [id, exp] of sessions) if (exp <= Date.now()) sessions.delete(id)
    rates.clear()
  }, 60000)
  guard.unref()
  const app = createServer(async (req, res) => {
    const send = (status, data, type = 'application/json') => {
      const edge = env.TRUST_CLOUDFLARE === '1' && type.startsWith('text/html')
      const nonce = edge ? randomBytes(18).toString('base64') : ''
      if (edge) data = data.toString().replaceAll('<script ', '<script nonce="' + nonce + '" ')
      const extra = edge
        ? " 'nonce-" +
          nonce +
          "' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com"
        : ''
      res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self'" +
          extra +
          "; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'self'",
      })
      res.end(type === 'application/json' ? JSON.stringify(data) : data)
    }
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = url.pathname
      if (req.url.startsWith('//')) return send(400, {})
      const sid = (req.headers.cookie || '').match(/(?:^|; )ek_pro=([a-f0-9]{64})(?:;|$)/)?.[1]
      const pro = !hosted || sessions.get(sid) > Date.now()
      if (req.method === 'GET' && path === '/api/health')
        return send(200, { status: 'ok', service: 'extrudekit' })
      if (req.method === 'GET' && path === '/api/status')
        return send(200, {
          billing: hosted,
          pro,
          checkout: hosted ? checkout : null,
          portal: hosted ? portal : null,
        })
      if (req.method === 'POST' && hosted) {
        if (req.headers.origin !== base || req.headers['content-type'] !== 'application/json')
          return send(403, {})
        const ip =
          env.TRUST_CLOUDFLARE === '1'
            ? req.headers['cf-connecting-ip'] || req.socket.remoteAddress
            : req.socket.remoteAddress
        const count = 1 + (rates.get(ip) || 0)
        rates.set(ip, count)
        if (count > 30 || rates.size > 10000) return send(429, {})
        const chunks = []
        let bytes = 0
        for await (const b of req) {
          bytes += b.length
          if (bytes > 180000) return send(413, {})
          chunks.push(b)
        }
        const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        if (path === '/api/license') {
          if (typeof data.key !== 'string' || data.key.length < 8 || data.key.length > 256)
            return send(400, {})
          const r = await request(api + '/v1/customer-portal/license-keys/validate', {
            method: 'POST',
            signal: AbortSignal.timeout(8000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: data.key, organization_id: org, benefit_id: benefit }),
          })
          if (!r.ok) return send(403, {})
          const license = await r.json()
          if (
            license.status !== 'granted' ||
            license.benefit_id !== benefit ||
            license.organization_id !== org
          )
            return send(403, {})
          const expiry = Math.min(
            Date.now() + 8 * 3600000,
            license.expires_at ? Date.parse(license.expires_at) : Infinity,
          )
          if (!(expiry > Date.now())) return send(403, {})
          const id = randomBytes(32).toString('hex')
          sessions.set(id, expiry)
          res.setHeader(
            'Set-Cookie',
            'ek_pro=' +
              id +
              '; Path=/; Max-Age=' +
              Math.floor((expiry - Date.now()) / 1000) +
              '; Secure; HttpOnly; SameSite=Strict',
          )
          return send(200, { pro: true })
        }
        if (!pro) return send(403, {})
        if (path === '/api/engineering') {
          const project = parseProject(data.project)
          if (!project.items.length || project.items.length > 100) return send(400, {})
          const s = project.items[project.idx]
          if (data.action === 'analysis') return send(200, properties(s))
          if (data.action === 'dxf') return send(200, dxf(s), 'application/dxf')
          if (data.action === 'bundle') return send(200, bundle(project), 'application/zip')
        }
        return send(404, {})
      }
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, {})
      const files = {
        '/app.js': 'text/javascript',
        '/styles.css': 'text/css',
        '/NOTICE.txt': 'text/plain',
        '/robots.txt': 'text/plain',
        '/sitemap.xml': 'application/xml',
        '/source.zip': 'application/zip',
      }
      if (Object.hasOwn(files, path))
        return send(200, await readFile(new URL('./dist' + path, import.meta.url)), files[path])
      if (!/^\/(tr\/)?(profiles\/\d{2,3}\/)?$/.test(path)) {
        if (/^\/(tr|(?:tr\/)?profiles\/\d{2,3})$/.test(path)) {
          res.writeHead(308, { Location: path + '/' + url.search })
          res.end()
          return
        }
        return send(404, 'Not found', 'text/plain')
      }
      const page = await readFile(new URL('./dist' + path + 'index.html', import.meta.url))
      if (!base) res.setHeader('X-Robots-Tag', 'noindex')
      return send(200, page, 'text/html; charset=utf-8')
    } catch (e) {
      if (!res.headersSent) send(e.code === 'ENOENT' ? 404 : 400, { error: 'Invalid request' })
      else res.end()
    }
  })
  app.on('close', () => clearInterval(guard))
  return app
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const port = Number(process.env.PORT || 3460),
    host = process.env.HOST || '127.0.0.1'
  createApp().listen(port, host, () => console.log('ExtrudeKit listening on ' + host + ':' + port))
}
