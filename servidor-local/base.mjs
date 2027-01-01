// Vrau · banco local (Postgres em WebAssembly) com as mesmas migrações do Supabase.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'banco', 'migracoes')
const PRELUDIO = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.migracoes (nome text primary key);`

export async function abrirBanco(dir) {
  const db = await PGlite.create(dir ? { dataDir: dir } : {})
  const novo = (await db.query(`select to_regclass('auth.migracoes') r`)).rows[0].r === null
  if (novo) await db.exec(PRELUDIO)
  const feitas = new Set((await db.query('select nome from auth.migracoes')).rows.map((r) => r.nome))
  for (const nome of readdirSync(pasta).sort()) {
    if (nome.includes('supabase') || !nome.endsWith('.sql') || feitas.has(nome)) continue
    await db.transaction(async (tx) => {
      await tx.exec(readFileSync(path.join(pasta, nome), 'utf8'))
      await tx.query('insert into auth.migracoes values ($1)', [nome])
    })
  }
  return { db, novo }
}

const assinaturas = new WeakMap()
async function assinatura(db, fn) {
  let m = assinaturas.get(db)
  if (!m) {
    const { rows } = await db.query(`select p.proname, p.proargnames a, (select array_agg(format_type(t, null) order by o) from unnest(p.proargtypes::oid[]) with ordinality x(t, o)) t
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`)
    assinaturas.set(db, (m = new Map(rows.map((r) => [r.proname, Object.fromEntries((r.a ?? []).map((n, i) => [n, r.t?.[i]]))]))))
  }
  return m.get(fn)
}

// Chama uma função como o Supabase faria: papel e identidade do login valem só nesta transação.
export async function chamar(db, usuario, fn, args = {}, papel = usuario ? 'authenticated' : 'anon', amr) {
  const tipos = await assinatura(db, fn)
  if (!tipos) throw Object.assign(new Error('Função não encontrada: ' + fn), { code: 'PGRST202' })
  const nomes = Object.keys(args).filter((k) => args[k] !== undefined)
  for (const n of nomes) if (!tipos[n]) throw Object.assign(new Error(`Parâmetro desconhecido em ${fn}: ${n}`), { code: 'PGRST202' })
  const valores = nomes.map((n) => (args[n] === null ? null : /^json|\[\]$/.test(tipos[n]) ? JSON.stringify(args[n]) : String(args[n])))
  const lista = nomes.map((n, i) => (tipos[n].endsWith('[]')
    ? `${n} => (select array(select jsonb_array_elements_text($${i + 1}::jsonb)))::${tipos[n]}` : `${n} => $${i + 1}::${tipos[n]}`))
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [usuario ? JSON.stringify({ sub: usuario, role: papel, amr }) : '', papel])
    const { rows } = await tx.query(`select public.${fn}(${lista.join(', ')}) r`, valores, { rowMode: 'object' })
    return rows[0]?.r === '' ? null : (rows[0]?.r ?? null)
  })
}
export async function usuarioPorEmail(db, email) {
  const e = email.trim().toLowerCase()
  return (await db.query(`insert into auth.users (email) values ($1) on conflict (email) do update set email = excluded.email returning id, email, created_at`, [e])).rows[0]
}
