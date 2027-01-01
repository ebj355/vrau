import { useState } from 'react'
import { Botao } from '@/componentes/Botao'
import { Carrega } from '@/componentes/Estados'
import { FormEndereco, paraSalvar, useEnderecoInicial } from '@/componentes/FormEndereco'
import { Tela, useVoltar } from '@/componentes/Tela'
import { useSessao } from '@/lib/consultas'
import { salvarPerfil } from '@/lib/perfil'

export default function Endereco() { const q = useSessao(); return q.data ? <Form /> : <Tela titulo="Endereço e raio"><Carrega q={q}>{() => null}</Carrega></Tela> }
function Form() {
  const voltar = useVoltar(), [e, setE] = useState(useEnderecoInicial())
  return <Tela titulo="Endereço e raio" rodape={<Botao titulo="Salvar" desligado={!e.ponto} onPress={async () => { await salvarPerfil(paraSalvar(e), 'Endereço salvo'); voltar() }} />}><FormEndereco valor={e} onMuda={setE} /></Tela>
}
