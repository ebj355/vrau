import { useState } from 'react'
import { useRouter } from 'expo-router'
import { Aviso } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Tela } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { avisar } from '@/lib/aviso'
import { consultas } from '@/lib/consultas'
import { cor } from '@/tema'

export default function Denuncia() {
  const router = useRouter(), [emp, setEmp] = useState(''), [txt, setTxt] = useState('')
  return (
    <Tela titulo="Fazer uma denúncia" rodape={<Botao titulo="Enviar denúncia" desligado={txt.trim().length < 10} onPress={async () => { await rpc('chamado_criar', { p_lado: 'T', p_tipo: 'denuncia', p_texto: (emp.trim() ? `Empresa: ${emp.trim()}\n` : '') + txt }); await consultas.invalidateQueries({ queryKey: ['chamados'] }); avisar('Denúncia enviada'); router.replace('/conta/ajuda') }} />}>
      <Aviso tipo="erro" texto="Se houver perigo agora, ligue 190. Violência contra a mulher: 180." />
      <T cor={cor.texto2}>Conte o que aconteceu. A empresa não fica sabendo quem denunciou por aqui. A equipe responde na Ajuda.</T>
      <Campo rotulo="Empresa ou loja" valor={emp} onMuda={setEmp} maxLength={120} />
      <Campo rotulo="O que aconteceu?" valor={txt} onMuda={setTxt} linhas={6} maxLength={1800} />
    </Tela>
  )
}
