import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em desenvolvimento, as chamadas de API vão para o servidor local (npm start em servidor-local).
const local = process.env.VRAU_LOCAL ?? 'http://localhost:8787'
const alvo = { target: local, changeOrigin: true }

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/auth/v1': alvo, '/rest/v1': alvo, '/storage/v1': alvo } },
  build: { target: 'es2022', assetsInlineLimit: 0, sourcemap: false, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ }, { name: 'dados', test: /node_modules[\\/]@(supabase|tanstack)[\\/]/ }] } } } },
})
