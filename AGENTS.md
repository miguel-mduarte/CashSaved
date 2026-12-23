# Ponk · entrada comum para agentes

Ponk é o produto. CashSaved permanece como identificador técnico. O repositório é suficiente para retomar o trabalho sem histórico de conversa.

1. Respeite as instruções da plataforma e o pedido atual. Depois siga este índice e consulte o guia mais próximo do arquivo para detalhes do domínio. Em conflito entre documentos, confira o comportamento em código e testes e registre a divergência antes de mudar o contrato. Em conflito com segurança, dados ou regra de negócio, explique a divergência antes de decidir. Análise ou revisão isolada é somente leitura.
2. Confira [fluxo](WORKFLOW.md), [execução](docs/agentes/execucao.md) e [testes](docs/agentes/testes.md). Preserve mudanças alheias. Registre base, escopo, consumidores e um resultado proibido. Questione propostas com evidências e explicite impactos sistêmicos.
3. Carregue apenas as referências do escopo abaixo. Código e testes descrevem comportamento observado. Uma proposta ou histórico não autoriza mudar regra. Registre desvios no [backlog](docs/backlog.md). Separe evidências, riscos e sugestões na [auditoria](docs/auditoria-qualidade.md).
4. Use exemplos sintéticos, TDD e mudanças reversíveis. Atualize a fonte correspondente no mesmo trabalho. Rode npm run check e consulte [qualidade](docs/agentes/qualidade.md). Relate falhas, omissões e riscos conforme [retomada](docs/agentes/tarefa.md).
5. Não exponha dados pessoais, extratos ou chaves. Não use push forçado. Envio, PR, integração, publicação, custos e SQL remoto dependem de autorização específica. Não altere cálculo sem diagnóstico, exemplos e estratégia de migração.

| Quando | Referência |
| --- | --- |
| Estado, rotas e módulos | [Produto implementado](DOCUMENTACAO.md) |
| Código e dependências | [Engenharia](docs/agentes/engenharia.md) e [decisões](docs/adr/001-qualidade.md) |
| Dinheiro, datas, importação, investimentos | [Glossário e contratos](docs/agentes/produto.md) |
| Banco, sessão, Server Actions ou integrações | [Dados](docs/agentes/dados.md) e [segurança](docs/agentes/seguranca.md) |
| Coleta, exportação, armazenamento ou publicação | [Privacidade](docs/agentes/privacidade.md) |
| Telas e navegação | [Interface](docs/agentes/interface.md) |
