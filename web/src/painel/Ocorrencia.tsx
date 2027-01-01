import { useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { primeiroNome, reais, type Caso, type Ocorrencia as TOcorrencia, type TurnoEmpresa } from '../contrato'
import { diaHora } from '../lib/formato'
import { enviarArquivo } from '../lib/arquivos'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import { Alerta, Botao, Estado } from '../ui/Basicos'
import { Area, Arquivo, Campo } from '../ui/Campos'
import { Confirmar } from '../ui/Janela'

function Relato({ turno, caso, resposta }: { turno: string; caso: string; resposta?: boolean }) {
  const { usuario } = useSessao(), [t, setT] = useState(''), [f, setF] = useState<File | null>(null), [bo, setBo] = useState('')
  const enviar = useAcao(async () => { const p_prova = f ? await enviarArquivo('documentos', usuario!, f) : null; await rpc(resposta ? 'ocorrencia_responder' : 'ocorrencia_abrir', { p_turno: turno, p_lado: 'E', ...(resposta ? {} : { p_caso: caso }), p_relato: t, p_prova, p_bo: bo }) }, { ok: 'Relato enviado para a equipe Vrau.' })
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); enviar.mutate() }}><Area rotulo="Conte o que aconteceu" dica="Horários e nomes ajudam na análise." rows={4} maxLength={2000} value={t} onChange={(e) => setT(e.target.value)} /><Arquivo rotulo="Foto ou documento (opcional)" dica="JPG, PNG ou PDF, até 8 MB" muda={setF} />{['furto', 'conduta', 'acidente'].includes(caso) && <Campo rotulo="Número do boletim de ocorrência, se já tiver" maxLength={40} value={bo} onChange={(e) => setBo(e.target.value)} />}<Botao type="submit" ocupado={enviar.isPending} disabled={t.trim().length < 10}>Enviar relato</Botao></form>
}
export function Ocorrencia({ t }: { t: TurnoEmpresa }) {
  const q = useRpc<TOcorrencia | null>('ocorrencia', { p_turno: t.id, p_lado: 'E' }, { vivo: true }), casos = useConfig().data?.casos.filter((c) => c.lado === 'E') ?? [], [caso, setCaso] = useState<Caso | null>(null), [conc, setConc] = useState(false)
  const concordar = useAcao(() => rpc('ocorrencia_concordar', { p_turno: t.id, p_lado: 'E' }), { ok: 'Acordo registrado.', depois: () => setConc(false) })
  return <Estado q={q}>{(o) => {
    if (!o) return caso ? <div className="pilha"><button className="lk volta" onClick={() => setCaso(null)}><ArrowLeft size={16} aria-hidden />Outro problema</button><h2>{caso.titulo}</h2>{caso.orientacao && <Alerta cor={caso.grave ? 'nao' : 'espera'}>{caso.orientacao}</Alerta>}<Relato turno={t.id} caso={caso.id} /></div>
      : <div className="pilha"><p>Escolha o que aconteceu. {t.situacao === 'concluido' ? 'Este turno já foi pago, então a decisão fica registrada e o dinheiro não volta sozinho.' : 'O valor fica travado até a análise.'}</p>{[...new Set(casos.map((c) => c.grupo))].map((g) => <div key={g} className="grupo"><h3>{g}</h3>{casos.filter((c) => c.grupo === g).map((c) => <button key={c.id} onClick={() => setCaso(c)}>{c.titulo}<ChevronRight size={18} aria-hidden /></button>)}</div>)}</div>
    const fim = o.situacao === 'resolvida', minha = o.aberta_por === 'E'
    return <div className="pilha"><h2>{o.titulo}</h2><p className="ap">{minha ? 'Você relatou' : `${primeiroNome(t.trabalhador.nome)} relatou`} em {diaHora(o.criado_em)}.</p>
      <ol className="situacao">{([['Ocorrência aberta', true], [minha ? 'Resposta do profissional' : 'Sua resposta', minha ? o.outro_respondeu : !!o.meu_relato], ['Análise do Vrau', fim], ['Resultado', fim]] as const).map(([r, ok]) => <li key={r} className={ok ? 'ok' : ''}><span>{r}</span><small>{ok ? 'feito' : 'aguardando'}</small></li>)}</ol>
      {o.orientacao && <Alerta cor={o.grave ? 'nao' : 'espera'}>{o.orientacao}</Alerta>}
      {o.travado && <Alerta>{reais(o.valor + o.adicional)} estão travados até o resultado.</Alerta>}
      {o.meu_relato && <blockquote><small>Seu relato</small>{o.meu_relato}</blockquote>}
      {fim ? <Alerta cor="ok"><strong>Resultado:</strong> {o.decisao}{o.pct !== null && o.situacao_turno === 'resolvido' && <> O profissional ficou com {o.pct}% da diária.</>}</Alerta>
        : !o.meu_relato ? <>{!minha && !o.grave && <Alerta acao={<Botao pequeno tipo="claro" onClick={() => setConc(true)}>Concordo</Botao>}>Se concordar, o caso termina agora com {o.sugerido}% da diária para o profissional.</Alerta>}<h3>Conte o seu lado até {diaHora(o.prazo)}</h3><Relato turno={t.id} caso={o.caso} resposta /></>
          : <p>Uma pessoa da equipe Vrau vai ler os dois lados antes de decidir. Você recebe um aviso.</p>}
      {conc && <Confirmar titulo="Concordar com o relato?" acao="Concordo" ocupado={concordar.isPending} fechar={() => setConc(false)} confirma={() => concordar.mutate()}><p>{o.travado ? `${reais(Math.round(o.valor * o.sugerido / 100))} (${o.sugerido}% da diária) saem da sua reserva e o resto volta ao saldo.` : t.situacao === 'concluido' ? 'O pagamento já foi feito e não muda.' : `${reais(Math.round(o.valor * o.sugerido / 100))} (${o.sugerido}% da diária) saem do seu saldo disponível.`}{o.adicional > 0 && t.situacao !== 'concluido' && (o.sugerido > 0 ? ` O adicional Pro de ${reais(o.adicional)} também é cobrado.` : ` O adicional Pro de ${reais(o.adicional)} não é cobrado.`)} Isso não pode ser desfeito.</p></Confirmar>}
    </div>
  }}</Estado>
}
