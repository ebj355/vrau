import { useMemo, type ReactElement } from 'react'
import { FlatList, View } from 'react-native'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Vaga } from '@/contrato'
import { margem } from '@/tema'
import { AnuncioGrande, avisarRolagem } from './Anuncios'
import { EsqueletoLista, Erro } from './Estados'
import { usePuxar } from './Tela'
import { VagaLinha } from './VagaLinha'

type Linha = { chave: string; v: Vaga; anuncio: boolean }
/** Um anúncio grande a cada quatro vagas, a partir da terceira. Sem repetir anúncio. */
export function comAnuncios(l: Vaga[]): Linha[] {
  const g = l.filter((v) => v.banner === 'grande'), r: Linha[] = []
  l.forEach((v, i) => { r.push({ chave: v.id, v, anuncio: false }); const a = i % 4 === 2 ? g[Math.floor(i / 4)] : undefined; if (a) r.push({ chave: 'a' + a.id, v: a, anuncio: true }) })
  return r
}
const Espaco = () => <View style={{ height: 12 }} />
const desenha = ({ item }: { item: Linha }) => (item.anuncio ? <AnuncioGrande v={item.v} /> : <VagaLinha v={item.v} />)

interface Props { q: UseQueryResult<Vaga[]>; topo?: ReactElement; vazio: ReactElement; semAnuncio?: boolean; atualizar?: () => Promise<unknown>; baixo?: number }
export function ListaVagas({ q, topo, vazio, semAnuncio, atualizar, baixo = 28 }: Props) {
  const linhas = useMemo(() => (semAnuncio ? (q.data ?? []).map((v) => ({ chave: v.id, v, anuncio: false })) : comAnuncios(q.data ?? [])), [q.data, semAnuncio])
  const puxar = usePuxar(atualizar ?? q.refetch)
  return (
    <FlatList data={linhas} keyExtractor={(x) => x.chave} renderItem={desenha} ItemSeparatorComponent={Espaco} ListHeaderComponent={topo} refreshControl={puxar} onScroll={avisarRolagem} scrollEventThrottle={120}
      ListEmptyComponent={q.data ? vazio : q.isError ? <Erro erro={q.error} tentar={q.refetch} /> : <EsqueletoLista />} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      initialNumToRender={6} windowSize={9} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: margem, paddingTop: 8, paddingBottom: baixo }} />
  )
}
