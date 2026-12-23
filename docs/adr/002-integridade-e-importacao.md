# 002 · Referências privadas e substituição de extratos

Proposta implementada e ensaiada localmente sobre a490d94. Aplicação remota pendente de autorização.

## Decisões

RLS controla as linhas do titular. Uma FK simples não verifica o titular do pai. Em PostgreSQL 15 ou mais recente, usar o par (user_id, id) do pai nas cinco relações de [D1](../auditoria-qualidade.md). Preservar a cascata em cartão e operação de investimento e anular só a coluna opcional nas transações. Manter uma única FK por relação para evitar ambiguidade no PostgREST. O custo são quatro índices únicos adicionais. Validação só no formulário ou na Server Action deixaria outros clientes sem proteção.

Para D2, a tela confirma ID e updated_at do lançamento visto. O servidor relê os candidatos e recusa decisões obsoletas. A RPC import_transactions usa auth.uid(), SECURITY INVOKER, RLS e uma transação. Uma substituição exige mesma versão, titular, origem, data, valor e tipo. Se duas decisões apontarem ao mesmo registro, a contagem diverge e o lote é desfeito. Uma compensação após duas chamadas independentes poderia falhar novamente ou sobrescrever outra edição.

A trava transacional por titular ordena chamadas da RPC em READ COMMITTED. O segundo envio reavalia identificadores e conteúdo. Pagamentos iguais no mesmo lote sem identificador permanecem distintos. Repetir uma substituição antiga pode retornar revisão expirada. Após timeout, recarregar o histórico antes de decidir. A trava não serializa lançamentos manuais nem resolve colisões de identificador entre bancos. Não há registro permanente de recibo por lote. Ver D5.

## Implantação proposta e contingência

1. Antes de qualquer alteração remota, obter autorização, verificar versão, nomes de constraints, dados legados, tamanho, locks e cópia restaurável. Para cada par de D1, contar filhos com chave não nula sem pai correspondente pelo par de titular e ID, sem registrar valores. Revisar cartões órfãos e divergências separadamente. Não apagar ou reatribuir registros automaticamente.
2. Em janela de manutenção, suspender importações antigas. Aplicar 20261223_01_ownership.sql e depois 20261223_02_atomic_import.sql. Cada arquivo contém sua própria transação. O primeiro espera no máximo cinco segundos por lock e valida toda a base. Se não houver janela para varreduras sob lock, reprojetar em fases com índices concorrentes e validação gradual antes de executar.
3. Recarregar o catálogo do PostgREST. Testar os clientes, relações, acesso negado, falha no segundo registro e reenvio. Só liberar o novo cliente com a RPC disponível. Clientes antigos ainda podem executar duas chamadas. Invalidar revisões antigas e acompanhar contagens e códigos sanitizados.
4. Em falha, interromper importações. Se a transação da migração abortar, conferir que a estrutura anterior permaneceu. Depois de aplicada, preferir preservar as FKs e corrigir adiante. Para retirar a RPC, primeiro desativar seus consumidores. Não reativar a substituição antiga. Reverter código não restaura dados. Reconciliar totais e ensaiar restauração em cópia separada antes de qualquer reparo autorizado.
