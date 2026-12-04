// Central de ajuda da Despertaweb. Cada artigo explica uma parte da
// plataforma em linguagem simples, só com o que existe de verdade.
// O botão "Como funciona" de cada tela aponta para o artigo pelo slug.

export type Secao = { titulo?: string; texto?: string[]; lista?: string[]; passos?: string[]; aviso?: string };
export type Fonte = { rotulo: string; url: string };
export type Artigo = { slug: string; titulo: string; resumo: string; categoria: string; secoes: Secao[]; atualizado: string; fontes?: Fonte[] };

export const CATEGORIAS = ['Começando', 'Atendimento', 'Dinheiro', 'Presença online', 'Segurança e LGPD', 'Assinatura', 'Impostos e nota fiscal'] as const;

export const ARTIGOS: Artigo[] = [
  {
    slug: 'primeiros-passos',
    titulo: 'Primeiros passos na Despertaweb',
    resumo: 'O que fazer nos primeiros 10 minutos para o consultório ficar pronto.',
    categoria: 'Começando',
    atualizado: '04/12/2026',
    secoes: [
      {
        texto: [
          'A Despertaweb junta num lugar só a ficha dos seus clientes, a agenda, os pagamentos e a sua página para o Instagram. Você não precisa configurar tudo de uma vez: siga esta ordem e em poucos minutos o consultório está funcionando.'
        ]
      },
      {
        titulo: 'Em 5 passos',
        passos: [
          'Em Conectores, cadastre a sua chave Pix. É ela que entra nos links de pagamento, e o dinheiro cai direto na sua conta.',
          'Na Agenda, clique em "Criar meu link" e marque os dias e horários em que você atende.',
          'Copie o seu link de agendamento e mande para os clientes, ou coloque na bio do Instagram.',
          'Em Link da bio, monte a sua página com foto, frase e botões.',
          'Abra o Guardião e copie a declaração de cuidado com os dados para mandar aos seus clientes.'
        ]
      },
      {
        titulo: 'Onde ver o resultado',
        texto: ['O Início mostra o que você recebeu no mês, o que está em aberto, as sessões e a agenda do dia, sempre com os seus dados reais.']
      }
    ]
  },
  {
    slug: 'clientes',
    titulo: 'Clientes e a ficha de cada um',
    resumo: 'Cadastro, histórico, sessões, pagamentos e anotações de cada cliente.',
    categoria: 'Atendimento',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Cadastrar um cliente',
        passos: [
          'Abra Clientes e clique em "Novo cliente".',
          'Preencha o nome. WhatsApp, e-mail, CPF, nascimento, valor da sessão e como a pessoa chegou são opcionais.',
          'Marque a autorização de uso dos dados quando o cliente tiver concordado. A data fica registrada.',
          'Salve. A ficha abre na hora.'
        ],
        aviso: 'Quem agenda pelo seu link de agendamento já entra em Clientes sozinho, com a autorização registrada.'
      },
      {
        titulo: 'O que tem na ficha',
        lista: [
          'Histórico: tudo o que aconteceu com o cliente, do mais novo para o mais antigo.',
          'Sessões: data, horário, presencial ou online, situação (agendada, realizada, falta, cancelada) e valor.',
          'Pagamentos: o que foi pago e o que está em aberto, com o botão "Link" para cobrar por Pix.',
          'Anotações: o que você escreve sobre os atendimentos. Só você vê.'
        ]
      },
      {
        titulo: 'Situação do cliente',
        texto: [
          'Ativo, pausado, alta ou inativo. A lista de Clientes mostra os ativos primeiro; use o filtro para ver os outros. Apagar um cliente apaga também as anotações; sessões e pagamentos ficam no histórico, sem o nome.'
        ]
      }
    ]
  },
  {
    slug: 'agenda',
    titulo: 'Agenda e link de agendamento',
    resumo: 'Marcar sessões e deixar o cliente escolher o horário sozinho.',
    categoria: 'Atendimento',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Marcar uma sessão você mesmo',
        texto: ['Na Agenda, clique numa hora vazia da semana ou em "Nova sessão", escolha o cliente e salve. Clicar numa sessão abre para editar, mudar a situação ou apagar. Todos os horários são de Brasília.']
      },
      {
        titulo: 'Link de agendamento: o cliente marca sozinho',
        passos: [
          'Na Agenda, clique em "Criar meu link".',
          'Escolha o endereço (ex.: /agendar/seu-nome), a duração da sessão, o intervalo entre sessões e a antecedência mínima.',
          'Adicione as faixas de dias e horários em que você atende. Para manhã e tarde no mesmo dia, use duas faixas.',
          'Salve e clique em "Copiar link". Mande para o cliente ou coloque na bio.'
        ]
      },
      {
        titulo: 'O que acontece quando o cliente agenda',
        lista: [
          'Ele vê só os horários livres, já descontando as sessões marcadas.',
          'Preenche nome, WhatsApp, e-mail (opcional), presencial ou online, e autoriza o uso dos dados.',
          'A ficha dele é criada (ou reaproveitada, se o WhatsApp já existir) e a sessão entra na sua agenda como "agendada", marcada "pelo link".',
          'Dois clientes nunca conseguem pegar o mesmo horário: o sistema recusa o segundo.',
          'Cada WhatsApp pode ter até 3 agendamentos futuros pelo link, para evitar abuso.'
        ],
        aviso: 'Ainda não enviamos lembrete automático por WhatsApp. Esse recurso está em construção.'
      }
    ]
  },
  {
    slug: 'diva',
    titulo: 'Divã IDM na sua agenda',
    resumo: 'Para quem atende pelo Divã: ver as sessões vendidas e abrir horários.',
    categoria: 'Atendimento',
    atualizado: '04/12/2026',
    secoes: [
      {
        passos: [
          'Na Agenda, clique em "Conectar com o PIN do Divã".',
          'Use o mesmo WhatsApp e PIN do seu painel do Divã. Se não tiver PIN, peça para a equipe do IDM.',
          'As sessões vendidas pelo Divã aparecem em laranja; os seus horários livres no Divã, tracejados em verde.',
          'Para abrir ou fechar horários do Divã, clique em "Editar meus horários livres", marque as horas e salve.'
        ]
      },
      {
        titulo: 'Segurança',
        texto: ['A Despertaweb não guarda o seu PIN. Guardamos só um acesso temporário de 30 dias; quando vence, é só conectar de novo.']
      }
    ]
  },
  {
    slug: 'pagamentos',
    titulo: 'Pagamentos e link de pagamento por Pix',
    resumo: 'Como cobrar o cliente e onde o dinheiro cai.',
    categoria: 'Dinheiro',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Registrar um pagamento',
        texto: [
          'Na ficha do cliente, clique em "Pagamento". Se o cliente já pagou, escolha "Já foi pago" e a forma. Se ainda vai pagar, escolha "Ainda em aberto" e o vencimento.'
        ]
      },
      {
        titulo: 'Mandar o link de pagamento',
        passos: [
          'Conecte a sua chave Pix em Conectores (uma vez só).',
          'Na ficha, no pagamento em aberto, clique em "Link". O link é copiado.',
          'Mande para o cliente. Ele abre uma página com o valor, o QR Code e o código Pix Copia e Cola no seu nome.',
          'Quando o dinheiro cair, confira no app do seu banco e clique em "Pago" na ficha.'
        ]
      },
      {
        titulo: 'Para onde vai o dinheiro',
        texto: [
          'Direto para a conta dona da chave Pix, ou seja, a sua. A Despertaweb não recebe, não guarda e não repassa esse dinheiro, e não cobra taxa sobre ele.',
          'Como o Pix cai no seu banco e não passa por nós, a baixa ainda é feita por você, clicando em "Pago". A baixa automática vai chegar com a conexão de contas de pagamento, que está em construção.'
        ]
      }
    ]
  },
  {
    slug: 'conectores',
    titulo: 'Conectores: ligar a sua conta para receber',
    resumo: 'Chave Pix hoje; Mercado Pago em breve.',
    categoria: 'Dinheiro',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Pix',
        texto: [
          'Você informa o tipo e a chave Pix, o nome do titular como aparece no banco (até 25 letras) e a cidade. Com isso a Despertaweb monta o código Pix no padrão do Banco Central.',
          'A chave Pix já é um dado que você passa para qualquer pessoa que vai te pagar. Nunca pedimos senha, token ou acesso ao seu banco.'
        ]
      },
      {
        titulo: 'Mercado Pago (em breve)',
        texto: ['Para cobrar no cartão e dar baixa sozinho. Você vai entrar na sua conta do Mercado Pago e autorizar; a Despertaweb não vê a sua senha.']
      }
    ]
  },
  {
    slug: 'link-da-bio',
    titulo: 'Link da bio',
    resumo: 'Uma página com seus links para o Instagram, em dois layouts.',
    categoria: 'Presença online',
    atualizado: '04/12/2026',
    secoes: [
      {
        passos: [
          'Em Link da bio, escolha o endereço (/b/seu-nome) e o layout: Clássico ou Cartão.',
          'Envie a sua foto (JPG, PNG ou WEBP, até 3 MB), escreva o nome e uma frase curta.',
          'Coloque o seu WhatsApp: ele vira o botão principal.',
          'Adicione até 20 links (o seu link de agendamento é um ótimo primeiro botão).',
          'Ligue "Publicada" e salve. Copie o endereço e cole na bio do Instagram.'
        ],
        aviso: 'Enquanto "Publicada" estiver desligado, ninguém vê a página.'
      }
    ]
  },
  {
    slug: 'guardiao',
    titulo: 'Guardião: como os dados ficam protegidos',
    resumo: 'O que já protege você e o que ainda está em construção.',
    categoria: 'Segurança e LGPD',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'O que já existe',
        lista: [
          'Cada terapeuta só acessa os próprios dados. A separação é feita no próprio banco de dados.',
          'Conexão sempre criptografada (HTTPS) e servidor em São Paulo, com disco criptografado pelo fornecedor.',
          'Senha guardada só em formato embaralhado. Ninguém da equipe vê a sua senha.',
          'Registro de acesso: cada vez que uma ficha é aberta ou recebe anotação, fica registrado com data e hora, e não dá para apagar.',
          'A equipe do IDM não vê nomes, anotações ou pagamentos dos seus clientes pela área de administração.'
        ]
      },
      {
        titulo: 'O que ainda não temos',
        lista: ['Criptografia própria das anotações, além da do disco.', 'Verificação em duas etapas no login.', 'Auditoria de segurança feita por empresa externa.'],
        aviso: 'Preferimos contar o que falta a prometer o que não existe. Quando cada item ficar pronto, ele sobe para a lista de cima.'
      }
    ]
  },
  {
    slug: 'lgpd',
    titulo: 'LGPD: os dados dos seus clientes',
    resumo: 'Quem é responsável por quê, e como pedir a autorização do cliente.',
    categoria: 'Segurança e LGPD',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Quem é quem',
        lista: [
          'Você, terapeuta, é o responsável (controlador) pelos dados dos clientes que cadastra.',
          'O IDM guarda e processa esses dados só para a plataforma funcionar para você (operador).'
        ]
      },
      {
        titulo: 'O que fazer na prática',
        passos: [
          'Peça a autorização do cliente antes de guardar os dados e marque a caixa na ficha. A data fica salva.',
          'Mande a declaração de cuidado com os dados, que está pronta no Guardião.',
          'Se o cliente pedir para ver, corrigir ou apagar os dados, faça pela ficha. Se precisar de ajuda, fale com o IDM.'
        ]
      },
      { texto: ['Os detalhes estão na Política de privacidade e nos Termos de uso, no rodapé do site.'] }
    ]
  },
  {
    slug: 'assinatura',
    titulo: 'Planos, pagamento e cancelamento',
    resumo: 'Quanto custa, como paga, o que acontece se atrasar.',
    categoria: 'Assinatura',
    atualizado: '04/12/2026',
    secoes: [
      {
        titulo: 'Planos',
        lista: [
          'Mensal: R$ 49,90 por mês.',
          'Anual: R$ 478,80 (12 x R$ 39,90), à vista no Pix ou boleto, ou em até 12x no cartão.',
          'Sociedade IDM: R$ 150 por mês. Inclui a Despertaweb e a área de membros da Sociedade (aulas, gravações, materiais, supervisão).'
        ]
      },
      {
        titulo: 'Como paga',
        texto: ['Pix ou boleto (pela Efí) e cartão (pelo Mercado Pago). No cartão do plano mensal, a cobrança é automática todo mês. No Pix e no boleto, o novo pagamento fica disponível 5 dias antes do vencimento e o aviso chega pelo WhatsApp do Financeiro IDM.']
      },
      {
        titulo: 'Se atrasar',
        texto: ['O acesso continua por mais 5 dias depois do vencimento. Depois disso é pausado, e volta assim que o pagamento é confirmado. Nada é apagado.']
      },
      { titulo: 'Cancelamento', texto: ['Sem fidelidade. O acesso vale até o fim do período que já foi pago.'] }
    ]
  },
  {
    slug: 'nota-fiscal',
    titulo: 'Preciso emitir nota fiscal?',
    resumo: 'Depende de como você trabalha: sem CNPJ, como MEI ou como microempresa. Veja o seu caso.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '04/12/2026',
    secoes: [
      {
        texto: [
          'A resposta muda conforme a forma como você recebe pelo seu trabalho. Encontre o seu caso abaixo. Este texto resume as regras federais em vigor em dezembro de 2026. Ele não substitui um contador, principalmente nas regras da sua prefeitura.'
        ]
      },
      {
        titulo: 'Você atende sem CNPJ (autônomo, pessoa física)',
        lista: [
          'Não existe nota fiscal de serviço federal para pessoa física. Você entrega um recibo ao cliente e declara o que recebeu de pessoas físicas todo mês no Carnê-Leão, pelo site da Receita.',
          'O Receita Saúde (recibo eletrônico da Receita) é obrigatório desde 01/01/2025 só para psicólogos, médicos, dentistas, fisioterapeutas, fonoaudiólogos e terapeutas ocupacionais. Psicanalistas, terapeutas holísticos, consteladores e as demais terapias não são obrigados e nem conseguem emitir, porque o sistema exige registro em conselho profissional.',
          'A prefeitura da sua cidade pode exigir cadastro de autônomo para o ISS. Isso muda de cidade para cidade: confirme na prefeitura ou com um contador.'
        ]
      },
      {
        titulo: 'Você é MEI',
        lista: [
          'Atendendo pessoa física: hoje o MEI não precisa emitir nota.',
          'Atendendo empresa (quem tem CNPJ): precisa emitir a nota de serviço no padrão nacional (NFS-e), pelo Emissor Nacional.',
          'A partir de 01/01/2027 isso muda: a Resolução CGSN 190/2026 passa a exigir documento fiscal do MEI em todas as vendas. Outras resoluções de 2026 permitem uma nota por mês juntando os clientes pessoa física e o uso da declaração anual (DASN-Simei) como documento. Como isso vai funcionar na prática ainda está sendo regulamentado.'
        ],
        aviso: 'A maioria das terapias não pode ser MEI. Veja o artigo "Terapeuta pode ser MEI?" antes de abrir um.'
      },
      {
        titulo: 'Você tem microempresa no Simples Nacional',
        lista: [
          'Precisa emitir nota em todo atendimento, para pessoa física ou empresa. A dispensa para pessoa física vale só para o MEI.',
          'Desde 01/11/2026 a nota é emitida pelo Emissor Nacional da NFS-e.',
          'Deixar de emitir nota com frequência pode levar à exclusão do Simples.'
        ]
      },
      {
        titulo: 'Resumo',
        lista: [
          'Sem CNPJ: recibo + Carnê-Leão. Psicólogo: Receita Saúde obrigatório.',
          'MEI: hoje, nota só para empresa. A partir de 2027, nota também para pessoa física (com nota mensal permitida).',
          'Microempresa: nota sempre.'
        ]
      },
      {
        titulo: 'E na Despertaweb?',
        texto: [
          'A emissão automática de nota está em construção: quando ficar pronta, você conecta o seu emissor uma vez e a nota sai a cada pagamento. Enquanto isso, deixe o CPF do cliente salvo na ficha para facilitar.'
        ]
      }
    ],
    fontes: [
      { rotulo: 'Lei Complementar 123/2006, art. 26 (Planalto)', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm' },
      { rotulo: 'Resolução CGSN 140/2018, art. 59 e 106 (texto consolidado)', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/92278/visao/vigente' },
      { rotulo: 'Resolução CGSN 190/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/152832' },
      { rotulo: 'Resolução CGSN 191/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/152781' },
      { rotulo: 'Resolução CGSN 195/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/154194' },
      { rotulo: 'Resolução CGSN 196/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/154694' },
      { rotulo: 'Instrução Normativa RFB 2.240/2024 (Receita Saúde)', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/142017/visao/vigente' }
    ]
  },
  {
    slug: 'mei-e-cnpj',
    titulo: 'Terapeuta pode ser MEI?',
    resumo: 'Quais terapias cabem no MEI, qual CNAE usar e o que fazer se a sua não couber.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '04/12/2026',
    secoes: [
      {
        texto: [
          'O MEI só aceita as ocupações de uma lista fechada do governo (o Anexo XI da Resolução CGSN 140). Conferimos essa lista inteira em dezembro de 2026: nenhuma terapia está nela. Nem terapia holística, integrativa, reiki, hipnoterapia, constelação familiar, massoterapia ou psicanálise.'
        ]
      },
      {
        titulo: 'Quem pode ser MEI',
        lista: [
          'Astrólogo: sim, existe a ocupação "Astrólogo(a) independente" (CNAE 9609-2/99).',
          'Massagem só estética (relaxamento estético, drenagem para emagrecimento): sim, como "Esteticista independente" (CNAE 9602-5/02). Massagem terapêutica não entra aqui.'
        ]
      },
      {
        titulo: 'Quem não pode ser MEI',
        lista: [
          'Psicanalista: CNAE 8650-0/03 (atividades de psicologia e psicanálise).',
          'Terapeuta holístico, integrativo, reikiano, hipnoterapeuta, massoterapeuta: CNAE 8690-9/01 (práticas integrativas e complementares). O índice oficial do IBGE cita terapia holística, reiki, hipnoterapia e massoterapia nesse código.',
          'Constelador familiar: a constelação não aparece com esse nome no IBGE. O código que mais se aproxima é o 8690-9/01.',
          'Psicólogo: profissão regulamentada, não pode ser MEI. CNAE 8650-0/03.'
        ]
      },
      {
        titulo: 'Casos sem resposta oficial',
        lista: [
          'Numerólogo: não existe ocupação de numerólogo no MEI nem no IBGE. Algumas pessoas usam a de astrólogo, mas isso é uma interpretação, não uma regra escrita.',
          'Coach: também não existe ocupação de coach. Para coaching de carreira ou gestão, a mais próxima é "Instrutor(a) de cursos gerenciais". Para coaching ligado a terapia, não há encaixe.'
        ],
        aviso: 'Abrir MEI numa ocupação que não corresponde ao seu trabalho pode levar a desenquadramento e cobrança de imposto atrasado. Em caso de dúvida, fale com um contador antes.'
      },
      {
        titulo: 'Se a sua terapia não cabe no MEI',
        texto: [
          'O caminho é abrir uma microempresa (empresário individual ou sociedade limitada unipessoal) no Simples Nacional. Terapia e psicanálise podem estar no Simples.',
          'No Simples, o imposto de quem presta esse tipo de serviço depende do chamado Fator R: a soma do que a empresa gasta com folha (incluindo o seu pró-labore) nos últimos 12 meses dividida pelo faturamento do mesmo período.'
        ],
        lista: [
          'Fator R de 28% ou mais: a empresa paga pelo Anexo III, que começa em 6% sobre o faturamento.',
          'Fator R abaixo de 28%: paga pelo Anexo V, que começa em 15,5%.',
          'Na prática, quem tira um pró-labore de pelo menos 28% do faturamento costuma pagar bem menos imposto. Quem enquadra e calcula isso é o contador.'
        ]
      },
      {
        titulo: 'Ou continuar sem CNPJ',
        texto: [
          'Atender como pessoa física é permitido. Você declara pelo Carnê-Leão e paga imposto de renda pela tabela da pessoa física, que pode chegar a 27,5%. Para quem fatura pouco, pode compensar. Veja também o artigo sobre a reforma tributária.'
        ]
      }
    ],
    fontes: [
      { rotulo: 'Resolução CGSN 140/2018, texto consolidado (Anexo XI e art. 25 e 26)', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/92278/visao/vigente' },
      { rotulo: 'Resolução CGSN 165/2022 (lista de ocupações do MEI)', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/123086/visao/original' },
      { rotulo: 'IBGE: CNAE 8690-9/01', url: 'https://servicodados.ibge.gov.br/api/v2/cnae/subclasses/8690901' },
      { rotulo: 'IBGE: CNAE 8650-0/03', url: 'https://servicodados.ibge.gov.br/api/v2/cnae/subclasses/8650003' },
      { rotulo: 'IBGE: CNAE 9609-2/99', url: 'https://servicodados.ibge.gov.br/api/v2/cnae/subclasses/9609299' }
    ]
  },
  {
    slug: 'reforma-tributaria',
    titulo: 'O que a reforma tributária muda para o terapeuta',
    resumo: 'IBS e CBS, o nanoempreendedor e as mudanças do MEI a partir de 2027.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '04/12/2026',
    secoes: [
      {
        texto: [
          'A reforma tributária (Lei Complementar 214/2025) cria dois impostos novos sobre o consumo, o IBS e a CBS, que vão substituindo aos poucos ISS, PIS, Cofins, ICMS e IPI entre 2026 e 2033. Para o terapeuta que trabalha sozinho, o que mais importa é isto:'
        ]
      },
      {
        titulo: 'Nanoempreendedor',
        texto: [
          'A pessoa física que fatura até metade do limite do MEI e não é MEI passa a ser chamada de nanoempreendedor e não paga IBS nem CBS. Para quem atende pouco e não tem CNPJ, isso evita uma camada nova de imposto. O imposto de renda pela pessoa física continua.'
        ]
      },
      {
        titulo: 'MEI',
        lista: [
          'O MEI continua pagando o valor fixo mensal (DAS) e não precisa destacar IBS e CBS na nota.',
          'A Resolução CGSN 198/2026 eleva o limite de faturamento do MEI para R$ 110 mil por ano a partir de 01/01/2027.',
          'A partir de 2027 o MEI passa a emitir documento fiscal também para pessoa física (veja "Preciso emitir nota fiscal?").'
        ]
      },
      {
        titulo: 'Microempresa no Simples',
        texto: [
          'Continua no Simples. A partir de 2027 a empresa do Simples pode escolher recolher IBS e CBS por fora do Simples para que clientes empresas aproveitem crédito. Para quem atende pessoa física, normalmente não compensa. Decida com o seu contador.'
        ]
      }
    ],
    fontes: [
      { rotulo: 'Lei Complementar 214/2025 (Planalto)', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm' },
      { rotulo: 'Resolução CGSN 190/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/152832' },
      { rotulo: 'Resolução CGSN 198/2026', url: 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/154765' }
    ]
  }
];

export const artigoPorSlug = (slug: string) => ARTIGOS.find((a) => a.slug === slug);
