# Critérios de qualidade

[Entrada](../../AGENTS.md) · [Workflow](../../.github/workflows/qualidade.yml)

Use Git e Node 22.18 ou mais recente na linha 22. Rode `npm ci` em clone novo ou após alterar o lockfile. Confira os arquivos novos e adicione apenas os da tarefa ao índice. Execute `npm run check` em cópia isolada, sem o servidor de desenvolvimento usando a mesma pasta .next.

| Etapa | Critério |
|---|---|
| Repositório | Verificar arquivos rastreados, alguns padrões de segredos e extratos, guias e links internos, espaços e migrações existentes. Mudança sem teste associado gera aviso para revisão. |
| Análise estática | ESLint sem erros e TypeScript sem emissão. Examinar os avisos e separar os preexistentes. |
| Testes | npm test usa o executor nativo do Node. Falha, skip, todo e redução abaixo do mínimo por arquivo impedem aprovação. |
| Build e HTTP | Gerar o aplicativo com destino fictício, abrir o login em servidor local e conferir redirecionamentos sem sessão. Não publicar esta saída. Recrie o build com configuração apropriada antes de uso real. |

Os pushes de branches que contêm o workflow e os PRs para develop ou main executam os controles. A comparação usa a base do PR, o commit anterior no push de integração ou produção e o ancestral comum com origin/develop nas branches. Sem essa referência local, usa HEAD. O GitHub precisa de proteção separada para impedir merge. Não interprete CI verde como prova de RLS, cobertura integral, sequência de TDD ou autorização de publicação.

## Antes de enviar

O [hook opcional](../../.githooks/pre-push) valida o HEAD em cópia limpa. Confira hooks existentes e `git config --get core.hooksPath`. Se não houver configuração própria a preservar, ative no clone com `git config --local core.hooksPath .githooks`. Para desfazer essa ativação, use `git config --local --unset core.hooksPath`. Não cobre edições via API ou site.

## Antes de integrar

Associe cada critério à prova na mesma revisão. Para fluxos visuais, teste desktop, celular, teclado e temas. Para acesso, migração, importação e mudança de cálculo, exija revisão humana e exemplos de aceitação e recusa. Falha nova ou verificação essencial ausente mantém a validação pendente. Uma repetição verde não apaga instabilidade. Registre o primeiro erro e investigue.

Antes de publicar, confirme autorização, destino, versão, restauração e migrações. Depois, observe erros de autenticação e gravação e contagens de duplicidade sem dados pessoais. Se houver inconsistência ou exposição, interrompa a expansão e siga [recuperação](dados.md).
