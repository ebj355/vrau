import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Aviso, Cartao, Grupo, Item, LinhaChave } from '@/componentes/Base'
import { proximoTurno } from '@/componentes/BarraAbas'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { avisarErro } from '@/lib/aviso'
import { useSessao, useTurnos } from '@/lib/consultas'
import { compartilharTurno, ligar } from '@/lib/externos'
import { fone } from '@/lib/mascaras'
import { salvarPerfil } from '@/lib/perfil'
import { mudarTrava, temBiometria, useTrava } from '@/lib/trava'

const REGRAS = ['Diga seu nome e mostre o código só quando estiver no local.', 'A empresa precisa responder com o código dela.', 'Nunca envie o código por mensagem.', 'Se não bater, não comece o serviço e avise o Vrau.']

export default function Seguranca() {
  const router = useRouter(), t = useSessao().data?.trabalhador, prox = proximoTurno(useTurnos().data), { ligada } = useTrava(), [bio, setBio] = useState<boolean | null>(null)
  const [nome, setNome] = useState<string | null>(null), [cel, setCel] = useState<string | null>(null), n = nome ?? t?.contato_nome ?? '', c = cel ?? fone(t?.contato_fone ?? '')
  useEffect(() => { void temBiometria().then(setBio) }, [])
  return (
    <Tela titulo="Segurança">
      <Secao>Proteger minha conta</Secao>
      <Grupo><LinhaChave titulo="Pedir digital ou rosto ao abrir" texto={bio === false ? 'Este aparelho não tem biometria configurada' : 'A imagem não sai do celular'} ligada={ligada} desligada={!bio} onMuda={(v) => { mudarTrava(v).catch(avisarErro) }} /></Grupo>
      <Secao>No trabalho</Secao>
      <Cartao><T tam={16.5} peso={700}>Código de identificação</T>{REGRAS.map((r, i) => <T key={r}>{i + 1}. {r}</T>)}</Cartao>
      <Cartao style={{ gap: 12 }}>
        <T tam={16.5} peso={700}>Contato de confiança</T><Apoio>Quem você quer avisar sobre onde vai trabalhar. Nada é enviado sem você tocar em compartilhar.</Apoio>
        <Campo rotulo="Nome" valor={n} onMuda={setNome} maxLength={60} /><Campo rotulo="Celular" valor={c} onMuda={(x) => setCel(fone(x))} keyboardType="phone-pad" placeholder="(11) 90000-0000" />
        <Botao titulo="Salvar contato" tipo="suave" desligado={n === t?.contato_nome && c === fone(t?.contato_fone ?? '')} onPress={() => salvarPerfil({ contato_nome: n, contato_fone: c }, 'Contato salvo')} />
        {prox && prox.situacao !== 'convite' ? <Botao titulo="Compartilhar meu próximo turno" tipo="claro" icone="compartilhar" onPress={() => compartilharTurno(prox)} /> : <Apoio>Quando você tiver um turno confirmado, poderá compartilhar o local e o horário aqui.</Apoio>}
      </Cartao>
      <Grupo><Item icone="alerta" titulo="Denunciar uma empresa" texto="A equipe Vrau analisa" onPress={() => router.push('/conta/denuncia')} /></Grupo>
      <Aviso tipo="erro" titulo="Em emergência, ligue agora" />
      <Grupo><Item icone="telefone" titulo="190" texto="Polícia" onPress={() => void ligar('190')} /><Item icone="telefone" titulo="192" texto="SAMU, atendimento médico" onPress={() => void ligar('192')} /><Item icone="telefone" titulo="180" texto="Violência contra a mulher" onPress={() => void ligar('180')} /></Grupo>
    </Tela>
  )
}
