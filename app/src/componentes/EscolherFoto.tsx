import { Image } from 'expo-image'
import { useState } from 'react'
import { View } from 'react-native'
import { escolherFoto, type Foto } from '@/lib/arquivos'
import { cor } from '@/tema'
import { Botao, Link } from './Botao'
import { Folha } from './Folha'

interface Opcoes { frontal?: boolean; quadrada?: boolean; lado?: number }
/** Folha "Tirar foto / Galeria". Usada em documentos, perfil e ocorrência. */
export function FolhaFoto({ aberta, fechar, titulo, onFoto, ...o }: Opcoes & { aberta: boolean; fechar: () => void; titulo: string; onFoto: (f: Foto) => unknown }) {
  const pegar = (de: 'camera' | 'galeria') => async () => { const f = await escolherFoto(de, o); if (!f) return; await onFoto(f); fechar() }
  return <Folha aberta={aberta} fechar={fechar} titulo={titulo}><Botao titulo="Tirar foto" icone="camera" onPress={pegar('camera')} /><Botao titulo="Escolher da galeria" tipo="claro" icone="imagem" onPress={pegar('galeria')} /></Folha>
}

export function AnexarFoto({ foto, onFoto }: { foto: Foto | null; onFoto: (f: Foto | null) => void }) {
  const [aberta, setAberta] = useState(false)
  return (
    <View>
      {foto ? <View style={{ gap: 4 }}><Image source={foto.uri} style={{ height: 170, borderRadius: 14, backgroundColor: cor.linha }} contentFit="cover" accessibilityLabel="Foto anexada" /><Link titulo="Tirar anexo" cor={cor.erro} onPress={() => onFoto(null)} /></View> : <Botao titulo="Anexar foto (opcional)" tipo="claro" icone="camera" onPress={() => setAberta(true)} />}
      <FolhaFoto aberta={aberta} fechar={() => setAberta(false)} titulo="Anexar foto" onFoto={onFoto} />
    </View>
  )
}
