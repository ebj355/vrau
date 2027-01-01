import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { avisar } from '@/lib/aviso'
import { useOnde, useTrabalhador } from '@/lib/consultas'
import { usarEnderecoBase, usarPosicaoAtual } from '@/lib/localizacao'
import { cor } from '@/tema'
import { Botao } from './Botao'
import { Folha } from './Folha'
import { T } from './Texto'

/** Explica para que serve a localização antes de o sistema pedir a permissão. */
export function EscolherOnde({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  const router = useRouter(), t = useTrabalhador(), { gps } = useOnde()
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="De onde buscar vagas?">
      <T cor={cor.texto2}>Com a sua posição, mostramos as vagas mais perto de onde você está agora. Ela é lida só com o app aberto e não fica guardada. Se preferir, use o endereço que você marcou.</T>
      <View style={{ gap: 10 }}>
        <Botao titulo={gps ? 'Atualizar minha posição' : 'Usar minha posição agora'} icone="mira" onPress={async () => { await usarPosicaoAtual(); fechar(); avisar('Mostrando vagas perto de você') }} />
        {t?.base_lat != null && gps && <Botao titulo="Voltar para meu endereço" tipo="claro" icone="casa" onPress={async () => { await usarEnderecoBase(); fechar() }} />}
        <Botao titulo={t?.base_lat != null ? 'Mudar endereço e raio' : 'Marcar um endereço'} tipo="claro" icone="local" onPress={() => { fechar(); router.push('/conta/endereco') }} />
      </View>
    </Folha>
  )
}
