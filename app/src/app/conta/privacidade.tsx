import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Linking } from 'react-native'
import { Aviso, Cartao, Grupo, Item } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Tela } from '@/componentes/Tela'
import { Secao, T } from '@/componentes/Texto'
import { SITE_URL } from '@/lib/ambiente'
import { rpc } from '@/lib/api'
import { entregarArquivo } from '@/lib/arquivos'
import { avisar } from '@/lib/aviso'

const FATOS = ['A empresa vê seu nome, foto, currículo e nota. Nunca CPF, telefone, endereço ou chave Pix.', 'Se você for Pro, empresas da região com vaga só Pro veem seu primeiro nome, foto, nota e número de turnos. Para não aparecer, desligue os avisos de vagas novas.', 'Sua localização é lida só com o app aberto: para achar vagas e quando você avisa que chegou.', 'As fotos dos documentos ficam em área privada, vista só pela equipe Vrau.']

export default function Privacidade() {
  const router = useRouter(), [feito, setFeito] = useState(false)
  const baixar = async () => { const d = await rpc<unknown>('meus_dados'); await entregarArquivo('meus-dados-vrau.json', JSON.stringify(d, null, 2)); setFeito(true); avisar('Arquivo pronto') }
  return (
    <Tela titulo="Privacidade">
      <Cartao style={{ gap: 10 }}><T tam={16.5} peso={700}>Em poucas palavras</T>{FATOS.map((f) => <T key={f}>{f}</T>)}</Cartao>
      <Secao>Seus dados</Secao>
      <Botao titulo="Baixar meus dados" tipo="claro" icone="baixar" onPress={baixar} />
      {feito && <Aviso tipo="info" texto="O arquivo tem dados pessoais. Guarde em lugar seguro." />}
      {!!SITE_URL && <Grupo><Item icone="doc" titulo="Política de privacidade" onPress={() => void Linking.openURL(SITE_URL + '/privacidade')} direita={undefined} /><Item icone="doc" titulo="Termos de uso" onPress={() => void Linking.openURL(SITE_URL + '/termos')} /></Grupo>}
      <Grupo><Item icone="ajuste" titulo="Permissões do celular" texto="Câmera, localização e notificações" onPress={() => { Linking.openSettings().catch(() => avisar('Abra as configurações do navegador')) }} /><Item icone="lixeira" perigo titulo="Excluir conta" onPress={() => router.push('/conta/excluir')} /></Grupo>
    </Tela>
  )
}
