import { Link } from 'react-router-dom'
import { BadgeCheck, KeyRound, MapPin, MessageCircle, Scale, ShieldCheck, Smartphone, Star, Wallet } from 'lucide-react'
import { reais } from '../contrato'
import { useConfig } from '../lib/consultas'
import { PLAY_URL } from '../lib/supabase'
import { Funcao, useTitulo } from '../ui/Basicos'
import { Calculadora } from './Calculadora'
import { Rodape, TopoPublico } from './Moldura'
import '../estilos/publico.css'

const PASSOS = [
  ['Publique a vaga', 'Função, loja, horário e valor. A vaga aparece no app de quem está por perto.'],
  ['Escolha quem vem', 'Aprove pelo currículo e pela nota, ou deixe a vaga com quem aceitar primeiro.'],
  ['Confira o código na chegada', 'O profissional mostra o código dele, você mostra o seu. O turno só começa se conferir.'],
  ['Conclua e avalie', 'Ao concluir, o pagamento é liberado. Os dois lados se avaliam.'],
]
const PROTECAO = [
  [BadgeCheck, 'Cadastro conferido', 'Uma pessoa da equipe confere documento e selfie de quem trabalha, e o CNPJ e o responsável de quem contrata.'],
  [KeyRound, 'Código dos dois lados', 'Ninguém entra no lugar de ninguém: cada lado confere o código do outro na chegada.'],
  [Wallet, 'Diária reservada', 'O valor fica separado assim que o profissional é aprovado. Quem trabalha sabe que ele existe.'],
  [Scale, 'Problema tem análise', 'Os dois contam o que houve. O valor fica travado até um acordo ou a decisão de uma pessoa da equipe.'],
  [MessageCircle, 'Conversa no turno', 'Combine detalhes por mensagem, sem trocar telefone.'],
  [ShieldCheck, 'Dados protegidos', 'A empresa não vê CPF, telefone, endereço nem chave Pix do profissional.'],
] as const

export default function Divulgacao() {
  useTitulo('Gente para o turno que sua empresa precisa')
  const q = useConfig(), k = q.data, taxa = k ? `${String(k.taxa_pct).replace('.', ',')}%` : null
  const perguntas: [string, string][] = [
    ['Quanto custa para a empresa?', `Cadastrar e publicar é grátis. ${taxa ? `Em cada turno, a taxa do Vrau é de ${taxa} e já está no total que você define. A vaga mostra só o que o profissional recebe.` : 'Em cada turno há uma taxa, mostrada antes de você publicar.'} Você vê o valor total antes de confirmar.`],
    ['O que é o Vrau Pro?', 'É um selo que o profissional conquista fazendo turnos, com boa nota, sem faltas e sem problema confirmado. Ninguém compra. Você pode publicar uma vaga só para quem é Pro e convidar quem está perto, pagando um adicional por pessoa confirmada.'],
    ['E se a pessoa não aparecer?', `${k ? `Sem aviso de chegada em ${k.minutos_falta} minutos, o` : 'O'} sistema registra a falta e a diária reservada volta para o seu saldo.`],
    ['Posso chamar a mesma pessoa sempre?', `${k ? `Cada profissional pode fazer até ${k.limite_turnos_mes} turnos por mês com a mesma empresa. ` : ''}O Vrau é para trabalho avulso. Se você precisa de alguém todo dia, contrate com registro.`],
    ['Preciso aprovar cada candidato?', 'Você escolhe em cada vaga: aprovar um por um, com currículo se quiser, ou deixar com o primeiro que aceitar.'],
    ['Como divulgo uma vaga com pressa?', k ? `Toda vaga aparece de graça na lista do app. Se quiser mais destaque, há banner pequeno por ${reais(k.banner_pequeno_dia)} ao dia e grande por ${reais(k.banner_grande_dia)} ao dia. Todo banner aparece como patrocinado e passa por aprovação.` : 'Toda vaga aparece de graça na lista do app. Há banners pagos para quem quer mais destaque.'],
    ['Quem pode trabalhar?', 'Maiores de 18 anos com cadastro aprovado. Algumas funções pedem mais: motoboy, por exemplo, exige CNH A e curso de motofrete.'],
  ]
  if (k && k.pagamentos_modo !== 'real') perguntas.splice(1, 0, ['Os pagamentos já funcionam?', k.pagamentos_modo === 'simulado' ? 'Neste ambiente os pagamentos são simulados: nenhum dinheiro é movimentado.' : 'Ainda não foram ativados. Você já pode cadastrar a empresa e preparar suas lojas.'])
  return (
    <div className="pub"><TopoPublico />
      <main>
        <section className="heroi"><div className="faixa">
          <div className="heroi-txt"><h1>Faltou gente? <span>Feche o turno hoje.</span></h1><p>Publique uma vaga de trabalho por um dia, escolha quem vem e acompanhe tudo pelo computador, da chegada ao pagamento.</p>
            <div className="acoes"><Link className="bt ambar" to="/cadastro">Cadastrar empresa grátis</Link><Link className="bt vazado" to="/entrar">Entrar</Link></div>
            <p className="heroi-app">Quer trabalhar? <a href="#trabalhadores">Conheça o app</a></p></div>
          <Calculadora config={k} erro={q.error} denovo={() => void q.refetch()} />
        </div></section>

        <section id="empresas" className="faixa bloco"><div className="cab"><h2>Da vaga ao turno em quatro passos</h2><p>Tudo no mesmo lugar, sem planilha e sem grupo de mensagem.</p></div>
          <ol className="passos">{PASSOS.map(([t, d]) => <li key={t}><strong>{t}</strong><p>{d}</p></li>)}</ol></section>

        {k && <section className="bloco claro"><div className="faixa"><div className="cab"><h2>Funções que você encontra</h2></div><ul className="funcoes">{k.categorias.map((c) => <li key={c.id}><Funcao cat={c} t={76} />{c.nome}</li>)}</ul></div></section>}

        <section className="faixa bloco"><div className="cab"><h2>Seguro para quem contrata e para quem trabalha</h2><p>As regras valem para os dois lados e ficam no sistema, não na conversa.</p></div>
          <ul className="protecao">{PROTECAO.map(([I, t, d]) => <li key={t}><I size={24} aria-hidden /><strong>{t}</strong><p>{d}</p></li>)}</ul></section>

        <section id="trabalhadores" className="trabalhar"><div className="faixa">
          <div><h2>Trabalhe perto de casa, no dia que você puder</h2><p>No app, você vê as vagas no mapa com o valor exato que vai receber. Escolhe o turno, vai e recebe.</p>
            <ul><li><MapPin size={20} aria-hidden />Vagas por distância, valor e horário</li><li><Wallet size={20} aria-hidden />Diária reservada antes de você sair de casa</li><li><Star size={20} aria-hidden />Você também avalia a empresa</li></ul>
            {k?.ambiente === 'local' ? <a className="bt ambar" href="/app"><Smartphone size={18} aria-hidden />Abrir o app de teste</a> : PLAY_URL ? <a className="bt ambar" href={PLAY_URL} rel="noopener"><Smartphone size={18} aria-hidden />Baixar na Play Store</a> : <span className="breve"><Smartphone size={18} aria-hidden />Em breve na Play Store</span>}</div>
          <div className="celular" aria-hidden><div className="cel-topo">Vagas perto de você</div>{(k?.categorias ?? []).slice(2, 6).map((c, i) => <div className="cel-vaga" key={c.id}><Funcao cat={c} t={46} /><div><strong>{c.nome}</strong><small>{['Manhã', 'Tarde', 'Noite', 'Manhã'][i]}</small></div><i /></div>)}<small className="cel-nota">Ilustração do app</small></div>
        </div></section>

        <section id="perguntas" className="faixa bloco duvidas"><div className="cab"><h2>Perguntas frequentes</h2></div><div>{perguntas.map(([t, r]) => <details key={t}><summary>{t}</summary><p>{r}</p></details>)}</div></section>

        <section className="faixa"><div className="chamada"><div><h2>Seu próximo turno começa aqui</h2><p>Tenha o CNPJ e o documento do responsável em mãos.</p></div><Link className="bt ambar" to="/cadastro">Cadastrar empresa grátis</Link></div></section>
      </main><Rodape /></div>)
}
