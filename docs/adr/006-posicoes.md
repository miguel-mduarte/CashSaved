# 006 · Histórico de investimentos em reais

Decisão para develop sobre 0df8df0. Implantação remota separada. A [migração](../../database/migrations/20261224_06_investment_positions.sql) mantém as políticas por titular e a referência composta à carteira.

## Integridade

A consulta seguida de gravação aceitava duas vendas de sete sobre dez unidades. Conferir só o saldo final também aceita uma venda anterior à primeira compra. O banco agora verifica o menor saldo acumulado por carteira e ativo nas chaves anterior e nova após inclusão, edição ou remoção. A trava transacional por titular inclui escritas diretas e evita inverter a ordem de travas entre carteiras. O custo é serializar também operações independentes do mesmo titular. Exigimos READ COMMITTED para que a validação veja confirmações após a espera. Cancelamento por contenção exige recarregar e conferir o histórico.

A data civil não pode ultrapassar hoje em America/Sao_Paulo. Em cada data, registros legados precedem os novos e usam criação em UTC e UUID. Empate legado de compra e venda no mesmo instante interrompe a migração. Novas operações recebem ordem persistida por titular sob trava. A reordenação por data exige nova validação da trajetória.

record_investment usa privilégios do invocador e confirma ativo e lançamento juntos. O UUID da submissão identifica a operação. Repetição com os mesmos campos financeiros enquanto o registro existir devolve o mesmo ID. Alteração com o mesmo ID falha. Um novo formulário representa nova intenção. Não existe recibo permanente após exclusão. O catálogo continua global por símbolo e mercado. Operações anteriores em outras moedas e tipos sem cálculo exigem revisão separada.

## Cálculo e leitura

Preço e quantidade são numeric com intervalo e até oito casas verificadas antes de qualquer arredondamento. Taxas seguem o D3. Somente BRL é aceito. A função investment_snapshot retorna um objeto com todas as operações do titular, carteiras e ativos usados em uma leitura estável. Envia valores decimais em texto. A consulta evita paginação parcial do PostgREST e cresce com o histórico. Medir latência, tamanho e memória antes de ampliar o volume. A interface mostra apenas as cinco operações mais recentes e sinaliza indisponibilidade em falha.

decimal.js com 80 dígitos significativos evita usar ponto flutuante binário. A compra soma preço vezes quantidade e taxas ao custo. A venda preserva o custo proporcional da quantidade restante e realiza a receita líquida menos o custo baixado. A saída total zera o custo e preserva ganhos e perdas. Dividendos brutos e juros legados ficam separados das vendas. Proventos líquidos descontam taxas. A exibição usa reais e preço médio com até oito casas. Cotação, câmbio, patrimônio a mercado e rentabilidade percentual seguem fora do escopo.

## Verificação e recuperação

Executar npm run check e o [ensaio local](../agentes/dados.md) com navegador. Incluir dois titulares, venda simultânea em duas sessões, reenvio, falha após criação de ativo, saldo retroativo, frações, saída e reabertura, movimentações de carteiras diferentes e leitura de 1.001 operações.

Antes da janela, conferir em leitura os saldos por data, precisão, tipos, moedas, datas futuras, empates e proventos antigos com taxas. Bloquear divergências sem reclassificar registros. Preparar cópia das 12 tabelas e ensaiar restauração em isolamento. Após D6, preservar position_order e created_at na restauração sem recomputar a sequência. Conferir gatilhos reativados e o histórico completo antes de liberar. Medir locks, aplicar banco antes do cliente e validar cache e permissões.

Falha antes do commit desfaz o incremento. Depois dele, pausar a gravação de operações e a exclusão em cascata de carteiras antes de avaliar a reversão. Preservar novas operações e a sequência. Voltar somente à interface antiga pode ocultar erros ou ignorar precisão. Corrigir para frente e testar em cópia antes de remover qualquer proteção.
