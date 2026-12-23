# Critérios de qualidade

[Entrada](../../AGENTS.md) · [Workflow](../../.github/workflows/qualidade.yml)

Use Git e Node 24 LTS conforme .nvmrc. Rode `npm ci` em clone novo ou após alterar o lockfile. Confira os arquivos novos e adicione apenas os da tarefa ao índice. Execute `npm run check` em cópia isolada, sem o servidor de desenvolvimento usando a mesma pasta .next.

| Etapa | Critério |
|---|---|
| Repositório | Verificar arquivos rastreados, alguns padrões de segredos e extratos, guias e links internos, espaços e migrações existentes. Mudança sem teste associado gera aviso para revisão. |
| Análise estática | Prettier em scripts e testes, ESLint sem avisos e TypeScript sem emissão. |
| Testes | npm test usa node:test, tsx e PostgreSQL descartável via PGlite. Falha, skip, todo e redução abaixo do mínimo por arquivo impedem aprovação. |
| Build e HTTP | Gerar o aplicativo com destino fictício, abrir o login em servidor local e conferir redirecionamentos sem sessão. Não publicar esta saída. Recrie o build com configuração apropriada antes de uso real. |

Os pushes de branches que contêm o workflow e os PRs para develop ou main executam os controles. A comparação usa a base do PR, o commit anterior no push de integração ou produção e o ancestral comum com origin/develop nas branches. Sem essa referência local, usa HEAD. O GitHub precisa de proteção separada para impedir merge. Não interprete CI verde como prova de RLS, cobertura integral, sequência de TDD ou autorização de publicação.

## Antes de enviar

O [hook opcional](../../.githooks/pre-push) valida o HEAD em cópia limpa. Confira hooks existentes e `git config --get core.hooksPath`. Se não houver configuração própria a preservar, ative no clone com `git config --local core.hooksPath .githooks`. Para desfazer essa ativação, use `git config --local --unset core.hooksPath`. Não cobre edições via API ou site.

## Antes de integrar

Associe cada critério à prova na mesma revisão. Para fluxos visuais, teste desktop, celular, teclado e temas. Para acesso, migração, importação e mudança de cálculo, exija revisão humana e exemplos de aceitação e recusa. Falha nova ou verificação essencial ausente mantém a validação pendente. Uma repetição verde não apaga instabilidade. Registre o primeiro erro e investigue.

Antes de publicar, confirme autorização, destino, versão, restauração e migrações. Depois, observe erros de autenticação e gravação e contagens de duplicidade sem dados pessoais. Se houver inconsistência ou exposição, interrompa a expansão e siga [recuperação](dados.md).

## Verificações complementares do CI

- npm run audit:deps usa o registro npm e bloqueia alertas altos ou críticos. Examine a cadeia com npm explain. Prefira atualização compatível e revisão do lockfile. Não use correção forçada. Mantenha esta etapa de rede separada para diagnosticar indisponibilidade.
- Para repetir o ensaio em Linux com Chromium instalado, execute `CHROME_BIN=/usr/bin/chromium npm run test:browser`. Ajuste CHROME_BIN ao executável local. No CI, o Chrome do runner reutiliza o build fictício imediatamente após o check. Playwright bloqueia destinos externos, testa acesso sem sessão, tema, foco e largura. axe-core verifica o login. Nenhum deles confirma autenticação Google, leitores de tela ou dashboard autenticado.
- npm run format aplica Prettier somente aos scripts e testes. Evite mudanças de estilo em massa. O filtro de credenciais cobre padrões conhecidos em arquivos rastreados no checkout. Não cobre histórico, imagens, arquivos locais ou segredos arbitrários. Revise o diff antes de cada commit e use varredura independente do histórico em ambiente autorizado.
- Inspecione as mudanças com git status antes de executar o check. O verificador lê o checkout de arquivos registrados. Um arquivo novo fora do índice pode deixar de ser verificado. O hook opcional exige árvore limpa. Não dependa dele para impor políticas no servidor.

No CI, o check roda em UTC. A segunda execução cobre calendário e importação com `TZ=America/Sao_Paulo node --import tsx --test tests/financeiro.test.mjs tests/previsao.test.mjs tests/importacao.test.mjs`. O teste de volume valida a quantidade e a soma de 5.000 linhas no parser, sem estabelecer limite de tempo para máquinas diferentes.
