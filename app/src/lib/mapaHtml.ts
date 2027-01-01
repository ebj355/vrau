// Página do mapa (Leaflet embutido). O app manda os dados como JSON; nada vira HTML, só texto.
import { TILES_CREDITO, TILES_URL } from './ambiente'
import { LEAFLET_CSS, LEAFLET_JS } from './leaflet.gerado'
import type { Ponto } from './localizacao'

export interface PontoMapa extends Ponto { id: string; texto: string }
export interface DadosMapa {
  /** vagas: pílulas com valor · escolher: alfinete fixo no centro · local: um endereço só */
  modo: 'vagas' | 'escolher' | 'local'
  centro: Ponto; eu?: Ponto | null; raio_km?: number; pontos?: PontoMapa[]; marcado?: string | null; margemBaixo?: number
  /** muda para reposicionar o mapa mesmo com o centro igual */
  vez?: number
}
export type MensagemMapa = { tipo: 'pronto' } | { tipo: 'ponto'; id: string } | { tipo: 'centro'; lat: number; lng: number } | { tipo: 'fundo' }

/** JSON seguro para ficar dentro de <script>. */
export const jsonSeguro = (x: unknown): string => JSON.stringify(x).replace(/[<>&\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))

export function lerMensagem(bruto: unknown): MensagemMapa | null {
  try {
    const m = (typeof bruto === 'string' ? JSON.parse(bruto) : null) as MensagemMapa | null
    if (m?.tipo === 'centro') return Number.isFinite(m.lat) && Number.isFinite(m.lng) ? m : null
    if (m?.tipo === 'ponto') return typeof m.id === 'string' ? m : null
    return m?.tipo === 'pronto' || m?.tipo === 'fundo' ? m : null
  } catch { return null }
}

const CSS = `html,body,#m{margin:0;height:100%;width:100%;background:#e6ebe6}body{-webkit-tap-highlight-color:transparent}
.leaflet-container{background:#e6ebe6 linear-gradient(#dde4de 1px,transparent 1px) 0 0/64px 64px;font:600 13px Figtree,Roboto,system-ui,sans-serif}
.leaflet-control-attribution{font-size:10.5px!important;color:#55645c;background:rgba(255,255,255,.85)!important;border-radius:6px 0 0 0}.leaflet-control-attribution a{color:#06573a}
.p{position:absolute;transform:translate(-50%,-50%);background:#10201a;color:#fff;font-weight:700;border-radius:99px;padding:8px 13px;white-space:nowrap;box-shadow:0 2px 8px rgba(16,32,26,.35);border:2px solid #fff;line-height:1}
.p.s{background:#0a6b4a;font-size:15px;padding:10px 16px}
.eu{width:18px;height:18px;border-radius:50%;background:#1d5fd0;border:3px solid #fff;box-shadow:0 0 0 8px rgba(29,95,208,.18),0 1px 5px rgba(0,0,0,.4);box-sizing:border-box}
.pin{position:absolute;left:50%;top:50%;transform:translate(-50%,-100%);z-index:900;pointer-events:none;filter:drop-shadow(0 4px 5px rgba(0,0,0,.35))}`
const PINO = '<svg width="44" height="54" viewBox="0 0 44 54"><path d="M22 53C22 53 41 34 41 20A19 19 0 0 0 3 20C3 34 22 53 22 53Z" fill="#0A6B4A" stroke="#fff" stroke-width="2.500"/><circle cx="22" cy="20" r="7" fill="#FFB020"/></svg>'

const JS = `var D=null,pil=[],fios=null,mapa=null,camada=null,falhas=0,certos=0,chave='';
function manda(o){var t=JSON.stringify(o);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(t);else parent.postMessage(t,'*')}
function icone(classe,texto){var d=document.createElement('div');d.className=classe;if(texto)d.textContent=texto;return L.divIcon({className:'',html:d,iconSize:[0,0]})}
function cria(){mapa=L.map('m',{zoomControl:false,attributionControl:true,tap:false}).setView([D.centro.lat,D.centro.lng],14);mapa.attributionControl.setPrefix(false);
 var t=L.tileLayer(CFG.tiles,{maxZoom:19,attribution:''}).addTo(mapa);var c=document.createElement('span');c.textContent=CFG.credito;mapa.attributionControl.addAttribution(c.innerHTML);
 t.on('tileload',function(){certos++});t.on('tileerror',function(){falhas++;if(falhas===4&&!certos)manda({tipo:'fundo'})});
 mapa.on('moveend',function(){if(D.modo==='escolher'){var c=mapa.getCenter();manda({tipo:'centro',lat:c.lat,lng:c.lng})}});mapa.on('zoomend',separa);fios=L.layerGroup().addTo(mapa);camada=L.layerGroup().addTo(mapa)}
/* Afasta pílulas que ficariam uma em cima da outra, com um fio até o ponto exato da loja; recalcula a cada zoom. */
function separa(){var q=pil.map(function(m){var e=m.getElement().firstChild,p=mapa.latLngToLayerPoint(m.getLatLng());return{e:e,x:p.x,y:p.y,x0:p.x,y0:p.y,w:e.offsetWidth+4,h:e.offsetHeight+4}});
 for(var k=0,mexe=1;k<90&&mexe;k++){mexe=0;for(var i=0;i<q.length;i++)for(var j=i+1;j<q.length;j++){var a=q[i],b=q[j],dx=(a.w+b.w)/2-Math.abs(a.x-b.x),dy=(a.h+b.h)/2-Math.abs(a.y-b.y);if(dx>0&&dy>0){mexe=1;if(dy<=dx){var s=(a.y<=b.y?-1:1)*(dy/2+.5);a.y+=s;b.y-=s}else{var t=(a.x<=b.x?-1:1)*(dx/2+.5);a.x+=t;b.x-=t}}}}
 fios.clearLayers();q.forEach(function(a){var o=mapa.layerPointToLatLng([a.x0,a.y0]);if(Math.abs(a.x-a.x0)+Math.abs(a.y-a.y0)>10){L.polyline([o,mapa.layerPointToLatLng([a.x,a.y])],{color:'#10201A',weight:1.5,opacity:.55,interactive:false}).addTo(fios);L.circleMarker(o,{radius:4,color:'#fff',weight:1.5,fillColor:'#10201A',fillOpacity:1,interactive:false}).addTo(fios)}a.e.style.marginLeft=(a.x-a.x0)+'px';a.e.style.marginTop=(a.y-a.y0)+'px'})}
function desenha(){camada.clearLayers();pil=[];var pt=[D.centro.lat,D.centro.lng];document.getElementById('alvo').style.display=D.modo==='escolher'?'block':'none';
 if(D.raio_km)L.circle(pt,{radius:D.raio_km*1000,color:'#0A6B4A',weight:2,fillColor:'#0A6B4A',fillOpacity:.07,interactive:false}).addTo(camada);
 if(D.eu)L.marker([D.eu.lat,D.eu.lng],{icon:L.divIcon({className:'eu',iconSize:[18,18]}),interactive:false,zIndexOffset:-100}).addTo(camada);
 if(D.modo==='local')L.marker(pt,{icon:L.divIcon({className:'',html:CFG.pino,iconSize:[44,54],iconAnchor:[22,54]}),interactive:false}).addTo(camada);
 (D.pontos||[]).forEach(function(p){var s=p.id===D.marcado;var m=L.marker([p.lat,p.lng],{icon:icone('p'+(s?' s':''),p.texto),zIndexOffset:s?1000:0,title:p.texto,keyboard:true}).on('click',function(){manda({tipo:'ponto',id:p.id})}).addTo(camada);pil.push(m)});setTimeout(separa,0);
 var k=[D.modo,D.centro.lat,D.centro.lng,D.raio_km,D.margemBaixo,D.vez].join();if(k===chave)return;chave=k;var o={paddingTopLeft:[14,84],paddingBottomRight:[14,(D.margemBaixo||0)+14],animate:false};
 if(D.modo==='local'&&D.eu)mapa.fitBounds([pt,[D.eu.lat,D.eu.lng]],Object.assign(o,{maxZoom:16,paddingTopLeft:[40,70],paddingBottomRight:[40,30]}));
 else if(D.modo==='vagas'&&D.raio_km)mapa.fitBounds(L.latLng(pt).toBounds(D.raio_km*2000),o);else mapa.setView(pt,D.modo==='escolher'?16:15,{animate:false})}
window.vrau=function(d){D=d;if(!mapa)cria();desenha()};
window.addEventListener('message',function(e){if(e.source===parent&&e.data&&e.data.vrau)window.vrau(e.data.vrau)});manda({tipo:'pronto'});`

export const paginaDoMapa = (): string => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>${LEAFLET_CSS}${CSS}</style></head><body><div id="m"></div><div id="alvo" class="pin" style="display:none">${PINO}</div><script>${LEAFLET_JS}</script><script>var CFG=${jsonSeguro({ tiles: TILES_URL, credito: TILES_CREDITO, pino: PINO })};${JS}</script></body></html>`
