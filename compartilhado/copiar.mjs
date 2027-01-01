// Copia o contrato e as imagens para o app e o site. Com --conferir, só avisa se estiverem diferentes.
import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.join(aqui, '..')
for (const [de, para] of [['contrato.ts', 'app/src/contrato.ts'], ['contrato.ts', 'web/src/contrato.ts']]) {
  const a = path.join(aqui, de), b = path.join(raiz, para)
  if (process.argv.includes('--conferir')) { if (!existsSync(b) || readFileSync(a, 'utf8') !== readFileSync(b, 'utf8')) { console.error('Diferente:', para); process.exitCode = 1 } continue }
  mkdirSync(path.dirname(b), { recursive: true }); cpSync(a, b)
}
