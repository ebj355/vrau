// Junta as migrações num arquivo só, para colar no SQL Editor do Supabase.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const aqui = path.dirname(fileURLToPath(import.meta.url)), m = path.join(aqui, 'migracoes')
const sql = readdirSync(m).filter((f) => f.endsWith('.sql')).sort().map((f) => `-- ===== ${f} =====\n${readFileSync(path.join(m, f), 'utf8')}`).join('\n')
writeFileSync(path.join(aqui, 'instalar-no-supabase.sql'), `-- Vrau · gerado por juntar.mjs. Rode uma vez, num projeto novo do Supabase.\nbegin;\n${sql}\ncommit;\n`)
console.log('Pronto: banco/instalar-no-supabase.sql')
