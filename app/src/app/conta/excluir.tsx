import { useState } from 'react'
import { Aviso } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Tela } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { avisar } from '@/lib/aviso'
import { excluirConta } from '@/lib/login'

export default function Excluir() {
  const [p, setP] = useState('')
  return (
    <Tela titulo="Excluir conta" rodape={<Botao tipo="perigoCheio" titulo="Excluir minha conta" desligado={p.trim().toUpperCase() !== 'EXCLUIR'} onPress={async () => { await excluirConta(p); avisar('Conta excluída') }} />}>
      <Aviso tipo="erro" titulo="Não dá para desfazer" texto="Seu perfil, currículo, favoritos e agenda são apagados." />
      <T>As fotos dos documentos são apagadas em até 30 dias. Registros que a lei obriga a guardar, como os de pagamento, ficam por 5 anos com acesso restrito.</T>
      <T>Se você tem turno confirmado, em análise ou valor a receber, resolva isso antes.</T>
      <Campo rotulo="Digite EXCLUIR para confirmar" valor={p} onMuda={setP} autoCapitalize="characters" autoCorrect={false} />
    </Tela>
  )
}
