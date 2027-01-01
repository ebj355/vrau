import { useEffect, useRef, useState } from 'react'
import { enviarArquivo } from '../lib/arquivos'
import { useAcao } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import { aviso } from '../ui/Avisos'
import { Botao, LogoEmpresa } from '../ui/Basicos'
import { Janela } from '../ui/Janela'
import { usePortal } from './contexto'

const LADO = 400
/** Recorta em quadrado e reduz no próprio navegador antes de enviar. */
export function TrocarLogo() {
  const { empresa } = usePortal(), [img, setImg] = useState<HTMLImageElement | null>(null)
  const abrir = (f: File | undefined) => {
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return aviso('Use uma imagem JPG, PNG ou WebP.', 'erro')
    const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { setImg(i); URL.revokeObjectURL(u) }; i.onerror = () => { aviso('Não foi possível abrir esta imagem.', 'erro'); URL.revokeObjectURL(u) }; i.src = u
  }
  return <div className="cartao troca-logo"><LogoEmpresa nome={empresa.nome_fantasia} path={empresa.logo_path} t={72} /><div><strong>{empresa.logo_path ? 'Este é o logo que aparece no app' : 'Sua empresa ainda não tem logo'}</strong><p className="ap">JPG, PNG ou WebP. Você ajusta o recorte antes de salvar.</p></div><label className="bt claro">Escolher imagem<input className="oculto" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { abrir(e.target.files?.[0]); e.target.value = '' }} /></label>{img && <Recorte img={img} fechar={() => setImg(null)} />}</div>
}
function Recorte({ img, fechar }: { img: HTMLImageElement; fechar: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null), [z, setZ] = useState(1), [d, setD] = useState({ x: 0, y: 0 }), pega = useRef<{ x: number; y: number } | null>(null), { usuario } = useSessao(), { empresa } = usePortal()
  const e = (LADO / Math.min(img.width, img.height)) * z, lim = (v: number, t: number) => Math.max(-(t * e - LADO) / 2, Math.min((t * e - LADO) / 2, v)), x = lim(d.x, img.width), y = lim(d.y, img.height)
  useEffect(() => { const c = tela.current?.getContext('2d'); if (!c) return; c.fillStyle = '#fff'; c.fillRect(0, 0, LADO, LADO); c.imageSmoothingQuality = 'high'; c.drawImage(img, (LADO - img.width * e) / 2 + x, (LADO - img.height * e) / 2 + y, img.width * e, img.height * e) }, [img, e, x, y])
  const salvar = useAcao(async () => { const b = await new Promise<Blob | null>((r) => tela.current!.toBlob(r, 'image/webp', 0.9)); if (!b) throw new Error('imagem'); const logo_path = await enviarArquivo('publico', usuario!, b); await rpc('emp_salvar', { p_empresa: empresa.id, p: { logo_path } }) }, { ok: 'Logo atualizado.', depois: fechar })
  return <Janela titulo="Ajustar logo" fechar={fechar} rodape={<><Botao tipo="claro" onClick={fechar}>Voltar</Botao><Botao ocupado={salvar.isPending} onClick={() => salvar.mutate()}>Salvar logo</Botao></>}><div className="recorte"><canvas ref={tela} width={LADO} height={LADO} aria-label="Prévia do recorte" onPointerDown={(p) => { pega.current = { x: p.clientX - x, y: p.clientY - y }; p.currentTarget.setPointerCapture(p.pointerId) }} onPointerMove={(p) => { if (pega.current) setD({ x: p.clientX - pega.current.x, y: p.clientY - pega.current.y }) }} onPointerUp={() => { pega.current = null }} /><label>Aproximar<input type="range" min={1} max={4} step={0.05} value={z} onChange={(p) => setZ(Number(p.target.value))} /></label><p className="ap">Arraste a imagem para posicionar.</p></div></Janela>
}
