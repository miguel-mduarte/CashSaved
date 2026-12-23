# TDD no Ponk

[Entrada](../../AGENTS.md) · [Critérios de qualidade](qualidade.md)

1. Escreva um exemplo observável com o estado inicial, a ação e o resultado esperado. Rode o recorte na base para distinguir falha preexistente de regressão.
2. **Vermelho.** Para funcionalidade ou correção, escreva ou selecione o menor teste que falha pela razão esperada. Erro de configuração não demonstra o defeito. Se já passar, confira o cenário antes de editar. Para refatoração, comece com teste de caracterização verde.
3. **Verde.** Implemente a menor mudança que satisfaça o contrato. Rode o mesmo teste. Preserve as asserções, cubra limites e inclua o caso de falha sem efeitos indesejados.
4. **Refatorar.** Simplifique com a prova passando. Teste os consumidores da regra e rode `npm run check` na revisão final. Não é necessário enviar commits quebrados.

Exemplo com dados fictícios — R$ 100,00 em três parcelas produz R$ 33,33, R$ 33,33 e R$ 33,34, sem alterar o original. Execute `node --import tsx --test tests/previsao.test.mjs` para esse recorte. Para cenários de calendário, fixe o relógio e use a data civil correta.

Use arquivos com nomes únicos em tests terminados em .test.mjs e atualize o mínimo correspondente em [scripts/tests.mjs](../../scripts/tests.mjs). tsx resolve o alias @/ do tsconfig para os módulos TypeScript. Separe testes de interface e integração real dos testes de domínio. Evite esperas arbitrárias, dependência de ordem e dados compartilhados entre testes.

## Seleção por risco

- Para regra ambígua, use dado, quando e então com o responsável pelo produto antes de codificar. Converta o exemplo em teste executável, sem duplicá-lo em arquivos de especificação.
- Mudou parser ou dinheiro? Cubra contrato de entrada e saída, precisão, estorno, limite e repetição. Use TZ=UTC e TZ=America/Sao_Paulo em execuções separadas para calendário. Uma contagem mínima detecta remoção grosseira e não mede cobertura de decisões.
- Mudou SQL ou titularidade? Execute `node --test tests/banco.test.mjs` e o ensaio adicional em [dados](dados.md). Mudou interação? Teste um fluxo real no navegador e falha recuperável. Inclua carga sintética representativa ao alterar custo de processamento.
- Mudou a infraestrutura de teste? Demonstre que uma falha intencional em cópia descartável retorna código diferente de zero. Não registre um teste deliberadamente quebrado no Git.
