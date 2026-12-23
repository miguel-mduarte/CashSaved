# 003 · Valores em centavos e prazos completos

## Estado e contexto

Decisão aprovada para desenvolvimento, com base em 23b8863. Aplicação remota pendente. A média arredondada concentrava todo o ajuste no último mês. R$ 0,09 em 6x gerava cinco parcelas de R$ 0,02 e uma de menos R$ 0,01. A soma fechava mesmo com esse erro. Em outros fluxos, o arredondamento binário alterava a classificação de risco.

## Decisão e alternativas

- Validar decimais antes da conversão, até R$ 9.999.999.999,99 em módulo. Aceitar zeros adicionais sem valor fracionário. Transações e planejamentos exigem valor positivo. Saldo inicial admite sinal. Tarifas e limites admitem zero. Manter preço e quantidade de ativos com oito casas. Na importação o sinal determina o tipo. Linhas neutras continuam ignoradas. Valor monetário inválido identificado pelo leitor interrompe a revisão do arquivo.
- Usar inteiros em centavos nos cálculos monetários e produtos inteiros de precisão arbitrária nas faixas de risco. Preservar limites de 80% e 95% inclusivos e 110% estrito. Os contratos de apresentação continuam em reais. Totais sem representação segura geram erro explícito.
- Distribuir o quociente inteiro entre 1 e 48 parcelas positivas. Acrescentar um centavo às últimas parcelas até consumir o resto. R$ 0,09 em 6x resulta em três de R$ 0,01 e três de R$ 0,02. R$ 0,03 em 6x é inviável. Informar o valor fora da janela. Apenas cenários completos podem ser recomendados, inclusive ao adiar a compra. Adiar a extensão da projeção para além de doze meses.
- Manter numeric(12,2) com CHECK permitiria arredondamento anterior à validação. O [incremento D3](../../database/migrations/20261223_03_money.sql) usa numeric com limites e centavos explícitos, inclusive para escrita direta. A RPC valida o lote antes de substituir registros. Uma restrição NOT VALID ainda afeta atualizações de registros antigos.

## Impacto, verificação e reversão

A distribuição pode deslocar centavos entre meses. Uma análise parcial deixa de receber um selo de recomendação. Conferir os testes de previsão, painel, importação e PostgreSQL em UTC e America/Sao_Paulo. Na atualização local, um registro zero anterior continua intacto. O ensaio de correção desse registro usa apenas dados sintéticos.

Antes de qualquer aplicação remota, revisar escritores e dependências de colunas, contar exceções com autorização e ensaiar locks e restauração. A mudança de tipo exige bloqueio exclusivo. Interromper se houver dependências incompatíveis, erros de conciliação ou indisponibilidade acima da janela acordada. Revisar cada exceção antes de validar as restrições. Nenhum recálculo automático do histórico.

Antes do SQL remoto, reverter o commit da aplicação basta. Depois de eventual implantação, suspender escritas, conferir escala e limites, restaurar a definição da RPC de D2 com CREATE OR REPLACE e retirar apenas as sete restrições de D3 antes de restabelecer numeric(12,2) em transação revisada. Preservar D1, políticas e registros novos. Ensaiar a reversão em cópia isolada antes de autorizar a implantação.
