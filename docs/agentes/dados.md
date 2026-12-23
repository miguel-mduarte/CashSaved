# Dados e recuperação

[Entrada](../../AGENTS.md) · [Segurança](seguranca.md)

Antes de gravar, confirme o projeto efetivo do Supabase. Uma URL local ou uma prévia da Vercel pode compartilhar o banco comercial. Sem ambiente comprovadamente isolado e autorizado, use funções puras, substitutos locais e informações sintéticas. Registre os testes de banco como pendentes.

1. Confira o [schema](../../database/schema.sql) e a ordem das migrações. Nunca reescreva migrações que já chegaram à base. Adicione um novo arquivo com ordem inequívoca e alinhe o schema consolidado. Não reaplique todo o histórico no ambiente ativo.
2. Documente impacto nos dados anteriores, chaves, políticas, índices e compatibilidade com a versão anterior. Adicione estruturas compatíveis antes da mudança de cliente. Remova o legado só após validar todos os consumidores.
3. Em ambiente isolado, teste dois titulares fictícios e uma sessão ausente. Confira leitura, inclusão, edição, remoção e referências cruzadas. Simule repetição após falha e duas sessões editando o mesmo dado. Compare contagens e totais.
4. Para alterações destrutivas, exija autorização, cópia recuperável e restauração ensaiada. Diferencie reverter a aplicação de reparar registros. Em incidente, interrompa a expansão e comunique o responsável privadamente sem reproduzir segredos.
