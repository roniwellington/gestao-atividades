/* =========================================================================
   storage.js
   Estado em memória, persistência em localStorage e regras de domínio
   básicas (criação de id, aplicação de mudança de status).
   Depende de: utils.js (nenhuma dependência direta, mas é carregado depois).
   ========================================================================= */
"use strict";

var STORAGE_KEY = "painel_diario_tasks_v1";

var state = { tasks: [], editingId: null, currentImage: null };

function uid(){ return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

function applyStatus(task, newStatus){
  if(newStatus === "concluida" && task.status !== "concluida"){
    task.completedAt = Date.now();
  } else if(newStatus !== "concluida"){
    task.completedAt = null;
  }
  task.status = newStatus;
}

function load(){
  try{
    var raw = localStorage.getItem(STORAGE_KEY);
    if(raw){ state.tasks = JSON.parse(raw); return; }
  }catch(e){ console.warn("Falha ao ler localStorage", e); }
  state.tasks = seedData();
  save();
}

function save(){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks)); }
  catch(e){ showToast("Não foi possível salvar os dados no navegador."); }
}

function seedData(){
  var now = Date.now();
  var day = 86400000;
  return [
    {id:uid(), title:"Planejar semana", description:"Organizar prioridades e revisar agenda.", priority:"media", status:"nao-iniciada", activityType:"Organização", dueDate:"", createdAt: now - 6*day, completedAt:null, order:0},
    {id:uid(), title:"Responder e-mails pendentes", description:"Caixa de entrada com itens acumulados.", priority:"alta", status:"andamento", activityType:"Trabalho", dueDate:"", createdAt: now - 4*day, completedAt:null, order:0},
    {id:uid(), title:"Ler artigo sobre produtividade", description:"", priority:"baixa", status:"pausa", activityType:"Estudo", dueDate:"", createdAt: now - 3*day, completedAt:null, order:0},
    {id:uid(), title:"Enviar relatório de ontem", description:"Já revisado e aprovado.", priority:"media", status:"concluida", activityType:"Trabalho", dueDate:"", createdAt: now - 2*day, completedAt: now - 1*day, order:0},
    {id:uid(), title:"Reunião remarcada", description:"Cliente cancelou o horário.", priority:"baixa", status:"cancelada", activityType:"Trabalho", dueDate:"", createdAt: now - 1*day, completedAt:null, order:0},
    {id:uid(), title:"Corrida no parque", description:"30 minutos de corrida leve.", priority:"media", status:"concluida", activityType:"Exercício físico", dueDate:"", createdAt: now - 5*day, completedAt: now - 5*day + 3600000, order:0}
  ];
}
