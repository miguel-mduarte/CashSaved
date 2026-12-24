# Revisão de engenharia do Ponk

[Prioridades e dependências](backlog.md) · [Como repetir](agentes/qualidade.md)

## Situação após a revisão

O PR 32 foi integrado à develop em a490d94. Os achados abaixo são históricos. Em fix/integridade-importacao, D1 e D2 têm [correções locais](adr/002-integridade-e-importacao.md). O ensaio com Supabase 17.12 testou a atualização da base e a instalação pelo schema, com titulares fictícios, políticas, Storage e chamadas concorrentes. A revisão autenticada em Chromium confirmou que uma edição posterior impede a substituição e que uma nova revisão permite confirmar. Nenhuma migração foi aplicada ao serviço hospedado.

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

Atualização sobre 2b4ccd8. D2 já transaciona a substituição e serializa reenvios. O ensaio local D5 reproduziu a colisão entre contas e a perda de multiplicidade entre arquivos. O [ADR 005](adr/005-identidade-de-importacao.md) documenta a correção e seus limites. O parágrafo abaixo descreve o diagnóstico anterior a D2.

Em src/actions/imports.ts, createImportedTransactions remove os IDs escolhidos para substituição antes de inserir o lote em outra chamada. Se a inserção falhar, o redirecionamento de erro não recompõe os registros. É uma janela de perda comprovada no código, sem alegação de incidente. loadExistingForImport descarta o erro de consulta e guarda um único candidato por chave frouxa. A busca de IDs externos usa uma lista potencialmente grande em uma única requisição. O índice único por titular e identificador rejeita repetição sequencial no teste, mas pode colidir entre bancos. Para linhas sem identificador, duas consultas simultâneas podem observar ausência e ambas inserir.

Propor operação transacional no banco sob o papel do usuário, com verificação da sessão, titularidade, versão dos candidatos e decisão explícita. Falha de consulta deve interromper a operação. Distinguir identidade do lote da identidade bancária do item. Preservar identificadores legados até reconciliar colisões. Testar falha entre remoção e inserção, timeout após confirmação, dois pagamentos iguais, reenvio concorrente, seleção obsoleta e soma antes e depois. Reverter o cliente sem apagar o histórico de operações confirmadas.

### D3 e D4 · Dinheiro, datas e contratos

D4 foi reproduzido em 098521c. A perda de linha ocorria no leitor antes de parseRows, que já recusava lotes parcialmente válidos. A tela também oferecia Sem vínculo. A [decisão 004](adr/004-datas-e-vinculos.md) substitui as premissas anteriores para novas importações.

A evidência de D3 abaixo descreve a base anterior. A [decisão 003](adr/003-precisao-monetaria.md) registra a correção local e os limites de implantação.

- Com base zerada por 12 meses, R$ 0,03 em seis parcelas gera cinco de R$ 0,01 e uma de menos R$ 0,02 em simulateInstallment. affectedMonths omite o valor negativo. É um defeito reproduzido no motor. Aprovar rejeição de prazos inviáveis ou distribuição por quociente e resto em centavos. Testar conservação, não negatividade e meses fora da janela.
- O schema aceitou transação zero localmente. O servidor testa positividade antes de toFixed(2). Exemplo de valor subcentavo que arredonda para zero é 0,001. Revisar limites e escala antes e depois da normalização. Mapear legados antes de exigir positividade no banco. Separar centavos de BRL e precisão de oito casas de investimentos. Comparar totais em paralelo antes de trocar representação.
- Em imports.ts e transactions.ts a data 2027-02-29 passa pelo teste de validade do Date, que normaliza para março. O banco pode rejeitar o lote. Investimentos verifica formato. Usar contrato de data civil com ida e volta, ano bissexto, fuso de referência e limites inclusivos. Não converter silenciosamente dados históricos.
- O servidor admite origem vazia na importação embora a tela peça destino. A seleção de categoria verifica titularidade sem comparar tipo. parseRows pode descartar entradas inválidas de um lote misto. Definir se o aceite é integral ou parcial com confirmação explícita. Preservar transações manuais sem conta.

### D6 a D8 · Posição, consultas e privacidade

Reprodução sobre 0df8df0. Duas vendas de sete contra dez unidades deixavam saldo de menos quatro. Uma venda anterior à compra era ignorada no cálculo. O [ADR 006](adr/006-posicoes.md) documenta a correção local, os ensaios e os limites da leitura integral. A descrição de investimentos a seguir registra o comportamento anterior ao D6.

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

## Continuação da revisão em cbd4621

A revisão partiu do checkout limpo 634cc1f. Em uma cópia separada de 802e343, o check passou com 15 testes e os três avisos de ESLint descritos acima. No checkout revisado, o controle de migrações aceitava 20270229_data.sql. O novo teste falhou antes da correção e passou com validação da data civil. A comparação de catálogos acusou diferenças em accounts e credit_cards até considerar a regra do PostgreSQL para WITH CHECK implícito. A retirada experimental de UPDATE em accounts somente na instalação nova reprovou a comparação de privilégios em cópia descartável.

### D1 · Alcance confirmado em dados sintéticos

Com schema.sql em memória e o papel authenticated, cada perfil criou conta, cartão, categoria e carteira próprios. A segunda sessão viu só os próprios registros. Em transações independentes desfeitas após a medição, cada edição de registro próprio para apontar ao primeiro titular afetou uma linha nas cinco relações abaixo.

| Filho e campo | Pai | Efeito previsto na exclusão do pai |
| --- | --- | --- |
| credit_cards.account_id | accounts | Exclui o cartão |
| transactions.account_id | accounts | Anula a origem |
| transactions.credit_card_id | credit_cards | Anula a origem |
| transactions.category_id | categories | Anula a categoria |
| investment_transactions.portfolio_id | portfolios | Exclui a operação |

Um cartão adicional do segundo titular vinculado à primeira conta desapareceu quando o primeiro titular excluiu a conta. O cartão próprio permaneceu. O ensaio confirma a cascata nesse par. Não se testaram cascatas dos demais pares nem o estado do serviço remoto. Os testes contínuos validam a proteção das linhas e a equivalência entre instalações. Ambas podem compartilhar a mesma falha de vínculo. A mudança de D1 deve incluir testes negativos dos cinco pares com verificação de que o estado anterior permaneceu intacto.

### D2 e D9 · Falha parcial e capacidade

Em src/actions/imports.ts, a exclusão na linha 459 antecede a inserção na linha 485. Reproduzindo as duas operações SQL separadas com um lançamento sintético de R$ 10,25, a inserção de 29/02/2027 falhou com 22008 e sobraram zero linhas. Em uma única transação, a mesma falha preservou o valor original no ensaio de tests/banco.test.mjs. Esse controle demonstra a estratégia proposta. Ainda falta exercitar a ação real em ambiente isolado.

O limite de 5.000 linhas vale após parseRows. O cliente lê o arquivo antes desse limite. Em import-review.tsx, o JSON enviado em transactions com 5.000 despesas de 1,25, data 2028-01-01, identificador decimal de cinco posições de 00000 a 04999, categoria UUID e título ASCII de 80 caracteres ocupou 1.243.891 bytes antes do envelope. Com quatro caracteres ocupou 863.891. Next 16.5.3 aplica por padrão 1.048.576 bytes por Server Action e next.config.ts não altera o limite. O excesso está demonstrado por medição. A resposta HTTP em sessão autenticada ainda precisa de ensaio. Limitar bytes antes da leitura, medir o envio completo e preservar a revisão após recusa. Evitar aumentar o teto global ou confirmar lotes parciais sem resolver D2.

### D7, E5 e F5 · Divergências entre consumidores

- getForecastRange(12, instante) em 2028-03-01T01:00:00Z iniciou em março com TZ=UTC e fevereiro com TZ=America/Sao_Paulo. A página calcula a janela da consulta e buildForecast lê o relógio novamente. Definir fuso de negócio e compartilhar um instante por operação antes de mudar datas históricas.
- middleware.ts retorna a mesma resposta em ambos os ramos. src/routes.ts e src/lib/supabase/middleware.ts declaram a proteção separadamente. As rotas atuais redirecionam sem sessão. Uma inclusão futura em apenas uma lista pode divergir do matcher.
- O layout do dashboard usa profiles e a saudação em src/app/dashboard/page.tsx usa o nome do OAuth ou e-mail. Um nome editado pode divergir no mesmo carregamento. Verificar também o fallback quando a leitura do perfil falha.
