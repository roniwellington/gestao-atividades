/* =========================================================================
   board.js
   Renderização do quadro kanban: filtros, colunas, cards e a barra de
   panorama do dia.
   Depende de: utils.js, storage.js, dom.js.
   ========================================================================= */
"use strict";

/* ---------- Filtering ---------- */
function getFilteredTasks(){
  var q = els.searchInput.value.trim().toLowerCase();
  var pr = els.priorityFilter.value;
  var ty = els.typeFilter.value;
  return state.tasks.filter(function(t){
    var matchQ = !q || (t.title.toLowerCase().indexOf(q) > -1 || (t.description||"").toLowerCase().indexOf(q) > -1);
    var matchP = !pr || t.priority === pr;
    var matchT = !ty || (t.activityType || "").trim() === ty;
    return matchQ && matchP && matchT;
  });
}

function getDistinctTypes(){
  var set = {};
  state.tasks.forEach(function(t){
    var v = (t.activityType || "").trim();
    if(v) set[v] = true;
  });
  return Object.keys(set).sort(function(a,b){ return a.localeCompare(b, "pt-BR"); });
}

/* ---------- Render ---------- */
function render(){
  refreshTypeOptions();
  els.board.innerHTML = "";
  var filtered = getFilteredTasks();

  STATUSES.forEach(function(st){
    var col = document.createElement("section");
    col.className = "column";
    col.setAttribute("data-status", st.key);

    var head = document.createElement("div");
    head.className = "column-head";
    head.innerHTML =
      '<div class="name"><i style="background:'+st.hex+'"></i>'+st.label+'</div>' +
      '<div class="count">'+ filtered.filter(function(t){return t.status===st.key;}).length +'</div>';
    col.appendChild(head);

    var list = document.createElement("div");
    list.className = "column-list";
    list.setAttribute("data-status", st.key);

    var colTasks = filtered.filter(function(t){ return t.status === st.key; })
                            .sort(function(a,b){ return (a.order||0) - (b.order||0); });

    if(colTasks.length === 0){
      var hint = document.createElement("div");
      hint.className = "empty-hint";
      hint.textContent = "Nenhuma atividade aqui";
      list.appendChild(hint);
    } else {
      colTasks.forEach(function(t){ list.appendChild(buildCard(t)); });
    }
    col.appendChild(list);

    var addBtn = document.createElement("button");
    addBtn.className = "column-add";
    addBtn.type = "button";
    addBtn.textContent = "+ adicionar aqui";
    addBtn.addEventListener("click", function(){ openModal(null, st.key); });
    col.appendChild(addBtn);

    els.board.appendChild(col);
  });

  renderPulse();
}

function refreshTypeOptions(){
  var types = getDistinctTypes();
  var currentFilter = els.typeFilter.value;
  els.typeFilter.innerHTML = '<option value="">Todos os tipos</option>';
  types.forEach(function(ty){
    var opt = document.createElement("option");
    opt.value = ty; opt.textContent = ty;
    els.typeFilter.appendChild(opt);
  });
  if(types.indexOf(currentFilter) > -1) els.typeFilter.value = currentFilter;

  els.typeList.innerHTML = "";
  types.forEach(function(ty){
    var opt = document.createElement("option");
    opt.value = ty;
    els.typeList.appendChild(opt);
  });
}

function buildCard(t){
  var card = document.createElement("div");
  card.className = "task-card";
  card.setAttribute("data-id", t.id);

  var dueHtml = t.dueDate ? '<span class="badge due">'+ formatDate(t.dueDate) +'</span>' : "";
  var imgHtml = t.image ? '<img class="card-thumb" src="'+ t.image +'" alt="Imagem da atividade: '+ escapeHtml(t.title) +'">' : "";

  card.innerHTML =
    imgHtml +
    '<div class="row1">' +
      '<h3></h3>' +
      '<div class="card-actions">' +
        '<button class="icon-btn" data-action="edit" title="Editar" aria-label="Editar atividade">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
        '</button>' +
        '<button class="icon-btn" data-action="delete" title="Excluir" aria-label="Excluir atividade">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<p class="desc"></p>' +
    '<div class="card-meta">' +
      '<span class="badge '+t.priority+'">'+ PRIORITY_LABEL[t.priority] +'</span>' +
      dueHtml +
    '</div>';

  card.querySelector("h3").textContent = t.title;
  var descEl = card.querySelector(".desc");
  if(t.description){ descEl.textContent = t.description; } else { descEl.remove(); }

  if(t.activityType && t.activityType.trim()){
    var typeBadge = document.createElement("span");
    typeBadge.className = "badge";
    typeBadge.textContent = t.activityType.trim();
    typeBadge.style.background = typeColorSoft(t.activityType);
    typeBadge.style.color = typeColorText(t.activityType);
    card.querySelector(".card-meta").insertBefore(typeBadge, card.querySelector(".card-meta").firstChild);
  }

  var select = document.createElement("select");
  select.className = "status-select";
  select.setAttribute("aria-label", "Mover atividade para outro status");
  STATUSES.forEach(function(s){
    var opt = document.createElement("option");
    opt.value = s.key; opt.textContent = "Mover para: " + s.label;
    if(s.key === t.status) opt.selected = true;
    select.appendChild(opt);
  });
  select.addEventListener("change", function(){
    moveTask(t.id, select.value, null);
  });
  card.appendChild(select);

  card.querySelector('[data-action="edit"]').addEventListener("click", function(e){
    e.stopPropagation(); openModal(t.id);
  });
  card.querySelector('[data-action="delete"]').addEventListener("click", function(e){
    e.stopPropagation(); requestDelete(t.id);
  });

  card.addEventListener("pointerdown", function(e){ onCardPointerDown(e, card, t.id); });

  return card;
}

function renderPulse(){
  var tasks = state.tasks;
  var total = tasks.length;
  els.pulseTotal.textContent = total + (total === 1 ? " atividade" : " atividades");
  els.pulseBar.innerHTML = "";
  els.pulseLegend.innerHTML = "";
  STATUSES.forEach(function(st){
    var count = tasks.filter(function(t){ return t.status === st.key; }).length;
    var pct = total ? (count/total*100) : 0;
    var seg = document.createElement("div");
    seg.className = "pulse-seg";
    seg.style.width = pct + "%";
    seg.style.background = st.hex;
    seg.title = st.label + ": " + count;
    els.pulseBar.appendChild(seg);

    var legend = document.createElement("span");
    legend.innerHTML = '<i style="background:'+st.hex+'"></i>'+st.label+' · '+count;
    els.pulseLegend.appendChild(legend);
  });
}

/* ---------- Filters wiring ---------- */
els.searchInput.addEventListener("input", render);
els.priorityFilter.addEventListener("change", render);
els.typeFilter.addEventListener("change", render);
els.btnClearFilters.addEventListener("click", function(){
  els.searchInput.value = ""; els.priorityFilter.value = ""; els.typeFilter.value = ""; render();
});
