import { useState } from 'react'
import { View } from 'react-native'
import { ROTULO_DOC, type Documento } from '@/contrato'
import { rpc } from '@/lib/api'
import { enviarFoto, type Foto } from '@/lib/arquivos'
import { avisar } from '@/lib/aviso'
import { consultas } from '@/lib/consultas'
import { useLogin } from '@/lib/login'
import { cor } from '@/tema'
import { Cartao, Etiqueta } from './Base'
import { Botao } from './Botao'
import { FolhaFoto } from './EscolherFoto'
import { Apoio, T } from './Texto'

const SIT = { em_analise: ['Em análise', 'ambar'], aprovado: ['Aprovado', 'verde'], recusado: ['Enviar de novo', 'vermelho'] } as const
interface Props { tipo: string; doc?: Documento; dica: string; fixo?: boolean; emCadastro?: boolean }
/** Um documento: situação, motivo da recusa e envio por câmera ou galeria. */
export function DocumentoItem({ tipo, doc, dica, fixo, emCadastro }: Props) {
  const { usuario } = useLogin(), [aberta, setAberta] = useState(false), nome = ROTULO_DOC[tipo] ?? tipo
  const enviar = async (f: Foto) => { if (!usuario) return; const path = await enviarFoto('documentos', usuario, tipo, f); await rpc('enviar_documento', { p_tipo: tipo, p_path: path }); await consultas.invalidateQueries({ queryKey: ['sessao'] }); avisar('Foto enviada') }
  const [rot, tom] = doc ? (emCadastro && doc.situacao === 'em_analise' ? (['Recebido', 'verde'] as const) : SIT[doc.situacao]) : (['Falta enviar', 'cinza'] as const)
  return (
    <Cartao>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><T peso={700} style={{ flex: 1 }}>{nome}</T><Etiqueta texto={rot} tom={tom} /></View>
      {doc?.situacao === 'recusado' && !!doc.motivo ? <T tam={14} cor={cor.erro}>{doc.motivo}</T> : <Apoio>{dica}</Apoio>}
      {!fixo && doc?.situacao !== 'aprovado' && <Botao titulo={doc ? 'Enviar outra foto' : tipo === 'selfie' ? 'Tirar selfie' : 'Enviar foto'} tipo={doc?.situacao === 'recusado' || !doc ? 'suave' : 'claro'} pequeno icone="camera" onPress={() => setAberta(true)} />}
      <FolhaFoto aberta={aberta} fechar={() => setAberta(false)} titulo={nome} frontal={tipo === 'selfie'} onFoto={enviar} />
    </Cartao>
  )
}
