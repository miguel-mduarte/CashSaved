# Ponk · CashSaved

Gestão financeira pessoal em Next.js e Supabase. Veja [estado do produto](DOCUMENTACAO.md), [guia de contribuição](AGENTS.md) e [fluxo](WORKFLOW.md).

Use Git, Node 24 LTS e npm. A partir da raiz do repositório execute npm ci e npm run check. Os testes não precisam de conta Supabase. O build precisa acessar fonts.googleapis.com e fonts.gstatic.com para a Figtree. Consulte [qualidade](docs/agentes/qualidade.md) para os comandos e limites.

Para desenvolvimento, configure as variáveis de [.env.example](.env.example) no ambiente ou em .env.local ignorado. Use a URL e a chave publicável de um projeto de desenvolvimento separado, nunca service_role. Configure Google OAuth com retorno em http://localhost:3000/auth/callback. Execute npm run dev. O endereço local não garante isolamento do banco. Não publique o build gerado pelo check.
