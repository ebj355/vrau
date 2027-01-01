import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { useAcao, useRpc } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import { cnpjValido, mascaraCNPJ, mascaraFone, so } from '../lib/formato'
import type { Empresa } from '../tipos'
import { Alerta, Botao, Esqueleto, Estado, Falhou, useTitulo } from '../ui/Basicos'
import { Campo, Escolha } from '../ui/Campos'
import { CamposLoja, faltaNaLoja, lojaVazia } from '../ui/CamposLoja'
import { DocumentosEmpresa, TIPOS_DOC } from '../ui/DocumentosEmpresa'
import { mensagemDeErro } from '../contrato'
import { SEGMENTOS } from './segmentos'
import { FormEntrar } from './FormEntrar'
import { Dividida } from './Moldura'
import '../estilos/publico.css'

const ETAPAS = ['Conta', 'Empresa', 'Loja', 'Documentos']

export default function Cadastro() {
  useTitulo('Cadastrar empresa')
  const { pronta, usuario, consulta, sessao } = useSessao(), [busca, setBusca] = useSearchParams()
  const pedida = busca.get('empresa'), aberta = sessao?.empresas.find((e) => e.situacao === 'em_analise' && e.papel === 'dono')
  const id = pedida ?? (busca.has('nova') ? null : aberta?.id ?? null)
  const etapa = !usuario ? 0 : id ? 3 : 1
  const [passo, setPasso] = useState(1), atual = etapa === 1 ? passo : etapa
  return (
    <Dividida titulo="Cadastro grátis, conferido por gente" texto="A equipe Vrau confere o CNPJ e o responsável antes de liberar. É o que mantém o app seguro para quem trabalha e para você.">
      <div className="caixa larga">
        <ol className="etapas" aria-label="Etapas do cadastro">{ETAPAS.map((t, i) => <li key={t} className={i < atual ? 'feita' : ''} aria-current={i === atual ? 'step' : undefined}><i>{i < atual ? <Check size={14} aria-hidden /> : i + 1}</i>{t}</li>)}</ol>
        {!pronta || (usuario && consulta.isPending) ? <Esqueleto /> : !usuario ? <>
          <h1>Cadastrar empresa</h1><p className="ap">Comece pelo seu e-mail. Ele será o acesso de dono da conta.</p><FormEntrar comSenha={false} /><p className="ap">Já tem conta? <Link to="/entrar">Entrar</Link></p>
        </> : consulta.error ? <Falhou erro={consulta.error} denovo={() => void consulta.refetch()} />
          : id ? <Acompanhar id={id} /> : <Formulario passo={passo} setPasso={setPasso} criada={(e) => setBusca({ empresa: e }, { replace: true })} />}
      </div>
    </Dividida>)
}

function Formulario({ passo, setPasso, criada }: { passo: number; setPasso: (n: number) => void; criada: (id: string) => void }) {
  const [d, setD] = useState({ cnpj: '', razao_social: '', nome_fantasia: '', segmento: 'Mercado', responsavel: '', telefone: '' }), [loja, setLoja] = useState(lojaVazia), [aceite, setAceite] = useState(false), [erro, setErro] = useState('')
  const { sessao, sair } = useSessao()
  const criar = useAcao(() => rpc<string>('emp_cadastrar', { p: { ...d, loja } }), { depois: (id) => { criada(id); window.scrollTo(0, 0) }, semAvisoDeErro: true })
  const m = (x: Partial<typeof d>) => { setD({ ...d, ...x }); setErro('') }
  const cnpj = d.cnpj.replace(/[^0-9A-Z]/g, ''), ruim = cnpj.length === 14 && !cnpjValido(cnpj)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (passo === 1) {
      const f = !cnpjValido(d.cnpj) ? 'Confira o CNPJ.' : !d.razao_social.trim() || !d.nome_fantasia.trim() || !d.responsavel.trim() ? 'Preencha razão social, nome fantasia e responsável.' : so(d.telefone).length < 10 ? 'Informe o telefone com DDD.' : ''
      if (f) return setErro(f)
      setErro(''); if (!loja.responsavel) setLoja({ ...loja, responsavel: d.responsavel }); setPasso(2); return window.scrollTo(0, 0)
    }
    const f = faltaNaLoja(loja) || (!aceite ? 'Aceite os Termos de uso para continuar.' : '')
    if (f) return setErro(f)
    setErro(''); criar.mutate()
  }
  return (
    <form className="pilha" onSubmit={enviar} noValidate>
      {passo === 1 ? <>
        <h1>Dados da empresa</h1><p className="ap">Conta: {sessao?.email}. <button type="button" className="lk" onClick={() => void sair()}>Usar outro e-mail</button></p>
        <Campo rotulo="CNPJ" autoFocus value={d.cnpj} onChange={(e) => m({ cnpj: mascaraCNPJ(e.target.value) })} placeholder="00.000.000/0000-00" autoCapitalize="characters" erro={ruim ? 'Este CNPJ não confere. Veja se trocou algum caractere.' : undefined} dica="Aceita o CNPJ só com números e o novo, com letras." />
        <div className="g2"><Campo rotulo="Razão social" value={d.razao_social} maxLength={120} autoComplete="organization" onChange={(e) => m({ razao_social: e.target.value })} /><Campo rotulo="Nome fantasia" value={d.nome_fantasia} maxLength={60} dica="É o nome que aparece no app." onChange={(e) => m({ nome_fantasia: e.target.value })} /></div>
        <div className="g2"><Escolha rotulo="Ramo" value={d.segmento} opcoes={SEGMENTOS} onChange={(e) => m({ segmento: e.target.value })} /><Campo rotulo="Telefone com DDD" type="tel" autoComplete="tel" value={d.telefone} onChange={(e) => m({ telefone: mascaraFone(e.target.value) })} placeholder="(11) 4000-0000" /></div>
        <Campo rotulo="Nome completo do responsável" value={d.responsavel} maxLength={80} autoComplete="name" onChange={(e) => m({ responsavel: e.target.value })} dica="A mesma pessoa do documento que você vai enviar." />
      </> : <>
        <button type="button" className="lk volta" onClick={() => { setPasso(1); setErro('') }}><ArrowLeft size={16} aria-hidden />Dados da empresa</button>
        <h1>Sua primeira loja</h1><p className="ap">Você pode adicionar outras depois.</p>
        <CamposLoja v={loja} muda={(x) => { setLoja((l) => ({ ...l, ...x })); setErro('') }} />
        <label className="marca"><input type="checkbox" checked={aceite} onChange={(e) => { setAceite(e.target.checked); setErro('') }} /><span>Li e aceito os <Link to="/termos" target="_blank">Termos de uso</Link> e a <Link to="/privacidade" target="_blank">Política de privacidade</Link>, e posso representar esta empresa.</span></label>
      </>}
      {(erro || criar.error) && <p className="erro" role="alert">{erro || mensagemDeErro(criar.error)}</p>}
      <Botao type="submit" ocupado={criar.isPending}>{passo === 1 ? 'Continuar' : 'Enviar cadastro'}</Botao>
    </form>)
}

function Acompanhar({ id }: { id: string }) {
  const q = useRpc<Empresa>('emp_empresa', { p_empresa: id }, { vivo: true }), ir = useNavigate()
  const sit = q.data?.situacao
  useEffect(() => { if (sit === 'aprovada') ir('/painel', { replace: true }) }, [sit, ir])
  return <Estado q={q}>{(e) => {
    const falta = TIPOS_DOC.some((t) => !e.documentos.some((d) => d.tipo === t)), ruim = e.documentos.some((d) => d.situacao === 'recusado')
    const passos: [string, string, boolean][] = [['Dados recebidos', 'Feito', true], ['Documentos', falta ? 'Falta enviar' : ruim ? 'Corrigir' : 'Enviados', !falta && !ruim], ['Conferência da equipe Vrau', e.situacao === 'recusada' ? 'Recusado' : 'Em análise', false], ['Liberação para publicar', 'Aguardando', false]]
    return (
      <div className="pilha"><h1>{e.situacao === 'recusada' ? 'Cadastro recusado' : falta ? 'Envie os documentos' : 'Cadastro em análise'}</h1>
        {e.situacao === 'recusada' ? <Alerta cor="nao" acao={<Link className="bt claro pq" to="/cadastro?nova=1">Refazer cadastro</Link>}><strong>Motivo:</strong> {e.motivo}</Alerta>
          : <p>{falta ? <>Faltam os documentos de <strong>{e.nome_fantasia}</strong>. Eles são privados: só a equipe Vrau vê.</> : <>Recebemos tudo de <strong>{e.nome_fantasia}</strong>. Esta tela se atualiza sozinha e o aviso também aparece no sino do portal.</>}</p>}
        <DocumentosEmpresa empresa={id} docs={e.documentos} />
        <ol className="situacao">{passos.map(([t, s, ok]) => <li key={t} className={ok ? 'ok' : ''}><span>{t}</span><small>{s}</small></li>)}</ol>
        <Link className="bt claro" to="/painel">Conhecer o portal enquanto espera</Link></div>)
  }}</Estado>
}
