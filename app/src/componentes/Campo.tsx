import { useState } from 'react'
import { PanResponder, StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import { cor, letra, raio, semContorno } from '@/tema'
import { useAcao } from './Botao'
import { Apoio, T } from './Texto'

interface Props extends Omit<TextInputProps, 'onChangeText' | 'value'> { rotulo: string; valor: string; onMuda: (v: string) => void; ajuda?: string; erro?: string; linhas?: number; semRotulo?: boolean; /** O que a tecla Enter do teclado faz */ aoEnviar?: () => unknown }
export function Campo({ rotulo, valor, onMuda, ajuda, erro, linhas, semRotulo, aoEnviar, style, ...p }: Props) {
  const [foco, setFoco] = useState(false), [enviar] = useAcao(aoEnviar)
  return (
    <View style={{ gap: 6 }}>
      {!semRotulo && <T tam={14} peso={600}>{rotulo}</T>}
      <TextInput value={valor} onChangeText={onMuda} accessibilityLabel={rotulo} accessibilityHint={ajuda} placeholderTextColor="#6B7A72" maxFontSizeMultiplier={1.35} multiline={!!linhas} selectionColor={cor.mata}
        {...p} {...(aoEnviar ? { onSubmitEditing: enviar, returnKeyType: 'go' as const } : null)} onFocus={(ev) => { setFoco(true); p.onFocus?.(ev) }} onBlur={(ev) => { setFoco(false); p.onBlur?.(ev) }}
        style={[e.campo, semContorno, linhas ? { minHeight: 26 + linhas * 22, textAlignVertical: 'top', paddingTop: 13 } : null, foco && e.foco, !!erro && { borderColor: cor.erro }, style]} />
      {erro ? <T tam={13} cor={cor.erro} accessibilityLiveRegion="polite">{erro}</T> : !!ajuda && <Apoio>{ajuda}</Apoio>}
    </View>
  )
}

/** Controle deslizante. Quem usa leitor de tela aumenta e diminui com os gestos padrão. */
export function Deslizante({ rotulo, valor, min, max, passo = 1, onMuda, texto, onSolta }: { rotulo: string; valor: number; min: number; max: number; passo?: number; onMuda: (v: number) => void; onSolta?: (v: number) => void; texto: string }) {
  const [larg, setLarg] = useState(0)
  const limita = (v: number) => Math.min(max, Math.max(min, Math.round(v / passo) * passo))
  const doX = (x: number) => limita(min + (Math.min(larg, Math.max(0, x)) / (larg || 1)) * (max - min))
  const [ini] = useState({ x: 0, v: valor })
  const gesto = PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (ev) => { ini.x = ev.nativeEvent.locationX; ini.v = doX(ini.x); onMuda(ini.v) },
    onPanResponderMove: (_, g) => { const v = doX(ini.x + g.dx); if (v !== ini.v) { ini.v = v; onMuda(v) } },
    onPanResponderRelease: () => onSolta?.(ini.v), onPanResponderTerminate: () => onSolta?.(ini.v),
  })
  const pos = ((valor - min) / (max - min)) * larg
  const muda = (v: number) => { const n = limita(v); onMuda(n); onSolta?.(n) }
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T peso={600}>{rotulo}</T><T peso={800} cor={cor.mataEscura}>{texto}</T></View>
      <View {...gesto.panHandlers} onLayout={(ev) => setLarg(ev.nativeEvent.layout.width)} style={[e.trilho, { userSelect: 'none', cursor: 'pointer', touchAction: 'none' } as object]} accessible accessibilityRole="adjustable" accessibilityLabel={rotulo}
        accessibilityValue={{ min, max, now: valor, text: texto }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(ev) => muda(valor + (ev.nativeEvent.actionName === 'increment' ? passo : -passo))}>
        <View style={e.linha} pointerEvents="none"><View style={{ width: pos, height: 6, borderRadius: 3, backgroundColor: cor.mata }} /></View>
        <View style={[e.bola, { left: Math.min(Math.max(0, larg - 28), Math.max(0, pos - 14)) }]} pointerEvents="none" />
      </View>
    </View>
  )
}

const e = StyleSheet.create({
  campo: { minHeight: 54, borderWidth: 1.5, borderColor: cor.borda, borderRadius: raio.campo, backgroundColor: cor.branco, paddingHorizontal: 15, paddingVertical: 10, fontFamily: letra[400], fontSize: 16, color: cor.tinta },
  foco: { borderColor: cor.mata },
  trilho: { height: 48, justifyContent: 'center' },
  linha: { height: 6, borderRadius: 3, backgroundColor: '#D5DCD6' },
  bola: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: cor.branco, borderWidth: 3, borderColor: cor.mata },
})
