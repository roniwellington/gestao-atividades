/* =========================================================================
   config-diario.js  (ESPECÍFICO da página Painel Diário — index.html)
   Esta é a ÚNICA peça que difere de verdade entre as duas páginas do app.
   Todo o resto (storage, board, dragdrop, tasks, report, export) é
   compartilhado e genérico: opera sobre "colunas" (COLUMNS) quaisquer,
   sem saber se elas representam status ou dias da semana.
   Deve ser o PRIMEIRO script carregado na página.
   ========================================================================= */
"use strict";

/* Colunas do quadro: status da atividade */
var COLUMNS = [
  {key:"nao-iniciada", label:"Não Iniciada", hex:"#7C8798"},
  {key:"andamento",    label:"Em Andamento",  hex:"#F2B84B"},
  {key:"pausa",        label:"Em Pausa",      hex:"#B98AE0"},
  {key:"concluida",    label:"Concluída",     hex:"#4DD6C0"},
  {key:"cancelada",    label:"Cancelada",     hex:"#E0607A"}
];

var STORAGE_KEY = "painel_diario_tasks_v1";

var APP_META = {
  pageTitle: "Painel Diário — Kanban de Atividades",
  headerTitle: "Painel Diário",
  otherPage: { href: "semana.html", label: "↔ Planejador Semanal" },

  columnFieldLabel: "Status",
  pulseLabel: "Panorama do dia",
  defaultColumnKey: "nao-iniciada",

  /* Chaves de coluna com significado especial de "concluída"/"cancelada".
     Quando completionColumnKey existe, o relatório calcula taxa de
     conclusão, tempo médio de conclusão e índice de resolução.
     Quando é null (como no Planejador Semanal), essas métricas somem e
     dão lugar a um KPI de "coluna com mais atividades". */
  completionColumnKey: "concluida",
  cancelColumnKey: "cancelada",

  distributionChartType: "doughnut",
  distributionChartTitle: "Por status",

  csvFilePrefix: "atividades",
  pdfFilePrefix: "relatorio-atividades",
  pdfTitle: "Relatório de Atividades",
  pdfIntro: "Este relatório apresenta um panorama consolidado das atividades registradas no Painel Diário, " +
    "incluindo a distribuição por status, prioridade e tipo, a evolução dos registros ao longo do tempo, " +
    "além da listagem completa dos itens cadastrados.",
  pdfBrand: "Painel Diário"
};

function seedData(){
  var now = Date.now();
  var day = 86400000;
  return [
    {id:uid(), title:"Planejar semana", description:"Organizar prioridades e revisar agenda.", priority:"media", column:"nao-iniciada", activityType:"Organização", dueDate:"", createdAt: now - 6*day, completedAt:null, order:0},
    {id:uid(), title:"Responder e-mails pendentes", description:"Caixa de entrada com itens acumulados.", priority:"alta", column:"andamento", activityType:"Trabalho", dueDate:"", createdAt: now - 4*day, completedAt:null, order:0},
    {id:uid(), title:"Ler artigo sobre produtividade", description:"", priority:"baixa", column:"pausa", activityType:"Estudo", dueDate:"", createdAt: now - 3*day, completedAt:null, order:0},
    {id:uid(), title:"Enviar relatório de ontem", description:"Já revisado e aprovado.", priority:"media", column:"concluida", activityType:"Trabalho", dueDate:"", createdAt: now - 2*day, completedAt: now - 1*day, order:0},
    {id:uid(), title:"Reunião remarcada", description:"Cliente cancelou o horário.", priority:"baixa", column:"cancelada", activityType:"Trabalho", dueDate:"", createdAt: now - 1*day, completedAt:null, order:0},
    {id:uid(), title:"Corrida no parque", description:"30 minutos de corrida leve.", priority:"media", column:"concluida", activityType:"Exercício físico", dueDate:"", createdAt: now - 5*day, completedAt: now - 5*day + 3600000, order:0}
  ];
}
