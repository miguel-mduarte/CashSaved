# 005 · Identidade e confirmação das importações

Proposta D5 para develop. Complementa [002](002-integridade-e-importacao.md) e [004](004-datas-e-vinculos.md). Produção requer uma janela separada.

## Problema e decisão

A unicidade por titular e ID descartava uma despesa de R$ 27 na segunda conta depois de importar R$ 10 na primeira. A igualdade de conteúdo também escondia o terceiro pagamento ao revisar um arquivo com três ocorrências diante de duas no histórico.

- A [migração](../../database/migrations/20261224_05_import_identity.sql) guarda a origem de inserção do ID externo com tipo e UUID do destino. Uma mudança ou remoção de conta não transfere a identidade. O formato do arquivo não faz parte da chave. Pressupomos que cada destino represente uma conta ou cartão bancário. Divergência de data, tipo, valor ou título para o mesmo ID interrompe o fluxo. Duas linhas do arquivo com o mesmo ID exigem correção, mesmo quando iguais.
- Os IDs anteriores ficam com origem nula, protegidos entre si por NULLS NOT DISTINCT. Se reaparecerem, interromper e conciliar separadamente. Não atribuir origem automaticamente. Antes de publicar, contar os casos e decidir como tratá-los. O bloqueio é deliberado e pode impedir reimportação de arquivos antigos.
- review_import devolve em uma consulta os candidatos do titular e a assinatura das linhas ordenadas e dos candidatos. A revisão compara data, valor, tipo e destino. Exibe todas as possibilidades sem ID conclusivo, inclusive repetições exatas. Não presume sobreposição de períodos. Manter ambos inclui, ignorar descarta a linha da seleção e substituir atualiza título e categoria do registro escolhido, preservando identidade e origem. A substituição é oferecida para linhas sem ID. IDs diferentes e presentes em ambos identificam pagamentos independentes.
- confirm_import serializa por titular junto às alterações manuais. Valida novamente a revisão em READ COMMITTED. Uma alteração concorrente pode exigir nova revisão ou causar cancelamento integral por contenção. A chamada D4 continua disponível para transição e não recebe decisões D5. Suspender clientes antigos na janela.
- Um UUID por confirmação e o resumo SHA-256 do pedido distinguem repetição de nova intenção. Nova tentativa com a mesma chave e conteúdo devolve a contagem anterior. O navegador mantém o pedido em memória para repetição após falha de conexão. A URL contém apenas a chave de consulta durante a confirmação. Após recarga o titular pode consultar o resultado, sem restaurar o arquivo. Ausência de recibo não prova falha. Conferir histórico antes de reenviar.
- O recibo contém titular, UUID, resumo, contagem e horário. Permanece até exclusão do perfil para não reabrir tentativas antigas. RLS permite leitura e inserção próprias e impede edição e remoção pelo cliente. É um controle operacional do titular, sem valor de auditoria independente. O arquivo bruto não é armazenado.
- Limites iniciais de produto sujeitos a medição. Até 8 MiB antes da leitura, 100 páginas por PDF, 5.000 linhas, 5.000 associações exibidas e 960 KiB por formulário multipart estimado. Reservamos 64 KiB do teto de 1 MiB para metadados do framework. Excesso de envio preserva a revisão. Não há confirmação parcial ou aumento do limite global.

## Validação e reversão

Executar npm run check e o [ensaio local](../agentes/dados.md) com Chromium. Antes de promover, revisar volumes, privilégios, legados, contenção e cópia recuperável. Incluir import_receipts e import_origin nas próximas rotinas de backup. Ajustar o procedimento de restauração para preservar a origem original, pois o gatilho a calcula na inserção. Testar isso antes da janela.

Em caso de falha na transação, desfazer o incremento inteiro. Depois do commit, pausar importações, drenar sessões e, sob autorização, revogar a execução das duas confirmações para authenticated. Preservar as tabelas, recibos e índice por origem. Corrigir para frente. A volta ao índice global pode falhar assim que duas contas compartilham ID. Nunca excluir lançamentos para restaurar a unicidade antiga.
