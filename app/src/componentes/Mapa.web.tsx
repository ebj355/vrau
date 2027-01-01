// Mapa no navegador: a mesma página dentro de um quadro isolado (sandbox).
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { lerMensagem, paginaDoMapa, type DadosMapa, type MensagemMapa } from '@/lib/mapaHtml'

export interface PropsMapa { dados: DadosMapa; onMensagem?: (m: MensagemMapa) => void }

export function Mapa({ dados, onMensagem }: PropsMapa) {
  const ref = useRef<HTMLIFrameElement | null>(null), aviso = useRef(onMensagem), [pronto, setPronto] = useState(0), html = useMemo(paginaDoMapa, []), json = JSON.stringify(dados)
  useEffect(() => { aviso.current = onMensagem })
  useEffect(() => {
    const ouvir = (ev: MessageEvent) => {
      if (ev.source !== ref.current?.contentWindow) return
      const m = lerMensagem(ev.data)
      if (m?.tipo === 'pronto') setPronto((n) => n + 1)
      if (m) aviso.current?.(m)
    }
    window.addEventListener('message', ouvir)
    return () => window.removeEventListener('message', ouvir)
  }, [])
  useEffect(() => { if (pronto) ref.current?.contentWindow?.postMessage({ vrau: JSON.parse(json) }, '*') }, [pronto, json])
  return createElement('iframe', { ref, srcDoc: html, sandbox: 'allow-scripts allow-popups', title: 'Mapa', style: { border: 0, width: '100%', height: '100%', display: 'block', background: '#E6EBE6' } })
}
