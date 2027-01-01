import * as Location from 'expo-location'
import { useState } from 'react'
import { Platform, View } from 'react-native'
import { useTrabalhador } from '@/lib/consultas'
import { enderecoDoPonto, lerPosicao, temPermissao, type Ponto } from '@/lib/localizacao'
import { cor } from '@/tema'
import { Cartao } from './Base'
import { Botao } from './Botao'
import { Campo, Deslizante } from './Campo'
import { Mapa } from './Mapa'
import { Apoio } from './Texto'

export interface Endereco { texto: string; ponto: Ponto | null; raio: number }
const CENTRO_SP: Ponto = { lat: -23.5505, lng: -46.6333 }

export function useEnderecoInicial(): Endereco { const t = useTrabalhador(); return { texto: t?.base_endereco ?? '', ponto: t?.base_lat != null && t.base_lng != null ? { lat: t.base_lat, lng: t.base_lng } : null, raio: t?.raio_km ?? 10 } }
export const paraSalvar = (e: Endereco) => ({ base_endereco: e.texto, raio_km: e.raio, ...(e.ponto ? { base_lat: e.ponto.lat, base_lng: e.ponto.lng } : {}) })

/** Endereço base: usa a posição atual ou o alfinete do mapa. */
export function FormEndereco({ valor, onMuda }: { valor: Endereco; onMuda: (e: Endereco) => void }) {
  const [centro, setCentro] = useState<Ponto>(valor.ponto ?? CENTRO_SP), [vez, setVez] = useState(0), nativo = Platform.OS !== 'web'
  const [mexeu, setMexeu] = useState(false)
  const ir = (p: Ponto, texto = valor.texto) => { setCentro(p); setVez((n) => n + 1); setMexeu(true); onMuda({ ...valor, texto, ponto: p }) }
  const minha = async () => { const p = await lerPosicao(true); ir(p, (await enderecoDoPonto(p)) ?? valor.texto) }
  const achar = async () => {
    const falha = Object.assign(new Error('Não achamos esse endereço. Mova o mapa até o ponto certo.'), { code: 'P0001' })
    if (!(await temPermissao()) && !(await Location.requestForegroundPermissionsAsync()).granted) throw falha
    const [r] = await Location.geocodeAsync(valor.texto).catch(() => []); if (!r) throw falha
    ir({ lat: r.latitude, lng: r.longitude })
  }
  return (
    <View style={{ gap: 14 }}>
      <Botao titulo="Usar minha posição agora" tipo="suave" icone="mira" onPress={minha} />
      <Apoio>Lemos sua posição uma vez, só para marcar o ponto. As empresas não veem seu endereço.</Apoio>
      <Campo rotulo="Endereço ou bairro" valor={valor.texto} onMuda={(texto) => onMuda({ ...valor, texto })} maxLength={160} placeholder="Ex.: Rua das Flores, 10, Centro" autoComplete="street-address" />
      {nativo && valor.texto.trim().length > 5 && <Botao titulo="Achar no mapa" tipo="claro" pequeno icone="busca" onPress={achar} />}
      <View style={{ height: 250, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: cor.linha }}>
        {/* o primeiro movimento é o próprio mapa abrindo: só conta depois que há um ponto ou a pessoa arrasta */}
        <Mapa dados={{ modo: 'escolher', centro, vez }} onMensagem={(m) => { if (m.tipo !== 'centro') return; const parado = Math.abs(m.lat - centro.lat) + Math.abs(m.lng - centro.lng) < 0.00005; if (parado && !mexeu) return; setMexeu(true); onMuda({ ...valor, ponto: { lat: m.lat, lng: m.lng } }) }} />
      </View>
      <Apoio>{valor.ponto ? 'Arraste o mapa para ajustar o alfinete.' : 'Arraste o mapa até o alfinete ficar no seu endereço.'}</Apoio>
      <Cartao><Deslizante rotulo="Buscar vagas em até" texto={`${valor.raio} km`} valor={valor.raio} min={1} max={50} onMuda={(raio) => onMuda({ ...valor, raio })} /></Cartao>
    </View>
  )
}
