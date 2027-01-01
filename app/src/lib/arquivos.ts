// Fotos: escolher ou fotografar, reduzir (o que também apaga a localização gravada na foto) e enviar.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Platform } from 'react-native'
import { supabase } from './api'

export interface Foto { uri: string }
class ErroFoto extends Error { code = 'P0001' }

export async function escolherFoto(origem: 'camera' | 'galeria', o: { frontal?: boolean; quadrada?: boolean; lado?: number } = {}): Promise<Foto | null> {
  if (origem === 'camera') {
    const p = await ImagePicker.requestCameraPermissionsAsync()
    if (!p.granted) throw new ErroFoto(p.canAskAgain ? 'Permita a câmera para tirar a foto, ou escolha uma da galeria.' : 'A câmera está bloqueada. Libere nas configurações do celular ou escolha uma foto da galeria.')
  }
  const opcoes: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: o.quadrada ?? false, aspect: [1, 1] }
  const r = origem === 'camera'
    ? await ImagePicker.launchCameraAsync({ ...opcoes, cameraType: o.frontal ? ImagePicker.CameraType.front : ImagePicker.CameraType.back })
    : await ImagePicker.launchImageLibraryAsync(opcoes)
  if (r.canceled || !r.assets[0]) return null
  const a = r.assets[0], max = o.lado ?? 1800
  try {
    const m = ImageManipulator.manipulate(a.uri)
    if (Math.max(a.width, a.height) > max) m.resize(a.width >= a.height ? { width: max } : { height: max })
    const pronta = await (await m.renderAsync()).saveAsync({ compress: 0.82, format: SaveFormat.JPEG })
    return { uri: pronta.uri }
  } catch { throw new ErroFoto('Não conseguimos abrir essa foto. Tente outra.') }
}

/** Envia a foto para a pasta da pessoa e devolve o caminho. */
export async function enviarFoto(balde: 'documentos' | 'publico', usuario: string, nome: string, foto: Foto): Promise<string> {
  const dados = Platform.OS === 'web' ? await (await fetch(foto.uri)).arrayBuffer() : await new File(foto.uri).arrayBuffer()
  const path = `${usuario}/${nome}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage.from(balde).upload(path, dados, { contentType: 'image/jpeg' })
  if (error) throw error
  return path
}

/** Salva um texto em arquivo e abre o compartilhamento do celular (no navegador, baixa). */
export async function entregarArquivo(nome: string, texto: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = nome; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    return
  }
  const f = new File(Paths.cache, nome)
  if (f.exists) f.delete()
  f.create(); f.write(texto)
  try { await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Guardar meus dados' }) } finally { if (f.exists) f.delete() }
}
