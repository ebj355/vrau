import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { mensagemDeErro } from '../contrato'
import { supabase } from '../lib/supabase'
import { useConfig } from '../lib/consultas'
import { so } from '../lib/formato'
import { Alerta, Botao } from '../ui/Basicos'
import { Campo } from '../ui/Campos'

/** Código por e-mail (padrão) ou senha. Quem chama reage à sessão que se abre. */
export function FormEntrar({ comSenha = true }: { comSenha?: boolean }) {
  const [email, setEmail] = useState(''), [codigo, setCodigo] = useState(''), [senha, setSenha] = useState('')
  const [etapa, setEtapa] = useState<'email' | 'codigo' | 'senha'>('email'), [erro, setErro] = useState(''), [envia, setEnvia] = useState(false), [recado, setRecado] = useState('')
  const local = useConfig().data?.ambiente === 'local'
  const tentar = async (fn: () => Promise<{ error: unknown }>, depois?: () => void) => {
    if (envia) return
    setEnvia(true); setErro(''); setRecado('')
    try { const { error } = await fn(); if (error) setErro(mensagemDeErro(error)); else depois?.() } catch (e) { setErro(mensagemDeErro(e)) } finally { setEnvia(false) }
  }
  const pedir = () => tentar(() => supabase.auth.signInWithOtp({ email: email.trim() }), () => { setEtapa('codigo'); setRecado(etapa === 'codigo' ? 'Enviamos outro código.' : '') })
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (etapa === 'email') return void pedir()
    if (etapa === 'senha') return void tentar(() => supabase.auth.signInWithPassword({ email: email.trim(), password: senha }))
    if (codigo.length < 6) return setErro('Digite o código completo.')
    void tentar(() => supabase.auth.verifyOtp({ email: email.trim(), token: codigo, type: 'email' }))
  }
  return (
    <form className="pilha" onSubmit={enviar}>
      {etapa === 'codigo' ? <>
        <button type="button" className="lk volta" onClick={() => { setEtapa('email'); setCodigo(''); setErro('') }}><ArrowLeft size={16} aria-hidden />Trocar e-mail</button>
        <p>Enviamos um código para <strong>{email}</strong>. Veja também a caixa de spam.</p>
        {local && <Alerta cor="info">Teste local: use 123456</Alerta>}
        <Campo rotulo="Código" className="codigo" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} value={codigo} onChange={(e) => setCodigo(so(e.target.value).slice(0, 8))} erro={erro} placeholder="000000" />
        <Botao type="submit" ocupado={envia}>Entrar</Botao>
        {recado && <p className="ap" role="status">{recado}</p>}
        <Botao tipo="texto" disabled={envia} onClick={() => void pedir()}>Enviar outro código</Botao>
      </> : <>
        <Campo rotulo="E-mail" type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" erro={etapa === 'email' ? erro : undefined} />
        {etapa === 'senha' && <Campo rotulo="Senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} erro={erro} />}
        <Botao type="submit" ocupado={envia}>{etapa === 'senha' ? 'Entrar' : 'Receber código por e-mail'}</Botao>
        {comSenha && <button type="button" className="lk discreto" onClick={() => { setErro(''); setEtapa(etapa === 'senha' ? 'email' : 'senha') }}>{etapa === 'senha' ? 'Entrar com código por e-mail' : 'Entrar com senha'}</button>}
      </>}
    </form>)
}
