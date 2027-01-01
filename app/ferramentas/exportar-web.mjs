// Gera a versão web em /app e copia para o servidor de teste.
import { execFileSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), saida = path.join(raiz, 'dist'), destino = path.join(raiz, '..', 'servidor-local', 'app-web')
execFileSync(process.execPath, [path.join(raiz, 'node_modules', 'expo', 'bin', 'cli'), 'export', '-p', 'web', '--clear'], { cwd: raiz, stdio: 'inherit', env: { ...process.env, VRAU_BASE_WEB: '/app' } })
rmSync(destino, { recursive: true, force: true }); cpSync(saida, destino, { recursive: true }); rmSync(saida, { recursive: true, force: true })
console.log('App web copiado para servidor-local/app-web')
