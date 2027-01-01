import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Aviso } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Tela } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { avisar } from '@/lib/aviso'
import { useConfig } from '@/lib/consultas'
import { entrarComCodigo, entrarComSenha, pedirCodigo } from '@/lib/login'
import { cor } from '@/tema'

const ESPERA = 45
const emailOk = (x: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.trim())

export default function Entrar() {
  const [passo, setPasso] = useState<'email' | 'codigo' | 'senha'>('email')
  const [email, setEmail] = useState(''), [codigo, setCodigo] = useState(''), [senha, setSenha] = useState(''), [falta, setFalta] = useState(0)
  const local = useConfig().data?.ambiente === 'local', indo = useRef(false)
  useEffect(() => { if (falta <= 0) return; const t = setTimeout(() => setFalta(falta - 1), 1000); return () => clearTimeout(t) }, [falta])
  // Ao entrar, o _layout troca as telas liberadas e a porta (index) decide o próximo passo.
  const confirmar = async (c: string) => { if (indo.current) return; indo.current = true; try { await entrarComCodigo(email, c) } finally { indo.current = false } }
  const enviar = async () => { await pedirCodigo(email); setCodigo(''); setFalta(ESPERA); if (passo === 'codigo') avisar('Enviamos outro código'); else setPasso('codigo') }

  if (passo === 'codigo') return (
    <Tela titulo="Confira seu e-mail" voltar={() => setPasso('email')}>
      <T cor={cor.texto2}>Enviamos um código para <T peso={700}>{email.trim().toLowerCase()}</T>. Ele vale por poucos minutos. Se não achar, olhe no spam.</T>
      <Campo rotulo="Código" valor={codigo} onMuda={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" autoComplete="one-time-code" autoFocus aoEnviar={() => { if (codigo.length >= 6) return confirmar(codigo) }} maxLength={8} style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center' }} />
      {local && <Aviso tipo="info" texto="Teste local: use 123456" />}
      <Botao titulo="Entrar" desligado={codigo.length < 6} onPress={() => confirmar(codigo)} />
      {falta > 0 ? <View style={{ minHeight: 48, justifyContent: 'center' }}><T centro cor={cor.texto2}>Pedir outro código em {falta} s</T></View> : <Link titulo="Pedir outro código" onPress={enviar} />}
    </Tela>
  )
  const senhaLigada = passo === 'senha'
  return (
    <Tela titulo="Entrar" voltar={senhaLigada ? () => setPasso('email') : undefined}>
      <T cor={cor.texto2}>{senhaLigada ? 'Use o e-mail e a senha da sua conta.' : 'Digite seu e-mail. Enviamos um código para você entrar. Se ainda não tem conta, ela é criada agora.'}</T>
      <Campo rotulo="E-mail" valor={email} onMuda={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} placeholder="voce@exemplo.com" autoFocus aoEnviar={() => { if (!senhaLigada && emailOk(email)) return enviar() }} />
      {senhaLigada && <Campo rotulo="Senha" valor={senha} onMuda={setSenha} secureTextEntry autoCapitalize="none" autoComplete="current-password" aoEnviar={() => { if (emailOk(email) && senha) return entrarComSenha(email, senha) }} />}
      {senhaLigada ? <Botao titulo="Entrar" desligado={!emailOk(email) || !senha} onPress={() => entrarComSenha(email, senha)} /> : <Botao titulo="Receber código" desligado={!emailOk(email)} onPress={enviar} />}
      <View style={{ flex: 1 }} />
      <Link titulo={senhaLigada ? 'Entrar com código por e-mail' : 'Entrar com senha'} cor={cor.texto2} onPress={() => setPasso(senhaLigada ? 'email' : 'senha')} />
    </Tela>
  )
}
