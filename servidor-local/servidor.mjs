// Vrau · servidor de teste. Responde como o Supabase (login, funções e arquivos) e serve o site e o app web.
// Só para o seu computador: o código de entrada é fixo. Em produção, use o Supabase (docs/PUBLICAR.md).
import http from 'node:http'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, createReadStream, statSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { abrirBanco, chamar, usuarioPorEmail } from './base.mjs'
import { renovarVagas, semear } from './demo.mjs'
import { escutar } from './porta.mjs'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
export const CODIGO = '123456'
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' }
const b64 = (x) => Buffer.from(x).toString('base64url')

export async function criarServidor({ dados, demo = true, site = path.join(AQUI, 'site'), app = path.join(AQUI, 'app-web') } = {}) {
  if (dados) mkdirSync(dados, { recursive: true })
  const arquivos = path.join(dados ?? path.join(AQUI, '.temporario'), 'arquivos')
  const arqSegredo = dados && path.join(dados, 'segredo')
  const segredo = arqSegredo && existsSync(arqSegredo) ? readFileSync(arqSegredo) : randomBytes(32)
  if (arqSegredo && !existsSync(arqSegredo)) writeFileSync(arqSegredo, segredo, { mode: 0o600 })
  const { db, novo } = await abrirBanco(dados && path.join(dados, 'banco'))
  if (demo) { if (novo) await semear(db, arquivos, path.join(AQUI, 'demo')); else await renovarVagas(db) }

  const assinar = (c) => { const h = b64('{"alg":"HS256","typ":"JWT"}') + '.' + b64(JSON.stringify(c)); return h + '.' + createHmac('sha256', segredo).update(h).digest('base64url') }
  const ler = (tk) => { const [h, p, s] = String(tk ?? '').split('.'); if (!s) return null
    const a = Buffer.from(s, 'base64url'), b = createHmac('sha256', segredo).update(h + '.' + p).digest(); if (a.length !== b.length || !timingSafeEqual(a, b)) return null
    const c = JSON.parse(Buffer.from(p, 'base64url')); return c.exp * 1000 > Date.now() ? c : null }
  const usuarioJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.created_at, app_metadata: { provider: 'email' }, user_metadata: {}, identities: [], created_at: u.created_at })
  const sessao = (u, metodo = 'otp') => { const exp = Math.floor(Date.now() / 1000) + 3600
    return { access_token: assinar({ sub: u.id, email: u.email, role: 'authenticated', aud: 'authenticated', exp, amr: [{ method: metodo }] }), refresh_token: assinar({ sub: u.id, uso: 'refresh', exp: exp + 30 * 86400 }), token_type: 'bearer', expires_in: 3600, expires_at: exp, user: usuarioJson(u) } }
  const buscar = async (id) => (await db.query('select id, email, created_at from auth.users where id = $1', [id])).rows[0]
  const caminhoSeguro = (raiz, rel) => { const f = path.resolve(raiz, rel); return f === raiz || f.startsWith(raiz + path.sep) ? f : null }

  async function tratar(req, res) {
    const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname)
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*, authorization, apikey, content-type, x-client-info, x-upsert, prefer'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
    const json = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)) }
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end() }
    const corpo = async (max = 1e6) => { const c = []; let n = 0; for await (const x of req) { n += x.length; if (n > max) throw Object.assign(new Error('Arquivo grande demais.'), { http: 413 }); c.push(x) } return Buffer.concat(c) }
    const corpoJson = async () => { const b = await corpo(); return b.length ? JSON.parse(b) : {} }
    const claims = () => { const c = ler((req.headers.authorization ?? '').replace(/^Bearer /, '')); return c && !c.uso ? c : null }

    if (p === '/saude') return json(200, { ok: true })
    if (p.startsWith('/auth/v1/')) {
      const rota = p.slice(9)
      if (rota === 'otp') { const { email } = await corpoJson(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email ?? '')) return json(400, { code: 400, error_code: 'validation_failed', msg: 'E-mail inválido' }); await usuarioPorEmail(db, email); console.log(`[login] código de ${email}: ${CODIGO}`); return json(200, {}) }
      if (rota === 'verify') { const { email, token } = await corpoJson(); if (token !== CODIGO || !email) return json(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' }); return json(200, sessao(await usuarioPorEmail(db, email))) }
      if (rota === 'token') { const b = await corpoJson()
        if (url.searchParams.get('grant_type') === 'refresh_token') { const c = ler(b.refresh_token), u = c?.uso === 'refresh' && await buscar(c.sub); return u ? json(200, sessao(u)) : json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }) }
        const u = (await db.query('select id, email, created_at from auth.users where email = $1', [String(b.email ?? '').toLowerCase()])).rows[0]
        return u && b.password === 'vrau-teste-local' ? json(200, sessao(u, 'password')) : json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }) }
      if (rota === 'user') { const c = claims(), u = c && await buscar(c.sub); return u ? json(200, usuarioJson(u)) : json(401, { code: 401, msg: 'invalid JWT' }) }
      if (rota === 'logout') { res.writeHead(204); return res.end() }
      return json(404, { msg: 'rota não disponível no teste local' })
    }
    if (p.startsWith('/rest/v1/rpc/') && req.method === 'POST') {
      const fn = p.slice(13); if (!/^[a-z_]+$/.test(fn)) return json(404, { message: 'Função inválida' })
      const args = await corpoJson(), c = claims(); if (req.headers.authorization && !c && ler(req.headers.authorization.slice(7)) === null && req.headers.authorization.split('.').length === 3) return json(401, { code: 'PGRST301', message: 'JWT expired' })
      try { return json(200, await chamar(db, c?.sub, fn, args, undefined, c?.amr)) }
      catch (e) { if (!['P0001', '42501'].includes(e.code)) console.error('[erro]', fn, e.message); return json(e.code === '42501' ? 403 : e.code === 'PGRST202' ? 404 : 400, { code: e.code ?? 'XX000', message: e.message, hint: e.hint ?? null, details: null }) }
    }
    if (p.startsWith('/storage/v1/object/') && p.includes('..')) return json(400, { message: 'caminho inválido' })
    if (p.startsWith('/storage/v1/object/')) {
      const r = p.slice(19)
      if (r.startsWith('sign/')) {
        const rel = r.slice(5)
        if (req.method === 'POST') { const c = claims(), alvo = rel.replace(/^documentos\//, ''); if (!c || !(await chamar(db, c.sub, 'pode_ver_arquivo', { p_path: alvo }))) return json(400, { message: 'Object not found' }); const { expiresIn = 60 } = await corpoJson(); return json(200, { signedURL: `/object/sign/${rel}?token=${assinar({ url: rel, exp: Math.floor(Date.now() / 1000) + expiresIn })}` }) }
        const c = ler(url.searchParams.get('token')); if (c?.url !== rel) return json(400, { message: 'InvalidJWT' }); return enviar(caminhoSeguro(arquivos, rel))
      }
      if (req.method === 'GET' && r.startsWith('public/publico/')) return enviar(caminhoSeguro(arquivos, r.slice(7)))
      const [balde, ...resto] = r.split('/'), nome = resto.join('/'), c = claims()
      if (['POST', 'PUT'].includes(req.method) && ['documentos', 'publico'].includes(balde)) {
        if (!c || resto[0] !== c.sub || resto.includes('..')) return json(403, { message: 'new row violates row-level security policy' })
        const f = caminhoSeguro(arquivos, path.join(balde, nome)); if (!f || !/\.(png|jpe?g|webp|pdf)$/i.test(f)) return json(400, { message: 'mime type not supported' })
        let dadosArq = await corpo(balde === 'publico' ? 3145728 : 8388608); const ct = req.headers['content-type'] ?? ''
        if (ct.startsWith('multipart/form-data')) { const fd = await new Response(dadosArq, { headers: { 'content-type': ct } }).formData(); const x = [...fd.values()].find((v) => typeof v !== 'string'); if (!x) return json(400, { message: 'arquivo ausente' }); dadosArq = Buffer.from(await x.arrayBuffer()) }
        mkdirSync(path.dirname(f), { recursive: true }); if (existsSync(f)) return json(400, { message: 'The resource already exists' }); writeFileSync(f, dadosArq); return json(200, { Id: nome, Key: `${balde}/${nome}` })
      }
      return json(404, { message: 'não encontrado' })
    }
    function enviar(f, padrao) {
      if (!f || !existsSync(f) || statSync(f).isDirectory()) { if (padrao && existsSync(padrao)) f = padrao; else { res.writeHead(404); return res.end('Não encontrado') } }
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f).toLowerCase()] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }); createReadStream(f).pipe(res)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(404, { message: 'não encontrado' })
    if (p === '/app' || p.startsWith('/app/')) return enviar(caminhoSeguro(app, p.slice(5) || 'index.html'), path.join(app, 'index.html'))
    return enviar(caminhoSeguro(site, p.slice(1) || 'index.html'), path.join(site, 'index.html'))
  }
  const servidor = http.createServer((q, s) => tratar(q, s).catch((e) => { if (!e.http) console.error('[erro]', e); if (!s.headersSent) s.writeHead(e.http ?? 500, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ message: e.http ? e.message : 'Erro interno' })) }))
  const relogio = setInterval(() => chamar(db, null, 'tarefas_periodicas', {}, 'service_role').catch((e) => console.error('[rotina]', e.message)), 60000); relogio.unref()
  return { servidor, db, fechar: async () => { clearInterval(relogio); servidor.close(); servidor.closeAllConnections?.(); await db.close() } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rede = process.argv.includes('--rede'), pedida = Number(process.env.PORTA ?? 8787), dados = path.join(AQUI, 'dados')
  if (process.argv.includes('--limpar')) { rmSync(dados, { recursive: true, force: true }); console.log('Dados de teste apagados.') }
  console.log('Preparando o Vrau (a primeira vez demora um pouco)...')
  const { servidor, fechar } = await criarServidor({ dados })
  const porta = await escutar(servidor, pedida, rede ? '0.0.0.0' : '127.0.0.1').catch((e) => { console.error(e.message); process.exit(1) })
  if (porta !== pedida) console.log(`\n  O Windows não liberou a porta ${pedida}. Usando a ${porta}.`)
  {
    console.log(`\n  VRAU RODANDO\n\n  Site das empresas:  http://localhost:${porta}\n  App no navegador:   http://localhost:${porta}/app\n  Equipe Vrau:        http://localhost:${porta}/equipe\n\n  Contas de teste (código ${CODIGO}):\n    empresa@vrau.local   trabalhador@vrau.local   pro@vrau.local   equipe@vrau.local\n`)
    if (rede) for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`  No celular (mesmo Wi-Fi): http://${l.address}:${porta}/app`)
    console.log('\n  Para parar, feche esta janela.')
    if (process.argv.includes('--abrir') && process.platform === 'win32') for (const u of ['', '/app']) spawn('cmd', ['/c', 'start', '', `http://localhost:${porta}${u}`], { stdio: 'ignore', detached: true }).unref()
  }
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => fechar().finally(() => process.exit(0)))
}
