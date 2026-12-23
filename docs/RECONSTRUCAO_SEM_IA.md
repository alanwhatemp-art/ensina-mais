# ENSINA+ — reconstrução sem IA

## Objetivo
Construir um aplicativo de ensino bíblico completo sem depender de modelos de IA, APIs pagas ou serviços externos de geração de texto. O sistema deve combinar uma biblioteca editorial revisada, filtros, regras explícitas e ferramentas de edição.

## Segurança do desenvolvimento
- Branch de trabalho: `reconstrucao-sem-ia`.
- A branch principal `main` não foi alterada.
- Não implantar alterações no Supabase de produção sem revisão e autorização.
- Não remover tabelas, funções ou dados existentes durante a reconstrução.
- O protótipo `estudio-sem-ia-preview.html` é independente e não está conectado ao login nem ao banco Supabase.

## Módulos e entregas

### 1. Estúdio de Aulas
Primeiro protótipo em `estudio-sem-ia-preview.html`.
- Público: Crianças ou Jovens.
- Faixa etária, tema, passagem bíblica, duração e objetivo.
- Eixos temáticos selecionáveis.
- Montagem por regras com conteúdo editorial previamente cadastrado.
- Seções editáveis: objetivo, tema, bases bíblicas e contexto, desenvolvimento, perguntas, quebra-gelo, dinâmica, aplicação e orientação ao professor.
- Salvar, abrir, editar e imprimir/gerar PDF no navegador.

Limitação conhecida: os estudos salvos nesta primeira versão ficam no armazenamento local do navegador. Não sincronizam entre dispositivos e não são visíveis para outros professores.

### 2. Biblioteca editorial
Estruturar conteúdos em registros independentes:
- temas e subtemas;
- passagens e referências ACF;
- contexto histórico, literário e bíblico;
- verdade central e objetivos;
- perguntas de observação, interpretação e aplicação;
- quebra-gelos e dinâmicas;
- materiais, duração, tamanho de grupo e faixa etária;
- fontes e revisão editorial.

Cada conteúdo deve ter identificador, status, versão, autor/revisor e data de revisão. Não apresentar texto bíblico integral sem fonte/licença apropriada; usar referências e explicações próprias.

### 3. Motor de regras
O motor não inventa conteúdo. Ele seleciona e ordena itens cadastrados de acordo com:
- público e faixa etária;
- objetivo da aula;
- tema e passagem;
- duração disponível;
- materiais e tamanho da turma;
- conteúdos usados recentemente, para reduzir repetição.

Quando não houver material compatível, informar que a biblioteca precisa ser ampliada; não preencher com conteúdo genérico fingindo personalização.

### 4. Integração com a aplicação
Após validar a experiência:
- incorporar o Estúdio ao app autenticado existente;
- salvar estudos na tabela de aulas/estudos já utilizada, após conferir o esquema real;
- associar estudos ao professor e à turma com as permissões já existentes;
- manter rascunhos, edição, seleção, aprovação e histórico;
- testar RLS e permissões antes de publicar.

### 5. Outros módulos
- Biblioteca de estudos e materiais.
- Turmas e planejamento.
- Registro de aula ministrada e continuidade entre professores.
- Laboratório de Dinâmicas.
- Radar de Necessidades.
- Estúdio de Culto e Trilhas.
- Calendário bíblico e editorial.
- Administração de professores e revisão de conteúdo.

## Critérios de aceite
- Nenhuma chamada para Gemini, OpenAI API, OpenRouter ou outro serviço de IA.
- Nenhum segredo ou chave de serviço no frontend.
- Ações de salvar, editar, excluir, imprimir e recuperar precisam ser testadas.
- Estudos e dados de um professor não podem aparecer para outro sem permissão.
- O aplicativo deve continuar responsivo em celular e computador.
- A publicação em produção só ocorre depois de validação da branch e autorização.

## Próxima etapa técnica
Validar o protótipo com cenários de Crianças e Jovens; depois desenhar o catálogo de dados e integrar ao Supabase sem alterar o fluxo de autenticação existente.
