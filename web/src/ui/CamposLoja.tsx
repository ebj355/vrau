import { lazy, Suspense, useState } from 'react'
import { buscarCEP } from '../lib/lugares'
import { mascaraCEP, so } from '../lib/formato'
import { Campo } from './Campos'
import { Esqueleto } from './Basicos'
const Mapa = lazy(() => import('./Mapa'))

export interface DadosLoja { id?: string; nome: string; cep: string; endereco: string; bairro: string; cidade: string; uf: string; responsavel: string; lat: number | null; lng: number | null; ativa?: boolean }
export const lojaVazia: DadosLoja = { nome: '', cep: '', endereco: '', bairro: '', cidade: '', uf: '', responsavel: '', lat: null, lng: null }
export const faltaNaLoja = (l: DadosLoja) => !l.nome.trim() ? 'Informe o nome da loja.' : !l.endereco.trim() ? 'Informe o endereço da loja.' : !l.cidade.trim() || l.uf.trim().length !== 2 ? 'Informe a cidade e o estado (UF).' : l.lat === null ? 'Marque a loja no mapa.' : ''

export function CamposLoja({ v, muda }: { v: DadosLoja; muda: (m: Partial<DadosLoja>) => void }) {
  const [dica, setDica] = useState('Preenche o endereço sozinho.')
  const cep = async (t: string) => {
    muda({ cep: mascaraCEP(t) }); if (so(t).length !== 8) return
    setDica('Procurando o CEP...')
    try { const e = await buscarCEP(t); if (!e) return setDica('CEP não encontrado. Preencha o endereço abaixo.'); muda({ endereco: e.endereco, bairro: e.bairro, cidade: e.cidade, uf: e.uf }); setDica('Endereço encontrado. Complete com o número.') }
    catch { setDica('A busca de CEP está fora do ar. Preencha o endereço abaixo.') }
  }
  return (
    <div className="pilha">
      <div className="g2"><Campo rotulo="Nome da loja" value={v.nome} maxLength={60} placeholder="Ex.: Loja Centro" onChange={(e) => muda({ nome: e.target.value })} /><Campo rotulo="Quem é responsável por ela" value={v.responsavel} maxLength={60} onChange={(e) => muda({ responsavel: e.target.value })} /></div>
      <div className="g2 estreito"><Campo rotulo="CEP" inputMode="numeric" autoComplete="postal-code" value={mascaraCEP(v.cep)} onChange={(e) => void cep(e.target.value)} dica={<span role="status">{dica}</span>} /><Campo rotulo="Endereço com número" value={v.endereco} maxLength={160} placeholder="Rua, número" onChange={(e) => muda({ endereco: e.target.value })} /></div>
      <div className="g3 uf"><Campo rotulo="Bairro" value={v.bairro} maxLength={60} onChange={(e) => muda({ bairro: e.target.value })} /><Campo rotulo="Cidade" value={v.cidade} maxLength={60} onChange={(e) => muda({ cidade: e.target.value })} /><Campo rotulo="UF" value={v.uf} maxLength={2} onChange={(e) => muda({ uf: e.target.value.toUpperCase() })} /></div>
      <div className="campo"><label>Posição no mapa</label><small>O profissional avisa a chegada perto deste ponto. Marque a porta de entrada.</small></div>
      <Suspense fallback={<Esqueleto linhas={1} alto={300} />}><Mapa ponto={v.lat !== null && v.lng !== null ? { lat: v.lat, lng: v.lng } : null} muda={(p) => muda(p)} endereco={[v.endereco, v.bairro, v.cidade, v.uf].filter(Boolean).join(', ')} /></Suspense>
    </div>)
}
