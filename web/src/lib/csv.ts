/** Texto que começa com = + - @ vira fórmula em planilhas. O apóstrofo na frente impede isso. */
const texto = (s: string) => { const limpo = s.replace(/[\r\n\t]+/g, ' '); return `"${(/^\s*[=+\-@]/.test(limpo) ? "'" + limpo : limpo).replace(/"/g, '""')}"` }
const celula = (v: string | number | null) => v == null ? '' : typeof v === 'number' ? (v / 100).toFixed(2).replace('.', ',') : texto(v)

/** Números chegam em centavos. Ponto e vírgula e BOM: abre certo no Excel em português. */
export function baixarCSV(nome: string, cabecalho: string[], linhas: (string | number | null)[][]) {
  const corpo = [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + corpo], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = nome; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
