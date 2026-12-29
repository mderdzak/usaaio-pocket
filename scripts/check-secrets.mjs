// Stops a build that contains a secret Supabase key. Only the publishable (or anon) key may be in the app.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const files = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p] })
const bad = []
for (const f of [...files('dist'), ...files('src')].filter(f => /\.(js|css|html|json|webmanifest|tsx?|map)$/.test(f))) {
  const s = readFileSync(f, 'utf8')
  if (/sb_secret_[A-Za-z0-9_-]{8,}/.test(s)) bad.push(`${f}: a secret key`)
  for (const m of s.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) { try { if (JSON.parse(Buffer.from(m[1], 'base64url').toString()).role === 'service_role') bad.push(`${f}: a service_role key`) } catch { /* not a key */ } }
}
if (bad.length) { console.error('STOP. A secret key is in the app:\n' + bad.join('\n') + '\nReplace it with the publishable key, and roll the secret key in Supabase.'); process.exit(1) }
console.log('No secret keys in the app.')
