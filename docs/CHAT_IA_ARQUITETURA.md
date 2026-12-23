# ENSINA+ — Arquitetura do chat do Estúdio de Ensino

## Estado
Protótipo técnico isolado na branch `preview-prompt-mestre-ensino`. Não está publicado no aplicativo e não altera a função `generate-lesson` existente.

## Objetivo
Transformar o Estúdio de Ensino em uma conversa contextual. O formulário inicial envia tema, público, faixa etária, duração e demais escolhas; depois, cada mensagem continua a mesma conversa. O professor vê somente respostas normais do assistente.

## Segurança do prompt
O repositório do ENSINA+ é público. Portanto, o texto integral do prompt mestre **não deve ser armazenado no GitHub nem no JavaScript do navegador**. A função de servidor lê o prompt de uma variável secreta chamada `ENSINA_SYSTEM_PROMPT`. O professor nunca recebe esse valor.

## Provedor de IA em avaliação
O adaptador inicial usa o formato compatível com OpenAI do OpenRouter, com o roteador `openrouter/free`. A modalidade gratuita tem limites e disponibilidade variáveis; a página oficial consultada informa atualmente 50 requisições por dia no plano gratuito, sem garantia de capacidade ou permanência. Isso é adequado para um protótipo controlado, não para prometer uso ilimitado em produção.

- Chave guardada no Supabase como `OPENROUTER_API_KEY`.
- Prompt mestre guardado no Supabase como `ENSINA_SYSTEM_PROMPT`.
- Modelo configurável pelo servidor em `OPENROUTER_MODEL`, com padrão `openrouter/free`.
- Nenhuma chave ou prompt é enviado ao navegador.
- Sem saldo ou crédito comprado, o app deve parar e mostrar uma mensagem clara; não deve fazer fallback silencioso para modelo pago.

## Fluxo
1. O app autentica o professor usando a sessão Supabase existente.
2. O navegador chama a Edge Function `ensina-chat` com a mensagem, o histórico recente e os dados iniciais do formulário.
3. A Edge Function valida JWT e perfil ativo.
4. A função combina o prompt privado do servidor com o contexto e o histórico.
5. A função chama o provedor e devolve apenas o texto da resposta.
6. O app acrescenta a resposta ao histórico local da conversa.
7. Quando o professor pedir a versão final, o conteúdo aprovado pode ser organizado e salvo como aula existente.

## Contrato de chamada
Entrada:
- `message`: mensagem atual do professor.
- `history`: mensagens anteriores com papel `user` ou `assistant`.
- `context`: público, idade, tema, passagem, duração, objetivo, profundidade e observações disponíveis.

Saída:
- `reply`: texto normal para exibição no chat.
- `usage`: opcional, apenas metadados de consumo retornados pelo provedor; nunca inclui prompt.

## Proteções
- JWT obrigatório e perfil ativo.
- Limites de tamanho para mensagem, histórico e contexto.
- Somente papéis `user` e `assistant` aceitos no histórico enviado pelo cliente.
- O histórico é contexto, não instrução de sistema.
- O modelo não pode escolher outro provedor nem alterar o prompt.
- Não registrar conversas completas em logs.
- Rate limit por usuário deve ser acrescentado antes de liberar a todos os professores.
- A função não salva automaticamente uma aula; salvar continua sendo ação explícita do professor.

## Ainda necessário antes do teste real
1. Definir e inserir os dois segredos no Supabase.
2. Revisar o limite de requisições por professor.
3. Conectar a interface de chat em uma branch de preview.
4. Testar falhas, limites, continuidade e geração de aula.
5. Só depois decidir se a modalidade gratuita atende ao uso esperado.

## Importante
Esta branch contém apenas preparação técnica. A função ainda não foi implantada no projeto Supabase e a interface ainda não chama `ensina-chat`. A função `generate-lesson` em produção permanece intacta.
