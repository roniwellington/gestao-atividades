/* =========================================================================
   config-semana.js  (ESPECÍFICO da página Planejador Semanal — semana.html)
   Espelho de config-diario.js, mas com as colunas representando dias da
   semana em vez de status. Nenhum outro arquivo JS muda entre as páginas.
   Deve ser o PRIMEIRO script carregado na página.
   ========================================================================= */
"use strict";

/* Colunas do quadro: dias da semana */
var COLUMNS = [
  {key:"segunda", label:"Segunda-feira", hex:"#6FA8DC"},
  {key:"terca",   label:"Terça-feira",   hex:"#4DD6C0"},
  {key:"quarta",  label:"Quarta-feira",  hex:"#8AE0A0"},
  {key:"quinta",  label:"Quinta-feira",  hex:"#F2B84B"},
  {key:"sexta",   label:"Sexta-feira",   hex:"#B98AE0"},
  {key:"sabado",  label:"Sábado",        hex:"#E0A860"},
  {key:"domingo", label:"Domingo",       hex:"#E0607A"}
];

var STORAGE_KEY = "planejador_semanal_tasks_v1";

var APP_META = {
  pageTitle: "Planejador Semanal — Kanban por Dia da Semana",
  headerTitle: "Planejador Semanal",
  otherPage: { href: "index.html", label: "↔ Painel Diário" },

  columnFieldLabel: "Dia da semana",
  pulseLabel: "Panorama da semana",
  defaultColumnKey: "segunda",

  /* Sem coluna de "concluída"/"cancelada": o relatório troca as métricas
     de conclusão por um KPI de "coluna (dia) com mais atividades". */
  completionColumnKey: null,
  cancelColumnKey: null,

  distributionChartType: "bar",
  distributionChartTitle: "Por dia da semana",

  csvFilePrefix: "atividades_semana",
  pdfFilePrefix: "relatorio-semana",
  pdfTitle: "Relatório do Planejador Semanal",
  pdfIntro: "Este relatório apresenta um panorama consolidado das atividades do Planejador Semanal, " +
    "incluindo a distribuição por dia da semana, prioridade e tipo, a evolução dos registros ao longo do tempo, " +
    "além da listagem completa dos itens cadastrados.",
  pdfBrand: "Planejador Semanal"
};

function seedData(){
  var now = Date.now();
  var day = 86400000;
  return [
    {id:uid(), title:"Planejar a semana", description:"Revisar compromissos e prioridades.", priority:"media", column:"segunda", activityType:"Organização", dueDate:"", createdAt: now - 6*day, order:0},
    {id:uid(), title:"Treino de pernas", description:"Academia às 18h.", priority:"media", column:"terca", activityType:"Exercício físico", dueDate:"", createdAt: now - 5*day, order:0},
    {id:uid(), title:"Reunião de equipe", description:"Alinhamento semanal do projeto.", priority:"alta", column:"quarta", activityType:"Trabalho", dueDate:"", createdAt: now - 4*day, order:0},
    {id:uid(), title:"Estudar para a prova", description:"Capítulos 3 e 4 do livro.", priority:"alta", column:"quinta", activityType:"Estudo", dueDate:"", createdAt: now - 3*day, order:0},
    {id:uid(), title:"Happy hour com amigos", description:"", priority:"baixa", column:"sexta", activityType:"Lazer", dueDate:"", createdAt: now - 2*day, order:0},
    {id:uid(), title:"Faxina em casa", description:"Organizar e limpar a casa toda.", priority:"media", column:"sabado", activityType:"Casa", dueDate:"", createdAt: now - 1*day, order:0},
    {id:uid(), title:"Descanso e leitura", description:"Ler algumas páginas antes de dormir.", priority:"baixa", column:"domingo", activityType:"Leitura", dueDate:"", createdAt: now, order:0}
  ];
}
