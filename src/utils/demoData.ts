import type {
  EssayRecord,
  EssayTopic,
  SchoolWorkProject,
  SeminarProject,
  WorkFormat,
} from '../shared/types';

export const ENEM_TOPICS_BANK: EssayTopic[] = [
  {
    id: 'tema-educacao-digital',
    title: 'Desafios da educação digital e cidadania nas escolas públicas brasileiras',
    axis: 'Educação e Tecnologia',
    yearTag: 'ENEM · Atualidades',
    promptCommand:
      'A partir da leitura dos textos motivadores e com base nos conhecimentos construídos ao longo de sua formação, redija um texto dissertativo-argumentativo em modalidade escrita formal da língua portuguesa sobre o tema "Desafios da educação digital e cidadania nas escolas públicas brasileiras", apresentando proposta de intervenção que respeite os direitos humanos.',
    motivators: [
      'Texto I: Dados do Cetic.br mostram que, embora a maioria das escolas urbanas possua conexão à internet, menos da metade dispõe de velocidade adequada para uso pedagógico simultâneo em sala de aula.',
      'Texto II: A Base Nacional Comum Curricular (BNCC) prevê a cultura digital como competência geral, exigindo letramento midiático para combater desinformação e ampliar oportunidades no mundo do trabalho.',
    ],
  },
  {
    id: 'tema-juventude-trabalho-tecnico',
    title: 'Caminhos para valorizar o ensino técnico e a inserção profissional dos jovens',
    axis: 'Trabalho e Formação',
    yearTag: 'ENEM / ETEC / IF',
    promptCommand:
      'Redija um texto dissertativo-argumentativo sobre "Caminhos para valorizar o ensino técnico e a inserção profissional dos jovens no Brasil contemporâneo", apresentando proposta de intervenção detalhada.',
    motivators: [
      'Texto I: Países da OCDE registram mais de 40% dos estudantes do ensino médio integrados à educação profissional e tecnológica; no Brasil, o percentual ainda gira em torno de 11%.',
      'Texto II: Escolas técnicas estaduais e Institutos Federais apresentam índices elevados de empregabilidade, mas enfrentam evasão quando o estudante precisa trabalhar em subempregos antes de concluir o curso.',
    ],
  },
  {
    id: 'tema-saude-mental-adolescentes',
    title: 'Impactos da hiperconectividade na saúde mental de adolescentes brasileiros',
    axis: 'Saúde e Sociedade',
    yearTag: 'ENEM · Bem-estar',
    promptCommand:
      'Apresente um texto dissertativo-argumentativo analisando os "Impactos da hiperconectividade na saúde mental de adolescentes brasileiros" e proponha medidas viáveis de enfrentamento.',
    motivators: [
      'Texto I: Pesquisas pediátricas apontam aumento de distúrbios do sono e ansiedade associados ao uso prolongado de redes sociais baseadas em algoritmos de comparação estética.',
      'Texto II: A Lei nº 14.819/2024 instituiu a Política Nacional de Atenção Psicossocial nas Comunidades Escolares, integrando psicólogos e orientadores educacionais à rede de ensino.',
    ],
  },
  {
    id: 'tema-transicao-energetica',
    title: 'O papel das cidades sustentáveis na transição energética brasileira',
    axis: 'Meio Ambiente',
    yearTag: 'ENEM · Sustentabilidade',
    promptCommand:
      'Elabore uma redação dissertativo-argumentativa sobre "O papel das cidades sustentáveis na transição energética brasileira", articulando repertório sociocultural pertinente.',
    motivators: [
      'Texto I: Apesar da matriz elétrica majoritariamente renovável, o transporte urbano brasileiro ainda depende fortemente de combustíveis fósseis, gerando ilhas de calor e doenças respiratórias.',
      'Texto II: Projetos de microgeração solar comunitária e corredores verdes escolares demonstram redução de custos públicos e engajamento cidadão.',
    ],
  },
  {
    id: 'tema-invisibilidade-idoso',
    title: 'Desafios para garantir o cuidado e a autonomia da pessoa idosa no Brasil',
    axis: 'Direitos Humanos',
    yearTag: 'ENEM · Demografia',
    promptCommand:
      'Redija um texto dissertativo-argumentativo sobre "Desafios para garantir o cuidado e a autonomia da pessoa idosa no Brasil", respeitando os direitos humanos.',
    motivators: [
      'Texto I: Segundo o Censo Demográfico do IBGE, a população com 60 anos ou mais cresceu mais de 50% em pouco mais de uma década, exigindo novas políticas de cuidado.',
      'Texto II: O Estatuto da Pessoa Idosa assegura prioridade no atendimento em saúde, mobilidade urbana acessível e convivência intergeracional.',
    ],
  },
];

export const DEMO_ESSAY_RECORD: EssayRecord = {
  id: 'demo-essay-01',
  userId: 'demo-visitor',
  topicId: 'tema-educacao-digital',
  topicTitle: 'Desafios da educação digital e cidadania nas escolas públicas brasileiras',
  title: 'Entre a conectividade e a cidadania crítica na escola pública',
  content: `Na obra "Pedagogia da Autonomia", o educador Paulo Freire defende que ensinar exige respeito aos saberes do educando e estímulo à leitura crítica da realidade. Sob essa ótica, embora a presença da tecnologia no cotidiano dos jovens seja crescente, a efetivação da educação digital nas escolas públicas brasileiras ainda enfrenta graves entraves. Esse cenário decorre não apenas da desigualdade de infraestrutura entre regiões, mas também da carência de formação docente voltada ao letramento midiático.

Em primeiro plano, é imperativo analisar como o déficit estrutural aprofunda a exclusão educacional. Segundo levantamento do Cetic.br, muitas instituições públicas ainda contam com banda larga insuficiente para atividades simultâneas, transformando laboratórios de informática em espaços ociosos. Dessa forma, enquanto estudantes da rede privada exploram simuladores, programação e pesquisa orientada, parte expressiva dos alunos da escola pública permanece restrita ao acesso limitado por dados móveis pessoais, o que compromete o cumprimento da competência digital prevista na Base Nacional Comum Curricular.

Ademais, a ausência de formação continuada para os professores dificulta a transformação da tecnologia em ferramenta de cidadania. Como observa o sociólogo Zygmunt Bauman ao tratar da modernidade líquida, o excesso de informações sem mediação crítica gera superficialidade e vulnerabilidade à desinformação. Consequentemente, sem oficinas práticas que articulem professores, bibliotecas e projetos escolares na análise de fontes confiáveis, a internet deixa de potencializar a autonomia intelectual e passa a reproduzir bolhas informacionais.

Portanto, medidas integradas são necessárias para democratizar a educação digital cidadã. Cabe ao Ministério da Educação, em parceria com as secretarias estaduais e municipais, ampliar a conectividade de alta velocidade nas escolas públicas por meio de programas de banda larga escolar e entrega de equipamentos de uso coletivo, além de ofertar cursos remunerados de letramento midiático aos docentes. Tais ações devem ocorrer anualmente, com monitoramento transparente de metas, a fim de formar jovens críticos, autônomos e preparados para os desafios do século XXI.`,
  wordCount: 306,
  lineCount: 25,
  tutorModeUsed: true,
  createdAt: '2026-10-12T14:20:00.000Z',
  updatedAt: '2026-10-12T14:20:00.000Z',
  correction: {
    totalScore: 920,
    generalFeedback:
      'Excelente domínio do gênero dissertativo-argumentativo. A tese apresenta recorte claro (infraestrutura e formação docente), os dois parágrafos de desenvolvimento sustentam o argumento com repertório legitimado e a proposta de intervenção contempla os 5 elementos exigidos pelo ENEM.',
    competencies: [
      {
        competency: 'C1',
        title: 'Domínio da norma padrão da língua portuguesa',
        score: 180,
        strengths: 'Vocabulário preciso, pontuação adequada e uso correto de crase e concordância verbal.',
        deviations: 'Pequena repetição do termo "escolas públicas" entre o 1º e o 2º parágrafo; pode variar com "rede pública de ensino".',
        actionStep: 'Substituir repetições próximas por sinônimos ou pronomes coesivos na revisão final.',
      },
      {
        competency: 'C2',
        title: 'Compreensão do tema e uso de repertório sociocultural',
        score: 200,
        strengths: 'Repertório produtivo e legitimado com Paulo Freire, BNCC, dados do Cetic.br e Zygmunt Bauman articulados ao tema.',
        deviations: 'Nenhum desvio estrutural; todos os elementos do recorte temático foram contemplados.',
        actionStep: 'Manter a estratégia de conectar cada citação diretamente à realidade escolar brasileira.',
      },
      {
        competency: 'C3',
        title: 'Seleção, organização e defesa de argumentos',
        score: 180,
        strengths: 'Projeto de texto estratégico: tese bipartite no 1º parágrafo espelhada exatamente nos dois desenvolvimentos.',
        deviations: 'No 3º parágrafo, o exemplo prático de oficinas poderia explicitar mais claramente como o letramento combate fake news.',
        actionStep: 'Inserir um exemplo concreto de checagem de fatos ou curadoria de fontes no D2.',
      },
      {
        competency: 'C4',
        title: 'Coesão e articulação entre parágrafos e períodos',
        score: 200,
        strengths: 'Uso variado e preciso de operadores argumentativos ("Em primeiro plano", "Dessa forma", "Ademais", "Portanto").',
        deviations: 'Coesão inter e intraparágrafos bem estruturada, sem saltos lógicos.',
        actionStep: 'Preservar conectivos conclusivos e explicativos variados nos próximos treinos.',
      },
      {
        competency: 'C5',
        title: 'Proposta de intervenção respeitando os direitos humanos',
        score: 160,
        strengths: 'Apresenta agente (MEC e secretarias), ação (banda larga e formação docente), meio ("por meio de programas...") e finalidade ("a fim de formar jovens críticos").',
        deviations: 'O detalhamento do agente ou da ação de formação docente pode ficar ainda mais específico (ex.: carga horária ou certificação).',
        actionStep: 'Garantir um detalhamento explícito entre vírgulas ou travessões para alcançar 200 pontos na C5.',
      },
    ],
    strengths: [
      'Projeto de texto simétrico entre introdução, desenvolvimento 1 e desenvolvimento 2.',
      'Articulação consistente entre repertório filosófico/sociológico e dados educacionais reais.',
      'Respeito integral aos direitos humanos e extensão ideal (25 linhas).',
    ],
    deviations: [
      'Repetição lexical pontual de "escolas públicas" na abertura e no segundo parágrafo.',
      'Detalhamento da proposta de intervenção na C5 pode ficar mais específico quanto ao funcionamento da capacitação docente.',
    ],
    improvementPlan: [
      'Revisar o 4º parágrafo acrescentando um detalhamento claro à ação principal (quem executa na ponta e com qual periodicidade).',
      'Fazer uma leitura final marcando palavras repetidas no mesmo bloco para aplicar substituições coesivas.',
      'Treinar no próximo tema o fechamento do D2 conectando o repertório diretamente ao impacto na cidadania juvenil.',
    ],
  },
};

export const DEMO_WORK_PROJECT: SchoolWorkProject = {
  id: 'demo-work-01',
  userId: 'demo-visitor',
  format: 'relatorio_tecnico',
  gradeOrCourse: '3º Ano · Técnico em Eletrotécnica Integrado ao Médio',
  subject: 'Sistemas de Energia Renovável & Metodologia Científica',
  institution: 'Escola Técnica Estadual Centro Paula Souza (Modelo Demonstrativo)',
  authorName: 'Marina Oliveira Santos · Gabriel Costa Lima',
  cityYear: 'São Paulo · 2026',
  title: 'Monitoramento Solar de Baixo Custo para Hortas Escolares Automatizadas',
  subtitle: 'Relatório Técnico de Prototipagem Sustentável alinhado à BNCC e ABNT Simplificada',
  sections: [
    {
      id: 'sec-1',
      number: '1',
      title: 'Introdução e Contextualização',
      guidingPrompt: 'Apresente o problema escolar investigado, a justificativa socioambiental e o objetivo geral do projeto.',
      content:
        'A busca por soluções de eficiência energética no ambiente escolar estimula o protagonismo juvenil e aplica conceitos de física, matemática e eletrotécnica em problemas reais. Nas hortas pedagógicas de escolas públicas e técnicas, a irrigação manual frequentemente gera desperdício de água ou falhas durante finais de semana e recessos. Este relatório técnico apresenta o desenvolvimento de um sistema autônomo de monitoramento e microirrigação alimentado por módulo fotovoltaico de 20 W, utilizando sensores de umidade de baixo custo para otimizar o cultivo escolar.',
    },
    {
      id: 'sec-2',
      number: '2',
      title: 'Fundamentação Teórica (BNCC e Princípios Técnicos)',
      guidingPrompt: 'Explique os conceitos científicos e normas técnicas que sustentam a montagem do protótipo.',
      content:
        'De acordo com a Competência Específica 3 de Ciências da Natureza da BNCC, os estudantes devem investigar situações-problema e avaliar aplicações do conhecimento científico com foco na sustentabilidade. Do ponto de vista técnico, a geração fotovoltaica baseia-se no efeito fotoelétrico em células de silício policristalino, convertendo radiação solar em corrente contínua armazenada em bateria estacionária via controlador de carga PWM. A leitura capacitiva de umidade do solo evita a oxidação precoce comum em sensores resistivos, garantindo maior vida útil ao sistema.',
    },
    {
      id: 'sec-3',
      number: '3',
      title: 'Metodologia e Materiais Utilizados',
      guidingPrompt: 'Descreva etapas de montagem, lista de componentes, testes em bancada e critérios de segurança.',
      content:
        'A pesquisa aplicada foi dividida em quatro etapas: (1) levantamento de consumo diário da minibomba de 12 V; (2) dimensionamento do painel solar de 20 W e bateria selada 12 V / 7 Ah; (3) programação de microcontrolador para acionar a válvula solenoide apenas quando a umidade relativa do substrato estiver abaixo de 40%; e (4) validação em bancada por 14 dias consecutivos, registrando tensão de carregamento e volume hídrico economizado.',
    },
    {
      id: 'sec-4',
      number: '4',
      title: 'Resultados Obtidos e Análise Crítica',
      guidingPrompt: 'Apresente os dados medidos, dificuldades encontradas e melhorias possíveis.',
      content:
        'Durante os 14 dias de teste em pátio escolar com incidência solar parcial, o conjunto fotovoltaico manteve a carga acima de 12,4 V mesmo após dois dias nublados consecutivos. O consumo de água na horta piloto reduziu em 38% comparado à rega manual anterior com mangueira, além de eliminar falhas de irrigação aos sábados e domingos. Como melhoria futura, recomenda-se acrescentar caixa estanque com grau de proteção IP65 para o módulo eletrônico.',
    },
    {
      id: 'sec-5',
      number: '5',
      title: 'Considerações Finais',
      guidingPrompt: 'Retome o objetivo inicial e destaque a relevância acadêmica e comunitária do trabalho.',
      content:
        'O protótipo demonstrou viabilidade técnica, baixo custo de replicação e forte potencial interdisciplinar para escolas de Ensino Médio e Técnico. Além de reduzir o desperdício hídrico, o projeto consolida conhecimentos práticos de dimensionamento elétrico, lógica de programação e sustentabilidade urbana.',
    },
  ],
  references: [
    'BRASIL. Ministério da Educação. Base Nacional Comum Curricular (BNCC): Ensino Médio. Brasília: MEC, 2018.',
    'ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. ABNT NBR 14724: Informação e documentação — Trabalhos acadêmicos — Apresentação. Rio de Janeiro: ABNT, 2024.',
    'VILLALVA, Marcelo Gradella. Energia Solar Fotovoltaica: conceitos e aplicações. 2. ed. São Paulo: Érica, 2015.',
  ],
  createdAt: '2026-10-12T14:25:00.000Z',
  updatedAt: '2026-10-12T14:25:00.000Z',
};

export const DEMO_SEMINAR_PROJECT: SeminarProject = {
  id: 'demo-seminar-01',
  userId: 'demo-visitor',
  title: 'Monitoramento Solar de Baixo Custo para Hortas Escolares',
  subject: 'Feira de Ciências & Ensino Técnico',
  totalMinutes: 10,
  groupSize: 3,
  turns: [
    {
      id: 'turn-1',
      speaker: 'Integrante 1 — Marina',
      role: 'Abertura e Contextualização do Problema',
      minutes: 3,
      keyCue: 'Mostrar foto da horta escolar antes do protótipo e destacar o desperdício de água.',
      speechScript:
        'Bom dia a todos. Nosso projeto nasceu de um problema real observado no pátio da escola: nos finais de semana ou em dias muito quentes, a horta pedagógica perdia mudas por falta de irrigação regular. A partir disso, perguntamos: como automatizar a rega usando energia limpa e peças acessíveis? Nosso objetivo foi projetar um sistema autônomo solar de baixo custo.',
    },
    {
      id: 'turn-2',
      speaker: 'Integrante 2 — Gabriel',
      role: 'Arquitetura Técnica e Funcionamento',
      minutes: 4,
      keyCue: 'Apontar no slide 3 o fluxo: Painel 20W → Controlador → Bateria → Sensor Capacitivo → Bomba.',
      speechScript:
        'Para tornar o sistema independente da rede elétrica, dimensionamos um painel fotovoltaico de 20 watts ligado a uma bateria selada de 12 volts. O diferencial do projeto é o sensor capacitivo enterrado no canteiro: ele mede a umidade real do solo sem enferrujar e só libera água quando a leitura cai abaixo de 40%. Assim evitamos tanto o estresse hídrico quanto o encharcamento.',
    },
    {
      id: 'turn-3',
      speaker: 'Integrante 3 — Sofia',
      role: 'Resultados, Impacto e Encerramento',
      minutes: 3,
      keyCue: 'Destacar o número 38% de economia de água e abrir para perguntas da banca.',
      speechScript:
        'Nos testes de 14 dias na escola, o sistema operou sem falhas mesmo após dois dias nublados e reduziu o consumo de água em 38% em relação à rega manual. Além do ganho ambiental, o protótipo pode ser replicado por outras turmas como laboratório vivo de Física e Eletrotécnica. Agradecemos a atenção e ficamos à disposição para perguntas.',
    },
  ],
  slides: [
    {
      slideNumber: 1,
      title: 'Irrigação Solar Inteligente na Horta Escolar',
      bullets: [
        'Tema: Eficiência hídrica e energia fotovoltaica na escola',
        'Equipe: Marina, Gabriel e Sofia · 3º Ano Técnico',
        'Orientação: Disciplina de Sistemas Renováveis',
      ],
      visualTip: 'Fundo escuro limpo com foto do protótipo montado em campo e título em destaque.',
    },
    {
      slideNumber: 2,
      title: 'O Problema Observado no Dia a Dia',
      bullets: [
        'Irregularidade de rega em feriados e finais de semana',
        'Desperdício de água com mangueira manual',
        'Oportunidade de integrar teoria da sala com prática',
      ],
      visualTip: 'Comparativo visual lado a lado: rega manual sem controle vs. canteiro monitorado.',
    },
    {
      slideNumber: 3,
      title: 'Arquitetura do Protótipo Fotovoltaico',
      bullets: [
        'Painel solar 20 W + Controlador PWM + Bateria 12 V / 7 Ah',
        'Sensor capacitivo de umidade (maior durabilidade)',
        'Acionamento automático abaixo de 40% de umidade',
      ],
      visualTip: 'Diagrama de blocos simples com setas de energia e sinal de leitura.',
    },
    {
      slideNumber: 4,
      title: 'Resultados dos 14 Dias de Teste',
      bullets: [
        '38% de economia de água no período avaliado',
        'Autonomia preservada após 2 dias nublados (> 12,4 V)',
        'Zero perda de mudas durante finais de semana',
      ],
      visualTip: 'Gráfico de barras simples comparando consumo semanal de litros de água.',
    },
    {
      slideNumber: 5,
      title: 'Próximos Passos e Agradecimentos',
      bullets: [
        'Proteção IP65 para instalação definitiva ao ar livre',
        'Manual aberto para replicação em outras escolas públicas',
        'Espaço aberto para dúvidas da banca e colegas',
      ],
      visualTip: 'QR Code fictício/ilustrativo do manual escolar e contatos da equipe.',
    },
  ],
  createdAt: '2026-10-12T14:30:00.000Z',
};

export const WORK_FORMAT_TEMPLATES: Record<
  WorkFormat,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultSubtitle: string;
    sections: Array<{ number: string; title: string; guidingPrompt: string }>;
  }
> = {
  trabalho_escolar: {
    label: 'Trabalho Escolar (1º–3º Ano EM)',
    shortLabel: 'Trabalho Escolar',
    description: 'Estrutura completa com capa escolar, introdução, desenvolvimento por tópicos, conclusão e referências ABNT.',
    defaultSubtitle: 'Pesquisa Escolar Orientada pela BNCC',
    sections: [
      {
        number: '1',
        title: 'Introdução',
        guidingPrompt: 'Apresente o tema, por que ele é importante e o que o trabalho pretende responder.',
      },
      {
        number: '2',
        title: 'Desenvolvimento e Análise',
        guidingPrompt: 'Explique os conceitos principais da disciplina, dados históricos/científicos e exemplos claros.',
      },
      {
        number: '3',
        title: 'Estudo de Caso ou Aplicação Prática',
        guidingPrompt: 'Conecte o conteúdo teórico a uma situação real do Brasil ou do cotidiano escolar.',
      },
      {
        number: '4',
        title: 'Conclusão',
        guidingPrompt: 'Sintetize os principais aprendizados sem repetir frases idênticas da introdução.',
      },
    ],
  },
  relatorio_tecnico: {
    label: 'Relatório de Estágio / Curso Técnico (ETEC/IF/SENAI)',
    shortLabel: 'Relatório Técnico',
    description: 'Formato voltado a práticas de laboratório, estágio supervisionado, normas técnicas e análise de resultados.',
    defaultSubtitle: 'Relatório Técnico de Atividades Práticas e Estágio',
    sections: [
      {
        number: '1',
        title: 'Apresentação e Objetivos Técnicos',
        guidingPrompt: 'Descreva o setor/laboratório, o escopo técnico e os objetivos esperados.',
      },
      {
        number: '2',
        title: 'Fundamentação e Normas Aplicáveis',
        guidingPrompt: 'Cite princípios técnicos, normas (ABNT/NR/ISO) e ferramentas envolvidas.',
      },
      {
        number: '3',
        title: 'Procedimentos, Materiais e Execução',
        guidingPrompt: 'Detalhe o passo a passo executado, equipamentos utilizados e cuidados de segurança.',
      },
      {
        number: '4',
        title: 'Resultados, Diagnóstico e Melhorias',
        guidingPrompt: 'Apresente medições, falhas identificadas e recomendações técnicas.',
      },
      {
        number: '5',
        title: 'Considerações Finais',
        guidingPrompt: 'Avalie os conhecimentos técnicos consolidados na prática.',
      },
    ],
  },
  feira_ciencias: {
    label: 'Projeto / Feira de Ciências',
    shortLabel: 'Feira de Ciências',
    description: 'Roteiro investigativo com hipótese, método experimental, observações e impacto social.',
    defaultSubtitle: 'Projeto Investigativo para Feira de Ciências e Mostra Tecnológica',
    sections: [
      {
        number: '1',
        title: 'Problema Investigado e Hipótese',
        guidingPrompt: 'Qual pergunta científica ou desafio comunitário motivou o experimento e qual sua hipótese inicial?',
      },
      {
        number: '2',
        title: 'Base Científica',
        guidingPrompt: 'Quais leis físicas, químicas, biológicas ou computacionais explicam o fenômeno?',
      },
      {
        number: '3',
        title: 'Materiais e Método Experimental',
        guidingPrompt: 'Liste os materiais de baixo custo ou laboratório e o protocolo de testes.',
      },
      {
        number: '4',
        title: 'Resultados e Impacto na Comunidade',
        guidingPrompt: 'A hipótese foi confirmada? Que benefícios práticos o projeto traz?',
      },
    ],
  },
  resumo_critico: {
    label: 'Resumo Crítico de Livro ou Artigo',
    shortLabel: 'Resumo Crítico',
    description: 'Síntese fiel da obra lida seguida de análise crítica fundamentada para vestibulares e literatura.',
    defaultSubtitle: 'Resenha e Resumo Crítico Acadêmico',
    sections: [
      {
        number: '1',
        title: 'Identificação da Obra e Contexto do Autor',
        guidingPrompt: 'Apresente autor, ano de publicação, gênero da obra e contexto histórico/literário.',
      },
      {
        number: '2',
        title: 'Síntese das Ideias Centrais',
        guidingPrompt: 'Resuma o enredo ou os argumentos centrais sem copiar trechos extensos.',
      },
      {
        number: '3',
        title: 'Análise Crítica e Conexões Atuais',
        guidingPrompt: 'Avalie pontos fortes, limitações da obra e diálogo com debates atuais ou temas de vestibular.',
      },
    ],
  },
};
