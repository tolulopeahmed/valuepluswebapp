import { scriptValue, type ReaderNotebook } from "./model";
import { PDFJS_LIB, PDFJS_WORKER } from "./pdfjsBundle";

// Where the reader gets its PDF: streamed from the server (online), or the
// copy saved for offline reading in this WebView's IndexedDB.
export type ReaderSource = { url: string } | { offlineKey: string };

// IndexedDB store shared by the reader and the hidden offline downloader
// (both load with the same baseUrl, so they share one origin/database).
// Keys are "<userId>:<bookId>" so another account on the same phone never
// sees - and purge() removes - someone else's downloads.
const OFFLINE_DB = `var IDB=(function(){
 function open(){return new Promise(function(res,rej){var r=indexedDB.open('vp-offline',1);r.onupgradeneeded=function(){r.result.createObjectStore('books');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
 function run(mode,fn){return open().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('books',mode),req=fn(tx.objectStore('books'));tx.oncomplete=function(){db.close();res(req&&req.result);};tx.onerror=function(){db.close();rej(tx.error);};});});}
 return {get:function(k){return run('readonly',function(s){return s.get(k);});},put:function(k,v){return run('readwrite',function(s){return s.put(v,k);});},del:function(k){return run('readwrite',function(s){return s.delete(k);});},keys:function(){return run('readonly',function(s){return s.getAllKeys();});}};
})();`;

// Keep this version paired with its worker and text-layer CSS. Disable PDF
// JavaScript/eval; the document is rendered, never allowed to execute scripts.
const PDFJS_VERSION = "3.11.174";
export function buildReaderHtml(source: ReaderSource | string, page: number, notebook: ReaderNotebook, reducedMotion: boolean) {
  const src: ReaderSource = typeof source === "string" ? { url: source } : source;
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes">
<meta name="referrer" content="no-referrer">
<style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif;background:#e9e6e0;overscroll-behavior-x:none}
body[data-theme=sepia]{background:#e3d8c3}body[data-theme=night]{background:#171b23}
#stage{position:relative;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:20px 12px 32px;perspective:1600px}
#sheet,.scroll-sheet{position:relative;flex-shrink:0;overflow:hidden;background:white;box-shadow:0 2px 5px #0002,0 12px 36px #0002;transform-origin:left center}
#stage[data-mode=scroll]{display:block;perspective:none;overflow-anchor:none}.scroll-sheet{margin:0 auto 20px;position:relative}.scroll-placeholder{padding:20px;color:#888;font-size:12px}
.page{position:absolute;top:0}canvas{display:block;width:100%;height:100%}body[data-theme=sepia] canvas{filter:sepia(.19)}
.turn-leaf{position:absolute;overflow:hidden;pointer-events:none;z-index:4;backface-visibility:hidden;box-shadow:8px 3px 20px #0003}.turn-leaf:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 65%,#0002);pointer-events:none}
#status{position:fixed;z-index:10;left:50%;top:42%;transform:translateX(-50%);color:#777;font-size:14px;text-align:center;pointer-events:none}
#busy{position:fixed;top:0;left:0;width:100%;height:2px;z-index:20;background:#cf8549;display:none;animation:pulse .7s infinite alternate}@keyframes pulse{to{opacity:.2}}
.textLayer{position:absolute;text-align:initial;inset:0;overflow:hidden;opacity:1;line-height:1;text-size-adjust:none;-webkit-text-size-adjust:none;forced-color-adjust:none;transform-origin:0 0;z-index:2}
.textLayer :is(span,br){color:transparent;position:absolute;white-space:pre;cursor:text;transform-origin:0% 0%;-webkit-user-select:text;user-select:text}
.textLayer span.markedContent{top:0;height:0}.textLayer ::selection{background:rgba(67,135,224,.3)}.textLayer br::selection{background:transparent}
.marks{position:absolute;inset:0;pointer-events:none;z-index:1}.mark{position:absolute;mix-blend-mode:multiply;opacity:.43;border-radius:2px}
.note-pin{position:absolute;right:5px;top:5px;z-index:3;border:0;border-radius:50%;background:#fff0c8;color:#684215;width:30px;height:30px;font-size:17px;box-shadow:0 2px 8px #0002}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head><body data-theme="${notebook.theme}"><div id="busy"></div><div id="status" role="status">Opening your book…</div><main id="stage"><div id="sheet"></div></main>
<script>
(function(){
var post=function(data){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(data));};
window.readerBootError=function(){document.getElementById('status').textContent='Unable to load the reader. Check your connection and retry.';post({type:'error',message:'Unable to load the PDF reader. Check your connection and retry.'});};
window.readerPost=post;
})();
</script>
<script>${PDFJS_LIB}</script>
<script>${OFFLINE_DB}</script>
<script>
(function(){
if(!window.pdfjsLib)return;
// Half-page fit: which half (0 left, 1 right) is showing, and that page's
// half geometry in CSS px so a half-flip just slides the page box.
var half=0, halfGeom={left:0,width:0};
var post=window.readerPost, doc=null, current=0, desired=${Math.max(1, Math.floor(page))}, rendering=false, mode=${scriptValue(notebook.readingMode)}, zoom=1, theme=${scriptValue(notebook.theme)}, fit=${scriptValue(notebook.fit)}, marks=${scriptValue(notebook.marks)}, reduced=${reducedMotion}, revision=0, renderedRevision=-1;
var sheet=document.getElementById('sheet'), stage=document.getElementById('stage'), status=document.getElementById('status'), busy=document.getElementById('busy'), selection=null, turnLeaf=null;
var workerBase='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/';
// Bundled worker (no network needed); CDN fallback only if Blob URLs are unavailable.
try{pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([${scriptValue(PDFJS_WORKER)}],{type:'text/javascript'}));}catch(e){pdfjsLib.GlobalWorkerOptions.workerSrc=workerBase+'pdf.worker.min.js';}
function clamp(n,a,b){return Math.min(b,Math.max(a,n));}
// Horizontal extent of the page's text, in scale-1 viewport units, padded a
// little. Null (show the whole page) for scanned pages, and when the text
// already spans nearly the full width or too little to be a text column.
function textBounds(text,vp){
 var l=Infinity,r=-Infinity;
 text.items.forEach(function(i){if(!i.str||!i.str.trim()||!i.transform)return;var a=vp.convertToViewportPoint(i.transform[4],i.transform[5]),b=vp.convertToViewportPoint(i.transform[4]+(i.width||0),i.transform[5]);l=Math.min(l,a[0],b[0]);r=Math.max(r,a[0],b[0]);});
 if(!(r>l))return null;var pad=vp.width*.03;l=Math.max(0,l-pad);r=Math.min(vp.width,r+pad);
 if(r-l>vp.width*.9||r-l<vp.width*.35)return null;return {left:l,width:r-l};
}
function clearSelection(){clearTimeout(selectionTimer);selection=null;var s=window.getSelection();if(s)s.removeAllRanges();post({type:'selection',selection:null});}
function paintMarks(host,number){
 host=host||sheet;number=number||current;
 var layer=host.querySelector('.marks');if(!layer)return;layer.replaceChildren();
 var colors={yellow:'#facc15',green:'#86d69c',blue:'#80bfff',pink:'#f6a0c1'};
 marks.filter(function(m){return m.page===number;}).forEach(function(m){(m.rects||[]).forEach(function(r){var el=document.createElement('div');el.className='mark';el.style.cssText='left:'+r.x*100+'%;top:'+r.y*100+'%;width:'+r.width*100+'%;height:'+r.height*100+'%;background:'+(colors[m.color]||colors.yellow);layer.appendChild(el);});});
 var pin=host.querySelector('.note-pin');if(pin)pin.remove();
 var count=marks.filter(function(m){return m.page===number&&m.kind==='note';}).length;
 if(count){pin=document.createElement('button');pin.className='note-pin';pin.textContent='✎';pin.setAttribute('aria-label','Open page notes');pin.onclick=function(){post({type:'openNotebook'});};host.appendChild(pin);}
}
async function render(){
 if(mode==='scroll'){refreshScroll();return;}
 if(!doc||rendering)return;
 rendering=true;busy.style.display='block';
 var target=desired, version=revision, previous=current;
 try{
 var page=await doc.getPage(target), natural=page.getViewport({scale:1});
 var text=null;try{text=await page.getTextContent();}catch(e){}
 // Default "text" fit trims the empty side margins so the text column, not
 // the whole sheet, fills the screen width; "page" shows the full page.
 var halfMode=fit==='half';
 var crop=fit==='text'&&text?textBounds(text,natural):null;
 // Half-page fit: half of the text column (or page) fills the screen width.
 var hb=halfMode&&text?textBounds(text,natural):null, halfLeft=halfMode?(hb?hb.left:0):0, halfWidth=halfMode?(hb?hb.width:natural.width)/2:0;
 var width=Math.max(240,document.documentElement.clientWidth-24)*zoom;
 var viewport=page.getViewport({scale:width/(halfMode?halfWidth:(crop?crop.width:natural.width))});
 if(halfMode)halfGeom={left:halfLeft*viewport.scale,width:halfWidth*viewport.scale};
 var cropLeft=halfMode?halfGeom.left+half*halfGeom.width:(crop?crop.left*viewport.scale:0), sheetWidth=(crop||halfMode)?width:viewport.width;
 // Separate CSS size from backing pixels for Retina-sharp text. Cap memory
 // for large pages/zoom (one visible canvas plus one incoming canvas).
 var ratio=Math.min((window.devicePixelRatio||1)*Math.min(window.visualViewport?window.visualViewport.scale:1,2),3,Math.sqrt(12000000/(viewport.width*viewport.height)));
 var canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width*ratio);canvas.height=Math.ceil(viewport.height*ratio);
 canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';canvas.setAttribute('aria-label','Page '+target);
 await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:viewport,transform:[ratio,0,0,ratio,0,0],background:'#ffffff'}).promise;
 var textLayer=document.createElement('div');textLayer.className='textLayer';textLayer.style.setProperty('--scale-factor',String(viewport.scale));
 var selectable=true;
 try{if(!text)throw 0;selectable=text.items.some(function(i){return i.str&&i.str.trim();});await pdfjsLib.renderTextLayer({textContentSource:text,container:textLayer,viewport:viewport,textDivs:[]}).promise;}catch(e){selectable=false;}
 if(mode!=='flip'||target!==desired||version!==revision){page.cleanup();return;}
 clearSelection();
 var markLayer=document.createElement('div');markLayer.className='marks';
 // Canvas, marks and text share one full-page box (so saved highlight
 // positions stay page-relative); the sheet clips it to the text column.
 var pageBox=document.createElement('div');pageBox.className='page';
 pageBox.style.transition='none';pageBox.style.left=(-cropLeft)+'px';pageBox.style.width=viewport.width+'px';pageBox.style.height=viewport.height+'px';
 pageBox.replaceChildren(canvas,markLayer,textLayer);
 var outgoing=sheet.querySelector('.page'), outgoingWidth=sheet.style.width, outgoingHeight=sheet.style.height;
 sheet.style.width=sheetWidth+'px';sheet.style.height=viewport.height+'px';sheet.replaceChildren(pageBox);
 current=target;renderedRevision=version;paintMarks();status.style.display='none';
 stage.style.justifyContent=zoom>1?'flex-start':'center';
 if(previous!==current){
  window.scrollTo(0,0);
  if(turnLeaf){turnLeaf.remove();turnLeaf=null;}
  if(previous){
   post({type:'pageTurn',page:current});
   if(!reduced&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)&&sheet.animate){
    var forward=current>previous;
    sheet.animate([{opacity:.8,transform:'translateX('+(forward?16:-16)+'px) rotateY('+(forward?-5:5)+'deg)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.7,.2,1)'});
    if(outgoing){
     var leaf=document.createElement('div');leaf.className='turn-leaf';
     leaf.style.cssText='left:'+sheet.offsetLeft+'px;top:'+sheet.offsetTop+'px;width:'+outgoingWidth+';height:'+outgoingHeight+';transform-origin:'+(forward?'left':'right')+' center';
     leaf.appendChild(outgoing);stage.appendChild(leaf);turnLeaf=leaf;
     var flip=leaf.animate([{opacity:1,transform:'rotateY(0deg)'},{opacity:.65,offset:.55,transform:'rotateY('+(forward?-35:35)+'deg)'},{opacity:0,transform:'rotateY('+(forward?-78:78)+'deg)'}],{duration:340,easing:'cubic-bezier(.25,.6,.25,1)',fill:'forwards'});
     flip.finished.catch(function(){}).then(function(){leaf.remove();if(turnLeaf===leaf)turnLeaf=null;});
    }
   }
  }
 }
 var rendered={type:'pageRendered',page:current,numPages:doc.numPages,selectable:selectable,zoom:zoom};if(fit==='half')rendered.half=half;post(rendered);
 page.cleanup();
 }catch(e){if(target===desired)post({type:'error',message:'This page could not be displayed. Please retry.'});desired=current||target;renderedRevision=revision;}
 finally{rendering=false;busy.style.display='none';if(mode==='flip'&&(desired!==current||renderedRevision!==revision)){if(current||renderedRevision!==revision)render();}}
}
// Continuous mode keeps lightweight placeholders for the book and rasterizes
// only nearby pages. Eviction preserves page heights and normalized annotations.
var scrollPages=[],scrollEpoch=0,scrollWorking=false,scrollDirty=false,scrollTimer=null,scrollJump=null;
function reportScroll(p){
 if(!p.ready)return;
 if(current!==p.number||renderedRevision!==revision){
  current=desired=p.number;renderedRevision=revision;
  post({type:'pageRendered',page:current,numPages:doc.numPages,selectable:p.selectable,zoom:zoom});
 }
}
function mountScroll(target){
 if(!doc)return;
 clearSelection();
 scrollEpoch++;scrollPages=[];scrollJump=target;renderedRevision=-1;
 stage.dataset.mode='scroll';stage.replaceChildren();
 var width=Math.max(240,document.documentElement.clientWidth-24)*zoom;
 for(var n=1;n<=doc.numPages;n++){
  var host=document.createElement('div');host.className='scroll-sheet';host.dataset.page=String(n);
  host.style.width=width+'px';host.style.height=(width*1.42)+'px';
  if(zoom>1)host.style.marginLeft='0';
  var placeholder=document.createElement('div');placeholder.className='scroll-placeholder';placeholder.textContent='Page '+n;host.appendChild(placeholder);
  stage.appendChild(host);scrollPages.push({number:n,host:host,ready:false,selectable:false});
 }
 scrollPages[target-1].host.scrollIntoView({block:'start'});
 refreshScroll();
}
function jumpScroll(n){scrollJump=n;scrollPages[n-1].host.scrollIntoView({block:'start'});clearSelection();refreshScroll();}
function setMode(value){
 var next=value==='scroll'?'scroll':'flip';if(next===mode)return;
 mode=next;clearSelection();if(turnLeaf){turnLeaf.remove();turnLeaf=null;}
 var target=current||desired;
 if(mode==='scroll')mountScroll(target);
 else{scrollEpoch++;scrollPages=[];scrollJump=null;stage.dataset.mode='flip';stage.replaceChildren(sheet);desired=target;renderedRevision=-1;render();}
}
async function renderScrollPage(p,epoch){
 var page;
 try{
  page=await doc.getPage(p.number);var natural=page.getViewport({scale:1}),text=null;
  try{text=await page.getTextContent();}catch(e){}
  var crop=fit==='text'&&text?textBounds(text,natural):null;
  var width=Math.max(240,document.documentElement.clientWidth-24)*zoom;
  var viewport=page.getViewport({scale:width/(crop?crop.width:natural.width)});
  var ratio=Math.min((window.devicePixelRatio||1)*Math.min(window.visualViewport?window.visualViewport.scale:1,2),3,Math.sqrt(6000000/(viewport.width*viewport.height)));
  var canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width*ratio);canvas.height=Math.ceil(viewport.height*ratio);
  canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';canvas.setAttribute('aria-label','Page '+p.number);
  await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:viewport,transform:[ratio,0,0,ratio,0,0],background:'#ffffff'}).promise;
  var textLayer=document.createElement('div');textLayer.className='textLayer';textLayer.style.setProperty('--scale-factor',String(viewport.scale));
  p.selectable=!!text&&text.items.some(function(i){return i.str&&i.str.trim();});
  if(text)try{await pdfjsLib.renderTextLayer({textContentSource:text,container:textLayer,viewport:viewport,textDivs:[]}).promise;}catch(e){p.selectable=false;}
  if(epoch!==scrollEpoch||mode!=='scroll')return;
  var markLayer=document.createElement('div');markLayer.className='marks';
  var box=document.createElement('div');box.className='page';box.style.left=-(crop?crop.left*viewport.scale:0)+'px';box.style.width=viewport.width+'px';box.style.height=viewport.height+'px';box.replaceChildren(canvas,markLayer,textLayer);
  var oldHeight=p.host.getBoundingClientRect().height,above=p.host.getBoundingClientRect().bottom<=0;
  p.host.style.height=viewport.height+'px';p.host.replaceChildren(box);p.ready=true;paintMarks(p.host,p.number);
  if(above)window.scrollBy(0,viewport.height-oldHeight);
  status.style.display='none';
 }catch(e){if(epoch===scrollEpoch){status.style.display='none';p.failed=true;var retryButton=document.createElement('button');retryButton.textContent='Retry page '+p.number;retryButton.onclick=function(){p.failed=false;refreshScroll();};p.host.replaceChildren(retryButton);}}
 finally{if(page)page.cleanup();}
}
async function refreshScroll(){
 if(!doc||mode!=='scroll')return;
 if(scrollWorking){scrollDirty=true;return;}
 scrollWorking=true;var epoch=scrollEpoch;
 try{
  var height=window.innerHeight||800,anchor=height*.3;
  var nearest=scrollPages.reduce(function(best,p){var r=p.host.getBoundingClientRect(),d=r.top<=anchor&&r.bottom>=anchor?0:Math.min(Math.abs(r.top-anchor),Math.abs(r.bottom-anchor));return !best||d<best.distance?{p:p,distance:d}:best;},null);
  var active=scrollJump?scrollPages[scrollJump-1]:nearest&&nearest.p;
  if(!active)return;
  var near=scrollPages.filter(function(p){return Math.abs(p.number-active.number)<=1;});
  scrollPages.forEach(function(p){if(p.ready&&Math.abs(p.number-active.number)>2&&!(selection&&selection.page===p.number)){p.host.replaceChildren();p.ready=false;}});
  // The visible page takes priority over its neighbours.
  near.sort(function(a,b){return Math.abs(a.number-active.number)-Math.abs(b.number-active.number);});
  for(var i=0;i<near.length;i++){
   if(epoch!==scrollEpoch||mode!=='scroll')return;
   var p=near[i];if(!p.ready&&!p.failed)await renderScrollPage(p,epoch);
   if(epoch!==scrollEpoch||mode!=='scroll')return;
   if(p===active){
    if(scrollJump){active.host.scrollIntoView({block:'start'});scrollJump=null;}
    reportScroll(active);
   }
  }
 }finally{scrollWorking=false;var again=scrollDirty||epoch!==scrollEpoch;scrollDirty=false;if(mode==='scroll'&&again)refreshScroll();}
}
window.addEventListener('scroll',function(){if(mode!=='scroll')return;clearTimeout(scrollTimer);scrollTimer=setTimeout(refreshScroll,100);},{passive:true});
// Slide to the other half of the current page (half-page fit) - no re-render.
function showHalf(h){
 var box=sheet.querySelector('.page');if(!box)return;
 half=h;clearSelection();
 var still=reduced||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 box.style.transition=still?'none':'left .32s cubic-bezier(.2,.7,.2,1)';
 box.style.left=(-(halfGeom.left+h*halfGeom.width))+'px';
 window.scrollTo(0,0);
 post({type:'pageTurn',page:current,half:h});
 post({type:'halfChanged',page:current,half:h});
}
// Next/previous: in half-page fit, left half -> right half -> next page's
// left half (and back: right half -> left half -> previous page's right half).
function step(delta){
 if(!doc)return;
 if(mode==='flip'&&fit==='half'){
  if(rendering||desired!==current)return;
  if(delta>0&&half===0){showHalf(1);return;}
  if(delta<0&&half===1){showHalf(0);return;}
  var next=desired+delta;if(next<1||next>doc.numPages)return;
  half=delta>0?0:1;desired=next;render();return;
 }
 goToPage(desired+delta);
}
function goToPage(value){if(!doc)return;var n=Number(value);if(!Number.isFinite(n))return;half=0;desired=clamp(Math.floor(n),1,doc.numPages);if(mode==='scroll'){jumpScroll(desired);return;}if(desired!==current||renderedRevision!==revision)render();}
function setZoom(value){zoom=clamp(Number(value)||1,1,3);revision++;if(mode==='scroll')mountScroll(current||desired);else render();}
window.reader={goToPage:goToPage,step:step,setZoom:setZoom,setFit:function(value){fit=value;half=0;revision++;if(mode==='scroll')mountScroll(current||desired);else render();},setMode:setMode,setTheme:function(value){theme=value;document.body.dataset.theme=value;},setMarks:function(value){marks=value;if(mode==='scroll')scrollPages.forEach(function(p){if(p.ready)paintMarks(p.host,p.number);});else paintMarks();},clearSelection:clearSelection};
var selectionTimer;
function captureSelection(){
 var s=window.getSelection(),host=sheet,selectedPage=current;
 // Native toolbar taps can collapse the WebView selection before onPress.
 // Keep its snapshot until saved, explicitly dismissed, or a new page loads.
 if(!s||s.isCollapsed||!s.rangeCount)return;
 if(mode==='scroll'&&s){var found=scrollPages.find(function(p){return p.host.contains(s.anchorNode);});if(found){host=found.host;selectedPage=found.number;}}
 var layer=host.querySelector('.textLayer');
 if(!layer||!layer.contains(s.anchorNode)||!layer.contains(s.focusNode)){selection=null;post({type:'selection',selection:null});return;}
 var pageBox=host.querySelector('.page');if(!pageBox)return;var box=pageBox.getBoundingClientRect(), range=s.getRangeAt(0),rects=[];
 if(!(box.width>0&&box.height>0))return;
 Array.from(range.getClientRects()).forEach(function(r){
  var x=clamp((r.left-box.left)/box.width,0,1),y=clamp((r.top-box.top)/box.height,0,1);
  var right=clamp((r.left+r.width-box.left)/box.width,0,1),bottom=clamp((r.top+r.height-box.top)/box.height,0,1);
  if(right-x>.0001&&bottom-y>.0001)rects.push({x:x,y:y,width:right-x,height:bottom-y});
 });
 // Range rectangles may include both a span and its text node. Merge only
 // overlapping boxes on the same line, preserving gaps and separate lines.
 rects.sort(function(a,b){return a.y-b.y||a.x-b.x;});
 var clean=[];rects.forEach(function(r){var same=clean.find(function(a){return Math.abs(a.y-r.y)<.001&&Math.abs(a.height-r.height)<.001&&r.x<=a.x+a.width+.0001&&r.x+r.width>=a.x;});if(same){var right=Math.max(same.x+same.width,r.x+r.width);same.x=Math.min(same.x,r.x);same.width=right-same.x;}else clean.push(r);});
 var text=s.toString().trim();if(!text||!clean.length){selection=null;post({type:'selection',selection:null});return;}
 selection={page:selectedPage,text:text.slice(0,12000),rects:clean.slice(0,500)};post({type:'selection',selection:selection});
}
document.addEventListener('selectionchange',function(){clearTimeout(selectionTimer);selectionTimer=setTimeout(captureSelection,120);});
// Tapping back into the PDF dismisses a collapsed snapshot; native tool taps
// never reach this handler. Also capture immediately when handles are released.
function finishSelection(){clearTimeout(selectionTimer);selectionTimer=setTimeout(function(){var s=window.getSelection();if(s&&!s.isCollapsed)captureSelection();else if(selection)clearSelection();},0);}
document.addEventListener('pointerup',finishSelection,{passive:true});
// Swipe on a quick, single-finger horizontal gesture. When zoomed in
// (pinch or the zoom setting), a swipe first pans the page as normal and only
// turns it once that side of the page is already in view - like Apple Books.
// Long-press selection and vertical scrolling retain their normal behavior.
var start=null;
function canSwipe(){return mode==='flip'&&!selection&&!(window.getSelection()&&!window.getSelection().isCollapsed);}
// dir 1 = next page (needs the right edge in view), -1 = previous (left edge).
function atEdge(dir){
 var vv=window.visualViewport,docWidth=document.documentElement.scrollWidth||document.documentElement.clientWidth;
 var left=vv&&typeof vv.pageLeft==='number'?vv.pageLeft:(window.scrollX||0),visible=vv&&vv.width?vv.width:document.documentElement.clientWidth;
 return dir>0?left+visible>=docWidth-2:left<=2;
}
function edgeOk(s,dx){return dx<0?s.next:s.prev;}
document.addEventListener('touchstart',function(e){start=e.touches.length===1&&canSwipe()?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now(),next:atEdge(1),prev:atEdge(-1)}:null;},{passive:true});
document.addEventListener('touchmove',function(e){
 if(!start)return;
 if(e.touches.length!==1||!canSwipe()){start=null;return;}
 var dx=e.touches[0].clientX-start.x,dy=e.touches[0].clientY-start.y;
 if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){start=null;return;}
 // Suppress sideways rubber-banding only after a clear horizontal intention
 // toward an edge already in view - otherwise let a zoomed page pan.
 if(Date.now()-start.t<650&&Math.abs(dx)>18&&Math.abs(dx)>Math.abs(dy)*1.8&&edgeOk(start,dx)&&e.cancelable)e.preventDefault();
},{passive:false});
document.addEventListener('touchcancel',function(){start=null;},{passive:true});
document.addEventListener('touchend',function(e){
 finishSelection();
 var s=start;start=null;if(!s||!canSwipe()||!e.changedTouches.length)return;
 var t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
 if(Date.now()-s.t<650&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.8&&edgeOk(s,dx))window.reader.step(dx<0?1:-1);
},{passive:true});
// Native selection tools and the keyboard change height, not page width.
// Ignore height-only changes so showing Highlight never erases the selection.
var resizeTimer,lastWidth=document.documentElement.clientWidth,lastScale=window.visualViewport?window.visualViewport.scale:1;
function scheduleResize(){var w=document.documentElement.clientWidth,s=window.visualViewport?window.visualViewport.scale:1;if(w===lastWidth&&Math.abs(s-lastScale)<.02)return;lastWidth=w;lastScale=s;clearTimeout(resizeTimer);resizeTimer=setTimeout(function(){revision++;if(mode==='scroll')mountScroll(current||desired);else render();},250);}
window.addEventListener('resize',scheduleResize);
if(window.visualViewport)window.visualViewport.addEventListener('resize',scheduleResize);
var source=${scriptValue(src)}, pdfOptions={isEvalSupported:false,cMapUrl:workerBase+'cmaps/',cMapPacked:true,standardFontDataUrl:workerBase+'standard_fonts/'};
function mb(n){return (n/1048576).toFixed(1);}
// Shows how far the download has got while the book opens, so a reader on a
// slow connection can see it moving rather than a still "Opening" message.
function showProgress(p){if(!doc&&p&&p.loaded){var t=p.total||0;status.textContent=t?'Opening your book… '+Math.min(99,Math.floor(p.loaded/t*100))+'% · '+mb(p.loaded)+' of '+mb(t)+' MB':'Opening your book… '+mb(p.loaded)+' MB loaded';}}
function openPdf(opts){var task=pdfjsLib.getDocument(Object.assign({},pdfOptions,opts));task.onProgress=showProgress;return task.promise.then(function(pdf){doc=pdf;desired=clamp(desired,1,pdf.numPages);post({type:'loaded',numPages:pdf.numPages});if(mode==='scroll')mountScroll(desired);else render();});}
if(source.offlineKey){
 IDB.get(source.offlineKey).then(function(data){if(!data)throw new Error('missing');return openPdf({data:new Uint8Array(data)});}).catch(function(){post({type:'offlineMissing',message:'This book is no longer saved on this device. Connect to the internet and download it again.'});});
}else{
 openPdf({url:source.url}).catch(function(){post({type:'error',message:'Unable to open this PDF. Check your connection and try again.'});});
}
})();</script></body></html>`;
}

// Hidden page used by My Library to save a book for offline reading (or
// remove it) inside the same IndexedDB the reader reads from.
export function buildOfflineStoreHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>
<script>${OFFLINE_DB}</script>
<script>
(function(){
var post=function(d){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(d));};
function download(key,url){
 fetch(url,{cache:'no-store'}).then(function(res){
  if(!res.ok)throw new Error('http '+res.status);
  var total=Number(res.headers.get('content-length'))||0;
  if(!res.body||!res.body.getReader)return res.arrayBuffer();
  var reader=res.body.getReader(),chunks=[],got=0;
  function pump(){return reader.read().then(function(r){if(r.done){var out=new Uint8Array(got),o=0;chunks.forEach(function(c){out.set(c,o);o+=c.length;});return out.buffer;}chunks.push(r.value);got+=r.value.length;if(total)post({type:'progress',key:key,progress:got/total});return pump();});}
  return pump();
 }).then(function(buf){return IDB.put(key,buf).then(function(){post({type:'downloaded',key:key,bytes:buf.byteLength});});})
 .catch(function(e){post({type:'downloadError',key:key,message:String(e&&e.message||e)});});
}
window.store={
 download:download,
 remove:function(key){IDB.del(key).then(function(){post({type:'removed',key:key});}).catch(function(){post({type:'removed',key:key});});},
 // Drop anything not in the allowed list (other accounts, revoked or expired books).
 purge:function(allowed){IDB.keys().then(function(keys){return Promise.all((keys||[]).filter(function(k){return allowed.indexOf(k)<0;}).map(function(k){return IDB.del(k);}));}).then(function(){post({type:'purged'});}).catch(function(){post({type:'purged'});});}
};
post({type:'ready'});
})();
</script></body></html>`;
}
