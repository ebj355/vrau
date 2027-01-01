import { useEffect, useRef } from 'react'
import { AppState, BackHandler, StyleSheet, View } from 'react-native'
import { sair, useLogin } from '@/lib/login'
import { carregarTrava, conferirPessoa, lojaTrava, useTrava } from '@/lib/trava'
import { cor } from '@/tema'
import { Botao, Link } from './Botao'
import { LogoVrau } from './Marca'
import { T } from './Texto'

const TOLERANCIA = 60000 // trocar rápido de aplicativo (câmera, mapa) não tranca

/** Cobre o app até a pessoa confirmar a digital, o rosto ou a senha do celular. */
export function Bloqueio() {
  const { trancado } = useTrava(), { usuario } = useLogin(), saiu = useRef(0), mostrar = trancado && usuario != null
  const abrir = async () => { if (await conferirPessoa()) lojaTrava.mudar({ trancado: false }) }
  useEffect(() => { void carregarTrava() }, [])
  useEffect(() => {
    const s = AppState.addEventListener('change', (x) => {
      if (x === 'background') saiu.current = Date.now()
      if (x === 'active' && saiu.current && Date.now() - saiu.current > TOLERANCIA && lojaTrava.ler().ligada) lojaTrava.mudar({ trancado: true })
    })
    return () => s.remove()
  }, [])
  useEffect(() => {
    if (!mostrar) return
    abrir().catch(() => undefined)
    const s = BackHandler.addEventListener('hardwareBackPress', () => { BackHandler.exitApp(); return true })
    return () => s.remove()
  }, [mostrar])
  if (!mostrar) return null
  return (
    <View style={[StyleSheet.absoluteFill, e.tela]} accessibilityViewIsModal>
      <LogoVrau negativo largura={130} />
      <T tam={20} peso={700} cor={cor.branco} centro>Confirme que é você</T>
      <View style={{ alignSelf: 'stretch', gap: 6 }}>
        <Botao titulo="Desbloquear" tipo="claro" icone="digital" onPress={abrir} />
        <Link titulo="Sair da conta" cor={cor.branco} onPress={async () => { await sair(); lojaTrava.mudar({ trancado: false }) }} />
      </View>
    </View>
  )
}
const e = StyleSheet.create({ tela: { backgroundColor: cor.mata, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 28 } })
