import { useRouter } from 'expo-router'
import { memo } from 'react'
import { ScrollView } from 'react-native'
import { limparFiltros, mudarFiltros, quantosFiltros, useFiltros, type Filtros } from '@/lib/filtros'
import { margem } from '@/tema'
import { Pilula } from './Base'

/** Pílulas de filtro. No Início, tocar abre a busca já filtrada. */
export const FiltrosRapidos = memo(function FiltrosRapidos({ inicio }: { inicio?: boolean }) {
  const router = useRouter(), f = useFiltros(), n = quantosFiltros(f)
  const usar = (p: Partial<Filtros>) => { if (inicio) { limparFiltros(p); router.push('/vagas') } else mudarFiltros(p) }
  const lig = (x: boolean) => !inicio && x
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -margem, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: margem, paddingVertical: 4 }}>
      <Pilula icone="ajuste" texto={!inicio && n ? `Filtros (${n})` : 'Filtros'} ligada={lig(n > 0)} onPress={() => { if (inicio) limparFiltros(); router.push(inicio ? '/filtros?ir=vagas' : '/filtros') }} />
      <Pilula icone="coracao" texto="Favoritas" ligada={lig(f.favoritas)} onPress={() => usar({ favoritas: inicio || !f.favoritas })} />
      <Pilula texto="Meus dias livres" ligada={lig(f.livres)} onPress={() => usar({ livres: inicio || !f.livres })} />
      <Pilula texto="Sem currículo" ligada={lig(f.curriculo === false)} onPress={() => usar({ curriculo: !inicio && f.curriculo === false ? null : false })} />
      <Pilula texto="Maior valor" ligada={lig(f.ordem === 'valor')} onPress={() => usar({ ordem: !inicio && f.ordem === 'valor' ? 'perto' : 'valor' })} />
      <Pilula texto="Até 5 km" ligada={lig(f.raio_km === 5)} onPress={() => usar({ raio_km: !inicio && f.raio_km === 5 ? null : 5 })} />
    </ScrollView>
  )
})
