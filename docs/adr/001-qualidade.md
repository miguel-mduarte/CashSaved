# 001 · Qualidade reproduzível e isolamento

Estado proposto para integração com develop.

Precisamos verificar as regras de um SaaS financeiro sem credenciais, dados reais ou um servidor pago. Um teste HTTP anônimo alcança a camada web. Ele não executa as políticas de uma sessão autenticada.

Mantemos node:test e um comando de verificação local e no CI. PostgreSQL em memória via PGlite executa o SQL versionado com papéis e contratos mínimos de Auth e Storage. Isso permite rodar casos negativos no notebook sem Docker. Um mock do cliente não provaria RLS. Exigir toda a pilha Supabase em cada teste aumentaria custo e tempo de preparação.

Limites: uma conexão serializada não reproduz concorrência real. Antes de mudar autenticação, migrações de dados ou deduplicação concorrente, complementar com Supabase CLI e duas conexões independentes em instalação descartável. Ver [dados](../agentes/dados.md). Para substituir o executor, preserve os casos de autorização e compare resultados em ambas as implementações antes de retirar a anterior.
