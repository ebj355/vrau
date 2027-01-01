// Gera o app na nuvem do Expo. Sem opção: APK de teste. Com --loja: arquivo AAB da Play Store. Com --conferir: só valida o .env.
import { execSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { parseEnv } from 'node:util'

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), env = path.join(raiz, '.env')
const loja = process.argv.includes('--loja'), perfil = loja ? 'production' : 'preview', TEMP = '.env.envio.local'
const parar = (...t) => { console.error('\n' + t.join('\n')); process.exit(1) }
const PREENCHER = 'Abra o arquivo app\\.env no Bloco de Notas e preencha. O passo a passo está em "O QUE FAZER.md".'

if (!existsSync(env)) { copyFileSync(path.join(raiz, '.env.example'), env); parar('Criei o arquivo app\\.env, que ainda está vazio.', PREENCHER) }
const v = parseEnv(readFileSync(env, 'utf8').replace(/^\uFEFF/, '')), url = v.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '', chave = v.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? ''
if (!url || !chave) parar('Falta o endereço ou a chave pública do Supabase.', PREENCHER)
if (!/^https:\/\/[^/\s]+\/?$/.test(url)) parar('O endereço do Supabase deve ser como https://abc.supabase.co, sem nada depois.')
let papel = ''
try { papel = JSON.parse(Buffer.from(chave.split('.')[1] ?? '', 'base64url').toString()).role } catch { /* chave no formato novo */ }
if (chave.startsWith('sb_secret_') || papel === 'service_role') parar('Essa é a chave SECRETA. Ela daria acesso total ao banco a quem baixasse o app.', 'Troque pela chave pública (anon ou publishable).')
if (papel !== 'anon' && !chave.startsWith('sb_publishable_')) parar('A chave do Supabase não parece certa. Copie de novo a chave pública (anon ou publishable).')
if (!v.EXPO_PUBLIC_SITE_URL) { const t = 'Falta EXPO_PUBLIC_SITE_URL: os links de termos e privacidade não vão abrir.'; if (loja) parar(t); console.log('Aviso: ' + t) }
console.log('Configuração conferida.')
if (process.argv.includes('--conferir')) process.exit(0)

// EAS_NO_VCS: funciona mesmo sem o Git instalado
const rodar = (c) => execSync(c, { cwd: raiz, stdio: 'inherit', env: { ...process.env, EAS_NO_VCS: '1' } })
const eas = (c) => rodar(`npx --yes eas-cli@latest ${c}`)
try {
  if (!existsSync(path.join(raiz, 'node_modules', 'expo'))) { console.log('\nInstalando as peças do app (só na primeira vez)...'); rodar('npm ci --no-audit --no-fund') }
  try { eas('whoami') } catch { console.log('\nEntre com a sua conta do expo.dev:'); eas('login') }
  if (!JSON.parse(readFileSync(path.join(raiz, 'app.json'), 'utf8')).expo.extra?.eas?.projectId) eas('init')
  writeFileSync(path.join(raiz, TEMP), Object.entries(v).filter(([k, x]) => k.startsWith('EXPO_PUBLIC_') && x.trim()).map(([k, x]) => `${k}=${JSON.stringify(x.trim())}`).join('\n') + '\n')
  eas(`env:push ${perfil} --path ${TEMP} --force`)
  eas(`build -p android --profile ${perfil}`)
  console.log(loja ? '\nPronto. Baixe o arquivo AAB pelo link acima e envie na Play Console.' : '\nPronto. Abra o link acima no celular Android para instalar.')
} catch { rmSync(path.join(raiz, TEMP), { force: true }); parar('Parou no passo acima. A mensagem do Expo, logo antes desta, diz o motivo.') }
rmSync(path.join(raiz, TEMP), { force: true })
