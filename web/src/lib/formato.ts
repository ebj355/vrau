// Formatação e máscaras que não estão no contrato.
import { dia, hora, diaISO } from '../contrato'

const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const diaHora = (iso: string) => `${dia(iso)}, ${hora(iso)}`
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
export const so = (s: string) => s.replace(/\D/g, '')

/** Data de um instante no fuso de São Paulo: 2027-01-02 */
export const isoLocal = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
export const ehHoje = (iso: string) => isoLocal(iso) === diaISO()
/** Rótulo de um dia (2027-01-02) → "Hoje", "Amanhã" ou "Sáb 02/01" */
export function rotuloDia(d: string): string { return d === diaISO() ? 'Hoje' : d === diaISO(1) ? 'Amanhã' : dia(`${d}T12:00:00-03:00`) }
export function somaDias(d: string, n: number): string { return new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10) }
export const nomeMes = (d = diaISO()) => MES[Number(d.slice(5, 7)) - 1]
export function dataBR(iso: string): string { const [a, m, d] = isoLocal(iso).split('-'); return `${d}/${m}/${a}` }

/** "há 5 min", "há 3 h", "Sáb 02/01, 08h" */
export function faz(iso: string): string {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 6e4)
  return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : diaHora(iso)
}

/** Aceita CNPJ só com números ou com letras: 12.ABC.345/01DE-35 */
export function mascaraCNPJ(s: string): string {
  const x = s.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14)
  return x.replace(/^(.{2})(.)/, '$1.$2').replace(/^(.{6})(.)/, '$1.$2').replace(/^(.{10})(.)/, '$1/$2').replace(/^(.{15})(.)/, '$1-$2')
}
export function cnpjValido(s: string): boolean {
  const c = s.toUpperCase().replace(/[^0-9A-Z]/g, '')
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false
  const digito = (n: number) => { let soma = 0, peso = 2; for (let i = n - 1; i >= 0; i--) { soma += (c.charCodeAt(i) - 48) * peso; peso = peso === 9 ? 2 : peso + 1 } const r = soma % 11; return r < 2 ? 0 : 11 - r }
  return digito(12) === Number(c[12]) && digito(13) === Number(c[13])
}
export function mascaraFone(s: string): string {
  const x = so(s).slice(0, 11); if (x.length < 3) return x
  const corte = x.length > 10 ? 7 : 6
  return `(${x.slice(0, 2)}) ${x.slice(2, corte)}${x.length > corte ? '-' + x.slice(corte) : ''}`
}
export const mascaraCEP = (s: string) => so(s).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2')
export const mascaraCPF = (s: string) => so(s).slice(0, 11).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
export const estrelasTexto = (n: number) => plural(n, 'estrela', 'estrelas')
