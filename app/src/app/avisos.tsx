import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { FlatList, Pressable, View } from 'react-native'
import { dia, hora, type Notificacao } from '@/contrato'
import { Carrega, Vazio } from '@/componentes/Estados'
import { Icone } from '@/componentes/Icone'
import type { NomeIcone } from '@/componentes/icones'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { consultas, useNotificacoes } from '@/lib/consultas'
import { rotaDoAviso } from '@/lib/destinos'
import { cor, margem, sombra } from '@/tema'

const ICONES: Record<string, NomeIcone> = { vaga: 'mala', turno: 'agenda', ocorrencia: 'alerta', conversa: 'conversa', cadastro: 'pessoa', ajuda: 'ajuda' }

export default function Avisos() {
  const router = useRouter(), q = useNotificacoes(), marcou = useRef(false)
  useEffect(() => { // marca como lidas ao abrir; o destaque das novas continua até sair da tela
    if (marcou.current || !q.data?.some((n) => !n.lida)) return
    marcou.current = true
    rpc('notificacoes_lidas').then(() => consultas.invalidateQueries({ queryKey: ['sessao'] })).catch(() => undefined)
  }, [q.data])
  const novas = useRef(new Set<number>()); q.data?.forEach((n) => { if (!n.lida) novas.current.add(n.id) })
  const linha = ({ item: n }: { item: Notificacao }) => { const rota = rotaDoAviso(n.destino, n.destino_id), nova = novas.current.has(n.id); return (
    <Pressable disabled={!rota} onPress={() => rota && router.push(rota)} accessibilityRole={rota ? 'button' : undefined} style={({ pressed }) => [{ flexDirection: 'row', gap: 12, backgroundColor: cor.branco, borderRadius: 18, borderWidth: 1, borderColor: nova ? '#A9CDBD' : cor.linha, padding: 14 }, sombra, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: cor.mataClara, alignItems: 'center', justifyContent: 'center' }}><Icone nome={ICONES[n.destino] ?? 'sino'} tam={22} cor={cor.mata} /></View>
      <View style={{ flex: 1, gap: 2 }}><T peso={700}>{n.titulo}</T><T tam={14} cor={cor.texto2}>{n.texto}</T><Apoio tam={12.5}>{dia(n.criado_em)}, {hora(n.criado_em)}{nova ? ' · novo' : ''}</Apoio></View>
      {nova && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: cor.mata, marginTop: 6 }} />}
    </Pressable>) }
  return <Tela titulo="Avisos" rola={false}><Carrega q={q} esqueleto={undefined}>{(l) => <FlatList data={l} keyExtractor={(n) => String(n.id)} renderItem={linha} contentContainerStyle={{ padding: margem, gap: 10 }} ListEmptyComponent={<Vazio titulo="Nenhum aviso" texto="Respostas das empresas, lembretes e pagamentos aparecem aqui." imagem="sino" />} />}</Carrega></Tela>
}
