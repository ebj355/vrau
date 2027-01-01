// Guarda a sessão no cofre do aparelho. O cofre aceita até 2048 bytes por item, então o texto é fatiado.
import * as SecureStore from 'expo-secure-store'

const FATIA = 1800
const limpa = (k: string) => k.replace(/[^\w.-]/g, '_')
const opcoes = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }

/* Cada gravação usa um prefixo novo e só depois troca o índice: se o app fechar no meio, a sessão antiga continua inteira. */
async function indice(k: string): Promise<{ v: string; n: number } | null> {
  const t = await SecureStore.getItemAsync(k)
  const m = t?.match(/^(\w+):(\d+)$/)
  return m ? { v: m[1], n: Number(m[2]) } : null
}
async function apagarFatias(k: string, i: { v: string; n: number } | null) {
  if (i) for (let x = 0; x < i.n; x++) await SecureStore.deleteItemAsync(`${k}.${i.v}.${x}`)
}

let fila: Promise<unknown> = Promise.resolve()
const naFila = <T>(f: () => Promise<T>): Promise<T> => { const p = fila.then(f, f); fila = p.catch(() => undefined); return p }

export const cofre = {
  getItem: (chave: string): Promise<string | null> => naFila(async () => {
    try {
      const k = limpa(chave), i = await indice(k)
      if (!i) return null
      const partes: string[] = []
      for (let x = 0; x < i.n; x++) { const p = await SecureStore.getItemAsync(`${k}.${i.v}.${x}`); if (p == null) return null; partes.push(p) }
      return decodeURIComponent(partes.join(''))
    } catch { return null } // cofre trocado ou corrompido: a pessoa entra de novo
  }),
  setItem: (chave: string, valor: string): Promise<void> => naFila(async () => {
    const k = limpa(chave), antigo = await indice(k).catch(() => null)
    const texto = encodeURIComponent(valor) // só ASCII: 1 caractere = 1 byte
    const v = Date.now().toString(36), n = Math.ceil(texto.length / FATIA)
    for (let x = 0; x < n; x++) await SecureStore.setItemAsync(`${k}.${v}.${x}`, texto.slice(x * FATIA, (x + 1) * FATIA), opcoes)
    await SecureStore.setItemAsync(k, `${v}:${n}`, opcoes)
    await apagarFatias(k, antigo)
  }),
  removeItem: (chave: string): Promise<void> => naFila(async () => {
    const k = limpa(chave), i = await indice(k).catch(() => null)
    await SecureStore.deleteItemAsync(k)
    await apagarFatias(k, i)
  }),
}
