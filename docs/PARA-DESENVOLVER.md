# Vrau: guia técnico

| Pasta | O que é |
|---|---|
| `app/` | App Android do trabalhador (Expo + React Native + expo-router) |
| `web/` | Site: divulgação, portal da empresa (`/painel`), equipe Vrau (`/equipe`) e páginas legais |
| `banco/migracoes/` | Tabelas, regras e API em SQL. É a única autoridade sobre dinheiro, limites e acesso |
| `servidor-local/` | Imita o Supabase para testar sem conta em lugar nenhum |
| `compartilhado/` | Contrato (tipos e formatação), marca e ilustrações |

## Regras do projeto

1. App e site só falam com o banco por `supabase.rpc('função', { p_... })`. Nenhuma tabela é lida direto.
2. A tela nunca decide regra: mostra a mensagem que o banco devolve (`error.message`, código `P0001`, já em português).
3. Valores em centavos. Horário exibido sempre no fuso de São Paulo.
4. Arquivos: balde `documentos` (privado, URL assinada) e `publico` (fotos e logos). Caminho sempre `<id do usuário>/<nome único>.<ext>`.
5. Atualização entre app e site: consulta periódica com React Query (8 a 15 s nas telas vivas) e ao voltar para a tela.
6. O código do profissional (`cod_trab`) nunca vai para o site da empresa.
7. Pagamento simulado sempre aparece escrito como "simulado".

## Vrau Pro

Selo calculado no banco (`interno.eh_pro`), nunca gravado. A taxa do turno fica em `turnos.taxa_pct` no pedido ou convite. Vaga só Pro grava `vagas.adicional`, reservado junto com a diária e cobrado só quando o profissional recebe.

## Testes

- `cd servidor-local && npm test`: regras de dinheiro, limites e acesso.
- `cd web && npm run tipos` e `cd app && npm run conferir`: tipos.
- `cd web && npm run local` e `cd app && npm run exportar:web`: atualizam o site e o app do teste local.

## Limites conhecidos

- Pagamento simulado. Veja o passo 6 de `PUBLICAR.md`.
- Convite de usuário da empresa não envia e-mail: avise a pessoa para entrar com o e-mail convidado.
- Nome, CPF e e-mail aprovados só mudam pela equipe, direto no banco.
- Ficaram de fora: assinatura de ferramentas e Turno Garantido (dependem do advogado), vaga urgente (topo da lista e selo), indicação, idioma, login com Google e duas etapas no site.
