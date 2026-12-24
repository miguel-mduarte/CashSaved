# Prioridades do Ponk

Base auditada em 3cbb331 e revisitada em cbd4621, com develop em 3da8338. A [auditoria](auditoria-qualidade.md) contém evidência, limites e estratégia de migração. P0 bloqueia expansão do fluxo afetado, P1 entra no próximo ciclo de integridade e P2 depende de demanda ou medição. Esforço P indica mudança localizada, M envolve vários consumidores e G envolve persistência ou migração. Gravidade considera o impacto possível, não a frequência. Ao resolver um item, registre teste e revisão.

## Integridade e segurança

| ID | Prioridade · gravidade · esforço | Natureza e impacto | Dependência e próximo aceite |
| --- | --- | --- | --- |
| D1 | P0 · crítica · G | Correção local em d66351f. Cinco relações privadas testadas em inclusão e edição. | Revisar legado, locks e restauração. Aplicação remota pendente. |
| D2 | P0 · crítica · G | Correção local em 0913410. Rollback, edição concorrente, reenvio e confirmação testados. | D1. Revisar compatibilidade e suspender clientes antigos antes de liberar a RPC e a aplicação. |
| D3 | P1 · alta · M | [Precisão e prazos](adr/003-precisao-monetaria.md) com regressões em previsão, painel, importação e PostgreSQL local. | Revisar legado, dependências e locks antes de qualquer aplicação remota. |
| D4 | P1 · alta · M | [Datas, destino e categorias](adr/004-datas-e-vinculos.md) com testes de importação, calendário e banco. | Revisar compatibilidade histórica e locks antes da aplicação remota. |
| D5 | P1 · alta · G | [Identidade de importação](adr/005-identidade-de-importacao.md) testada localmente com duas sessões. | Antes de publicar, revisar IDs legados, retenção, recuperação e contenção. |
| D6 | P1 · alta · G | [Posições em BRL](adr/006-posicoes.md) protegidas localmente por ordem persistida e trava por titular. | Antes de publicar, conferir legado, restauração, bloqueios e volume. Conversão de moedas fica fora do MVP. |
| D7 | P1 · alta · M | Risco de projeções parciais, corte de histórico e saldo ambíguo. | Definir saldo de abertura e fuso. Comparar 1.001 registros com soma independente e simular falha de consulta. |
| D8 | P1 · alta · M | Risco de exposição em logs e fotos públicas, perfil ausente após callback. | Definir retenção, consentimento e recuperação. Testar falha de Storage e perfil, sem carga pessoal nos logs. |
| D9 | P1 · alta · M | Proteção parcial D5 para arquivo, PDF, quantidade e envio. Excesso de bytes comprovado em lote sintético. Risco de rejeição antes da ação e de travamento ao ler arquivos grandes. | D2 para fracionamento. Medir bytes e páginas, recusar antes do envio sem perder edições, testar limites e repetição. |

## Engenharia e produto

| ID | Prioridade · gravidade · esforço | Natureza e impacto | Dependência e próximo aceite |
| --- | --- | --- | --- |
| E1 | P1 · alta · M | Supabase local validado com Auth, Storage e clientes concorrentes. | [Ensaio](agentes/dados.md). Faltam callback Google e restauração de cópia antes da promoção. |
| E2 | P2 · média · M | Duplicação e coerções de tipos ocultam desvios de contrato. | D4 e D7. Caracterizar os consumidores antes de extrair validadores e consulta compartilhada. |
| E3 | P2 · média · M | Componentes grandes dificultam falhas recuperáveis e navegação por teclado. | Medir revisão com 5.000 linhas. Testar foco, cancelamento, rolagem, nova tentativa e preservação de edições. |
| E4 | P2 · baixa · P | Sugestão de manutenção. Reduzir código ocioso e ampliar detecção de segredos. | Confirmar referências dinâmicas, revisar dependências e avaliar Gitleaks local com saída redigida no histórico autorizado. |
| E5 | P2 · média · P | Proteção de rotas duplicada e retorno redundante no middleware. Risco de divergência futura. | Manter matcher compatível com Next e testar sessão expirada, rota pública e privada antes de unificar. |
| F5 | P2 · baixa · P | Fontes de nome divergentes entre cabeçalho e saudação. | D8. Editar nome fictício, recarregar e conferir ambos sem nova consulta redundante. |
| F1 | P2 · média · M | Proposta de recorrências e memória financeira. | D2–D7. Sugerir padrões sem gravar automaticamente, permitir recusa e impedir dupla contagem. |
| F2 | P2 · média · M | Proposta de insights após importação. | F1. Explicar origem e período, preservar privacidade, testar histórico incompleto. |
| F3 | P2 · média · G | Proposta de cotações e edição de operações. | D6. Formalizar moeda, atualização, preço ausente e recálculo histórico antes de integrar fontes. |
| F4 | P2 · baixa · M | Preferências incompletas de acessibilidade, idioma e dashboard. | Definir persistência e validar contraste e teclado com usuários. |

## Sequência recomendada

1. Revisar as correções locais de D1 e D2 conforme [ADR 002](adr/002-integridade-e-importacao.md). Concluir E1 e inventário de legado antes de autorizar implantação.
2. D3 e D4 com exemplos aprovados. Em seguida D5, D6 e D7 com ensaios de concorrência e volume. Antecipar a medição e recusa de D9 antes de ampliar a importação. D8 pode avançar em paralelo se não tocar nos mesmos contratos.
3. E2–E4 conforme os arquivos forem tocados. Priorizar F1 e F2 antes de Open Finance ou IA externa. Manter [visão de importação](../Importacoes-de-extratos.md), [previsão](../previsoes.md) e [UI otimista](../optimist-ui.md) como histórico.
