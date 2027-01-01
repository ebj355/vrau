// Mapa no celular: página local dentro de uma WebView, sem navegar para lugar nenhum.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Linking, StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'
import { API_URL, SITE_URL } from '@/lib/ambiente'
import { jsonSeguro, lerMensagem, paginaDoMapa, type DadosMapa, type MensagemMapa } from '@/lib/mapaHtml'

export interface PropsMapa { dados: DadosMapa; onMensagem?: (m: MensagemMapa) => void }
// O servidor dos ladrilhos exige saber quem está pedindo (Referer): por isso o baseUrl.
const ORIGEM = `${SITE_URL || API_URL}/`

export function Mapa({ dados, onMensagem }: PropsMapa) {
  const ref = useRef<WebView<object>>(null), [pronto, setPronto] = useState(0), html = useMemo(paginaDoMapa, []), json = jsonSeguro(dados)
  useEffect(() => { if (pronto) ref.current?.injectJavaScript(`window.vrau(${json});true;`) }, [pronto, json])
  return (
    <WebView<object> ref={ref} source={{ html, baseUrl: ORIGEM }} style={e.mapa} originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false} allowFileAccess={false} geolocationEnabled={false} setSupportMultipleWindows={false}
      onMessage={(ev) => { const m = lerMensagem(ev.nativeEvent.data); if (m?.tipo === 'pronto') setPronto((n) => n + 1); if (m) onMensagem?.(m) }}
      onShouldStartLoadWithRequest={(r) => { if (r.url === ORIGEM || r.url.startsWith('about:') || r.url.startsWith('data:')) return true; if (/^https:/.test(r.url)) void Linking.openURL(r.url); return false }}
      onRenderProcessGone={() => ref.current?.reload()} overScrollMode="never" bounces={false} textZoom={100} accessibilityLabel="Mapa" />
  )
}
const e = StyleSheet.create({ mapa: { flex: 1, backgroundColor: '#E6EBE6' } })
