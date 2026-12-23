# Execução e trabalho simultâneo

[Entrada](../../AGENTS.md) · [Tarefa](tarefa.md) · [Fluxo Git](../../WORKFLOW.md)

- **Analisar** significa localizar produtores e consumidores, comparar o pedido ao resultado observado e indicar riscos sem editar. **Implementar** inclui testes e documentação. **Revisar** significa apresentar achados reproduzíveis por impacto sem aprovar em nome de outra pessoa.
- Antes de editar, confira `git status -sb`, `git rev-parse HEAD`, `git diff` e `git diff --cached`. Registre SHA, tarefa, arquivos ou funções e contratos compartilhados. Nunca mova ou descarte alterações de terceiros.
- Use o checkout isolado da tarefa na nuvem. Não crie worktree sem pedido explícito. Em trabalho simultâneo reserve branch, caminhos e contratos por responsável e registre o SHA de partida. Ao encontrar mudança concorrente, pare no arquivo afetado, compare os diffs e combine a interface antes de prosseguir.
- Combine os contratos antes das mudanças paralelas. Se uma sessão alterar a previsão e outra alterar o simulador, a primeira define ForecastMonth e a segunda testa uma entrada fictícia com o mesmo formato. Ambas usam riskFor. Evite editar simultaneamente a mesma migração, função, lockfile ou bloco de documentação.
- Antes de integrar, compare novamente com develop, revise sobreposições semânticas e valide o conjunto com [qualidade](qualidade.md). Se uma decisão mudar acesso, cálculo ou escopo externo, peça revisão humana do ponto específico e avance nas partes independentes.
