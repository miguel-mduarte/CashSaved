# Engenharia

[Entrada](../../AGENTS.md) · [Dados](dados.md)

1. Trace a mudança da entrada até a leitura seguinte. App Router coordena páginas finas, componentes por domínio compõem a interface, src/lib concentra regras puras, src/actions valida e persiste e src/types mantém contratos. Preserve os aliases existentes. Use o mínimo de código cliente para interações.
2. Nomeie operações por verbos, quantidades por unidade e entidades por domínio. Diferencie campo ausente, vazio, zero e valor inválido. Trate conteúdo externo como desconhecido até validar. Evite any, supressões e regras comerciais dentro de componentes genéricos.
3. Operações otimistas devem poder reverter após erro. Evite duplicação por toque duplo, respostas antigas substituindo edições recentes e novas tentativas após confirmação incerta. Consulte [interface otimista](../../optimist-ui.md) antes de mudar o padrão.
4. Meça tamanho da amostra, tempo, chamadas e volume antes e depois em listas e importações sintéticas. Procure consultas por linha e releituras. Preserve o filtro por usuário ao paginar, agregar ou colocar dados em cache. Verifique totais entre páginas.
5. Para mudança estrutural, registre no PR motivação, alternativa mais simples, custo, compatibilidade, consumidores, teste e reversão. Evite novas dependências quando a plataforma já resolve o caso. Confira licença e atualização do lockfile quando precisar delas.
