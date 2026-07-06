/* =========================================================================
   utils.js
   Constantes globais, funções puras de formatação/analytics e o loader
   resiliente das bibliotecas externas (Chart.js / jsPDF / jspdf-autotable).
   Não depende de nenhum outro arquivo do projeto.
   ========================================================================= */
"use strict";

var STATUSES = [
  {key:"nao-iniciada", label:"Não Iniciada", color:"var(--st-nao)", hex:"#7C8798"},
  {key:"andamento",    label:"Em Andamento",  color:"var(--st-andamento)", hex:"#F2B84B"},
  {key:"pausa",        label:"Em Pausa",      color:"var(--st-pausa)", hex:"#B98AE0"},
  {key:"concluida",    label:"Concluída",     color:"var(--st-concluida)", hex:"#4DD6C0"},
  {key:"cancelada",    label:"Cancelada",     color:"var(--st-cancelada)", hex:"#E0607A"}
];

var PRIORITY_LABEL = {baixa:"Baixa", media:"Média", alta:"Alta"};

/* ---------- Resilient external library loading ---------- */
var CHART_SOURCES = [
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js",
  "https://unpkg.com/chart.js@4.4.4/dist/chart.umd.min.js"
];
var JSPDF_SOURCES = [
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js"
];
var AUTOTABLE_SOURCES = [
  "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js",
  "https://unpkg.com/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js"
];

function loadScriptOnce(url){
  return new Promise(function(resolve, reject){
    var s = document.createElement("script");
    s.src = url;
    s.onload = function(){ resolve(); };
    s.onerror = function(){ reject(new Error("Falha ao carregar " + url)); };
    document.head.appendChild(s);
  });
}

function loadFirstAvailable(urls){
  var i = 0;
  function tryNext(){
    if(i >= urls.length) return Promise.reject(new Error("Todas as fontes de CDN falharam"));
    var url = urls[i++];
    return loadScriptOnce(url).catch(tryNext);
  }
  return tryNext();
}

function ensureChart(){
  if(window.Chart) return Promise.resolve();
  return loadFirstAvailable(CHART_SOURCES).then(function(){
    if(!window.Chart) throw new Error("Chart.js indisponível após o carregamento");
  });
}

function ensurePdfLibs(){
  var base = (window.jspdf && window.jspdf.jsPDF) ? Promise.resolve() : loadFirstAvailable(JSPDF_SOURCES);
  return base.then(function(){
    if(!(window.jspdf && window.jspdf.jsPDF)) throw new Error("jsPDF indisponível após o carregamento");
    var hasAutoTable = window.jspdf.jsPDF.API && typeof window.jspdf.jsPDF.API.autoTable === "function";
    if(hasAutoTable) return;
    return loadFirstAvailable(AUTOTABLE_SOURCES).then(function(){
      if(!(window.jspdf.jsPDF.API && typeof window.jspdf.jsPDF.API.autoTable === "function")){
        throw new Error("jspdf-autotable indisponível após o carregamento");
      }
    });
  });
}

/* ---------- Date / string formatting ---------- */
function formatDate(iso){
  if(!iso) return "";
  var parts = iso.split("-");
  if(parts.length !== 3) return iso;
  return parts[2] + "/" + parts[1];
}

function todayStamp(){
  var d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate());
}
function pad(n){ return n < 10 ? "0"+n : ""+n; }

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}

function csvEscape(val){
  val = (val === undefined || val === null) ? "" : String(val);
  if(/[",\n;]/.test(val)) val = '"' + val.replace(/"/g,'""') + '"';
  return val;
}

/* ---------- Activity type helpers (dynamic categories) ---------- */
function hashHue(str){
  var h = 0;
  str = str || "Sem tipo";
  for(var i=0;i<str.length;i++){ h = (h*31 + str.charCodeAt(i)) >>> 0; }
  return h % 360;
}
function typeColorSolid(str){ return "hsl(" + hashHue(str) + ",60%,55%)"; }
function typeColorSoft(str){ return "hsla(" + hashHue(str) + ",60%,55%,.16)"; }
function typeColorText(str){ return "hsl(" + hashHue(str) + ",70%,70%)"; }

/* ---------- Analytics helpers (pure functions over a tasks array) ---------- */
function computeTypeBreakdown(tasks){
  var map = {};
  tasks.forEach(function(t){
    var key = (t.activityType && t.activityType.trim()) ? t.activityType.trim() : "Sem tipo";
    map[key] = (map[key] || 0) + 1;
  });
  var labels = Object.keys(map).sort(function(a,b){ return map[b] - map[a]; });
  var counts = labels.map(function(l){ return map[l]; });
  return { labels: labels, counts: counts };
}

function buildTimeline(tasks){
  if(tasks.length === 0) return { labels: [], counts: [] };
  var dates = tasks.map(function(t){ return new Date(t.createdAt); });
  var minD = new Date(Math.min.apply(null, dates));
  var maxD = new Date();
  minD.setHours(0,0,0,0); maxD.setHours(0,0,0,0);
  var spanDays = Math.round((maxD - minD) / 86400000) + 1;
  var groupByWeek = spanDays > 45;
  var buckets = {}, order = [];
  var labels;

  if(!groupByWeek){
    for(var d = new Date(minD); d <= maxD; d.setDate(d.getDate()+1)){
      var key = d.toISOString().slice(0,10);
      buckets[key] = 0; order.push(key);
    }
    tasks.forEach(function(t){
      var key = new Date(t.createdAt).toISOString().slice(0,10);
      if(buckets[key] !== undefined) buckets[key]++;
    });
    labels = order.map(function(k){ return formatDate(k); });
  } else {
    var weekKey = function(dt){
      var d2 = new Date(dt);
      var day = (d2.getDay() + 6) % 7;
      d2.setDate(d2.getDate() - day);
      d2.setHours(0,0,0,0);
      return d2.toISOString().slice(0,10);
    };
    var startKey = weekKey(minD);
    var endKey = weekKey(maxD);
    var cursor = new Date(startKey);
    while(true){
      var k = cursor.toISOString().slice(0,10);
      buckets[k] = 0; order.push(k);
      if(k === endKey) break;
      cursor.setDate(cursor.getDate() + 7);
    }
    tasks.forEach(function(t){
      var k2 = weekKey(new Date(t.createdAt));
      if(buckets[k2] !== undefined) buckets[k2]++;
    });
    labels = order.map(function(k){ return "sem. " + formatDate(k); });
  }
  var counts = order.map(function(k){ return buckets[k]; });
  return { labels: labels, counts: counts };
}
