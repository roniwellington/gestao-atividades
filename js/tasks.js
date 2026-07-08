/* =========================================================================
   tasks.js  (COMPARTILHADO)
   CRUD de atividades: abertura/fechamento do modal, criação, edição e
   exclusão. O rótulo do campo de coluna ("Status" ou "Dia da semana") é
   texto estático de cada página — aqui só lidamos com a chave genérica.
   Depende de: utils.js, storage.js, dom.js, images.js, board.js (render),
   config-*.js (COLUMNS, APP_META).
   ========================================================================= */
"use strict";

function openModal(taskId, presetColumn){
  state.editingId = taskId || null;
  var t = taskId ? state.tasks.find(function(x){return x.id===taskId;}) : null;

  els.fColumn.innerHTML = "";
  COLUMNS.forEach(function(col){
    var opt = document.createElement("option");
    opt.value = col.key; opt.textContent = col.label;
    els.fColumn.appendChild(opt);
  });

  if(t){
    els.modalTitle.textContent = "Editar atividade";
    els.fTitle.value = t.title;
    els.fDesc.value = t.description || "";
    els.fPriority.value = t.priority;
    els.fDue.value = t.dueDate || "";
    els.fType.value = t.activityType || "";
    els.fColumn.value = t.column;
    els.btnDelete.style.display = "inline-flex";
    els.fImageInput.value = "";
    if(t.image){
      state.currentImage = { dataUrl: t.image, width: t.imageWidth, height: t.imageHeight };
      showImagePreview(t.image);
    } else {
      state.currentImage = null;
      hideImagePreview();
    }
  } else {
    els.modalTitle.textContent = "Nova atividade";
    els.form.reset();
    els.fPriority.value = "media";
    els.fColumn.value = presetColumn || APP_META.defaultColumnKey;
    els.btnDelete.style.display = "none";
    els.fImageInput.value = "";
    state.currentImage = null;
    hideImagePreview();
  }
  els.overlay.classList.add("open");
  setTimeout(function(){ els.fTitle.focus(); }, 50);
}

function closeModal(){
  els.overlay.classList.remove("open");
  state.editingId = null;
  state.currentImage = null;
}

els.form.addEventListener("submit", function(e){
  e.preventDefault();
  var title = els.fTitle.value.trim();
  if(!title){ els.fTitle.focus(); return; }

  if(state.editingId){
    var t = state.tasks.find(function(x){return x.id===state.editingId;});
    t.title = title;
    t.description = els.fDesc.value.trim();
    t.priority = els.fPriority.value;
    t.dueDate = els.fDue.value;
    t.activityType = els.fType.value.trim();
    t.image = state.currentImage ? state.currentImage.dataUrl : null;
    t.imageWidth = state.currentImage ? state.currentImage.width : null;
    t.imageHeight = state.currentImage ? state.currentImage.height : null;
    setTaskColumn(t, els.fColumn.value);
    showToast("Atividade atualizada.");
  } else {
    var newTask = {
      id: uid(), title: title, description: els.fDesc.value.trim(),
      priority: els.fPriority.value, column: APP_META.defaultColumnKey,
      dueDate: els.fDue.value, activityType: els.fType.value.trim(),
      createdAt: Date.now(), completedAt: null, order: Date.now(),
      image: state.currentImage ? state.currentImage.dataUrl : null,
      imageWidth: state.currentImage ? state.currentImage.width : null,
      imageHeight: state.currentImage ? state.currentImage.height : null
    };
    setTaskColumn(newTask, els.fColumn.value);
    state.tasks.push(newTask);
    showToast("Atividade criada.");
  }
  save(); render(); closeModal();
});

els.btnCancel.addEventListener("click", closeModal);
els.overlay.addEventListener("click", function(e){ if(e.target === els.overlay) closeModal(); });

els.btnDelete.addEventListener("click", function(){
  if(state.editingId){ requestDelete(state.editingId); closeModal(); }
});

function requestDelete(id){
  var t = state.tasks.find(function(x){return x.id===id;});
  if(!t) return;
  if(confirm('Excluir a atividade "' + t.title + '"? Esta ação não pode ser desfeita.')){
    state.tasks = state.tasks.filter(function(x){ return x.id !== id; });
    save(); render();
    showToast("Atividade excluída.");
  }
}

els.btnNew.addEventListener("click", function(){ openModal(null, null); });
