/* =========================================================================
   dom.js  (COMPARTILHADO)
   Cache central de referências a elementos do DOM usadas por toda a
   aplicação, além do relógio do cabeçalho e do helper de toast.
   Como as duas páginas usam os mesmos IDs de elemento (só o texto visível
   muda, via HTML estático de cada página), este arquivo funciona
   igualmente para as duas.
   Depende de: nenhum outro arquivo JS (só precisa do HTML já carregado).
   ========================================================================= */
"use strict";

var els = {
  board: document.getElementById("board"),
  headerTitle: document.getElementById("headerTitle"),
  navSwitchLink: document.getElementById("navSwitchLink"),
  columnFieldLabel: document.getElementById("columnFieldLabel"),
  pulseBar: document.getElementById("pulseBar"),
  pulseLegend: document.getElementById("pulseLegend"),
  pulseTotal: document.getElementById("pulseTotal"),
  pulseLabel: document.getElementById("pulseLabel"),
  overlay: document.getElementById("overlay"),
  form: document.getElementById("taskForm"),
  modalTitle: document.getElementById("modalTitle"),
  fTitle: document.getElementById("fTitle"),
  fDesc: document.getElementById("fDesc"),
  fPriority: document.getElementById("fPriority"),
  fDue: document.getElementById("fDue"),
  fColumn: document.getElementById("fColumn"),
  fType: document.getElementById("fType"),
  typeList: document.getElementById("typeList"),
  typeFilter: document.getElementById("typeFilter"),
  fImageInput: document.getElementById("fImageInput"),
  imagePreviewWrap: document.getElementById("imagePreviewWrap"),
  imagePreview: document.getElementById("imagePreview"),
  btnRemoveImage: document.getElementById("btnRemoveImage"),
  btnDelete: document.getElementById("btnDelete"),
  btnCancel: document.getElementById("btnCancel"),
  btnNew: document.getElementById("btnNew"),
  btnCSV: document.getElementById("btnCSV"),
  btnOpenReport: document.getElementById("btnOpenReport"),
  reportOverlay: document.getElementById("reportOverlay"),
  btnCloseReport: document.getElementById("btnCloseReport"),
  btnGeneratePDF: document.getElementById("btnGeneratePDF"),
  kpiGrid: document.getElementById("kpiGrid"),
  overdueSection: document.getElementById("overdueSection"),
  toast: document.getElementById("toast"),
  searchInput: document.getElementById("searchInput"),
  priorityFilter: document.getElementById("priorityFilter"),
  btnClearFilters: document.getElementById("btnClearFilters"),
  clockText: document.getElementById("clockText")
};

function showToast(msg){
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(function(){ els.toast.classList.remove("show"); }, 2200);
}

/* ---------- Clock ---------- */
function tickClock(){
  var d = new Date();
  var opts = {weekday:"long", day:"2-digit", month:"long"};
  var dateStr = d.toLocaleDateString("pt-BR", opts);
  var timeStr = d.toLocaleTimeString("pt-BR", {hour:"2-digit", minute:"2-digit"});
  els.clockText.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1) + " · " + timeStr;
}
tickClock();
setInterval(tickClock, 30000);
