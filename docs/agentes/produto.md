# Contratos financeiros

[Entrada](../../AGENTS.md) · [Testes](testes.md)

| Assunto | Regra a demonstrar |
|---|---|
| Transações | Valor positivo e tipo income ou expense. Categoria compatível. Conta e cartão como origens mutuamente exclusivas. Não confundir saldo inicial, movimento do período e saldo acumulado. |
| Dashboard | Definir o período na consulta com início inclusivo e fim exclusivo. A função de métricas recebe a lista já filtrada. Só despesas entram no agrupamento. Preservar itens sem categoria. |
| Extratos | Exigir um único destino confirmado por lote. Rejeitar data civil inválida indicando linha ou movimento. Normalizar sinal apenas uma vez. Preservar o identificador externo e os zeros à esquerda. Testar repetição e dois lançamentos legítimos de mesmo valor. Uma sugestão de categoria permanece revisável. |
| Previsão | Separar realizado, previsto e simulado. Conferir ocorrência única, periodicidade, término, ajuste pontual e mês pulado. O dia 31 volta em março após fevereiro. Não inferir baixa de uma parcela só pela semelhança de valores. |
| Simulador | Distribuir o resto pelas últimas parcelas positivas. Mostrar quantidade e total fora do horizonte e recomendar só prazos completos. Preservar a previsão base e distinguir viabilidade de comparação de risco. |
| Investimentos | Separar ativo global, carteira e posição do usuário. Conferir custo médio, taxas, venda parcial e proventos em ordem cronológica. Preservar precisão de preço e quantidade. |

Antes de alterar uma regra, escreva um exemplo numérico com o resultado esperado calculado separadamente. Descreva origem, unidade, arredondamento, fuso e comportamento sem dados. Identifique propostas e decisões aprovadas separadamente.

## Glossário do comportamento atual

- Saldo mensal é receita realizada menos despesa do intervalo. Saldo inicial é o valor cadastrado na conta. Saldo acumulado projetado incorpora a sequência de saldos projetados a partir da base fornecida ao motor.
- Comprometimento é a razão despesa/receita. Em riskFor, saldo acumulado negativo sempre é crítico. Para razão informada, abaixo de 80% é saudável, de 80% até antes de 95% é atenção, de 95% até 110% inclusive é risco e acima de 110% é crítico. Com razão nula e saldo não negativo, o retorno é saudável. Esses limites descrevem o código vigente.
- Ocorrência é uma instância de planejamento. Um override ajusta ou pula uma ocorrência. Simulação não grava dados. Viabilidade requer saldo mínimo não negativo. Segurança compara o pior risco ao da base.
- FITID é o identificador externo do OFX. O [D5](../adr/005-identidade-de-importacao.md) separa por titular, origem preservada e identificador. IDs legados sem origem exigem conciliação. Conflito por semelhança de conteúdo no CSV depende de revisão. Não trate dois pagamentos iguais como prova de duplicidade.
- Ativo é global. Posição é derivada por carteira e ativo. No [D6](../adr/006-posicoes.md), taxas têm até duas casas e preço e quantidade até oito. Valores de investimento seguem em texto decimal até a exibição. O custo de aquisição exclui posições encerradas e o resultado realizado inclui todas as vendas.

- [D7 · Abertura e caixa](../adr/007-saldos.md). Abertura antes do primeiro lançamento da data informada. Separar resultado mensal de caixa atual. Não recomendar com leitura parcial, abertura pendente ou compromisso de cartão incerto. Conferir disponibilidade em cada vencimento.
