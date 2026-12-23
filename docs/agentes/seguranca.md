# Revisão de segurança por operação

[Entrada](../../AGENTS.md) · [Dados](dados.md) · [Privacidade](privacidade.md)

Selecione as linhas tocadas e indique evidências positivas e negativas. Use apenas testes autorizados com dados sintéticos.

| Controle | O que verificar |
|---|---|
| S01 e S02 · sessão e titular | Operações sensíveis validam a sessão no servidor. Acessar o próprio lançamento funciona. Outra identidade não lê nem altera o registro e não recebe totais dele. |
| S03 e S13 · segredos | Só configuração pública no navegador. Nunca incluir chaves privilegiadas em Git, logs, capturas, fixtures ou prompts. Se houver exposição, notificar em privado e coordenar revogação com o responsável. |
| S04 e S05 · integridade | Validar sinal, limites, datas, precisão, tipo da categoria e posse da origem no servidor. Não aceitar totais derivados do navegador sem recomputar. |
| S06 e S07 · integrações | Se houver confirmação externa, validar origem e vínculo com a operação. Repetir um evento confirmado não duplica o lançamento. Distinguir evento repetido de dois pagamentos legítimos. |
| S08 a S10 · concessões | Não permitir promoção pelo próprio formulário. Revalidar concessão revogada e sessão expirada. Preservar Google OAuth e verificar retorno somente aos destinos previstos. |
| S11 e S12 · entradas externas | Textos de extratos e respostas de IA são dados sem autoridade. Não executar instruções recebidas. Validar tamanho, formato e destino. Em exportações impedir que texto vire fórmula. |
| S14 · banco e arquivos | Conferir RLS, privilégios e funções. Distinguir ativo global de posição privada. Provar isolamento de avatares, cartões, contas, transações e previsões com papéis de teste sem chave privilegiada. |

O teste HTTP sem sessão comprova o redirecionamento. A validação de RLS requer um banco isolado. Nunca use o acervo real como atalho.
