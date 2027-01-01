import { useState } from 'react'
import type { Trabalhador } from '@/contrato'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Carrega } from '@/componentes/Estados'
import { Tela, useVoltar } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { useSessao } from '@/lib/consultas'
import { salvarPerfil } from '@/lib/perfil'
import { cor } from '@/tema'

export default function Curriculo() { const q = useSessao(), t = q.data?.trabalhador; return t ? <Form t={t} /> : <Tela titulo="Meu currículo"><Carrega q={q}>{() => <T>Complete seu cadastro primeiro.</T>}</Carrega></Tela> }

function Form({ t }: { t: Trabalhador }) {
  const voltar = useVoltar(), [c, setC] = useState({ resumo: t.resumo, cursos: t.cursos, experiencias: t.experiencias })
  return (
    <Tela titulo="Meu currículo" rodape={<Botao titulo="Salvar" onPress={async () => { await salvarPerfil(c, 'Currículo salvo'); voltar() }} />}>
      <T cor={cor.texto2}>As empresas veem seu currículo quando você pede uma vaga. Não coloque telefone, endereço ou documento aqui.</T>
      <Campo rotulo="Resumo" valor={c.resumo} onMuda={(resumo) => setC({ ...c, resumo })} linhas={3} maxLength={600} placeholder="Ex.: 2 anos em cozinha e atendimento" />
      <Campo rotulo="Experiências" valor={c.experiencias} onMuda={(experiencias) => setC({ ...c, experiencias })} linhas={5} maxLength={1200} placeholder="Função, lugar e quanto tempo. Uma por linha." />
      <Campo rotulo="Cursos" valor={c.cursos} onMuda={(cursos) => setC({ ...c, cursos })} linhas={3} maxLength={600} placeholder="Ex.: Manipulação de alimentos" />
    </Tela>
  )
}
