// Módulos que dá para vender, um por conta de cliente (banco: jadem-banco/005_venda_modulos.sql).
// As telas que não estão aqui são a base e vêm sempre: painéis, leads, empresas, pessoas,
// tarefas, atividades, equipe, importação e configurações.
// "equipe": a quem da equipe o Admin da conta pode liberar o módulo (SDR, Closer).
export const MODULOS=[
 {id:'funil',nome:'Funil de vendas',desc:'Negócios por etapa, valor e previsão de fechamento.',views:['deals'],equipe:['CLOSER']},
 {id:'ligacoes',nome:'Ligações',desc:'Minhas Ligações: fila, roteiro, registro do resultado e gravações anexadas.',views:['callQueue','calls'],equipe:['SDR','CLOSER']},
 {id:'gravacao',nome:'Gravar e transcrever',desc:'Botão "Gravar ligação" no atendimento, com transcrição e resumo automáticos.',views:[],equipe:['SDR','CLOSER']},
 {id:'agenda',nome:'Agenda e reuniões',desc:'Agendamentos, Google Agenda e Meet.',views:['calendar'],equipe:['SDR','CLOSER']},
 {id:'whatsapp',nome:'WhatsApp',desc:'JADEM CONNECT, JADEM SEND e aquecimento de números.',views:['connect','send','warmup'],equipe:['SDR']},
 {id:'operacoes',nome:'Operações de clientes',desc:'Separar a carteira por cliente e dar o login Cliente, com painel e funil.',views:['clientOperations','cliente'],equipe:[]},
 {id:'relatorios',nome:'Relatórios',desc:'Relatórios de desempenho comercial.',views:['reports'],equipe:[]},
 {id:'ia',nome:'Escritório de IA',desc:'Login das IAs do escritório trabalhando os leads da conta.',views:[],equipe:[]},
];
export const MODULO_DA_TELA=Object.fromEntries(MODULOS.flatMap(m=>m.views.map(v=>[v,m.id])));
export const nomeModulo=id=>MODULOS.find(m=>m.id===id)?.nome||id;
