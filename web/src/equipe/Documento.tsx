import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, FileText } from 'lucide-react'
import { ROTULO_DOC } from '../contrato'
import { diaHora } from '../lib/formato'
import { urlAssinada } from '../lib/arquivos'
import { useAcao } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { DocAdmin } from '../tipos'
import { Botao, Falhou } from '../ui/Basicos'
import { etiquetaDoc } from '../ui/DocumentosEmpresa'
import { Confirmar } from '../ui/Janela'

/** Mostra um arquivo privado por endereço temporário. */
export function Arquivo({ path, nome }: { path: string; nome: string }) {
  const q = useQuery({ queryKey: ['arquivo', path], queryFn: () => urlAssinada(path), staleTime: 240_000, gcTime: 240_000 }), pdf = /\.pdf$/i.test(path), [quebrou, setQuebrou] = useState(false)
  if (q.error) return <Falhou erro={q.error} denovo={() => void q.refetch()} />
  if (!q.data) return <i className="osso" style={{ height: 180 }} />
  return <a className="arq-ver" href={q.data} target="_blank" rel="noopener noreferrer">{pdf || quebrou ? <span className="pdf"><FileText size={36} aria-hidden />{pdf ? 'Abrir PDF' : 'Arquivo não encontrado'}</span> : <img src={q.data} alt={nome} onError={() => setQuebrou(true)} />}<small>Abrir em outra aba<ExternalLink size={14} aria-hidden /></small></a>
}
export function Documento({ d }: { d: DocAdmin }) {
  const [recusa, setRecusa] = useState(false), decidir = useAcao(({ ok, m }: { ok: boolean; m?: string }) => rpc('adm_decidir_documento', { p_id: d.id, p_ok: ok, p_motivo: m ?? '' }), { ok: (_, a) => a.ok ? 'Documento aprovado.' : 'Documento recusado.', depois: () => setRecusa(false) })
  return <article className="doc-adm"><div className="secao" style={{ margin: 0 }}><strong>{ROTULO_DOC[d.tipo] ?? d.tipo}</strong>{etiquetaDoc(d.situacao)}</div><Arquivo path={d.path} nome={ROTULO_DOC[d.tipo] ?? d.tipo} /><small className="ap">Enviado {diaHora(d.enviado_em)}</small>{d.motivo && <p className="erro">{d.motivo}</p>}
    <div className="chips">{d.situacao !== 'aprovado' && <Botao pequeno tipo="claro" ocupado={decidir.isPending} onClick={() => decidir.mutate({ ok: true })}>Aprovar</Botao>}{d.situacao !== 'recusado' && <Botao pequeno tipo="claro" disabled={decidir.isPending} onClick={() => setRecusa(true)}>Recusar</Botao>}</div>
    {recusa && <Confirmar titulo="Recusar documento?" acao="Recusar" perigo ocupado={decidir.isPending} fechar={() => setRecusa(false)} confirma={(m) => decidir.mutate({ ok: false, m })} motivo={{ rotulo: 'O que a pessoa precisa corrigir', sugestoes: ['Foto cortada ou borrada', 'Documento vencido', 'O nome não confere com o cadastro'] }} />}</article>
}
