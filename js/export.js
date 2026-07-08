/* =========================================================================
   export.js  (COMPARTILHADO)
   Exportação de dados: CSV das atividades e o relatório completo em PDF
   (resumo, gráficos, tabela e galeria de imagens). Título, nomes de
   arquivo e o resumo textual vêm de APP_META; o restante é genérico.
   Depende de: utils.js, storage.js, dom.js, config-*.js (COLUMNS, APP_META).
   ========================================================================= */
"use strict";

/* ---------- CSV export ---------- */
els.btnCSV.addEventListener("click", function(){
  if(state.tasks.length === 0){ showToast("Não há atividades para exportar."); return; }
  var columnLabel = {}; COLUMNS.forEach(function(c){ columnLabel[c.key] = c.label; });
  var header = ["ID","Titulo","Tipo","Descricao","Prioridade", APP_META.columnFieldLabel,"Vencimento","Criado em"];
  var rows = state.tasks.map(function(t){
    return [
      t.id, t.title, t.activityType || "", t.description || "", PRIORITY_LABEL[t.priority] || t.priority,
      columnLabel[t.column] || t.column, t.dueDate || "",
      new Date(t.createdAt).toLocaleString("pt-BR")
    ].map(csvEscape).join(",");
  });
  var csv = "\uFEFF" + header.join(",") + "\n" + rows.join("\n");
  var blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = APP_META.csvFilePrefix + "_" + todayStamp() + ".csv";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast("CSV exportado.");
});

/* ---------- PDF export ---------- */
els.btnGeneratePDF.addEventListener("click", function(){ generatePDF(); });

function generatePDF(){
  if(state.tasks.length === 0){ showToast("Não há atividades para gerar relatório."); return; }
  showToast("Preparando relatório em PDF...");

  Promise.all([ensureChart(), ensurePdfLibs()]).then(function(){
    buildChartsAndPdf();
  }).catch(function(err){
    console.error(err);
    showToast("Não foi possível carregar as bibliotecas necessárias para o PDF. Verifique sua conexão.");
  });
}

function buildChartsAndPdf(){
  var columnCounts = COLUMNS.map(function(c){
    return { label:c.label, hex:c.hex, count: state.tasks.filter(function(t){return t.column===c.key;}).length };
  });
  var priorityKeys = ["baixa","media","alta"];
  var priorityColors = {baixa:"#7C8798", media:"#F2B84B", alta:"#E0607A"};
  var priorityCounts = priorityKeys.map(function(k){
    return { label:PRIORITY_LABEL[k], hex:priorityColors[k], count: state.tasks.filter(function(t){return t.priority===k;}).length };
  });

  var ctx1 = document.getElementById("chartColumn").getContext("2d");
  var ctx2 = document.getElementById("chartPriority").getContext("2d");

  var chart1 = new Chart(ctx1, {
    type: APP_META.distributionChartType,
    data:{ labels: columnCounts.map(function(c){return c.label;}),
           datasets:[{ data: columnCounts.map(function(c){return c.count;}), backgroundColor: columnCounts.map(function(c){return c.hex;}) }] },
    options: APP_META.distributionChartType === "doughnut" ? {
      animation:false, plugins:{ legend:{ position:"bottom", labels:{ font:{size:13}, color:"#222" } }, title:{ display:true, text:APP_META.distributionChartTitle, font:{size:15}, color:"#222" } }
    } : {
      animation:false, plugins:{ legend:{ display:false }, title:{ display:true, text:APP_META.distributionChartTitle, font:{size:15}, color:"#222" } },
      scales:{ x:{ ticks:{ font:{size:9} } }, y:{ beginAtZero:true, ticks:{ precision:0 } } }
    }
  });

  var chart2 = new Chart(ctx2, {
    type:"bar",
    data:{ labels: priorityCounts.map(function(p){return p.label;}),
           datasets:[{ label:"Atividades", data: priorityCounts.map(function(p){return p.count;}), backgroundColor: priorityCounts.map(function(p){return p.hex;}) }] },
    options:{ animation:false, plugins:{ legend:{ display:false }, title:{ display:true, text:"Atividades por prioridade", font:{size:15}, color:"#222" } },
              scales:{ y:{ beginAtZero:true, ticks:{ precision:0 } } } }
  });

  var typeData = computeTypeBreakdown(state.tasks);
  var ctx3 = document.getElementById("chartType").getContext("2d");
  var chart3 = new Chart(ctx3, {
    type:"bar",
    data:{ labels: typeData.labels,
           datasets:[{ label:"Atividades", data: typeData.counts, backgroundColor: typeData.labels.map(function(l){return typeColorSolid(l);}) }] },
    options:{ animation:false, indexAxis: typeData.labels.length > 6 ? "y" : "x",
              plugins:{ legend:{ display:false }, title:{ display:true, text:"Atividades por tipo", font:{size:15}, color:"#222" } },
              scales:{ x:{ beginAtZero:true, ticks:{ precision:0 } } } }
  });

  var timeline = buildTimeline(state.tasks);
  var ctx4 = document.getElementById("chartTimeline").getContext("2d");
  var chart4 = new Chart(ctx4, {
    type:"line",
    data:{ labels: timeline.labels,
           datasets:[{ label:"Atividades registradas", data: timeline.counts, borderColor:"#2C8C7C", backgroundColor:"rgba(44,140,124,.18)", fill:true, tension:.3, pointRadius: timeline.labels.length > 30 ? 0 : 3 }] },
    options:{ animation:false, plugins:{ legend:{ display:false }, title:{ display:true, text:"Registros ao longo do tempo", font:{size:15}, color:"#222" } },
              scales:{ x:{ ticks:{ maxTicksLimit:10 } }, y:{ beginAtZero:true, ticks:{ precision:0 } } } }
  });

  setTimeout(function(){
    buildPdfDocument(
      chart1.toBase64Image(), chart2.toBase64Image(), chart3.toBase64Image(), chart4.toBase64Image(),
      columnCounts, priorityCounts
    );
    chart1.destroy(); chart2.destroy(); chart3.destroy(); chart4.destroy();
  }, 200);
}

function buildPdfDocument(img1, img2, img3, img4, columnCounts, priorityCounts){
  var jsPDF = window.jspdf.jsPDF;
  var doc = new jsPDF({ unit:"pt", format:"a4" });
  var pageWidth = doc.internal.pageSize.getWidth();
  var margin = 40;
  var y = 50;

  doc.setFont("helvetica","bold"); doc.setFontSize(20);
  doc.text(APP_META.pdfTitle, margin, y);
  y += 20;
  doc.setFont("helvetica","normal"); doc.setFontSize(10.5); doc.setTextColor(90);
  var now = new Date();
  doc.text("Gerado em " + now.toLocaleDateString("pt-BR") + " às " + now.toLocaleTimeString("pt-BR"), margin, y);
  y += 26;

  doc.setTextColor(30); doc.setFontSize(11);
  var total = state.tasks.length;
  var introLines = doc.splitTextToSize(APP_META.pdfIntro, pageWidth - margin*2);
  doc.text(introLines, margin, y);
  y += introLines.length * 14 + 10;

  doc.setFont("helvetica","bold"); doc.setFontSize(12.5);
  doc.text("Resumo geral", margin, y); y += 16;
  doc.setFont("helvetica","normal"); doc.setFontSize(10.5);
  var summaryLines = ["Total de atividades: " + total];

  if(APP_META.completionColumnKey){
    var concluidas = state.tasks.filter(function(t){return t.column===APP_META.completionColumnKey;}).length;
    var canceladas = APP_META.cancelColumnKey ? state.tasks.filter(function(t){return t.column===APP_META.cancelColumnKey;}).length : 0;
    var taxa = total ? Math.round((concluidas/total)*100) : 0;
    summaryLines.push("Concluídas: " + concluidas + "   ·   Canceladas: " + canceladas + "   ·   Taxa de conclusão: " + taxa + "%");
  } else {
    var topEntry = columnCounts.reduce(function(best, c){ return (!best || c.count > best.count) ? c : best; }, null);
    summaryLines.push("Coluna com mais atividades: " + (topEntry && topEntry.count > 0 ? topEntry.label + " (" + topEntry.count + ")" : "—"));
  }
  summaryLines.forEach(function(line){ doc.text(line, margin, y); y += 15; });
  y += 8;

  var chartW = (pageWidth - margin*2 - 16) / 2;
  var chartH = chartW * (320/500);
  doc.addImage(img1, "PNG", margin, y, chartW, chartH);
  doc.addImage(img2, "PNG", margin + chartW + 16, y, chartW, chartH);
  y += chartH + 26;

  doc.addPage();
  var y2 = 50;
  doc.setFont("helvetica","bold"); doc.setFontSize(14); doc.setTextColor(20);
  doc.text("Tipos de atividade e evolução temporal", margin, y2); y2 += 14;
  doc.setFont("helvetica","normal"); doc.setFontSize(9.5); doc.setTextColor(90);
  doc.text("Distribuição das atividades cadastradas por tipo e volume de registros ao longo do tempo.", margin, y2);
  y2 += 22;
  var fullW = pageWidth - margin*2;
  var chartH2 = fullW * (280/700);
  doc.addImage(img3, "PNG", margin, y2, fullW, chartH2);
  y2 += chartH2 + 22;
  doc.addImage(img4, "PNG", margin, y2, fullW, chartH2);

  doc.addPage();
  y = 50;
  doc.setFont("helvetica","bold"); doc.setFontSize(12.5); doc.setTextColor(20);
  doc.text("Lista de atividades", margin, y); y += 8;

  var columnLabel = {}; COLUMNS.forEach(function(c){ columnLabel[c.key] = c.label; });
  var body = state.tasks
    .slice()
    .sort(function(a,b){ return a.createdAt - b.createdAt; })
    .map(function(t){
      return [
        t.title,
        t.activityType && t.activityType.trim() ? t.activityType.trim() : "—",
        columnLabel[t.column] || t.column,
        PRIORITY_LABEL[t.priority] || t.priority,
        t.dueDate ? formatDate(t.dueDate) : "—",
        t.description ? (t.description.length > 50 ? t.description.slice(0,47)+"..." : t.description) : "—"
      ];
    });

  doc.autoTable({
    startY: y + 10,
    margin:{ left: margin, right: margin },
    head:[["Título","Tipo", APP_META.columnFieldLabel, "Prioridade","Vencimento","Descrição"]],
    body: body,
    styles:{ font:"helvetica", fontSize:9, cellPadding:5, overflow:"linebreak" },
    headStyles:{ fillColor:[26,29,36], textColor:255 },
    columnStyles:{ 5:{ cellWidth: 140 } }
  });

  addImageGallery(doc, margin, pageWidth);
  stampFooters(doc, margin, pageWidth);

  doc.save(APP_META.pdfFilePrefix + "_" + todayStamp() + ".pdf");
  showToast("Relatório PDF gerado.");
}

function addImageGallery(doc, margin, pageWidth){
  var withImages = state.tasks.filter(function(t){ return !!t.image; });
  if(withImages.length === 0) return;

  var pageHeight = doc.internal.pageSize.getHeight();
  doc.addPage();
  var y = 50;

  doc.setFont("helvetica","bold"); doc.setFontSize(14); doc.setTextColor(20);
  doc.text("Registro fotográfico das atividades", margin, y);
  y += 14;
  doc.setFont("helvetica","normal"); doc.setFontSize(9.5); doc.setTextColor(90);
  doc.text("Imagens anexadas às atividades cadastradas no painel.", margin, y);
  y += 20;

  var columnLabel = {}; COLUMNS.forEach(function(c){ columnLabel[c.key] = c.label; });
  var cols = 3;
  var gap = 14;
  var cellW = (pageWidth - margin*2 - gap*(cols-1)) / cols;
  var cellImgH = cellW * 0.72;
  var captionH = 30;
  var cellH = cellImgH + captionH;
  var x = margin, col = 0;

  withImages.forEach(function(t){
    if(y + cellH > pageHeight - 50){
      doc.addPage(); y = 50; x = margin; col = 0;
    }
    var iw = t.imageWidth || 400, ih = t.imageHeight || 300;
    var scale = Math.min(cellW/iw, cellImgH/ih);
    var dw = iw*scale, dh = ih*scale;
    var dx = x + (cellW-dw)/2, dy = y + (cellImgH-dh)/2;
    try{ doc.addImage(t.image, "JPEG", dx, dy, dw, dh); }catch(e){ /* ignora imagem corrompida */ }
    doc.setDrawColor(225); doc.setLineWidth(0.6); doc.rect(x, y, cellW, cellImgH);

    doc.setFont("helvetica","bold"); doc.setFontSize(9); doc.setTextColor(25);
    var titleLines = doc.splitTextToSize(t.title, cellW).slice(0,2);
    doc.text(titleLines, x, y + cellImgH + 11);
    doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(columnLabel[t.column] || t.column, x, y + cellImgH + 11 + titleLines.length*10);

    col++;
    if(col >= cols){ col = 0; x = margin; y += cellH + gap; }
    else { x += cellW + gap; }
  });
}

function stampFooters(doc, margin, pageWidth){
  var pageHeight = doc.internal.pageSize.getHeight();
  var totalPages = doc.internal.getNumberOfPages();
  for(var i = 1; i <= totalPages; i++){
    doc.setPage(i);
    doc.setFont("helvetica","normal"); doc.setFontSize(8.5); doc.setTextColor(140);
    doc.text(APP_META.pdfBrand + " — Relatório gerado automaticamente", margin, pageHeight - 20);
    doc.text("Página " + i + " de " + totalPages, pageWidth - margin, pageHeight - 20, {align:"right"});
  }
}
