import { useRouter } from 'expo-router'
import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { horario, km, dia, reais, type Vaga } from '@/contrato'
import { avisarErro } from '@/lib/aviso'
import { eventoBanner, favoritar } from '@/lib/consultas'
import { cor, raio, sombra } from '@/tema'
import { Etiqueta } from './Base'
import { LogoEmpresa, Nota } from './Empresa'
import { Icone } from './Icone'
import { Apoio, T } from './Texto'

export const Coracao = ({ ligado, onPress, rotulo }: { ligado: boolean; onPress: () => void; rotulo: string }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ selected: ligado }} style={({ pressed }) => [e.coracao, pressed && { opacity: 0.5 }]}>
    <Icone nome="coracao" tam={23} cor={ligado ? cor.coracao : cor.texto2} cheio={ligado} />
  </Pressable>
)

/** Uma vaga na lista. Só redesenha quando a própria vaga muda. */
export const VagaLinha = memo(function VagaLinha({ v }: { v: Vaga }) {
  const router = useRouter()
  return (
    <Pressable onPress={() => { eventoBanner(v.banner_id, 'toque'); router.push(`/vaga/${v.id}`) }} accessibilityRole="button" style={({ pressed }) => [e.linha, sombra, pressed && { opacity: 0.85 }]}
      accessibilityLabel={`${v.categoria} em ${v.empresa}. Você recebe ${reais(v.liquido)}. ${dia(v.inicio)}, ${horario(v)}. ${km(v.dist_km)}`}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
      <LogoEmpresa path={v.logo_path} nome={v.empresa} />
      <View style={{ flex: 1, gap: 3 }}>
        <T tam={16.5} peso={700} numberOfLines={1}>{v.categoria}</T>
        <Apoio numberOfLines={1} tam={13.5}>{v.empresa}</Apoio>
        <View style={e.meio}><Nota n={v.empresa_nota} />{v.dist_km != null && <Apoio>· {km(v.dist_km)}</Apoio>}</View>
        <T tam={13.5} peso={500}>{dia(v.inicio)}, {horario(v)}</T>
        {v.ja_trabalhou && <T tam={13} peso={600} cor={cor.mataEscura}>Você já trabalhou aqui</T>}
      </View>
      <View style={{ alignItems: 'flex-end' }}><T tam={17} peso={800}>{reais(v.liquido)}</T><Apoio tam={12}>{reais(v.liquido_hora)}/h</Apoio></View>
      </View>
      <View style={e.pe}>
        <View style={e.marcas}>
          {v.banner && <Etiqueta texto="Patrocinado" tom="ambar" />}
          {v.so_pro && <Etiqueta texto="Só Pro" tom="verde" />}
          {v.pede_curriculo ? <Etiqueta texto="Pede currículo" tom="azul" /> : v.modo === 'imediata' && <Etiqueta texto="Confirma na hora" tom="verde" />}
          {v.total - v.ocupadas > 1 && <Etiqueta texto={`${v.total - v.ocupadas} lugares`} />}
        </View>
        <Coracao ligado={v.favorita} rotulo={v.favorita ? 'Tirar dos favoritos' : 'Salvar nos favoritos'} onPress={() => { favoritar('vaga', v.id, !v.favorita).catch(avisarErro) }} />
      </View>
    </Pressable>
  )
})

const e = StyleSheet.create({
  linha: { backgroundColor: cor.branco, borderRadius: raio.cartao, borderWidth: 1, borderColor: cor.linha, padding: 14, paddingBottom: 4 },
  meio: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  marcas: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pe: { flexDirection: 'row', alignItems: 'center' },
  coracao: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
})
