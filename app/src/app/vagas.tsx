import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { Botao, BotaoRedondo } from '@/componentes/Botao'
import { Vazio } from '@/componentes/Estados'
import { FiltrosRapidos } from '@/componentes/FiltrosRapidos'
import { Icone } from '@/componentes/Icone'
import { ListaVagas } from '@/componentes/ListaVagas'
import { Tela, useVoltar } from '@/componentes/Tela'
import { Apoio, Secao } from '@/componentes/Texto'
import { useConfig, useTrabalhador, useVagas } from '@/lib/consultas'
import { limparFiltros, mudarFiltros, useFiltros } from '@/lib/filtros'
import { cor, letra, margem, semContorno, sombra } from '@/tema'

export default function Vagas() {
  const f = useFiltros(), voltar = useVoltar(), { foco } = useLocalSearchParams<{ foco?: string }>(), [texto, setTexto] = useState(f.q), [ativo, setAtivo] = useState(false)
  const c = useConfig().data, raio = f.raio_km ?? useTrabalhador()?.raio_km ?? 10, q = useVagas(f)
  useEffect(() => { const t = setTimeout(() => { if (texto !== f.q) mudarFiltros({ q: texto }) }, 350); return () => clearTimeout(t) }, [texto, f.q])
  const nomes = f.categorias.map((id) => c?.categorias.find((x) => x.id === id)?.nome).filter(Boolean).join(', '), n = q.data?.length ?? 0
  return (
    <Tela rola={false}>
      <View style={e.topo}>
        <BotaoRedondo nome="voltar" rotulo="Voltar" onPress={voltar} />
        <View style={[e.busca, sombra, ativo && { borderColor: cor.mata }]}>
          <Icone nome="busca" cor={cor.mata} tam={21} />
          <TextInput value={texto} onChangeText={setTexto} autoFocus={foco === '1'} placeholder="Serviço, empresa ou bairro" placeholderTextColor="#5F6E66" accessibilityLabel="Buscar serviço, empresa ou bairro" returnKeyType="search" onFocus={() => setAtivo(true)} onBlur={() => setAtivo(false)} style={[e.campo, semContorno]} maxFontSizeMultiplier={1.3} />
          {!!texto && <BotaoRedondo nome="fechar" rotulo="Limpar busca" fundo="transparent" cor={cor.texto2} onPress={() => { setTexto(''); mudarFiltros({ q: '' }) }} />}
        </View>
      </View>
      <ListaVagas q={q} topo={
        <View style={{ gap: 10, paddingBottom: 12 }}>
          {!!nomes && <Secao>{nomes}</Secao>}
          <FiltrosRapidos />
          {q.data && <Apoio accessibilityLiveRegion="polite">{n === 1 ? '1 vaga' : `${n} vagas`} em até {raio} km</Apoio>}
        </View>}
        vazio={<Vazio titulo="Nada por aqui ainda" texto="Aumente a distância ou limpe os filtros."><Botao titulo="Limpar filtros" tipo="claro" onPress={() => { setTexto(''); limparFiltros() }} /></Vazio>} />
    </Tela>
  )
}
const e = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: margem, paddingVertical: 8 },
  busca: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: cor.branco, borderRadius: 999, borderWidth: 1, borderColor: cor.linha, paddingLeft: 16, minHeight: 52 },
  campo: { flex: 1, minWidth: 0, minHeight: 50, fontFamily: letra[400], fontSize: 16, color: cor.tinta, padding: 0 },
})
