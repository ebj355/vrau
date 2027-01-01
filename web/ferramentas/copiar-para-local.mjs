// Leva o site pronto para o servidor local e apaga a pasta dist.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(web, 'dist'), destino = process.env.VRAU_SITE ?? path.join(web, '..', 'servidor-local', 'site')
if (!existsSync(dist)) { console.error('Rode "npm run build" antes.'); process.exit(1) }
rmSync(destino, { recursive: true, force: true }); cpSync(dist, destino, { recursive: true }); rmSync(dist, { recursive: true, force: true })
console.log(`Site copiado para ${destino} (${readdirSync(destino).length} itens).`)
