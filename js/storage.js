/* =========================================================================
   storage.js  (COMPARTILHADO)
   Estado em memória, persistência em localStorage e a regra de negócio
   genérica de mudança de coluna. Usa STORAGE_KEY, APP_META e seedData()
   definidos em js/config-diario.js ou js/config-semana.js (carregado antes
   deste arquivo).
   ========================================================================= */
"use strict";

var state = { tasks: [], editingId: null, currentImage: null };

function uid(){ return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* Move a atividade para outra coluna. Se a página define uma
   completionColumnKey (ex.: "concluida" no Painel Diário), registra/limpa
   completedAt automaticamente. Nas páginas sem esse conceito (ex.:
   Planejador Semanal, onde a coluna é só o dia), isso é ignorado. */
function setTaskColumn(task, newColumn){
  if(APP_META.completionColumnKey){
    if(newColumn === APP_META.completionColumnKey && task.column !== APP_META.completionColumnKey){
      task.completedAt = Date.now();
    } else if(newColumn !== APP_META.completionColumnKey){
      task.completedAt = null;
    }
  }
  task.column = newColumn;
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
