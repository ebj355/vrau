import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, MapPin, Search } from 'lucide-react'
import { mensagemDeErro } from '../contrato'
import { buscarNoMapa } from '../lib/lugares'
import { Alerta, Botao } from './Basicos'

export interface Ponto { lat: number; lng: number }
const pino = L.divIcon({ className: 'pino', iconSize: [36, 44], iconAnchor: [18, 42], html: '<svg viewBox="0 0 36 44" width="36" height="44"><path d="M18 43C8 30 2 24 2 16a16 16 0 0 1 32 0c0 8-6 14-16 27z" fill="#0A6B4A" stroke="#fff" stroke-width="2"/><circle cx="18" cy="16" r="6" fill="#FFB020"/></svg>' })

/** Mapa para marcar a loja: clicar, arrastar, buscar o endereço, usar a posição atual ou digitar as coordenadas. */
export default function Mapa({ ponto, muda, endereco }: { ponto: Ponto | null; muda: (p: Ponto) => void; endereco?: string }) {
  const caixa = useRef<HTMLDivElement>(null), mapa = useRef<L.Map | null>(null), marca = useRef<L.Marker | null>(null), mudaRef = useRef(muda)
  const [semMapa, setSemMapa] = useState(false), [recado, setRecado] = useState(''), [busca, setBusca] = useState(false)
  useEffect(() => { mudaRef.current = muda })
  useEffect(() => {
    if (!caixa.current) return
    const m = L.map(caixa.current, { scrollWheelZoom: false }).setView(ponto ? [ponto.lat, ponto.lng] : [-23.5505, -46.6333], ponto ? 16 : 11)
    let falhas = 0
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).on('tileerror', () => { if (++falhas > 2) setSemMapa(true) }).on('tileload', () => setSemMapa(false)).addTo(m)
    m.on('click', (e: L.LeafletMouseEvent) => mudaRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
    mapa.current = m
    const r = new ResizeObserver(() => m.invalidateSize()); r.observe(caixa.current)
    return () => { r.disconnect(); m.remove(); mapa.current = null; marca.current = null }
    // o mapa nasce uma vez; o ponto é acompanhado no próximo efeito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const m = mapa.current; if (!m || !ponto) return
    if (!marca.current) { marca.current = L.marker([ponto.lat, ponto.lng], { icon: pino, draggable: true, title: 'Posição da loja', alt: 'Posição da loja' }).addTo(m); marca.current.on('dragend', () => { const p = marca.current!.getLatLng(); mudaRef.current({ lat: p.lat, lng: p.lng }) }) }
    marca.current.setLatLng([ponto.lat, ponto.lng])
    if (!m.getBounds().pad(-0.15).contains([ponto.lat, ponto.lng])) m.setView([ponto.lat, ponto.lng], Math.max(16, m.getZoom()))
  }, [ponto])

  const procurar = async () => {
    if (!endereco?.trim()) return setRecado('Preencha o endereço antes de procurar.')
    setBusca(true); setRecado('')
    try { const p = await buscarNoMapa(endereco); if (p) { muda(p); mapa.current?.setView([p.lat, p.lng], 17); setRecado('Encontramos um ponto. Confira e arraste o marcador até a porta da loja, se precisar.') } else setRecado('Não encontramos este endereço. Toque no mapa para marcar a loja.') }
    catch { setRecado('A busca de endereço está fora do ar. Toque no mapa ou digite as coordenadas.') } finally { setBusca(false) }
  }
  const aqui = () => {
    if (!navigator.geolocation) return setRecado('Este navegador não informa a localização.')
    navigator.geolocation.getCurrentPosition((g) => { const p = { lat: g.coords.latitude, lng: g.coords.longitude }; muda(p); mapa.current?.setView([p.lat, p.lng], 17); setRecado('') },
      (e) => setRecado(e.code === 1 ? 'Permita a localização no navegador ou toque no mapa.' : mensagemDeErro(e)), { timeout: 8000 })
  }
  return (
    <div className="mapa">
      <div className="chips">
        {endereco !== undefined && <Botao tipo="claro" pequeno ocupado={busca} icone={<Search size={16} aria-hidden />} onClick={() => void procurar()}>Achar pelo endereço</Botao>}
        <Botao tipo="claro" pequeno icone={<LocateFixed size={16} aria-hidden />} onClick={aqui}>Estou na loja</Botao>
      </div>
      <div className="tela" ref={caixa} role="application" aria-label="Mapa para marcar a loja" />
      {semMapa && <Alerta>As imagens do mapa não carregaram. Você ainda pode usar os botões acima ou digitar as coordenadas.</Alerta>}
      {recado && <p className="ap" role="status">{recado}</p>}
      <p className="posicao"><MapPin size={16} aria-hidden />{ponto ? `Loja marcada em ${ponto.lat.toFixed(5)}, ${ponto.lng.toFixed(5)}` : 'Toque no mapa para marcar a porta da loja.'}</p>
      <Coordenadas ponto={ponto} muda={(p) => { muda(p); mapa.current?.setView([p.lat, p.lng], 16) }} />
    </div>)
}
function Coordenadas({ ponto, muda }: { ponto: Ponto | null; muda: (p: Ponto) => void }) {
  const [t, setT] = useState('')
  const m = t.match(/(-?\d+[.,]\d+)[\s,;]+(-?\d+[.,]\d+)/), p = m && { lat: Number(m[1].replace(',', '.')), lng: Number(m[2].replace(',', '.')) }
  return <details><summary>Digitar latitude e longitude</summary><div className="junto"><input aria-label="Latitude e longitude" placeholder={ponto ? `${ponto.lat.toFixed(5)}, ${ponto.lng.toFixed(5)}` : '-23.66390, -46.53830'} value={t} onChange={(e) => setT(e.target.value)} /><Botao tipo="claro" disabled={!p} onClick={() => p && muda(p)}>Marcar</Botao></div></details>
}
