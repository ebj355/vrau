import { useState } from 'react'
import { reais } from '../contrato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { Deposito as TD, Financeiro } from '../tipos'
import { aviso } from '../ui/Avisos'
import { Alerta, Botao, Esqueleto } from '../ui/Basicos'
import { CampoReais } from '../ui/Campos'
import { Janela } from '../ui/Janela'
import { usePortal } from './contexto'

/** Depósito na carteira. No modo simulado, a própria pessoa "paga" o Pix de mentira. */
export default function Deposito({ fechar, aberto }: { fechar: () => void; aberto?: TD }) {
  const { empresa } = usePortal(), modo = useConfig().data?.pagamentos_modo, [valor, setValor] = useState(50000), [id, setId] = useState(aberto?.id ?? '')
  const fin = useRpc<Financeiro>('emp_financeiro', { p_empresa: empresa.id }, { vivo: true }), dep = fin.data?.depositos_pendentes.find((d) => d.id === id) ?? aberto
  const criar = useAcao(() => rpc<string>('emp_depositar', { p_empresa: empresa.id, p_valor: valor }), { depois: (r) => setId(r) })
  const pagar = useAcao(() => rpc('emp_deposito_simular', { p_deposito: id }), { ok: 'Depósito simulado confirmado. O saldo já subiu.', depois: fechar })
  const cancelar = useAcao(() => rpc('emp_deposito_cancelar', { p_deposito: id }), { ok: 'Depósito cancelado.', depois: fechar })
  return (
    <Janela titulo="Depositar na carteira" sub={empresa.nome_fantasia} fechar={fechar}>
      {!modo ? <Esqueleto linhas={2} /> : modo === 'desligado' ? <Alerta>Os depósitos ainda não foram ativados nesta plataforma. Você será avisado quando estiverem disponíveis.</Alerta>
        : !id ? <form className="pilha" onSubmit={(e) => { e.preventDefault(); criar.mutate() }}>{modo === 'simulado' && <Alerta><strong>Depósito simulado.</strong> Nenhum dinheiro é movimentado.</Alerta>}<CampoReais rotulo="Valor" valor={valor} muda={setValor} autoFocus dica="De R$ 10,00 a R$ 50.000,00." /><div className="chips">{[20000, 50000, 100000, 200000].map((v) => <button type="button" key={v} className="chip" aria-pressed={v === valor} onClick={() => setValor(v)}>{reais(v).replace(',00', '')}</button>)}</div><Botao type="submit" ocupado={criar.isPending} disabled={!valor}>Continuar</Botao></form>
          : <div className="pilha"><p>Depósito de</p><p className="notona">{reais(dep?.valor ?? valor)}</p>
            {(dep?.modo ?? modo) === 'simulado' ? <><Alerta><strong>Pix simulado.</strong> No sistema real, aqui aparece o código para pagar no seu banco. Para testar, confirme abaixo.</Alerta><Botao ocupado={pagar.isPending} disabled={cancelar.isPending} onClick={() => pagar.mutate()}>Simular pagamento do Pix</Botao><Botao tipo="claro" ocupado={cancelar.isPending} disabled={pagar.isPending} onClick={() => cancelar.mutate()}>Cancelar depósito</Botao></>
              : dep?.pix_copia_cola ? <><p>Copie o código e pague no aplicativo do seu banco. O saldo sobe sozinho quando o Pix cair.</p><code className="pix">{dep.pix_copia_cola}</code><Botao onClick={() => void navigator.clipboard.writeText(dep.pix_copia_cola).then(() => aviso('Código copiado.'), () => aviso('Selecione e copie o código.', 'erro'))}>Copiar código Pix</Botao></> : <Alerta cor="info">Estamos gerando o código Pix. Ele aparece aqui em instantes.</Alerta>}</div>}
    </Janela>)
}
