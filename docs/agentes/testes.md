# TDD no Ponk

[Entrada](../../AGENTS.md) · [Critérios de qualidade](qualidade.md)

1. Escreva um exemplo observável com o estado inicial, a ação e o resultado esperado. Rode o recorte na base para distinguir falha preexistente de regressão.
2. **Vermelho.** Para funcionalidade ou correção, escreva ou selecione o menor teste que falha pela razão esperada. Erro de configuração não demonstra o defeito. Se já passar, confira o cenário antes de editar. Para refatoração, comece com teste de caracterização verde.
3. **Verde.** Implemente a menor mudança que satisfaça o contrato. Rode o mesmo teste. Preserve as asserções, cubra limites e inclua o caso de falha sem efeitos indesejados.
4. **Refatorar.** Simplifique com a prova passando. Teste os consumidores da regra e rode `npm run check` na revisão final. Não é necessário enviar commits quebrados.

Exemplo com dados fictícios — R$ 100,00 em três parcelas produz R$ 33,33, R$ 33,33 e R$ 33,34, sem alterar o original. Execute `node --import ./scripts/register.mjs --test tests/previsao.test.mjs` para esse recorte. Para cenários de calendário, fixe o relógio e use a data civil correta.

Use arquivos com nomes únicos em tests terminados em .test.mjs e atualize o mínimo correspondente em [scripts/tests.mjs](../../scripts/tests.mjs). O carregador resolve o alias @/ para módulos TypeScript puros. Separe testes de interface e integração real dos testes de domínio. Evite esperas arbitrárias, dependência de ordem e dados compartilhados entre testes.
