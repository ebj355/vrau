// Formatos devolvidos pelas funções do portal (emp_*) e da equipe (adm_*).
import type { Categoria, Config, EmpresaResumo, Papel, SituacaoDoc, SituacaoTurno, TrabPublico, Trabalhador } from './contrato'

export interface Loja { id: string; nome: string; endereco: string; bairro: string; cidade: string; uf: string; cep: string; lat: number; lng: number; responsavel: string; ativa: boolean }
export interface Membro { id: string; email: string; nome: string; papel: Papel; loja_id: string | null; entrou: boolean }
export interface DocEmpresa { tipo: string; situacao: SituacaoDoc; motivo: string }
export interface Empresa {
  id: string; cnpj: string; razao_social: string; nome_fantasia: string; segmento: string; apresentacao: string; responsavel: string; telefone: string
  logo_path: string | null; situacao: EmpresaResumo['situacao']; motivo: string; recebendo: boolean; criado_em: string
  papel: Papel; minha_loja: string | null; nota: number | null; avaliacoes: number; lojas: Loja[]; membros: Membro[]; documentos: DocEmpresa[]
}
export interface Saldo { disponivel: number; reservado: number }
export interface PessoaEquipe extends TrabPublico { turnos_aqui: number; ultimo: string; funcoes: string[] | null }
export interface Movimento { id: number; tipo: string; descricao: string; disponivel: number; reservado: number; criado_em: string; turno_id: string | null; profissional: string | null; categoria: string | null; taxa: number | null; liquido: number | null }
export interface Deposito { id: string; valor: number; modo: Config['pagamentos_modo']; pix_copia_cola: string; criado_em: string }
export interface Financeiro extends Saldo { modo: Config['pagamentos_modo']; pago_profissionais: number; taxas: number; banners: number; adicionais: number; depositos_pendentes: Deposito[]; extrato: Movimento[] }
export interface Banner { id: string; vaga_id: string; tamanho: 'pequeno' | 'grande'; titulo: string; dias: number; valor: number; situacao: 'em_analise' | 'aprovado' | 'recusado'; motivo: string; inicio: string | null; fim: string | null; vistas: number; toques: number; criado_em: string; categoria: string; categoria_id: string; vaga_inicio: string; no_ar: boolean }
export interface AvaliacaoRecebida { id: string; nome: string; estrelas: number; tags: string[]; comentario: string; resposta: string; criado_em: string }
export interface Avaliacoes { nota: number | null; total: number; distribuicao: Record<string, number>; tags_boas: Record<string, number>; tags_ruins: Record<string, number>; recebidas: AvaliacaoRecebida[]; feitas: Omit<AvaliacaoRecebida, 'tags' | 'resposta'>[] }
export interface Semana { inicio: string; turnos: number; anterior: number }
export interface Desempenho {
  preenchidos: number; postos: number; ocupados: number; faltas: number; custo_medio: number | null; pedidos: number; aprovados: number; compareceram: number
  semanas: Semana[]; dias: number[]; funcoes: { nome: string; n: number }[]; lojas: { nome: string; n: number; horas: number }[]
}

export interface DocAdmin { id: string; tipo: string; path: string; situacao: SituacaoDoc; motivo: string; enviado_em: string }
export interface PainelAdmin { trabalhadores_analise: number; empresas_analise: number; documentos_analise: number; banners_analise: number; ocorrencias: number; chamados: number; trabalhadores: number; empresas: number; vagas_abertas: number; turnos_mes: number; taxas_mes: number; adicionais_mes: number }
export interface TrabAdmin { id: string; nome: string; cpf: string | null; nascimento: string; telefone: string; email: string; foto_path: string | null; resumo: string; cursos: string; experiencias: string; base_endereco: string; situacao: Trabalhador['situacao']; motivo: string; nota: number | null; criado_em: string; documentos: DocAdmin[] }
export interface EmpresaAdmin extends Omit<Empresa, 'papel' | 'minha_loja' | 'avaliacoes' | 'membros' | 'documentos' | 'lojas'> { lojas: Loja[] | null; donos: string[] | null; documentos: DocAdmin[] }
export interface BannerAdmin extends Omit<Banner, 'no_ar'> { empresa: string; liquido: number }
export interface OcorrenciaAdmin {
  id: string; turno_id: string; aberta_por: 'T' | 'E'; caso: string; titulo: string; grave: boolean; sugerido: number; relato_t: string; relato_e: string; prova_t: string | null; prova_e: string | null; bo_t: string; bo_e: string
  situacao: 'aberta' | 'resolvida'; acordo: boolean; pct: number | null; decisao: string; prazo: string; criado_em: string; resolvida_em: string | null; situacao_turno: SituacaoTurno; valor: number; adicional: number; liquido: number
  inicio: string; fim: string; chegada_em: string | null; chegada_dist_m: number | null; inicio_em: string | null; saida_em: string | null; trabalhador: string; empresa: string; categoria: string; mensagens: { autor: 'T' | 'E'; texto: string; criado_em: string }[]
}
export interface ChamadoAdmin { id: string; lado: 'T' | 'E'; tipo: 'ajuda' | 'denuncia'; texto: string; resposta: string; resolveu: boolean | null; criado_em: string; respondido_em: string | null; email: string | null; nome: string | null }
export interface ConfigAdmin { config: Omit<Config, 'categorias' | 'casos'>; categorias: Categoria[] }
export interface LinhaAuditoria { id: number; quem: string; acao: string; alvo: string; dados: Record<string, unknown>; criado_em: string }
