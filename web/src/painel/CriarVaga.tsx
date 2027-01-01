import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleCheck, UserRoundCheck, Zap } from 'lucide-react'
import { diaISO, hora, mensagemDeErro, reais, type Config } from '../contrato'
import { plural, rotuloDia, somaDias } from '../lib/formato'
import { useAcao, useConfig } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Alerta, Botao, Esqueleto, Funcao, Interruptor, Linha } from '../ui/Basicos'
import { Area, Campo, CampoReais, Escolha } from '../ui/Campos'
import { Janela } from '../ui/Janela'
import { usePortal, useSaldo, type BaseVaga } from './contexto'
import { PreviaApp } from './PreviaApp'

const PASSOS = ['Função', 'Data e horário', 'Requisitos', 'Divulgação']
const relogio = (iso: string) => { const [h, m] = hora(iso).split('h'); return `${h}:${m || '00'}` }
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
export const pct = (c: Config) => String(c.taxa_pct).replace('.', ',') + '%'

export default function CriarVaga({ base, fechar }: { base?: BaseVaga; fechar: () => void }) {
  const cfg = useConfig().data, { empresa, loja, pode, depositar } = usePortal(), saldo = useSaldo().data, ir = useNavigate(), lojas = empresa.lojas.filter((l) => l.ativa)
  const [passo, setPasso] = useState(0), [erro, setErro] = useState('')
  const [v, setV] = useState({
    categoria_id: base?.categoria_id ?? '', loja_id: (base?.loja_id && lojas.some((l) => l.id === base.loja_id) ? base.loja_id : loja) || (lojas[0]?.id ?? ''), valor: base?.valor ?? 15000, total: base?.total ?? 1,
    data: diaISO(1), entrada: base?.inicio ? relogio(base.inicio) : '08:00', saida: base?.fim ? relogio(base.fim) : '16:00', intervalo_min: base?.intervalo_min ?? 60,
    requisitos: base?.requisitos ?? '', equipamentos: base?.equipamentos ?? '', pede_curriculo: base?.pede_curriculo ?? false, modo: base?.modo ?? 'analise', so_pro: base?.so_pro ?? false, banner: '' as '' | 'pequeno' | 'grande', banner_dias: 1,
  })
  const m = (x: Partial<typeof v>) => { setV((a) => ({ ...a, ...x })); setErro('') }
  const publicar = useAcao(() => rpc<string>('emp_publicar_vaga', { p_empresa: empresa.id, p: v }), { ok: v.banner ? 'Vaga publicada. O banner foi para aprovação.' : 'Vaga publicada. Ela já aparece no app.', depois: () => { fechar(); ir('/painel/vagas') }, semAvisoDeErro: true })
  if (!cfg) return <Janela titulo="Criar vaga" gaveta larga fechar={fechar}><Esqueleto /></Janela>

  const cat = cfg.categorias.find((c) => c.id === v.categoria_id), taxa = Math.round((v.valor * cfg.taxa_pct) / 100), liquido = v.valor - taxa
  const pctPro = Math.min(cfg.taxa_pct, cfg.taxa_pro_pct), liquidoPro = v.valor - Math.round((v.valor * pctPro) / 100), naVaga = v.so_pro ? liquidoPro : liquido
  const adicional = v.so_pro ? cfg.adicional_pro : 0, porPessoa = v.valor + adicional
  const horasOk = /^\d\d:\d\d$/.test(v.entrada) && /^\d\d:\d\d$/.test(v.saida), dur = horasOk ? (minutos(v.saida) - minutos(v.entrada) + 1440) % 1440 || 1440 : 0, trabalha = Math.max(0, dur - v.intervalo_min)
  const minimo = Math.ceil((cfg.valor_hora_min * trabalha) / 60), abaixo = horasOk && liquido < minimo
  const diaBanner = { pequeno: cfg.banner_pequeno_dia, grande: cfg.banner_grande_dia }, banner = v.banner ? diaBanner[v.banner] * v.banner_dias : 0
  const semSaldo = banner > 0 && !!saldo && saldo.disponivel < banner
  const falta = (p: number) => p === 0 ? (!v.categoria_id ? 'Escolha a função.' : !v.loja_id ? 'Escolha a loja.' : !v.valor ? 'Informe o valor por pessoa.' : !(v.total >= 1 && v.total <= 50) ? 'Informe de 1 a 50 pessoas.' : '') : p === 1 ? (!v.data || !horasOk ? 'Informe data, entrada e saída.' : '') : ''
  const irPara = (p: number) => { for (let i = 0; i < p; i++) { const f = falta(i); if (f) { setPasso(i); return setErro(f) } } setErro(''); setPasso(p) }
  const enviar = () => { for (const i of [0, 1]) { const f = falta(i); if (f) { setPasso(i); return setErro(f) } } publicar.mutate() }

  return (
    <Janela titulo="Criar vaga" gaveta larga fechar={fechar} rodape={<><Botao tipo="claro" onClick={() => (passo ? setPasso(passo - 1) : fechar())}>{passo ? 'Voltar' : 'Cancelar'}</Botao>{passo < 3 ? <Botao onClick={() => irPara(passo + 1)}>Avançar</Botao> : <Botao ocupado={publicar.isPending} onClick={enviar}>Publicar vaga</Botao>}</>}>
      <div className="abas passos-vaga" role="group" aria-label="Passos">{PASSOS.map((p, i) => <button key={p} aria-pressed={i === passo} onClick={() => irPara(i)}>{p}</button>)}</div>
      <div className="criar">
        <div className="pilha">
          {(erro || publicar.error) && <Alerta cor="nao">{erro || mensagemDeErro(publicar.error)}</Alerta>}
          {passo === 0 && <>
            <fieldset><legend>Função</legend><div className="escolhe-fun">{cfg.categorias.map((c) => <button key={c.id} type="button" aria-pressed={c.id === v.categoria_id} onClick={() => m({ categoria_id: c.id })}><Funcao cat={c} t={52} />{c.nome}</button>)}</div></fieldset>
            {cat && cat.exige_docs.length > 0 && <Alerta cor="info">Esta função aceita só quem tem {cat.idade_min} anos ou mais e documentos específicos aprovados.</Alerta>}
            <Escolha rotulo="Loja" value={v.loja_id} opcoes={lojas.map((l) => [l.id, `${l.nome}, ${l.endereco}`])} onChange={(e) => m({ loja_id: e.target.value })} />
            <div className="g2"><CampoReais rotulo="Total que você paga por pessoa" valor={v.valor} muda={(valor) => m({ valor })} dica={v.valor ? <>Já inclui a taxa do Vrau. Na vaga aparece <strong>{reais(naVaga)}</strong>{!v.so_pro && liquidoPro > liquido && <> e, para quem é Pro, {reais(liquidoPro)}</>}.</> : undefined} /><Campo rotulo="Quantas pessoas" type="number" min={1} max={50} value={v.total || ''} onChange={(e) => m({ total: Math.floor(Number(e.target.value)) })} /></div>
          </>}
          {passo === 1 && <>
            <Campo rotulo="Data" type="date" min={diaISO()} max={somaDias(diaISO(), 60)} value={v.data} onChange={(e) => m({ data: e.target.value })} />
            <div className="g2"><Campo rotulo="Entrada" type="time" value={v.entrada} onChange={(e) => m({ entrada: e.target.value })} /><Campo rotulo="Saída" type="time" value={v.saida} onChange={(e) => m({ saida: e.target.value })} dica={horasOk && minutos(v.saida) <= minutos(v.entrada) ? 'Termina no dia seguinte.' : undefined} /></div>
            <Escolha rotulo="Intervalo" value={String(v.intervalo_min)} opcoes={[['0', 'Sem intervalo'], ['15', '15 minutos'], ['30', '30 minutos'], ['60', '1 hora'], ['90', '1 hora e meia'], ['120', '2 horas']]} onChange={(e) => m({ intervalo_min: Number(e.target.value) })} dica="Acima de 4 horas de turno, pelo menos 15 minutos. Acima de 6 horas, pelo menos 1 hora." />
            {horasOk && <Alerta cor={abaixo ? 'nao' : 'info'}>{`${(trabalha / 60).toFixed(1).replace('.', ',').replace(',0', '')} h de trabalho, fora o intervalo. `}{abaixo ? <>O profissional precisa receber pelo menos <strong>{reais(minimo)}</strong> neste turno. Hoje a vaga paga {reais(liquido)}. <button className="lk" type="button" onClick={() => setPasso(0)}>Ajustar valor</button></> : <>O mínimo para o profissional neste turno é {reais(minimo)}.</>}</Alerta>}
          </>}
          {passo === 2 && <>
            <Area rotulo="O que a pessoa precisa saber ou levar" maxLength={600} value={v.requisitos} placeholder="Ex.: calça comprida e sapato fechado" onChange={(e) => m({ requisitos: e.target.value })} />
            <Area rotulo="Equipamentos que a empresa oferece" maxLength={400} value={v.equipamentos} placeholder="Ex.: avental, luvas e touca" onChange={(e) => m({ equipamentos: e.target.value })} />
            <Interruptor visivel rotulo="Pedir currículo" on={v.pede_curriculo} muda={(on) => m({ pede_curriculo: on, ...(on ? { modo: 'analise' } : {}) })} />
            <Interruptor visivel rotulo="Chamar só profissionais Pro" on={v.so_pro} muda={(so_pro) => m({ so_pro })} />
            <p className="ap">Pro é quem já fez {cfg.pro_min_turnos} turnos ou mais, tem nota a partir de {String(cfg.pro_min_nota).replace('.', ',')} e, nos últimos {cfg.pro_dias_sem_falta} dias, não faltou nem teve problema confirmado. Só eles veem a vaga, e você pode convidar quem está perto. Custa mais {reais(cfg.adicional_pro)} por pessoa confirmada, além do valor da vaga.</p>
            <fieldset><legend>Quem fica com a vaga</legend><div className="opcoes">
              <button type="button" aria-pressed={v.modo === 'analise'} onClick={() => m({ modo: 'analise' })}><UserRoundCheck size={24} aria-hidden /><span><strong>Eu aprovo</strong><small>Você vê o perfil e responde cada pedido.</small></span></button>
              <button type="button" aria-pressed={v.modo === 'imediata'} disabled={v.pede_curriculo} onClick={() => m({ modo: 'imediata' })}><Zap size={24} aria-hidden /><span><strong>Primeiro que aceitar</strong><small>{v.pede_curriculo ? 'Desligue o currículo para usar.' : 'Confirma na hora, enquanto houver saldo.'}</small></span></button></div></fieldset>
          </>}
          {passo === 3 && <>
            <div className="opcoes una">{([['', 'Lista normal', 'Aparece por distância para quem está perto.', 0], ['pequeno', 'Banner pequeno', 'Quadrado na vitrine "Em destaque" do app.', diaBanner.pequeno], ['grande', 'Banner grande', 'Faixa no início, no meio da lista e na busca.', diaBanner.grande]] as const).map(([k, t, d, p]) => <button key={k} type="button" aria-pressed={v.banner === k} onClick={() => m({ banner: k })}><span><strong>{t}</strong><small>{d}</small></span><b>{p ? `${reais(p)}/dia` : 'Grátis'}</b></button>)}</div>
            {v.banner && <><div className="chips" role="group" aria-label="Dias do banner">{[1, 3, 7].map((d) => <button type="button" className="chip" key={d} aria-pressed={v.banner_dias === d} onClick={() => m({ banner_dias: d })}>{plural(d, 'dia', 'dias')}</button>)}</div><p className="ap">O banner aparece como patrocinado e passa por aprovação. Se não for aprovado, o valor volta para o saldo.</p></>}
            {semSaldo && <Alerta acao={pode.dinheiro && <Botao pequeno tipo="claro" onClick={depositar}>Depositar</Botao>}>Seu saldo disponível ({reais(saldo.disponivel)}) não cobre o banner.</Alerta>}
          </>}
        </div>
        <aside className="resumo"><small>Como aparece no app</small>
          <PreviaApp cat={cat} empresa={empresa.nome_fantasia} logo={empresa.logo_path} liquido={naVaga} linha={horasOk && v.data ? `${rotuloDia(v.data)}, ${v.entrada} às ${v.saida}` : ''} forma={v.banner} />
          <h3>Por pessoa</h3><Linha r="Valor na vaga"><strong className="recebe">{reais(naVaga)}</strong></Linha><Linha r={`Taxa do Vrau (${v.so_pro ? String(pctPro).replace('.', ',') + '%' : pct(cfg)})`}>{reais(v.valor - naVaga)}</Linha>{v.so_pro && <Linha r="Adicional Pro">{reais(adicional)}</Linha>}<Linha r="Você paga">{reais(porPessoa)}</Linha>
          <h3>Total</h3><Linha r={plural(v.total || 0, 'pessoa', 'pessoas')}>{reais(porPessoa * (v.total || 0))}</Linha>{banner > 0 && <Linha r={`Banner, ${plural(v.banner_dias, 'dia', 'dias')}`}>{reais(banner)}</Linha>}<Linha r={<strong>Você paga ao Vrau</strong>}><strong>{reais(porPessoa * (v.total || 0) + banner)}</strong></Linha>
          <p className="ap"><CircleCheck size={16} aria-hidden />A diária só é reservada quando alguém é confirmado.</p></aside>
      </div>
    </Janela>)
}
