import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import type { Trabalhador } from '@/contrato'
import { Aviso } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { DocumentoItem } from '@/componentes/DocumentoItem'
import { Carrega } from '@/componentes/Estados'
import { FormEndereco, paraSalvar, useEnderecoInicial } from '@/componentes/FormEndereco'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { consultas, useSessao } from '@/lib/consultas'
import { sair } from '@/lib/login'
import * as mascara from '@/lib/mascaras'
import { cor } from '@/tema'

const TITULOS = ['Seus dados', 'Documentos', 'Como você recebe', 'Onde você está']
const recarregar = () => consultas.invalidateQueries({ queryKey: ['sessao'] })
/** Retoma de onde a pessoa parou. */
const primeiro = (t: Trabalhador | null) => { if (!t || t.situacao === 'recusado') return 0; if (['identidade', 'selfie'].some((x) => !t.documentos.some((d) => d.tipo === x && d.situacao !== 'recusado'))) return 1; return t.chave_pix ? 3 : 2 }

export default function Cadastro() {
  const q = useSessao()
  return q.data ? <Passos t={q.data.trabalhador} email={q.data.email} /> : <Tela titulo="Cadastro" voltar={false}><Carrega q={q}>{() => null}</Carrega></Tela>
}

function Passos({ t, email }: { t: Trabalhador | null; email: string }) {
  const router = useRouter(), [n, setN] = useState(() => primeiro(t)), inicial = useEnderecoInicial()
  const [d, setD] = useState({ nome: t?.nome ?? '', cpf: mascara.cpf(t?.cpf ?? ''), nascimento: t ? mascara.dataBR(t.nascimento) : '', telefone: mascara.fone(t?.telefone ?? '') }), [pix, setPix] = useState(t?.chave_pix ?? ''), [end, setEnd] = useState(inicial)
  const doc = (tipo: string) => t?.documentos.find((x) => x.tipo === tipo), docsOk = ['identidade', 'selfie'].every((x) => { const y = doc(x); return y && y.situacao !== 'recusado' })
  const avancar = async () => {
    if (n === 0) { await rpc('trab_salvar_cadastro', { p: { ...d, nascimento: mascara.dataISO(d.nascimento) } }); await recarregar() }
    if (n === 2) { await rpc('trab_salvar_perfil', { p: { chave_pix: pix } }); await recarregar() }
    if (n < 3) return setN(n + 1)
    await rpc('trab_salvar_perfil', { p: paraSalvar(end) }); await rpc('trab_enviar_para_analise'); await recarregar(); router.replace('/cadastro/status')
  }
  const pronto = [d.nome.trim().includes(' ') && d.cpf.length === 14 && d.nascimento.length === 10 && d.telefone.length >= 14, docsOk, pix.trim().length > 4, !!end.ponto][n]
  return (
    <Tela titulo={TITULOS[n]} voltar={n > 0 ? () => setN(n - 1) : t?.situacao === 'recusado' ? undefined : false} rodape={<Botao titulo={n === 3 ? 'Enviar cadastro' : 'Continuar'} desligado={!pronto} onPress={avancar} />}>
      <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Passo ${n + 1} de 4`}>{TITULOS.map((x, i) => <View key={x} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= n ? cor.mata : '#D5DCD6' }} />)}</View>
      {n === 0 && <>
        <T cor={cor.texto2}>Use os mesmos dados do seu documento. A empresa vê seu nome, foto e currículo, nunca seu CPF ou telefone.</T>
        <Campo rotulo="Nome completo" valor={d.nome} onMuda={(nome) => setD({ ...d, nome })} autoComplete="name" autoCapitalize="words" maxLength={80} />
        <Campo rotulo="CPF" valor={d.cpf} onMuda={(x) => setD({ ...d, cpf: mascara.cpf(x) })} keyboardType="number-pad" placeholder="000.000.000-00" />
        <Campo rotulo="Data de nascimento" valor={d.nascimento} onMuda={(x) => setD({ ...d, nascimento: mascara.data(x) })} keyboardType="number-pad" placeholder="dd/mm/aaaa" ajuda="O Vrau é só para maiores de 18 anos." />
        <Campo rotulo="Celular com DDD" valor={d.telefone} onMuda={(x) => setD({ ...d, telefone: mascara.fone(x) })} keyboardType="phone-pad" autoComplete="tel" placeholder="(11) 90000-0000" />
        <Link titulo={`Entrou como ${email}. Sair`} cor={cor.texto2} onPress={sair} />
      </>}
      {n === 1 && <>
        <T cor={cor.texto2}>Conferimos quem você é para a segurança de todos. Só a equipe Vrau vê estas fotos.</T>
        <DocumentoItem emCadastro tipo="identidade" doc={doc('identidade')} dica="Documento aberto, inteiro na foto, sem reflexo e com o CPF visível." />
        <DocumentoItem emCadastro tipo="selfie" doc={doc('selfie')} dica="Rosto de frente, boa luz, sem óculos escuros ou boné." />
      </>}
      {n === 2 && <>
        <T cor={cor.texto2}>Informe a chave Pix para receber depois de cada turno. Ela precisa ser de uma conta no seu nome.</T>
        <Campo rotulo="Chave Pix" valor={pix} onMuda={setPix} autoCapitalize="none" autoCorrect={false} maxLength={100} placeholder="CPF, e-mail, celular ou chave aleatória" />
        <Aviso tipo="info" texto="O Vrau nunca pede sua senha do banco nem código por mensagem." />
      </>}
      {n === 3 && <><T cor={cor.texto2}>Mostramos as vagas mais perto deste ponto. Você pode mudar quando quiser.</T><FormEndereco valor={end} onMuda={setEnd} /></>}
      {n === 3 && !end.ponto && <Apoio>Marque o ponto para enviar o cadastro.</Apoio>}
    </Tela>
  )
}
