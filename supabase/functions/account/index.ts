// The one server function of USAAIO Pocket. It does the things the app cannot do safely by itself:
//   code    make a new recovery code (needs a sign in with the password in the last 5 minutes)
//   reset   set a new password with username + recovery code (no sign in)
//   delete  delete the account and all its data (needs a sign in with the password in the last 5 minutes)
// Turn OFF "Verify JWT" for this function: `reset` must work while signed out. The other actions check the session here.
// Passwords and codes are never logged or stored. Only a hash of the recovery code is saved.
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void }

const URL_ = Deno.env.get('SUPABASE_URL')!
const SECRET = (() => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); if (k.default) return String(k.default) } catch { /* older projects */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
})()
// New secret keys go in the apikey header only. Older service_role keys are also sent as a bearer token.
const admin: Record<string, string> = SECRET.startsWith('sb_') ? { apikey: SECRET } : { apikey: SECRET, Authorization: `Bearer ${SECRET}` }
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

async function call(path: string, method: string, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return await fetch(URL_ + path, { method, headers: { ...admin, 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
}
// 20 letters and digits without look alikes: 100 random bits, far too many to guess.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => ALPHABET[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-')
const clean = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')
async function hash(name: string, code: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`usaaio-pocket-recovery:v1:${name}:${clean(code)}`))
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('')
}
/** The signed in user, if the password was entered in the last 5 minutes. */
async function freshUser(req: Request): Promise<{ id: string; name: string } | 'none' | 'old'> {
  const auth = req.headers.get('Authorization') ?? '', token = auth.replace(/^Bearer /, '')
  const r = await fetch(URL_ + '/auth/v1/user', { headers: { apikey: SECRET, Authorization: `Bearer ${token}` } })
  if (!r.ok) return 'none'
  const u = await r.json()
  if (!u?.id || !u.email) return 'none'
  try { // the token was just checked by the auth server, so its contents can be trusted
    const c = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    const at = Math.max(0, ...(c.amr ?? []).filter((m: { method: string }) => m.method === 'password').map((m: { timestamp: number }) => m.timestamp))
    if (Date.now() / 1000 - at > 300) return 'old'
  } catch { return 'none' }
  return { id: u.id, name: String(u.email).split('@')[0] }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'method' }, 405)
  try {
    const text = await req.text()
    if (text.length > 2000) return reply({ error: 'bad_request' }, 400)
    const b = JSON.parse(text) as Record<string, unknown>

    if (b.action === 'reset') {
      const name = String(b.username ?? '').trim().toLowerCase(), code = String(b.code ?? ''), password = String(b.password ?? '')
      if (!/^[a-z0-9_]{3,20}$/.test(name)) return reply({ error: 'wrong' }, 400)
      if (password.length < 8 || new TextEncoder().encode(password).length > 72) return reply({ error: 'password' }, 400)
      const next = newCode(), oldHash = await hash(name, code), newHash = await hash(name, next)
      const r = await call('/rest/v1/rpc/redeem_recovery', 'POST', { p_name: name, p_hash: oldHash, p_new: newHash })
      if (!r.ok) return reply({ error: 'server' }, 500)
      const x = await r.json()
      if (x.status === 'locked') return reply({ error: 'locked', seconds: x.seconds }, 429)
      if (x.status !== 'ok') return reply({ error: 'wrong', left: x.left }, 400)
      const s = await call(`/auth/v1/admin/users/${x.user_id}`, 'PUT', { password })
      if (!s.ok) { // put the old code back, so it is not used up for nothing
        await call(`/rest/v1/recovery_codes?user_id=eq.${x.user_id}&hash=eq.${newHash}`, 'PATCH', { hash: oldHash })
        return s.status === 422 ? reply({ error: 'password' }, 400) : reply({ error: 'server' }, 500)
      }
      return reply({ code: next })
    }

    if (b.action === 'code' || b.action === 'delete') {
      const u = await freshUser(req)
      if (typeof u === 'string') return reply({ error: u === 'old' ? 'sign_in_again' : 'signed_out' }, 401)
      if (b.action === 'delete') {
        const d = await call(`/auth/v1/admin/users/${u.id}`, 'DELETE', {})
        return d.ok ? reply({ ok: true }) : reply({ error: 'server' }, 500)
      }
      const next = newCode()
      const r = await call('/rest/v1/recovery_codes?on_conflict=user_id', 'POST', { user_id: u.id, hash: await hash(u.name, next), created_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates' })
      return r.ok ? reply({ code: next }) : reply({ error: 'server' }, 500)
    }
    return reply({ error: 'bad_request' }, 400)
  } catch { return reply({ error: 'bad_request' }, 400) }
})
