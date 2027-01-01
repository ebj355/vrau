import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/figtree'
import './estilos/base.css'
import './estilos/pecas.css'
import { App } from './App'
import { Avisos } from './ui/Avisos'
import { ProvedorSessao } from './lib/sessao'

// Mensagem do banco (P0001) não muda com nova tentativa; falha de rede, sim.
const definitivo = (e: unknown) => ['P0001', '42501', 'PGRST301'].includes((e as { code?: string })?.code ?? '')
const consultas = new QueryClient({ defaultOptions: { queries: { staleTime: 4000, retry: (n, e) => !definitivo(e) && n < 2 } } })

createRoot(document.getElementById('raiz')!).render(
  <StrictMode><QueryClientProvider client={consultas}><BrowserRouter><ProvedorSessao><App /><Avisos /></ProvedorSessao></BrowserRouter></QueryClientProvider></StrictMode>)
