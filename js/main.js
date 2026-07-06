/* =========================================================================
   main.js
   Ponto de entrada da aplicação: liga o atalho de teclado que fecha
   qualquer modal aberto e dispara a carga inicial dos dados.
   Deve ser o ÚLTIMO arquivo carregado, pois depende de tudo o mais
   (storage.js, tasks.js, report.js, board.js).
   ========================================================================= */
"use strict";

document.addEventListener("keydown", function(e){
  if(e.key !== "Escape") return;
  if(els.overlay.classList.contains("open")) closeModal();
  if(els.reportOverlay.classList.contains("open")) closeReportModal();
});

/* ---------- Init ---------- */
load();
render();
