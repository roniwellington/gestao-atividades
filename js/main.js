/* =========================================================================
   main.js  (COMPARTILHADO)
   Ponto de entrada da aplicação: aplica os textos específicos de cada
   página (título, cabeçalho, rótulo da coluna, link de navegação) a
   partir de APP_META, liga o atalho de teclado que fecha qualquer modal
   aberto e dispara a carga inicial dos dados.
   Deve ser o ÚLTIMO arquivo carregado, pois depende de tudo o mais
   (config-*.js, storage.js, tasks.js, report.js, board.js).
   ========================================================================= */
"use strict";

function applyAppMeta(){
  document.title = APP_META.pageTitle;
  els.headerTitle.textContent = APP_META.headerTitle;
  els.pulseLabel.textContent = APP_META.pulseLabel;
  els.columnFieldLabel.textContent = APP_META.columnFieldLabel;
  els.navSwitchLink.href = APP_META.otherPage.href;
  els.navSwitchLink.textContent = APP_META.otherPage.label;
}

document.addEventListener("keydown", function(e){
  if(e.key !== "Escape") return;
  if(els.overlay.classList.contains("open")) closeModal();
  if(els.reportOverlay.classList.contains("open")) closeReportModal();
});

/* ---------- Init ---------- */
applyAppMeta();
load();
render();
