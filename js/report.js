/* =========================================================================
   report.js  (COMPARTILHADO)
   Popup de relatório de desempenho: cálculo de métricas e gráficos ao vivo
   (Chart.js). As métricas de conclusão/cancelamento só aparecem quando a
   página define APP_META.completionColumnKey (caso do Painel Diário); nas
   páginas sem esse conceito (caso do Planejador Semanal), entra no lugar
   um KPI genérico de "coluna com mais atividades".
   Depende de: utils.js, storage.js, dom.js, config-*.js (COLUMNS, APP_META).
   ========================================================================= */
"use strict";

var liveChart1 = null, liveChart2 = null, liveChart3 = null, liveChart4 = null;

function computeMetrics(){
  var tasks = state.tasks;
  var total = tasks.length;
  var byColumn = {};
  COLUMNS.forEach(function(col){ byColumn[col.key] = tasks.filter(function(t){return t.column===col.key;}).length; });

  var excludeKeys = [APP_META.completionColumnKey, APP_META.cancelColumnKey].filter(Boolean);

  var todayZero = new Date(); todayZero.setHours(0,0,0,0);
  var in7 = new Date(todayZero.getTime() + 7*86400000);

  var overdue = tasks.filter(function(t){
    if(!t.dueDate || excludeKeys.indexOf(t.column) > -1) return false;
    var d = new Date(t.dueDate + "T00:00:00");
    return d < todayZero;
  }).sort(function(a,b){ return new Date(a.dueDate) - new Date(b.dueDate); });

  var dueSoon = tasks.filter(function(t){
    if(!t.dueDate || excludeKeys.indexOf(t.column) > -1) return false;
    var d = new Date(t.dueDate + "T00:00:00");
    return d >= todayZero && d <= in7;
  }).length;

  var comImagem = tasks.filter(function(t){ return !!t.image; }).length;
  var typeBreakdown = computeTypeBreakdown(tasks);
  var topType = typeBreakdown.labels.length ? (typeBreakdown.labels[0] + " (" + typeBreakdown.counts[0] + ")") : "—";

  var m = {
    total: total, byColumn: byColumn, overdue: overdue, dueSoon: dueSoon,
    comImagem: comImagem, typeBreakdown: typeBreakdown, topType: topType
  };

  if(APP_META.completionColumnKey){
    var concluida = byColumn[APP_META.completionColumnKey] || 0;
    var cancelada = APP_META.cancelColumnKey ? (byColumn[APP_META.cancelColumnKey] || 0) : 0;
    var completedWithTime = tasks.filter(function(t){ return t.completedAt; });
    var avgDays = null;
    if(completedWithTime.length){
      var sum = completedWithTime.reduce(function(acc,t){ return acc + (t.completedAt - t.createdAt); }, 0);
      avgDays = (sum / completedWithTime.length / 86400000);
    }
    var resolved = concluida + cancelada;
    m.concluida = concluida;
    m.cancelada = cancelada;
    m.taxaConclusao = total ? Math.round((concluida/total)*100) : 0;
    m.avgDays = avgDays;
    m.indiceResolucao = resolved ? Math.round((concluida/resolved)*100) : null;
  } else {
    var topEntry = COLUMNS.reduce(function(best, col){
      var count = byColumn[col.key] || 0;
      return (!best || count > best.count) ? {label: col.label, count: count} : best;
    }, null);
    m.topColumn = (topEntry && topEntry.count > 0) ? (topEntry.label + " (" + topEntry.count + ")") : "—";
  }
  return m;
}

function kpiCard(value, label, variant){
  var cls = "kpi-card" + (variant ? " " + variant : "");
  return '<div class="'+cls+'"><div class="kpi-value">'+value+'</div><div class="kpi-label">'+label+'</div></div>';
}

function buildKpiGrid(m){
  var html = kpiCard(m.total, "Total de atividades");

  if(APP_META.completionColumnKey){
    var completionLabel = COLUMNS.filter(function(c){return c.key===APP_META.completionColumnKey;})[0];
    var cancelLabel = COLUMNS.filter(function(c){return c.key===APP_META.cancelColumnKey;})[0];

    COLUMNS.forEach(function(col){
      if(col.key !== APP_META.completionColumnKey && col.key !== APP_META.cancelColumnKey){
        html += kpiCard(m.byColumn[col.key] || 0, col.label);
      }
    });
    html += kpiCard(m.concluida + " (" + m.taxaConclusao + "%)", (completionLabel ? completionLabel.label : "Concluídas"), "good");
    if(cancelLabel) html += kpiCard(m.cancelada, cancelLabel.label);
    html += kpiCard(m.overdue.length, "Atrasadas", m.overdue.length > 0 ? "warn" : "");
    html += kpiCard(m.dueSoon, "Vencendo em 7 dias");
    html += kpiCard(m.avgDays !== null ? m.avgDays.toFixed(1) + " dias" : "—", "Tempo médio de conclusão");
    html += kpiCard(m.indiceResolucao !== null ? m.indiceResolucao + "%" : "—", "Índice de resolução");
  } else {
    html += kpiCard(m.topColumn, "Coluna com mais atividades", "good");
    html += kpiCard(m.overdue.length, "Atrasadas", m.overdue.length > 0 ? "warn" : "");
    html += kpiCard(m.dueSoon, "Vencendo em 7 dias");
  }

  html += kpiCard(m.comImagem, "Atividades com imagem anexada");
  html += kpiCard(m.topType, "Tipo mais frequente");
  return html;
}

function renderReport(){
  var m = computeMetrics();
  els.kpiGrid.innerHTML = buildKpiGrid(m);

  if(liveChart1) liveChart1.destroy();
  if(liveChart2) liveChart2.destroy();
  if(liveChart3) liveChart3.destroy();
  if(liveChart4) liveChart4.destroy();

  var ctx1 = document.getElementById("liveChartColumn").getContext("2d");
  var ctx2 = document.getElementById("liveChartPriority").getContext("2d");

  liveChart1 = new Chart(ctx1, {
    type: APP_META.distributionChartType,
    data:{
      labels: COLUMNS.map(function(c){return c.label;}),
      datasets:[{
        data: COLUMNS.map(function(c){return m.byColumn[c.key]||0;}),
        backgroundColor: COLUMNS.map(function(c){return c.hex;}),
        borderWidth: APP_META.distributionChartType === "doughnut" ? 0 : undefined,
        borderRadius: APP_META.distributionChartType === "bar" ? 6 : undefined,
        maxBarThickness: APP_META.distributionChartType === "bar" ? 44 : undefined
      }]
    },
    options: APP_META.distributionChartType === "doughnut" ? {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:"bottom", labels:{ color:"#8B92A3", boxWidth:10, font:{size:11.5} } }, title:{ display:true, text:APP_META.distributionChartTitle, color:"#EDEEF2", font:{size:13} } }
    } : {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:false }, title:{ display:true, text:APP_META.distributionChartTitle, color:"#EDEEF2", font:{size:13} } },
      scales:{
        x:{ ticks:{ color:"#8B92A3", maxRotation:0, autoSkip:false, font:{size:10} }, grid:{ display:false } },
        y:{ beginAtZero:true, ticks:{ color:"#8B92A3", precision:0 }, grid:{ color:"#2A2F3B" } }
      }
    }
  });

  var priorityKeys = ["baixa","media","alta"];
  var priorityColors = {baixa:"#7C8798", media:"#F2B84B", alta:"#E0607A"};
  var priorityData = priorityKeys.map(function(k){ return state.tasks.filter(function(t){return t.priority===k;}).length; });

  liveChart2 = new Chart(ctx2, {
    type:"bar",
    data:{
      labels: priorityKeys.map(function(k){return PRIORITY_LABEL[k];}),
      datasets:[{ data: priorityData, backgroundColor: priorityKeys.map(function(k){return priorityColors[k];}), borderRadius:6, maxBarThickness:60 }]
    },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:false }, title:{ display:true, text:"Por prioridade", color:"#EDEEF2", font:{size:13} } },
      scales:{
        x:{ ticks:{ color:"#8B92A3" }, grid:{ display:false } },
        y:{ beginAtZero:true, ticks:{ color:"#8B92A3", precision:0 }, grid:{ color:"#2A2F3B" } }
      }
    }
  });

  var typeData = m.typeBreakdown;
  var ctx3 = document.getElementById("liveChartType").getContext("2d");
  liveChart3 = new Chart(ctx3, {
    type:"bar",
    data:{
      labels: typeData.labels,
      datasets:[{ label:"Atividades", data: typeData.counts, backgroundColor: typeData.labels.map(function(l){return typeColorSolid(l);}), borderRadius:6, maxBarThickness:46 }]
    },
    options:{ responsive:true, maintainAspectRatio:false, indexAxis: typeData.labels.length > 6 ? "y" : "x",
      plugins:{ legend:{ display:false }, title:{ display:true, text:"Atividades por tipo", color:"#EDEEF2", font:{size:13} } },
      scales:{
        x:{ ticks:{ color:"#8B92A3", precision:0 }, grid:{ color:"#2A2F3B" }, beginAtZero:true },
        y:{ ticks:{ color:"#8B92A3" }, grid:{ display: typeData.labels.length > 6 } }
      }
    }
  });

  var timeline = buildTimeline(state.tasks);
  var ctx4 = document.getElementById("liveChartTimeline").getContext("2d");
  liveChart4 = new Chart(ctx4, {
    type:"line",
    data:{
      labels: timeline.labels,
      datasets:[{
        label:"Atividades registradas", data: timeline.counts,
        borderColor:"#4DD6C0", backgroundColor:"rgba(77,214,192,.14)",
        fill:true, tension:.3, pointRadius: timeline.labels.length > 30 ? 0 : 3, pointBackgroundColor:"#4DD6C0"
      }]
    },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:false }, title:{ display:true, text:"Registros ao longo do tempo", color:"#EDEEF2", font:{size:13} } },
      scales:{
        x:{ ticks:{ color:"#8B92A3", maxRotation:0, autoSkip:true, maxTicksLimit:10 }, grid:{ display:false } },
        y:{ beginAtZero:true, ticks:{ color:"#8B92A3", precision:0 }, grid:{ color:"#2A2F3B" } }
      }
    }
  });

  if(m.overdue.length === 0){
    els.overdueSection.innerHTML = '<div class="empty-overdue">Nenhuma atividade atrasada — tudo em dia.</div>';
  } else {
    var rows = m.overdue.map(function(t){
      var d = new Date(t.dueDate + "T00:00:00");
      var daysLate = Math.round((new Date().setHours(0,0,0,0) - d.getTime()) / 86400000);
      return '<tr><td>'+ escapeHtml(t.title) +'</td>' +
             '<td><span class="badge '+t.priority+'">'+PRIORITY_LABEL[t.priority]+'</span></td>' +
             '<td>'+ formatDate(t.dueDate) +'</td>' +
             '<td class="overdue-days">'+ daysLate + (daysLate === 1 ? " dia" : " dias") +'</td></tr>';
    }).join("");
    els.overdueSection.innerHTML =
      '<table><thead><tr><th>Título</th><th>Prioridade</th><th>Vencimento</th><th>Atraso</th></tr></thead><tbody>'+rows+'</tbody></table>';
  }
}

function openReportModal(){
  els.reportOverlay.classList.add("open");
  els.kpiGrid.innerHTML = '<div class="empty-overdue">Carregando gráficos...</div>';
  ensureChart().then(function(){
    renderReport();
  }).catch(function(err){
    console.error(err);
    els.kpiGrid.innerHTML = '<div class="empty-overdue">Não foi possível carregar a biblioteca de gráficos. Verifique sua conexão com a internet e tente novamente.</div>';
  });
}
function closeReportModal(){
  els.reportOverlay.classList.remove("open");
}

els.btnOpenReport.addEventListener("click", openReportModal);
els.btnCloseReport.addEventListener("click", closeReportModal);
els.reportOverlay.addEventListener("click", function(e){ if(e.target === els.reportOverlay) closeReportModal(); });
