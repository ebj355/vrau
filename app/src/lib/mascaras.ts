// Formatação enquanto a pessoa digita. Quem valida de verdade é o servidor.
const num = (t: string, n: number) => t.replace(/\D/g, '').slice(0, n)
export const cpf = (t: string) => num(t, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
export const data = (t: string) => num(t, 8).replace(/(\d{2})(\d)/, '$1/$2').replace(/(\d{2})(\d)/, '$1/$2')
export const fone = (t: string) => { const d = num(t, 11); return d.length < 3 ? d : `(${d.slice(0, 2)}) ${d.length > 10 ? `${d.slice(2, 7)}-${d.slice(7)}` : d.length > 6 ? `${d.slice(2, 6)}-${d.slice(6)}` : d.slice(2)}` }
export const dataISO = (t: string) => { const [d, m, a] = t.split('/'); return a?.length === 4 ? `${a}-${m}-${d}` : '' }
export const dataBR = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')
/** 123.***.***-09: só o começo e o fim, para conferência. */
export const cpfOculto = (c: string) => (c?.length === 11 ? `${c.slice(0, 3)}.•••.•••-${c.slice(9)}` : '')
