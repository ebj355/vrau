// No navegador, a sessão fica no armazenamento local (só para testes e demonstração).
const tenta = <T>(f: () => T, reserva: T): T => { try { return f() } catch { return reserva } }
export const cofre = {
  getItem: async (k: string): Promise<string | null> => tenta(() => localStorage.getItem(k), null),
  setItem: async (k: string, v: string): Promise<void> => tenta(() => localStorage.setItem(k, v), undefined),
  removeItem: async (k: string): Promise<void> => tenta(() => localStorage.removeItem(k), undefined),
}
