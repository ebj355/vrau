import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { avisarErro } from '@/lib/aviso'
import { cor, raio } from '@/tema'
import { Icone } from './Icone'
import type { NomeIcone } from './icones'
import { T } from './Texto'

type Acao = () => unknown
/** Trava enquanto a ação não termina, para nunca enviar duas vezes. Erros viram aviso no pé da tela. */
export function useAcao(acao?: Acao): [() => void, boolean] {
  const [ocupado, setOcupado] = useState(false), trava = useRef(false), vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  return [() => {
    if (trava.current || !acao) return
    let r: unknown
    try { r = acao() } catch (e) { avisarErro(e); return }
    if (!(r instanceof Promise)) return
    trava.current = true; setOcupado(true)
    r.catch(avisarErro).finally(() => { trava.current = false; if (vivo.current) setOcupado(false) })
  }, ocupado]
}

const TIPOS = {
  principal: { fundo: cor.mata, texto: cor.branco, borda: cor.mata }, escuro: { fundo: cor.tinta, texto: cor.branco, borda: cor.tinta },
  claro: { fundo: cor.branco, texto: cor.tinta, borda: cor.borda }, suave: { fundo: cor.mataClara, texto: cor.mataEscura, borda: cor.mataClara },
  perigo: { fundo: cor.branco, texto: cor.erro, borda: '#E3B5AF' }, perigoCheio: { fundo: cor.erro, texto: cor.branco, borda: cor.erro },
} as const

interface Props { titulo: string; onPress?: Acao; tipo?: keyof typeof TIPOS; icone?: NomeIcone; desligado?: boolean; pequeno?: boolean; style?: StyleProp<ViewStyle>; rotulo?: string }
export function Botao({ titulo, onPress, tipo = 'principal', icone, desligado, pequeno, style, rotulo }: Props) {
  const [tocar, ocupado] = useAcao(onPress), c = TIPOS[tipo], parado = desligado || ocupado
  return (
    <Pressable onPress={tocar} disabled={parado} accessibilityRole="button" accessibilityLabel={rotulo ?? titulo} accessibilityState={{ disabled: !!parado, busy: ocupado }}
      style={({ pressed }) => [e.botao, pequeno && e.pequeno, { backgroundColor: c.fundo, borderColor: c.borda }, desligado && e.desligado, pressed && e.apertado, style]}>
      {ocupado ? <ActivityIndicator color={c.texto} /> : (
        <View style={e.dentro}>
          {icone && <Icone nome={icone} tam={pequeno ? 18 : 21} cor={desligado ? cor.texto2 : c.texto} />}
          <T tam={pequeno ? 14 : 16} peso={700} cor={desligado ? cor.texto2 : c.texto} centro style={{ flexShrink: 1 }}>{titulo}</T>
        </View>
      )}
    </Pressable>
  )
}

interface PropsRedondo { nome: NomeIcone; rotulo: string; onPress: () => void; fundo?: string; cor?: string; conta?: number; style?: StyleProp<ViewStyle> }
export function BotaoRedondo({ nome, rotulo, onPress, fundo = cor.branco, cor: c, conta = 0, style }: PropsRedondo) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} style={({ pressed }) => [e.redondo, { backgroundColor: fundo }, pressed && e.apertado, style]}>
      <Icone nome={nome} tam={22} cor={c} />
      {conta > 0 && <View style={e.conta}><T tam={11} peso={800} cor={cor.branco}>{conta > 9 ? '9+' : conta}</T></View>}
    </Pressable>
  )
}

export const Link = ({ titulo, onPress, cor: c = cor.mataEscura }: { titulo: string; onPress: Acao; cor?: string }) => {
  const [tocar, ocupado] = useAcao(onPress)
  return (
    <Pressable onPress={tocar} disabled={ocupado} accessibilityRole="button" style={({ pressed }) => [e.link, pressed && { opacity: 0.6 }]}>
      <T peso={700} cor={ocupado ? cor.texto2 : c} centro>{titulo}</T>
    </Pressable>
  )
}

const e = StyleSheet.create({
  botao: { minHeight: 54, borderRadius: raio.campo + 2, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 8, justifyContent: 'center', alignItems: 'center' },
  pequeno: { minHeight: 48, borderRadius: 13, paddingHorizontal: 14 },
  dentro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  desligado: { backgroundColor: cor.linha, borderColor: cor.linha },
  apertado: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  redondo: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  conta: { position: 'absolute', top: 3, right: 2, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: cor.erro, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: cor.branco },
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
})
