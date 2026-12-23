# 004 · Datas civis, origem das importações e categorias

## Estado e contexto

Decisão aprovada para desenvolvimento a partir de 098521c. A implantação remota depende de autorização própria. Em 29/02/2027 o JavaScript podia mostrar março e o banco rejeitava a operação. Uma data fora do formato esperado também podia excluir silenciosamente o movimento de R$ 20 de um extrato de R$ 30. O tipo de categoria podia mudar depois do vínculo.

## Contrato e alternativas

- As datas são civis entre 0001-01-01 e 9999-12-31. A validação usa componentes gregorianos sem conversão de fuso. OFX preserva o dia declarado pelo banco. O ajuste mensal pode omitir a data. Se presente, ela deve pertencer à competência. A recorrência de dia 31 continua voltando ao dia original quando possível.
- Ao identificar o primeiro movimento com data inválida ou estrutura incompleta, recusar o arquivo e mostrar a posição para correção e reenvio. Não registrar o conteúdo. Linhas monetárias neutras com data válida continuam ignoradas. A posição de PDF é a linha do texto extraído. A revisão permite remover itens explicitamente e conserva edições quando a verificação de categoria falha.
- Manuais aceitam nenhum vínculo ou um único vínculo. A importação exige um destino comum por lote. O usuário confirma uma correspondência única de banco ou escolhe explicitamente. Exigir origem na tabela inteira impediria a exclusão de contas com preservação do histórico. Uma gravação direta sem indicação de procedência segue a regra manual.
- Sem categoria é válido. Se informada, a categoria deve pertencer ao titular e ao tipo da transação. A chave estrangeira tripla protege contra corrida com a mudança de tipo. Renomear e mudar cor permanecem permitidos. A exclusão limpa apenas o vínculo. Não alterar a natureza de lançamentos antigos para acompanhar a categoria.
- A RPC preserva a validação monetária, o bloqueio e a substituição por versão. Não modifica a deduplicação entre contas, que pertence a D5.

## Verificação e implantação

Executar npm run check e os [ensaios locais](../agentes/dados.md) com PostgreSQL 16 ou posterior. Conferir os cinco leitores, fusos UTC e America/Sao_Paulo, manual sem vínculo, duas sessões, datas especiais, origem única, exclusões, edição concorrente e rejeição integral de lotes. Instalações novas usam o schema consolidado. Instalações D3 usam apenas o [incremento D4](../../database/migrations/20261223_04_civil_dates_and_links.sql).

Antes da liberação, medir apenas contagens autorizadas de categorias incompatíveis, datas especiais e ajustes fora do mês. Origens vazias não demonstram erro. Suspender em caso de incompatibilidade e reconciliar com decisão explícita. Testar restauração, revisar dependências, validar capacidade e reservar janela para locks da troca de referência e da criação do índice único. O timeout de três segundos limita cada espera. O incremento rejeita legado incompatível e não corrige registros automaticamente.

Coordenar atualização do cliente, expiração de clientes antigos e migração durante pausa de escritas. Revalidar integridade, políticas, grants, vínculos e cache PostgREST antes da reabertura.

## Reversão

Uma falha dentro da transação mantém o estado anterior. Após commit, suspender escritas e conferir os registros novos. Em transação separada e revisada, restabelecer a referência de D1 por titular e categoria, remover apenas a chave única e os quatro controles de datas de D4, e restaurar a RPC de D3 com seus privilégios. Atualizar o cache e verificar os dados antes de reverter o cliente. Não reaplicar o histórico de migrações nem sobrescrever operações posteriores.
