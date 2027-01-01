import { useState } from 'react'
import { rpc } from '../lib/supabase'
import { useAcao } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { Botao } from '../ui/Basicos'
import { Confirmar } from '../ui/Janela'

export function BotaoExcluirConta({ feito }: { feito: () => void }) {
  const [abre, setAbre] = useState(false), { sair } = useSessao()
  const excluir = useAcao((p_confirma: string) => rpc('excluir_conta', { p_confirma }), { depois: () => { feito(); void sair() } })
  return <><Botao tipo="perigo" onClick={() => setAbre(true)}>Excluir minha conta</Botao>
    {abre && <Confirmar titulo="Excluir a conta de vez?" acao="Excluir de vez" perigo palavra="EXCLUIR" ocupado={excluir.isPending} fechar={() => setAbre(false)} confirma={(t) => excluir.mutate(t.toUpperCase())}><p>Isso não pode ser desfeito. Se você é a única pessoa dona de uma empresa, a empresa também sai do Vrau e as vagas abertas são canceladas.</p></Confirmar>}</>
}
