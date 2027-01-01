// Embute o Leaflet (mapa) no app, sem depender de internet para carregar a biblioteca.
import { readFileSync, writeFileSync } from 'node:fs'
const ler = (f) => readFileSync(new URL(`../node_modules/leaflet/dist/${f}`, import.meta.url), 'utf8')
const js = ler('leaflet.js').replace(/\/\/# sourceMappingURL.*$/m, '').replace(/<\/script/gi, '<\\/script')
const css = ler('leaflet.css').replace(/url\([^)]*\)/g, 'none')
writeFileSync(new URL('../src/lib/leaflet.gerado.ts', import.meta.url), `// Gerado por ferramentas/empacotar-leaflet.mjs. Leaflet 1.9.4, licença BSD-2.\nexport const LEAFLET_JS: string = ${JSON.stringify(js)}\nexport const LEAFLET_CSS: string = ${JSON.stringify(css)}\n`)
console.log('Leaflet embutido.')
