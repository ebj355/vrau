import { useState } from 'react'
import { useSessao } from '../lib/sessao'
import { Alerta, Botao, Esqueleto, useTitulo } from '../ui/Basicos'
import { BotaoExcluirConta } from './BotaoExcluirConta'
import { FormEntrar } from './FormEntrar'
import { Rodape, TopoPublico } from './Moldura'
import { ContatoDados } from './Legal'
import '../estilos/publico.css'

export default function ExcluirConta() {
  useTitulo('Excluir minha conta')
  const { pronta, usuario, sessao, sair } = useSessao(), [feito, setFeito] = useState(false)
  return (
    <div className="pub"><TopoPublico /><main className="faixa texto"><h1>Excluir minha conta</h1>
      {feito ? <Alerta cor="ok"><strong>Conta excluída.</strong> Seu acesso terminou. Seus documentos são apagados em até 30 dias.</Alerta> : <>
        <p>Você pode excluir sua conta do Vrau a qualquer momento, pelo app ou por esta página. Não precisa explicar o motivo.</p>
        <h2>Pelo app</h2><p>Abra o app Vrau, entre em <strong>Perfil</strong>, depois em <strong>Privacidade</strong>, e escolha <strong>Excluir conta</strong>.</p>
        <h2>Por aqui</h2>
        <div className="cartao pilha">{!pronta ? <Esqueleto linhas={2} /> : usuario ? <><p>Você entrou como <strong>{sessao?.email ?? '...'}</strong>.</p><div className="chips"><BotaoExcluirConta feito={() => setFeito(true)} /><Botao tipo="claro" onClick={() => void sair()}>Não é esta conta</Botao></div></> : <><p>Entre com o mesmo e-mail da sua conta. Enviamos um código para confirmar que é você.</p><FormEntrar comSenha={false} /></>}</div>
        <h2>O que acontece</h2>
        <ul><li><strong>Na hora:</strong> saem seu acesso, nome, foto, telefone, currículo, endereço, chave Pix, contato de emergência, agenda, favoritos, notificações, pedidos de ajuda e o texto das mensagens que você enviou.</li><li><strong>Em até 30 dias:</strong> são apagados os arquivos dos seus documentos.</li><li><strong>Por 5 anos:</strong> guardamos o mínimo para cumprir obrigações legais e resolver disputas: nome, CPF ou CNPJ, e-mail e os registros de turnos, pagamentos e ocorrências.</li></ul>
        <h2>Quando não dá para excluir ainda</h2><p>Se houver turno confirmado, em andamento ou em análise, pagamento a receber ou saldo na carteira da empresa, o sistema avisa o que falta resolver antes.</p>
        <h2>Precisa de ajuda?</h2><p><ContatoDados /></p></>}
    </main><Rodape /></div>)
}
