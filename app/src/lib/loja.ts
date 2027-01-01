// Estado compartilhado mínimo, sem biblioteca: só quem usa o valor redesenha.
import { useSyncExternalStore } from 'react'

export interface Loja<T> { ler: () => T; mudar: (x: Partial<T> | ((a: T) => T)) => void; ouvir: (f: () => void) => () => void }

export function criarLoja<T extends object>(inicial: T): Loja<T> {
  let valor = inicial
  const ouvintes = new Set<() => void>()
  return {
    ler: () => valor,
    mudar: (x) => { valor = typeof x === 'function' ? x(valor) : { ...valor, ...x }; ouvintes.forEach((f) => f()) },
    ouvir: (f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } },
  }
}
export const useLoja = <T>(l: Loja<T>): T => useSyncExternalStore(l.ouvir, l.ler, l.ler)
