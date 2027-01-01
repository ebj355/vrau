import { useState } from 'react'
import { Aviso, Cartao } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Carrega } from '@/componentes/Estados'
import { Confirmar } from '@/componentes/Folha'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { textoPagamento } from '@/componentes/Vaga'
import { useConfig, useSessao } from '@/lib/consultas'
import { salvarPerfil } from '@/lib/perfil'

export default function Pix() {
  const q = useSessao(), modo = useConfig().data?.pagamentos_modo, [novo, setNovo] = useState(''), [conf, setConf] = useState(false)
  return (
    <Tela titulo="Como eu recebo">
      <Carrega q={q}>{(s) => <Cartao><Apoio>Chave Pix atual</Apoio><T tam={18} peso={700} selectable>{s.trabalhador?.chave_pix || 'Nenhuma chave informada'}</T></Cartao>}</Carrega>
      {modo && <Aviso tipo={modo === 'real' ? 'info' : 'atencao'} texto={textoPagamento(modo)} />}
      <Campo rotulo="Nova chave Pix" valor={novo} onMuda={setNovo} autoCapitalize="none" autoCorrect={false} maxLength={100} placeholder="CPF, e-mail, celular ou chave aleatória" ajuda="Use uma conta no seu nome." />
      <Botao titulo="Trocar chave" desligado={novo.trim().length < 5} onPress={() => setConf(true)} />
      <Confirmar aberta={conf} fechar={() => setConf(false)} titulo="A chave está certa?" texto="Os próximos pagamentos vão para ela." acao="Confirmar chave" manter="Corrigir" onConfirma={async () => { await salvarPerfil({ chave_pix: novo.trim() }, 'Chave trocada'); setNovo('') }}><T tam={20} peso={800} centro>{novo.trim()}</T></Confirmar>
    </Tela>
  )
}
