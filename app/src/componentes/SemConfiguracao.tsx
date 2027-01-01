import { View } from 'react-native'
import { cor } from '@/tema'
import { Aviso } from './Base'
import { LogoVrau } from './Marca'
import { Tela } from './Tela'
import { T } from './Texto'

/** Aparece quando o app foi gerado sem o endereço do servidor. */
export const SemConfiguracao = () => (
  <Tela>
    <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
      <LogoVrau />
      <T tam={24} peso={800} titulo>Falta configurar o servidor</T>
      <T cor={cor.texto2}>Esta versão do app foi gerada sem o endereço do servidor, por isso não consegue abrir.</T>
      <Aviso tipo="info" titulo="Para quem publica o app" texto="Preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY (veja o arquivo .env.example) e gere o aplicativo de novo." />
    </View>
  </Tela>
)
