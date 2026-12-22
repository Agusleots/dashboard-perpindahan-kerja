/* SETARA konsistensi indikator 2026-11-17 */
/* EDISI: tahun di luar profil tidak dapat diaktifkan. */
const setaraYears=globalThis.GREEN_JOBS_EDITION?.years||[2022,2024];

const state={year:"2024",metrics:[],profiles:null,metricsByYear:{},profilesByYear:{},industryScopesCompressed:null,loadedIndustryScopes:new Set(),profileIndex:new Map(),profileLabels:{},adm1:null,adm2:null,greenTrainingFacilities:null,transitionFeasibility:null,feasibilityCells:new Map(),feasibilitySkills:new Map(),feasOriginGroup:"32-non_green",feasWageFilter:"all",feasSelectedDestination:null,province:"all",district:"all",sector:"all",kbli:"all",scope:"all_workers",green:"all",gender:"all",mapGeoLevel:"province",mapMetric:"weighted_workers",symbolMetric:"none",facilityOverlay:"none",facilityOverlayType:"all",compareCodes:["","",""],mapNeedsFit:true,leafletMap:null,boundaryLayer:null,provinceOutlineLayer:null,symbolLayer:null,labelLayer:null,trainingFacilityLayer:null,labelMarkers:[],comparisonControl:null,comparisonElement:null,overlayCanvasRenderer:null,facilityDistrict:"all",facilityType:"all",facilityStatus:"all"};
const labels={all_workers:"seluruh pekerja",agriculture:"pertanian, kehutanan, dan perikanan",mining:"pertambangan — seluruh subsektor",coal_lignite:"pertambangan — batubara dan lignit",other_mining:"pertambangan — selain batubara/lignit",manufacturing:"industri luas (pengolahan, utilitas, konstruksi)",trade:"perdagangan besar dan eceran",services:"jasa-jasa lainnya",non_mining:"non-pertambangan",all:"semua pekerja (termasuk TNI/Polri)",green:"green job",potential:"potential green job",non_green:"non-green job",unknown:"Tidak terklasifikasi—TNI/Polri",male:"laki-laki",female:"perempuan"};
const sectorLabels={"01":"Pertanian, kehutanan, dan perikanan","02":"Pertambangan dan penggalian","03":"Industri pengolahan","04":"Pengadaan listrik dan gas","05":"Pengadaan air, sampah, limbah, dan daur ulang","06":"Konstruksi","07":"Perdagangan besar/eceran dan reparasi kendaraan","08":"Pengangkutan dan pergudangan","09":"Akomodasi dan makan minum","10":"Informasi dan komunikasi","11":"Keuangan dan asuransi","12":"Real estat","13":"Aktivitas profesional dan perusahaan","14":"Administrasi pemerintahan, pertahanan, dan jaminan sosial","15":"Pendidikan","16":"Kesehatan dan sosial","17":"Aktivitas jasa lainnya"};
const kbliSector={"01":"01","02":"01","03":"01","05":"02","06":"02","07":"02","08":"02","09":"02","10":"03","11":"03","12":"03","13":"03","14":"03","15":"03","16":"03","17":"03","18":"03","19":"03","20":"03","21":"03","22":"03","23":"03","24":"03","25":"03","26":"03","27":"03","28":"03","29":"03","30":"03","31":"03","32":"03","33":"03","35":"04","36":"05","37":"05","38":"05","39":"05","41":"06","42":"06","43":"06","45":"07","46":"07","47":"07","49":"08","50":"08","51":"08","52":"08","53":"08","55":"09","56":"09","58":"10","59":"10","60":"10","61":"10","62":"10","63":"10","64":"11","65":"11","66":"11","68":"12","69":"13","70":"13","71":"13","72":"13","73":"13","74":"13","75":"13","77":"13","78":"13","79":"13","80":"13","81":"13","82":"13","84":"14","85":"15","86":"16","87":"16","88":"16","90":"17","91":"17","92":"17","93":"17","94":"17","95":"17","96":"17","97":"17","98":"17","99":"17"};
Object.entries(sectorLabels).forEach(([code,label])=>labels[`sector_${code}`]=label);
const statusLabels={green:"Green job",potential:"Potential green job",non_green:"Non-green job",unknown:"Tidak terklasifikasi—TNI/Polri"};
const derivedMapMetrics={
  green_job_share:{followActiveScope:true,greenStatus:"green"},
  potential_green_job_share:{followActiveScope:true,greenStatus:"potential"},
  non_green_job_share:{followActiveScope:true,greenStatus:"non_green"},
  active_group_share:{contextual:true}
};
const fmt=new Intl.NumberFormat("id-ID"); const money=new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}); const pct=new Intl.NumberFormat("id-ID",{style:"percent",maximumFractionDigits:1});
const el=id=>document.getElementById(id);
const metricIndexCache=new WeakMap();

const embeddedData=globalThis.__SETARA_EMBEDDED_DATA;
if(embeddedData){
  state.metricsByYear=embeddedData.metricsByYear||{"2022":embeddedData.metrics};
  state.profilesByYear=embeddedData.profilesByYear||{"2022":embeddedData.profiles};
  state.industryScopesCompressed=embeddedData.industryScopesCompressed||null;
  activateYearData(state.metricsByYear["2024"]?"2024":"2022");
  state.adm1=embeddedData.adm1;
  state.adm2=embeddedData.adm2;
  state.greenTrainingFacilities=embeddedData.greenTrainingFacilities;
  state.transitionFeasibility=embeddedData.transitionFeasibility;
  initialize();
}else if(location.protocol!=="file:")Promise.all([
  fetch("data/worker_metrics_2022.json").then(r=>r.json()),
  fetch("data/worker_profiles_2022.json").then(r=>r.json()),
  fetch("data/worker_metrics_2024.json").then(r=>r.json()),
  fetch("data/worker_profiles_2024.json").then(r=>r.json()),
  fetch("data/adm1_indonesia.geojson").then(r=>r.json()),
  fetch("data/adm2_indonesia.geojson").then(r=>r.json()),
  fetch("data/green_training_facilities_jabar.json").then(r=>r.json()),
  fetch("data/transition_feasibility_jabar_2022.json").then(r=>r.json())
]).then(([metrics2022,profiles2022,metrics2024,profiles2024,adm1,adm2,greenTrainingFacilities,transitionFeasibility])=>{state.metricsByYear={"2022":metrics2022,"2024":metrics2024};state.profilesByYear={"2022":profiles2022,"2024":profiles2024};activateYearData("2024");state.adm1=adm1;state.adm2=adm2;state.greenTrainingFacilities=greenTrainingFacilities;state.transitionFeasibility=transitionFeasibility;initialize();}).catch(err=>{console.error(err);el("selection-title").textContent="Data dashboard gagal dimuat";});

function surveyLabel(){return state.year==="delta"?"Delta 2024–2022":`Sakernas Agustus ${state.year}`;}
function activateYearData(year){if(!setaraYears.includes(Number(year))&&!(year==="delta"&&setaraYears.length>1))year=String(Math.max(...setaraYears));state.year=String(year);const snapshotYear=state.year==="delta"?"2024":state.year;state.metrics=state.metricsByYear[snapshotYear]||[];state.profiles=state.profilesByYear[snapshotYear]||null;prepareProfileIndex();refreshIndustryLabels();}
function refreshIndustryLabels(){Object.entries(state.profileLabels.kbli||{}).forEach(([code,label])=>labels[`kbli_${code}`]=`${code} · ${label}`);}
async function decodeCompressedJson(encoded){if(typeof encoded==="string"&&encoded.startsWith("@"))return window.__bacaJsonGz(encoded.slice(1));const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));return JSON.parse(await new Response(stream).text());}
async function ensureIndustryScope(scope,years){
  if(!state.industryScopesCompressed||scope==="all_workers")return;
  const required=years||[state.year==="delta"?"2024":state.year,...(state.year==="delta"?["2022"]:[])];
  for(const year of [...new Set(required)]){const key=`${year}|${scope}`;if(state.loadedIndustryScopes.has(key))continue;const encoded=state.industryScopesCompressed?.[year]?.[scope];if(!encoded)continue;const payload=await decodeCompressedJson(encoded);if(payload.metrics?.length)state.metricsByYear[year]=[...(state.metricsByYear[year]||[]),...payload.metrics];if(payload.groups?.length)state.profilesByYear[year]={...(state.profilesByYear[year]||{}),groups:[...(state.profilesByYear[year]?.groups||[]),...payload.groups]};state.loadedIndustryScopes.add(key);}
}
function updateActiveScope(){state.scope=state.kbli!=="all"?`kbli_${state.kbli}`:state.sector!=="all"?`sector_${state.sector}`:"all_workers";}
async function loadActiveIndustryData(year=state.year){const years=year==="delta"?["2024","2022"]:[year],controls=[el("scope-filter"),el("kbli-filter"),el("year-filter")];controls.forEach(node=>{if(node)node.disabled=true;});if(el("selection-title"))el("selection-title").textContent="Memuat agregat sektor/KBLI…";try{await ensureIndustryScope(state.scope,years);}finally{controls.forEach(node=>{if(node)node.disabled=false;});}}
function populateKbliOptions(){
  const select=el("kbli-filter"),available=Object.entries(state.profileLabels.kbli||{}).filter(([code])=>state.sector==="all"||kbliSector[code]===state.sector).sort((a,b)=>a[0].localeCompare(b[0]));
  select.innerHTML='<option value="all">Seluruh KBLI 2 digit</option>'+available.map(([code,label])=>`<option value="${escapeHtml(code)}">${escapeHtml(code)} · ${escapeHtml(label)}</option>`).join("");
  if(!available.some(([code])=>code===state.kbli))state.kbli="all";select.value=state.kbli;updateActiveScope();
}

function initialize(){
  document.querySelectorAll("#year-filter option").forEach(o=>{if(!setaraYears.includes(Number(o.value))&&!(o.value==="delta"&&setaraYears.length>1))o.remove();});
  prepareProfileIndex();refreshIndustryLabels();el("year-filter").value=state.year;populateKbliOptions();populateGeography();initializeWorkerCockpit();initializeMap();initializeFacilityPanel();initializeFeasibility();bindControls();syncFacilityLayerControl();render();
  const requestedTab=location.hash.replace(/^#/,"");if(["workers","transition","feasibility","survey","documentation"].includes(requestedTab))activateTab(requestedTab);
}
function initializeWorkerCockpit(){
  const workers=el("workers");
  if(!workers||workers.querySelector(".worker-cockpit"))return;
  const filterPanel=workers.querySelector(":scope>.filter-panel"),mapPanel=workers.querySelector(".map-panel"),compositionPanel=workers.querySelector(".main-grid>.panel:not(.map-panel)"),kpis=workers.querySelector(".kpi-grid"),exportPanel=workers.querySelector(".export-panel"),rankingPanel=workers.querySelector(".ranking-panel"),comparisonPanel=workers.querySelector(".comparison-panel"),profilePanel=workers.querySelector(".profile-panel"),scatterPanel=workers.querySelector(".scatter-panel"),workforcePanel=workers.querySelector(".workforce-profile-panel"),methodNote=workers.querySelector(":scope>.method-note");
  if(!filterPanel||!mapPanel||!compositionPanel||!kpis||!profilePanel||!workforcePanel)return;
  filterPanel.classList.add("cockpit-filter-panel");
  mapPanel.classList.add("cockpit-map-panel");
  const cockpit=document.createElement("section");cockpit.className="worker-cockpit";
  const sidebar=document.createElement("aside");sidebar.className="cockpit-sidebar";sidebar.setAttribute("aria-label","Panel analisis Kanal 1");
  sidebar.innerHTML=`<div class="cockpit-side-tabs" role="tablist" aria-label="Informasi analisis"><button class="cockpit-side-tab active" type="button" data-cockpit-target="summary">Ringkasan</button><button class="cockpit-side-tab" type="button" data-cockpit-target="detail">Detail</button><button class="cockpit-side-tab" type="button" data-cockpit-target="profile">Profil</button><button class="cockpit-side-tab" type="button" data-cockpit-target="facilities">Fasilitas</button><button class="cockpit-side-tab" type="button" data-cockpit-target="compare">Bandingkan</button><button class="cockpit-side-tab" type="button" data-cockpit-target="diagnostic">Diagnostik</button></div><div class="cockpit-side-content"><section class="cockpit-side-pane active" data-cockpit-pane="summary"></section><section class="cockpit-side-pane" data-cockpit-pane="detail"><div id="cockpit-detail-content" class="cockpit-detail-content"></div></section><section class="cockpit-side-pane" data-cockpit-pane="profile"></section><section class="cockpit-side-pane" data-cockpit-pane="facilities"></section><section class="cockpit-side-pane" data-cockpit-pane="compare"></section><section class="cockpit-side-pane" data-cockpit-pane="diagnostic"></section></div>`;
  const context=document.createElement("section");context.className="cockpit-context";context.innerHTML=`<div class="cockpit-context-heading"><div><p class="eyebrow">KONTEKS ANALISIS</p><h2 id="cockpit-context-location">Indonesia</h2></div><span id="cockpit-context-reliability" class="cockpit-context-badge">Memuat…</span></div><div class="cockpit-context-grid"><div><span>Level data</span><b id="cockpit-context-level">Nasional</b></div><div><span>Populasi</span><b id="cockpit-context-population">Seluruh pekerja</b></div><div><span>Status</span><b id="cockpit-context-status">Semua status</b></div><div><span>Warna peta</span><b id="cockpit-context-map">Jumlah pekerja</b></div><div class="wide"><span>Layer titik</span><b id="cockpit-context-layer">Tidak aktif</b></div></div>`;
  const summary=sidebar.querySelector('[data-cockpit-pane="summary"]');summary.append(context,kpis,compositionPanel,exportPanel);
  const profile=sidebar.querySelector('[data-cockpit-pane="profile"]');profile.append(profilePanel,workforcePanel);
  const profileTabs=document.createElement("div");profileTabs.className="cockpit-profile-tabs";profileTabs.innerHTML=`<button class="active" type="button" data-profile-target="kbji-profile">Jabatan</button><button type="button" data-profile-target="kbli-profile">Lapangan usaha</button><button type="button" data-profile-target="education-profile">Pendidikan</button><button type="button" data-profile-target="green-training-wordcloud">Pelatihan</button><button type="button" data-profile-target="green-smk-wordcloud">SMK</button><button type="button" data-profile-target="green-higher-ed-wordcloud">Perguruan tinggi</button>`;
  const diagnosticGrid=workforcePanel.querySelector(".workforce-diagnostic-grid");diagnosticGrid?.before(profileTabs);diagnosticGrid?.querySelectorAll(".diagnostic-card").forEach((card,index)=>{card.dataset.profilePane=["kbji-profile","kbli-profile","education-profile","green-training-wordcloud","green-smk-wordcloud","green-higher-ed-wordcloud"][index];if(index===0)card.classList.add("active");});
  const facilities=sidebar.querySelector('[data-cockpit-pane="facilities"]');facilities.innerHTML=`<section class="cockpit-facility-header"><p class="eyebrow">EKOSISTEM FASILITAS · JAWA BARAT</p><h2>Pekerja dan dukungan institusi</h2><p>Filter di bawah langsung memperbarui layer fasilitas pada peta utama.</p></section><section class="facility-controls cockpit-facility-controls" aria-label="Filter fasilitas"><label>Kabupaten/kota<select id="facility-district-filter"><option value="all">Seluruh kabupaten/kota</option></select></label><label>Jenis fasilitas<select id="facility-type-filter"><option value="all">Semua jenis fasilitas</option><option value="training">Mitra pelatihan</option><option value="smk">SMK</option><option value="higher_ed">Perguruan tinggi</option></select></label><label>Status<select id="facility-status-filter"><option value="all">Green + pembanding</option><option value="green">Green</option><option value="comparison">Belum teridentifikasi Green</option></select></label><div class="facility-filter-summary"><span>Titik berkoordinat</span><strong id="facility-visible-count">—</strong></div><button id="facility-map-reset" class="map-back secondary-action" type="button">Tampilkan seluruh Jawa Barat</button></section><section class="facility-kpi-grid cockpit-facility-kpis" aria-label="Ringkasan ekosistem fasilitas Jawa Barat"><article class="kpi"><span>Seluruh fasilitas</span><strong id="facility-kpi-total">—</strong><small id="facility-kpi-districts-note">27 kabupaten/kota</small></article><article class="kpi"><span>Teridentifikasi Green</span><strong id="facility-kpi-green">—</strong><small id="facility-kpi-green-share">— dari seluruh fasilitas</small></article><article class="kpi"><span>Mitra pelatihan</span><strong id="facility-kpi-training">—</strong><small id="facility-kpi-training-note">— Green</small></article><article class="kpi"><span>SMK</span><strong id="facility-kpi-smk">—</strong><small id="facility-kpi-smk-note">— Green</small></article><article class="kpi"><span>Perguruan tinggi</span><strong id="facility-kpi-higher-ed">—</strong><small id="facility-kpi-higher-ed-note">— Green</small></article><article class="kpi"><span>Koordinat lengkap</span><strong id="facility-kpi-coordinates">—</strong><small>Siap ditampilkan di peta</small></article></section><section class="panel facility-list-panel cockpit-facility-list"><div class="panel-heading"><div><p class="eyebrow">SEBARAN WILAYAH</p><h2>Kabupaten/kota: pekerja dan fasilitas</h2></div></div><p id="facility-selection-note" class="method-label">Pilih kabupaten/kota untuk memperbarui peta utama.</p><div id="facility-district-list" class="facility-district-list"></div></section><section class="method-note facility-method-note"><b>Definisi konservatif.</b> Status Green diberikan jika program mempunyai kecocokan langsung dan tervalidasi terhadap jabatan KBJI Green. “Belum teridentifikasi Green” tidak membuktikan fasilitas tersebut non-Green. Fasilitas tanpa koordinat tetap dihitung, tetapi tidak ditempatkan secara artifisial di peta.</section>`;
  const compare=sidebar.querySelector('[data-cockpit-pane="compare"]');compare.append(comparisonPanel,rankingPanel);
  const diagnostic=sidebar.querySelector('[data-cockpit-pane="diagnostic"]');diagnostic.append(scatterPanel,methodNote);
  const verticalHandle=document.createElement("div");verticalHandle.className="cockpit-resize-handle cockpit-resize-x";verticalHandle.setAttribute("role","separator");verticalHandle.setAttribute("aria-orientation","vertical");verticalHandle.title="Geser kiri/kanan untuk mengubah lebar peta · klik dua kali untuk reset";verticalHandle.innerHTML='<span aria-hidden="true"></span>';
  const anchor=workers.querySelector(".main-grid");workers.insertBefore(cockpit,anchor);cockpit.append(filterPanel,mapPanel,verticalHandle,sidebar);
  workers.querySelectorAll(":scope>.main-grid,:scope>.analysis-grid").forEach(node=>node.remove());
  sidebar.querySelectorAll("[data-cockpit-target]").forEach(button=>button.addEventListener("click",()=>{activateCockpitPane(button.dataset.cockpitTarget);if(button.dataset.cockpitTarget==="facilities")applyFacilityWorkspaceToMainMap();}));
  profileTabs.querySelectorAll("[data-profile-target]").forEach(button=>button.addEventListener("click",()=>activateProfilePane(button.dataset.profileTarget)));
  initializeCockpitResizing(cockpit,mapPanel,sidebar,verticalHandle);
}
function initializeCockpitResizing(cockpit,mapPanel,sidebar,verticalHandle){
  const storageKey="setara-cockpit-size-v2";
  const invalidate=()=>{state.leafletMap?.invalidateSize({animate:false});};
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify({mapWidth:cockpit.style.getPropertyValue("--map-panel-width")}));}catch{}};
  const restore=()=>{try{const saved=JSON.parse(localStorage.getItem(storageKey)||"{}");if(saved.mapWidth)cockpit.style.setProperty("--map-panel-width",saved.mapWidth);}catch{}};
  const reset=()=>{cockpit.style.removeProperty("--map-panel-width");try{localStorage.removeItem(storageKey);}catch{}setTimeout(invalidate,0);};
  const startDrag=event=>{if(!matchMedia("(min-width:1101px) and (min-height:700px)").matches)return;event.preventDefault();const handle=event.currentTarget;handle.setPointerCapture(event.pointerId);document.body.classList.add("cockpit-resizing-x");const move=moveEvent=>{const total=mapPanel.getBoundingClientRect().width+sidebar.getBoundingClientRect().width,desired=Math.max(430,Math.min(total-310,moveEvent.clientX-mapPanel.getBoundingClientRect().left));cockpit.style.setProperty("--map-panel-width",`${Math.round(desired)}px`);requestAnimationFrame(invalidate);};const finish=()=>{document.body.classList.remove("cockpit-resizing-x");handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",finish);handle.removeEventListener("pointercancel",finish);save();invalidate();};handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",finish);handle.addEventListener("pointercancel",finish);};
  verticalHandle.addEventListener("pointerdown",startDrag);verticalHandle.addEventListener("dblclick",reset);restore();
}
function activateCockpitPane(name){
  document.querySelectorAll(".cockpit-side-tab").forEach(button=>button.classList.toggle("active",button.dataset.cockpitTarget===name));
  document.querySelectorAll(".cockpit-side-pane").forEach(pane=>pane.classList.toggle("active",pane.dataset.cockpitPane===name));
}
function activateProfilePane(name){
  document.querySelectorAll(".cockpit-profile-tabs button").forEach(button=>button.classList.toggle("active",button.dataset.profileTarget===name));
  document.querySelectorAll(".workforce-diagnostic-grid .diagnostic-card").forEach(card=>card.classList.toggle("active",card.dataset.profilePane===name));
  document.querySelector('[data-cockpit-pane="profile"]')?.classList.toggle("cloud-focus",name.includes("wordcloud"));
}
function profileKey(level,code,scope,green,gender){return[level,code,scope,green,gender].join("|");}
function prepareProfileIndex(){
  state.profileIndex=new Map();
  if(state.profiles?.schema_version===2){
    state.profileLabels=state.profiles.item_labels||{};
    (state.profiles.groups||[]).forEach(group=>state.profileIndex.set(profileKey(...group.slice(0,5)),group));
  }
}
function initializeMap(){
  if(typeof L==="undefined"){el("map").innerHTML='<div class="empty">Basemap tidak dapat dimuat. Periksa koneksi internet.</div>';return;}
  state.leafletMap=L.map("map",{zoomControl:true,attributionControl:true,preferCanvas:true,minZoom:3,maxZoom:13,zoomSnap:.25,zoomDelta:.5,wheelDebounceTime:70,wheelPxPerZoomLevel:150,bounceAtZoomLimits:false});
  state.overlayCanvasRenderer=L.canvas({padding:.5,tolerance:7});
  state.leafletMap.createPane("fasilitas-lain").style.zIndex="610";
  state.leafletMap.createPane("fasilitas-green").style.zIndex="620";
  // SVG membiarkan ruang antartitik diklik untuk memilih wilayah di bawahnya.
  state.facilityComparisonRenderer=L.svg({pane:"fasilitas-lain",padding:.5});
  state.facilityGreenRenderer=L.svg({pane:"fasilitas-green",padding:.5});
  // KOMITMEN: tanpa ubin peta dari server luar; latar polos dan batas wilayah BIG.
  state.svgRenderer=L.svg({padding:.5});
  state.leafletMap.attributionControl.setPrefix(false).addAttribution("Batas wilayah: BIG Satu Peta, diolah KOMITMEN");
  state.comparisonControl=L.control({position:"topright"});
  state.comparisonControl.onAdd=()=>{const box=L.DomUtil.create("div","map-comparison");box.hidden=true;L.DomEvent.disableClickPropagation(box);state.comparisonElement=box;return box;};
  state.comparisonControl.addTo(state.leafletMap);
  state.leafletMap.on("zoomend moveend",refreshMapLabelVisibility);
}
function initializeFacilityPanel(){
  const payload=state.greenTrainingFacilities;
  if(!payload||!Array.isArray(payload.facilities)){
    document.querySelector('[data-cockpit-pane="facilities"]').innerHTML='<div class="empty">Data fasilitas Green belum tersedia.</div>';
    return;
  }
  const metadata=payload.metadata||{},sourceCounts=metadata.source_type_counts||{},greenCounts=metadata.green_source_type_counts||{};
  el("facility-kpi-total").textContent=fmt.format(metadata.facility_count||payload.facilities.length);
  el("facility-kpi-districts-note").textContent=`${fmt.format(metadata.district_count||0)} kabupaten/kota`;
  el("facility-kpi-green").textContent=fmt.format(metadata.green_facility_count||0);
  el("facility-kpi-green-share").textContent=`${pct.format((metadata.green_facility_count||0)/(metadata.facility_count||1))} dari seluruh fasilitas`;
  el("facility-kpi-training").textContent=fmt.format(sourceCounts.training||0);
  el("facility-kpi-training-note").textContent=`${fmt.format(greenCounts.training||0)} Green`;
  el("facility-kpi-smk").textContent=fmt.format(sourceCounts.smk||0);
  el("facility-kpi-smk-note").textContent=`${fmt.format(greenCounts.smk||0)} Green`;
  el("facility-kpi-higher-ed").textContent=fmt.format(sourceCounts.higher_ed||0);
  el("facility-kpi-higher-ed-note").textContent=`${fmt.format(greenCounts.higher_ed||0)} Green`;
  el("facility-kpi-coordinates").textContent=`${fmt.format(metadata.coordinate_complete_count||0)}/${fmt.format(metadata.facility_count||payload.facilities.length)}`;
  const districts=(payload.district_summary||[]).slice().sort((a,b)=>a.district_name.localeCompare(b.district_name,"id"));
  el("facility-district-filter").innerHTML='<option value="all">Seluruh kabupaten/kota</option>'+districts.map(row=>`<option value="${escapeHtml(row.district_code)}">${escapeHtml(districtLabel(row.district_name))}</option>`).join("");
  renderFacilityWordCloud("training","green-training-wordcloud","green-training-cloud-note");
  renderFacilityWordCloud("smk","green-smk-wordcloud","green-smk-cloud-note");
  renderFacilityWordCloud("higher_ed","green-higher-ed-wordcloud","green-higher-ed-cloud-note");
  renderDocumentation();
  renderFacilityDistrictList();
}
function renderFacilityWordCloud(group,targetId,noteId){
  const cloud=el(targetId),note=el(noteId),rows=state.greenTrainingFacilities?.programme_clouds?.[group]||[];
  if(!cloud)return;
  if(!rows.length){cloud.innerHTML='<div class="empty">Program Green belum tersedia.</div>';return;}
  const counts=rows.map(row=>Number(row.facility_count||0)),min=Math.min(...counts),max=Math.max(...counts),scale=value=>max===min?1:(Number(value)-min)/(max-min);
  cloud.innerHTML=rows.map((row,index)=>{const size=10+scale(row.facility_count)*12,weight=index===0?900:750;return`<span style="font-size:${size.toFixed(1)}px;font-weight:${weight}" title="${fmt.format(row.facility_count)} fasilitas · ${fmt.format(row.mention_count)} penyebutan program">${escapeHtml(row.label)}<small>${fmt.format(row.facility_count)}</small></span>`;}).join("");
  const greenCount=state.greenTrainingFacilities?.metadata?.green_source_type_counts?.[group]||0;
  if(note)note.textContent=`${fmt.format(greenCount)} ${facilityGroupLabel(group).toLowerCase()} Green di Jawa Barat. Angka kecil menunjukkan jumlah fasilitas.`;
}
function filteredGreenFacilities(mappedOnly=true){
  const facilities=state.greenTrainingFacilities?.facilities||[];
  return facilities.filter(row=>(!mappedOnly||row.coordinate_valid)&&(state.facilityDistrict==="all"||String(row.district_code)===String(state.facilityDistrict))&&(state.facilityType==="all"||row.facility_group===state.facilityType)&&(state.facilityStatus==="all"||(state.facilityStatus==="green"?row.is_green:!row.is_green)));
}
function facilityCountsByDistrict(){
  const counts=new Map();
  filteredGreenFacilities(false).forEach(row=>counts.set(String(row.district_code),(counts.get(String(row.district_code))||0)+1));
  return counts;
}
function renderFacilityPilot(fitMap=false){
  if(!state.greenTrainingFacilities)return;
  const visible=filteredGreenFacilities(true),selectedTotal=filteredGreenFacilities(false).length;
  el("facility-visible-count").textContent=fmt.format(visible.length);
  el("facility-selection-note").textContent=`${fmt.format(visible.length)} dari ${fmt.format(selectedTotal)} fasilitas terpilih memiliki koordinat valid. Pilih wilayah untuk menampilkannya pada peta utama.`;
  renderFacilityDistrictList();
}
function renderFacilityDistrictList(){
  if(!state.greenTrainingFacilities)return;
  const counts=facilityCountsByDistrict();
  const values=mapMetricValues(state.mapMetric,"district",false,"32");
  const names=new Map(state.metrics.filter(row=>row.geo_level==="district"&&String(row.province_code)==="32").map(row=>[String(row.geo_code),row.geo_name]));
  const districts=[...names.entries()].map(([district_code,district_name])=>({district_code,district_name,metric:values.get(district_code),facility_count:counts.get(district_code)||0})).sort((a,b)=>Number(b.metric?.[state.mapMetric]??-Infinity)-Number(a.metric?.[state.mapMetric]??-Infinity)||a.district_name.localeCompare(b.district_name,"id"));
  el("facility-district-list").innerHTML=districts.length?districts.map(row=>{const available=metricIsDisplayable(row.metric,state.mapMetric),value=available?formatMetric(row.metric[state.mapMetric],state.mapMetric,Boolean(row.metric._delta)):"Data tidak tersedia";return`<button class="facility-district-item ${state.facilityDistrict===String(row.district_code)?"active":""}" type="button" data-district="${escapeHtml(row.district_code)}"><span><strong>${escapeHtml(districtLabel(row.district_name))}</strong><small>${escapeHtml(value)}</small></span><b title="Jumlah fasilitas sesuai filter">${fmt.format(row.facility_count)}</b></button>`;}).join(""):'<div class="empty">Tidak ada data kabupaten/kota.</div>';
}
function facilityPopupHtml(facility){
  const programmeList=facility.programmes?.length?`<ul>${facility.programmes.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul>`:"Tidak tersedia";
  const greenProgrammeList=facility.matched_green_programmes?.length?`<ul>${facility.matched_green_programmes.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul>`:"Tidak tersedia";
  const occupationList=facility.matched_green_occupations?.length?`<ul>${facility.matched_green_occupations.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul>`:"Tidak tersedia";
  const contact=[facility.phone,facility.email].filter(Boolean).map(escapeHtml).join(" · ")||"Tidak tersedia";
  const group=facilityGroupLabel(facility.facility_group),linkLabel=facility.facility_group==="training"?"Buka profil Skillhub ↗":"Buka sumber institusi ↗";
  return `<div class="facility-popup"><h3>${escapeHtml(facility.institution_name)}</h3><p class="facility-popup-meta">${escapeHtml(districtLabel(facility.district_name))} · ${escapeHtml(group)} · ${escapeHtml(facility.green_status)}</p><dl><dt>Penyelenggara</dt><dd>${escapeHtml(facilityTypeLabel(facility.provider_type))}</dd><dt>Alamat</dt><dd>${escapeHtml(facility.address||"Tidak tersedia")}</dd><dt>Ketersediaan bukti</dt><dd>${escapeHtml(facility.evidence_status||"Tidak tersedia")}</dd><dt>Program tersedia</dt><dd>${programmeList}</dd><dt>Pemicu Green</dt><dd>${greenProgrammeList}</dd><dt>KBJI terkait</dt><dd>${occupationList}</dd><dt>Akreditasi</dt><dd>${escapeHtml(formatAccreditation(facility.accreditation))}</dd><dt>Kontak</dt><dd>${contact}</dd></dl>${facility.profile_url?`<a href="${escapeHtml(facility.profile_url)}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>`:""}</div>`;
}
function facilityTypeLabel(type){return{government:"Pemerintah / negeri",private:"Swasta",industrial:"Industri",unknown:"Tidak tersedia"}[type]||type||"Tidak tersedia";}
function facilityGroupLabel(type){return{training:"Mitra pelatihan",smk:"SMK",higher_ed:"Perguruan tinggi"}[type]||type||"Fasilitas";}
function facilityPointStyle(facility){const color={training:"#cf187c",smk:"#ef6500",higher_ed:"#7135ce"}[facility.facility_group]||"#374151";return{radius:facility.is_green?6.5:3.8,color:facility.is_green?"#ffffff":color,weight:facility.is_green?2:1.7,fillColor:facility.is_green?color:"#ffffff",fillOpacity:1,opacity:1};}
const facilityLayerKeys=["training_green","training_comparison","smk_green","smk_comparison","higher_ed_green","higher_ed_comparison"];
function facilityLayersFromWorkspace(){
  const groups=state.facilityType==="all"?["training","smk","higher_ed"]:[state.facilityType],statuses=state.facilityStatus==="all"?["green","comparison"]:[state.facilityStatus];
  return groups.flatMap(group=>statuses.map(status=>`${group}_${status}`));
}
function applyFacilityWorkspaceToMainMap(){
  state.province="32";state.district=state.facilityDistrict;state.mapGeoLevel="district";state.facilityOverlay=facilityLayersFromWorkspace().join(",");state.mapNeedsFit=true;
  el("province-filter").value="32";updateDistrictOptions();el("district-filter").value=state.district;el("map-geography-level").value="district";syncFacilityLayerControl();render();
}
function selectedFacilityLayerKeys(){return state.facilityOverlay==="none"?[]:state.facilityOverlay.split(",").filter(key=>facilityLayerKeys.includes(key));}
function facilityLayerKey(row){return`${row.facility_group}_${row.is_green?"green":"comparison"}`;}
function facilityLayerLabel(key){const match=/^(training|smk|higher_ed)_(green|comparison)$/.exec(key);return match?`${facilityGroupLabel(match[1])} ${match[2]==="green"?"Green":"belum teridentifikasi"}`:key;}
function facilityOverlaySummary(){const selected=selectedFacilityLayerKeys();return!selected.length?"Tidak aktif":selected.length===facilityLayerKeys.length?"Seluruh fasilitas":selected.length===1?facilityLayerLabel(selected[0]):`${selected.length} layer fasilitas`;}
function syncFacilityLayerControl(){
  const selected=selectedFacilityLayerKeys(),button=el("facility-layer-button"),owner=el("facility-overlay-type-filter"),chips=el("facility-layer-chips");
  document.querySelectorAll('#facility-layer-menu input[type="checkbox"]').forEach(input=>{input.checked=selected.includes(input.value);});
  button.textContent=selected.length?`${selected.length} layer aktif ▾`:"Tanpa fasilitas ▾";
  owner.disabled=!selected.length;
  chips.innerHTML=selected.map(key=>`<button type="button" data-remove-layer="${escapeHtml(key)}" title="Hapus layer">${escapeHtml(facilityLayerLabel(key))}<b>×</b></button>`).join("");
}
function setFacilityLayers(keys,{close=false}={}){
  const selected=facilityLayerKeys.filter(key=>keys.includes(key));
  state.facilityOverlay=selected.length?selected.join(","):"none";
  if(selected.length){state.province="32";state.district="all";state.mapGeoLevel="district";state.mapNeedsFit=true;el("province-filter").value="32";updateDistrictOptions();el("map-geography-level").value="district";}
  else{state.facilityOverlayType="all";el("facility-overlay-type-filter").value="all";}
  syncFacilityLayerControl();
  if(close){el("facility-layer-menu").hidden=true;el("facility-layer-button").setAttribute("aria-expanded","false");}
  selected.length?render():renderMapViews();
}
function formatAccreditation(value){return{accredited:"Terakreditasi",not_accredited:"Belum terakreditasi"}[value]||value||"Tidak tersedia";}
function populateGeography(){
  const provinces=[...new Map(state.metrics.filter(d=>d.geo_level==="province").map(d=>[d.province_code,d.province_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"id"));
  el("province-filter").innerHTML='<option value="all">Seluruh Indonesia</option>'+provinces.map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
  updateDistrictOptions();
}
function updateDistrictOptions(){
  const select=el("district-filter");
  if(state.province==="all"){select.disabled=true;select.innerHTML='<option value="all">Semua kabupaten/kota</option>';state.district="all";return;}
  const districts=[...new Map(state.metrics.filter(d=>d.geo_level==="district"&&d.province_code===state.province).map(d=>[d.district_code,d.district_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"id"));
  select.disabled=false;select.innerHTML='<option value="all">Semua kabupaten/kota</option>'+districts.map(([v,n])=>`<option value="${v}">${districtLabel(n)}</option>`).join("");
  select.value=state.district;
}
function activateTab(tabId){
  document.querySelectorAll(".tab,.tab-panel").forEach(node=>node.classList.remove("active"));
  document.querySelector(`.tab[data-tab="${tabId}"]`)?.classList.add("active");
  el(tabId)?.classList.add("active");
  if(tabId==="workers"&&state.leafletMap)setTimeout(()=>state.leafletMap.invalidateSize(),0);
  if(tabId==="feasibility")renderFeasibility();
}
function bindControls(){
  document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>activateTab(btn.dataset.tab)));
  el("year-filter").addEventListener("change",async e=>{const year=e.target.value;await loadActiveIndustryData(year);activateYearData(year);state.district="all";state.compareCodes=["","",""];state.mapNeedsFit=true;populateKbliOptions();populateGeography();el("province-filter").value=state.province;if(![...el("province-filter").options].some(option=>option.value===state.province)){state.province="all";el("province-filter").value="all";}updateDistrictOptions();render();});
  el("province-filter").addEventListener("change",e=>{state.province=e.target.value;state.district="all";state.mapNeedsFit=true;if(state.province!=="32"&&state.facilityOverlay!=="none"){state.facilityOverlay="none";state.facilityOverlayType="all";el("facility-overlay-type-filter").value="all";syncFacilityLayerControl();}updateDistrictOptions();render();});
  el("district-filter").addEventListener("change",e=>{state.district=e.target.value;render();});
  el("map-geography-level").addEventListener("change",e=>{state.mapGeoLevel=e.target.value;state.mapNeedsFit=true;renderMapViews();});
  el("scope-filter").addEventListener("change",async e=>{state.sector=e.target.value;state.kbli="all";populateKbliOptions();await loadActiveIndustryData();activateYearData(state.year);render();});
  el("kbli-filter").addEventListener("change",async e=>{state.kbli=e.target.value;updateActiveScope();await loadActiveIndustryData();activateYearData(state.year);render();});
  [["green-filter","green"],["gender-filter","gender"]].forEach(([id,key])=>el(id).addEventListener("change",e=>{state[key]=e.target.value;render();}));
  [["map-metric","mapMetric"],["symbol-metric","symbolMetric"]].forEach(([id,key])=>el(id).addEventListener("change",e=>{state[key]=e.target.value;renderMapViews();}));
  el("facility-layer-button").addEventListener("click",()=>{const menu=el("facility-layer-menu"),willOpen=menu.hidden;menu.hidden=!willOpen;el("facility-layer-button").setAttribute("aria-expanded",String(willOpen));});
  el("facility-layer-menu").addEventListener("change",event=>{if(!event.target.matches('input[type="checkbox"]'))return;const selected=[...document.querySelectorAll('#facility-layer-menu input[type="checkbox"]:checked')].map(input=>input.value);setFacilityLayers(selected);});
  el("facility-layer-all").addEventListener("click",()=>setFacilityLayers(facilityLayerKeys));
  el("facility-layer-clear").addEventListener("click",()=>setFacilityLayers([],{close:true}));
  el("facility-layer-chips").addEventListener("click",event=>{const chip=event.target.closest("[data-remove-layer]");if(!chip)return;setFacilityLayers(selectedFacilityLayerKeys().filter(key=>key!==chip.dataset.removeLayer));});
  document.addEventListener("click",event=>{const control=event.target.closest(".facility-layer-control");if(control)return;el("facility-layer-menu").hidden=true;el("facility-layer-button").setAttribute("aria-expanded","false");});
  document.addEventListener("keydown",event=>{if(event.key!=="Escape")return;el("facility-layer-menu").hidden=true;el("facility-layer-button").setAttribute("aria-expanded","false");});
  el("facility-overlay-type-filter").addEventListener("change",e=>{state.facilityOverlayType=e.target.value;renderMapViews();});
  const returnToNational=()=>{state.province="all";state.district="all";state.mapGeoLevel="province";state.facilityOverlay="none";state.facilityOverlayType="all";state.mapNeedsFit=true;el("province-filter").value="all";el("map-geography-level").value="province";el("facility-overlay-type-filter").value="all";updateDistrictOptions();syncFacilityLayerControl();render();};
  el("map-back-national").addEventListener("click",returnToNational);el("map-back-national-map").addEventListener("click",returnToNational);
  el("reset-filters").addEventListener("click",resetFilters);
  ["compare-1","compare-2","compare-3"].forEach((id,index)=>el(id).addEventListener("change",e=>{state.compareCodes[index]=e.target.value;renderComparisonPanel();}));
  el("ranking-high").addEventListener("click",handleRankingClick);el("ranking-low").addEventListener("click",handleRankingClick);
  el("export-csv").addEventListener("click",exportCurrentCsv);el("export-png").addEventListener("click",exportMapPng);el("print-summary").addEventListener("click",printSummary);
  el("facility-district-filter").addEventListener("change",e=>{state.facilityDistrict=e.target.value;applyFacilityWorkspaceToMainMap();});
  el("facility-type-filter").addEventListener("change",e=>{state.facilityType=e.target.value;applyFacilityWorkspaceToMainMap();});
  el("facility-status-filter").addEventListener("change",e=>{state.facilityStatus=e.target.value;applyFacilityWorkspaceToMainMap();});
  el("facility-map-reset").addEventListener("click",()=>{state.facilityDistrict="all";state.facilityType="all";state.facilityStatus="all";el("facility-district-filter").value="all";el("facility-type-filter").value="all";el("facility-status-filter").value="all";applyFacilityWorkspaceToMainMap();});
  el("facility-district-list").addEventListener("click",event=>{const button=event.target.closest(".facility-district-item");if(!button)return;state.facilityDistrict=button.dataset.district;el("facility-district-filter").value=state.facilityDistrict;applyFacilityWorkspaceToMainMap();});
  el("profile-focus-green").addEventListener("click",()=>{state.green="green";el("green-filter").value="green";render();});
  [["feas-origin-group","feasOriginGroup"],["feas-wage-filter","feasWageFilter"]].forEach(([id,key])=>el(id)?.addEventListener("change",event=>{state[key]=event.target.value;state.feasSelectedDestination=null;renderFeasibility();}));
  el("feasibility-table-body")?.addEventListener("click",event=>{const row=event.target.closest("tr[data-destination]");if(!row)return;state.feasSelectedDestination=row.dataset.destination;renderFeasibility();});
}
function resetFilters(){
  Object.assign(state,{province:"all",district:"all",sector:"all",kbli:"all",scope:"all_workers",green:"all",gender:"all",mapGeoLevel:"province",mapMetric:"weighted_workers",symbolMetric:"none",facilityOverlay:"none",facilityOverlayType:"all",facilityDistrict:"all",facilityType:"all",facilityStatus:"all",compareCodes:["","",""],mapNeedsFit:true});
  el("province-filter").value="all";updateDistrictOptions();el("scope-filter").value=state.sector;populateKbliOptions();el("green-filter").value=state.green;el("gender-filter").value=state.gender;el("map-geography-level").value=state.mapGeoLevel;el("map-metric").value=state.mapMetric;el("symbol-metric").value=state.symbolMetric;el("facility-overlay-type-filter").value=state.facilityOverlayType;el("facility-district-filter").value="all";el("facility-type-filter").value="all";el("facility-status-filter").value="all";syncFacilityLayerControl();render();
}
function activeGeo(){
  if(state.district!=="all")return{level:"district",code:state.district,name:el("district-filter").selectedOptions[0].text};
  if(state.province!=="all")return{level:"province",code:state.province,name:el("province-filter").selectedOptions[0].text};
  return{level:"national",code:"IDN",name:"Indonesia"};
}
function scopeLabel(scope=state.scope){return labels[scope]||scope;}
function metricKey(level,code,scope,status,gender){return`${level}|${code}|${scope}|${status}|${gender}`;}
function metricIndex(rows){if(!Array.isArray(rows))return new Map();let index=metricIndexCache.get(rows);if(!index){index=new Map(rows.map(d=>[metricKey(d.geo_level,String(d.geo_code),d.worker_scope,d.green_status,d.gender_label),d]));metricIndexCache.set(rows,index);}return index;}
function metricRowFrom(rows,level,code,scope=state.scope,status=state.green,gender=state.gender){return metricIndex(rows).get(metricKey(level,String(code),scope,status,gender))||null;}
function metricFor(geo,status=state.green){return metricRowFrom(state.metrics,geo.level,geo.code,state.scope,status,state.gender);}
function worseReliability(a,b){const order={strong:0,moderate:1,caution:2,suppressed:3};return(order[a]??3)>=(order[b]??3)?(a||"suppressed"):(b||"suppressed");}
function deltaMetricRow(level,code,scope=state.scope,status=state.green,gender=state.gender){const a=metricRowFrom(state.metricsByYear["2024"],level,code,scope,status,gender),b=metricRowFrom(state.metricsByYear["2022"],level,code,scope,status,gender);if(!a||!b)return null;return{...a,_delta:true,weighted_workers:Number(a.weighted_workers)-Number(b.weighted_workers),median_monthly_wage:a.median_monthly_wage!=null&&b.median_monthly_wage!=null?Number(a.median_monthly_wage)-Number(b.median_monthly_wage):null,formal_share:a.formal_share!=null&&b.formal_share!=null?Number(a.formal_share)-Number(b.formal_share):null,training_cert_share:a.training_cert_share!=null&&b.training_cert_share!=null?Number(a.training_cert_share)-Number(b.training_cert_share):null,full_time_share:a.full_time_share!=null&&b.full_time_share!=null?Number(a.full_time_share)-Number(b.full_time_share):null,sample_n:Math.min(Number(a.sample_n||0),Number(b.sample_n||0)),wage_sample_n:Math.min(Number(a.wage_sample_n||0),Number(b.wage_sample_n||0)),reliability:worseReliability(a.reliability,b.reliability),wage_reliability:worseReliability(a.wage_reliability,b.wage_reliability)};}

function workerRowForDisplay(row){
  if(!row)return row;
  const n=Number(row.sample_n||0),v=row.weighted_workers_indicative;
  return row.weighted_workers==null&&row.reliability==="suppressed"&&n>0&&n<30&&v!=null&&Number.isFinite(Number(v))?{...row,weighted_workers:Number(v),_workers_indicative:true}:row;
}
function workerEstimateFor(geo,status=state.green){
  const year=state.year==="delta"?"2024":state.year;
  const a=workerRowForDisplay(metricRowFrom(state.metricsByYear[year],geo.level,geo.code,state.scope,status,state.gender));
  if(state.year!=="delta")return a;
  const b=workerRowForDisplay(metricRowFrom(state.metricsByYear["2022"],geo.level,geo.code,state.scope,status,state.gender));
  if(!a||!b||a.weighted_workers==null||b.weighted_workers==null)return null;
  return{...a,_delta:true,weighted_workers:Number(a.weighted_workers)-Number(b.weighted_workers),sample_n:Math.min(Number(a.sample_n||0),Number(b.sample_n||0)),_workers_indicative:Boolean(a._workers_indicative||b._workers_indicative)};
}
function workerEstimateBadge(row){
  return row?._workers_indicative?`<span class="sampel-indikatif" title="${row._delta?"Minimum n kedua tahun":"n"} = ${fmt.format(Number(row.sample_n||0))}">Sampel &lt;30 · indikatif</span>`:"";
}

function displayMetricFor(geo,status=state.green){return state.year==="delta"?deltaMetricRow(geo.level,geo.code,state.scope,status,state.gender):metricFor(geo,status);}
function render(){const geo=activeGeo(),m=displayMetricFor(geo);el("header-year-label").textContent=surveyLabel();el("selection-title").textContent=`${geo.name} · ${scopeLabel()} · ${state.year==="delta"?"delta 2024–2022":state.year}${state.green!=="all"?` · ${labels[state.green]}`:""}${state.gender!=="all"?` · ${labels[state.gender]}`:""}`;renderKpis(m);renderCockpitContext(geo,m);renderBreakdowns(geo);renderWorkforceProfiles(geo);renderMap();renderRanking();renderComparisonPanel();renderRegionProfile();renderTransitionScatter();renderFacilityPilot(false);renderDocumentation();}
function renderMapViews(){renderMap();renderRanking();renderComparisonPanel();}
function renderKpis(m){
  if(!m){["kpi-workers","kpi-wage","kpi-formal","kpi-training","kpi-sample"].forEach(id=>el(id).textContent="n.a.");el("reliability-chip").textContent="Data tidak tersedia";return;}
  const workerEstimate=workerEstimateFor(activeGeo());el("kpi-workers").textContent=workerEstimate?.weighted_workers==null?"n.a.":formatMetric(workerEstimate.weighted_workers,"weighted_workers",Boolean(workerEstimate._delta));
  el("kpi-wage").textContent=m.median_monthly_wage!=null?formatMetric(m.median_monthly_wage,"median_monthly_wage",Boolean(m._delta)):"n.a.";
  el("kpi-formal").textContent=m.formal_share==null?"n.a.":formatMetric(m.formal_share,"formal_share",Boolean(m._delta));
  el("kpi-training").textContent=m.training_cert_share==null?"n.a.":formatMetric(m.training_cert_share,"training_cert_share",Boolean(m._delta));
  el("kpi-sample").textContent=fmt.format(m.sample_n);el("kpi-workers-note").innerHTML=workerEstimateBadge(workerEstimate)+(workerEstimate?._workers_indicative?"<span>Estimasi berbobot; baca dengan hati-hati.</span>":m._delta?"Perubahan absolut (2024 − 2022)":"Populasi berbobot");el("kpi-sample-note").textContent=m._delta?"Minimum sampel kedua tahun":"Dasar estimasi";el("kpi-wage-note").textContent=m._delta?"Perubahan rupiah; proporsi dalam poin persentase":`${fmt.format(m.wage_sample_n)} observasi dengan data upah`;
  const chip=el("reliability-chip");chip.className=`reliability-chip ${m.reliability}`;chip.textContent={strong:"Sampel kuat",moderate:"Sampel moderat",caution:"Baca dengan kehati-hatian",suppressed:"Sampel <30 · indikatif"}[m.reliability];
}
function renderCockpitContext(geo,m){
  if(!el("cockpit-context-location"))return;
  const levelLabel={national:"Nasional",province:"Provinsi",district:"Kabupaten/kota"}[geo.level]||geo.level;
  const statusLabel=state.green==="all"?"Semua status":labels[state.green];
  const selectedLayers=selectedFacilityLayerKeys(),layerLabel=selectedLayers.length?`${facilityOverlaySummary()} · ${state.facilityOverlayType==="all"?"semua penyelenggara":facilityTypeLabel(state.facilityOverlayType)}`:state.symbolMetric!=="none"?`Simbol: ${metricLabel(state.symbolMetric)}`:"Tidak aktif";
  el("cockpit-context-location").textContent=geo.name;el("cockpit-context-level").textContent=levelLabel;el("cockpit-context-population").textContent=scopeLabel();el("cockpit-context-status").textContent=`${statusLabel}${state.gender!=="all"?` · ${labels[state.gender]}`:""}`;el("cockpit-context-map").textContent=metricLabel(state.mapMetric);el("cockpit-context-layer").textContent=layerLabel;
  const badge=el("cockpit-context-reliability"),reliabilityText=m?{strong:"Kuat",moderate:"Moderat",caution:"Hati-hati",suppressed:"Indikatif"}[m.reliability]:"Tidak tersedia";badge.textContent=reliabilityText;badge.className=`cockpit-context-badge ${m?.reliability||"suppressed"}`;
  renderCockpitRegionDetail(geo,m,levelLabel);
}
function renderCockpitRegionDetail(geo,m,levelLabel){
  const target=el("cockpit-detail-content");if(!target)return;
  const mapRow=mapMetricValues(state.mapMetric,geo.level,geo.level!=="district",geo.level==="district"?state.province:"all").get(String(geo.code)),indicatorValue=metricIsDisplayable(mapRow,state.mapMetric)?formatMetric(mapRow[state.mapMetric],state.mapMetric,Boolean(mapRow._delta)):"Data tidak tersedia";
  const population=m?`${formatMetric(m.weighted_workers,"weighted_workers",Boolean(m._delta))} pekerja`:"Data tidak tersedia",sample=m?`n=${fmt.format(m.sample_n)}`:"n.a.";
  target.innerHTML=`<div class="cockpit-detail-kicker">DETAIL WILAYAH</div><h2>${escapeHtml(geo.name)}</h2><div class="cockpit-detail-meta">${escapeHtml(levelLabel)} · ${escapeHtml(surveyLabel())}</div><div class="cockpit-detail-grid"><div><span>Cakupan pekerja</span><b>${escapeHtml(scopeLabel())}</b></div><div><span>Status</span><b>${escapeHtml(state.green==="all"?"Semua status":labels[state.green])}</b></div><div><span>${escapeHtml(metricLabel(state.mapMetric))}</span><b>${escapeHtml(indicatorValue)}</b></div><div><span>Estimasi populasi</span><b>${escapeHtml(population)}</b></div><div><span>Observasi sampel</span><b>${escapeHtml(sample)}</b></div><div><span>Reliabilitas</span><b>${escapeHtml(m?reliabilityLabel(m,state.mapMetric):"Tidak tersedia")}</b></div></div><p class="cockpit-detail-note">Angka mengikuti wilayah dan seluruh filter aktif. Estimasi n&lt;30 tetap ditampilkan sebagai indikatif; warna kosong hanya berarti data tidak tersedia.</p>`;
}
function renderCockpitFacilityDetail(facility){const target=el("cockpit-detail-content");if(!target)return;target.innerHTML=`<div class="cockpit-detail-kicker">DETAIL ${escapeHtml(facilityGroupLabel(facility.facility_group).toUpperCase())}</div>${facilityPopupHtml(facility)}`;}
function renderBreakdowns(geo){
  const statuses=["green","potential","non_green"],rows=statuses.map(s=>({status:s,data:metricFor(geo,s)}));
  const complete=rows.every(r=>!r.data||(r.data.weighted_workers!=null&&r.data.reliability!=="suppressed"));
  const total=complete?rows.reduce((a,r)=>a+(r.data?.weighted_workers||0),0):null;
  const shares=total>0?reconciledCompositionShares(rows,total):rows.map(()=>null),all=metricFor(geo,"all"),unknown=metricFor(geo,"unknown"),coverage=total!=null&&all?.weighted_workers>0?total/all.weighted_workers:null;
  const maxWage=Math.max(...rows.map(r=>r.data?.median_monthly_wage||0),1);
  el("green-breakdown").innerHTML=rows.map((r,index)=>{const v=r.data?.weighted_workers,share=shares[index];return `<div class="bar-row"><div class="bar-label"><b>${statusLabels[r.status]}</b><span>${v==null?"Data tidak tersedia":fmt.format(v)}${share==null?" · pangsa tidak tersedia":` · ${pct.format(share)}`}</span></div><div class="bar-track"><div class="bar-fill ${r.status}" style="width:${share==null?0:share*100}%"></div></div></div>`;}).join("");
  el("green-coverage-note").textContent=coverage==null?"Komposisi tidak dihitung karena penyebut tidak lengkap atau sampel dibatasi. Nilai kosong bukan nol.":`${state.year==="delta"?"Komposisi panel ini memakai snapshot 2024. ":""}Cakupan klasifikasi ${pct.format(coverage)}. TNI/Polri dikeluarkan dari penyebut tiga status; jumlahnya ${unknown?.weighted_workers!=null?fmt.format(unknown.weighted_workers):unknown?"tidak ditampilkan karena sampel kecil":"tidak teramati dalam sampel"}.`;
  el("wage-breakdown").innerHTML=rows.map(r=>{const v=r.data?.median_monthly_wage,ok=v!=null&&v>0;return `<div class="bar-row"><div class="bar-label"><b>${statusLabels[r.status]}</b><span>${ok?money.format(v):"n.a."}</span></div><div class="bar-track"><div class="bar-fill ${r.status}" style="width:${ok?v/maxWage*100:0}%"></div></div></div>`;}).join("");
}
function reconciledCompositionShares(rows,total){if(!total)return rows.map(()=>0);const raw=rows.map(r=>(r.data?.weighted_workers||0)/total*1000),tenths=raw.map(Math.floor),remaining=1000-tenths.reduce((a,b)=>a+b,0),order=raw.map((value,index)=>({index,remainder:value-Math.floor(value)})).sort((a,b)=>b.remainder-a.remainder);for(let i=0;i<remaining;i++)tenths[order[i%order.length].index]++;return tenths.map(value=>value/1000);}
function renderWorkforceProfiles(geo){
  const group=state.profileIndex.get(profileKey(geo.level,String(geo.code),state.scope,state.green,state.gender));
  const activeLabel=`${geo.name} · ${scopeLabel()} · ${labels[state.green]}${state.gender!=="all"?` · ${labels[state.gender]}`:""}`;
  el("workforce-profile-title").textContent=`Apa yang mendominasi pada pekerja terpilih di ${geo.name}?`;
  el("workforce-profile-note").textContent=`Cakupan: ${activeLabel}. ${state.year==="delta"?"Profil karakteristik memakai snapshot 2024; delta dipakai pada KPI dan peta. ":""}Estimasi populasi adalah jumlah bobot Sakernas mentah; n menunjukkan observasi sampel. Estimasi dengan n<30 tetap ditampilkan sebagai indikatif.`;
  el("profile-focus-green").hidden=state.green==="green";
  const renderDimension=(dimension,targetId,dimensionIndex,limit)=>{
    const selected=(group?.[dimensionIndex]||[]).slice(0,limit);
    el(targetId).innerHTML=selected.length?selected.map(row=>{const[itemCode,sampleN,weightedWorkers,share]=row,reliable=sampleN>=30,sample=`n sampel = ${fmt.format(sampleN)}${reliable?"":" · indikatif"}`,code=dimension==="education"?"":`${itemCode} · `,itemName=state.profileLabels[dimension]?.[itemCode]||"Label tidak tersedia";return`<div class="diagnostic-row ${reliable?"":"low-sample"}"><div class="diagnostic-copy"><b>${escapeHtml(code+itemName)}</b><span>${escapeHtml(sample)}</span></div><div class="diagnostic-meter"><i style="width:${Math.max(0,Math.min(100,Number(share||0)*100))}%"></i></div><strong><span>≈ ${fmt.format(weightedWorkers)} pekerja</span><small>${pct.format(share)} populasi terpilih</small></strong></div>`;}).join(""):'<div class="empty">Tidak ada data untuk kombinasi filter ini.</div>';
  };
  renderDimension("kbji","kbji-profile",7,7);
  renderDimension("kbli","kbli-profile",8,7);
  renderDimension("education","education-profile",9,4);
  if(group){const educationShare=(group[9]||[]).reduce((sum,row)=>sum+Number(row[3]||0),0),missing=Math.max(0,1-educationShare);el("workforce-profile-note").textContent+=missing>.00001?` Pendidikan tidak tercatat mencakup ${pct.format(missing)} dari denominator.`:" Seluruh pekerja dalam cakupan memiliki kategori pendidikan.";}
}
function renderMap(){
  if(!state.leafletMap)return;
  const atNational=state.province==="all";el("map-back-national").hidden=atNational;el("map-back-national-map").hidden=atNational;
  const nationalView=state.province==="all",level=nationalView?state.mapGeoLevel:"district",features=level==="province"?state.adm1.features:(nationalView?state.adm2.features:state.adm2.features.filter(f=>String(f.properties.province_code)===String(state.province))),values=mapMetricValues(state.mapMetric,level,nationalView),symbolMetricValues=state.symbolMetric==="none"?new Map():mapMetricValues(state.symbolMetric,level,nationalView);
  el("map-geography-level").disabled=!nationalView;el("map-geography-level").value=level;
  const valid=[...values.values()].filter(d=>metricIsDisplayable(d,state.mapMetric)).map(d=>Number(d[state.mapMetric])),baseRange=robustColorRange(valid),deltaMode=state.year==="delta",deltaFloor=state.mapMetric.endsWith("share")?.001:1,maxAbs=deltaMode?Math.max(Math.abs(baseRange[0]),Math.abs(baseRange[1]),deltaFloor):null,colorMin=deltaMode?-maxAbs:baseRange[0],colorMax=deltaMode?maxAbs:baseRange[1],symbolValues=state.symbolMetric==="none"?[]:[...symbolMetricValues.values()].filter(d=>metricIsDisplayable(d,state.symbolMetric)).map(d=>Number(d[state.symbolMetric])),symbolFloor=state.symbolMetric.endsWith("share")?.001:1,symbolAbs=deltaMode&&symbolValues.length?Math.max(...symbolValues.map(Math.abs),symbolFloor):null,symbolMin=symbolValues.length?(deltaMode?-symbolAbs:Math.min(...symbolValues)):0,symbolMax=symbolValues.length?(deltaMode?symbolAbs:Math.max(...symbolValues)):1;const geographyLabel=level==="province"?"provinsi":(nationalView?"kabupaten/kota di Indonesia":`kabupaten/kota di ${el("province-filter").selectedOptions[0].text}`),facilityLayerTitle=selectedFacilityLayerKeys().length&&state.province==="32"?` + ${facilityOverlaySummary().toLowerCase()}`:"";el("map-title").textContent=`${deltaMode?"Delta ":""}${metricLabel(state.mapMetric)}${state.symbolMetric!=="none"?` + simbol ${metricLabel(state.symbolMetric).toLowerCase()}`:""}${facilityLayerTitle} per ${geographyLabel}`;
  if(state.boundaryLayer)state.boundaryLayer.remove();
  if(state.provinceOutlineLayer)state.provinceOutlineLayer.remove();
  if(state.symbolLayer)state.symbolLayer.remove();
  if(state.labelLayer)state.labelLayer.remove();
  if(state.trainingFacilityLayer)state.trainingFacilityLayer.remove();
  state.boundaryLayer=L.geoJSON({type:"FeatureCollection",features},{
    renderer:state.svgRenderer,style:feature=>{const code=String(feature.properties[level==="province"?"province_code":"district_code"]),m=values.get(code),selected=level==="district"&&state.district===code;return{color:selected?"#003a5d":"#ffffff",weight:selected?2.5:(level==="province"?1.2:.6),opacity:1,dashArray:null,lineCap:"round",lineJoin:"round",fillColor:metricIsDisplayable(m,state.mapMetric)?colorFor(m,colorMin,colorMax):"url(#arsir-tanpa-data)",fillOpacity:metricIsDisplayable(m,state.mapMetric)?.9:1};},
    onEachFeature:(feature,layer)=>{const code=String(feature.properties[level==="province"?"province_code":"district_code"]),m=values.get(code),sm=symbolMetricValues.get(code),name=feature.properties[level==="province"?"province_name_map":"district_name_map"],value=metricIsDisplayable(m,state.mapMetric)?formatMetric(m[state.mapMetric],state.mapMetric,Boolean(m._delta)):"Data tidak tersedia",symbolLine=state.symbolMetric!=="none"?`<br>${metricLabel(state.symbolMetric)}: ${metricIsDisplayable(sm,state.symbolMetric)?formatMetric(sm[state.symbolMetric],state.symbolMetric,Boolean(sm._delta))+workerEstimateBadge(sm):"Data tidak tersedia"}`:"",n=state.mapMetric==="median_monthly_wage"?(m?.wage_sample_n||0):(m?.sample_n||0),reliability=m?reliabilityLabel(m,state.mapMetric):"Data tidak tersedia";layer.bindTooltip(`<b>${escapeHtml(level==="province"?name:districtLabel(name))}</b>${metricLabel(state.mapMetric)}: ${value}${workerEstimateBadge(m)}${symbolLine}<br><small>${deltaMode?"n minimum dua tahun":"n"}=${fmt.format(Number(n))} · ${reliability} · klik untuk drill-down</small>`,{sticky:true,direction:"top"});layer.on("click",()=>selectMapRegion(level,code,feature.properties.province_code));}
  }).addTo(state.leafletMap);
  if(level==="district"){
    const provinceFeatures=nationalView?state.adm1.features:state.adm1.features.filter(f=>String(f.properties.province_code)===String(state.province));
    state.provinceOutlineLayer=L.geoJSON({type:"FeatureCollection",features:provinceFeatures},{renderer:state.svgRenderer,interactive:false,style:{color:"#003a5d",weight:1.6,opacity:1,dashArray:null,lineCap:"round",lineJoin:"round",fill:false,fillOpacity:0}}).addTo(state.leafletMap);
  }
  renderMapLabels(level,nationalView,features);
  renderProvinceComparison(level,values,symbolMetricValues);
  if(state.symbolMetric!=="none"){
    state.symbolLayer=L.layerGroup().addTo(state.leafletMap);
    state.boundaryLayer.eachLayer(layer=>{const feature=layer.feature,code=String(feature.properties[level==="province"?"province_code":"district_code"]),m=symbolMetricValues.get(code);if(!metricIsDisplayable(m,state.symbolMetric))return;const value=Number(m[state.symbolMetric]),name=feature.properties[level==="province"?"province_name_map":"district_name_map"],radius=symbolRadius(value,state.symbolMetric,symbolMin,symbolMax),marker=L.marker(layer.getBounds().getCenter(),{icon:symbolIcon(state.symbolMetric,radius),keyboard:false}),n=state.symbolMetric==="median_monthly_wage"?m.wage_sample_n:m.sample_n;marker.bindTooltip(`<b>${escapeHtml(level==="province"?name:districtLabel(name))}</b>${metricLabel(state.symbolMetric)}: ${formatMetric(value,state.symbolMetric,Boolean(m._delta))}${workerEstimateBadge(m)}<br><small>n=${fmt.format(Number(n||0))} · ${reliabilityLabel(m,state.symbolMetric)} · warna: ${metricLabel(state.mapMetric).toLowerCase()}</small>`,{sticky:true,direction:"top"});marker.on("click",()=>selectMapRegion(level,code,feature.properties.province_code));marker.addTo(state.symbolLayer);});
  }
  renderTrainingFacilityOverlay();
  const bounds=state.boundaryLayer.getBounds();if(state.mapNeedsFit&&bounds.isValid())state.leafletMap.fitBounds(bounds,{padding:[14,14],maxZoom:nationalView?5:10,animate:false});state.mapNeedsFit=false;
  state.leafletMap.invalidateSize();
  requestAnimationFrame(refreshMapLabelVisibility);
  el("map-scale-low").textContent=valid.length?formatMetric(colorMin,state.mapMetric,deltaMode):"Rendah";el("map-scale-high").textContent=valid.length?formatMetric(colorMax,state.mapMetric,deltaMode):"Tinggi";el("dynamic-scale-note").textContent=deltaMode?"Skala divergen simetris · 2024 dikurangi 2022":valid.length>=10?"Rentang warna P10–P90 · nilai ekstrem disaturasi":"Skala minimum–maksimum";const palette=mapColorPalette(state.mapMetric,deltaMode);el("map-gradient").style.background=`linear-gradient(90deg,${palette.low},${palette.mid},${palette.high})`;window.__skalaPeta={min:colorMin,max:colorMax,metric:state.mapMetric,delta:deltaMode,palette,ada:valid.length>0};document.dispatchEvent(new Event("skala-peta"));const denominatorNote=el("map-denominator-note"),usesActiveShare=state.mapMetric==="active_group_share"||state.symbolMetric==="active_group_share";denominatorNote.hidden=!usesActiveShare;denominatorNote.textContent=usesActiveShare?`${activeGroupDenominatorNote()} ${deltaMode?"Mode delta menampilkan perubahan pangsa dalam poin persentase.":""}`:"";const symbolLegend=el("symbol-legend");symbolLegend.hidden=state.symbolMetric==="none";symbolLegend.innerHTML=state.symbolMetric==="none"?"":symbolLegendHtml(state.symbolMetric,symbolMin,symbolMax);
}
function renderTrainingFacilityOverlay(){
  const legend=el("facility-overlay-legend");
  legend.hidden=true;legend.innerHTML="";state.trainingFacilityLayer=null;
  const selected=selectedFacilityLayerKeys();
  if(!selected.length||state.province!=="32"||!state.greenTrainingFacilities)return;
  const population=(state.greenTrainingFacilities.facilities||[]).filter(row=>row.coordinate_valid&&(state.facilityOverlayType==="all"||row.provider_type===state.facilityOverlayType));
  const facilities=population.filter(row=>selected.includes(facilityLayerKey(row)));
  state.trainingFacilityLayer=L.layerGroup().addTo(state.leafletMap);
  facilities.forEach(facility=>{
    const marker=L.circleMarker([facility.latitude,facility.longitude],{...facilityPointStyle(facility),pane:facility.is_green?"fasilitas-green":"fasilitas-lain",renderer:facility.is_green?state.facilityGreenRenderer:state.facilityComparisonRenderer});
    marker.bindTooltip(escapeHtml(facility.institution_name),{direction:"top",sticky:true,offset:[0,-7]});
    marker.on("click",()=>{renderCockpitFacilityDetail(facility);activateCockpitPane("detail");});
    marker.addTo(state.trainingFacilityLayer);
  });
  const keys=[["training","Mitra pelatihan"],["smk","SMK"],["higher_ed","PT"]],statuses=[["green","Green"],["comparison","Belum teridentifikasi"]];
  const typeParts=keys.flatMap(([group,label])=>statuses.map(([status,statusLabel])=>{const key=`${group}_${status}`,count=population.filter(row=>row.facility_group===group&&(status==="green"?row.is_green:!row.is_green)).length,active=selected.includes(key);return`<span class="facility-legend-type ${active?"is-active":"is-muted"}"><i class="facility-legend-dot ${group} ${status}"></i>${label} ${statusLabel}: ${fmt.format(count)}</span>`;})).join("");
  const providerLabel=state.facilityOverlayType==="all"?"semua penyelenggara":facilityTypeLabel(state.facilityOverlayType);
  legend.innerHTML=`<span class="facility-layer-label">${escapeHtml(facilityOverlaySummary())} · ${fmt.format(facilities.length)} titik</span>${typeParts}<small>Filter penyelenggara: ${escapeHtml(providerLabel)} · warna = jenis fasilitas; solid = Green; berongga = belum teridentifikasi</small>`;
  legend.hidden=false;
}
function robustColorRange(values){if(!values.length)return[0,1];const sorted=[...values].sort((a,b)=>a-b),quantile=p=>{const i=(sorted.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);};let low=sorted.length>=10?quantile(.1):sorted[0],high=sorted.length>=10?quantile(.9):sorted[sorted.length-1];if(low===high){low=sorted[0];high=sorted[sorted.length-1];}if(low===high)high=low+1;return[low,high];}
function renderMapLabels(level,nationalView,features){
  const provinceLabels=level==="province"||nationalView,labelFeatures=provinceLabels?state.adm1.features:features,kind=provinceLabels?"province":"district";
  state.labelLayer=L.layerGroup().addTo(state.leafletMap);
  state.labelMarkers=[];
  labelFeatures.forEach(feature=>{const featureLayer=L.geoJSON(feature),bounds=featureLayer.getBounds();if(!bounds.isValid())return;const rawName=feature.properties[provinceLabels?"province_name_map":"district_name_map"],name=provinceLabels?rawName:shortDistrictLabel(rawName),width=provinceLabels?98:88,height=26,span=bounds.getNorthEast(),origin=bounds.getSouthWest(),area=Math.abs((span.lat-origin.lat)*(span.lng-origin.lng)),marker=L.marker(bounds.getCenter(),{interactive:false,keyboard:false,zIndexOffset:700,icon:L.divIcon({className:`map-place-label ${kind}`,html:`<span>${escapeHtml(name)}</span>`,iconSize:[width,height],iconAnchor:[width/2,height/2]})}).addTo(state.labelLayer);state.labelMarkers.push({marker,width,height,area});});
}
function refreshMapLabelVisibility(){
  if(!state.leafletMap||!state.labelMarkers.length)return;const occupied=[];
  [...state.labelMarkers].sort((a,b)=>b.area-a.area).forEach(item=>{const node=item.marker.getElement();if(!node)return;const point=state.leafletMap.latLngToContainerPoint(item.marker.getLatLng()),rect={left:point.x-item.width/2-3,right:point.x+item.width/2+3,top:point.y-item.height/2-2,bottom:point.y+item.height/2+2},overlap=occupied.some(other=>!(rect.right<other.left||rect.left>other.right||rect.bottom<other.top||rect.top>other.bottom));node.style.display=overlap?"none":"block";if(!overlap)occupied.push(rect);});
}
function renderProvinceComparison(level,districtValues,districtSymbolValues){
  const box=state.comparisonElement;if(!box)return;if(level!=="district"||state.province==="all"){box.hidden=true;box.innerHTML="";return;}
  const provinceName=el("province-filter").selectedOptions[0].text,provinceValues=mapMetricValues(state.mapMetric,"province",true),provinceMetric=provinceValues.get(String(state.province)),provinceValue=comparisonValue(provinceMetric,state.mapMetric),hasSymbol=state.symbolMetric!=="none",provinceSymbolValues=hasSymbol?mapMetricValues(state.symbolMetric,"province",true):new Map(),provinceSymbol=comparisonValue(provinceSymbolValues.get(String(state.province)),state.symbolMetric),districtName=state.district!=="all"?shortDistrictLabel(el("district-filter").selectedOptions[0].text):null,districtMetric=state.district!=="all"?districtValues.get(String(state.district)):null,districtValue=comparisonValue(districtMetric,state.mapMetric),districtSymbol=hasSymbol&&state.district!=="all"?comparisonValue(districtSymbolValues.get(String(state.district)),state.symbolMetric):"—";
  const rows=[`<div class="comparison-table-row"><span>Level provinsi</span><b>${escapeHtml(provinceValue)}</b>${hasSymbol?`<b>${escapeHtml(provinceSymbol)}</b>`:""}</div>`];
  if(districtName)rows.push(`<div class="comparison-table-row"><span>${escapeHtml(districtName)}</span><b>${escapeHtml(districtValue)}</b>${hasSymbol?`<b>${escapeHtml(districtSymbol)}</b>`:""}</div>`);
  box.classList.toggle("dual",hasSymbol);box.hidden=false;box.innerHTML=`<p class="comparison-kicker">PEMBANDING PROVINSI</p><strong>${escapeHtml(provinceName)}</strong><div class="comparison-table ${hasSymbol?"has-symbol":""}"><div class="comparison-table-head"><span>Wilayah</span><span>Warna<br><small>${escapeHtml(compactMetricLabel(state.mapMetric))}</small></span>${hasSymbol?`<span>Simbol<br><small>${escapeHtml(compactMetricLabel(state.symbolMetric))}</small></span>`:""}</div>${rows.join("")}</div><small class="comparison-note">${districtName?"Indikator dan filter sama.":"Klik kabupaten/kota untuk membandingkan."}</small>`;
}
function comparisonValue(metric,indicator){return metricIsDisplayable(metric,indicator)?formatMetric(metric[indicator],indicator,Boolean(metric._delta)):"Data tidak tersedia";}
function compactMetricLabel(metric){return{weighted_workers:"Jumlah pekerja",median_monthly_wage:"Median upah",formal_share:"Pekerja formal",training_cert_share:"Pelatihan bersertifikat",full_time_share:"Pekerja full-time",green_job_share:"% green · terklasifikasi",potential_green_job_share:"% potential green · terklasifikasi",non_green_job_share:"% non-green · terklasifikasi",active_group_share:"% kelompok aktif"}[metric]||metricLabel(metric);}
function metricLabel(metric){
  const greenLabel={green_job_share:"green job",potential_green_job_share:"potential green job",non_green_job_share:"non-green job"}[metric];
  if(greenLabel){const population=state.scope==="all_workers"?"pekerja":`pekerja sektor ${scopeLabel()}`;return `Persentase ${greenLabel} dari ${population} terklasifikasi`;}
  if(metric==="active_group_share")return"Persentase kelompok pekerja aktif";
  return{weighted_workers:"Total pekerja",median_monthly_wage:"Median upah bulanan",formal_share:"Proporsi pekerja formal",training_cert_share:"Pelatihan bersertifikat (1 tahun terakhir)",full_time_share:"Proporsi pekerja full-time"}[metric];
}
function metricIsDisplayable(m,metric){return Boolean(m)&&m[metric]!=null&&!Number.isNaN(Number(m[metric]));}
function reliabilityLabel(m,metric){const value=metric==="median_monthly_wage"?m.wage_reliability:m.reliability;return{strong:"sampel kuat",moderate:"sampel moderat",caution:"baca dengan kehati-hatian",suppressed:"sampel <30 · indikatif"}[value]||"status sampel tidak tersedia";}
function symbolRadius(value,metric,min,max){const normalized=max===min?.5:Math.max(0,Math.min(1,(value-min)/(max-min)));return 4+Math.sqrt(normalized)*11;}
function symbolSpec(metric){return{shape:"circle",fill:"#cc9e42",stroke:"#ffffff"};return{
  weighted_workers:{shape:"circle",fill:"#173f55",stroke:"#ffffff"},
  median_monthly_wage:{shape:"diamond",fill:"#8b5b9f",stroke:"#ffffff"},
  formal_share:{shape:"triangle",fill:"#e2a92f",stroke:"#684b12"},
  training_cert_share:{shape:"star",fill:"#d96855",stroke:"#6f2f25"},
  full_time_share:{shape:"cross",fill:"#4d7e98",stroke:"#ffffff"},
  green_job_share:{shape:"hexagon",fill:"#2e8b57",stroke:"#ffffff"},
  potential_green_job_share:{shape:"diamond",fill:"#e2a92f",stroke:"#684b12"},
  non_green_job_share:{shape:"square",fill:"#78868e",stroke:"#ffffff"},
  active_group_share:{shape:"triangleDown",fill:"#a75b36",stroke:"#ffffff"}
}[metric];}
function symbolSvg(metric){const s=symbolSpec(metric),shape={circle:'<circle cx="50" cy="50" r="40"/>',diamond:'<polygon points="50,5 95,50 50,95 5,50"/>',triangle:'<polygon points="50,5 96,91 4,91"/>',star:'<polygon points="50,3 61,36 96,36 68,56 79,90 50,70 21,90 32,56 4,36 39,36"/>',hexagon:'<polygon points="25,7 75,7 97,50 75,93 25,93 3,50"/>',square:'<rect x="10" y="10" width="80" height="80" rx="5"/>',triangleDown:'<polygon points="4,9 96,9 50,95"/>',cross:'<path d="M35 5h30v30h30v30H65v30H35V65H5V35h30z"/>'}[s.shape];return`<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${s.fill}" stroke="${s.stroke}" stroke-width="7" stroke-linejoin="round">${shape}</g></svg>`;}
function symbolLegendHtml(metric,min,max){const delta=state.year==="delta";return`<span class="symbol-legend-heading"><span class="symbol-size-example heading">${symbolSvg(metric)}</span><b>${escapeHtml(metricLabel(metric))}</b></span><span class="symbol-legend-range"><span class="symbol-size-example small">${symbolSvg(metric)}</span><span>${escapeHtml(formatMetric(min,metric,delta))}</span><span class="symbol-size-arrow">–</span><span class="symbol-size-example large">${symbolSvg(metric)}</span><span>${escapeHtml(formatMetric(max,metric,delta))}</span></span>`;}
function symbolIcon(metric,radius){const size=Math.max(14,Math.round(radius*2));return L.divIcon({className:"map-symbol-marker",html:symbolSvg(metric),iconSize:[size,size],iconAnchor:[size/2,size/2]});}
function formatMetric(v,metric=state.mapMetric,delta=false){if(v==null||Number.isNaN(Number(v)))return"n.a.";const value=Number(v),sign=delta&&value>0?"+":"";if(metric==="median_monthly_wage")return`${sign}${money.format(value)}`;if(metric.endsWith("share"))return delta?`${sign}${new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(value*100)} p.p.`:pct.format(value);return`${sign}${fmt.format(Math.round(value))}`;}
function mapColorPalette(metric,delta=false){return delta?{low:"#c6a37d",mid:"#f5f5f3",high:"#7296b2"}:{low:"#edf3f8",mid:"#b5cadb",high:"#6689a6"};}
function metricPalette(metric,delta=false){if(delta)return{low:"#a34a3a",mid:"#f5f2ea",high:"#087d75"};return{
  weighted_workers:{low:"#ccebe7",mid:"#34a49d",high:"#073c50"},
  median_monthly_wage:{low:"#f7e9bd",mid:"#d39b3a",high:"#713f2b"},
  formal_share:{low:"#dce8f4",mid:"#668db2",high:"#173f6b"},
  training_cert_share:{low:"#f8ded8",mid:"#dd7965",high:"#8d3028"},
  full_time_share:{low:"#e2edf2",mid:"#6595aa",high:"#214f65"},
  green_job_share:{low:"#e0f1e7",mid:"#65a97c",high:"#155936"},
  potential_green_job_share:{low:"#fff1c7",mid:"#dfad3b",high:"#76530d"},
  non_green_job_share:{low:"#edf0f1",mid:"#9ba8ae",high:"#46555d"},
  active_group_share:{low:"#faeee8",mid:"#c87446",high:"#4d1e0c"}
}[metric];}
function hexToRgb(hex){const h=hex.replace("#","");return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
function mixRgb(a,b,t){return`rgb(${a.map((x,i)=>Math.round(x+(b[i]-x)*t)).join(",")})`;}
function colorFor(m,min,max){return colorForMetric(m,state.mapMetric,min,max);}
function colorForMetric(m,metric,min,max){if(!metricIsDisplayable(m,metric))return"#d7dadd";const v=Number(m[metric]),delta=Boolean(m._delta);let t=max===min?.75:Math.max(0,Math.min(1,(v-min)/(max-min)));if(metric==="weighted_workers"&&!delta)t=Math.sqrt(t);t=Math.min(4,Math.floor(t*5))/4;const palette=mapColorPalette(metric,delta),low=hexToRgb(palette.low),mid=hexToRgb(palette.mid),high=hexToRgb(palette.high);return t<=.5?mixRgb(low,mid,t*2):mixRgb(mid,high,(t-.5)*2);}
function classifiedWorkerTotalFrom(rows,level,code,scope=state.scope,gender=state.gender){
  const group=["green","potential","non_green"].map(status=>metricRowFrom(rows,level,code,scope,status,gender));
  // Baris yang ada tetapi dibatasi tidak boleh diperlakukan sebagai nol.
  // Baris yang tidak ada berarti tidak ada responden pada sel sumber ini.
  if(group.some(r=>r&&(r.weighted_workers==null||r.reliability==="suppressed")))return null;
  const total=group.reduce((sum,r)=>sum+(r?Number(r.weighted_workers):0),0);
  return total>0?total:null;
}
function mapMetricValuesSnapshot(metric,level,provinceMode,provinceCode,year){
  const rows=state.metricsByYear[year]||[],inGeography=d=>d.geo_level===level&&(provinceMode||String(d.province_code)===String(provinceCode));
  const spec=derivedMapMetrics[metric];
  if(!spec){const values=new Map();rows.filter(d=>inGeography(d)&&d.worker_scope===state.scope&&d.green_status===state.green&&d.gender_label===state.gender).forEach(d=>values.set(String(d.geo_code),metric==="weighted_workers"?workerRowForDisplay(d):d));return values;}
  if(spec.contextual){
    const values=new Map(),numerators=rows.filter(d=>inGeography(d)&&d.worker_scope===state.scope&&d.green_status===state.green&&d.gender_label===state.gender);
    numerators.forEach(numerator=>{const code=String(numerator.geo_code);let denominator=0;if(["green","potential","non_green"].includes(state.green))denominator=classifiedWorkerTotalFrom(rows,level,code,state.scope,state.gender);else if(state.green==="unknown")denominator=metricRowFrom(rows,level,code,state.scope,"all",state.gender)?.weighted_workers||0;else if(state.scope!=="all_workers")denominator=metricRowFrom(rows,level,code,"all_workers","all",state.gender)?.weighted_workers||0;else if(state.gender!=="all")denominator=metricRowFrom(rows,level,code,"all_workers","all","all")?.weighted_workers||0;else denominator=numerator.weighted_workers;values.set(code,{...numerator,[metric]:numerator.weighted_workers!=null&&numerator.reliability!=="suppressed"&&denominator>0?numerator.weighted_workers/denominator:null});});
    return values;
  }
  const denominatorScope=spec.followActiveScope?state.scope:"all_workers",numeratorScope=spec.followActiveScope?state.scope:spec.workerScope,numeratorStatus=spec.greenStatus;
  const denominators=new Map(rows.filter(d=>inGeography(d)&&d.worker_scope===denominatorScope&&d.green_status==="all"&&d.gender_label===state.gender).map(d=>[String(d.geo_code),d]));
  const numerators=new Map(rows.filter(d=>inGeography(d)&&d.worker_scope===numeratorScope&&d.green_status===numeratorStatus&&d.gender_label===state.gender).map(d=>[String(d.geo_code),d]));
  const values=new Map();
  denominators.forEach((denominator,code)=>{const numerator=numerators.get(code),classifiedDenominator=classifiedWorkerTotalFrom(rows,level,code,denominatorScope,state.gender),share=numerator&&numerator.weighted_workers!=null&&numerator.reliability!=="suppressed"&&classifiedDenominator>0?numerator.weighted_workers/classifiedDenominator:null;values.set(code,{...denominator,[metric]:share,sample_n:numerator?.sample_n||0,reliability:numerator?.reliability||"suppressed"});});
  return values;
}
function mapMetricValues(metric,level,provinceMode,provinceCode=state.province){
  const current=mapMetricValuesSnapshot(metric,level,provinceMode,provinceCode,state.year==="delta"?"2024":state.year);if(state.year!=="delta")return current;
  const baseline=mapMetricValuesSnapshot(metric,level,provinceMode,provinceCode,"2022"),values=new Map();current.forEach((row,code)=>{const old=baseline.get(code);if(!old||row[metric]==null||old[metric]==null)return;values.set(code,{...row,_workers_indicative:Boolean(row._workers_indicative||old._workers_indicative),_delta:true,[metric]:Number(row[metric])-Number(old[metric]),sample_n:Math.min(Number(row.sample_n||0),Number(old.sample_n||0)),wage_sample_n:Math.min(Number(row.wage_sample_n||0),Number(old.wage_sample_n||0)),reliability:worseReliability(row.reliability,old.reliability),wage_reliability:worseReliability(row.wage_reliability,old.wage_reliability)});});return values;
}
function currentMapDataset(metric=state.mapMetric){
  const nationalView=state.province==="all",level=nationalView?state.mapGeoLevel:"district",values=mapMetricValues(metric,level,nationalView),rows=[];
  values.forEach((data,code)=>{const name=data.geo_name||data[level==="province"?"province_name":"district_name"]||code;rows.push({code:String(code),name:level==="district"?districtLabel(name):name,provinceCode:data.province_code?String(data.province_code):String(code),level,data});});
  return{nationalView,level,values,rows};
}
function renderRanking(){
  const context=currentMapDataset(),ranked=context.rows.filter(r=>metricIsDisplayable(r.data,state.mapMetric)).sort((a,b)=>Number(b.data[state.mapMetric])-Number(a.data[state.mapMetric])),renderRows=(rows,start=1)=>rows.map((r,i)=>`<button class="ranking-item" type="button" data-level="${r.level}" data-code="${escapeHtml(r.code)}" data-province="${escapeHtml(r.provinceCode)}"><span class="rank">${start+i}</span><span class="region">${escapeHtml(r.name)}</span><span class="value">${escapeHtml(formatMetric(r.data[state.mapMetric],state.mapMetric,Boolean(r.data._delta)))}${workerEstimateBadge(r.data)}</span></button>`).join("");
  el("ranking-title").textContent=`${metricLabel(state.mapMetric)} per ${context.level==="province"?"provinsi":"kabupaten/kota"}`;
  el("ranking-high").innerHTML=renderRows(ranked.slice(0,10));
  const low=[...ranked].reverse().slice(0,10);el("ranking-low").innerHTML=renderRows(low,1);
}
function handleRankingClick(event){const button=event.target.closest(".ranking-item");if(button)selectMapRegion(button.dataset.level,button.dataset.code,button.dataset.province);}
function metricRow(level,code,scope=state.scope,status=state.green,gender=state.gender){return metricRowFrom(state.metrics,level,code,scope,status,gender);}
function shareFor(level,code,numeratorScope,numeratorStatus,denominatorScope,denominatorStatus){const numerator=metricRow(level,code,numeratorScope,numeratorStatus),denominator=metricRow(level,code,denominatorScope,denominatorStatus);return numerator&&denominator&&numerator.reliability!=="suppressed"&&denominator.weighted_workers>0?numerator.weighted_workers/denominator.weighted_workers:null;}
function classifiedWorkerTotal(level,code,scope=state.scope,gender=state.gender){return classifiedWorkerTotalFrom(state.metrics,level,code,scope,gender);}
function classifiedStatusShare(level,code,scope,status,gender=state.gender){const numerator=metricRow(level,code,scope,status,gender),denominator=classifiedWorkerTotal(level,code,scope,gender);return numerator&&numerator.reliability!=="suppressed"&&denominator>0?numerator.weighted_workers/denominator:null;}
function activeGroupDenominatorNote(){
  const gender=state.gender==="all"?"semua gender":labels[state.gender];
  if(["green","potential","non_green"].includes(state.green))return`Pembagi: seluruh pekerja berstatus terklasifikasi (Green + potential Green + non-Green) dalam ${scopeLabel()} dan ${gender} pada wilayah yang sama.`;
  if(state.green==="unknown")return`Pembagi: seluruh pekerja dalam ${scopeLabel()} dan ${gender} pada wilayah yang sama, termasuk TNI/Polri.`;
  if(state.scope!=="all_workers")return`Pembagi: seluruh pekerja semua sektor dengan ${gender} pada wilayah yang sama.`;
  if(state.gender!=="all")return"Pembagi: seluruh pekerja semua gender pada wilayah yang sama.";
  return"Pembagi sama dengan kelompok aktif; nilainya 100%. Pilih sektor, KBLI, status, atau gender untuk komposisi yang informatif.";
}
function comparisonCandidates(){const context=currentMapDataset(),byCode=new Map();context.rows.forEach(r=>byCode.set(r.code,r));return{context,rows:[...byCode.values()].sort((a,b)=>a.name.localeCompare(b.name,"id"))};}
function renderComparisonPanel(){
  const {context,rows}=comparisonCandidates(),validCodes=new Set(rows.map(r=>r.code)),active=activeGeo(),preferred=active.level===context.level?String(active.code):"",ranked=[...context.rows].filter(r=>metricIsDisplayable(r.data,state.mapMetric)).sort((a,b)=>Number(b.data[state.mapMetric])-Number(a.data[state.mapMetric])).map(r=>r.code);
  state.compareCodes=state.compareCodes.map(code=>validCodes.has(code)?code:"");if(preferred&&!state.compareCodes.includes(preferred))state.compareCodes[0]=preferred;for(let i=0;i<3;i++){if(!state.compareCodes[i])state.compareCodes[i]=ranked.find(code=>!state.compareCodes.includes(code))||"";}
  const options='<option value="">Pilih wilayah</option>'+rows.map(r=>`<option value="${escapeHtml(r.code)}">${escapeHtml(r.name)}</option>`).join("");["compare-1","compare-2","compare-3"].forEach((id,i)=>{const select=el(id);select.innerHTML=options;select.value=state.compareCodes[i];});
  const selected=state.compareCodes.map(code=>rows.find(r=>r.code===code)).filter(Boolean);el("comparison-title").textContent=`Bandingkan ${context.level==="province"?"provinsi":"kabupaten/kota"}`;if(!selected.length){el("comparison-table").innerHTML='<div class="empty">Pilih wilayah untuk dibandingkan.</div>';return;}
  const rowFor=r=>state.year==="delta"?deltaMetricRow(context.level,r.code):metricRow(context.level,r.code),activeShares=mapMetricValues("active_group_share",context.level,context.nationalView);
  const configs=[
    ["Estimasi pekerja",(r)=>displayMetric(rowFor(r),"weighted_workers")],
    ["Median upah",(r)=>displayMetric(rowFor(r),"median_monthly_wage")],
    ["Pekerja formal",(r)=>displayMetric(rowFor(r),"formal_share")],
    ["Pelatihan bersertifikat",(r)=>displayMetric(rowFor(r),"training_cert_share")],
    ["Pekerja full-time",(r)=>displayMetric(rowFor(r),"full_time_share")],
    ["Persentase kelompok aktif",(r)=>{const row=activeShares.get(String(r.code));return row?formatMetric(row.active_group_share,"active_group_share",Boolean(row._delta)):"Data tidak memadai";}]
  ];
  el("comparison-table").innerHTML=`<table class="comparison-matrix"><thead><tr><th>Indikator</th>${selected.map(r=>`<th>${escapeHtml(r.name)}</th>`).join("")}</tr></thead><tbody>${configs.map(([label,getValue])=>`<tr><td>${escapeHtml(label)}</td>${selected.map(r=>`<td>${escapeHtml(getValue(r))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function displayMetric(row,metric){if(!metricIsDisplayable(row,metric))return"Data tidak tersedia";return formatMetric(row[metric],metric,Boolean(row._delta));}
function displayShare(value){return value==null?"Data tidak memadai":pct.format(value);}
function renderRegionProfile(){
  const geo=activeGeo(),current=displayMetricFor(geo),benchmarkGeo=geo.level==="district"?{level:"province",code:state.province,name:el("province-filter").selectedOptions[0].text}:geo.level==="province"?{level:"national",code:"IDN",name:"Indonesia"}:null,benchmark=benchmarkGeo?displayMetricFor(benchmarkGeo):null,activeShareRow=mapMetricValues("active_group_share",geo.level,geo.level!=="district",geo.level==="district"?state.province:"all").get(String(geo.code));
  el("profile-title").textContent=`${state.year==="delta"?"Delta profil":"Profil"} ${geo.name}`;el("profile-benchmark").textContent=state.year==="delta"?"2024 dikurangi 2022":benchmarkGeo?`Benchmark: ${benchmarkGeo.name}`:"Baseline nasional";
  const stats=[
    ["Estimasi pekerja",current?.weighted_workers,"weighted_workers"],
    ["Median upah",current?.median_monthly_wage,"median_monthly_wage"],
    ["Pekerja formal",current?.formal_share,"formal_share"],
    ["Pelatihan bersertifikat",current?.training_cert_share,"training_cert_share"],
    ["Persentase kelompok aktif",activeShareRow?.active_group_share,"active_group_share"]
  ];
  el("profile-summary").innerHTML=stats.map(([label,value,metric])=>{const formatted=value==null?"Data tidak memadai":formatMetric(value,metric,Boolean(current?._delta)),benchValue=benchmark&&metric!=="active_group_share"?profileBenchmarkValue(benchmarkGeo,metric):null,gap=state.year!=="delta"&&benchmarkGeo&&value!=null&&benchValue!=null?formatGap(value,benchValue,metric):"";return`<div class="profile-stat"><span>${escapeHtml(label)}</span><b>${escapeHtml(formatted)}</b>${gap?`<small class="${gap.startsWith("+")?"positive":"negative"}">${escapeHtml(gap)} vs ${escapeHtml(benchmarkGeo.name)}</small>`:""}</div>`;}).join("");
  const sectorScopes=["agriculture","mining","manufacturing","trade","services"],denominator=metricRow(geo.level,geo.code,"all_workers",state.green),sectorRows=sectorScopes.map(scope=>{const row=metricRow(geo.level,geo.code,scope,state.green),share=row&&denominator&&denominator.weighted_workers>0?row.weighted_workers/denominator.weighted_workers:null;return{scope,share};}),max=Math.max(...sectorRows.map(r=>r.share||0),1e-9);
  el("sector-profile").innerHTML=sectorRows.map(r=>`<div class="sector-row"><span>${escapeHtml(scopeLabel(r.scope))}</span><div class="sector-track"><div class="sector-fill" style="width:${r.share==null?0:r.share/max*100}%"></div></div><b>${r.share==null?"n.a.":pct.format(r.share)}</b></div>`).join("");
}
function profileBenchmarkValue(geo,metric){if(metric==="green_job_share")return classifiedStatusShare(geo.level,geo.code,state.scope,"green");const row=metricFor(geo);return row?row[metric]:null;}
function formatGap(value,benchmark,metric){if(metric.endsWith("share"))return`${value-benchmark>=0?"+":""}${new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format((value-benchmark)*100)} poin persentase`;if(!benchmark)return"";return`${value/benchmark-1>=0?"+":""}${pct.format(value/benchmark-1)}`;}
function renderTransitionScatter(){
  const level=state.province==="all"?"province":"district",provinceMode=state.province==="all",baseRows=state.metrics.filter(d=>d.geo_level===level&&(provinceMode||String(d.province_code)===String(state.province))&&d.worker_scope==="all_workers"&&d.green_status==="all"&&d.gender_label===state.gender),points=[];
  baseRows.forEach(base=>{const code=String(base.geo_code),mining=metricRow(level,code,"mining","all"),potential=metricRow(level,code,"all_workers","potential"),classified=classifiedWorkerTotal(level,code,"all_workers");if(!potential||base.reliability==="suppressed"||potential.reliability==="suppressed"||!base.weighted_workers||!classified)return;points.push({code,provinceCode:String(base.province_code||code),name:level==="district"?districtLabel(base.geo_name):base.geo_name,x:(mining?.weighted_workers||0)/base.weighted_workers,y:potential.weighted_workers/classified,size:base.weighted_workers,wage:base.median_monthly_wage||0,caution:!mining||mining.reliability==="suppressed"});});
  el("scatter-title").textContent=`Ketergantungan pertambangan dan potential green job · ${level==="province"?"provinsi":"kabupaten/kota"}${state.year==="delta"?" · snapshot 2024":""}`;if(!points.length){el("transition-scatter").innerHTML='<div class="scatter-empty">Data tidak memadai untuk scatter plot.</div>';return;}
  const width=680,height=350,margin={left:58,right:18,top:18,bottom:48},xMax=Math.max(...points.map(d=>d.x),.01),yMin=Math.max(0,Math.min(...points.map(d=>d.y))-.04),yMax=Math.min(1,Math.max(...points.map(d=>d.y))+.04),sizeMin=Math.min(...points.map(d=>d.size)),sizeMax=Math.max(...points.map(d=>d.size)),wages=points.map(d=>d.wage).filter(Boolean),wageMin=Math.min(...wages),wageMax=Math.max(...wages),sx=v=>margin.left+(v/xMax)*(width-margin.left-margin.right),sy=v=>height-margin.bottom-((v-yMin)/(yMax-yMin||1))*(height-margin.top-margin.bottom),sr=v=>4+Math.sqrt((v-sizeMin)/(sizeMax-sizeMin||1))*11,color=v=>{const palette=metricPalette("median_monthly_wage"),t=Math.max(0,Math.min(1,(v-wageMin)/(wageMax-wageMin||1)));return mixRgb(hexToRgb(palette.low),hexToRgb(palette.high),t);},active=activeGeo();
  const xTicks=[0,.25,.5,.75,1].map(t=>t*xMax),yTicks=[0,.25,.5,.75,1].map(t=>yMin+t*(yMax-yMin));
  el("transition-scatter").innerHTML=`<svg viewBox="0 0 ${width} ${height}" aria-labelledby="scatter-access-title"><title id="scatter-access-title">Ketergantungan pertambangan dibanding potential green job</title><rect class="scatter-frame" x="${margin.left}" y="${margin.top}" width="${width-margin.left-margin.right}" height="${height-margin.top-margin.bottom}"/>${xTicks.map(v=>`<line class="scatter-grid" x1="${sx(v)}" x2="${sx(v)}" y1="${margin.top}" y2="${height-margin.bottom}"/><text class="scatter-axis" x="${sx(v)}" y="${height-margin.bottom+17}" text-anchor="middle">${pct.format(v)}</text>`).join("")}${yTicks.map(v=>`<line class="scatter-grid" x1="${margin.left}" x2="${width-margin.right}" y1="${sy(v)}" y2="${sy(v)}"/><text class="scatter-axis" x="${margin.left-8}" y="${sy(v)+3}" text-anchor="end">${pct.format(v)}</text>`).join("")}<text class="scatter-title" x="${(margin.left+width-margin.right)/2}" y="${height-8}" text-anchor="middle">Pekerja pertambangan dari total pekerja</text><text class="scatter-title" transform="translate(13 ${(margin.top+height-margin.bottom)/2}) rotate(-90)" text-anchor="middle">Potential green dari pekerja terklasifikasi</text>${points.map(d=>`<circle class="scatter-point ${d.caution?"caution":""} ${active.level===level&&String(active.code)===d.code?"active":""}" data-level="${level}" data-code="${escapeHtml(d.code)}" data-province="${escapeHtml(d.provinceCode)}" cx="${sx(d.x)}" cy="${sy(d.y)}" r="${sr(d.size)}" fill="${color(d.wage)}"><title>${escapeHtml(d.name)} · pertambangan ${pct.format(d.x)} · potential green dari pekerja terklasifikasi ${pct.format(d.y)} · ${fmt.format(d.size)} pekerja · upah ${money.format(d.wage)}${d.caution?" · estimasi pertambangan sampel <30":""}</title></circle>`).join("")}</svg>`;
  el("transition-scatter").querySelectorAll(".scatter-point").forEach(point=>point.addEventListener("click",()=>selectMapRegion(point.dataset.level,point.dataset.code,point.dataset.province)));
}
function exportCurrentCsv(){
  const context=currentMapDataset(),symbolContext=state.symbolMetric==="none"?null:currentMapDataset(state.symbolMetric),rows=context.rows.map(r=>{const symbol=symbolContext?.values.get(r.code);return{periode:state.year==="delta"?"delta_2024_minus_2022":state.year,geo_level:r.level,geo_code:r.code,geo_name:r.name,province_code:r.provinceCode,sektor:scopeLabel(),kbli_2_digit:state.kbli==="all"?"semua":state.kbli,green_status:labels[state.green],gender:state.gender==="all"?"semua gender":labels[state.gender],warna_indikator:metricLabel(state.mapMetric),warna_satuan:state.year==="delta"?(state.mapMetric.endsWith("share")?"poin persentase":"perubahan absolut"):"level",warna_nilai:r.data[state.mapMetric],warna_indikatif:Boolean(r.data._workers_indicative),simbol_indikator:state.symbolMetric==="none"?"":metricLabel(state.symbolMetric),simbol_nilai:symbol?symbol[state.symbolMetric]:"",simbol_indikatif:Boolean(symbol?._workers_indicative),sample_n:r.data.sample_n,reliability:r.data.reliability};}),headers=Object.keys(rows[0]||{}),csv=[headers.join(","),...rows.map(row=>headers.map(h=>csvCell(row[h])).join(","))].join("\n");downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),`${exportBaseName()}-data.csv`);setExportStatus("CSV berhasil disiapkan.");
}
function csvCell(value){const text=String(value??"");return/[",\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function exportMapPng(){if(typeof html2canvas==="undefined"){setExportStatus("Ekspor PNG tidak tersedia. Periksa koneksi untuk memuat modul ekspor.");return;}setExportStatus("Menyiapkan PNG…");try{const canvas=await html2canvas(document.querySelector(".map-panel"),{useCORS:true,backgroundColor:"#ffffff",scale:2});canvas.toBlob(blob=>{if(blob)downloadBlob(blob,`${exportBaseName()}-peta.png`);setExportStatus(blob?"PNG berhasil disiapkan.":"PNG gagal dibuat.");},"image/png");}catch(error){console.error(error);setExportStatus("PNG gagal dibuat; gunakan fungsi cetak sebagai alternatif.");}}
function printSummary(){document.body.classList.add("print-mode");window.addEventListener("afterprint",()=>document.body.classList.remove("print-mode"),{once:true});window.print();}
function exportBaseName(){const geo=activeGeo(),slug=value=>String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");return`setara-${state.year}-${slug(geo.name)}-${slug(scopeLabel())}`;}
function setExportStatus(message){el("export-status").textContent=message;}
function selectMapRegion(level,code,provinceCode){const entersProvince=level==="province"||state.province==="all";if(level==="province"){state.province=code;el("province-filter").value=state.province;state.district="all";updateDistrictOptions();}else{if(state.province==="all"){state.province=String(provinceCode);el("province-filter").value=state.province;updateDistrictOptions();}state.district=code;el("district-filter").value=state.district;}state.mapNeedsFit=entersProvince;render();activateCockpitPane("detail");}
function initializeFeasibility(){
  const data=state.transitionFeasibility;if(!data)return;
  const cellFields=data.cell_schema||[],skillFields=data.skill_schema||[];
  state.feasibilityCells=new Map((data.cells||[]).map(row=>{const item=Object.fromEntries(cellFields.map((field,index)=>[field,row[index]]));return[[item.level,item.district_code,item.sector,item.status].join("|"),item];}));
  state.feasibilitySkills=new Map((data.skill_matrix||[]).map(row=>{const item=Object.fromEntries(skillFields.map((field,index)=>[field,row[index]]));return[[item.origin_sector,item.origin_status,item.target_sector,item.target_status].join("|"),item];}));
  const districts=data.districts||[];if(!districts.some(row=>String(row.district_code)===state.feasDestinationDistrict))state.feasDestinationDistrict=String(districts[0]?.district_code||"");
  el("feas-destination-district").innerHTML=districts.map(row=>`<option value="${escapeHtml(row.district_code)}">${escapeHtml(districtLabel(row.district_name))}</option>`).join("");
  const sectorOptions=Object.entries(data.sector_labels||{}).filter(([code])=>code!=="all").map(([code,label])=>`<option value="${code}">${escapeHtml(label)}</option>`).join("");
  el("feas-destination-sector").innerHTML=`<option value="all">Semua sektor</option>${sectorOptions}`;
  el("feas-destination-district").value=state.feasDestinationDistrict;el("feas-destination-sector").value=state.feasDestinationSector;el("feas-target-status").value=state.feasTargetStatus;el("feas-source-status").value=state.feasSourceStatus;
}
function feasibilityCell(level,district,sector,status){return state.feasibilityCells.get([level,String(district),String(sector),String(status)].join("|"))||null;}
function feasibilityEvidence(district,sector,status){
  const candidates=[
    ["district",district,sector,status,"Kabupaten × sektor × status","exact"],
    ["district",district,"all",status,"Kabupaten × status","fallback"],
    ["province","32",sector,status,"Jawa Barat × sektor × status","fallback"],
    ["province","32","all",status,"Jawa Barat × status","fallback"],
  ];
  const seen=new Set();
  for(const [level,code,sectorCode,statusCode,label,type] of candidates){const key=[level,code,sectorCode,statusCode].join("|");if(seen.has(key))continue;seen.add(key);const cell=feasibilityCell(level,code,sectorCode,statusCode);if(cell&&cell.median_monthly_wage!=null&&cell.wage_sample_n>=30)return{cell,label,type};}
  const indicative=feasibilityCell("district",district,sector,status)||feasibilityCell("province","32",sector,status);return indicative?{cell:indicative,label:"Sampel <30 · tidak untuk perbandingan",type:"caution"}:null;
}
function localSupplyAssessment(){
  const data=state.transitionFeasibility,district=state.feasDestinationDistrict,sector=state.feasDestinationSector,sectors=Object.keys(data.sector_labels).filter(code=>code!=="all"),green=feasibilityCell("district",district,sector,"green"),potential=feasibilityCell("district",district,sector,"potential"),aligned=feasibilityCell("district",district,sector,"green_aligned"),sectorTotal=feasibilityCell("district",district,sector,"all"),localTotal=feasibilityCell("district",district,"all","all"),candidateRows=[];
  sectors.forEach(sourceSector=>{const cell=feasibilityCell("district",district,sourceSector,state.feasSourceStatus),skill=state.feasibilitySkills.get([sourceSector,state.feasSourceStatus,sector,state.feasTargetStatus].join("|"));if(cell&&cell.sample_n>=30&&skill?.skill_score!=null&&Number(skill.skill_score)>=.55)candidateRows.push({sourceSector,cell,skill});});
  candidateRows.sort((a,b)=>Number(b.skill.skill_score)-Number(a.skill.skill_score)||Number(b.cell.weighted_workers)-Number(a.cell.weighted_workers));
  const candidateWorkers=candidateRows.reduce((sum,row)=>sum+Number(row.cell.weighted_workers||0),0),candidateSectors=candidateRows.length,alignedSample=aligned?.sample_n||0;
  const signal=alignedSample>=100&&candidateSectors>=2?"strong":alignedSample>=30||candidateSectors>=1?"moderate":"limited";
  return{green,potential,aligned,sectorTotal,localTotal,candidateRows,candidateWorkers,candidateSectors,signal};
}
function externalWorkerSources(destinationEvidence){
  const data=state.transitionFeasibility,destinationWage=destinationEvidence?.cell?.median_monthly_wage,sectors=Object.keys(data.sector_labels).filter(code=>code!=="all"),sources=[];
  if(destinationWage==null)return sources;
  (data.districts||[]).filter(district=>String(district.district_code)!==state.feasDestinationDistrict).forEach(district=>sectors.forEach(sourceSector=>{
    const exact=feasibilityCell("district",district.district_code,sourceSector,state.feasSourceStatus);if(!exact||exact.sample_n<30)return;
    const originEvidence=feasibilityEvidence(district.district_code,sourceSector,state.feasSourceStatus),skill=state.feasibilitySkills.get([sourceSector,state.feasSourceStatus,state.feasDestinationSector,state.feasTargetStatus].join("|"));if(!originEvidence||originEvidence.cell.wage_sample_n<30||skill?.skill_score==null)return;
    const originWage=Number(originEvidence.cell.median_monthly_wage),skillScore=Number(skill.skill_score),premium=originWage>0?Number(destinationWage)/originWage-1:null,candidateWorkers=Number(exact.weighted_workers),tier=premium>0&&skillScore>=.6?"promising":premium>0?"reskill":skillScore>=.6?"incentive":"low",score=skillScore*.55+Math.max(-.5,Math.min(1,premium||0))*.3+Math.min(1,Math.log10(Math.max(1,candidateWorkers))/6)*.15;
    sources.push({districtCode:String(district.district_code),districtName:districtLabel(district.district_name),sourceSector,sourceSectorName:data.sector_labels[sourceSector],exact,originEvidence,skill,skillScore,originWage,destinationWage:Number(destinationWage),premium,candidateWorkers,tier,score});
  }));
  sources.sort((a,b)=>b.score-a.score||b.candidateWorkers-a.candidateWorkers||a.districtName.localeCompare(b.districtName,"id"));sources.forEach((source,index)=>source.index=index);return sources;
}
function renderFeasibility(){
  if(!state.transitionFeasibility||!el("feasibility-table-body"))return;
  const data=state.transitionFeasibility,destination=data.districts.find(row=>String(row.district_code)===state.feasDestinationDistrict),destinationEvidence=feasibilityEvidence(state.feasDestinationDistrict,state.feasDestinationSector,state.feasTargetStatus),local=localSupplyAssessment(),sources=externalWorkerSources(destinationEvidence),displayCount=cell=>cell&&cell.sample_n>=30?fmt.format(cell.weighted_workers):"Sampel <30",displayNote=cell=>cell?`n=${fmt.format(cell.sample_n)} · ${cell.sample_n>=30?"estimasi ditampilkan":"indikatif"}`:"Tidak ada observasi";
  el("feas-local-green").textContent=displayCount(local.green);el("feas-local-green-note").textContent=displayNote(local.green);el("feas-local-potential").textContent=displayCount(local.potential);el("feas-local-potential-note").textContent=displayNote(local.potential);el("feas-local-candidates").textContent=local.candidateWorkers?fmt.format(local.candidateWorkers):"Belum teridentifikasi";el("feas-local-candidates-note").textContent=`${fmt.format(local.candidateSectors)} sektor asal lokal · skill fit ≥55%`;
  const signalLabels={strong:"Kuat",moderate:"Moderat",limited:"Terbatas"};el("feas-local-signal").textContent=signalLabels[local.signal];el("feas-local-signal").className=`signal-${local.signal}`;el("feas-destination-wage").textContent=destinationEvidence?.cell?.wage_sample_n>=30?money.format(destinationEvidence.cell.median_monthly_wage):"Sampel <30";el("feas-destination-evidence").textContent=destinationEvidence?`${destinationEvidence.label} · n upah=${fmt.format(destinationEvidence.cell.wage_sample_n)}`:"Data tidak tersedia";
  renderLocalSupply(local,destination);
  if(state.feasSelectedSource==null||!sources[state.feasSelectedSource])state.feasSelectedSource=sources.length?0:null;
  el("feasibility-table-body").innerHTML=sources.length?sources.slice(0,60).map(source=>`<tr data-source="${source.index}" class="${state.feasSelectedSource===source.index?"active":""}"><td><b>${escapeHtml(source.districtName)}</b><small>Di luar ${escapeHtml(districtLabel(destination?.district_name))}</small></td><td><b>${escapeHtml(source.sourceSectorName)}</b><small>${escapeHtml(data.status_labels[state.feasSourceStatus])}</small></td><td>${fmt.format(source.candidateWorkers)}<small>n=${fmt.format(source.exact.sample_n)}</small></td><td>${pct.format(source.skillScore)}<small>${source.skill.source_weight_coverage!=null?`${pct.format(source.skill.source_weight_coverage)} pekerja tercakup`:""}</small></td><td class="premium ${source.premium>=0?"positive":"negative"}">${source.premium>=0?"+":""}${pct.format(source.premium)}<small>${money.format(source.originWage)} → ${money.format(source.destinationWage)}</small></td><td><span class="evidence-chip ${source.originEvidence.type}">${source.originEvidence.type==="exact"?"Langsung":"Fallback"}</span><small>${escapeHtml(source.originEvidence.label)} · n=${fmt.format(source.originEvidence.cell.wage_sample_n)}</small></td></tr>`).join(""):'<tr><td colspan="6" class="empty">Belum ada sumber eksternal dengan sampel dan upah yang memadai.</td></tr>';
  renderFeasibilityDetail(sources[state.feasSelectedSource],destinationEvidence,destination,local);
}
function renderLocalSupply(local,destination){
  const data=state.transitionFeasibility,name=districtLabel(destination?.district_name),sector=data.sector_labels[state.feasDestinationSector],total=Number(local.localTotal?.weighted_workers||0),rows=[{label:"Seluruh pekerja lokal",cell:local.localTotal},{label:`Pekerja lokal di ${sector}`,cell:local.sectorTotal},{label:"Sudah Green + potential di sektor tujuan",cell:local.aligned},{label:`Kandidat ${data.status_labels[state.feasSourceStatus].toLowerCase()} lintas sektor`,value:local.candidateWorkers,sample:null}];
  el("feas-local-title").textContent=`Basis pekerja ${sector.toLowerCase()} · ${name}`;el("feas-local-funnel").innerHTML=rows.map((row,index)=>{const value=row.value??(row.cell?.sample_n>=30?Number(row.cell.weighted_workers):null),share=value!=null&&total?value/total:null;return`<div class="funnel-row step-${index+1}"><div><span>${index+1}</span><b>${escapeHtml(row.label)}</b><small>${value==null?"Sampel <30":`${fmt.format(value)} pekerja${share!=null?` · ${pct.format(share)} dari pekerja lokal`:""}`}</small></div><i style="width:${share==null?8:Math.max(8,Math.min(100,share*100))}%"></i></div>`;}).join("");
  el("feas-local-sector-list").innerHTML=`<b>Sektor asal lokal yang relevan</b>${local.candidateRows.length?local.candidateRows.slice(0,4).map(row=>`<div><span>${escapeHtml(data.sector_labels[row.sourceSector])}</span><strong>${pct.format(row.skill.skill_score)}</strong><small>${fmt.format(row.cell.weighted_workers)} kandidat</small></div>`).join(""):'<p>Belum ada sektor lokal dengan sampel ≥30 dan skill fit ≥55%.</p>'}`;
  const readings={strong:["Basis lokal relatif kuat","Sampel Green/potential di sektor tujuan cukup kuat dan sedikitnya dua sektor lokal memiliki kedekatan tugas tinggi. Prioritaskan rekrutmen dan reskilling lokal sebelum memperluas pencarian."],moderate:["Basis lokal tersedia tetapi belum luas","Ada bukti pekerja lokal yang relevan, tetapi kedalaman kelompok Green/potential atau variasi sektor asal masih terbatas. Siapkan pelatihan lokal dan daftar sumber eksternal sebagai cadangan."],limited:["Basis lokal teramati masih terbatas","Sampel lokal belum cukup atau belum ditemukan sektor asal lokal dengan skill fit tinggi. Pencarian lintas wilayah menjadi lebih penting, sambil tetap memvalidasi kebutuhan perusahaan."]}[local.signal];
  el("feas-local-reading").className=`local-reading ${local.signal}`;el("feas-local-reading").innerHTML=`<b>${readings[0]}</b><p>${readings[1]}</p><small>Sinyal menggunakan kekuatan sampel dan keluasan sektor lokal; bukan perbandingan dengan jumlah lowongan.</small>`;
}
function renderFeasibilityDetail(source,destinationEvidence,destination,local){
  const data=state.transitionFeasibility,destinationName=districtLabel(destination?.district_name),destinationSector=data.sector_labels[state.feasDestinationSector];if(!source||!destinationEvidence){el("feas-route-title").textContent="Belum ada rute dengan bukti memadai";el("feas-route-subtitle").textContent="Ubah wilayah, sektor, atau kelompok kandidat.";el("feas-route-comparison").innerHTML="";el("feas-policy-message").innerHTML="";el("feas-government-roles").innerHTML="";return;}
  el("feas-route-title").textContent=`${source.districtName} → ${destinationName}`;el("feas-route-subtitle").textContent=`${source.sourceSectorName} · ${data.status_labels[state.feasSourceStatus]} → ${destinationSector} · ${data.status_labels[state.feasTargetStatus]}`;
  el("feas-route-comparison").innerHTML=`<div><span>Kandidat asal</span><b>${fmt.format(source.candidateWorkers)}</b><small>n=${fmt.format(source.exact.sample_n)}</small></div><div><span>Skill fit</span><b>${pct.format(source.skillScore)}</b><small>Kemiripan tugas tingkat Jawa Barat</small></div><div><span>Upah asal</span><b>${money.format(source.originWage)}</b><small>${escapeHtml(source.originEvidence.label)}</small></div><div><span>Upah tujuan</span><b>${money.format(source.destinationWage)}</b><small>${source.premium>=0?"+":""}${pct.format(source.premium)} dari upah asal</small></div>`;
  const messages={promising:["Rute prioritas untuk diverifikasi","Keterampilan relatif dekat dan median upah tujuan lebih tinggi. Rute ini layak masuk tahap verifikasi lowongan, sertifikasi, dan kesiapan mobilitas."],reskill:["Insentif ada, reskilling diperlukan","Median upah tujuan lebih tinggi, tetapi jarak tugas masih berarti. Jangan merekrut sebelum kebutuhan pelatihan dan sertifikasi dipetakan."],incentive:["Keterampilan dekat, insentif perpindahan lemah","Profil tugas cukup dekat, tetapi upah tujuan tidak lebih tinggi. Dukungan transportasi, perumahan, atau kualitas pekerjaan mungkin diperlukan."],low:["Rute bukan prioritas awal","Skill fit dan insentif upah belum kuat. Gunakan rute lain atau validasi alasan kebijakan yang lebih luas."]}[source.tier];
  el("feas-policy-message").className=`policy-message ${source.tier}`;el("feas-policy-message").innerHTML=`<b>${messages[0]}</b><p>${messages[1]}</p><small>Jumlah kandidat adalah stok pekerja teramati, bukan jumlah orang yang bersedia pindah.</small>`;
  el("feas-government-roles").innerHTML=`<b>Pembagian peran</b><div><span>Wilayah tujuan · ${escapeHtml(destinationName)}</span><p>Validasi kebutuhan perusahaan, kualitas upah, informasi lowongan, serta dukungan transportasi atau hunian.</p></div><div><span>Wilayah asal · ${escapeHtml(source.districtName)}</span><p>Identifikasi peserta, reskilling ${escapeHtml(source.sourceSectorName.toLowerCase())}, perlindungan pendapatan, dan konseling transisi.</p></div><div><span>Koordinasi antardaerah</span><p>Samakan sertifikasi, mekanisme rekrutmen, dan pembiayaan mobilitas pekerja.</p></div>`;
}
function escapeHtml(v){return String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));}
function districtLabel(name){
  if(/^Kota\s/i.test(name))return name;
  if(/^Kab(upaten|\.)?\s/i.test(name))return name.replace(/^Kab(upaten|\.)?\s+/i,"Kabupaten ");
  return `Kabupaten ${name}`;
}
function shortDistrictLabel(name){
  if(/^Kota\s/i.test(name))return name;
  if(/^Kab(upaten|\.)?\s/i.test(name))return name.replace(/^Kab(upaten|\.)?\s+/i,"Kab. ");
  return `Kab. ${name}`;
}

/* Kanal 5 province wage matrix: origin-first, with only West Java split by status. */
function provinceGroupLabel(group){
  if(!group)return "Tidak tersedia";
  const status={all:"Seluruh pekerja",green:"Green job",potential:"Potential green job",non_green:"Non-green job"}[group.status]||group.status;
  return group.focus?`${group.province_name} · ${status}`:group.province_name;
}
function reliableProvinceWage(group){return group&&Number(group.wage_sample_n)>=30&&group.median_monthly_wage!=null;}
function initializeFeasibility(){
  const data=state.transitionFeasibility;if(!data)return;
  const schema=data.province_group_schema||[];
  state.provinceGroups=(data.province_groups||[]).map(row=>Object.fromEntries(schema.map((field,index)=>[field,row[index]])));
  if(!state.provinceGroups.some(group=>group.group_id===state.feasOriginGroup))state.feasOriginGroup=state.provinceGroups.find(group=>group.focus&&group.status==="non_green")?.group_id||state.provinceGroups[0]?.group_id;
  const select=el("feas-origin-group");
  if(select){select.innerHTML=state.provinceGroups.map(group=>`<option value="${escapeHtml(group.group_id)}">${escapeHtml(provinceGroupLabel(group))}</option>`).join("");select.value=state.feasOriginGroup;}
  renderDocumentation();
}
function provinceWageRoutes(origin){
  return (state.provinceGroups||[]).filter(group=>group.group_id!==origin.group_id).map(group=>{
    const comparable=reliableProvinceWage(origin)&&reliableProvinceWage(group),originWage=Number(origin.median_monthly_wage||0),destinationWage=Number(group.median_monthly_wage||0),difference=comparable?destinationWage-originWage:null,premium=comparable&&originWage>0?destinationWage/originWage-1:null;
    return{group,comparable,originWage,destinationWage,difference,premium};
  }).sort((a,b)=>(b.premium??-Infinity)-(a.premium??-Infinity)||provinceGroupLabel(a.group).localeCompare(provinceGroupLabel(b.group),"id"));
}
function renderFeasibility(){
  if(!el("feasibility-table-body"))return;
  if(!state.provinceGroups?.length)initializeFeasibility();
  const origin=state.provinceGroups?.find(group=>group.group_id===state.feasOriginGroup);
  if(!origin){el("feasibility-table-body").innerHTML='<tr><td colspan="5" class="empty">Data perbandingan provinsi belum tersedia.</td></tr>';return;}
  let routes=provinceWageRoutes(origin),comparable=routes.filter(route=>route.comparable),positive=comparable.filter(route=>route.premium>0),best=comparable[0];
  if(state.feasWageFilter==="positive")routes=routes.filter(route=>route.comparable&&route.premium>0);
  if(state.feasWageFilter==="reliable")routes=routes.filter(route=>route.comparable);
  if(!routes.some(route=>route.group.group_id===state.feasSelectedDestination))state.feasSelectedDestination=routes.find(route=>route.comparable)?.group.group_id||routes[0]?.group.group_id||null;
  const selected=routes.find(route=>route.group.group_id===state.feasSelectedDestination)||null;
  el("feas-origin-wage").textContent=reliableProvinceWage(origin)?money.format(origin.median_monthly_wage):"Sampel <30";
  el("feas-origin-evidence").textContent=`${provinceGroupLabel(origin)} · n upah=${fmt.format(origin.wage_sample_n||0)}`;
  el("feas-origin-workers").textContent=origin.sample_n>=30?fmt.format(origin.weighted_workers):"Sampel <30";
  el("feas-origin-workers-note").textContent=`n=${fmt.format(origin.sample_n||0)} · Sakernas Agustus 2022`;
  el("feas-positive-count").textContent=fmt.format(positive.length);
  el("feas-best-premium").textContent=best?.premium!=null?`${best.premium>=0?"+":""}${pct.format(best.premium)}`:"n.a.";
  el("feas-best-destination").textContent=best?provinceGroupLabel(best.group):"Tidak ada pembanding";
  el("feas-selected-wage").textContent=selected?.comparable?money.format(selected.destinationWage):"Belum dipilih";
  el("feas-selected-premium").textContent=selected?.premium!=null?`${selected.premium>=0?"+":""}${pct.format(selected.premium)} dari upah asal`:"Klik baris tujuan";
  el("feas-ranking-title").textContent=`Tujuan dari ${provinceGroupLabel(origin)}`;
  el("feasibility-table-body").innerHTML=routes.length?routes.map(route=>`<tr data-destination="${escapeHtml(route.group.group_id)}" class="${state.feasSelectedDestination===route.group.group_id?"active":""}"><td><b>${escapeHtml(provinceGroupLabel(route.group))}</b><small>${route.group.focus?"Provinsi fokus · status dipisahkan":"Seluruh pekerja"}</small></td><td>${route.comparable?money.format(route.destinationWage):"Sampel <30"}<small>n upah=${fmt.format(route.group.wage_sample_n||0)}</small></td><td class="premium ${route.difference>=0?"positive":"negative"}">${route.difference==null?"n.a.":`${route.difference>=0?"+":""}${money.format(route.difference)}`}</td><td class="premium ${route.premium>=0?"positive":"negative"}">${route.premium==null?"n.a.":`${route.premium>=0?"+":""}${pct.format(route.premium)}`}</td><td><span class="evidence-chip ${route.comparable?"exact":"caution"}">${route.comparable?"Memadai":"Indikatif"}</span><small>${route.group.reliability||"n.a."}</small></td></tr>`).join(""):'<tr><td colspan="5" class="empty">Tidak ada tujuan sesuai filter.</td></tr>';
  renderProvinceMatrix(origin);
  renderProvinceRoute(origin,selected);
}
function wageMatrixColor(premium,comparable,diagonal){
  if(diagonal)return "#102b3f";
  if(!comparable||premium==null)return "#e7ecee";
  const intensity=Math.min(.88,.18+Math.abs(premium)*.7);
  return premium>=0?`rgba(15,143,136,${intensity})`:`rgba(201,93,54,${intensity})`;
}
function renderProvinceMatrix(activeOrigin){
  const groups=state.provinceGroups||[],target=el("province-wage-matrix");if(!target)return;
  const provinceShort={"11":"Aceh","12":"Sumut","13":"Sumbar","14":"Riau","15":"Jambi","16":"Sumsel","17":"Bengkulu","18":"Lampung","19":"Babel","21":"Kepri","31":"DKI","33":"Jateng","34":"DIY","35":"Jatim","36":"Banten","51":"Bali","52":"NTB","53":"NTT","61":"Kalbar","62":"Kalteng","63":"Kalsel","64":"Kaltim","65":"Kaltara","71":"Sulut","72":"Sulteng","73":"Sulsel","74":"Sultra","75":"Gorontalo","76":"Sulbar","81":"Maluku","82":"Malut","91":"Pabar","94":"Papua"};
  const short=group=>group.focus?`Jabar ${{green:"Green",potential:"Pot.",non_green:"Non"}[group.status]}`:(provinceShort[String(group.province_code)]||group.province_name);
  const header=`<th class="matrix-corner">Asal ↓ / tujuan →</th>${groups.map(group=>`<th title="${escapeHtml(provinceGroupLabel(group))}">${escapeHtml(short(group))}</th>`).join("")}`;
  const rows=groups.map(origin=>`<tr class="${origin.group_id===activeOrigin.group_id?"active-origin":""}"><th title="${escapeHtml(provinceGroupLabel(origin))}">${escapeHtml(short(origin))}</th>${groups.map(destination=>{const diagonal=origin.group_id===destination.group_id,comparable=reliableProvinceWage(origin)&&reliableProvinceWage(destination),premium=!diagonal&&comparable?Number(destination.median_monthly_wage)/Number(origin.median_monthly_wage)-1:null,label=diagonal?"Kelompok yang sama":comparable?`${provinceGroupLabel(origin)} → ${provinceGroupLabel(destination)}: ${premium>=0?"+":""}${pct.format(premium)}`:"Sampel upah tidak memadai";return`<td><button type="button" data-matrix-origin="${escapeHtml(origin.group_id)}" data-matrix-destination="${escapeHtml(destination.group_id)}" style="background:${wageMatrixColor(premium,comparable,diagonal)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></button></td>`;}).join("")}</tr>`).join("");
  target.innerHTML=`<table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table><div class="matrix-legend"><span><i class="negative"></i>Upah tujuan lebih rendah</span><span><i class="neutral"></i>Tidak dapat dibandingkan</span><span><i class="positive"></i>Upah tujuan lebih tinggi</span></div>`;
  target.querySelectorAll("button[data-matrix-origin]").forEach(button=>button.addEventListener("click",()=>{if(button.dataset.matrixOrigin===button.dataset.matrixDestination)return;state.feasOriginGroup=button.dataset.matrixOrigin;state.feasSelectedDestination=button.dataset.matrixDestination;el("feas-origin-group").value=state.feasOriginGroup;renderFeasibility();}));
}
function renderProvinceRoute(origin,route){
  if(!route){el("feas-route-title").textContent="Belum ada rute dengan bukti memadai";el("feas-route-subtitle").textContent="Ubah kelompok asal atau filter tujuan.";el("feas-route-comparison").innerHTML="";el("feas-policy-message").innerHTML="";el("feas-government-roles").innerHTML="";return;}
  const originName=provinceGroupLabel(origin),destinationName=provinceGroupLabel(route.group),premium=route.premium;
  el("feas-route-title").textContent=`${originName} → ${destinationName}`;el("feas-route-subtitle").textContent="Perbandingan median upah bulanan Sakernas Agustus 2022";
  el("feas-route-comparison").innerHTML=`<div><span>Upah asal</span><b>${reliableProvinceWage(origin)?money.format(origin.median_monthly_wage):"Sampel <30"}</b><small>n upah=${fmt.format(origin.wage_sample_n||0)}</small></div><div><span>Upah tujuan</span><b>${route.comparable?money.format(route.destinationWage):"Sampel <30"}</b><small>n upah=${fmt.format(route.group.wage_sample_n||0)}</small></div><div><span>Selisih nominal</span><b>${route.difference==null?"n.a.":`${route.difference>=0?"+":""}${money.format(route.difference)}`}</b></div><div><span>Insentif upah</span><b>${premium==null?"n.a.":`${premium>=0?"+":""}${pct.format(premium)}`}</b><small>Bukan prediksi kesediaan pindah</small></div>`;
  const tier=premium==null?"low":premium>=.2?"promising":premium>0?"reskill":"incentive",message=premium==null?["Bukti upah belum memadai","Rute ini belum layak dibandingkan karena salah satu kelompok memiliki kurang dari 30 observasi upah."]:premium>=.2?["Insentif upah terlihat kuat","Median upah tujuan setidaknya 20% lebih tinggi. Verifikasi biaya hidup, lowongan aktual, dan kebutuhan kompetensi sebelum menjadikannya rute prioritas."]:premium>0?["Ada insentif upah terbatas","Median upah tujuan lebih tinggi, tetapi selisihnya perlu dibandingkan dengan biaya relokasi, perumahan, dan risiko kehilangan pendapatan."]:["Belum ada insentif upah","Median upah tujuan tidak lebih tinggi. Mobilitas mungkin memerlukan dukungan non-upah atau alasan kebijakan lain."];
  el("feas-policy-message").className=`policy-message ${tier}`;el("feas-policy-message").innerHTML=`<b>${message[0]}</b><p>${message[1]}</p><small>Matrix membandingkan median upah kelompok, bukan upah orang yang sama sebelum dan sesudah pindah.</small>`;
  el("feas-government-roles").innerHTML=`<b>Pembagian peran</b><div><span>Wilayah asal · ${escapeHtml(originName)}</span><p>Identifikasi pekerja, kesiapan mobilitas, kebutuhan reskilling, serta perlindungan pendapatan.</p></div><div><span>Wilayah tujuan · ${escapeHtml(destinationName)}</span><p>Validasi lowongan, standar upah, pengakuan kompetensi, hunian, dan transportasi.</p></div><div><span>Koordinasi antardaerah</span><p>Bangun mekanisme rujukan, sertifikasi bersama, informasi lowongan, dan pemantauan penempatan.</p></div>`;
}

function renderDocumentation(){
  if(!el("documentation-source-list")||!state.greenTrainingFacilities)return;
  const metadata=state.greenTrainingFacilities.metadata||{},totals=metadata.source_type_counts||{},greens=metadata.green_source_type_counts||{},missing=metadata.evidence_missing_counts||{},clouds=state.greenTrainingFacilities.programme_clouds||{},groups=state.provinceGroups||[];
  const sourceRows=[
    ["Sakernas Agustus 2022","Karakteristik pekerja, bobot populasi, upah, wilayah, KBJI, dan KBLI. Kanal 1 menyediakan snapshot 2022, snapshot 2024, dan delta 2024–2022; Matriks upah menyediakan pilihan tahun 2022; tiga status dipisahkan untuk provinsi asal terpilih."],
    ["Klasifikasi Green Bappenas","433 kode KBJI telah diaudit: status 2024 identik dengan crosswalk dashboard 2022; hanya tiga teks nama jabatan berbeda tanpa mengubah status."],
    ["BIG September 2023","Batas stabil 514 kabupaten/kota. Data 2024 dari empat provinsi baru Papua dikembalikan ke kode provinsi induk lama tanpa menggabungkan kabupaten/kota, agar peta 2022 dapat dibandingkan."],
    ["Kemnaker · 7 September 2026",`${fmt.format(totals.training||0)} mitra pelatihan Jawa Barat; katalog judul program aktual tersedia secara terbatas dari snapshot Mei 2026.`],
    ["Kemendikdasmen · 3 September 2026",`${fmt.format(totals.smk||0)} SMK Jawa Barat beserta program keahlian.`],
    ["PTN · 8 September 2026",`${fmt.format(totals.higher_ed||0)} universitas, institut, dan politeknik negeri dalam inventori Jawa Barat.`],
    ["Crosswalk KBJI v5.0","Kecocokan judul program terhadap jabatan Green; klasifikasi fasilitas bersifat konservatif."],
  ];
  if(setaraYears.length===1){sourceRows[0]=["Sakernas Agustus 2022","Karakteristik pekerja, bobot, pendapatan dan wilayah. Data yang disajikan berasal dari Sakernas 2022."];sourceRows[1]=["Klasifikasi Green Bappenas","Crosswalk status pekerjaan pada kode KBJI yang digunakan dalam olahan 2022."];sourceRows[2]=["BIG September 2023","Geometri stabil 514 kabupaten/kota. Provinsi mengikuti 34 wilayah induk yang sesuai data 2022."];}
  el("documentation-source-list").innerHTML=sourceRows.map(([title,copy])=>`<div><b>${escapeHtml(title)}</b><p>${escapeHtml(copy)}</p></div>`).join("");
  const methodRows=[
    ["Klasifikasi pekerja","Sektor memakai 17 kategori r14akatego pekerjaan utama; rincian lapangan usaha memakai KBLI 2 digit sector_2d. KBJI 4 digit dan pendekatan tugas membagi Green, potential Green, dan non-Green. TNI/Polri tetap masuk total pekerja tetapi keluar dari denominator komposisi status."],
    ["Harmonisasi wilayah 2024","Papua Barat Daya diterjemahkan ke Papua Barat; Papua Selatan, Papua Tengah, dan Papua Pegunungan diterjemahkan ke Papua. Seluruh 514 kabupaten/kota tetap terpisah."],
    ["Estimasi populasi","Jumlah pekerja dan komposisi menggunakan bobot mentah Sakernas. n selalu menunjukkan observasi sampel."],
    ["Reliabilitas","n≥100 kuat; 50–99 moderat; 30–49 hati-hati. Total pekerja dengan 1–29 observasi ditampilkan berlabel indikatif; upah dan proporsi bersampel kecil tetap dikosongkan."],
    ["Status fasilitas","Green hanya jika sedikitnya satu program cocok langsung dan tervalidasi terhadap KBJI Green. Status berlaku pada keberadaan program, bukan seluruh kurikulum."],
    ["Matrix provinsi","Wilayah asal dipilih terlebih dahulu. Provinsi asal terpilih dipecah menjadi tiga status; provinsi lain memakai seluruh pekerja. Pilihan 2022 mengikuti 34 provinsi harmonisasi, sehingga ukuran matriks tetap 36 kelompok. Selisih dihitung dari median upah tujuan terhadap asal."],
  ];
  if(setaraYears.length===1){methodRows[1]=["Cakupan wilayah","34 provinsi dan 514 kabupaten/kota; Papua/Papua Barat sebelum pemekaran."];methodRows[5]=["Matriks upah 2022","Provinsi asal dipecah menjadi tiga status. Provinsi lain memakai seluruh pekerja. Selisih membandingkan median pendapatan kelompok pada 2022, bukan perubahan upah setelah pindah."];}
  el("documentation-method-list").innerHTML=methodRows.map(([title,copy])=>`<div><b>${escapeHtml(title)}</b><p>${escapeHtml(copy)}</p></div>`).join("");
  const topSmk=clouds.smk?.[0],topTraining=clouds.training?.[0],topHigher=clouds.higher_ed?.[0],jabarGroups=groups.filter(group=>group.focus),jabarWages=jabarGroups.filter(reliableProvinceWage).sort((a,b)=>b.median_monthly_wage-a.median_monthly_wage),facilityTotal=metadata.facility_count||1,greenTotal=metadata.green_facility_count||0;
  const findings=[
    [`${fmt.format(greenTotal)} dari ${fmt.format(facilityTotal)} fasilitas teridentifikasi Green`,`${pct.format(greenTotal/facilityTotal)} dari inventori fasilitas Jawa Barat memenuhi definisi konservatif. Pemerintah perlu membaca angka ini bersama cakupan bukti program.`],
    [`Mitra pelatihan Green masih sangat terbatas`,`${fmt.format(greens.training||0)} dari ${fmt.format(totals.training||0)} mitra teridentifikasi Green; ${fmt.format(missing.training||0)} mitra belum memiliki judul program aktual. Prioritas pemerintah adalah memperbaiki katalog program sebelum menilai kesenjangan kapasitas.`],
    [`SMK menjadi basis fasilitas Green terbesar`,`${fmt.format(greens.smk||0)} SMK teridentifikasi Green. ${topSmk?`${topSmk.label} muncul pada ${fmt.format(topSmk.facility_count)} SMK.`:""} Pemerintah dapat memulai verifikasi kapasitas dari program yang paling luas.`],
    [`Inventori perguruan tinggi perlu dibaca sesuai cakupan`,`${fmt.format(greens.higher_ed||0)} dari ${fmt.format(totals.higher_ed||0)} institusi dalam inventori terbatas teridentifikasi Green. ${topHigher?`${topHigher.label} adalah salah satu prodi paling sering muncul.`:""} Jangan mengekstrapolasi rasio ini ke seluruh perguruan tinggi Jawa Barat.`],
    [`Pelatihan Green terkonsentrasi pada tema kendaraan`,`${topTraining?`${topTraining.label} tersedia pada ${fmt.format(topTraining.facility_count)} mitra.`:"Tema kendaraan mendominasi."} Pemerintah perlu menguji apakah variasi pelatihan sudah sesuai kebutuhan transisi energi daerah.`],
    [`${fmt.format(metadata.coordinate_complete_count||0)} fasilitas dapat dipetakan`,`${fmt.format(metadata.coordinate_unavailable_count||0)} fasilitas tidak memiliki koordinat yang lolos validasi. Pemerintah perlu melengkapi geolokasi sebelum menggunakan peta untuk keputusan akses spasial.`],
    ["Perbandingan mobilitas dimulai dari wilayah asal",`${jabarWages.length?`Di Jawa Barat, median upah tertinggi di antara kelompok terklasifikasi adalah ${provinceGroupLabel(jabarWages[0])} (${money.format(jabarWages[0].median_monthly_wage)}). `:""}Gunakan premium upah sebagai screening awal, lalu validasi lowongan, biaya hidup, keterampilan, dan willingness to relocate.`],
  ];
  el("documentation-findings-list").innerHTML=findings.map((row,index)=>`<article><span>${index+1}</span><div><b>${escapeHtml(row[0])}</b><p>${escapeHtml(row[1])}</p></div></article>`).join("");
  const limits=[
    "Sakernas mengukur pekerja dan wilayah tempat tinggal/survei, bukan lowongan aktual atau kebutuhan tenaga kerja perusahaan.",
    "Perbedaan median upah antarkelompok tidak membuktikan bahwa individu yang berpindah akan menerima kenaikan yang sama.",
    "Belum teridentifikasi Green bukan bukti bahwa fasilitas atau seluruh programnya non-Green.",
    "Klasifikasi fasilitas tidak mengukur kapasitas kursi, mutu pengajaran, kelulusan, sertifikasi, atau penempatan kerja.",
    "Titik tanpa koordinat valid tidak ditampilkan di peta tetapi tetap masuk total populasi fasilitas.",
  ];
  el("documentation-limitations-list").innerHTML=limits.map(item=>`<div><p>${escapeHtml(item)}</p></div>`).join("");
}

