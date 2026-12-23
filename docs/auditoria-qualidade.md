# Revisão de engenharia do Ponk

[Prioridades e dependências](backlog.md) · [Como repetir](agentes/qualidade.md)

## Escopo e evidência

A branch chore/ponk-qualidade trouxe o commit 802e343 sobre develop 3da8338. A branch feature/import-dedup-conflicts e main já eram ancestrais de develop. A revisão local preserva o commit original, sem reescrever branches. O escopo inclui fluxo, documentação, ferramentas, login, schema versionado e caminhos financeiros de maior risco. Nenhum ensaio de escrita foi feito no serviço remoto. Os achados locais não provam a versão instalada na produção.

A primeira execução passou com 15 testes e três avisos. O cálculo de segmentos extraído na branch mantém o avanço do arco, inclusive quando o comprimento visível chega a zero. A extração foi mantida. A revisão retirou o ícone TrendingDown e smartCategorize sem consumidores, preservando a categorização durante o parsing. O script de tema foi movido ao layout raiz do App Router, onde beforeInteractive é aceito. Não há supressão de lint.

No ensaio de navegador, axe detectou ausência de main, h1 e conteúdo fora de região. A falha do script HTTP retornou zero sob o handler de exceções do Next. Repetida com tratamento explícito, retornou 1. Após corrigir a semântica, o teste passou em 390 px escuro e 1280 px claro, com foco no botão. Não houve clique de OAuth. O endpoint público de configurações confirmou o provedor Google. A consulta anônima sem linhas de profiles retornou 401 com SQLSTATE 42501, coerente com ausência de privilégio.

O conjunto passou com 23 testes em UTC e America/Sao_Paulo. Um teste temporário pulado reprovou o executor. O hook recusou SHA diferente do HEAD. O audit inicial de produção reportou 26 alertas, três críticos. Atualizados Next e configuração ESLint juntos, shadcn e dependências transitivas compatíveis sem --force. npm ci e npm audit completo terminaram sem alertas conhecidos na execução. shadcn fornece CSS em globals.css, logo removê-lo como se fosse apenas CLI quebraria o build.

## Diagnóstico e estratégias propostas

### D1 · Referências privadas

Em PostgreSQL descartável com o schema atual, a segunda identidade não enxergou nenhuma conta da primeira. Mesmo assim, ao criar um cartão próprio referenciando a conta sintética da primeira, houve uma inserção. A política verifica o titular do cartão. A chave estrangeira verifica a existência da conta sem conferir o par titular e conta. A validação da ação de servidor não cobre todos os consumidores. Não houve prova de leitura de saldo alheio. O vínculo prevê exclusão em cascata.

Repetir o ensaio em tests/banco.test.mjs com uma conta de Ana, uma de Bia, inclusões e edições próprias e cruzadas. A inspeção de transactions e investment_transactions indica risco semelhante para categorias, origens e carteiras. O teste de vínculo cruzado de override já comprova recusa para planejamentos. Não extrapolar esse resultado.

Proposta sujeita a revisão: inventariar referências incompatíveis sem expor valores, aprovar correção dos legados, introduzir unicidade por titular e ID nos pais e chaves compostas nos filhos, com validação gradual. Em relações opcionais, anular somente a referência ao excluir o pai e preservar user_id. Conferir versão do PostgreSQL, índices, locks e ações de exclusão. Testar a versão anterior do cliente antes de remover restrições antigas. Preservar cópia recuperável e plano de reversão independente da aplicação.

### D2 e D5 · Importação

Em src/actions/imports.ts, createImportedTransactions remove os IDs escolhidos para substituição antes de inserir o lote em outra chamada. Se a inserção falhar, o redirecionamento de erro não recompõe os registros. É uma janela de perda comprovada no código, sem alegação de incidente. loadExistingForImport descarta o erro de consulta e guarda um único candidato por chave frouxa. A busca de IDs externos usa uma lista potencialmente grande em uma única requisição. O índice único por titular e identificador rejeita repetição sequencial no teste, mas pode colidir entre bancos. Para linhas sem identificador, duas consultas simultâneas podem observar ausência e ambas inserir.

Propor operação transacional no banco sob o papel do usuário, com verificação da sessão, titularidade, versão dos candidatos e decisão explícita. Falha de consulta deve interromper a operação. Distinguir identidade do lote da identidade bancária do item. Preservar identificadores legados até reconciliar colisões. Testar falha entre remoção e inserção, timeout após confirmação, dois pagamentos iguais, reenvio concorrente, seleção obsoleta e soma antes e depois. Reverter o cliente sem apagar o histórico de operações confirmadas.

### D3 e D4 · Dinheiro, datas e contratos

- Com base zerada por 12 meses, R$ 0,03 em seis parcelas gera cinco de R$ 0,01 e uma de menos R$ 0,02 em simulateInstallment. affectedMonths omite o valor negativo. É um defeito reproduzido no motor. Aprovar rejeição de prazos inviáveis ou distribuição por quociente e resto em centavos. Testar conservação, não negatividade e meses fora da janela.
- O schema aceitou transação zero localmente. O servidor testa positividade antes de toFixed(2). Exemplo de valor subcentavo que arredonda para zero é 0,001. Revisar limites e escala antes e depois da normalização. Mapear legados antes de exigir positividade no banco. Separar centavos de BRL e precisão de oito casas de investimentos. Comparar totais em paralelo antes de trocar representação.
- Em imports.ts e transactions.ts a data 2027-02-29 passa pelo teste de validade do Date, que normaliza para março. O banco pode rejeitar o lote. Investimentos verifica formato. Usar contrato de data civil com ida e volta, ano bissexto, fuso de referência e limites inclusivos. Não converter silenciosamente dados históricos.
- O servidor admite origem vazia na importação embora a tela peça destino. A seleção de categoria verifica titularidade sem comparar tipo. parseRows pode descartar entradas inválidas de um lote misto. Definir se o aceite é integral ou parcial com confirmação explícita. Preservar transações manuais sem conta.

### D6 a D8 · Posição, consultas e privacidade

- investments.ts consulta quantidade e insere venda em passos separados. Duas vendas concorrentes ou uma venda retroativa podem invalidar a posição. investment-metrics.ts limita a venda à quantidade calculada e acumula valores sem conversão de moeda. O schema prevê mais tipos do que a ação de MVP. Definir ordem por data, desempate, moeda e política de recálculo antes de serializar por carteira e ativo.
- As páginas forecast e simulator repetem consultas, usam initial_balance sem movimento histórico anterior à janela e convertem respostas ausentes em listas vazias. O resumo de contas chama soma de saldos iniciais de saldo total. Confirmar com produto o conceito de abertura. Não somar novamente movimentos já incluídos. Validar paginação em dashboard, transações, investimentos e importação além do limite configurado no PostgREST. Mostrar indisponibilidade em caso de erro em vez de projetar saldo parcial.
- Há 34 chamadas console.error em src/actions na revisão. Objetos de erro podem trazer detalhes financeiros. O bucket de fotos é público. updateProfile aceita URL fornecida pelo cliente e o callback segue ao dashboard mesmo com erro ao sincronizar o perfil. Restringir origem de avatar, definir remoção de órfãos e retomada. Instrumentar somente código sanitizado, operação, duração, contagem e identificador aleatório. Em divergência interromper expansão, preservar evidência restrita, reconciliar contagens e ensaiar restauração sem registrar extratos.

## Manutenção e cobertura

- Seis arquivos de ações repetem isUuid. Há variantes de mutação em accounts.ts e coerções de seleções parciais para Transaction nas páginas de previsão. Testar entradas e consumidores antes de compartilhar validadores e tipos de projeção. InDevelopment só aparece na própria definição na busca textual. Confirmar uso dinâmico antes de remover.
- import-review.tsx tem 779 linhas, accounts.ts 677 e credit-card-list.tsx 520 na base. Separar decisões de conflito da renderização quando houver prova de regressão. O parser processou 5.000 linhas sintéticas de R$ 1,25 em cerca de 15 ms nesta máquina, total de R$ 6.250,00. Medição única sem renderização, rede ou persistência. Não é meta de latência.
- tsx substitui o carregador manual de aliases. Prettier, Playwright, axe-core e PGlite cobrem formatação, navegação, acessibilidade e SQL. Mantidos controles específicos de versionamento de migrações, guias, arquivos financeiros e contagem mínima. Padrões de segredo e links são heurísticos. O check não certifica segurança nem detecta todos os defeitos descritos aqui.
- O banco local simula contratos de auth e storage. Ainda faltam ensaios de sessões concorrentes reais, restauração, navegação autenticada, leitores de tela e paridade de todos os objetos após atualização de base antiga. Cobertura prioritária por decisão no backlog, sem porcentagem global arbitrária.

## Integração proposta

Revisar chore/ponk-revisao como continuação de chore/ponk-qualidade contra develop. Evitar dois PRs concorrentes com os mesmos commits. Atualizar referências, verificar ancestralidade, revisar lockfile e executar npm ci, npm run check, npm run audit:deps e ensaio de navegador no mesmo SHA. Confirmar CI hospedado e revisão humana antes de integrar. Para reverter, desfazer a revisão em ordem inversa e reinstalar o lockfile correspondente, reavaliando vulnerabilidades das versões antigas. Nenhuma migração integra esta entrega.
