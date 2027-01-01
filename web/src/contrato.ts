// Vrau · contrato entre o banco, o app e o site. Este arquivo é a fonte: `node compartilhado/copiar.mjs` leva para app/ e web/.
// Valores em centavos (inteiros). Datas em ISO. Regras de verdade ficam no banco; aqui só há tipos e formatação.
export type Lado = 'T' | 'E'
export type Periodo = 'manha' | 'tarde' | 'noite'
export type SituacaoTurno = 'pedido' | 'convite' | 'confirmado' | 'em_turno' | 'em_analise' | 'concluido' | 'resolvido' | 'recusado' | 'cancelado_trabalhador' | 'cancelado_empresa' | 'falta' | 'expirado'
export type Papel = 'dono' | 'gerente' | 'financeiro'
export type SituacaoDoc = 'em_analise' | 'aprovado' | 'recusado'
export interface Categoria { id: string; nome: string; imagem: string; cor1: string; cor2: string; ativa: boolean; idade_min: number; exige_docs: string[]; ordem: number }
export interface Caso { lado: Lado; id: string; grupo: string; titulo: string; sugerido: number; grave: boolean; orientacao: string; ordem: number }
export interface Config { taxa_pct: number; taxa_pro_pct: number; adicional_pro: number; pro_min_turnos: number; pro_min_nota: number; pro_dias_sem_falta: number; valor_hora_min: number; limite_turnos_mes: number; horas_cancel_tardio: number; minutos_falta: number; duracao_max_min: number; raio_checkin_m: number; horas_confirmar: number; banner_pequeno_dia: number; banner_grande_dia: number; pagamentos_modo: 'desligado' | 'simulado' | 'real'; ambiente: 'producao' | 'local'; categorias: Categoria[]; casos: Caso[] }
export interface Documento { id: string; tipo: string; situacao: SituacaoDoc; motivo: string; enviado_em: string; path?: string }
export interface Trabalhador { id: string; nome: string; cpf: string; nascimento: string; telefone: string; foto_path: string | null; resumo: string; cursos: string; experiencias: string; chave_pix: string; base_endereco: string; base_lat: number | null; base_lng: number | null; raio_km: number; so_meus_horarios: boolean; contato_nome: string; contato_fone: string; notif: { vagas: boolean; favoritas: boolean; lembretes: boolean; ofertas: boolean }; situacao: 'incompleto' | 'em_analise' | 'aprovado' | 'recusado' | 'bloqueado'; motivo: string; nota: number | null; avaliacoes: number; turnos: number; documentos: Documento[] }
export interface EmpresaResumo { id: string; nome: string; papel: Papel; loja_id: string | null; situacao: 'em_analise' | 'aprovada' | 'recusada' | 'bloqueada'; motivo: string; logo_path: string | null }
export interface Sessao { usuario_id: string; email: string; admin: boolean; trabalhador: Trabalhador | null; empresas: EmpresaResumo[]; nao_lidas: number }
export interface Vaga { id: string; categoria_id: string; categoria: string; empresa_id: string; empresa: string; segmento: string; logo_path: string | null; empresa_nota: number | null; empresa_avaliacoes: number; loja_id: string; loja: string; endereco: string; bairro: string; cidade: string; lat: number; lng: number; dist_km: number | null; inicio: string; fim: string; periodo: Periodo; intervalo_min: number; valor: number; taxa_pct: number; taxa: number; liquido: number; liquido_hora: number; total: number; ocupadas: number; requisitos: string; equipamentos: string; pede_curriculo: boolean; modo: 'analise' | 'imediata'; situacao: 'aberta' | 'pausada' | 'cancelada'; banner: 'pequeno' | 'grande' | null; banner_id: string | null; banner_titulo: string | null; favorita: boolean; ja_trabalhou: boolean; pro: boolean; so_pro: boolean; adicional: number }
export interface VagaDetalhe extends Vaga { impedimento: string | null; usados_mes: number; exige_docs: string[]; idade_min: number; meu_turno: { id: string; situacao: SituacaoTurno } | null }
export interface VagaEmpresa extends Vaga { pedidos: number; criada_em: string; banner_situacao: 'em_analise' | 'aprovado' | 'recusado' | null; aba: 'aberta' | 'preenchida' | 'encerrada' }
export interface TrabPublico { id: string; nome: string; foto_path: string | null; resumo: string; cursos: string; experiencias: string; nota: number | null; avaliacoes: number; turnos: number; faltas: number; no_mes: number; limite_mes: number; favorito: boolean; favoritou_empresa: boolean; pro: boolean }
export interface StatusPro { pro: boolean; turnos: number; min_turnos: number; nota: number | null; min_nota: number; falta_recente: boolean; problema_recente: boolean; dias_sem_falta: number; taxa_pct: number; taxa_pro_pct: number }
export interface ProPerto { id: string; nome: string; foto_path: string | null; nota: number | null; avaliacoes: number; turnos: number }
export interface Repasse { bruto: number; taxa: number; liquido: number; situacao: 'pendente' | 'pago' | 'falhou'; modo: string; pago_em: string | null }
/** `situacao` aqui é a do turno, não a da vaga. `cod_trab` só vem para o trabalhador. */
export interface Turno extends Omit<Vaga, 'situacao'> { vaga_id: string; situacao: SituacaoTurno; recado: string; chegada_em: string | null; chegada_dist_m: number | null; inicio_em: string | null; saida_em: string | null; concluido_em: string | null; cancel_motivo: string; cancel_tardio: boolean; criado_em: string; cod_trab: string | null; cod_emp: string | null; repasse: Repasse | null; ocorrencia: 'aberta' | 'resolvida' | null; minha_nota: number | null; nota_recebida: { estrelas: number; comentario: string } | null; mensagens_novas: number }
export interface TurnoEmpresa extends Turno { trabalhador: TrabPublico }
export interface Ocorrencia { id: string; aberta_por: Lado; caso: string; titulo: string; grave: boolean; orientacao: string; situacao: 'aberta' | 'resolvida'; acordo: boolean; pct: number | null; decisao: string; prazo: string; criado_em: string; resolvida_em: string | null; sugerido: number; meu_relato: string; outro_respondeu: boolean; valor: number; adicional: number; liquido: number; travado: boolean; situacao_turno: SituacaoTurno }
export interface Chamado { id: string; tipo: 'ajuda' | 'denuncia'; texto: string; resposta: string; resolveu: boolean | null; criado_em: string; respondido_em: string | null }
export interface Notificacao { id: number; tipo: string; titulo: string; texto: string; destino: string; destino_id: string; lida: boolean; criado_em: string }
export interface Conversa { aberta: boolean; mensagens: { id: number; minha: boolean; texto: string; criado_em: string; lida: boolean }[] }

export const ROTULO_TURNO: Record<SituacaoTurno, string> = { pedido: 'Aguardando aprovação', convite: 'Convite da empresa', confirmado: 'Confirmado', em_turno: 'Em turno', em_analise: 'Em análise', concluido: 'Concluído', resolvido: 'Resolvido', recusado: 'Não aprovado', cancelado_trabalhador: 'Cancelado pelo profissional', cancelado_empresa: 'Cancelado pela empresa', falta: 'Falta', expirado: 'Expirado' }
export const ROTULO_PERIODO: Record<Periodo, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' }
export const ROTULO_DOC: Record<string, string> = { identidade: 'Documento com foto (RG ou CNH)', selfie: 'Selfie', cnh: 'CNH categoria A', curso_motofrete: 'Certificado do curso de motofrete', documento_responsavel: 'Documento do responsável', cartao_cnpj: 'Cartão CNPJ' }

const FUSO = 'America/Sao_Paulo'
const partes = (iso: string) => { const o: Record<string, string> = {}; for (const p of new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso))) o[p.type] = p.value; return o }
/** R$ 1.234,56 sem depender do Intl do aparelho */
export function reais(centavos: number): string { const n = Math.abs(Math.round(centavos)); const int = String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return `${centavos < 0 ? '− ' : ''}R$ ${int},${String(n % 100).padStart(2, '0')}` }
/** Sáb 02/01 */
export function dia(iso: string): string { const p = partes(iso); const s = p.weekday.replace('.', ''); return `${s[0].toUpperCase()}${s.slice(1, 3)} ${p.day}/${p.month}` }
/** 08h ou 08h30 */
export function hora(iso: string): string { const p = partes(iso); return `${p.hour}h${p.minute === '00' ? '' : p.minute}` }
export const horario = (v: { inicio: string; fim: string }) => `${hora(v.inicio)}–${hora(v.fim)}`
export const quando = (v: { inicio: string; fim: string }) => `${dia(v.inicio)}, ${horario(v)}`
export function km(n: number | null | undefined): string { return n == null ? '' : n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(1).replace('.', ',')} km` }
export const nota = (n: number | null | undefined) => (n == null ? 'Novo' : n.toFixed(1).replace('.', ','))
export const primeiroNome = (n: string) => n.trim().split(/\s+/)[0]
export const iniciais = (n: string) => n.trim().split(/\s+/).filter((_, i, a) => i === 0 || i === a.length - 1).map((x) => x[0]?.toUpperCase()).join('')
/** Data de hoje (ou daqui a N dias) em São Paulo: 2027-01-02 */
export function diaISO(mais = 0): string { const p = partes(new Date(Date.now() + mais * 864e5).toISOString()); return `${p.year}-${p.month}-${p.day}` }
/** Traduz erros do servidor e de rede para uma frase útil */
export function mensagemDeErro(e: unknown): string {
  const x = e as { message?: string; code?: string; status?: number } | null; const m = x?.message ?? ''
  if (x?.code === 'P0001') return m
  if (/fetch|network|timed? ?out|abort/i.test(m)) return 'Sem conexão. Confira sua internet e tente de novo.'
  if (/expired or is invalid|otp/i.test(m)) return 'Código incorreto ou vencido. Peça outro código.'
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.'
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde um minuto.'
  if (/jwt|not authenticated|permission denied/i.test(m)) return 'Sua sessão terminou. Entre de novo.'
  return 'Não foi possível concluir. Tente de novo em instantes.'
}
