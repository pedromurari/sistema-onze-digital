// Central de ajuda da Despertaweb. Cada artigo explica uma parte da
// plataforma em linguagem simples, só com o que existe de verdade.
// O botão "Como funciona" de cada tela aponta para o artigo pelo slug.

export type Secao = { titulo?: string; texto?: string[]; lista?: string[]; passos?: string[]; aviso?: string; imagem?: { src: string; alt: string } };
export type Fonte = { rotulo: string; url: string };
export type Artigo = { slug: string; titulo: string; resumo: string; categoria: string; secoes: Secao[]; atualizado: string; fontes?: Fonte[]; cta?: { logada: string; href: string } };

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
    slug: 'carne-leao',
    titulo: 'Carnê-Leão: o imposto de quem atende sem CNPJ',
    resumo: 'Como declarar mês a mês o que você recebeu de pessoas físicas, o que dá para deduzir e até quando pagar.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'Se você atende como pessoa física e recebe de outra pessoa física, o imposto não é descontado por ninguém: é você que apura e recolhe, todo mês. Isso se chama carnê-leão. Não é opcional.',
          'A Despertaweb não envia nada para a Receita. O que ela faz é deixar o seu mês somado e conferido, para você digitar os valores certos no Carnê-Leão Web.'
        ]
      },
      {
        titulo: 'Passo a passo no Carnê-Leão Web',
        passos: [
          'Entre no e-CAC com a sua conta gov.br Prata ou Ouro e abra o Carnê-Leão. O serviço é gratuito.',
          'Na primeira vez, faça a configuração do ano e marque "trabalhador autônomo".',
          'Em Identificação, preencha o endereço profissional (CEP e número são obrigatórios) e a ocupação principal. Psicanalista é o código 254.',
          'Em Rendimentos, escolha "trabalho não assalariado", informe a data, o pagador (pessoa física, com CPF quando pedido), o histórico e o valor. Clique em INCLUIR RENDIMENTO.',
          'Em Pagamentos, lance as despesas dedutíveis do livro-caixa, uma a uma.',
          'Em Demonstrativo > Apuração mensal, veja se sobrou imposto. Se sobrou, clique no ícone da impressora e emita o DARF, código 0190.',
          'Pague até o último dia útil do mês seguinte ao recebimento.'
        ],
        aviso: 'DARF abaixo de R$ 10,00 não é emitido: o valor passa para o mês seguinte. Em atraso, a multa é de 0,33% ao dia (limite de 20%) mais juros Selic.'
      },
      {
        titulo: 'A tabela de 2026',
        lista: [
          'Até R$ 2.428,80 no mês: isento.',
          'De R$ 2.428,81 a R$ 2.826,65: 7,5%, menos R$ 182,16.',
          'De R$ 2.826,66 a R$ 3.751,05: 15%, menos R$ 394,16.',
          'De R$ 3.751,06 a R$ 4.664,68: 22,5%, menos R$ 675,49.',
          'Acima de R$ 4.664,68: 27,5%, menos R$ 908,73.',
          'Desconto simplificado mensal: R$ 607,20. Por dependente: R$ 189,59.'
        ]
      },
      {
        titulo: 'A isenção até R$ 5.000 (Lei 15.270/2025)',
        texto: [
          'Desde 1º de janeiro de 2026, quem tem rendimento tributável mensal de até R$ 5.000,00 recebe uma redução que zera o imposto. Entre R$ 5.000,01 e R$ 7.350,00 a redução diminui aos poucos; acima disso não há redução.',
          'A lei fala em "rendimentos sujeitos à incidência mensal", o que alcança o carnê-leão. Se a redução incide sobre o bruto do mês ou sobre a base depois do livro-caixa, confirme no próprio sistema ou com o seu contador.'
        ]
      },
      {
        titulo: 'O que o livro-caixa aceita',
        lista: [
          'Aluguel do consultório, água, luz, telefone e material de escritório.',
          'Salário de empregado e os encargos.',
          'Pagamento a terceiros sem vínculo, quando for necessário para o trabalho.',
          'Anuidade de associação ou conselho ligado à atividade.',
          'Propaganda da sua atividade.',
          'Congressos e seminários não reembolsados (inscrição, publicações, hospedagem; acompanhante não entra).'
        ]
      },
      {
        titulo: 'O que o livro-caixa não aceita',
        lista: [
          'A sua própria contribuição ao INSS.',
          'Transporte e veículo: combustível, estacionamento, manutenção, seguro, IPVA.',
          'Depreciação e compra de bem durável (móveis, equipamentos com vida útil acima de 1 ano).',
          'Reforma de imóvel próprio e leasing.',
          'Tíquete de caixa ou recibo sem identificação.'
        ],
        aviso: 'A dedução não pode passar do rendimento do mês. O que sobra vai para os meses seguintes, mas o que restar em dezembro se perde. Se você atende na própria casa e não dá para separar as contas, deduz-se 1/5 do aluguel, contas, IPTU e condomínio.'
      }
    ],
    fontes: [
      { rotulo: 'Receita Federal — Carnê-Leão', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao' },
      { rotulo: 'Receita Federal — deduções do livro-caixa', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao/deducoes' },
      { rotulo: 'Receita Federal — tabelas de 2026', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026' },
      { rotulo: 'Lei 15.270/2025 (isenção até R$ 5.000)', url: 'https://planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm' }
    ]
  },
  {
    slug: 'receita-saude',
    titulo: 'Receita Saúde: quem é obrigado e quem não é',
    resumo: 'O recibo eletrônico da Receita vale para seis profissões. Psicanalista e terapeuta holístico ficam de fora — e isso muda o que o seu cliente pode deduzir.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'O Receita Saúde é o recibo eletrônico criado pela IN RFB 2.240/2024, obrigatório desde 1º de janeiro de 2025 para profissionais de saúde que atendem como pessoa física. O recibo emitido por lá entra sozinho na declaração pré-preenchida do paciente.'
        ]
      },
      {
        titulo: 'Quem é obrigado',
        lista: [
          'Médicos, dentistas, psicólogos, fisioterapeutas, fonoaudiólogos e terapeutas ocupacionais.',
          'Só pode emitir quem tem registro ativo no conselho da profissão.',
          'Quem atende como empresa (CNPJ) informa pela Dmed e fica fora do Receita Saúde.'
        ]
      },
      {
        titulo: 'Como emitir',
        passos: [
          'Tenha conta gov.br Prata ou Ouro e faça o cadastro no Carnê-Leão Web, com a ocupação e o número do registro profissional.',
          'Abra o app Receita Federal e troque o perfil de "paciente" para "profissional".',
          'Toque em "Novo Recibo" e informe o CPF de quem pagou, a data e o valor. Se o paciente não for quem pagou, informe os dois CPFs.',
          'Também dá para emitir pelo Carnê-Leão Web, em Rendimentos, no botão "+ Receita Saúde".'
        ]
      },
      {
        titulo: 'Se você é psicanalista ou terapeuta holístico',
        texto: [
          'Você não usa o Receita Saúde: a sua profissão não está na lista e não tem conselho. Além disso, a lista oficial de despesas médicas dedutíveis no imposto de renda não inclui psicanalista nem terapeuta holístico.',
          'Na prática: o seu cliente não vai deduzir essas sessões no imposto dele, e você continua declarando o que recebeu pelo carnê-leão. Vale dizer isso com clareza antes de fechar o acompanhamento, para ninguém se surpreender em março.'
        ],
        aviso: 'Nunca prometa ao cliente que ele vai deduzir a sessão no imposto de renda se a sua profissão não estiver na lista.'
      }
    ],
    fontes: [
      { rotulo: 'Receita Federal — Receita Saúde', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2024/dezembro/receita-federal-facilita-prestacao-de-informacoes-sobre-despesas-medicas-na-declaracao-do-imposto-de-renda-das-pessoas-fisicas' },
      { rotulo: 'Receita Federal — despesas médicas dedutíveis', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/preenchimento/manual-mir/pagamentos-ou-doacoes/despesas-dedutiveis' }
    ]
  },
  {
    slug: 'nfse-emissor-nacional',
    titulo: 'Emitir nota pelo Emissor Nacional (NFS-e)',
    resumo: 'Quem tem empresa no Simples é obrigado a emitir pelo Emissor Nacional desde 1º de novembro de 2026. Passo a passo.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'A Resolução CGSN 191, de agosto de 2026, obriga microempresas e empresas de pequeno porte do Simples Nacional a emitir a nota de serviço pelo Emissor Nacional desde 1º de novembro de 2026, independentemente do que o município adote.',
          'O serviço é gratuito. Pessoa física autônoma só usa o Emissor Nacional conforme a legislação do seu município.'
        ]
      },
      {
        titulo: 'Passo a passo',
        passos: [
          'Entre em nfse.gov.br/EmissorNacional, ou no app NFS-e Mobile, com conta gov.br Prata ou Ouro ou certificado digital.',
          'Escolha a emissão Simplificada ou a Completa.',
          'Informe o tomador: CPF, se for pessoa física, ou CNPJ, se for empresa.',
          'Descreva o serviço prestado e informe o valor. O sistema calcula os tributos.',
          'Clique em Emitir e guarde o número da nota. Esse número é o que você lança em Fiscal e notas, na Despertaweb, para o recebimento ficar conciliado.'
        ],
        aviso: 'As regras de CBS e IBS para quem está no Simples só começam em 1º de janeiro de 2027.'
      }
    ],
    fontes: [
      { rotulo: 'Receita Federal — NFS-e obrigatória desde 01/11/2026', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/simples-nacional-nfs-e-nacional-sera-obrigatoria-para-me-e-epp-a-partir-de-1o-de-novembro-de-2026' },
      { rotulo: 'gov.br — emitir nota fiscal de serviço', url: 'https://www.gov.br/pt-br/servicos/emitir-nota-fiscal-de-servico-eletronica' }
    ]
  },
  {
    slug: 'abrir-cnpj',
    titulo: 'Abrir CNPJ quando o MEI não serve',
    resumo: 'O caminho da microempresa: viabilidade, Redesim, Junta ou Cartório, e o prazo para entrar no Simples.',
    categoria: 'Impostos e nota fiscal',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'A maior parte das terapias não está na lista de ocupações do MEI. Quem quer CNPJ normalmente abre uma microempresa. O caminho federal é o mesmo para todo mundo; o que muda de cidade para cidade é a viabilidade, o alvará e a inscrição municipal.'
        ]
      },
      {
        titulo: 'Passo a passo',
        passos: [
          'Faça a consulta prévia de viabilidade, quando o seu município exigir: a prefeitura diz se a atividade é permitida naquele endereço e o órgão de registro confere o nome.',
          'No Portal Empresas & Negócios, vá em Redesim > Abrir CNPJ > Inscrever CNPJ e entre com a conta gov.br. Preencha a FCPJ e o quadro de sócios.',
          'Transmita. O sistema gera o DBE ou o Protocolo Redesim.',
          'Envie ao órgão de registro: Junta Comercial, Cartório de Registro Civil de Pessoas Jurídicas ou OAB. Sem convênio, o envio vai para a própria Receita pelo e-CAC.',
          'Faça a inscrição municipal e peça o alvará, no fluxo da sua cidade.',
          'Peça a opção pelo Simples Nacional, de preferência no mesmo momento da inscrição.'
        ]
      },
      {
        titulo: 'Junta Comercial ou Cartório?',
        texto: [
          'Pelo Código Civil, quem exerce profissão intelectual de natureza científica, literária ou artística não é considerado empresário, salvo se a profissão for "elemento de empresa". Por isso o terapeuta que atende sozinho costuma cair em sociedade simples limitada unipessoal, registrada em Cartório, e não em empresário individual na Junta.',
          'Esse enquadramento depende do seu caso concreto. Decida com um contador antes de transmitir.'
        ]
      },
      {
        titulo: 'Prazo do Simples Nacional',
        lista: [
          'Empresa nova: 30 dias contados do último deferimento de inscrição (municipal ou estadual), sem passar de 60 dias da abertura do CNPJ. Aceita, vale desde a abertura.',
          'Perdeu o prazo: só em janeiro do ano seguinte.',
          'Empresa já aberta: a opção vai até o último dia útil de janeiro.',
          'Empresa em início de atividade não pode cancelar a opção depois de feita.'
        ],
        aviso: 'Taxas, vigilância sanitária e exigências de alvará mudam conforme o estado e o município. Confirme na sua prefeitura antes de contar com um prazo.'
      }
    ],
    fontes: [
      { rotulo: 'Receita Federal — inscrição de matriz no CNPJ', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/cadastros/cnpj/solicitacao-de-atos-perante-o-cnpj-por-meio-da-internet/inscricao-de-primeiro-estabelecimento-matriz' },
      { rotulo: 'Redesim — consulta de viabilidade', url: 'https://www.gov.br/empresas-e-negocios/pt-br/redesim/abrir-cnpj/viabilidade' },
      { rotulo: 'gov.br — optar pelo Simples Nacional', url: 'https://www.gov.br/pt-br/servicos/optar-pelo-simples-nacional' },
      { rotulo: 'Código Civil (art. 966, 998, 1.052 e 1.150)', url: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm' }
    ]
  },
  {
    slug: 'psicanalise-e-terapias',
    titulo: 'Psicanálise e terapias: o que você pode e o que não pode fazer',
    resumo: 'Sem conselho e sem lei própria, o limite está no que é privativo de outras profissões — e no Código Penal.',
    categoria: 'Segurança e LGPD',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'Não existe lei federal que regulamente a psicanálise ou as terapias holísticas, nem conselho profissional para elas. Existem as ocupações na CBO — Psicanalista (2515-50) e Terapeuta holístico (3221-25) — mas estar na CBO não é regulamentação: serve para registro de atividade, não cria direitos privativos.',
          'Como não há uma lei dizendo o que você precisa ter para exercer, o risco não está em atender. Está em invadir o que é privativo de outra profissão.'
        ]
      },
      {
        titulo: 'O que não fazer',
        lista: [
          'Não se apresentar como psicólogo nem usar o título. O título é de quem tem o diploma registrado (Lei 4.119/1962).',
          'Não fazer diagnóstico psicológico nem "solução de problemas de ajustamento" por método psicológico: é função privativa do psicólogo.',
          'Não diagnosticar doença nem dar código CID. Diagnóstico nosológico é ato médico.',
          'Não prescrever nem indicar medicamento, nem mandar parar um. Exercício ilegal da medicina é crime (art. 282 do Código Penal).',
          'Não anunciar cura por meio secreto ou infalível: é charlatanismo (art. 283).',
          'Não prescrever substância nem prometer cura por gestos e palavras de forma habitual: é curandeirismo (art. 284).'
        ]
      },
      {
        titulo: 'Sigilo',
        texto: [
          'Revelar sem justa causa segredo que você conheceu por causa da profissão é crime, com detenção de 3 meses a 1 ano ou multa (art. 154 do Código Penal). Isso vale mesmo para quem não tem conselho.'
        ],
        aviso: 'Na sua copy, diga o que o trabalho faz e para quem é. Evite "cura", "garantido", "resultado em X sessões" e qualquer promessa de tratar doença.'
      }
    ],
    fontes: [
      { rotulo: 'Lei 4.119/1962 (profissão de psicólogo)', url: 'https://www.planalto.gov.br/ccivil_03/leis/1950-1969/l4119.htm' },
      { rotulo: 'Lei 12.842/2013 (ato médico)', url: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12842.htm' },
      { rotulo: 'Código Penal (arts. 154, 282, 283 e 284)', url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm' }
    ]
  },
  {
    slug: 'prontuario',
    titulo: 'Prontuário, anotações e por quanto tempo guardar',
    resumo: 'O que registrar, como separar o clínico do financeiro e qual prazo seguir quando não existe conselho.',
    categoria: 'Segurança e LGPD',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'Para psicólogo, a Resolução CFP 01/2009 manda guardar o registro documental por no mínimo 5 anos. Para psicanalista e terapeuta holístico não existe norma com prazo: não há conselho que regule. Isso não significa que você possa descartar o registro a qualquer momento.'
        ]
      },
      {
        titulo: 'Recomendação prática',
        lista: [
          'Guarde a ficha e as anotações por pelo menos 5 anos depois do fim do acompanhamento.',
          'Mantenha em meio seguro: acesso restrito, senha forte, nada em caderno solto nem em grupo de WhatsApp.',
          'Separe o registro clínico do financeiro. O comprovante fiscal segue os prazos da Receita; a anotação de sessão, não.',
          'Escreva pensando em quem pode ler um dia: fatos e condutas, não julgamentos.'
        ]
      },
      {
        titulo: 'Na Despertaweb',
        texto: [
          'As anotações ficam dentro da ficha do cliente, só com você. O histórico financeiro fica à parte, em Financeiro e em Fiscal e notas, justamente para você não misturar os dois.',
          'Esses prazos são recomendação baseada na LGPD (guarda para cumprir obrigação legal e para defesa em processo) e no costume da área. Não são uma lei específica da sua profissão.'
        ]
      }
    ],
    fontes: [{ rotulo: 'LGPD — Lei 13.709/2018', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm' }]
  },
  {
    slug: 'contrato-terapeutico',
    titulo: 'Contrato terapêutico: o que combinar por escrito',
    resumo: 'Nenhuma lei obriga, mas o combinado escrito evita quase toda briga sobre falta, cancelamento e valor.',
    categoria: 'Segurança e LGPD',
    atualizado: '05/12/2026',
    secoes: [
      {
        texto: [
          'Não existe lei que obrigue contrato escrito para atendimento terapêutico. Existe o Código de Defesa do Consumidor, que trata o seu atendimento como serviço e responsabiliza o profissional liberal quando há culpa.'
        ]
      },
      {
        titulo: 'O que vale a pena ter no combinado',
        lista: [
          'Valor da sessão, forma e data de pagamento, e como e quando reajusta.',
          'Política de falta e cancelamento: com quanta antecedência avisar e o que acontece se não avisar.',
          'Sigilo e os seus limites: risco à vida e ordem judicial.',
          'A natureza do serviço: não substitui tratamento médico ou psicológico e não promete cura.',
          'Sessões online: qual plataforma, ambiente privado dos dois lados, nada de gravar sem combinar, o que fazer se a conexão cair.',
          'LGPD: consentimento específico para os dados de saúde e por quanto tempo você guarda.',
          'Foro.'
        ]
      },
      {
        titulo: 'Dois cuidados',
        texto: [
          'Multa de cancelamento exagerada pode ser considerada cláusula abusiva e cair (art. 51, IV do CDC). Cobrança proporcional e avisada antes costuma se sustentar; cobrar o pacote inteiro por uma falta, não.',
          'Quando a contratação acontece fora do estabelecimento — pelo WhatsApp, pelo seu link, pela internet — o cliente tem 7 dias de arrependimento, com devolução do que pagou (art. 49 do CDC). Como isso se aplica a uma sessão já realizada dentro desses 7 dias é ponto divergente; deixe claro no combinado o que acontece nesse caso.'
        ],
        aviso: 'Este artigo não é consultoria jurídica. Para um contrato que vai rodar com muitos clientes, vale passar o texto por um advogado uma vez.'
      }
    ],
    fontes: [{ rotulo: 'Código de Defesa do Consumidor (arts. 14, 49 e 51)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm' }]
  },
  {
    slug: 'sessoes-online',
    titulo: 'Atendimento online: o que a lei pede',
    resumo: 'Para psicólogo mudou em 2024. Para quem não é psicólogo, valem as regras gerais — e elas não são poucas.',
    categoria: 'Atendimento',
    atualizado: '05/12/2026',
    secoes: [
      {
        titulo: 'Se você é psicólogo',
        texto: [
          'A Resolução CFP 11/2018 foi revogada pela Resolução CFP 09/2024, em vigor desde 31 de agosto de 2024. O cadastro no e-Psi deixou de ser necessário: basta o registro ativo no CRP.'
        ]
      },
      {
        titulo: 'Se você não é psicólogo',
        texto: [
          'Não há exigência legal específica para atender online. Continuam valendo a LGPD (a plataforma precisa ser segura), o Código de Defesa do Consumidor, inclusive os 7 dias de arrependimento da contratação à distância, e a emissão do comprovante do que você recebeu.'
        ]
      },
      {
        titulo: 'Boas práticas',
        lista: [
          'Use plataforma com criptografia. Na Despertaweb, o link do Google Meet sai junto com a sessão quando você liga o Google Agenda.',
          'Não grave a sessão. Se por algum motivo precisar, combine por escrito antes.',
          'No começo do atendimento, confirme com quem você está falando e se a pessoa está num lugar em que pode falar.',
          'Mande o link só para o cliente, nunca em grupo.'
        ]
      }
    ],
    fontes: [{ rotulo: 'Sistema Conselhos — atendimento psicológico online', url: 'https://transparencia.cfp.org.br/crp12/pergunta-frequente/atendimentopsicologicoonline/' }]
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

/** Print da tela de cada assunto, mostrado no topo do artigo. */
export const IMAGEM_ARTIGO: Record<string, { src: string; alt: string }> = {
  'primeiros-passos': { src: '/ajuda/clientes.jpg', alt: 'Tela de Clientes da Despertaweb' },
  clientes: { src: '/ajuda/ficha-cliente.jpg', alt: 'Ficha de um cliente com histórico, sessões e pagamentos' },
  agenda: { src: '/ajuda/agenda.jpg', alt: 'Agenda da semana com as sessões marcadas' },
  agendamento: { src: '/ajuda/agendamento.jpg', alt: 'Página pública de agendamento vista pelo cliente' },
  pagamentos: { src: '/ajuda/financeiro.jpg', alt: 'Tela do Financeiro' },
  conectores: { src: '/ajuda/conectores.jpg', alt: 'Tela de Conectores com a chave Pix e o Mercado Pago' },
  'link-da-bio': { src: '/ajuda/link-da-bio.jpg', alt: 'Editor do link da bio com os modelos e as cores' },
  guardiao: { src: '/ajuda/guardiao.jpg', alt: 'Tela do Guardião com o que a plataforma faz pelos seus dados' },
  lgpd: { src: '/ajuda/guardiao.jpg', alt: 'Declaração de cuidado com os dados, no Guardião' },
  diva: { src: '/ajuda/sociedade.jpg', alt: 'Tela da Sociedade IDM' },
  assinatura: { src: '/ajuda/sociedade.jpg', alt: 'Tela da Sociedade IDM' },
  'nota-fiscal': { src: '/ajuda/fiscal-notas.jpg', alt: 'Tela Fiscal e notas, com o que a lei pede em cada recebimento' },
  'fiscal-e-notas': { src: '/ajuda/fiscal-notas.jpg', alt: 'Tela Fiscal e notas' },
  'carne-leao': { src: '/ajuda/fiscal-notas.jpg', alt: 'Tela Fiscal e notas, onde ficam os recebimentos do mês' }
};

/** Para onde mandar quem já está logado, no fim de cada artigo. */
export const CTA_ARTIGO: Record<string, { rotulo: string; href: string }> = {
  'primeiros-passos': { rotulo: 'Abrir o meu painel', href: '/dashboard/overview' },
  clientes: { rotulo: 'Abrir os meus clientes', href: '/dashboard/clientes' },
  agenda: { rotulo: 'Abrir a minha agenda', href: '/dashboard/agenda' },
  agendamento: { rotulo: 'Abrir a minha agenda', href: '/dashboard/agenda' },
  pagamentos: { rotulo: 'Abrir o meu financeiro', href: '/dashboard/financeiro' },
  conectores: { rotulo: 'Abrir os meus conectores', href: '/dashboard/conectores' },
  'link-da-bio': { rotulo: 'Editar o meu link da bio', href: '/dashboard/link-da-bio' },
  guardiao: { rotulo: 'Abrir o Guardião', href: '/dashboard/guardiao' },
  lgpd: { rotulo: 'Abrir o Guardião', href: '/dashboard/guardiao' },
  diva: { rotulo: 'Ver a Sociedade IDM', href: '/dashboard/sociedade' },
  assinatura: { rotulo: 'Ver a minha assinatura', href: '/dashboard/configuracoes' },
  'nota-fiscal': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'fiscal-e-notas': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'carne-leao': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'mei-e-cnpj': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'reforma-tributaria': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'receita-saude': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  'nfse-emissor-nacional': { rotulo: 'Abrir Fiscal e notas', href: '/dashboard/nota-fiscal' },
  prontuario: { rotulo: 'Abrir os meus clientes', href: '/dashboard/clientes' },
  'contrato-terapeutico': { rotulo: 'Abrir os meus clientes', href: '/dashboard/clientes' },
  'sessoes-online': { rotulo: 'Abrir a minha agenda', href: '/dashboard/agenda' },
  'psicanalise-e-terapias': { rotulo: 'Abrir o meu painel', href: '/dashboard/overview' }
};

export const artigoPorSlug = (slug: string) => ARTIGOS.find((a) => a.slug === slug);
