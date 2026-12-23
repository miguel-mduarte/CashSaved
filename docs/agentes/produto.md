# Contratos financeiros

[Entrada](../../AGENTS.md) · [Testes](testes.md)

| Assunto | Regra a demonstrar |
|---|---|
| Transações | Valor positivo e tipo income ou expense. Categoria compatível. Conta e cartão como origens mutuamente exclusivas. Não confundir saldo inicial, movimento do período e saldo acumulado. |
| Dashboard | Definir o período na consulta com início inclusivo e fim exclusivo. A função de métricas recebe a lista já filtrada. Só despesas entram no agrupamento. Preservar itens sem categoria. |
| Extratos | Normalizar sinal apenas uma vez. Preservar o identificador externo e os zeros à esquerda. Testar repetição e dois lançamentos legítimos de mesmo valor. Uma sugestão de categoria permanece revisável. |
| Previsão | Separar realizado, previsto e simulado. Conferir ocorrência única, periodicidade, término, ajuste pontual e mês pulado. O dia 31 volta em março após fevereiro. Não inferir baixa de uma parcela só pela semelhança de valores. |
| Simulador | A última parcela absorve centavos residuais. Exibir parcelas fora do horizonte. Preservar a previsão base e distinguir viabilidade de comparação de risco. |
| Investimentos | Separar ativo global, carteira e posição do usuário. Conferir custo médio, taxas, venda parcial e proventos em ordem cronológica. Preservar precisão de preço e quantidade. |

Antes de alterar uma regra, escreva um exemplo numérico com o resultado esperado calculado separadamente. Descreva origem, unidade, arredondamento, fuso e comportamento sem dados. Identifique propostas e decisões aprovadas separadamente.
