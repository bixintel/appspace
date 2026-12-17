(() => {
"use strict";
const $ = id => document.getElementById(id);
const FONT_MAP = {caveat:'Caveat',kalam:'Kalam',patrick:'Patrick Hand',dancing:'Dancing Script',coming:'Coming Soon',shadows:'Shadows Into Light',homemade:'Homemade Apple',handlee:'Handlee',architects:'Architects Daughter'};
const SIZES = {A4:[794,1123],Letter:[816,1056],A5:[559,794]};
const STORAGE_KEY = "handwrite-studio-project-v13";
const PROJECTS_KEY = "handwrite-studio-project-library-v13";
const PAGE_BREAK_TOKEN = "[[PAGE BREAK]]";
const sampleText = "Dear friend,\n\nSome words are worth slowing down for. A kind thought, a little encouragement, or a memory worth keeping can feel extra special when it looks handwritten.\n\nKeep creating, keep sharing, and never underestimate the power of a thoughtful note.\n\nWith warm wishes,\nYour friend";
const state = {font:"caveat",size:22,spacing:1.55,color:"#234e82",paper:"lined",paperSize:"A4",orientation:"portrait",margin:18,variation:2,format:"pdf",zoom:.8,page:0,projectName:"My handwritten document",header:"",footer:"",text:sampleText,pages:[]};
let renderQueued=false, toastTimer;
const storage = {
  async save(project){ try { const savedAt=new Date().toISOString(); localStorage.setItem(STORAGE_KEY, JSON.stringify({version:2, savedAt, project})); $("saveStatus").innerHTML='<span class="tiny-dot"></span> Saved'; $("saveTimeLabel").textContent="Recovered if reopened"; return true; } catch(e){ $("saveStatus").textContent="Storage full"; $("saveTimeLabel").textContent="Could not autosave"; return false; } },
  async load(){ try { const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null"); if(x&&x.project){$("saveTimeLabel").textContent="Recovered draft";return x.project;} return null; } catch(e){return null;} },
  async clear(){localStorage.removeItem(STORAGE_KEY);},
  async listProjects(){try{return JSON.parse(localStorage.getItem(PROJECTS_KEY)||"[]");}catch(e){return [];}},
  async saveProject(name,project){const list=await this.listProjects();const id="p-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);list.unshift({id,name,savedAt:new Date().toISOString(),project});localStorage.setItem(PROJECTS_KEY,JSON.stringify(list.slice(0,50)));return id;},
  async getProject(id){return (await this.listProjects()).find(p=>p.id===id)||null;},
  async deleteProject(id){const list=(await this.listProjects()).filter(p=>p.id!==id);localStorage.setItem(PROJECTS_KEY,JSON.stringify(list));}
};
// Future cloud adapter contract: implement getProject/saveProject/listProjects and inject it into app services.
// The UI deliberately uses LocalStorageAdapter today; no account or remote service is contacted.
const CloudStorageAdapter = { async getProject(){throw new Error("Cloud sync is not configured.");}, async saveProject(){throw new Error("Cloud sync is not configured.");}, async listProjects(){throw new Error("Cloud sync is not configured.");} };
window.HandWriteStudio = {version:"1.3.0", storage, CloudStorageAdapter};

function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600);}
function safeName(s){return (s||"handwrite-document").trim().replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g,"-").slice(0,70)||"handwrite-document";}
function getDimensions(){let [w,h]=SIZES[state.paperSize];if(state.orientation==="landscape")[w,h]=[h,w];return {w,h};}
function wrapText(text,maxWidth,font){const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");ctx.font=font;const words=text.split(/\s+/);let lines=[],line="";for(const word of words){const test=line?line+" "+word:word;if(line&&ctx.measureText(test).width>maxWidth){lines.push(line);line=word;}else line=test;}if(line||!lines.length)lines.push(line);return lines;}
function paginate(){
  const {w,h}=getDimensions(), pxPerMm=96/25.4, margin=state.margin*pxPerMm;
  const innerW=Math.max(100,w-margin*2), innerH=Math.max(120,h-margin*2-26);
  const fontSize=state.size, lineH=fontSize*state.spacing, font=`${fontSize}px "${FONT_MAP[state.font]||"Caveat"}"`;
  const lineList=[];
  state.text.replace(/\r/g,"").split("\n").forEach((para)=>{
    if(para.trim()===PAGE_BREAK_TOKEN){lineList.push({pageBreak:true});return;}
    if(!para.trim()){lineList.push({text:"",spacer:true});return;}
    const lines=wrapText(para,innerW-12,font);
    lines.forEach(line=>lineList.push({text:line,spacer:false}));
  });
  const maxLines=Math.max(5,Math.floor(innerH/lineH));
  const pages=[];let cur=[];
  lineList.forEach(line=>{
    if(line.pageBreak){if(cur.length){pages.push(cur);cur=[];}return;}
    if(cur.length>=maxLines){pages.push(cur);cur=[];}
    cur.push(line);
  });
  if(cur.length||!pages.length)pages.push(cur);
  state.pages=pages;return {w,h,margin,innerW,innerH,lineH};
}
function render(){
  state.text=$("sourceText").value;state.projectName=$("projectName").value;state.header=$("headerText").value;state.footer=$("footerText").value;
  const wordText=state.text.split("\n").filter(line=>line.trim()!==PAGE_BREAK_TOKEN).join("\n").trim();const words=wordText?wordText.split(/\s+/).length:0;$("wordCount").textContent=`${words} ${words===1?"word":"words"}`;
  $("fontSizeOut").textContent=state.size+" px";$("lineSpacingOut").textContent=state.spacing.toFixed(2)+"×";$("marginOut").textContent=state.margin+" mm";$("variationOut").textContent=["None","Very subtle","Subtle","Natural","Expressive"][state.variation];
  const dims=paginate(),host=$("pagesHost");host.innerHTML="";
  state.pages.forEach((lines,i)=>{
    const page=document.createElement("article");page.className=`paper-page paper-${state.paper}`;page.style.width=dims.w+"px";page.style.height=dims.h+"px";page.style.setProperty("--line-step",`${state.lineH}px`);page.style.transform=`scale(${state.zoom})`;page.style.marginBottom=`${Math.max(12,18*state.zoom)}px`;page.style.display=i===state.page?"block":"none";
    const header=document.createElement("div");header.className="page-header";header.style.left=dims.margin+"px";header.style.right=dims.margin+"px";header.textContent=state.header;
    const footer=document.createElement("div");footer.className="page-footer";footer.textContent=[state.footer,`${i+1} / ${state.pages.length}`].filter(Boolean).join(" · ");
    const body=document.createElement("div");body.className="page-body";body.style.left=(dims.margin+(state.paper==="notebook"?20:0))+"px";body.style.right=dims.margin+"px";body.style.top=(dims.margin+16)+"px";body.style.bottom=(dims.margin+20)+"px";
    lines.forEach((line,j)=>{const span=document.createElement("span");span.className="hand-line"+(line.spacer?" spacer":"");span.textContent=line.text||"\u00a0";span.style.height=line.spacer?`${state.lineH*.6}px`:`${state.lineH}px`;span.style.lineHeight=`${state.lineH}px`;span.style.fontFamily=`"${FONT_MAP[state.font]||"Caveat"}", cursive`;span.style.fontSize=state.size+"px";span.style.color=state.color;if(!line.spacer&&state.variation){const seed=(i*131+j*17+line.text.length*7)%11;const strength=state.variation*.18;span.style.transform=`translateX(${((seed%5)-2)*strength}px) rotate(${((seed%3)-1)*strength*.12}deg)`;span.style.opacity=String(0.98+(seed%3)*.006);}body.appendChild(span);});
    page.append(header,body,footer);host.appendChild(page);
  });
  $("pageIndicator").textContent=`Page ${state.page+1} of ${state.pages.length}`;$("prevPage").disabled=state.page<=0;$("nextPage").disabled=state.page>=state.pages.length-1;
  $("pageCaption").textContent=`${state.paperSize} · ${state.orientation} · ${state.paper[0].toUpperCase()+state.paper.slice(1)}`;
  $("zoomLabel").textContent=Math.round(state.zoom*100)+"%";
  const thumbs=$("thumbnails");thumbs.innerHTML="";state.pages.forEach((_,i)=>{const b=document.createElement("button");b.className="thumb"+(i===state.page?" active":"");b.innerHTML=`<span class="thumb-sheet"></span><span class="thumb-label">${i+1}</span>`;b.title=`Go to page ${i+1}`;b.onclick=()=>{state.page=i;render();};thumbs.appendChild(b);});
  storage.save({text:state.text,font:state.font,size:state.size,spacing:state.spacing,color:state.color,paper:state.paper,paperSize:state.paperSize,orientation:state.orientation,margin:state.margin,variation:state.variation,format:state.format,projectName:state.projectName,header:state.header,footer:state.footer});
}
function scheduleRender(){if(renderQueued)return;renderQueued=true;requestAnimationFrame(()=>{renderQueued=false;render();});}
function syncControls(){
  $("fontSelect").value=state.font;$("fontSize").value=state.size;$("lineSpacing").value=Math.round(state.spacing*10);$("marginSize").value=state.margin;$("variation").value=state.variation;$("paperSize").value=state.paperSize;$("orientation").value=state.orientation;$("projectName").value=state.projectName;$("headerText").value=state.header;$("footerText").value=state.footer;
  document.querySelectorAll(".font-chip").forEach(b=>b.classList.toggle("selected",b.dataset.font===state.font));document.querySelectorAll(".color-dot").forEach(b=>b.classList.toggle("selected",b.dataset.color===state.color));document.querySelectorAll(".page-option").forEach(b=>b.classList.toggle("selected",b.dataset.page===state.paper));document.querySelectorAll(".export-choice").forEach(b=>b.classList.toggle("selected",b.dataset.format===state.format));updateExportLabel();
}
function updateExportLabel(){$("exportBtn").textContent=({pdf:"Export as PDF ↗",docx:"Export Word DOCX ↗",png:"Export PNG pages ↗"})[state.format];}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function makePrintDocument(){
 const {w,h,margin}=paginate();
 const mm=(px)=>px*25.4/96;
 const pageWidthMm=state.orientation==="landscape"?mm(SIZES[state.paperSize][1]):mm(SIZES[state.paperSize][0]);
 const pageHeightMm=state.orientation==="landscape"?mm(SIZES[state.paperSize][0]):mm(SIZES[state.paperSize][1]);
 const pageHtml=state.pages.map((lines,i)=>`<section class="page paper-${state.paper}" style="--line-step:${state.size*state.spacing}px"><header>${escapeHtml(state.header)}</header><div class="content">${lines.map((l,j)=>l.spacer?'<div style="height:.6em"></div>':`<div class="hand" style="font-family:'${FONT_MAP[state.font]}',cursive;font-size:${state.size}px;line-height:${state.size*state.spacing}px;color:${state.color};transform:translateX(${state.variation?(((i*131+j*17+l.text.length*7)%5)-2)*state.variation*.18:0}px)">${escapeHtml(l.text)}</div>`).join("")}</div><footer>${escapeHtml(state.footer)}${state.footer?" · ":""}${i+1} / ${state.pages.length}</footer></section>`).join("");
 return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(state.projectName)}</title><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Coming+Soon&family=Dancing+Script:wght@400;500;600;700&family=Kalam:wght@300;400;700&family=Patrick+Hand&family=Shadows+Into+Light&family=Homemade+Apple&family=Handlee&family=Architects+Daughter&display=swap" rel="stylesheet"><style>@page{size:${pageWidthMm.toFixed(2)}mm ${pageHeightMm.toFixed(2)}mm;margin:0}*{box-sizing:border-box}body{margin:0;background:#eee}.page{position:relative;overflow:hidden;width:${pageWidthMm.toFixed(2)}mm;height:${pageHeightMm.toFixed(2)}mm;padding:${state.margin}mm;background:#fffefa;page-break-after:always;break-after:page}.page:last-child{page-break-after:auto;break-after:auto}.paper-lined{background-image:repeating-linear-gradient(to bottom,transparent 0,transparent var(--line-step),#dbe7f1 calc(var(--line-step) + 1px),transparent calc(var(--line-step) + 2px))}.paper-notebook{background-image:linear-gradient(90deg,transparent 0,transparent 27px,#efbaba 28px,#efbaba 29px,transparent 30px),repeating-linear-gradient(to bottom,transparent 0,transparent var(--line-step),#dbe7f1 calc(var(--line-step) + 1px),transparent calc(var(--line-step) + 2px))}.hand{white-space:pre;transform-origin:left center}header,footer{font:10px system-ui;color:#8996a6;position:absolute;left:${state.margin}mm;right:${state.margin}mm}header{top:3mm}footer{bottom:2mm;text-align:center}.content{position:relative;padding-top:16px}@media screen{.page{margin:10px auto;box-shadow:0 0 6px #aaa}}@media print{body{background:white}.page{margin:0;box-shadow:none}}</style></head><body>${pageHtml}<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),500))<\/script></body></html>`;
}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function exportDocx(){
 if(!window.docx){toast("Word export library unavailable. Check your internet connection.");return;}
 const {Document,Packer,Paragraph,TextRun,Header,Footer,PageNumber,AlignmentType,PageBreak}=window.docx;
 const font=FONT_MAP[state.font]||"Caveat",paragraphs=[];
 state.text.replace(/\r/g,"").split("\n").forEach(line=>{if(line.trim()===PAGE_BREAK_TOKEN){paragraphs.push(new Paragraph({children:[new PageBreak()]}));return;}paragraphs.push(new Paragraph({children:[new TextRun({text:line||" ",font,size:state.size*2,color:state.color.replace("#","")})],spacing:{line:Math.round(state.size*state.spacing*20),after:0}}));});
 const config={sections:[{properties:{page:{size:docxSize(),margin:{top:Math.round(state.margin*56.7),right:Math.round(state.margin*56.7),bottom:Math.round(state.margin*56.7),left:Math.round(state.margin*56.7),orientation:state.orientation==="landscape"?"landscape":"portrait"}}},headers:state.header?{default:new Header({children:[new Paragraph({children:[new TextRun({text:state.header,size:20,color:"8996A6"})]})]})}:undefined,footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:state.footer?state.footer+" · ":"",size:18,color:"8996A6"}),new TextRun({children:[PageNumber.CURRENT],size:18})]})]})},children:paragraphs}]};
 try{const doc=new Document(config);const blob=await Packer.toBlob(doc);downloadBlob(blob,safeName(state.projectName)+".docx");toast("Word document exported.");}catch(e){console.error(e);toast("Word export failed. See browser console for details.");}
}
function docxSize(){const sizes={A4:{width:11906,height:16838},Letter:{width:12240,height:15840},A5:{width:8391,height:11906}};let s={...sizes[state.paperSize]};if(state.orientation==="landscape")[s.width,s.height]=[s.height,s.width];return s;}
async function exportPngPages(){
  const {w,h,margin,innerW}=paginate();const font=FONT_MAP[state.font]||"Caveat";
  for(let i=0;i<state.pages.length;i++){
    const canvas=document.createElement("canvas");canvas.width=w*2;canvas.height=h*2;const ctx=canvas.getContext("2d");ctx.scale(2,2);ctx.fillStyle="#fffefa";ctx.fillRect(0,0,w,h);
    if(state.paper!=="plain"){ctx.strokeStyle="#dbe7f1";ctx.lineWidth=.7;const step=state.size*state.spacing;for(let y=margin+16;y<h-margin;y+=step){ctx.beginPath();ctx.moveTo(margin,y);ctx.lineTo(w-margin,y);ctx.stroke();}if(state.paper==="notebook"){ctx.strokeStyle="#efbaba";ctx.beginPath();ctx.moveTo(29,0);ctx.lineTo(29,h);ctx.stroke();}}
    ctx.fillStyle="#8996a6";ctx.font="10px sans-serif";ctx.fillText(state.header,margin,margin+3);ctx.textAlign="center";ctx.fillText([state.footer,`${i+1} / ${state.pages.length}`].filter(Boolean).join(" · "),w/2,h-8);ctx.textAlign="left";
    let y=margin+16;for(let j=0;j<state.pages[i].length;j++){const line=state.pages[i][j];if(line.spacer){y+=state.size*state.spacing*.6;continue;}const seed=(i*131+j*17+line.text.length*7)%5;ctx.save();ctx.translate(margin+(state.paper==="notebook"?20:0)+(state.variation?(seed-2)*state.variation*.18:0),y);ctx.rotate(state.variation?((seed%3)-1)*state.variation*.0008:0);ctx.fillStyle=state.color;ctx.font=`${state.size}px "${font}", cursive`;ctx.fillText(line.text,0,0);ctx.restore();y+=state.size*state.spacing;}
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob){toast("PNG export failed for page "+(i+1));return;}downloadBlob(blob,`${safeName(state.projectName)}-page-${String(i+1).padStart(2,"0")}.png`);
    await new Promise(resolve=>setTimeout(resolve,160));
  }toast(`${state.pages.length} PNG page image(s) exported.`);
}
function exportSelected(){if(state.format==="pdf"){const win=window.open("","_blank");if(!win){toast("Allow pop-ups to open the PDF print layout.");return;}win.document.open();win.document.write(makePrintDocument());win.document.close();}else if(state.format==="docx")exportDocx();else exportPngPages();}
const TEMPLATES = {
 letter:{name:"Personal letter",text:"Dear friend,\n\nI wanted to take a moment to write to you and share a few thoughts.\n\nWith warm wishes,\nYour friend",header:"Personal letter",footer:""},
 journal:{name:"Journal entry",text:"Date: __________________\n\nToday I am grateful for:\n\n1. \n2. \n3. \n\nA thought I want to remember:\n\n",header:"Journal",footer:"Private journal"},
 notes:{name:"Study notes",text:"TOPIC: __________________\n\nKey ideas\n• \n• \n• \n\nQuestions to revisit\n• \n• ",header:"Study notes",footer:""},
 manuscript:{name:"Manuscript page",text:"CHAPTER TITLE\n\nBegin your chapter here. Use blank lines to separate paragraphs and insert a manual page break when a new section should start on a fresh page.\n\n",header:"Manuscript",footer:""},
 blank:{name:"Untitled document",text:"",header:"",footer:""}
};
function currentProject(){return {text:$("sourceText").value,font:state.font,size:state.size,spacing:state.spacing,color:state.color,paper:state.paper,paperSize:state.paperSize,orientation:state.orientation,margin:state.margin,variation:state.variation,format:state.format,projectName:$("projectName").value,header:$("headerText").value,footer:$("footerText").value};}
function applyProject(project){
 if(!project||typeof project!=="object"||typeof project.text!=="string")throw new Error("This backup does not contain a valid HandWrite Studio project.");
 Object.assign(state,project);state.page=0;
 $("sourceText").value=state.text||"";$("projectName").value=state.projectName||"Untitled document";$("headerText").value=state.header||"";$("footerText").value=state.footer||"";
 syncControls();render();
}
async function refreshProjectList(selectId=""){
 const list=await storage.listProjects(),select=$("savedProjectSelect");select.innerHTML="";
 if(!list.length){const opt=document.createElement("option");opt.value="";opt.textContent="No saved copies yet";select.appendChild(opt);return;}
 list.forEach(p=>{const opt=document.createElement("option");opt.value=p.id;const date=new Date(p.savedAt);opt.textContent=`${p.name} — ${date.toLocaleDateString()}`;select.appendChild(opt);});
 if(selectId&&list.some(p=>p.id===selectId))select.value=selectId;
}
function insertPageBreak(){
 const area=$("sourceText"),start=area.selectionStart,end=area.selectionEnd,before=area.value.slice(0,start),after=area.value.slice(end);
 const prefix=before&&!before.endsWith("\n")?"\n":"",suffix=after&&!after.startsWith("\n")?"\n":"";
 const token=prefix+PAGE_BREAK_TOKEN+suffix;area.value=before+token+after;const pos=(before+token).length;area.focus();area.setSelectionRange(pos,pos);state.page=0;scheduleRender();toast("Manual page break inserted.");
}
async function importFile(file){if(!file)return;const ext=file.name.split(".").pop().toLowerCase();try{
 if(["txt","md","csv"].includes(ext)){$("sourceText").value=await file.text();}
 else if(ext==="docx"){if(!window.mammoth)throw Error("DOCX import library unavailable");const result=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});$("sourceText").value=result.value;}
 else if(ext==="pdf"){if(!window.pdfjsLib)throw Error("PDF import library unavailable");pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let pages=[];for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i),content=await p.getTextContent();pages.push(content.items.map(x=>x.str).join(" "));}$("sourceText").value=pages.join("\n\n");}
 else throw Error("Unsupported file type");
 $("fileStatus").textContent="Imported "+file.name;$("projectName").value=file.name.replace(/\.[^.]+$/,"");state.page=0;scheduleRender();toast("Document imported.");
 }catch(e){console.error(e);toast(e.message||"Could not import this file.");}}
$("sourceText").addEventListener("input",()=>{state.page=0;scheduleRender();});
["projectName","headerText","footerText"].forEach((id)=>$(id).addEventListener("input",scheduleRender));
$("fontSelect").addEventListener("change",e=>{state.font=e.target.value;syncControls();scheduleRender();});
$("fontSize").addEventListener("input",e=>{state.size=+e.target.value;scheduleRender();});
$("lineSpacing").addEventListener("input",e=>{state.spacing=+e.target.value/10;scheduleRender();});
$("marginSize").addEventListener("input",e=>{state.margin=+e.target.value;scheduleRender();});
$("variation").addEventListener("input",e=>{state.variation=+e.target.value;scheduleRender();});
$("paperSize").addEventListener("change",e=>{state.paperSize=e.target.value;state.page=0;scheduleRender();});
$("orientation").addEventListener("change",e=>{state.orientation=e.target.value;state.page=0;scheduleRender();});
document.querySelectorAll(".font-chip").forEach(b=>b.addEventListener("click",()=>{state.font=b.dataset.font;syncControls();scheduleRender();}));
document.querySelectorAll(".color-dot").forEach(b=>b.addEventListener("click",()=>{state.color=b.dataset.color;syncControls();scheduleRender();}));
document.querySelectorAll(".page-option").forEach(b=>b.addEventListener("click",()=>{state.paper=b.dataset.page;syncControls();scheduleRender();}));
document.querySelectorAll(".export-choice").forEach(b=>b.addEventListener("click",()=>{state.format=b.dataset.format;syncControls();}));
$("exportBtn").addEventListener("click",exportSelected);$("exportTopBtn").addEventListener("click",exportSelected);
$("prevPage").addEventListener("click",()=>{state.page=Math.max(0,state.page-1);scheduleRender();});$("nextPage").addEventListener("click",()=>{state.page=Math.min(state.pages.length-1,state.page+1);scheduleRender();});
$("zoomOut").addEventListener("click",()=>{state.zoom=Math.max(.35,state.zoom-.1);scheduleRender();});$("zoomIn").addEventListener("click",()=>{state.zoom=Math.min(1.25,state.zoom+.1);scheduleRender();});
$("sampleBtn").addEventListener("click",()=>{$("sourceText").value=sampleText;state.page=0;scheduleRender();toast("Sample text loaded.");});
$("insertBreakBtn").addEventListener("click",insertPageBreak);
$("newBtn").addEventListener("click",()=>{if($("sourceText").value.trim()&&!confirm("Start a new draft? Your current draft is saved in this browser."))return;$("sourceText").value="";$("projectName").value="Untitled document";$("headerText").value="";$("footerText").value="";state.page=0;scheduleRender();});
$("applyTemplateBtn").addEventListener("click",()=>{const t=TEMPLATES[$("templateSelect").value]||TEMPLATES.blank;if($("sourceText").value.trim()&&!confirm("Apply this template and replace the current text? Save a copy first if needed."))return;$("sourceText").value=t.text;$("projectName").value=t.name;$("headerText").value=t.header;$("footerText").value=t.footer;state.page=0;scheduleRender();toast(t.name+" template applied.");});
$("saveCopyBtn").addEventListener("click",async()=>{const name=prompt("Name this saved project:",$("projectName").value||"My document");if(!name||!name.trim())return;try{const id=await storage.saveProject(name.trim(),currentProject());await refreshProjectList(id);toast("Saved project copy on this device.");}catch(e){toast("Could not save a project copy. Browser storage may be full.");}});
$("openProjectBtn").addEventListener("click",async()=>{const id=$("savedProjectSelect").value;if(!id){toast("Choose a saved project first.");return;}const item=await storage.getProject(id);if(!item){toast("That saved project could not be found.");await refreshProjectList();return;}if($("sourceText").value.trim()&&!confirm("Open this saved project and replace the current draft?"))return;try{applyProject(item.project);toast("Saved project opened.");}catch(e){toast(e.message);}});
$("deleteProjectBtn").addEventListener("click",async()=>{const id=$("savedProjectSelect").value;if(!id){toast("Choose a saved project first.");return;}if(!confirm("Delete this saved project copy from this browser?"))return;await storage.deleteProject(id);await refreshProjectList();toast("Saved project deleted.");});
$("backupBtn").addEventListener("click",()=>{const backup={app:"HandWrite Studio",version:"1.3.0",exportedAt:new Date().toISOString(),project:currentProject()};downloadBlob(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}),safeName(state.projectName)+"-backup.json");toast("Project backup downloaded.");});
$("restoreBtn").addEventListener("click",()=>$("restoreInput").click());
$("restoreInput").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{const data=JSON.parse(await file.text());const project=data.project||data;if($("sourceText").value.trim()&&!confirm("Restore this backup and replace the current draft?"))return;applyProject(project);toast("Backup restored.");}catch(err){toast(err.message||"Could not read this backup file.");}});
$("dropZone").addEventListener("dragover",e=>{e.preventDefault();$("dropZone").style.background="#eef5fc";});$("dropZone").addEventListener("dragleave",()=>{$("dropZone").style.background="";});$("dropZone").addEventListener("drop",e=>{e.preventDefault();$("dropZone").style.background="";importFile(e.dataTransfer.files[0]);});
$("fileInput").addEventListener("change",e=>{importFile(e.target.files[0]);e.target.value="";});
(async()=>{const saved=await storage.load();if(saved){Object.assign(state,saved);$("sourceText").value=state.text||"";syncControls();$("fileStatus").textContent="Restored saved draft";}else syncControls();render();await refreshProjectList();})();
})();