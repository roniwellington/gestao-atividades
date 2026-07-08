/* =========================================================================
   dragdrop.js  (COMPARTILHADO)
   Arrastar e soltar entre colunas, baseado em Pointer Events (funciona com
   mouse e toque). Move o card real seguindo o ponteiro e usa um
   placeholder para indicar o ponto de inserção. Não conhece o significado
   das colunas — apenas lê o atributo "data-column".
   Depende de: storage.js (state, setTaskColumn, save), board.js (render).
   ========================================================================= */
"use strict";

var drag = {
  active:false, card:null, id:null, placeholder:null,
  offsetX:0, offsetY:0, width:0, height:0, moved:false, startX:0, startY:0
};

function onCardPointerDown(e, card, id){
  if(e.target.closest(".icon-btn") || e.target.closest(".status-select")) return;
  if(e.button !== undefined && e.button !== 0) return;

  var rect = card.getBoundingClientRect();
  drag.card = card; drag.id = id; drag.moved = false;
  drag.offsetX = e.clientX - rect.left; drag.offsetY = e.clientY - rect.top;
  drag.width = rect.width; drag.height = rect.height;
  drag.startX = e.clientX; drag.startY = e.clientY;

  function onMove(ev){ onCardPointerMove(ev); }
  function onUp(ev){
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    onCardPointerUp(ev);
  }
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}

function activateDrag(e){
  drag.active = true;
  drag.moved = true;
  var card = drag.card;
  drag.placeholder = document.createElement("div");
  drag.placeholder.className = "card-placeholder";
  drag.placeholder.style.height = drag.height + "px";
  card.parentNode.insertBefore(drag.placeholder, card.nextSibling);

  card.style.width = drag.width + "px";
  card.classList.add("dragging-fixed");
  card.style.left = (e.clientX - drag.offsetX) + "px";
  card.style.top = (e.clientY - drag.offsetY) + "px";
  card.style.pointerEvents = "none";
  document.body.style.cursor = "grabbing";
}

function onCardPointerMove(e){
  if(!drag.card) return;
  var dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if(!drag.active){
    if(Math.abs(dx) > 6 || Math.abs(dy) > 6) activateDrag(e); else return;
  }
  e.preventDefault();
  drag.card.style.left = (e.clientX - drag.offsetX) + "px";
  drag.card.style.top = (e.clientY - drag.offsetY) + "px";

  var el = document.elementFromPoint(e.clientX, e.clientY);
  var list = el ? el.closest(".column-list") : null;
  if(list){
    var afterEl = getDragAfterElement(list, e.clientY);
    if(afterEl == null){ list.appendChild(drag.placeholder); }
    else { list.insertBefore(drag.placeholder, afterEl); }
  }
}

function getDragAfterElement(container, y){
  var els2 = Array.prototype.slice.call(container.querySelectorAll(".task-card:not(.dragging-fixed)"));
  var result = {offset:-Infinity, el:null};
  els2.forEach(function(child){
    var box = child.getBoundingClientRect();
    var offset = y - box.top - box.height/2;
    if(offset < 0 && offset > result.offset){ result = {offset:offset, el:child}; }
  });
  return result.el;
}

function onCardPointerUp(){
  if(!drag.card) return;
  if(drag.active && drag.placeholder){
    var targetList = drag.placeholder.parentNode;
    var targetColumn = targetList.getAttribute("data-column");
    var siblings = Array.prototype.slice.call(targetList.children);
    var idx = siblings.indexOf(drag.placeholder);

    var t = state.tasks.find(function(x){ return x.id === drag.id; });
    if(t){
      setTaskColumn(t, targetColumn);
      var base = Date.now();
      t.order = base - (siblings.length - idx);
      save();
    }
    drag.placeholder.remove();
  }
  if(drag.card){
    drag.card.classList.remove("dragging-fixed");
    drag.card.style.cssText = "";
  }
  document.body.style.cursor = "";
  drag.active = false; drag.card = null; drag.id = null; drag.placeholder = null;
  render();
}

function moveTask(id, newColumn, newOrder){
  var t = state.tasks.find(function(x){return x.id===id;});
  if(!t) return;
  setTaskColumn(t, newColumn);
  t.order = (newOrder === null || newOrder === undefined) ? Date.now() : newOrder;
  save(); render();
}
