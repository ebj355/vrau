import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular'
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium'
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold'
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold'
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { SplashScreen, Stack, type ErrorBoundaryProps } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AvisoRapido } from '@/componentes/AvisoRapido'
import { Bloqueio } from '@/componentes/Bloqueio'
import { Botao } from '@/componentes/Botao'
import { Vazio } from '@/componentes/Estados'
import { SemConfiguracao } from '@/componentes/SemConfiguracao'
import { Tela } from '@/componentes/Tela'
import { configurado } from '@/lib/ambiente'
import { consultas } from '@/lib/consultas'
import { useLogin, vigiarLogin } from '@/lib/login'
import { useNotificacoesAbertas } from '@/lib/destinos'
import { cor, LARGURA_MAX } from '@/tema'

void SplashScreen.preventAutoHideAsync()

/** Rede de proteção: um erro numa tela não fecha o app. */
export const ErrorBoundary = ({ retry }: ErrorBoundaryProps) => (
  <SafeAreaProvider><Tela><Vazio titulo="Algo deu errado nesta tela" texto="Seus dados estão salvos. Tente abrir de novo." imagem="sino"><Botao titulo="Tentar de novo" onPress={retry} /></Vazio></Tela></SafeAreaProvider>
)

export default function Raiz() {
  const [fontes, falhou] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold })
  const { pronto } = useLogin()
  useEffect(() => (configurado ? vigiarLogin() : undefined), [])
  const abrir = (fontes || falhou != null) && (pronto || !configurado)
  useEffect(() => { if (abrir) void SplashScreen.hideAsync() }, [abrir])
  if (!abrir) return null
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={e.fora}>
        <View style={e.dentro}>
          {configurado ? <QueryClientProvider client={consultas}><Rotas /></QueryClientProvider> : <SemConfiguracao />}
          <AvisoRapido />
        </View>
      </View>
    </SafeAreaProvider>
  )
}

function Rotas() {
  const { usuario } = useLogin()
  useNotificacoesAbertas(usuario != null)
  return (
    <>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: cor.nevoa } }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Protected guard={usuario == null}>
          <Stack.Screen name="abertura" options={{ animation: 'fade' }} />
          <Stack.Screen name="entrar" />
        </Stack.Protected>
        <Stack.Protected guard={usuario != null}>
          <Stack.Screen name="(abas)" options={{ animation: 'fade' }} />
          <Stack.Screen name="cadastro/index" options={{ animation: 'fade' }} />
          <Stack.Screen name="cadastro/status" />
          <Stack.Screen name="vagas" />
          <Stack.Screen name="filtros" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="avisos" />
          <Stack.Screen name="vaga/[id]/index" />
          <Stack.Screen name="vaga/[id]/curriculo" />
          <Stack.Screen name="pedido/[id]" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="empresa/[id]" />
          <Stack.Screen name="turno/[id]/index" />
          <Stack.Screen name="turno/[id]/conversa" />
          <Stack.Screen name="turno/[id]/ocorrencia" />
          <Stack.Screen name="turno/[id]/avaliar" />
          <Stack.Screen name="turno/[id]/recibo" />
          <Stack.Screen name="conta" />
        </Stack.Protected>
      </Stack>
      <Bloqueio />
    </>
  )
}

const e = StyleSheet.create({ fora: { flex: 1, backgroundColor: '#E1E7E2', alignItems: 'center' }, dentro: { flex: 1, width: '100%', maxWidth: LARGURA_MAX, backgroundColor: cor.nevoa, overflow: 'hidden' } })
