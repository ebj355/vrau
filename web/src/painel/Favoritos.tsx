import { useState } from 'react'
import { Heart } from 'lucide-react'
import { dia, nota, primeiroNome, quando, reais } from '../contrato'
import { nomeMes, plural } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { PessoaEquipe } from '../tipos'
import { Abas, Avatar, Botao, Estado, Etiqueta, Linha, Quem, Topo, Vazio } from '../ui/Basicos'
import { Janela } from '../ui/Janela'
import { Curriculo } from './Candidatos'
import { usePortal, useVagas } from './contexto'

export default function Favoritos() {
  const { empresa, liberada } = usePortal(), q = useRpc<PessoaEquipe[]>('emp_equipe', { p_empresa: empresa.id }, { vivo: true }), [aba, setAba] = useState<'fav' | 'todos'>('fav'), [chama, setChama] = useState<PessoaEquipe | null>(null), [cv, setCv] = useState<PessoaEquipe | null>(null)
  const favoritar = useAcao((p: PessoaEquipe) => rpc('emp_favoritar', { p_empresa: empresa.id, p_trabalhador: p.id, p_on: !p.favorito }), { ok: (_, p) => p.favorito ? 'Saiu dos favoritos.' : `${primeiroNome(p.nome)} agora é favorito(a).` })
  const favs = q.data?.filter((p) => p.favorito).length ?? 0
  return (<><Topo titulo="Favoritos" sub="Quem já trabalhou com você. Marque quem quer chamar de novo." />
    <Abas rotulo="Lista" atual={aba} muda={setAba} itens={[['fav', 'Favoritos', favs], ['todos', 'Todos que já vieram', q.data?.length]]} />
    <Estado q={q} alto={160}>{(l) => { const lista = l.filter((p) => aba === 'todos' || p.favorito); return lista.length ? <div className="cartoes">{lista.map((p) => <article className="cartao pessoa" key={p.id}>
      <Quem img={<Avatar nome={p.nome} foto={p.foto_path} t={52} />} nome={p.nome} sub={`Nota ${nota(p.nota)}${p.funcoes?.length ? `, ${p.funcoes.join(', ')}` : ''}`}><button className="ico coracao" aria-pressed={p.favorito} aria-label={`${p.favorito ? 'Tirar dos favoritos' : 'Favoritar'}: ${p.nome}`} disabled={favoritar.isPending} onClick={() => favoritar.mutate(p)}><Heart size={22} /></button></Quem>
      {p.favoritou_empresa && <Etiqueta cor="info">Favoritou sua empresa</Etiqueta>}
      <div><Linha r="Turnos com você">{p.turnos_aqui}</Linha><Linha r="Último">{dia(p.ultimo)}</Linha><Linha r={`Em ${nomeMes()}`}>{p.no_mes} de {p.limite_mes}</Linha></div>
      <div className="chips"><Botao pequeno disabled={!liberada} onClick={() => setChama(p)}>Chamar de novo</Botao><Botao pequeno tipo="claro" onClick={() => setCv(p)}>Currículo</Botao></div></article>)}</div>
      : <div className="cartao"><Vazio img="trofeu" titulo={aba === 'fav' && l.length ? 'Nenhum favorito ainda' : 'Ninguém trabalhou aqui ainda'}>{aba === 'fav' && l.length ? <button className="lk" onClick={() => setAba('todos')}>Ver quem já veio e favoritar</button> : 'Depois do primeiro turno concluído, a pessoa aparece nesta lista.'}</Vazio></div> }}</Estado>
    {chama && <Convite p={chama} fechar={() => setChama(null)} />}
    {cv && <Janela titulo={cv.nome} sub={`${plural(cv.turnos, 'turno', 'turnos')} no Vrau, ${plural(cv.faltas, 'falta', 'faltas')}`} fechar={() => setCv(null)}><Curriculo t={cv} /></Janela>}</>)
}
function Convite({ p, fechar }: { p: PessoaEquipe; fechar: () => void }) {
  const q = useVagas(), { criarVaga } = usePortal()
  const chamar = useAcao((v: string) => rpc('emp_convidar', { p_vaga: v, p_trabalhador: p.id }), { ok: `Convite enviado para ${primeiroNome(p.nome)}.`, depois: fechar })
  return <Janela titulo={`Chamar ${primeiroNome(p.nome)} para qual vaga?`} sub="A pessoa recebe o convite no app e decide se aceita." fechar={fechar}><Estado q={q}>{(l) => { const abertas = l.filter((v) => v.aba === 'aberta' && v.situacao === 'aberta').reverse(); return abertas.length ? <div className="opcoes una">{abertas.map((v) => <button key={v.id} disabled={chamar.isPending} onClick={() => chamar.mutate(v.id)}><span><strong>{v.categoria}</strong><small>{quando(v)}, {v.loja}</small></span><b>{reais(v.valor)}</b></button>)}</div> : <Vazio titulo="Nenhuma vaga aberta">Publique uma vaga para poder convidar.<br /><Botao onClick={() => { fechar(); criarVaga() }}>Criar vaga</Botao></Vazio> }}</Estado></Janela>
}
