// Convite direto para profissionais Pro da região, em vaga só Pro.
import { dia, nota, quando, type ProPerto, type VagaEmpresa } from '../contrato'
import { plural } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Avatar, Botao, Estado, Quem, Vazio } from '../ui/Basicos'
import { Janela } from '../ui/Janela'

export function ChamarPro({ v, fechar }: { v: VagaEmpresa; fechar: () => void }) {
  const q = useRpc<ProPerto[]>('emp_pro_perto', { p_vaga: v.id })
  const chamar = useAcao((p: ProPerto) => rpc('emp_convidar', { p_vaga: v.id, p_trabalhador: p.id }), { ok: (_, p) => `Convite enviado para ${p.nome}.` })
  return <Janela titulo="Profissionais Pro perto da loja" sub={`${v.categoria}, ${dia(v.inicio)}. Quem for convidado decide se aceita.`} fechar={fechar}>
    <Estado q={q} alto={120}>{(l) => l.length ? <div className="pilha">{l.map((p) => <div className="linha-pessoa" key={p.id}><Quem img={<Avatar nome={p.nome} foto={p.foto_path} t={44} />} nome={p.nome} sub={`Nota ${nota(p.nota)}, ${plural(p.turnos, 'turno', 'turnos')}`} /><Botao pequeno ocupado={chamar.isPending && chamar.variables?.id === p.id} disabled={chamar.isPending} onClick={() => chamar.mutate(p)}>Convidar</Botao></div>)}</div>
      : <Vazio titulo="Ninguém para convidar agora">Quem é Pro e está perto continua vendo a vaga ({quando(v)}) no app.</Vazio>}</Estado></Janela>
}
