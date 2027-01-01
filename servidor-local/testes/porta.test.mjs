import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { escutar } from '../porta.mjs'

// Imita o listen do Node: as portas em `falhas` respondem com o erro indicado.
const falso = (falhas) => Object.assign(new EventEmitter(), {
  listen(porta) { queueMicrotask(() => falhas[porta] ? this.emit('error', Object.assign(new Error('listen ' + falhas[porta]), { code: falhas[porta] })) : this.emit('listening')) },
  address() { return { port: this.porta } },
})
const nenhumVrau = async () => false

test('usa a porta pedida quando ela está livre', async () => {
  assert.equal(await escutar(falso({}), 8787, '127.0.0.1', nenhumVrau), 8787)
})
test('porta recusada pelo Windows: passa para a próxima', async () => {
  assert.equal(await escutar(falso({ 8787: 'EACCES' }), 8787, '127.0.0.1', nenhumVrau), 8080)
  assert.equal(await escutar(falso({ 8787: 'EACCES', 8080: 'EACCES', 3000: 'EADDRINUSE' }), 8787, '127.0.0.1', nenhumVrau), 18787)
})
test('outro Vrau já aberto: não abre um segundo', async () => {
  await assert.rejects(escutar(falso({ 8787: 'EADDRINUSE' }), 8787, '127.0.0.1', async () => true), /já está aberto/)
  await assert.rejects(escutar(falso({ 8787: 'EACCES', 8080: 'EADDRINUSE' }), 8787, '127.0.0.1', async (p) => p === 8080), /já está aberto/)
})
test('outro erro aparece como é', async () => {
  await assert.rejects(escutar(falso({ 8787: 'EINVAL' }), 8787, '127.0.0.1', nenhumVrau), /EINVAL/)
})
