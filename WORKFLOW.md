# Fluxo de desenvolvimento do Ponk

## Antes de começar

Use [execução](docs/agentes/execucao.md) para conferir o checkout. Uma tarefa começa com objetivo observável, limites, exemplo positivo e negativo, dono dos contratos compartilhados e plano de reversão proporcional ao risco. Quadro opcional Backlog → Todo → Doing → Review → Done.

Em checkout livre, atualize a referência com git fetch origin develop e crie uma branch curta a partir de origin/develop. Use feature/, fix/, refactor/ ou chore/ com nome kebab-case. Para continuar uma entrega pendente, registre a base real e compare o conjunto com develop. Nunca desenvolva diretamente em main.

## Durante

- Um assunto por commit. Use feat, fix, refactor, test, docs, style ou chore seguido de dois pontos e um verbo. Arquivos em kebab-case, componentes e tipos em PascalCase, funções em camelCase. Preserve contratos públicos.
- Siga o [ciclo de testes](docs/agentes/testes.md). Antes de confirmar, selecione caminhos explícitos com git add, revise git diff --cached e git diff --cached --check. Não versione arquivos locais de ambiente.
- Uma decisão duradoura de arquitetura, precisão, autorização ou persistência merece docs/adr/NNN-assunto.md com estado, contexto, opções, decisão, impacto e reversão. Substitua por outro ADR ligado ao anterior quando mudar.

## Conclusão e integração

Conclua quando cada aceite tiver evidência, os testes de regressão, documentação e [qualidade](docs/agentes/qualidade.md) estiverem atualizados e o diff final revisado. Registre riscos remanescentes no [backlog](docs/backlog.md) e entregue a [passagem de contexto](docs/agentes/tarefa.md). Não declare sucesso para etapas não executadas.

Com autorização, envie a branch e abra PR para develop com o [modelo](.github/pull_request_template.md). Revise primeiro perda de dados, privacidade e autorização, depois compatibilidade, falha parcial, desempenho, acessibilidade e manutenção. Revalide após mudança na base. Integração em develop e promoção de develop para main são decisões separadas. Não presuma que previews usem banco isolado.
