import { Redirect } from 'expo-router'
import { View } from 'react-native'
import { Erro, EsqueletoLista } from '@/componentes/Estados'
import { Link } from '@/componentes/Botao'
import { Tela } from '@/componentes/Tela'
import { useSessao } from '@/lib/consultas'
import { sair, useLogin } from '@/lib/login'

/** Decide a primeira tela: abertura, cadastro ou início. */
export default function Porta() {
  const { usuario } = useLogin(), s = useSessao(usuario != null)
  if (!usuario) return <Redirect href="/abertura" />
  if (s.data) return <Redirect href={!s.data.trabalhador || s.data.trabalhador.situacao === 'incompleto' ? '/cadastro' : s.data.trabalhador.situacao === 'bloqueado' ? '/cadastro/status' : '/inicio'} />
  return <Tela>{s.isError ? <View><Erro erro={s.error} tentar={s.refetch} /><Link titulo="Sair da conta" onPress={sair} /></View> : <View style={{ paddingTop: 24 }}><EsqueletoLista n={5} /></View>}</Tela>
}
