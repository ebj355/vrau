import { useLocalSearchParams, useRouter } from 'expo-router'
import { View } from 'react-native'
import { reais, ROTULO_PERIODO, type Periodo } from '@/contrato'
import { Cartao, Grupo, LinhaChave, Pilula } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { Deslizante } from '@/componentes/Campo'
import { Tela, useVoltar } from '@/componentes/Tela'
import { Secao } from '@/componentes/Texto'
import { useConfig, useTrabalhador, useVagas } from '@/lib/consultas'
import { alternar, limparFiltros, mudarFiltros, ORDENS, useFiltros } from '@/lib/filtros'

export default function Filtros() {
  const router = useRouter(), voltar = useVoltar(), f = useFiltros(), c = useConfig().data, base = useTrabalhador()?.raio_km ?? 10, raio = f.raio_km ?? base, q = useVagas(f)
  const linha = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const, n = q.data?.length
  // Vindo da busca ou do mapa, volta para lá; vindo do Início, abre a busca.
  const { ir } = useLocalSearchParams<{ ir?: string }>(), ver = () => (ir === 'vagas' || !router.canGoBack() ? router.replace('/vagas') : router.back())
  return (
    <Tela titulo="Filtros" voltar={voltar} direita={<Link titulo="Limpar" onPress={() => limparFiltros({ q: f.q })} />} rodape={<Botao titulo={n == null || q.isPlaceholderData ? 'Ver vagas' : n === 1 ? 'Ver 1 vaga' : `Ver ${n} vagas`} onPress={ver} />}>
      <Secao>Serviço</Secao>
      <View style={linha}>{c?.categorias.map((x) => <Pilula key={x.id} texto={x.nome} ligada={f.categorias.includes(x.id)} onPress={() => mudarFiltros({ categorias: alternar(f.categorias, x.id) })} />)}</View>
      <Secao>Horário</Secao>
      <View style={linha}>{(Object.keys(ROTULO_PERIODO) as Periodo[]).map((x) => <Pilula key={x} texto={ROTULO_PERIODO[x]} ligada={f.periodos.includes(x)} onPress={() => mudarFiltros({ periodos: alternar(f.periodos, x) })} />)}</View>
      <Cartao style={{ gap: 14 }}>
        <Deslizante rotulo="Distância" texto={`até ${raio} km`} valor={raio} min={1} max={50} onMuda={(v) => mudarFiltros({ raio_km: v })} />
        <Deslizante rotulo="Você recebe pelo menos" texto={f.valor_min ? reais(f.valor_min) : 'Qualquer valor'} valor={f.valor_min / 100} min={0} max={300} passo={10} onMuda={(v) => mudarFiltros({ valor_min: v * 100 })} />
      </Cartao>
      <Secao>Currículo</Secao>
      <View style={linha}>{([[null, 'Todas'], [false, 'Sem currículo'], [true, 'Pede currículo']] as const).map(([v, t]) => <Pilula key={t} radio texto={t} ligada={f.curriculo === v} onPress={() => mudarFiltros({ curriculo: v })} />)}</View>
      <Secao>Ordenar por</Secao>
      <View style={linha}>{ORDENS.map(([v, t]) => <Pilula key={v} radio texto={t} ligada={f.ordem === v} onPress={() => mudarFiltros({ ordem: v })} />)}</View>
      <Grupo>
        <LinhaChave titulo="Só nos meus dias livres" texto="Usa a sua agenda" ligada={f.livres} onMuda={(v) => mudarFiltros({ livres: v })} />
        <LinhaChave titulo="Só favoritas" ligada={f.favoritas} onMuda={(v) => mudarFiltros({ favoritas: v })} />
      </Grupo>
    </Tela>
  )
}
