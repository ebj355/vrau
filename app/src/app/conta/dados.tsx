import { useRouter } from 'expo-router'
import { useState } from 'react'
import type { Sessao, Trabalhador } from '@/contrato'
import { Cartao, Par } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio } from '@/componentes/Texto'
import { useSessao } from '@/lib/consultas'
import { cpfOculto, dataBR, fone } from '@/lib/mascaras'
import { salvarPerfil } from '@/lib/perfil'

export default function Dados() { return <Tela titulo="Meus dados"><Carrega q={useSessao()}>{(s) => s.trabalhador && <Form s={s} t={s.trabalhador} />}</Carrega></Tela> }

function Form({ s, t }: { s: Sessao; t: Trabalhador }) {
  const router = useRouter(), [cel, setCel] = useState(fone(t.telefone))
  return (
    <>
      <Cartao style={{ gap: 12 }}><Par a="Nome" b={t.nome} /><Par a="CPF" b={cpfOculto(t.cpf)} /><Par a="Nascimento" b={dataBR(t.nascimento)} /><Par a="E-mail" b={s.email} /></Cartao>
      <Apoio>Para corrigir nome, CPF, nascimento ou e-mail, fale com a Ajuda. Assim protegemos sua conta.</Apoio>
      <Campo rotulo="Celular com DDD" valor={cel} onMuda={(x) => setCel(fone(x))} keyboardType="phone-pad" autoComplete="tel" ajuda="Só a equipe Vrau vê seu celular." />
      <Botao titulo="Salvar celular" desligado={cel === fone(t.telefone) || cel.length < 14} onPress={() => salvarPerfil({ telefone: cel })} />
      <Link titulo="Falar com a Ajuda" onPress={() => router.push('/conta/ajuda')} />
    </>
  )
}
