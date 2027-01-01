import { useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cor, LARGURA_MAX, raio } from '@/tema'
import { Botao } from './Botao'
import { T } from './Texto'

interface Props { aberta: boolean; fechar: () => void; titulo: string; children: ReactNode }
/** Folha que sobe do pé da tela. O botão voltar do Android também fecha. */
export function Folha({ aberta, fechar, titulo, children }: Props) {
  const b = useSafeAreaInsets()
  return (
    <Modal visible={aberta} transparent animationType="slide" onRequestClose={fechar} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <Pressable style={e.fundo} onPress={fechar} accessibilityLabel="Fechar" accessibilityRole="button" />
        <View style={[e.folha, { paddingBottom: 16 + b.bottom }]} accessibilityViewIsModal>
          <View style={e.alca} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
            <T tam={21} peso={800} titulo>{titulo}</T>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

interface PropsConfirma { aberta: boolean; fechar: () => void; titulo: string; texto?: string; acao: string; perigo?: boolean; onConfirma: () => Promise<unknown>; children?: ReactNode; manter?: string }
/** Pergunta antes de uma ação que não dá para desfazer. */
export function Confirmar({ aberta, fechar, titulo, texto, acao, perigo, onConfirma, children, manter = 'Agora não' }: PropsConfirma) {
  const [indo, setIndo] = useState(false)
  return (
    <Folha aberta={aberta} fechar={() => { if (!indo) fechar() }} titulo={titulo}>
      {!!texto && <T cor={cor.texto2}>{texto}</T>}
      {children}
      <Botao titulo={acao} tipo={perigo ? 'perigoCheio' : 'principal'} onPress={async () => { setIndo(true); try { await onConfirma(); fechar() } finally { setIndo(false) } }} />
      <Botao titulo={manter} tipo="claro" onPress={fechar} desligado={indo} />
    </Folha>
  )
}

const e = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(16,32,26,.5)' },
  folha: { backgroundColor: cor.branco, borderTopLeftRadius: raio.folha, borderTopRightRadius: raio.folha, paddingHorizontal: 20, paddingTop: 10, maxHeight: '88%', width: '100%', maxWidth: LARGURA_MAX, alignSelf: 'center', marginTop: -raio.folha },
  alca: { width: 40, height: 4, borderRadius: 2, backgroundColor: cor.borda, alignSelf: 'center', marginBottom: 16 },
})
