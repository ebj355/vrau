import { ROTULO_DOC } from '../contrato'
import { enviarArquivo } from '../lib/arquivos'
import { useAcao } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import type { DocEmpresa } from '../tipos'
import { Etiqueta } from './Basicos'
import { Arquivo } from './Campos'

export const TIPOS_DOC = ['documento_responsavel', 'cartao_cnpj'] as const
const DICA: Record<string, string> = { documento_responsavel: 'RG ou CNH, frente e verso. Foto ou PDF, até 8 MB.', cartao_cnpj: 'Comprovante de inscrição emitido no site da Receita. Foto ou PDF.' }
export const etiquetaDoc = (s: DocEmpresa['situacao'] | undefined) => s === 'aprovado' ? <Etiqueta cor="ok">Conferido</Etiqueta> : s === 'recusado' ? <Etiqueta cor="nao">Recusado</Etiqueta> : s ? <Etiqueta cor="espera">Em análise</Etiqueta> : <Etiqueta>Falta enviar</Etiqueta>

/** Envio dos dois documentos da empresa. Só o dono vê e envia. */
export function DocumentosEmpresa({ empresa, docs }: { empresa: string; docs: DocEmpresa[] }) {
  const { usuario } = useSessao()
  const enviar = useAcao(async ({ tipo, f }: { tipo: string; f: File }) => { const path = await enviarArquivo('documentos', usuario!, f); await rpc('enviar_documento', { p_tipo: tipo, p_path: path, p_empresa: empresa }) }, { ok: 'Documento enviado.' })
  return (
    <div className="pilha" aria-busy={enviar.isPending}>{TIPOS_DOC.map((t) => { const d = docs.find((x) => x.tipo === t); const vai = enviar.isPending && enviar.variables?.tipo === t; return (
      <div key={t} className="doc"><fieldset disabled={enviar.isPending}><Arquivo key={d ? 'tem' : 'nao'} rotulo={ROTULO_DOC[t]} dica={DICA[t]} atual={vai ? 'Enviando...' : d ? 'Arquivo enviado' : undefined} muda={(f) => enviar.mutate({ tipo: t, f })} /></fieldset>{etiquetaDoc(d?.situacao)}{d?.situacao === 'recusado' && <p className="erro">{d.motivo}</p>}</div>) })}</div>)
}
