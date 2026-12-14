import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const cors = {
  "Access-Control-Allow-Origin": "https://alanwhatemp-art.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});
const clean = (v: unknown, max = 1000) => String(v ?? "").trim().slice(0, max);
const pick = <T>(items: T[], seed: number) => items[Math.abs(seed) % items.length];
const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "Entre na sua conta para preparar uma aula." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return json({ error: "Configuração do Supabase indisponível." }, 503);
    const sb = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await sb.auth.getUser();
    if (authError || !authData.user) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const { data: profile, error: profileError } = await sb.from("profiles").select("role,active").eq("id", authData.user.id).single();
    if (profileError || !profile?.active) return json({ error: "Perfil inativo ou sem autorização." }, 403);

    const input = await req.json();
    const theme = clean(input.theme, 180);
    const audience = input.audience === "criancas" ? "criancas" : "jovens";
    const age = clean(input.age_range, 60);
    const duration = Math.max(15, Math.min(180, Number(input.duration) || 50));
    const refs = clean(input.refs, 180);
    const passageText = clean(input.verse_text, 12000);
    const objective = clean(input.objective, 500);
    const depth = clean(input.depth, 80);
    const method = clean(input.method, 100);
    const doctrine = clean(input.doctrine, 500);
    const extra = clean(input.extra, 1000);
    const translation = clean(input.translation, 20).toUpperCase() === "NVI" ? "NVI" : "ACF";
    const surprise = Boolean(input.surprise);
    if (![theme, age, refs, objective, depth, method].every(Boolean)) {
      return json({ error: "Preencha tema, faixa etária, passagem bíblica, objetivo, profundidade e metodologia." }, 400);
    }

    const { data: knowledgeRows } = await sb.from("knowledge_cards")
      .select("title,category,summary,content,bible_references,teacher_note,certainty_note,source_name,source_url")
      .eq("status", "published").limit(80);
    const stopWords = new Set(["para","com","uma","uns","das","dos","que","por","como","sobre","quando","onde","mais","muito","entre","pela","pelo","seus","suas","esta","esse","essa","the","and"]);
    const topicTerms = [...new Set((theme + " " + objective + " " + refs).toLocaleLowerCase("pt-BR")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)
      .filter((w: string) => w.length > 3 && !stopWords.has(w)))];
    const relatedKnowledge = (knowledgeRows || []).map((card: any) => {
      const hay = [card.title, card.category, card.summary, card.content, ...(card.bible_references || [])]
        .join(" ").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const normalizedRefs = refs.toLocaleLowerCase("pt-BR").replace(/\\s+/g, " ").trim();
      const cardRefs = (card.bible_references || []).join(" ").toLocaleLowerCase("pt-BR").replace(/\\s+/g, " ").trim();
      const exactReference = normalizedRefs && cardRefs && (cardRefs.includes(normalizedRefs) || normalizedRefs.split(/[;,]/).some((ref: string) => ref.trim().length > 4 && cardRefs.includes(ref.trim())));
      const score = topicTerms.reduce((sum, term) => sum + (hay.includes(term) ? 1 : 0), 0) + (exactReference ? 12 : 0);
      return { card, score, exactReference: Boolean(exactReference) };
    }).filter((x: any) => x.score > 0).sort((a: any,b: any) => b.score-a.score).slice(0,3).map((x: any) => x.card);

    const { data: recent } = await sb.from("lessons").select("title,theme,methodology,created_at")
      .eq("created_by", authData.user.id).order("created_at", { ascending: false }).limit(12);
    const history = (recent || []).map((x: any) => clean(x.theme || x.title, 100)).filter(Boolean);
    const seed = hash([theme, refs, audience, age, String(recent?.length || 0), String(Date.now()).slice(-5)].join("|"));
    const openings = audience === "criancas"
      ? ["O objeto misterioso", "Uma escolha inesperada", "A missão da turma", "A pergunta que muda tudo", "Uma cena para descobrir"]
      : ["Uma pergunta desconfortável", "Um dilema real", "O detalhe que quase ninguém percebe", "Uma decisão sob pressão", "Uma investigação do texto"];
    const methods = [
      { name: "Investigação bíblica", intro: "A turma recebe pistas e precisa voltar ao texto para descobrir o que ele realmente diz.", steps: ["Apresente a pergunta central sem entregar a conclusão.", "Leia a passagem em voz alta e peça que todos acompanhem.", "Em duplas, localizem personagens, ações, repetições, contrastes e mudanças.", "Cada dupla apresenta uma descoberta e aponta onde a encontrou.", "Organize as descobertas em observação, compreensão e aplicação."] },
      { name: "Narrativa participativa", intro: "A turma acompanha o desenvolvimento da passagem e participa tomando decisões de interpretação.", steps: ["Apresente o cenário sem acrescentar fatos que não estejam no texto.", "Leia a passagem em blocos curtos, fazendo pausas em momentos-chave.", "Convide a turma a prever o que pode acontecer e depois compare com o texto.", "Destaque o que a passagem confirma e o que não permite afirmar.", "Conecte a mensagem à realidade dos participantes."] },
      { name: "Estações de descoberta", intro: "Pequenos grupos exploram diferentes aspectos da mesma passagem.", steps: ["Monte estações: contexto, personagens, conflito, mensagem e aplicação.", "Divida a turma em grupos e entregue uma pergunta para cada estação.", "Os grupos registram respostas com evidências do texto bíblico.", "Faça o rodízio ou a apresentação das descobertas.", "Feche construindo uma síntese coletiva."] },
      { name: "Debate orientado", intro: "Uma afirmação provoca reflexão, mas as respostas precisam ser fundamentadas na Bíblia.", steps: ["Apresente uma afirmação relacionada ao tema, sem tratá-la como verdade pronta.", "Peça que os participantes indiquem concordância, dúvida ou discordância.", "Leia a passagem e procure evidências que esclareçam a questão.", "Ouça diferentes leituras e corrija conclusões que extrapolem o texto.", "Cada participante registra uma conclusão e uma pergunta que permaneceu."] },
      { name: "Experiência prática", intro: "Uma atividade concreta cria uma ponte para a observação e a aplicação do texto.", steps: ["Proponha uma tarefa simples relacionada ao tema, sem antecipar a moral.", "Realize a atividade e pergunte o que foi percebido.", "Leia a passagem bíblica e identifique a ligação real com a experiência.", "Diferencie a ilustração da mensagem bíblica: a atividade não prova o texto.", "Conclua com uma aplicação específica e possível."] }
    ];
    const methodIndex = ({ historia: 1, dinamica: 4, debate: 3, teatro: 1, projeto: 2 } as Record<string, number>)[clean(input.method, 40)] ?? (Math.abs(seed) % methods.length);
    const methodChoice = methods[methodIndex];
    const opening = pick(openings, seed + 2);
    const activityNames = ["Mapa das escolhas", "Detetives do texto", "Caminho das decisões", "Vozes e perspectivas", "Desafio da prática"];
    const activity = pick(activityNames, seed + 5);
    const mins = [Math.max(3, Math.round(duration*.10)), Math.max(4, Math.round(duration*.15)), Math.max(8, Math.round(duration*.25)), Math.max(7, Math.round(duration*.20)), Math.max(5, Math.round(duration*.15))];
    const sum = mins.reduce((a,b)=>a+b,0);
    const scale = duration / sum;
    const blocks = mins.map(n => Math.max(2, Math.round(n*scale)));
    blocks[blocks.length-1] += duration - blocks.reduce((a,b)=>a+b,0);
    const audienceWord = audience === "criancas" ? "crianças" : "jovens/adolescentes";
    const voice = audience === "criancas"
      ? "Use frases claras, exemplos concretos e participação frequente. Não infantilize a verdade bíblica; explique palavras difíceis e acolha perguntas."
      : "Converse com respeito e profundidade, sem tom moralista. Dê espaço para dúvidas reais, argumentação e aplicação que não exponha ninguém.";
    const depthGuide = depth.toLowerCase().includes("profund") ? "Aprofundamento: observe o contexto imediato, o gênero literário, os personagens, a progressão do argumento e a relação com o restante do livro. Evite transformar um detalhe em doutrina." : "Profundidade: trabalhe o sentido principal com contexto suficiente, sem sobrecarregar a turma nem retirar a passagem de seu cenário.";
    const repeatNote = history.length
      ? "Temas já usados recentemente nesta conta: " + [...new Set(history)].slice(0,6).join("; ") + ". Esta proposta varia a abertura, a dinâmica e o caminho de participação; confira o histórico antes de salvar para evitar repetição."
      : "Ainda não há histórico recente de aulas nesta conta; esta proposta pode servir como primeiro registro para orientar futuras variações.";
    const childAge = age.toLowerCase();
    const childStage = /5\\s*(a|–|-|até)\\s*8|5 a 8|\\b5-8\\b/.test(childAge) ? "iniciais"
      : /9\\s*(a|–|-|até)\\s*12|9 a 12|\\b9-12\\b|10\\s*(a|–|-|até)\\s*12/.test(childAge) ? "intermediarias" : "mistas";
    const childAgeGuidance = childStage === "iniciais"
      ? "Priorize uma ideia por vez, frases curtas, leitura em pequenos trechos, apoio visual e respostas orais ou por desenho. Faça perguntas como: quem? o que aconteceu? o que aprendemos?"
      : childStage === "intermediarias"
      ? "As crianças já podem comparar atitudes, organizar acontecimentos, localizar pistas no texto e explicar motivos simples. Use desafios em equipe, escolhas e perguntas de causa e consequência."
      : "Como a turma reúne idades diferentes, apresente a mesma verdade em camadas: perguntas concretas para os menores e desafios de comparação, justificativa e aplicação para os maiores. Forme duplas colaborativas sem deixar os mais novos apenas observando.";
    const childTeaching = audience === "criancas"
      ? childAgeGuidance + " Evite abstrações longas, debates excessivamente teóricos e atividades que dependam de leitura autônoma avançada."
      : "Trate os jovens como participantes capazes de pensar criticamente. Explore contexto histórico-literário, tensões do texto, interpretações possíveis e seus limites. Convide-os a argumentar com respeito, comparar ideias com evidências bíblicas e relacionar o ensino a decisões reais, sem moralismo ou exposição pessoal.";
    const childObjective = audience === "criancas"
      ? "Ao final, cada criança deverá conseguir contar com suas palavras a ideia principal da passagem, reconhecer pelo menos um detalhe que a sustenta e citar uma atitude simples que pode praticar."
      : "Ao final, cada jovem deverá explicar a ideia central e seu contexto, sustentar a interpretação com evidências da passagem, reconhecer uma leitura equivocada possível e formular uma aplicação responsável para uma situação concreta.";
    const childOpening = audience === "criancas"
      ? "Comece com um objeto, imagem, pergunta de curiosidade ou pequena situação concreta ligada a " + theme + ". Não entregue a resposta. Pergunte o que a turma percebe e registre duas ou três hipóteses para conferir durante a leitura bíblica."
      : "Apresente uma situação realista ligada a " + theme + " que envolva uma escolha, pressão ou conflito de valores. Pergunte quais respostas parecem convincentes e quais pressupostos estão por trás delas. Avise que as respostas serão examinadas à luz do texto, não julgadas pela popularidade.";
    const childReading = audience === "criancas"
      ? (passageText ? "Leia o texto fornecido em pequenos blocos. Após cada trecho, peça que as crianças encontrem no próprio texto quem aparece, o que aconteceu e qual detalhe chamou atenção. Explique palavras difíceis sem acrescentar acontecimentos. Ao final, reconstruam a sequência e expressem a ideia principal com suas palavras." : "Leia " + refs + " diretamente na Bíblia, em pequenos blocos. Peça que as crianças encontrem quem aparece, o que acontece e qual detalhe chamou atenção. Como o texto integral não foi enviado ao gerador, não apresente uma sequência pronta sem conferi-la na passagem.")
      : (passageText ? "Leia o texto fornecido junto com os parágrafos anteriores e posteriores. Marquem palavras-chave, conectivos, contrastes, repetições, destinatários e o problema tratado. Separem observação, interpretação e aplicação; cada conclusão precisa apontar para uma evidência textual." : "Leia " + refs + " integralmente, incluindo o contexto anterior e posterior. Marquem palavras-chave, conectivos, contrastes, repetições, destinatários e o problema tratado. Como o texto não foi enviado ao gerador, não aceite afirmações específicas sem conferir a passagem; cada conclusão precisa apontar para uma evidência textual.");
    const childDevelopment = audience === "criancas"
      ? "Conte e explique a passagem com começo, desenvolvimento e conclusão, usando linguagem cotidiana e exemplos que a criança reconheça. Faça pausas para verificar compreensão. Relacione cada explicação a um detalhe realmente presente no texto. Trabalhe uma verdade central, em vez de acumular muitas lições."
      : "Construa a explicação em três camadas: contexto original, argumento/verdade central e implicações atuais. Apresente termos relevantes, explique por que o contexto altera a leitura e confronte interpretações superficiais com evidências. Inclua espaço para objeções honestas e perguntas difíceis; não force respostas quando o texto não oferece uma.";
    const childActivity = audience === "criancas"
      ? "1. Entregue cartões com cenas ou acontecimentos que estejam realmente presentes na passagem (ou peça que as crianças os desenhem). 2. Em grupo, organizem a sequência. 3. Para cada cartão, encontrem o trecho bíblico correspondente. 4. Escolham a ideia central e expliquem com palavras próprias. 5. Cada criança escolhe uma atitude pequena e possível para praticar."
      : "1. Apresente um caso fictício, plausível e próximo da realidade juvenil, relacionado ao tema. 2. Em grupos, identifiquem a tensão ou decisão central. 3. Voltem à passagem e selecionem evidências que orientem a análise. 4. Cada grupo apresenta uma proposta, seus fundamentos e limites. 5. A turma avalia se a aplicação respeita o contexto bíblico e considera consequências reais.";
    const childQuestions = audience === "criancas"
      ? "- Quem aparece nesta passagem?\n- O que aconteceu primeiro e depois?\n- Qual detalhe mostra o que aprendemos?\n- O que essa pessoa fez que podemos compreender?\n- Qual atitude simples podemos praticar nesta semana?"
      : "- Qual problema ou tensão o texto está enfrentando em seu contexto?\n- Que palavras ou argumentos sustentam a ideia central?\n- Que interpretação comum não se sustenta quando lemos o contexto?\n- Como essa passagem conversa com outras partes da Bíblia sem ser retirada de seu sentido?\n- O que muda numa decisão concreta se levarmos esse ensino a sério?\n- Que dúvida permanece e precisa de pesquisa responsável?";
    const childAssessment = audience === "criancas"
      ? "Peça que cada criança conte, desenhe ou escolha um cartão para completar: “A passagem ensina…”. Confira se ela entendeu a ideia principal, e não apenas decorou uma frase. Finalize com uma atitude simples que consiga explicar."
      : "Peça uma síntese individual: ideia central, duas evidências textuais, uma interpretação que deve ser evitada e uma aplicação concreta. Avalie a qualidade da justificativa e a coerência com o contexto, não se o jovem repetiu a opinião do professor.";
    const childApplication = audience === "criancas"
      ? "Escolha uma atitude pequena, observável e possível para a idade, ligada ao objetivo: " + objective + " Dê um exemplo concreto e pergunte como a criança poderia agir em casa, na escola ou com amigos. Não transforme a aplicação em cobrança ou exposição."
      : "Proponha uma decisão ou prática concreta relacionada ao objetivo: " + objective + " Convide cada jovem a avaliar como o ensino influencia escolhas, amizades, responsabilidade e convivência. Permita reflexão pessoal sem exigir relatos íntimos ou compromissos públicos.";
    const centralTruth = objective;
    const passageGuidance = passageText
      ? "O texto bíblico foi fornecido pelo professor. Confira cada observação específica diretamente nele; não acrescente cenário, intenção ou fala que o trecho não apresente."
      : "A referência foi informada, mas o texto integral não foi fornecido ao gerador. Esta versão não afirma detalhes específicos da passagem. O professor deve ler o texto e confirmar as evidências antes de ensinar.";
    const passageStudy = passageText
      ? "**Texto fornecido para estudo:**\\n" + passageText + "\\n\\n**Roteiro de observação:** identifique quem fala, a quem se dirige, o que acontece ou é argumentado, quais palavras se repetem, quais contrastes aparecem e como a unidade termina. Registre cada descoberta com a frase ou versículo que a sustenta."
      : "**Antes de concluir a interpretação:** leia " + refs + " na tradução " + translation + " e registre: (1) o que vem antes e depois; (2) quem fala e a quem; (3) o assunto ou problema tratado; (4) a ideia que o próprio texto enfatiza; (5) quais conclusões não podem ser afirmadas apenas com essa passagem. Não transforme este roteiro em fatos sobre o texto.";
    const methodSteps = methodChoice.steps.map((step: string, i: number) => (i + 1) + ". " + step).join("\n");
    const icebreakerOptions = audience === "criancas" ? [
      { title: "A pista escondida", instruction: "Mostre um objeto ou imagem ligado ao tema. Peça que cada criança diga o que percebe e qual pergunta gostaria de fazer antes de ler a passagem." },
      { title: "Verdade ou hipótese?", instruction: "Leia três afirmações curtas sobre a situação do tema. A turma identifica o que já sabe e o que precisa conferir no texto bíblico." },
      { title: "Complete a cena", instruction: "Apresente uma situação incompleta relacionada ao tema. As crianças sugerem finais diferentes; depois, descubram o que a passagem realmente conta." }
    ] : [
      { title: "Dilema sem resposta pronta", instruction: "Apresente uma situação cotidiana ligada ao tema, com duas escolhas defensáveis. Cada pessoa explica o critério que usaria, sem precisar relatar experiências pessoais." },
      { title: "Concordo, discordo, preciso pensar", instruction: "Leia uma afirmação provocativa relacionada ao tema. Os participantes escolhem uma posição e justificam o motivo; guardem a conclusão para depois da leitura bíblica." },
      { title: "O que ficou fora da história?", instruction: "Mostre uma frase ou conclusão popular sobre o tema. Pergunte quais informações seriam necessárias para avaliar se ela é realmente bíblica." }
    ];
    const studyPaths = audience === "criancas" ? [
      { title: "Descobrir a história", detail: "Reconstruam a sequência dos acontecimentos, identifiquem personagens e localizem no texto o detalhe que sustenta a verdade central." },
      { title: "Entender as escolhas", detail: "Compare atitudes dos personagens sem rotular pessoas. Pergunte o que aconteceu, quais consequências aparecem no texto e o que podemos aprender." },
      { title: "Levar para o cotidiano", detail: "Conecte a verdade central a situações simples da escola, da família e das amizades, sem transformar a aplicação em cobrança." }
    ] : [
      { title: "Contexto e interpretação", detail: "Investiguem o contexto histórico-literário, os destinatários quando conhecidos, os parágrafos anteriores e posteriores, o gênero, o argumento e as palavras-chave. Separem observação, interpretação e aplicação." },
      { title: "Tensão e perspectivas", detail: "Identifiquem o conflito, as diferentes perspectivas presentes no texto e as perguntas difíceis que ele levanta. Avaliem interpretações alternativas com evidências, não com preferência pessoal." },
      { title: "Fé e decisões reais", detail: "Relacionem a verdade central a dilemas atuais, considerando princípios bíblicos, consequências e limites da aplicação. Não exijam exposição de histórias íntimas." }
    ];
    const dynamicOptions = audience === "criancas" ? [
      { title: "Linha do tempo viva", steps: "1. Separe cartões com acontecimentos que estejam realmente na passagem. 2. Em equipe, organizem a sequência. 3. Para cada cartão, encontrem o versículo correspondente. 4. Expliquem a verdade central com palavras próprias." },
      { title: "Detetives de detalhes", steps: "1. Entregue cartões com perguntas: quem, onde, o que aconteceu e qual detalhe se repete. 2. As crianças procuram as respostas no texto. 3. Cada equipe apresenta uma descoberta e mostra a evidência." },
      { title: "Uma atitude possível", steps: "1. Apresente situações cotidianas adequadas à idade. 2. Em grupo, escolham uma atitude coerente com o ensino. 3. Expliquem como a passagem orienta essa escolha. 4. Cada criança registra uma pequena ação possível." }
    ] : [
      { title: "Estudo de caso", steps: "1. Apresente um caso fictício plausível ligado ao tema. 2. Os grupos identificam o dilema e os valores em tensão. 3. Selecionam evidências da passagem. 4. Apresentam uma resposta, seus fundamentos e seus limites." },
      { title: "Painel de interpretações", steps: "1. Apresente duas leituras possíveis de uma questão do tema. 2. Os grupos procuram evidências e contexto. 3. Cada grupo explica o que o texto sustenta e o que não permite afirmar. 4. A turma constrói uma síntese fundamentada." },
      { title: "Da passagem à decisão", steps: "1. Cada grupo recebe uma situação cotidiana fictícia. 2. Identifica quais princípios da passagem se aplicam. 3. Propõe uma decisão e considera consequências. 4. Explica como evitar usar o texto fora de contexto." }
    ];
    const reflectionQuestions = audience === "criancas" ? [
      "Que detalhe da passagem ajuda a entender a mensagem?",
      "O que aprendemos com o que aconteceu na história?",
      "Como podemos praticar essa verdade em uma situação do nosso dia?"
    ] : [
      "Qual é a ideia central da passagem e quais evidências do contexto sustentam essa leitura?",
      "Que interpretação superficial ou comum precisa ser revista quando lemos o texto inteiro?",
      "Que decisão concreta pode mudar à luz desse ensino, e quais limites devemos respeitar ao aplicá-lo?"
    ];

    const ageOpening = audience === "criancas"
      ? "Comece com um objeto, imagem ou pequena situação ligada ao tema. Deixe as crianças observarem e levantarem hipóteses; não revele a mensagem ainda."
      : "Apresente um dilema realista ligado ao tema. Ouça respostas diferentes sem expor ninguém e guarde a questão para ser examinada pela passagem.";
    const connectedActivity = audience === "criancas"
      ? "1. Entregue cartões com acontecimentos presentes na passagem ou peça que as crianças os desenhem.\n2. Em grupo, organizem a sequência.\n3. Para cada parte, encontrem o trecho bíblico correspondente.\n4. Peçam que expliquem como cada descoberta se liga à verdade central.\n5. Cada criança escolhe uma atitude pequena e possível para praticar."
      : "1. Apresente um caso fictício e plausível relacionado ao tema.\n2. Em grupos, identifiquem a tensão ou decisão central.\n3. Voltem à passagem e selecionem evidências que orientem a análise.\n4. Cada grupo apresenta uma resposta, seus fundamentos e limites.\n5. A turma avalia se a aplicação respeita o contexto bíblico.";
    let content = [
      "# " + theme,
      "**Estudo bíblico para:** " + audienceWord + " · **Faixa etária:** " + age + " · **Duração:** " + duration + " minutos",
      "",
      "## Texto-base",
      "**" + refs + "** — Leia a passagem diretamente na Bíblia, na tradução " + translation + ". Inclua os parágrafos anteriores e posteriores para compreender o contexto.",
      "",
      "## Texto bíblico e investigação da passagem",
      passageGuidance,
      passageStudy,
      "",
      "## Verdade central da aula",
      centralTruth,
      "",
      "## Objetivo de aprendizagem",
      childObjective,
      "",
      "## Versículos de apoio",
      "Use outras referências somente quando realmente ajudarem a esclarecer a verdade central. Compare cada texto em seu próprio contexto; não use versículos isolados como frases de efeito.",
      "",
      "## Três ideias de quebra-gelo",
      icebreakerOptions.map((item: any, i: number) => "**" + (i + 1) + ". " + item.title + "** — " + item.instruction).join("\\n\\n"),
      "**Pergunta de entrada:** O que você já pensa sobre " + theme.toLowerCase() + "? O que ainda gostaria de descobrir?",
      "",
      "## Desenvolvimento bíblico",
      "**1. Observe:** " + childReading,
      "**2. Compreenda:** " + childDevelopment,
      "**3. Conecte:** retome a verdade central e mostre quais detalhes da passagem sustentam essa compreensão. Diferencie o que o texto afirma, o que interpretamos e como aplicamos hoje.",
      "## Três caminhos para conduzir o estudo",
      studyPaths.map((item: any, i: number) => "**Caminho " + (i + 1) + " — " + item.title + "**\\n" + item.detail).join("\\n\\n"),
      "",
      "## Estratégia de ensino — " + methodChoice.name,
      methodChoice.intro,
      methodSteps,
      "",
      "## Três perguntas para pensar e conversar",
      reflectionQuestions.map((q: string, i: number) => (i + 1) + ". " + q).join("\\n"),
      "",
      "## Três dinâmicas para escolher",
      dynamicOptions.map((item: any, i: number) => "**Dinâmica " + (i + 1) + " — " + item.title + "**\\n" + item.steps).join("\\n\\n"),
      "",
      "## Aplicação para a vida",
      childApplication,
      "",
      "## Como perceber se aprenderam",
      childAssessment,
      "",
      "## Distribuição do tempo",
      "| Etapa | Tempo |",
      "|---|---:|",
      "| Quebra-gelo e pergunta inicial | " + blocks[0] + " min |",
      "| Leitura e compreensão | " + blocks[1] + " min |",
      "| Desenvolvimento bíblico | " + blocks[2] + " min |",
      "| Estratégia e atividade | " + blocks[3] + " min |",
      "| Aplicação e encerramento | " + blocks[4] + " min |",
      "Os blocos somam " + duration + " minutos. Preserve o tempo de leitura e compreensão; se necessário, reduza uma atividade complementar.",
      "",
      "## Dica para o professor",
      voice + " " + childTeaching,
      "Não obrigue ninguém a compartilhar experiências pessoais. Acolha dúvidas honestas e não apresente como fato algo que a passagem não informa.",
      "",
      "## Preparação extra do professor",
      "Antes da aula, confira o contexto de " + refs + ", identifique quem fala, a quem, em que situação e qual é a ideia principal demonstrável. Compare a verdade central proposta (" + centralTruth + ") com as evidências reais da passagem; se o texto não sustentar a formulação, ajuste-a. " + depthGuide,
      "Se houver dúvida sobre contexto, autoria, data, geografia ou significado de uma palavra, pesquise em comentário bíblico confiável e registre a fonte.",
      "",
      "### Três dicas para conduzir",
      audience === "criancas"
        ? "1. Desperte a curiosidade com um objeto ou imagem, sem entregar a resposta.\n2. Leia em trechos curtos e convide as crianças a encontrar detalhes no texto.\n3. Peça que contem ou desenhem a verdade central com suas próprias palavras."
        : "1. Comece com um dilema próximo da realidade juvenil, sem constranger participantes.\n2. Peça evidências bíblicas para sustentar cada interpretação.\n3. Termine relacionando a verdade central a uma decisão concreta e responsável.",
      "",
      "### Pesquisa pessoal — somente para o professor",
      "1. Leia a unidade completa e registre o que vem antes e depois.\n2. Investigue uma palavra, repetição ou contraste importante.\n3. Compare uma passagem relacionada sem retirar nenhum texto de seu contexto.\n4. Prepare uma resposta fundamentada para uma pergunta difícil que possa surgir.",
      relatedKnowledge.length
        ? "\n### Conteúdos da biblioteca relacionados\n" + relatedKnowledge.map((card: any, i: number) =>
            (i + 1) + ". **" + clean(card.title, 120) + "** — " + clean(card.summary, 360) +
            (card.bible_references?.length ? " Referências: " + card.bible_references.join(", ") + "." : "") +
            (card.teacher_note ? " Atenção: " + clean(card.teacher_note, 280) : "") +
            " Fonte: " + clean(card.source_name, 100) + " (" + clean(card.source_url, 240) + ")."
          ).join("\n")
        : "Ainda não há cartão publicado diretamente relacionado a este tema. O professor pode registrar uma descoberta fundamentada e sugeri-la à biblioteca."
    ].join("\n\n");
    return json({ content, engine: "ensina-plus-local", model: null });
  } catch (_error) {
    console.error("generate-lesson failed:", _error);
    return json({ error: "Não foi possível montar a aula. Confira os campos e tente novamente." }, 500);
  }
});