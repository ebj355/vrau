import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { Botao } from '@/componentes/Botao'
import { Vazio } from '@/componentes/Estados'
import { ListaVagas } from '@/componentes/ListaVagas'
import { Tela } from '@/componentes/Tela'
import { TopoInicio } from '@/componentes/TopoInicio'
import { consultas, useOnde, useSessao, useVagas } from '@/lib/consultas'

export default function Inicio() {
  const router = useRouter(), t = useSessao().data?.trabalhador, so = t?.so_meus_horarios ?? false, { ponto, pronto } = useOnde()
  const q = useVagas(so ? { livres: true } : {}), topo = useMemo(() => <TopoInicio vagas={q.data} />, [q.data])
  const semLugar = pronto && !ponto
  return (
    <Tela rola={false}>
      <ListaVagas q={q} topo={topo} atualizar={() => Promise.all(['vagas', 'empresas', 'sessao', 'turnos'].map((k) => consultas.invalidateQueries({ queryKey: [k] })))}
        vazio={semLugar ? <Vazio titulo="Diga onde você está" texto="Marque um endereço para ver as vagas perto dele."><Botao titulo="Marcar endereço" onPress={() => router.push('/conta/endereco')} /></Vazio>
          : <Vazio titulo="Nenhuma vaga por perto agora" texto={so ? 'Você escolheu ver só vagas nos seus dias livres.' : 'As vagas novas aparecem aqui. Você também pode aumentar o raio de busca.'}><Botao titulo={so ? 'Abrir minha agenda' : 'Aumentar o raio'} tipo="claro" onPress={() => (so ? router.navigate({ pathname: '/turnos', params: { aba: 'agenda' } }) : router.push('/conta/endereco'))} /></Vazio>} />
    </Tela>
  )
}
