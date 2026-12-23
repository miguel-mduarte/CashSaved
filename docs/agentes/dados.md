# Dados e recuperação

[Entrada](../../AGENTS.md) · [Segurança](seguranca.md)

Antes de gravar, confirme o projeto efetivo do Supabase. Uma URL local ou uma prévia da Vercel pode compartilhar o banco comercial. Sem ambiente comprovadamente isolado e autorizado, use funções puras, substitutos locais e informações sintéticas. Registre os testes de banco como pendentes.

1. Confira o [schema](../../database/schema.sql) e a ordem das migrações. Nunca reescreva migrações que já chegaram à base. Adicione um novo arquivo com ordem inequívoca e alinhe o schema consolidado. Não reaplique todo o histórico no ambiente ativo.
2. Documente impacto nos dados anteriores, chaves, políticas, índices e compatibilidade com a versão anterior. Adicione estruturas compatíveis antes da mudança de cliente. Remova o legado só após validar todos os consumidores.
3. Em ambiente isolado, teste dois titulares fictícios e uma sessão ausente. Confira leitura, inclusão, edição, remoção e referências cruzadas. Simule repetição após falha e duas sessões editando o mesmo dado. Compare contagens e totais.
4. Para alterações destrutivas, exija autorização, cópia recuperável e restauração ensaiada. Diferencie reverter a aplicação de reparar registros. Em incidente, interrompa a expansão e comunique o responsável privadamente sem reproduzir segredos.

## Ensaio de banco

[Contratos locais](../../tests/banco.test.mjs) criam bancos em memória sem URL de rede. O primeiro aplica schema.sql. O segundo aplica 20260621_full_schema_reconcile.sql, insere um perfil sintético, repete a reconciliação e executa os incrementos posteriores em ordem lexical. Use AAAAMMDD_nome.sql posterior à última migração. O histórico anterior pressupõe tabelas existentes e não forma uma instalação desde zero. Os ensaios não comparam todos os objetos nem provam a situação da produção.

Para concorrência real ou mudança de Auth/Storage, use uma pasta descartável sem link remoto, Docker e Supabase CLI. Execute supabase init e supabase start nessa pasta. Confirme no supabase status que o destino PostgreSQL é local. Em base vazia, carregue apenas schema.sql com psql e ON_ERROR_STOP=1. Para testar atualização, use outra instância descartável na versão anterior e apenas seus incrementos. Nunca execute db push no ensaio.

Crie usuários sintéticos pela API Auth local. Use as sessões deles para testar permissões e arquivos. Em duas conexões simultâneas, pause a primeira operação antes de confirmar, envie a segunda e confira quantidade, saldo e erros após commit e após rollback. Teste repetição da mesma chave e chaves distintas. Pare a instância descartável com supabase stop. Não reutilize tokens, dados ou destinos publicados.

O teste de paridade compara nomes, tipos, nulabilidade e precisão numérica das colunas públicas, chaves estrangeiras, habilitação de RLS, expressões de políticas públicas e de Storage e privilégios de tabela para anon, authenticated e PUBLIC. Em UPDATE e ALL, PostgreSQL usa USING como WITH CHECK implícito. Índices, funções, gatilhos, defaults e bases antigas fora da reconciliação ainda exigem revisão própria. A pasta de migrações é exclusiva para incrementos SQL com data civil válida, sem subpastas.

## Supabase de teste do Ponk

Use Docker local, Node 24, npm ci e Supabase CLI 3.8.0 no PATH. Para instalar a CLI separadamente, use `npm install --prefix ../ponk-cli supabase@3.8.0` e acrescente `../ponk-cli/node_modules/.bin` ao PATH como caminho absoluto. A configuração fica em tests/local, sem vínculo com projeto hospedado. Use uma máquina de desenvolvimento isolada, sem publicar portas. Não copie as chaves exibidas pela CLI para o repositório.

Na raiz, com os serviços locais livres e sem variáveis do projeto hospedado, execute em Bash

```bash
unset NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export SUPABASE_TELEMETRY_DISABLED=1
(cd tests/local && supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor)
```

Apenas na primeira inicialização de uma base vazia, carregue o schema consolidado. Em caso de erro, não continue. Não reaplique o arquivo em volumes existentes.

```bash
docker exec -i supabase_db_ponk-test psql -X -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < database/schema.sql
docker exec supabase_db_ponk-test psql -X -U postgres -d postgres -c "notify pgrst, 'reload schema';"
```

Rode `node tests/local/isolamento.mjs` ou `CHROME_BIN=/usr/bin/chromium node tests/local/isolamento.mjs --browser` para incluir a revisão autenticada. O teste exige a API em 127.0.0.1:54321, cria duas contas fictícias por execução e não remove o histórico sintético. A variante de navegador inicia Next em porta local temporária. Evite outro Next na mesma pasta. Para parar preservando volumes, use `(cd tests/local && supabase stop)`.

Em redes que só permitem Docker Hub, use `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`. Neste computador o driver vfs exigiu consolidar localmente as camadas verificadas da imagem de PostgreSQL 17.12.0.012 para caber no disco. O proxy também devolveu 403 às sondas internas de Auth e Storage. Use `--ignore-health-check` apenas nesse cenário diagnosticado e confirme os serviços pela API e pelo ensaio autenticado. Nunca trate a opção como validação. Veja [decisão e reversão](../adr/002-integridade-e-importacao.md).
