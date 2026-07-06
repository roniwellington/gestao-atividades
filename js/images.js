/* =========================================================================
   images.js
   Upload, compressão (via canvas) e pré-visualização da imagem anexada
   a uma atividade.
   Depende de: dom.js (els), storage.js (state).
   ========================================================================= */
"use strict";

var MAX_IMAGE_DIM = 900;
var MAX_SOURCE_FILE_MB = 15;

function compressImage(file){
  return new Promise(function(resolve, reject){
    if(file.size > MAX_SOURCE_FILE_MB * 1024 * 1024){
      reject(new Error("Arquivo muito grande. Escolha uma imagem de até " + MAX_SOURCE_FILE_MB + "MB."));
      return;
    }
    var reader = new FileReader();
    reader.onload = function(e){
      var img = new Image();
      img.onload = function(){
        var w = img.width, h = img.height;
        if(w > MAX_IMAGE_DIM || h > MAX_IMAGE_DIM){
          if(w >= h){ h = Math.round(h * (MAX_IMAGE_DIM / w)); w = MAX_IMAGE_DIM; }
          else { w = Math.round(w * (MAX_IMAGE_DIM / h)); h = MAX_IMAGE_DIM; }
        }
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0,0,w,h);
        ctx.drawImage(img, 0, 0, w, h);
        var dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        resolve({ dataUrl: dataUrl, width: w, height: h });
      };
      img.onerror = function(){ reject(new Error("Não foi possível ler essa imagem.")); };
      img.src = e.target.result;
    };
    reader.onerror = function(){ reject(new Error("Não foi possível ler o arquivo.")); };
    reader.readAsDataURL(file);
  });
}

function showImagePreview(dataUrl){
  els.imagePreview.src = dataUrl;
  els.imagePreviewWrap.style.display = "inline-block";
}
function hideImagePreview(){
  els.imagePreview.src = "";
  els.imagePreviewWrap.style.display = "none";
}

els.fImageInput.addEventListener("change", function(){
  var file = els.fImageInput.files && els.fImageInput.files[0];
  if(!file) return;
  showToast("Processando imagem...");
  compressImage(file).then(function(result){
    state.currentImage = result;
    showImagePreview(result.dataUrl);
  }).catch(function(err){
    showToast(err.message || "Não foi possível processar essa imagem.");
  });
});

els.btnRemoveImage.addEventListener("click", function(){
  state.currentImage = null;
  els.fImageInput.value = "";
  hideImagePreview();
});
