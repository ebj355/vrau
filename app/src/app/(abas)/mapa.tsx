import { useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { reais, type Vaga } from '@/contrato'
import { Botao, BotaoRedondo } from '@/componentes/Botao'
import { EscolherOnde } from '@/componentes/EscolherOnde'
import { Vazio } from '@/componentes/Estados'
import { FiltrosRapidos } from '@/componentes/FiltrosRapidos'
import { FolhaArrastavel } from '@/componentes/FolhaArrastavel'
import { ListaVagas } from '@/componentes/ListaVagas'
import { Mapa } from '@/componentes/Mapa'
import { T } from '@/componentes/Texto'
import { useOnde, useTrabalhador, useVagas } from '@/lib/consultas'
import { limparFiltros, useFiltros } from '@/lib/filtros'
import { cor, sombraForte } from '@/tema'

const curto = (c: number) => (c % 100 ? reais(c) : reais(c).slice(0, -3))

export default function TelaMapa() {
  const b = useSafeAreaInsets(), router = useRouter(), f = useFiltros(), t = useTrabalhador(), { ponto, pronto, gps } = useOnde(), raio = f.raio_km ?? t?.raio_km ?? 10
  const q = useVagas(f), [alt, setAlt] = useState(0), [marcado, setMarcado] = useState<string | null>(null), [onde, setOnde] = useState(false), [vez, setVez] = useState(0), [semFundo, setSemFundo] = useState(false)
  // Vagas da mesma loja viram uma pílula só, com o maior valor e quantas são
  const grupos = useMemo(() => { const m = new Map<string, Vaga[]>(); q.data?.forEach((v) => m.set(v.loja_id, [...(m.get(v.loja_id) ?? []), v])); return m }, [q.data])
  const pontos = useMemo(() => [...grupos].map(([id, l]) => ({ id, lat: l[0].lat, lng: l[0].lng, texto: curto(Math.max(...l.map((v) => v.liquido))) + (l.length > 1 ? ` +${l.length - 1}` : '') })), [grupos])
  const daLoja = marcado ? grupos.get(marcado) : undefined, meia = Math.round(alt * 0.44), n = q.data?.length ?? 0
  if (pronto && !ponto) return <View style={{ flex: 1, justifyContent: 'center', padding: 16, backgroundColor: cor.nevoa }}><Vazio titulo="Diga onde você está" texto="O mapa mostra as vagas em volta do seu endereço."><Botao titulo="Marcar endereço" onPress={() => router.push('/conta/endereco')} /></Vazio></View>
  return (
    <View style={{ flex: 1, backgroundColor: '#E6EBE6', overflow: 'hidden' }} onLayout={(ev) => setAlt(ev.nativeEvent.layout.height)}>
      {ponto && alt > 0 && <Mapa dados={{ modo: 'vagas', centro: ponto, eu: ponto, raio_km: raio, pontos, marcado, margemBaixo: meia, vez }} onMensagem={(m) => { if (m.tipo === 'ponto') setMarcado((a) => (a === m.id ? null : m.id)); if (m.tipo === 'fundo') setSemFundo(true) }} />}
      <View style={[e.sobre, { top: b.top + 12 }]} pointerEvents="box-none">
        <View style={[e.pilula, sombraForte]}><T tam={14} peso={700} centro numberOfLines={1}>Vagas em até {raio} km {gps ? 'de você' : 'do seu endereço'}</T></View>
        <BotaoRedondo nome="mira" rotulo="Centralizar ou mudar o lugar da busca" onPress={() => { setVez(vez + 1); setOnde(true) }} style={sombraForte} />
      </View>
      {semFundo && <View style={[e.falha, { top: b.top + 72 }]}><T tam={12.5} peso={600} cor={cor.texto2}>As ruas não carregaram agora. As vagas estão no lugar certo.</T></View>}
      {alt > 0 && (
        <FolhaArrastavel altura={alt} paradas={[84, meia, alt - b.top - 72]} topo={
          <View style={{ minHeight: 45, paddingHorizontal: 16, justifyContent: 'center' }}><T tam={17} peso={700} numberOfLines={1}>{daLoja ? daLoja[0].empresa : q.data ? (n === 1 ? '1 vaga disponível' : `${n} vagas disponíveis`) : 'Buscando vagas'}</T></View>}>
          <ListaVagas q={daLoja ? ({ ...q, data: daLoja } as typeof q) : q} semAnuncio baixo={20} topo={<View style={{ paddingBottom: 10 }}>{daLoja ? <Botao pequeno tipo="claro" titulo="Ver todas as vagas" onPress={() => setMarcado(null)} /> : <FiltrosRapidos />}</View>}
            vazio={<Vazio titulo="Nada nesta região" texto="Aumente a distância ou limpe os filtros."><Botao titulo="Limpar filtros" tipo="claro" onPress={() => limparFiltros()} /></Vazio>} />
        </FolhaArrastavel>
      )}
      <EscolherOnde aberta={onde} fechar={() => setOnde(false)} />
    </View>
  )
}
const e = StyleSheet.create({
  sobre: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', gap: 10, alignItems: 'center' },
  pilula: { flex: 1, backgroundColor: cor.branco, borderRadius: 999, minHeight: 48, paddingHorizontal: 18, justifyContent: 'center' },
  falha: { position: 'absolute', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,.92)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
})
