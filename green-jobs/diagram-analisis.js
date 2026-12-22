/* Analisis ketenagakerjaan: agregat publik SETARA dan tabel Labor Analysis.
   Nilai kosong tetap kosong; median gabungan tidak dihitung dari median komponen. */
(function () {
  "use strict";
  const COLORS = { all: "#003a5d", green: "#00806a", potential: "#cc9e42", non_green: "#003a5d", unknown: "#c3ced6", unclassified: "#c3ced6", female: "#d8634f", male: "#003a5d" };
  const TOPICS = [
    ["ringkasan", "Cerita provinsi", "data"], ["geografi", "Geografi industri", "lahan"],
    ["hijau", "Pekerjaan hijau", "lahan"], ["jabatan", "Jabatan & tugas", "penduduk"],
    ["profil", "Profil & kualitas", "penduduk"], ["ekosistem", "Keterampilan & upah", "pelatihan"],
  ];
  const finite = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const nOf = row => row ? (row.sample_n ?? row.n ?? null) : null;
  const canRatio = row => row && finite(row.workers) && !row.indicative && finite(nOf(row)) && nOf(row) >= 30;
  function share(numerator, denominator) { return canRatio(numerator) && canRatio(denominator) && denominator.workers > 0 ? 100 * numerator.workers / denominator.workers : null; }
  function delta(a, b) { return finite(a) && finite(b) ? Number(b) - Number(a) : null; }
  function metric(data, state, scope, year, green = state.green, gender = state.gender, district = state.district) {
    const matches=row => row.year === Number(year) && row.scope === scope && row.green === green && row.gender === gender && row.level === (district === "all" ? "province" : "district") && (district === "all" || row.code === district);
    return data.metrics.find(matches) || (data.sectors||[]).find(matches) || null;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { finite, share, delta, metric };
  if (typeof document === "undefined") return;
  const app = document.getElementById("analisis-labor");
  if (!app) return;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const fmt = (value, digits = 0) => finite(value) ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value) : "—";
  const compact = value => !finite(value) ? "—" : Math.abs(value) >= 1e6 ? `${fmt(value / 1e6, 2)} jt` : Math.abs(value) >= 1e3 ? `${fmt(value / 1e3, 1)} rb` : fmt(value);
  const money = value => finite(value) ? `Rp${fmt(value / 1e6, 2)} jt` : "—";
  const unitFmt = (value, unit) => !finite(value) ? "—" : unit === "%" ? `${fmt(value, 1)}%` : unit === "pp" ? `${value > 0 ? "+" : ""}${fmt(value, 1)} pp` : unit === "Rp" ? money(value) : unit === "orang" ? compact(value) : unit === "kali" ? `${fmt(value,2)}×` : fmt(value, unit === "tahun" || unit === "jam" ? 1 : 0);
  const icon = name => typeof ikonTopik === "function" ? ikonTopik(name) : "";
  const YEARS=globalThis.GREEN_JOBS_EDITION?.years||[2022,2024], MULTI=YEARS.length>1, DEFAULT_YEAR=Math.max(...YEARS);
  const PERIOD_OPTIONS=YEARS.map(y=>[String(y),String(y)]).concat(MULTI?[["delta","Perubahan 2022"]]:[]);
  const params = new URLSearchParams(location.search);
  const initialTopic = location.hash.split(":")[1];
  const state = { topic: TOPICS.some(t => t[0] === initialTopic) ? initialTopic : "ringkasan", province: params.get("prov") || "32", year: PERIOD_OPTIONS.some(([y])=>y===params.get("tahun")) ? params.get("tahun") : String(DEFAULT_YEAR), district: params.get("kab") || "all", scope: params.get("sektor") || "tpt", green: params.get("hijau") || "all", gender: params.get("gender") || "all", lens: ["gender","pendidikan","upah","perubahan","wilayah"].includes(params.get("lensa")) ? params.get("lensa") : "gender", comparison: params.get("banding") || "auto", mode:params.get("mode")==="insights"?"insights":params.get("mode")==="catalog"?"graphs":"story", focusMode:params.get("fokus")==="manual"?"manual":"auto", chart:/^(0[1-9]|[12][0-9])$/.test(params.get("grafik")||"")?params.get("grafik"):"01", gapIndicator:["formal","wage","green_share","potential_share","full_time"].includes(params.get("indikator"))?params.get("indikator"):"formal", compareIndicator:["potential_share","green_share","formal","wage","education","workers"].includes(params.get("indikator_banding"))?params.get("indikator_banding"):"potential_share", changeIndicator:["workers","potential_share","green_share","formal","wage","full_time"].includes(params.get("indikator_perubahan"))?params.get("indikator_perubahan"):"workers", education:["sd","smp","sma_smk","tertiary"].includes(params.get("pendidikan"))?params.get("pendidikan"):"sd", measure: "share", indicator: "formality", occupation:"all", trainingType: "all", trainingStatus: "all", trainingArea: "all", inventory: "strict" };
  let index, data, jabar, boundary, facilities, loading, nationalData, research, storyModel, sequence = 0, referenceSequence = 0, reference, referenceName, insightModel, assistantAnswer = null;
  const industryCache=new Map(),profileScopes=new WeakMap();
  const provinceCache = new Map(), boundaryCache = new Map(), expanded = new Set();
  let specs = [], tips = new Map(), tipCount = 0, exportRows = new Map();
  const sourceLabel = `Sakernas Agustus ${YEARS.join(" dan ")}, BPS; diolah SETARA Kanal 1`;
  const tip = document.createElement("div"); tip.id = "la-tooltip"; tip.className = "la-tooltip"; tip.hidden = true; document.body.append(tip);
  const scopeName = scope => index?.labels.scopes[scope] || (scope.startsWith("kbli_")?`KBLI ${scope.slice(5)} · ${index.labels.kbli[scope.slice(5)]||"Industri pengolahan"}`:scope.startsWith("sector_")?index.labels.sectors[scope.slice(7)]:scope) || scope;
  const greenName = green => ({ unknown: "Tidak terklasifikasi", unclassified: "Tidak terklasifikasi", ...index?.labels.green })[green] || green;
  const provinceName = () => ({"31":"DKI Jakarta","34":"DI Yogyakarta"})[state.province] || index?.provinces.find(p => p.code === state.province)?.name || data?.meta.name || state.province;
  const districtName = () => state.district === "all" ? provinceName() : index.districts.find(d => d.code === state.district)?.name || state.district;
  const year = () => state.year === "delta" ? 2024 : Number(state.year);
  const period = () => state.year === "delta" ? "Perubahan 2022" : `Agustus ${state.year}`;
  const population = scope => `${scopeName(scope)} · ${districtName()} · ${index.labels.gender[state.gender]} · ${greenName(state.green)}`;
  function sourceText(row) {
    const ids = row.source_ids || (row.source_id ? [row.source_id] : []);
    return ids.map(id => { const s = jabar?.sources[id]; return s ? `${s.workbook || s.path}, ${s.sheet || ""} ${s.range || ""}${row.source_row ? ", baris " + row.source_row : ""}` : id; }).join("; ") || row.source || sourceLabel;
  }
  function sampleText(row,unit) {
    if(unit==="lembaga")return "Hitungan inventaris, bukan sampel Sakernas";
    const n = nOf(row);
    return n === null ? "n tidak dicantumkan dalam tabel sumber" : `n=${fmt(n)}${n > 0 && n < 30 ? " · Sampel kecil (n<30), indikatif" : n < 100 ? " · baca dengan hati-hati" : ""}`;
  }
  function registerTip(row, unit, denominator, chartPeriod = period()) {
    const id = `la-tip-${++tipCount}`;
    let text = `<b>${esc(row.label)}</b><span>${esc(row.year || chartPeriod)} · ${esc(row.geography || districtName())}</span><strong>${esc(unitFmt(row.value, unit))}</strong>`;
    if(finite(row.x))text+=`<span>Total pekerja sektor: ${fmt(row.x)} orang</span>`;
    if (finite(row.workers)) text += `<span>Estimasi pekerja: ${fmt(row.workers)} orang</span>`;
    if (finite(row.share_pct)) text += `<span>Pangsa: ${fmt(row.share_pct, 1)}%</span>`;
    if (row.green && row.green !== "all") text += `<span>Status: ${esc(greenName(row.green))}</span>`;
    if (finite(row.median_wage)) text += `<span>Median upah nominal: ${money(row.median_wage)}; n upah=${finite(row.wage_sample_n) ? fmt(row.wage_sample_n) : "tidak tersedia"}</span>`;
    text += `<span>${esc(sampleText(row,unit))}</span>`;
    if(finite(row.denominator_sample_n))text+=`<span>n kelompok denominator=${fmt(row.denominator_sample_n)}${finite(row.denominator_workers)?"; estimasi "+fmt(row.denominator_workers)+" pekerja":""}</span>`;
    if ("origin_sample_n" in row) text += `<span>n upah asal=${fmt(row.origin_sample_n)}; n upah pembanding=${fmt(row.destination_sample_n)}</span>`;
    if (MULTI && state.year==="delta" && "n_2022" in row) text += `<span>n 2022=${finite(row.n_2022) ? fmt(row.n_2022) : "tidak tersedia"}; n 2024=${finite(row.n_2024) ? fmt(row.n_2024) : "tidak tersedia"}</span>`;
    text += `<small>Denominator: ${esc(denominator)}.</small><small>${esc(sourceText(row.raw || row))}</small>`;
    tips.set(id, text); return id;
  }
  function notice(text, type = "note") { return `<p class="la-notice ${type}">${esc(text)}</p>`; }
  function empty(text = "Angka pada kombinasi ini tidak tersedia. Ubah cakupan atau filter; nilai kosong tidak diperlakukan sebagai nol.") { return `<div class="la-empty">${icon("catatan")}<p>${esc(text)}</p></div>`; }
  function selectors() {
    const districts = index.districts.filter(d => d.province === state.province);
    const scopeOptions=Object.entries(index.labels.scopes).map(([v,t])=>`<option value="${v}"${state.scope===v?" selected":""}>${esc(t)}</option>`).join("")+`<optgroup label="Subsektor manufaktur · KBLI 2 digit">${Object.entries(index.labels.kbli).filter(([code])=>Number(code)>=10&&Number(code)<=33&&!["13","14"].includes(code)).map(([code,name])=>`<option value="kbli_${code}"${state.scope===`kbli_${code}`?" selected":""}>${code} · ${esc(name)}</option>`).join("")}</optgroup><optgroup label="Lapangan usaha lainnya">${Object.entries(index.labels.sectors).filter(([code])=>code!=="03").map(([code,name])=>`<option value="sector_${code}"${state.scope===`sector_${code}`?" selected":""}>${esc(name)}</option>`).join("")}</optgroup>`;
    return `<aside class="la-controls" aria-label="Pengaturan analisis"><div class="la-control-heading"><b>Pengaturan</b><button data-action="guide">Cara pakai</button></div>
      <div class="la-field"><label for="la-province">01 · Provinsi</label><select id="la-province" data-field="province">${index.provinces.map(p => `<option value="${p.code}"${p.code === state.province ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select><small>34 wilayah provinsi; Papua/Papua Barat sebelum pemekaran.</small></div>
      <div class="la-field"><label for="la-year">02 · Waktu</label><select id="la-year" data-field="year"${state.topic==="ekosistem"?" disabled":""}>${PERIOD_OPTIONS.map(([v,t]) => `<option value="${v}"${state.year===v?" selected":""}>${t}</option>`).join("")}</select>${state.topic==="ekosistem"?"<small>Inventaris pelatihan September 2026; benchmark mengikuti ketersediaan edisi.</small>":""}</div>
      <div class="la-field"><label for="la-district">03 · Kabupaten/kota</label><select id="la-district" data-field="district"><option value="all">Seluruh ${esc(provinceName())}</option>${districts.map(d => `<option value="${d.code}"${d.code===state.district?" selected":""}>${esc(d.name)}</option>`).join("")}</select><div class="la-shortcuts"><button data-action="province-all">Seluruh provinsi</button>${state.province==="32"?'<button data-action="bandung">Kabupaten Bandung</button>':""}</div></div>
      <div class="la-field"><label for="la-scope">04 · Kelompok / sektor / KBLI</label><select id="la-scope" data-field="scope"${state.topic==="ekosistem"?" disabled":""}>${scopeOptions}</select>${state.topic!=="ekosistem"?'<div class="la-shortcuts"><button data-scope="tpt">TPT</button><button data-scope="sector_04">Listrik &amp; gas</button><button data-scope="all_workers">Semua sektor</button></div>':""}<small>${state.topic==="ringkasan"?"Semua temuan mengikuti kelompok terpilih. ":""}Manufaktur = industri pengolahan, KBLI 10–33. TPT = KBLI 13+14.</small></div>
      <div class="la-field"><label for="la-green">05 · Status hijau${state.topic==="hijau"?" (sorotan)":""}</label><select id="la-green" data-field="green"${state.topic==="ekosistem"?" disabled":""}>${Object.entries(index.labels.green).map(([v,t])=>`<option value="${v}"${state.green===v?" selected":""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="la-field"><label for="la-gender">06 · Gender${state.topic==="ringkasan"&&state.mode==="insights"&&["gender","pendidikan","upah"].includes(state.lens)?" · kedua kelompok dibandingkan":""}</label><select id="la-gender" data-field="gender"${state.topic==="ekosistem"||(state.topic==="ringkasan"&&state.mode==="insights"&&["gender","pendidikan","upah"].includes(state.lens))?" disabled":""}>${Object.entries(index.labels.gender).map(([v,t])=>`<option value="${v}"${state.gender===v?" selected":""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="la-field"${["ringkasan","profil","ekosistem"].includes(state.topic)||(state.topic==="jabatan"&&state.year==="delta")?" hidden":""}><label for="la-measure">Ukuran grafik jumlah/pangsa</label><select id="la-measure" data-field="measure"><option value="share"${state.measure==="share"?" selected":""}>Pangsa (%)</option><option value="workers"${state.measure==="workers"?" selected":""}>Jumlah pekerja</option></select></div>
      <div class="la-field"${state.topic!=="ringkasan"?" hidden":""}><label for="la-comparison">07 · Wilayah pembanding</label><select id="la-comparison" data-field="comparison"><option value="auto"${state.comparison==="auto"?" selected":""}>${state.district!=="all"?"Provinsi induk":"Indonesia"} (otomatis)</option><option value="IDN"${state.comparison==="IDN"?" selected":""}>Indonesia</option>${index.provinces.map(p=>`<option value="${p.code}"${state.comparison===p.code?" selected":""}>${esc(p.name)}</option>`).join("")}</select><small>Pembanding mengikuti sektor dan tahun yang sama.</small></div>
      <button class="la-method-button" data-action="method">Definisi, ketelitian & sumber</button><p class="la-filter-note">Filter hanya bekerja pada dimensi yang tersedia. Cakupan setiap grafik ditulis di bawah judulnya.</p></aside>`;
  }
  function syncURL() { if(!location.hash.startsWith("#diagram"))return; if(!MULTI){state.year=String(DEFAULT_YEAR);if(state.lens==="perubahan")state.lens="gender";} const q = new URLSearchParams(location.search); for(const [key,value] of Object.entries({sektor:state.scope,hijau:state.green,gender:state.gender,lensa:state.lens,banding:state.comparison,mode:state.mode==="graphs"?"catalog":state.mode,fokus:state.focusMode,grafik:state.chart,indikator:state.gapIndicator,indikator_banding:state.compareIndicator,indikator_perubahan:state.changeIndicator,pendidikan:state.education}))q.set(key,value); q.set("prov",state.province); q.set("tahun",state.year); if(state.district!=="all")q.set("kab",state.district);else q.delete("kab"); history.replaceState(null,"",`${location.pathname}?${q}#diagram:${state.topic}`); }
  async function loadProvince(code) {
    const token = ++sequence;
    app.setAttribute("aria-busy","true");
    if (!provinceCache.has(code)) provinceCache.set(code, fetch(`data/diagram-provinsi/${code}.json`).then(checkJSON));
    if (!boundaryCache.has(code)) boundaryCache.set(code, fetch(`data/diagram-provinsi/boundaries/${code}.json`).then(checkJSON).catch(()=>null));
    const result = await Promise.all([provinceCache.get(code),boundaryCache.get(code)]);
    if(token!==sequence)return;
    [data,boundary]=result;
    if(state.district!=="all" && !index.districts.some(d=>d.code===state.district && d.province===code))state.district="all";
    applyStoryFocus();
    await loadReference();
    if(!nationalData){if(!provinceCache.has("IDN"))provinceCache.set("IDN",fetch("data/diagram-provinsi/IDN.json").then(checkJSON));nationalData=await provinceCache.get("IDN");}
    await Promise.all([hydrateScope(data),hydrateScope(reference),hydrateScope(nationalData)]);
    if(token!==sequence)return;
    app.removeAttribute("aria-busy"); render();
  }
  function checkJSON(response) { if(!response.ok)throw new Error(`Data gagal dimuat (${response.status})`);return response.json(); }
  async function loadReference(){
    const ticket=++referenceSequence;
    const code=state.comparison==="auto"?(state.district!=="all"?state.province:"IDN"):state.comparison;
    const name=code==="IDN"?"Indonesia":index.provinces.find(p=>p.code===code)?.name||provinceName();
    if(code===state.province){reference=data;referenceName=name;return;}
    if(!provinceCache.has(code))provinceCache.set(code,fetch(`data/diagram-provinsi/${code}.json`).then(checkJSON).catch(error=>{provinceCache.delete(code);throw error;}));
    const result=await provinceCache.get(code);
    if(code==="IDN")nationalData=result;
    if(ticket===referenceSequence){reference=result;referenceName=name;}
  }
  async function hydrateScope(dataset){
    if(!dataset||!state.scope.startsWith("kbli_")&&!state.scope.startsWith("sector_"))return;
    const scope=state.scope;
    if(!profileScopes.has(dataset))profileScopes.set(dataset,new Set());
    const done=profileScopes.get(dataset);if(done.has(scope))return;
    for(const yr of YEARS){
      const url=`setara/data/industri/${yr}/${scope}.json.gz`;
      if(!industryCache.has(url))industryCache.set(url,fetch(url).then(async response=>{if(!response.ok)return null;return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();}));
      const payload=await industryCache.get(url);if(!payload)continue;
      for(const group of payload.groups||[]){
        const [level,rawCode,,g,sex,n,workers]=group,code=String(rawCode);
        if(n<30||level==="district"&&(g!=="all"||sex!=="all"))continue;
        const matches=level==="national"?dataset.meta.province==="IDN":level==="province"?code===dataset.meta.province:index.districts.some(d=>d.code===code&&d.province===dataset.meta.province);
        if(!matches||dataset.profiles.some(p=>p.scope===scope&&p.year===yr&&p.level===level&&p.code===code&&p.green===g&&p.gender===sex))continue;
        const p={year:yr,scope,level,code,green:g,gender:sex,n,workers,source:url};
        for(const [name,pos] of [["occupation",7],["education",9]]){p[name]=(group[pos]||[]).filter(r=>r[1]>=30).map(r=>({code:String(r[0]),n:r[1],workers:r[2],share:r[3]}));p[name+"_complete"]=p[name].reduce((a,r)=>a+r.n,0)===n;}
        dataset.profiles.push(p);
      }
    }
    done.add(scope);
  }
  async function init() {
    if (loading) return loading;
    loading = Promise.all([fetch("data/diagram-provinsi/index.json").then(checkJSON),fetch("data/diagram-tpt/jabar.json").then(checkJSON),fetch("data/cerita-provinsi.json").then(checkJSON)]).then(async result=>{
      [index,jabar,research]=result;
      if(!index.provinces.some(p=>p.code===state.province))state.province="32";
      if(!["auto","IDN",...index.provinces.map(p=>p.code)].includes(state.comparison))state.comparison="auto";
      const scopes=[...Object.keys(index.labels.scopes),...Object.keys(index.labels.kbli).map(c=>"kbli_"+c),...Object.keys(index.labels.sectors).map(c=>"sector_"+c)];
      if(!scopes.includes(state.scope))state.scope="tpt";
      if(!index.labels.green[state.green])state.green="all";if(!index.labels.gender[state.gender])state.gender="all";
      await loadProvince(state.province);
    }).catch(error=>{console.error(error);app.innerHTML=empty("Data analisis belum dapat dimuat. Muat ulang halaman atau periksa server lokal.");loading=null;});
    return loading;
  }
  const unitTitle=unit=>unit==="campuran"?"orang (batang) dan % (titik)":unit;
  function smallCountRows(spec) {
    const seen=new Set();
    return (spec.rows||[]).filter(row=>{
      // A wage/age/hour sample is not the sample underlying the worker total.
      if(!["orang","%","campuran"].includes(chartRowUnit(row,spec.unit)))return false;
      const n=nOf(row),key=[row.label,row.year,row.workers,n].join("|");
      if(!finite(row.workers)||!finite(n)||n<=0||n>=30||seen.has(key))return false;
      seen.add(key);return true;
    });
  }
  function smallCountSummary(spec) {
    const rows=smallCountRows(spec);if(!rows.length)return "";
    const item=row=>`<li><span>${esc(row.label)}${row.year?` · ${esc(row.year)}`:""}</span><strong>${fmt(row.workers)} pekerja</strong><span class="la-small-sample-tag">Sampel kecil (n&lt;30) · n=${fmt(nOf(row))}</span></li>`;
    return `<aside class="la-small-counts" role="note" aria-label="Estimasi pekerja dengan sampel kecil"><p><b>Jumlah pekerja tertimbang tetap ditampilkan.</b> Angka berikut bersifat indikatif karena observasi surveinya kurang dari 30.</p><ul>${rows.slice(0,6).map(item).join("")}</ul>${rows.length>6?`<details><summary>Lihat ${rows.length-6} kelompok bersampel kecil lainnya</summary><ul>${rows.slice(6).map(item).join("")}</ul></details>`:""}</aside>`;
  }
  function card(spec) {
    specs.push(spec); exportRows.set(spec.id,spec.rows||[]);
    return `<article class="la-chart${spec.wide?" la-chart-wide":""}" id="la-card-${spec.id}"><header><h3>${esc(spec.title)}</h3><p>${esc(spec.subtitle||`${districtName()} · ${period()}`)}</p></header><div class="la-chart-legend">${spec.legend||""}</div><div class="la-plot" data-plot="${spec.id}" role="figure" aria-label="${esc(spec.title)}"></div>${smallCountSummary(spec)}<p class="la-denominator"><b>Denominator:</b> ${esc(spec.denominator)}. <b>Satuan:</b> ${esc(unitTitle(spec.unit||"orang"))}.</p>${spec.note?notice(spec.note):""}<footer><p>${esc(spec.source||sourceLabel)} · ${esc(spec.period||period())}.</p><div><button data-csv="${spec.id}">Unduh CSV</button><button data-svg="${spec.id}">Unduh SVG</button>${spec.rows?.length>15?`<button data-expand="${spec.id}">${spec.previewGroups?(expanded.has(spec.id)?"Ringkas "+spec.previewGroups+" sektor":"Tampilkan seluruh sektor"):expanded.has(spec.id)?"Ringkas 15":"Tampilkan semua ("+spec.rows.length+")"}</button>`:""}</div></footer><details class="la-chart-table"><summary>Data, sampel, dan sumber grafik</summary><div class="la-table-wrap">${table(spec)}</div></details></article>`;
  }
  const chartRowUnit=(row,fallback)=>["%","Rp","orang","pp","kali","jam","tahun","observasi","lembaga"].includes(row.unit)?row.unit:fallback;
  function table(spec) { return `<table><thead><tr><th>Kategori</th><th>Nilai (${esc(unitTitle(spec.unit))})</th><th>Estimasi pekerja</th><th>n sampel / denominator</th><th>Sumber</th></tr></thead><tbody>${(spec.rows||[]).map(row=>`<tr><th>${esc(row.label)}</th><td>${esc(unitFmt(row.value,chartRowUnit(row,spec.unit)))}</td><td>${finite(row.workers)?fmt(row.workers):"—"}</td><td>${esc(sampleText(row,spec.unit))}${finite(row.denominator_sample_n)?"; n kelompok="+fmt(row.denominator_sample_n):""}${finite(row.origin_sample_n)?"; n asal="+fmt(row.origin_sample_n)+", n pembanding="+fmt(row.destination_sample_n):""}</td><td>${esc(sourceText(row.raw||row))}</td></tr>`).join("")}</tbody></table>`; }
  function kpi(label, value, unit, row, denominator, previous) {
    if (state.year === "delta") label += " · 2024";
    return `<article class="la-kpi"><span>${esc(label)}</span><strong>${esc(unitFmt(value,unit))}</strong><small>${esc(denominator)}</small><small>${esc(sampleText(row))}${row?.indicative?' · <b>indikatif</b>':""}</small>${finite(previous)&&finite(value)?`<span class="la-kpi-delta">${esc(unitFmt(delta(previous,value),unit==="%"?"pp":unit))} dibanding 2022</span>`:""}</article>`;
  }
  function readKpis() {
    const all=metric(data,state,"all_workers",year()),manufacturing=metric(data,state,"manufacturing",year()),tpt=metric(data,state,"tpt",year());
    const oldAll=metric(data,state,"all_workers",2022),oldManufacturing=metric(data,state,"manufacturing",2022),oldTpt=metric(data,state,"tpt",2022);
    return `<div class="la-kpis">${kpi("Seluruh pekerja",all?.workers,"orang",all,"pekerja dalam filter terpilih",state.year==="delta"?oldAll?.workers:null)}${kpi("Pekerja manufaktur",manufacturing?.workers,"orang",manufacturing,"industri pengolahan, KBLI 10–33",state.year==="delta"?oldManufacturing?.workers:null)}${kpi("Pekerja TPT",tpt?.workers,"orang",tpt,"tekstil + pakaian jadi, KBLI 13+14",state.year==="delta"?oldTpt?.workers:null)}${kpi("TPT dalam manufaktur",share(tpt,manufacturing),"%",tpt,"seluruh pekerja manufaktur pada filter sama",state.year==="delta"?share(oldTpt,oldManufacturing):null)}</div>`;
  }
  function executiveKpis(){
    const manuAll=metric(data,state,"manufacturing",year(),"all"),green=metric(data,state,"manufacturing",year(),"green"),potential=metric(data,state,"manufacturing",year(),"potential"),tpt=metric(data,state,"tpt",year());
    const wage=(state.province==="32"&&state.gender==="all"&&state.district!=="all")?jabar.tables.wages_district.find(r=>r.year===year()&&r.district_id===state.district&&r.green===state.green):null;
    const wageValue=finite(tpt?.wage)?tpt.wage:wage?.median_wage,wageN=finite(tpt?.wage)?tpt.wage_n:wage?.sample_n;
    const regions=index.districts.filter(d=>d.province===state.province).map(d=>{const m=metric(data,state,"manufacturing",year(),state.green,state.gender,d.code),t=metric(data,state,"tpt",year(),state.green,state.gender,d.code);return{name:d.name,m,t,share:share(t,m)};});
    const biggest=[...regions].filter(r=>finite(r.m?.workers)).sort((a,b)=>b.m.workers-a.m.workers)[0],highest=[...regions].filter(r=>finite(r.share)).sort((a,b)=>b.share-a.share)[0];
    const place=(label,row,value,unit,sample)=>`<article class="la-kpi"><span>${label} · ${year()}</span><strong class="la-kpi-place">${esc(row?.name||"Belum tersedia")}</strong><small>${esc(unitFmt(value,unit))} · perbandingan kab/kota ${esc(provinceName())}</small><small>${esc(sampleText(sample))}</small></article>`;
    return `<div class="la-kpis la-kpis-secondary"><article class="la-kpi"><span>Hijau / potensial hijau manufaktur · ${year()}</span><strong>${unitFmt(share(green,manuAll),"%")} / ${unitFmt(share(potential,manuAll),"%")}</strong><small>Denominator seluruh manufaktur, ${esc(index.labels.gender[state.gender])}, seluruh status hijau.</small><small>n hijau=${fmt(green?.n)}; n potensial=${fmt(potential?.n)}</small></article>${kpi("Median upah TPT nominal",wageValue,"Rp",{n:wageN},"hanya pekerja TPT dengan upah bulanan positif; data yang tersedia pada kelompok terpilih")}${place("Manufaktur terbanyak",biggest,biggest?.m?.workers,"orang",biggest?.m)}${place("Pangsa TPT tertinggi",highest,highest?.share,"%",highest?.t)}</div>`;
  }
  function sectorRows(kind, scope) {
    const base=data.sectors.filter(row=>row.kind===kind&&row.level===(state.district==="all"?"province":"district")&&(state.district==="all"||row.code===state.district)&&row.gender===state.gender&&row.green===state.green);
    const denom=metric(data,state,scope,year()),oldDenom=metric(data,state,scope,2022);
    const codes=[...new Set(base.map(row=>row.industry_code))];
    return codes.map(code=>{
      const b=base.find(row=>row.year===2022&&row.industry_code===code),a=base.find(row=>row.year===year()&&row.industry_code===code);
      const av=state.measure==="share"?share(a,denom):a?.workers,bv=state.measure==="share"?share(b,oldDenom):b?.workers;
      return {id:code,label:`${code} · ${kind==="sector17"?index.labels.sectors[code]:index.labels.kbli[code]||code}`,value:state.year==="delta"?delta(bv,av):av,workers:a?.workers,n:a?.n,indicative:a?.indicative,source:a?.source,n_2022:b?.n,n_2024:a?.n,color:["13","14"].includes(code)&&kind!=="sector17"?COLORS.potential:COLORS.all};
    }).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
  }
  function regionalRows() {
    return index.districts.filter(d=>d.province===state.province).map(d=>{
      const a=metric(data,state,state.scope,year(),state.green,state.gender,d.code),b=metric(data,state,state.scope,2022,state.green,state.gender,d.code);
      const denomScope=state.scope==="tpt"||state.scope==="textile"||state.scope==="apparel"||state.scope.startsWith("kbli_")?"manufacturing":"all_workers";
      const aDen=metric(data,state,denomScope,year(),state.green,state.gender,d.code),bDen=metric(data,state,denomScope,2022,state.green,state.gender,d.code);
      const av=state.measure==="share"?share(a,aDen):a?.workers,bv=state.measure==="share"?share(b,bDen):b?.workers;
      return {id:d.code,district:d.code,label:d.name,value:state.year==="delta"?delta(bv,av):av,workers:a?.workers,n:a?.n,n_2022:b?.n,n_2024:a?.n,source:a?.source,indicative:a?.indicative,color:d.code===state.district||d.code==="3204"?COLORS.potential:COLORS.all};
    }).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
  }
  const measureUnit=()=>state.measure==="share"?(state.year==="delta"?"pp":"%"):"orang";
  const LENSES=[["gender","Kesenjangan gender"],["pendidikan","Pendidikan"],["upah","Upah"],...(MULTI?[["perubahan","Perubahan"]]:[]),["wilayah","Bandingkan wilayah"]];
  if(!MULTI&&state.lens==="perubahan")state.lens="gender";
  const isStory=()=>state.topic==="ringkasan"&&state.mode==="story";
  function applyStoryFocus(){
    if(!isStory()||!data)return;
    state.district="all";state.green="all";state.gender="all";
    if(state.year==="delta"||!YEARS.includes(Number(state.year)))state.year=String(DEFAULT_YEAR);
    const choice=LaborProvinceStory.selectFocus({data,index,state,research});
    state.scope=choice.scope;
  }
  function storyControls(){
    const yearOptions=[...YEARS].sort((a,b)=>b-a).map(y=>[String(y),String(y)]);
    return `<div class="la-story-controls" aria-label="Pilihan cerita"><div><label for="la-province">Provinsi yang ingin dibaca</label><select id="la-province" data-field="province">${index.provinces.map(p=>`<option value="${p.code}"${p.code===state.province?" selected":""}>${esc(p.code==="31"?"DKI Jakarta":p.code==="34"?"DI Yogyakarta":p.name)}</option>`).join("")}</select><small>34 wilayah provinsi; Papua/Papua Barat sebelum pemekaran.</small></div><div><label for="la-year">Tahun Sakernas</label><select id="la-year" data-field="year">${yearOptions.map(([v,l])=>`<option value="${v}"${state.year===v?" selected":""}>${l}</option>`).join("")}</select></div><div class="la-story-tools"><button data-action="guide">Cara membaca</button><button data-action="share">Salin cerita</button></div></div>`;
  }
  function policyLinks(profile,indices){return [...new Set(indices||[])].map(i=>{const source=profile?.sources?.[i];return source?`<a class="la-policy-cite" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" title="${esc(source.title)}">[${i+1}]</a>`:"";}).join(" ");}
  function storyChart(spec,story,id,extra={}){
    const legend=spec.legendItems?spec.legendItems.map(l=>`<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join(""):spec.legend||"";
    return card({...spec,id:`story-${id}`,legend,...extra});
  }
  function storySection(id,kicker,title,body,charts,extra=""){
    return `<section class="la-story-chapter" id="story-${id}"><div class="la-story-copy"><p class="la-eyebrow">${kicker}</p><h2>${esc(title)}</h2>${body}</div>${charts}${extra}</section>`;
  }
  function storyScopeNote(scope){
    return {sector_01:"Cakupan data menggabungkan pertanian, kehutanan, dan perikanan; angka ini tidak khusus sawit, petani, nelayan, atau pekerja konservasi.",sector_02:"Cakupan data menggabungkan seluruh pertambangan dan penggalian; tidak khusus batubara, nikel, atau reklamasi.",sector_04:"Data mencakup seluruh listrik dan gas, termasuk energi fosil. Angka ini bukan jumlah pekerja energi terbarukan.",sector_09:"Akomodasi dan makan-minum adalah sebagian dari kegiatan terkait pariwisata; bukan seluruh pekerja pariwisata atau ekowisata.",sector_08:"Data mencakup transportasi dan pergudangan secara umum, bukan hanya angkutan listrik atau logistik rendah emisi.",kbli_24:"KBLI 24 mencakup seluruh industri logam dasar; bukan hanya smelter nikel, baja hijau, atau pekerja dekarbonisasi.",kbli_10:"KBLI 10 mencakup seluruh industri makanan; bukan hanya pengolahan ikan atau produk berkelanjutan.",kbli_27:"KBLI 27 mencakup seluruh industri peralatan listrik, bukan hanya perangkat energi terbarukan."}[scope]||"Angka menggambarkan seluruh pekerja dalam cakupan sektor tersebut. Status hijau tetap ditentukan oleh klasifikasi tugas KBJI, bukan nama sektor atau sertifikasi perusahaan.";
  }
  function provinceMarketStory(story){
    const m=story.market,g=m.statuses.find(r=>r.green==="green"),p=m.statuses.find(r=>r.green==="potential");
    const scope=`Seluruh pekerja · ${m.name} · Agustus ${m.year} · semua sektor`;
    const change=m.year===2024&&finite(m.previous.value)?` Jumlahnya ${m.total.value>=m.previous.value?"lebih banyak":"lebih sedikit"} ${compact(Math.abs(m.total.value-m.previous.value))} dibanding 2022.`:"";
    const statusBody=`<p>Sebelum memilih sektor, lihat seluruh pasar tenaga kerja ${esc(m.name)}. Pada Agustus ${m.year}, terdapat sekitar <strong>${compact(m.total.value)} pekerja</strong> (${esc(sampleText(m.total))}).${change} ${finite(g?.value)?`Pekerjaan hijau mencakup ${fmt(g.value,1)}% dari seluruh pekerja,`:"Pangsa pekerjaan hijau belum tersedia,"} ${finite(p?.value)?`sedangkan potensial hijau ${fmt(p.value,1)}%.`:"sedangkan pangsa potensial hijau belum tersedia."} Potensial hijau menunjukkan ruang perubahan tugas, bukan jumlah lowongan baru.</p>`;
    const statusChart=storyChart({kind:"composition",rows:m.statuses,unit:"%",title:`Status pekerjaan pada seluruh pasar tenaga kerja ${m.name}`,subtitle:scope,denominator:"seluruh pekerja provinsi, semua sektor dan gender, termasuk tidak terklasifikasi",period:`Agustus ${m.year}`,legendItems:["green","potential","non_green","unknown"].map(g=>({label:greenName(g),color:COLORS[g]})),note:"Jumlah tertimbang dan observasi survei berbeda. Total n<30 tetap tampil dengan tag sampel kecil; proporsi yang kosong bukan nol."},story,"market-status");
    const pair=(rows,g="all")=>["female","male"].map(side=>rows.find(r=>r.pair_id===g&&r.side===side));
    const [wf,wm]=pair(m.wagePairs),[ff,fm]=pair(m.formalPairs);
    const wageText=finite(wf?.value)&&finite(wm?.value)?`Median upah perempuan <strong>${money(wf.value)}</strong>, dibanding <strong>${money(wm.value)}</strong> pada laki-laki${wm.value>0?`; rasio keduanya ${fmt(100*wf.value/wm.value,1)}%`:""}.`:"Perbandingan median upah perempuan dan laki-laki belum tersedia lengkap.";
    const formalText=finite(ff?.value)&&finite(fm?.value)?` Proporsi pekerja formal adalah ${fmt(ff.value,1)}% pada perempuan dan ${fmt(fm.value,1)}% pada laki-laki.`:" Rincian formalitas menurut gender belum tersedia lengkap.";
    const qualityBody=`<p>${finite(m.wage.value)?`Median pendapatan bulanan tercatat seluruh pekerja mencapai <strong>${money(m.wage.value)}</strong> (${esc(sampleText(m.wage))}). `:""}${wageText}${formalText}</p><p>Grafik memisahkan status hijau agar perbedaan komposisi tidak tertutup angka rata-rata provinsi. Selisih median belum disesuaikan untuk jam kerja, jabatan, dan pendidikan; status hijau juga tidak otomatis berarti pekerjaan formal atau upah lebih tinggi.</p>`;
    const chartPair=(ids,prefix)=>`<div class="la-story-chart-pair">${ids.map((id,i)=>storyChart(m.template(id)[0],story,`${prefix}-${i}`)).join("")}</div>`;
    const sd=m.education.find(r=>r.green==="potential"&&r.category==="sd"),tertiary=m.education.find(r=>r.green==="potential"&&r.category==="tertiary");
    const eduBody=`<p>${finite(sd?.value)?`Di antara pekerja potensial hijau, <strong>${fmt(sd.value,1)}%</strong> berpendidikan maksimal SD. `:""}${finite(tertiary?.value)?`Porsi lulusan perguruan tinggi pada kelompok yang sama adalah ${fmt(tertiary.value,1)}%. `:""}Bandingkan komposisi pendidikan perempuan dan laki-laki pada setiap status hijau untuk membaca bekal pendidikan calon peserta pelatihan.</p><p>Pendidikan formal merupakan konteks perencanaan pelatihan, bukan pengukuran keterampilan hijau aktual. Tabulasi silang upah × pendidikan belum tersedia pada paket ini; grafik upah dan pendidikan dibaca sebagai dua profil terpisah.</p>`;
    return storySection("pasar","01 · Seluruh pasar tenaga kerja",`Bagaimana posisi pekerjaan hijau di ${m.name}?`,statusBody,statusChart)+storySection("kualitas-provinsi","02 · Upah, gender dan kualitas pekerjaan","Apakah kondisi perempuan dan laki-laki berbeda?",qualityBody,chartPair(["17","14"],"market-quality"))+storySection("pendidikan-provinsi","03 · Pendidikan seluruh pekerja","Bekal pendidikan untuk perubahan tugas dan pelatihan",eduBody,storyChart(m.template("13")[0],story,"market-education"));
  }
  function provinceStory(){
    const s=LaborProvinceStory.build({data,national:nationalData,jabar,index,state:{...state,place:provinceName()},research});
    storyModel=s;
    const profile=s.selection.profile,focus=s.selection.selected;
    const scopeRows=[...Object.keys(index.labels.scopes),...new Set(data.sectors.map(r=>r.scope))].filter((v,i,a)=>a.indexOf(v)===i&&!["sector_03","kbli_13","kbli_14"].includes(v));
    const focusTitle=focus?.label||s.dataLabel;
    const focusChoices=`<div class="la-story-focuses" aria-label="Lensa transisi daerah">${s.selection.candidates.map(c=>`<button data-story-focus="${c.scope}" aria-pressed="${s.scope===c.scope}"><strong>${esc(c.label)}</strong><span>${esc(c.dataLabel)}</span><small>${finite(c.metric?.workers)?compact(c.metric.workers)+" pekerja · ":""}${finite(c.metric?.n)?"n="+fmt(c.metric.n)+(c.metric.n>0&&c.metric.n<30?" · indikatif":""):"n tidak tersedia"}${!c.storyReady?" · rincian terbatas":""}</small></button>`).join("")}</div>`;
    const focusDetails=`<details class="la-story-focus-details"><summary>${state.focusMode==="manual"?"Fokus dipilih sendiri":"Fokus dipilih otomatis"} · alasan dan pilihan sektor lain</summary><p>${esc(research.meta.selection_method)}</p><p>Tahun jangkar ${DEFAULT_YEAR} mengikuti data yang tersedia dalam edisi ini. Urutan lensa adalah hasil kurasi analitis, bukan daftar prioritas resmi pemerintah.</p><label for="la-scope">Baca sektor lain</label><select id="la-scope" data-field="storyScope">${scopeRows.map(scope=>`<option value="${scope}"${scope===s.scope?" selected":""}>${esc(scopeName(scope))}</option>`).join("")}</select><button data-story-auto>Ikuti fokus daerah</button></details>`;
    const focusBanner=`<div class="la-story-focus-banner"><div><small>Lensa transisi yang sedang dibaca</small><h2>${esc(focusTitle)}</h2><p>Cakupan angka: <strong>${esc(s.dataLabel)}</strong></p></div><span>${state.focusMode==="manual"?"Pilihan Anda":"Disarankan untuk daerah ini"}</span></div>`;
    const geographyNote=profile?.geography_note?notice(profile.geography_note,"warning"):"";
    const basis=s.basis.slice(0,3),basisText=basis.length?basis.map((r,i)=>`${i?"disusul ":""}<strong>${esc(r.label)}</strong> (${finite(r.share)?fmt(r.share,1)+"% dari seluruh pekerja":compact(r.workers)+" pekerja"})`).join(", "):"Rincian struktur sektor belum tersedia.";
    const basisBody=`<p>Pada Agustus ${s.year}, sektor dengan jumlah pekerja terbesar ialah ${basisText}. Basis ini memberi gambaran di mana sebagian besar pekerja berada; prioritas transisi juga perlu mempertimbangkan teknologi, sumber daya, dan arah kebijakan daerah.</p>`;
    const basisSpec=s.template("27")[0];
    const basisChart=storyChart(basisSpec,s,"basis",{title:`Skala pekerjaan dan status hijau berbeda antar sektor di ${s.name}`,previewGroups:8,subtitle:basisSpec.subtitle+" · "+(expanded.has("story-basis")?"seluruh sektor yang tersedia":"hingga delapan sektor terbesar"),note:"Delapan sektor dengan jumlah pekerja terbesar ditampilkan lebih dahulu; tabel dan CSV memuat seluruh sektor. Batang = jumlah pekerja, titik = pangsa hijau/potensial. Tidak semua proporsi dapat ditampilkan pada sampel kecil."});
    const policyBody=`<p>${esc(profile?.context||"Konteks kebijakan daerah belum ditinjau. Fokus sementara mengikuti basis pekerjaan yang tersedia.")} ${policyLinks(profile,profile?.sources?.map((_,i)=>i))}</p><p>${esc(focus?.rationale||"Sektor ini dipilih untuk membaca kondisi pekerja. Pilihan analisis ini tidak dinyatakan sebagai prioritas kebijakan daerah.")} ${policyLinks(profile,focus?.source_indices)}</p>`;
    const focusNumbers=`<p>Dalam cakupan <strong>${esc(s.dataLabel)}</strong>, tercatat sekitar <strong>${compact(s.focus?.workers)} pekerja</strong>${finite(s.provinceShare)?`, setara ${fmt(s.provinceShare,1)}% dari seluruh pekerja provinsi`:""} pada ${s.year}. ${esc(sampleText(s.focus))}.${finite(s.nationalShare)?` Sebagai pembanding, pangsa sektor yang sama pada pekerjaan nasional adalah ${fmt(s.nationalShare,1)}%.`:""}</p>`;
    const statusPotential=s.statuses.find(r=>r.green==="potential"),statusGreen=s.statuses.find(r=>r.green==="green");
    const statusBody=`<p>${finite(statusPotential?.value)?`Pekerjaan potensial hijau mencakup <strong>${fmt(statusPotential.value,1)}%</strong> pekerja sektor ini.`:"Pangsa potensial hijau belum dapat ditampilkan pada kombinasi ini."} ${finite(statusGreen?.value)?`Pangsa yang tergolong hijau adalah <strong>${fmt(statusGreen.value,1)}%</strong>.`:"Pangsa hijau yang kosong tidak berarti tidak ada pekerja hijau; periksa ukuran sampel dan sumbernya."} Klasifikasi ini berbasis tugas pekerjaan, sehingga sektor yang relevan bagi transisi belum tentu sudah memiliki proses produksi hijau.</p>`;
    const statusChart=s.statuses.some(r=>finite(r.value)||finite(r.workers))?storyChart({kind:"composition",rows:s.statuses,unit:"%",title:`Bagaimana status pekerjaan pada ${s.dataLabel}?`,subtitle:`${s.name} · Agustus ${s.year} · semua gender`,denominator:"seluruh pekerja pada sektor dan provinsi yang sama, termasuk tidak terklasifikasi",period:`Agustus ${s.year}`,legendItems:["non_green","potential","green","unknown"].map(g=>({label:greenName(g),color:COLORS[g]})),note:"Arsiran menunjukkan proporsi yang tidak tersedia/ditampilkan, bukan kategori baru. Persentase tidak dinormalisasi ulang; total sampel <30 hanya tersedia secara indikatif."},s,"status"):notice("Komposisi status pada sektor ini belum dapat digambarkan. Total pekerja tetap tersedia bila sumber mendukung; proporsi bersampel kecil tidak ditampilkan.");
    const leading=s.countyRows.slice(0,3),whereText=leading.length?`Jumlah pekerja sektor ini terbesar pada wilayah yang datanya tersedia: ${leading.map(r=>`<strong>${esc(r.label)}</strong> (${compact(r.value)}${r.indicative?", n<30 · indikatif":""})`).join(", ")}.`:"Rincian kabupaten/kota belum tersedia.";
    const dependence=s.mostDependent?` Dilihat dari pangsa terhadap ${esc(s.countyDenominatorLabel)}, ${esc(s.mostDependent.label)} memiliki pangsa tertinggi yang dapat ditampilkan, ${fmt(s.mostDependent.share,1)}%.`:"";
    const map=s.template("18")[0];map.rows=map.rows.map(row=>({...row,label:s.countyRows.find(c=>c.id===row.id)?.label||row.label}));const countyChart={kind:"lollipop",rows:s.countyRows.slice(0,8),unit:"orang",title:"Wilayah dengan jumlah pekerja sektor terbesar",subtitle:`${s.name} · ${s.dataLabel} · Agustus ${s.year}`,denominator:"jumlah pekerja dalam sektor pilihan di masing-masing kab/kota",period:`Agustus ${s.year}`,note:"Peringkat menggunakan total yang tersedia. n<30 bersifat indikatif. Peta memakai pangsa pada kab/kota, sehingga urutannya dapat berbeda dari jumlah pekerja."};
    const locationCharts=`<div class="la-story-chart-pair">${storyChart(map,s,"map",{readOnly:true})}${storyChart(countyChart,s,"counties")}</div>`;
    const formalRows=s.formalFact?.rows||[],formalGroup=s.formalFact?.pair_id;
    const formalSample=formalRows.map(r=>r.denominator_sample_n??r.n);
    const genderBody=s.formalFact?`<p>Pada kelompok ${esc(greenName(formalGroup).toLowerCase())}, proporsi pekerja perempuan yang bekerja secara formal mencapai <strong>${fmt(formalRows[0].value,1)}%</strong>, sedangkan laki-laki <strong>${fmt(formalRows[1].value,1)}%</strong>. ${formalSample.every(finite)?`Kelompok perempuan dan laki-laki masing-masing mencakup ${fmt(formalSample[0])} dan ${fmt(formalSample[1])} observasi survei. `:""}Perbedaan deskriptif ini membuka pertanyaan tentang pembagian jabatan dan hubungan kerja; agregat ini belum menjelaskan penyebab atau signifikansi statistiknya.</p>`:`<p>${s.quality?.lens==="komposisi gender"?"Rincian formalitas menurut gender belum tersedia lengkap. Grafik berikut menunjukkan komposisi perempuan dan laki-laki dalam kelompok status pekerjaan, sehingga pembaca tetap dapat melihat siapa yang bekerja di sektor ini.":"Pasangan indikator menurut gender belum tersedia cukup rinci pada sektor ini. Keterbatasan ini tidak membuktikan ada atau tidak adanya kesenjangan."}</p>`;
    const genderCharts=s.quality?s.quality.specs.filter(spec=>spec.rows.some(r=>finite(r.value))).map((spec,i)=>storyChart(spec,s,`gender-${i}`)).join(""):"";
    const educationRows=s.educationFact?.rows||[];
    const educationBody=`<p>${s.educationFact?`Pada kelompok ${esc(greenName(s.educationFact.pair_id).toLowerCase())}, ${fmt(educationRows[0].value,1)}% pekerja perempuan berpendidikan maksimal SD, dibanding ${fmt(educationRows[1].value,1)}% pekerja laki-laki. Ini adalah perbedaan komposisi di antara kelompok yang datanya tersedia. `:""}Komposisi pendidikan memberi konteks bagi perencanaan pelatihan. Jenjang sekolah tidak mengukur keterampilan hijau aktual; hubungan pendidikan dengan upah memerlukan tabulasi silang yang sesuai.</p>${!s.education?"<p class=\"la-story-data-gap\">Rincian pendidikan dalam kelompok status hijau belum tersedia. Tabel tambahan diperlukan sebelum menyusun kesimpulan tentang ketimpangan pendidikan pada sektor ini.</p>":""}`;
    const educationCharts=s.education?s.education.specs.filter(spec=>spec.rows.some(r=>finite(r.value))).map((spec,i)=>storyChart(spec,s,`education-${i}`)).join(""):"";
    const changed=s.changes.find(c=>c.indicator==="workers");
    const changeText=!MULTI?"":finite(changed?.diff)?changed.diff===0?"Estimasi jumlah pekerja sektor ini sama pada 2022. ":`Antara 2022, total pekerja sektor ini ${changed.diff>0?"bertambah":"berkurang"} sekitar <strong>${compact(Math.abs(changed.diff))} orang</strong>. `:"Perbandingan jumlah pekerja dua tahun belum tersedia lengkap. ";
    const wageText=finite(s.overallWage.value)?`Median pendapatan bulanan tercatat pada ${s.year} sekitar <strong>${money(s.overallWage.value)}</strong> (${esc(sampleText(s.overallWage))}). `:"Median upah gabungan sektor ini belum tersedia pada sumber. ";
    const wageRows=s.wageFact?.rows||[];
    const wageDetail=s.wageFact?`Pada kelompok ${esc(greenName(s.wageFact.pair_id).toLowerCase())}, median upah perempuan ${money(wageRows[0].value)}, sedangkan laki-laki ${money(wageRows[1].value)}. ${wageRows[1].value>0?`Median perempuan setara ${fmt(100*wageRows[0].value/wageRows[1].value,1)}% dari median laki-laki. `:""}${wageRows.some(r=>!finite(r.n))?"Jumlah observasi upah menurut gender belum dicantumkan lengkap pada sumber. ":""}Selisih ini belum disesuaikan untuk jam kerja, jabatan, dan pendidikan; bukan ukuran upah untuk pekerjaan yang sama.`:"Perbandingan upah menurut gender belum tersedia lengkap.";
    const wageBody=`<p>${changeText}${wageText}${wageDetail}</p><p>${MULTI?"Dua Sakernas ini bukan panel pekerja. Selisih tidak membuktikan pekerja yang sama berpindah. ":""}Upah masih nominal dan belum disesuaikan biaya hidup; perbedaan kelompok tidak menunjukkan sebab-akibat.</p>`;
    const wageCharts=s.wage.map((spec,i)=>storyChart(spec,s,`wage-${i}`)).join("");
    const chapters=[
      storySection("basis","04 · Basis sektor",basis[0]&&finite(basis[0].share)?`${basis[0].label} menampung ${fmt(basis[0].share,1)}% pekerja ${s.name}`:`Dari mana cerita ${s.name} dimulai?`,basisBody,basisChart),
      storySection("fokus","05 · Arah transisi sektor",`Mengapa membaca ${focusTitle.toLowerCase()}?`,policyBody+focusNumbers+`<p class="la-story-scope-note">${esc(storyScopeNote(s.scope))}</p>`+statusBody,statusChart),
      storySection("wilayah","06 · Sebaran pekerjaan sektor",leading[0]?.n>=30?`Jumlah pekerja sektor terbesar tercatat di ${leading[0].label}`:"Jumlah pekerja dan ketergantungan wilayah menjawab pertanyaan berbeda",`<p>${whereText}${dependence}</p>`,locationCharts),
      storySection("gender","07 · Pekerja di sektor fokus",s.formalFact?.title.replace(/^Pada /,"Pada kelompok ")||"Membaca perbedaan kondisi perempuan dan laki-laki",genderBody,genderCharts),
      storySection("pendidikan","08 · Pendidikan di sektor fokus",s.educationFact?.title.replace(/^Pada /,"Pada kelompok ")||"Apa bekal pendidikan pekerjanya?",educationBody,educationCharts),
      storySection("upah","09 · Upah sektor",finite(s.overallWage.value)?`Median upah sektor ini ${money(s.overallWage.value)} pada ${s.year}`:"Apa yang berubah, dan bagaimana membaca imbalan kerjanya?",wageBody,wageCharts),
      storySection("lapangan","10 · Langkah berikutnya","Pertanyaan yang perlu dibawa ke lapangan",`<ol>${s.questions.map(q=>`<li>${esc(q)}</li>`).join("")}</ol>`,"")
    ].join("");
    const sources=`<section class="la-story-sources"><h2>Sumber dan batas pembacaan</h2><p>Angka: Sakernas Agustus ${YEARS.join(" dan ")}, BPS; diolah SETARA. Konteks kebijakan ditinjau ${esc(research.meta.reviewed_at)}. Kebijakan yang terbit sesudah survei digunakan sebagai konteks arah transisi, bukan penjelasan kausal kondisi pekerja.</p><ol>${(profile?.sources||[]).map(source=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a><span>${esc(source.publisher)}${source.date?" · "+esc(source.date):""}</span>${source.verification||source.access_note?`<small>${esc(source.verification||source.access_note)}</small>`:""}</li>`).join("")}</ol><details><summary>Angka pembentuk cerita dan sampelnya</summary><div class="la-table-wrap">${table({rows:[{...s.market.total,label:"Seluruh pasar tenaga kerja provinsi"},...s.market.statuses.map(r=>({...r,label:"Pasar provinsi · "+r.label})),...s.market.wagePairs,...s.market.formalPairs,...s.evidence],unit:"satuan per baris"})}</div></details><p>SE, CI dan CV tidak tersedia pada paket ini. Cerita tidak memberi kesimpulan signifikansi statistik atau sebab-akibat.</p><button data-action="method">Definisi lengkap</button></section>`;
    const navigation=`<nav class="la-story-toc" aria-label="Alur cerita">${[["pasar","Pasar tenaga kerja"],["kualitas-provinsi","Upah & gender"],["pendidikan-provinsi","Pendidikan"],["sektor","Fokus sektor"],["basis","Basis sektor"],["fokus","Arah transisi"],["wilayah","Wilayah"],["gender","Gender sektor"],["pendidikan","Pendidikan sektor"],["upah","Upah sektor"]].map(([id,title])=>`<a href="#story-${id}" data-story-jump="story-${id}">${title}</a>`).join("")}</nav>`;
    return `<article class="la-province-story">${storyControls()}${geographyNote}<div class="la-story-opening"><p>Mulai dari seluruh pasar tenaga kerja provinsi: status hijau, upah, gender, pendidikan, dan formalitas. Setelah itu, telusuri sektor yang relevan bagi arah transisi daerah.</p></div>${navigation}${provinceMarketStory(s)}<section class="la-story-sector-entry" id="story-sektor"><h2>Dari gambaran provinsi ke sektor fokus</h2><p>Bagian di atas mencakup semua sektor. Bagian berikut mempersempit analisis ke sektor pilihan; angka dan denominator mengikuti cakupan sektor tersebut.</p>${focusBanner}${focusChoices}${focusDetails}</section>${chapters}${sources}<div class="la-story-explore"><h2>Ingin menelusuri pertanyaan lain?</h2><p>Buka data yang lebih rinci setelah membaca konteks provinsi.</p><button data-analysis-mode="graphs">Jelajahi seluruh grafik</button><button data-analysis-mode="insights">Bandingkan kesenjangan dan wilayah</button></div></article>`;
  }
  function buildInsights(){
    const selection={...state,place:districtName(),scopeLabel:scopeName(state.scope)};
    if(state.mode==="insights"&&["gender","pendidikan","upah"].includes(state.lens))selection.gender="all";
    return LaborInsights.build({data,jabar,index,state:selection,reference,referenceName});
  }
  function factEvidence(fact){
    const rows=fact.rows.map(r=>({...r,label:r.label||`${r.year} · ${greenName(r.green)} · ${index.labels.gender[r.gender]}`,geography:r.geography||districtName()}));
    return `<details class="la-fact-evidence"><summary>Lihat angka dan sumber</summary>${table({rows,unit:rows[0]?.unit||"%"})}<p>${esc(rows[0]?.denominator||"")}</p></details>`;
  }
  function storyCards(model){
    return `<div class="la-stories" aria-label="Tiga temuan terpilih">${model.selected.map((f,i)=>`<article><small>${String(i+1).padStart(2,"0")} · ${esc(LENSES.find(l=>l[0]===f.lens)?.[1]||f.lens)}</small><h2>${esc(f.title)}</h2><p>${esc(f.description)}</p><button data-evidence="${f.id}">Lihat grafik →</button></article>`).join("")}</div>`;
  }
  function indicatorOptions(selected,keys){return keys.map(key=>`<option value="${key}"${selected===key?" selected":""}>${esc(LaborInsights.INDICATORS[key].label)}</option>`).join("");}
  function analyticalChart(model){
    let rows=[],title,unit="%",denominator,note,legend,indicator,id="insight-main";
    const legendGender='<span><i style="background:#d8634f"></i>Perempuan</span><span><i style="background:#003a5d"></i>Laki-laki</span>';
    if(["gender","pendidikan","upah"].includes(state.lens)){
      indicator=state.lens==="gender"?state.gapIndicator:state.lens==="pendidikan"?"education":"wage";
      const info=LaborInsights.INDICATORS[indicator];
      rows=model.genderPairs[indicator]||[];unit=info.unit;denominator=info.denominator;legend=legendGender;
      const fact=model.facts.find(f=>f.id===`gender-${indicator}`);
      title=fact?.title||(state.lens==="pendidikan"?`Bagaimana pangsa pendidikan ${LaborInsights.EDUCATION[state.education]} berbeda menurut gender?`:`Bagaimana ${info.label.toLowerCase()} berbeda menurut gender?`);
      note=indicator==="wage"?"Selisih = median perempuan − median laki-laki. Pendapatan nominal; agregat Kanal 1 mencakup nilai nol, sedangkan tabel TPT memakai pendapatan positif. Belum disesuaikan untuk jam kerja, pendidikan, dan jabatan; bukan upah untuk pekerjaan yang sama. n upah yang tidak dicantumkan tetap ditandai tidak tersedia.":indicator==="education"?"Selisih = perempuan − laki-laki dalam poin persentase. Denominator masing-masing seluruh pekerja dalam kelompok yang sama. Pendidikan formal belum mengukur keterampilan hijau atau akses pendidikan.":"Selisih = perempuan − laki-laki dalam poin persentase. Kedua gender ditampilkan agar perbandingan tetap utuh. Pangsa hijau/potensial selalu memakai seluruh status sebagai denominator. Data tidak tersedia tidak dianggap nol.";
    }else if(state.lens==="wilayah"){
      indicator=state.compareIndicator;const info=LaborInsights.INDICATORS[indicator],c=model.comparison.find(c=>c.indicator===indicator);
      rows=c?[c.own,c.other]:[];title=model.facts.find(f=>f.id===`region-${indicator}`)?.title||`${info.label}: ${districtName()} dan ${referenceName}`;unit=info.unit;denominator=info.denominator;
      legend=`<span><i style="background:#003a5d"></i>${esc(districtName())}</span><span><i style="background:#cc9e42"></i>${esc(referenceName)}</span>`;
      note=`Selisih = wilayah terpilih − pembanding. Pembanding ${referenceName} mencakup seluruh wilayahnya. Jika mencakup wilayah terpilih, ini perbandingan terhadap agregat yang juga memuat wilayah tersebut. ${indicator==="wage"?"Median upah nominal; perbedaan bukan imbal hasil pindah kerja.":"Sektor, tahun, gender, dan definisi indikator disamakan."}`;
    }else{
      indicator=state.changeIndicator;const info=LaborInsights.INDICATORS[indicator],c=model.changes.find(c=>c.indicator===indicator);
      rows=c?[{...c.a,label:"2022",pair_id:indicator,pair_label:info.label,side:"2022",color:"#94b8d1"},{...c.b,label:"2024",pair_id:indicator,pair_label:info.label,side:"2024",color:"#003a5d"}]:[];
      title=validValue(c?.diff)?`${info.label} ${c.diff===0?"tetap":c.diff>0?"bertambah":"berkurang"} ${unitFmt(Math.abs(c.diff),info.unit==="%"?"pp":info.unit)} antara 2022`:`Bagaimana ${info.label.toLowerCase()} berubah antara 2022?`;
      unit=info.unit;denominator=info.denominator;legend='<span><i style="background:#94b8d1"></i>2022</span><span><i style="background:#003a5d"></i>2024</span>';
      note="Selisih = 2024 − 2022. Dua survei potong lintang, bukan panel pekerja. Perubahan belum membuktikan perpindahan individu, otomasi, atau dampak kebijakan. Nilai upah masih nominal.";
    }
    return card({id,kind:"paired",title,subtitle:`${scopeName(state.scope)} · ${districtName()} · ${state.lens==="perubahan"?"Agustus 2022":`Agustus ${model.year}`} · ${["gender","pendidikan","upah"].includes(state.lens)?"perempuan dan laki-laki":index.labels.gender[state.gender]}`,rows,unit,denominator,legend,note,reverseDifference:state.lens==="perubahan",period:state.lens==="perubahan"?"Agustus 2022":`Agustus ${model.year}`});
  }
  const validValue=value=>LaborInsights.valid(value);
  function assistantPanel(model){
    const focus=model.facts.filter(f=>f.lens===(assistantAnswer||state.lens));
    const preferred=state.lens==="gender"?`gender-${state.gapIndicator}`:state.lens==="pendidikan"?"gender-education":state.lens==="upah"?"gender-wage":state.lens==="wilayah"?`region-${state.compareIndicator}`:`change-${state.changeIndicator}`;
    const facts=[...focus.filter(f=>f.id===preferred),...focus.filter(f=>f.id!==preferred)].slice(0,1);
    return `<aside class="la-assistant" aria-label="Asisten temuan"><div class="la-assistant-head">${icon("data")}<div><h2>Asisten temuan</h2><small>Ringkasan otomatis dari data pilihan Anda</small></div></div><p>Fokus narasi: <b>${esc(scopeName(state.scope))}</b> di ${esc(districtName())}, ${model.year}. Telusuri temuan dan buka bukti angkanya.</p><div class="la-ask-buttons">${[["gender","Kesenjangan gender?"],["pendidikan","Bagaimana pendidikannya?"],["upah","Bagaimana upahnya?"],["wilayah","Bandingkan wilayah"],["perubahan","Apa yang berubah?"]].map(([lens,label])=>`<button data-ask="${lens}" aria-pressed="${assistantAnswer===lens}">${label}</button>`).join("")}</div><div class="la-answer" aria-live="polite">${facts.length?facts.map(f=>`<article><h3>${esc(f.title)}</h3><p>${esc(f.description)}</p>${factEvidence(f)}<p class="la-followup"><b>Untuk lapangan:</b> ${esc(f.question)}</p><button data-evidence="${f.id}">Buka grafik terkait →</button></article>`).join(""):`<p>Belum ada pasangan angka yang cukup untuk menjelaskan ${esc(LENSES.find(l=>l[0]===assistantAnswer)?.[1]||"pertanyaan ini")} pada kombinasi ini. Nilai kosong bukan nol. Coba tingkat provinsi atau sektor yang memiliki rincian.</p>`}</div><details><summary>Apa yang belum bisa disimpulkan?</summary><p>Asisten merangkai fakta terhitung, bukan percakapan AI bebas. Data belum mendukung kesimpulan sebab-akibat, diskriminasi untuk pekerjaan yang sama, atau signifikansi statistik. Distribusi upah dan hubungan upah–pendidikan membutuhkan tabulasi tambahan.</p></details></aside>`;
  }
  function overviewInsights(){
    insightModel=buildInsights();
    const model=insightModel,keys=["formal","green_share","potential_share","wage","full_time"];
    const lensOptions=`<div class="la-lens-options">${state.lens==="gender"?`<label for="la-gap">Yang dibandingkan</label><select id="la-gap" data-field="gapIndicator">${indicatorOptions(state.gapIndicator,keys)}</select>`:""}${state.lens==="pendidikan"?`<label for="la-education">Kelompok pendidikan</label><select id="la-education" data-field="education">${Object.entries(LaborInsights.EDUCATION).map(([value,label])=>`<option value="${value}"${state.education===value?" selected":""}>${label}</option>`).join("")}</select>`:""}${state.lens==="wilayah"?`<label for="la-compare-indicator">Indikator</label><select id="la-compare-indicator" data-field="compareIndicator">${indicatorOptions(state.compareIndicator,["potential_share","green_share","formal","wage","education","workers"])}</select>`:""}${state.lens==="perubahan"?`<label for="la-change-indicator">Indikator</label><select id="la-change-indicator" data-field="changeIndicator">${indicatorOptions(state.changeIndicator,["workers","potential_share","green_share","formal","wage","full_time"])}</select>`:""}${["pendidikan","wilayah"].includes(state.lens)&&state.compareIndicator==="education"&&state.lens!=="pendidikan"?`<label for="la-education">Pendidikan</label><select id="la-education" data-field="education">${Object.entries(LaborInsights.EDUCATION).map(([value,label])=>`<option value="${value}"${state.education===value?" selected":""}>${label}</option>`).join("")}</select>`:""}<span>${state.lens==="perubahan"?"Dua tahun dibandingkan sekaligus":state.year==="delta"?"Lensa ini menunjukkan posisi 2024; buka Perubahan untuk dua tahun":"Pilih pertanyaan untuk membaca grafik"}</span></div>`;
    const groups=state.green==="all"?["all","green","potential","non_green"]:[state.green];
    const wages=groups.map(g=>({...model.read("wage",{green:g}),label:greenName(g),color:COLORS[g],geography:districtName()}));
    const wageChart=state.lens==="upah"?card({id:"insight-wage-status",title:"Bandingkan median upah antarstatus pekerjaan",subtitle:`${scopeName(state.scope)} · ${districtName()} · ${model.year} · semua gender`,rows:wages,unit:"Rp",denominator:LaborInsights.INDICATORS.wage.denominator,period:`Agustus ${model.year}`,note:"Median kelompok dihitung pada sumber. Median seluruh status tidak dihitung sebagai rata-rata median kelompok. Perbedaan belum disesuaikan dengan karakteristik pekerja."}):"";
    return storyCards(model)+`<nav class="la-lenses" aria-label="Lensa analisis">${LENSES.map(([lens,label])=>`<button data-lens="${lens}" aria-pressed="${state.lens===lens}">${label}</button>`).join("")}</nav>${lensOptions}<div class="la-analysis-layout"><div class="la-analysis-charts">${analyticalChart(model)}${wageChart}<details class="la-coverage"><summary>Ketersediaan indikator pada pilihan ini</summary><p>Angka hanya ditampilkan bila sumber mendukung kombinasi tersebut. n indikator yang tidak dicantumkan tidak diganti dengan n seluruh kelompok.</p><ul>${Object.entries(model.genderPairs).map(([indicator,rows])=>`<li>${esc(LaborInsights.INDICATORS[indicator].label)}: ${rows.filter(r=>finite(r.value)).length} dari ${rows.length} titik gender tersedia</li>`).join("")}</ul></details></div>${assistantPanel(model)}</div><details class="la-context-extra"><summary>Konteks tambahan: skala pekerjaan dan struktur industri</summary>${overviewCatalog()}</details>`;
  }
  function overview(){
    if(state.mode==="story")return provinceStory();
    const toggle=`<div class="la-analysis-mode"><button data-analysis-mode="story">Cerita provinsi</button><button data-analysis-mode="graphs" aria-pressed="${state.mode==="graphs"}">Grafik analisis · 29 acuan</button><button data-analysis-mode="insights" aria-pressed="${state.mode==="insights"}">Jelajah temuan</button></div>`;
    if(state.mode==="insights")return toggle+overviewInsights();
    insightModel=buildInsights();
    const context={data,national:nationalData,jabar,index,state:{...state,place:districtName(),scopeLabel:scopeName(state.scope),provinceName:provinceName()}};
    const chartSpecs=LaborChartTemplates.build(context);
    const catalog=LaborChartTemplates.catalog,groups=[...new Set(catalog.map(c=>c.group))],selected=catalog.find(c=>c.id===state.chart);
    const selector=`<div class="la-chart-picker"><div><label for="la-reference-chart">Pilih grafik analisis</label><select id="la-reference-chart" data-field="chart">${groups.map(g=>`<optgroup label="${g}">${catalog.filter(c=>c.group===g).map(c=>`<option value="${c.id}"${c.id===state.chart?" selected":""}>${c.id} · ${c.title}</option>`).join("")}</optgroup>`).join("")}</select></div><button data-chart-step="prev"${state.chart==="01"?" disabled":""}>← Sebelumnya</button><button data-chart-step="next"${state.chart==="29"?" disabled":""}>Berikutnya →</button></div>`;
    const note=`<p class="la-reference-note">Acuan ${state.chart} dari 29 · ${esc(selected.group)}. Susunan mengikuti grafik Labor Analysis; angka mengikuti geografi dan cakupan yang tertulis pada grafik.${state.year==="delta"?" Tampilan acuan menunjukkan posisi 2024. Gunakan Jelajah temuan → Perubahan untuk membandingkan 2022.":""}</p>`;
    return toggle+selector+note+`<div class="la-analysis-layout"><div class="la-analysis-charts">${chartSpecs.map(spec=>card({...spec,legend:(spec.legendItems||[]).map(l=>`<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join("" )})).join("")}</div>${assistantPanel(insightModel)}</div>`;
  }
  function overviewCatalog() {
    const rows=sectorRows("manufacturing_kbli2","manufacturing");
    const allSectors=sectorRows("sector17","all_workers");
    const textile=rows.find(r=>r.id==="13"),apparel=rows.find(r=>r.id==="14"),tptShare=state.measure==="share"&&finite(textile?.value)&&finite(apparel?.value)?textile.value+apparel.value:null;
    return readKpis()+executiveKpis()+`<div class="la-chart-grid">${card({id:"manufacturing",title:state.year==="delta"?"Bagian manufaktur mana yang bertambah atau berkurang?":finite(tptShare)?`Tekstil dan pakaian jadi menyerap ${fmt(tptShare,1)}% pekerja manufaktur`:"Tekstil dan pakaian jadi dalam struktur manufaktur",subtitle:population("manufacturing")+" · "+period(),rows,unit:measureUnit(),denominator:state.measure==="share"?"seluruh pekerja manufaktur dalam geografi, gender, dan status yang sama":"tidak berlaku untuk jumlah; cakupan industri pengolahan",legend:'<span><i style="background:#cc9e42"></i>Tekstil/pakaian jadi</span><span><i style="background:#003a5d"></i>Manufaktur lainnya</span>',note:"KBLI 13 dan 14 adalah dua industri berbeda. Pangsa masing-masing memakai seluruh industri pengolahan sebagai denominator."})}${card({id:"sectors",title:"Seberapa besar manufaktur di antara 17 lapangan usaha?",subtitle:population("all_workers")+" · "+period(),rows:allSectors,unit:measureUnit(),denominator:state.measure==="share"?"seluruh pekerja dalam filter yang sama":"tidak berlaku untuk jumlah; seluruh lapangan usaha"})}</div>`;
  }
  function geography() {
    const rows=regionalRows(),denom=state.scope==="tpt"||state.scope==="textile"||state.scope==="apparel"||state.scope.startsWith("kbli_")?"seluruh pekerja manufaktur di kab/kota yang sama":"seluruh pekerja di kab/kota yang sama";
    const subtitle=`${provinceName()} · ${period()} · perbandingan seluruh kabupaten/kota · ${index.labels.gender[state.gender]} · ${greenName(state.green)}`;
    return readKpis()+notice("Klik kabupaten/kota pada peta atau batang untuk memperbarui konteks. Emas menandai Kabupaten Bandung/wilayah terpilih; nilai kosong bukan nol.")+(state.scope==="all_workers"&&state.measure==="share"?notice("Pangsa seluruh pekerja terhadap seluruh pekerja selalu 100%. Pilih suatu industri atau Jumlah pekerja untuk perbandingan wilayah yang lebih informatif.","warning"):"")+`<div class="la-chart-grid">${card({id:"map",kind:"map",title:state.year==="delta"?"Perubahan industri berbeda antarwilayah":"Di kabupaten/kota mana pekerjaan ini terkonsentrasi?",subtitle,rows,unit:measureUnit(),denominator:state.measure==="share"?denom:"tidak berlaku untuk jumlah",note:"Perubahan dua survei potong lintang tidak membuktikan relokasi perusahaan atau perpindahan pekerja yang sama."})}${card({id:"districts",title:`Bandingkan ${scopeName(state.scope).toLowerCase()} per kabupaten/kota`,subtitle,rows,unit:measureUnit(),denominator:state.measure==="share"?denom:"tidak berlaku untuk jumlah",note:"Peringkat hanya menggunakan angka yang tersedia. Sampel kecil bisa membuat perkiraan daerah kurang teliti."})}</div>`;
  }
  function greenComposition() {
    const years=state.year==="delta"?[2022,2024]:[year()];
    const rows=[];
    for(const yr of years){
      const denom=metric(data,state,state.scope,yr,"all",state.gender);
      for(const green of ["green","potential","non_green","unknown"]){
        const a=metric(data,state,state.scope,yr,green,state.gender);
        if(a)rows.push({label:`${yr} · ${greenName(green)}`,year:yr,green,value:share(a,denom),workers:a.workers,n:a.n,source:a.source,indicative:a.indicative});
      }
    }
    const sectorKind=state.scope==="all_workers"||state.scope.startsWith("sector_")?"sector17":"manufacturing_kbli2";
    const allowed=state.scope==="tpt"?["13","14"]:state.scope==="textile"?["13"]:state.scope==="apparel"?["14"]:state.scope.startsWith("kbli_")?[state.scope.slice(5)]:state.scope.startsWith("sector_")?[state.scope.slice(7)]:null;
    const base=data.sectors.filter(row=>row.kind===sectorKind&&row.year===year()&&row.level===(state.district==="all"?"province":"district")&&(state.district==="all"||row.code===state.district)&&row.gender===state.gender&&(!allowed||allowed.includes(row.industry_code)));
    const green=state.green==="all"?"green":state.green;
    const byIndustry=[...new Set(base.map(row=>row.industry_code))].map(code=>{
      const a=base.find(r=>r.industry_code===code&&r.green===green),d=base.find(r=>r.industry_code===code&&r.green==="all");
      return {label:`${code} · ${sectorKind==="sector17"?index.labels.sectors[code]:index.labels.kbli[code]||code}`,value:state.measure==="share"?share(a,d):a?.workers,workers:a?.workers,n:a?.n,source:a?.source,color:COLORS[green]};
    }).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
    return `<div class="la-chart-grid">${card({id:"green-composition",kind:"stack",title:"Potensi penghijauan berbeda dari pekerjaan yang sudah hijau",subtitle:population(state.scope)+" · status dipakai sebagai sorotan, bukan denominator baru",rows,unit:"%",denominator:"seluruh pekerja pada cakupan, geografi, dan gender yang sama, termasuk yang tidak terklasifikasi",note:"Hijau adalah klasifikasi tugas KBJI, bukan bukti bahwa perusahaan sudah hijau. Bagian dengan n<30 tidak diberi persentase; total pekerjanya tetap ditandai indikatif."})}${card({id:"green-industry",period:`Agustus ${year()}`,title:`Di industri mana ${greenName(green).toLowerCase()} lebih banyak?`,subtitle:`${districtName()} · Agustus ${year()} · ${scopeName(state.scope)} · ${index.labels.gender[state.gender]}`,rows:byIndustry,unit:state.measure==="share"?"%":"orang",denominator:state.measure==="share"?"seluruh pekerja di setiap sektor/subsektor yang sama":"tidak berlaku untuk jumlah",note:state.year==="delta"?"Grafik per industri ini menunjukkan posisi 2024; grafik komposisi di samping membandingkan 2022.":"Persentase antarindustri memiliki denominator masing-masing; jumlah dan pangsa menjawab pertanyaan berbeda."})}</div>`;
  }
  function occupations() {
    let rows=[],message="";
    const useWorkbook=state.province==="32"&&state.district==="all"&&state.scope==="tpt"&&state.gender==="all";
    if(useWorkbook&&state.year==="delta") rows=jabar.tables.delta_occupations.map(row=>({...row,label:`${row.kbji} · ${row.occupation_name}`,value:row.delta_workers,workers:row.workers_2024,n:null,sample_n:null,n_2022:row.sample_n_2022,n_2024:row.sample_n_2024,year:"2022",geography:"Jawa Barat",raw:row}));
    else if(useWorkbook)rows=jabar.tables.occupations_tpt.filter(row=>row.province_id==="32"&&row.year===year()&&(state.green==="all"||row.green===state.green)).map(row=>({...row,label:`${row.kbji} · ${row.occupation_name}`,value:state.measure==="share"?row.share_pct:row.workers,geography:"Jawa Barat",raw:row}));
    else {
      const a=data.profiles.find(row=>row.year===year()&&row.scope===state.scope&&row.green===state.green&&row.gender===state.gender&&row.level===(state.district==="all"?"province":"district")&&(state.district==="all"||row.code===state.district));
      if(state.year!=="delta")rows=(a?.occupation||[]).map(row=>({label:`${row.code} · ${index.labels.kbji[row.code]||"Jabatan KBJI"}`,value:state.measure==="share"?(finite(row.share)?100*row.share:null):row.workers,workers:row.workers,n:row.n,year:year(),geography:districtName(),green:state.green,source:a.source}));
      message=state.year==="delta"?"Perubahan KBJI yang sebanding hanya tersedia untuk TPT Jawa Barat, semua gender dan status. Kombinasi ini tidak diberi angka perubahan semu.":state.scope==="tpt"?"Daftar KBJI gabungan TPT yang lengkap belum tersedia untuk kombinasi ini. Median atau peringkat dua daftar KBLI tidak digabung secara semu. Pilih Tekstil/Pakaian jadi untuk melihat daftar komponen yang tersedia.":"Profil sumber memuat paling banyak 10 pekerjaan terbesar dan dapat tidak mencakup kelompok bersampel kecil; daftar ini bukan seluruh pekerjaan.";
    }
    if(useWorkbook&&state.year==="delta"&&state.green!=="all")return notice("Perubahan KBJI TPT Jawa Barat yang tersedia mencakup semua status. Pilih Semua status untuk membaca perubahannya.")+empty();
    rows.sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
    const options=rows.map(row=>[row.kbji||row.label.split(" · ")[0],row.label]);
    if(state.occupation!=="all"&&!options.some(([code])=>code===state.occupation))state.occupation="all";
    const filter=`<div class="la-inline-fields"><label for="la-occupation">Jabatan KBJI yang tersedia</label><select id="la-occupation" data-field="occupation"><option value="all">Semua jabatan dalam tabel sumber</option>${options.map(([code,label])=>`<option value="${esc(code)}"${code===state.occupation?" selected":""}>${esc(label)}</option>`).join("")}</select></div>`;
    if(state.occupation!=="all")rows=rows.filter(row=>(row.kbji||row.label.split(" · ")[0])===state.occupation);
    return filter+`<div class="la-chart-grid">${card({id:"occupations",wide:true,legend:state.year==="delta"?'<span><i style="background:#d8634f"></i>Berkurang</span><span><i style="background:#003a5d"></i>Bertambah</span>':["green","potential","non_green","unknown"].map(g=>`<span><i style="background:${COLORS[g]}"></i>${esc(greenName(g))}</span>`).join(""),title:state.year==="delta"?"Jumlah pekerja pada sebagian jabatan bertambah, sementara lainnya berkurang":`Jabatan mana yang paling banyak menyerap pekerja ${scopeName(state.scope)}?`,subtitle:population(state.scope)+" · "+period(),rows,unit:state.year==="delta"?"orang":state.measure==="share"?"%":"orang",denominator:state.measure==="share"&&state.year!=="delta"?(useWorkbook?"seluruh pekerja TPT Jawa Barat, seluruh status hijau; bukan hanya pekerjaan yang ditampilkan":`seluruh pekerja ${scopeName(state.scope)} dalam geografi, status, dan gender yang sama; bukan hanya pekerjaan yang ditampilkan`):"tidak berlaku untuk perubahan/jumlah pekerja",note:message||"n KBJI rinci dan n upah Jawa Barat tidak dicantumkan pada tabel penggerak grafik. Perubahan memakai 15 perubahan absolut terbesar dari sumber lengkap, bukan selisih dua daftar teratas. Perubahan bukan bukti displacement, otomasi, atau transisi hijau."})}</div>`;
  }
  function profiles() {
    const options=[["formality","Formalitas"],["contract","Kontrak tertulis"],["education","Pendidikan"],["wage_median","Median upah"],["age_median","Median umur"],["hours_median","Median jam kerja"],["full_time","Bekerja penuh waktu"]];
    const toolbar=`<div class="la-inline-fields"><label for="la-indicator">Indikator profil</label><select id="la-indicator" data-field="indicator">${options.map(([v,t])=>`<option value="${v}"${v===state.indicator?" selected":""}>${t}</option>`).join("")}</select></div>`;
    const rows=[],years=state.year==="delta"?[2022,2024]:[year()];
    const workbook=state.province==="32"&&state.scope==="tpt"&&state.district==="all";
    const ind=state.indicator;
    if(workbook&&ind==="contract"&&String(state.year)!=="2022")return toolbar+notice("Kontrak 2024 dan perubahannya belum ditampilkan: workbook sumber menunggu pengolahan ulang setelah koreksi kode kontrak. Pilih 2022 untuk angka yang tersedia.");
    if(workbook){
      for(const yr of years){
        const base=jabar.tables.profiles_tpt.filter(row=>row.year===yr&&row.indicator===ind&&(state.green==="all"||row.green===state.green)&&(ind!=="contract"||row.category==="written")&&(ind!=="formality"||row.category==="formal"));
        const selected=base.filter(row=>state.gender==="all"?row.gender!=="all":row.gender===state.gender);
        const available=selected.length?selected:state.gender==="all"?base.filter(row=>row.gender==="all"):[];
        rows.push(...available.map(row=>({...row,label:`${yr} · ${greenName(row.green)} · ${index.labels.gender[row.gender]}${row.category_name?" · "+row.category_name:ind==="education"?" · "+row.category:""}`,value:row.value,geography:"Jawa Barat",color:COLORS[row.gender]||COLORS[row.green],raw:row})));
      }
    }else if(ind==="education"){
      for(const yr of years){const p=data.profiles.find(row=>row.year===yr&&row.scope===state.scope&&row.green===state.green&&row.gender===state.gender&&row.level===(state.district==="all"?"province":"district")&&(state.district==="all"||row.code===state.district));rows.push(...(p?.education||[]).map(row=>({label:`${yr} · ${index.labels.education[row.code]||row.code}`,category:row.code,category_name:index.labels.education[row.code]||row.code,value:finite(row.share)?100*row.share:null,workers:row.workers,n:row.n,year:yr,denominator_sample_n:p.n,geography:districtName(),gender:state.gender,green:state.green,source:p.source,color:COLORS[state.gender]||COLORS[state.green]||COLORS.all})));}
    }else{
      for(const yr of years)for(const green of state.green==="all"?["green","potential","non_green"]:[state.green])for(const gender of state.gender==="all"?["male","female"]:[state.gender]){
        const m=metric(data,state,state.scope,yr,green,gender);
        const value=ind==="wage_median"?m?.wage:ind==="formality"?(finite(m?.formal)?100*m.formal:null):ind==="full_time"?(finite(m?.full_time)?100*m.full_time:null):null;
        rows.push({label:`${yr} · ${greenName(green)} · ${index.labels.gender[gender]}`,value,n:ind==="wage_median"?m?.wage_n:m?.n,year:yr,geography:districtName(),gender,green,source:m?.source,color:COLORS[gender]});
      }
    }
    if(!workbook&&ind==="wage_median"&&state.gender==="all"&&state.green==="all"&&!rows.some(row=>finite(row.value))){rows.length=0;for(const yr of years){const m=metric(data,state,state.scope,yr);rows.push({label:`${yr} · Seluruh pekerja ${scopeName(state.scope)}`,year:yr,value:m?.wage,n:m?.wage_n,source:m?.source,geography:districtName()});}}
    const unit=ind.includes("wage")?"Rp":ind.includes("age")?"tahun":ind.includes("hours")?"jam":"%";
    const title={formality:"Berapa pangsa pekerja formal pada setiap kelompok?",contract:"Seberapa banyak pekerja yang memiliki kontrak tertulis?",education:"Pendidikan formal memberi konteks, bukan ukuran keterampilan hijau",wage_median:"Median upah nominal berbeda antar kelompok pekerja",age_median:"Bagaimana umur pekerja berbeda antarkelompok?",hours_median:"Berapa jam pekerja bekerja dalam seminggu?",full_time:"Berapa pangsa pekerja dengan jam kerja ≥35 jam per minggu?"}[ind];
    const genders=[...new Set(rows.map(row=>row.gender).filter(g=>g==="male"||g==="female"))];
    const legend=genders.map(g=>`<span><i style="background:${COLORS[g]}"></i>${esc(index.labels.gender[g])}</span>`).join("");
    let wageRows=[];
    if(state.province==="32"&&state.scope==="tpt")wageRows=jabar.tables.wages_district.filter(row=>row.year===year()&&row.green===state.green).map(row=>({...row,id:row.district_id,district:row.district_id,label:row.district_name,value:row.median_wage,geography:row.district_name,gender:"all",raw:row}));
    const denominator=unit==="Rp"?(workbook?"pekerja TPT pada kelompok sama dengan pendapatan bulanan positif":"pekerja pada kelompok sama dengan pendapatan bulanan tercatat, termasuk nol"):ind==="contract"?"seluruh pekerja dalam kombinasi status hijau dan gender yang sama, termasuk kategori jawaban kosong/tidak tersedia; numerator PKWTT/PKWT":ind==="education"||ind==="formality"?"seluruh pekerja dalam kombinasi status hijau dan gender yang sama; bukan hanya kategori yang ditampilkan":"pekerja dalam kelompok status hijau dan gender yang sama";
    return toolbar+`<div class="la-chart-grid">${card({id:"profile",kind:ind==="education"?"profile-stack":null,wide:true,title,subtitle:population(state.scope)+" · "+period(),rows,unit,denominator,legend:ind==="education"?"":legend,note:"Proporsi/statistik n<30 dikosongkan. n kategori berbeda dari n denominator; n indikator yang tidak tersedia tidak diganti n seluruh kelompok. Upah masih nominal; pendidikan tidak mengukur keterampilan hijau aktual. Kelompok yang tidak tersedia bukan nol."})}${wageRows.length?card({id:"district-wage",wide:true,title:"Median upah TPT juga berbeda antar kabupaten/kota",subtitle:`${provinceName()} · Agustus ${year()} · ${greenName(state.green)} · semua gender`,rows:wageRows.sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)),unit:"Rp",period:`Agustus ${year()}`,denominator:"pekerja TPT dengan upah bulanan positif pada wilayah dan status yang sama, seluruh gender",note:"Grafik ini memakai seluruh gender dan posisi satu tahun; filter gender tidak mengubah cakupan tabel upah kab/kota."}):""}</div>`;
  }
  async function loadFacilities(){if(facilities)return;const response=await fetch("setara/data/fasilitas.json.gz");if(!response.ok)throw new Error("Inventaris tidak termuat");facilities=await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();}
  function ecosystem(){
    const config=`<div class="la-inline-fields"><label>Inventaris</label><select data-field="inventory"><option value="strict"${state.inventory==="strict"?" selected":""}>Kecocokan langsung Green (peta SETARA)</option><option value="broad"${state.inventory==="broad"?" selected":""}>Penyaringan luas hijau/potensial (deck)</option></select><label>Jenis lembaga</label><select data-field="trainingType">${[["all","Semua jenis"],["training","Mitra pelatihan"],["smk","SMK"],["higher_ed","Perguruan tinggi"]].map(([v,t])=>`<option value="${v}"${state.trainingType===v?" selected":""}>${t}</option>`).join("")}</select><label>Indikasi program</label><select data-field="trainingStatus"><option value="all">Semua</option><option value="green"${state.trainingStatus==="green"?" selected":""}>Terindikasi hijau/potensial sesuai metode</option><option value="unknown"${state.trainingStatus==="unknown"?" selected":""}>Belum teridentifikasi</option></select><label>Area</label><select data-field="trainingArea"><option value="all">Seluruh wilayah terpilih</option><option value="centers"${state.trainingArea==="centers"?" selected":""}>Kab/kota sentra TPT (5 jumlah terbesar)</option></select></div>`;
    let training="";
    if(state.province!=="32")training=empty("Inventaris fasilitas yang diberikan hanya mencakup Jawa Barat. Daerah lain tidak diberi angka nol. Grafik upah regional tetap dapat dibaca untuk provinsi dengan sumber tersedia.");
    else if(state.inventory==="broad"){
      const broadType={training:"Mitra pelatihan",smk:"SMK",higher_ed:"Perguruan tinggi"};
      const rows=jabar.tables.training_counts.filter(row=>(state.trainingType==="all"||row.institution_type===broadType[state.trainingType])&&(state.trainingStatus==="all"||(!/belum/i.test(row.tagging_status))===(state.trainingStatus==="green"))).map(row=>({year:"September 2026",geography:"Jawa Barat",label:`${row.institution_type} · ${row.tagging_status}`,value:row.facilities,source_id:row.source_id,n:null,raw:row,color:/belum/i.test(row.tagging_status)?"#c3ced6":COLORS.potential}));
      training=card({id:"training-broad",title:"Penyaringan nama program memberi daftar awal untuk verifikasi",subtitle:"Jawa Barat · inventaris deck · September 2026 · bukan angka Sakernas",rows,unit:"lembaga",denominator:"inventaris 5.368 lembaga dalam sumber deck",source:"Rekap peta ekosistem pelatihan, SETARA Labor Analysis",period:"September 2026",note:"Rekap deck hanya tersedia per jenis lembaga, tanpa koordinat/kabupaten. Filter jenis dan indikasi diterapkan; filter kabupaten serta area sentra tidak tersedia pada rekap ini. Metode luas ini tidak disamakan dengan kecocokan langsung Green pada peta SETARA."});
    }else if(!facilities){loadFacilities().then(()=>{if(state.topic==="ekosistem")render();}).catch(error=>{$("la-content").insertAdjacentHTML("beforeend",notice(error.message,"warning"));});training=empty("Memuat inventaris fasilitas dan koordinat…");}
    else{
      const countyTotals=index.districts.filter(d=>d.province==="32").map(d=>({code:d.code,value:metric(data,{...state,green:"all",gender:"all"},"tpt",year(),"all","all",d.code)?.workers||0})).sort((a,b)=>b.value-a.value).slice(0,5).map(d=>d.code);
      const inventory=facilities.facilities.filter(f=>f.province_code==="32"&&(state.district==="all"||f.district_code===state.district)&&(state.trainingType==="all"||f.facility_group===state.trainingType)&&(state.trainingStatus==="all"||Boolean(f.is_green)===(state.trainingStatus==="green"))&&(state.trainingArea!=="centers"||countyTotals.includes(f.district_code)));
      const rows=index.districts.filter(d=>d.province==="32"&&(state.district==="all"||d.code===state.district)).map(d=>({id:d.code,district:d.code,label:d.name,year:"September 2026",geography:d.name,value:inventory.filter(f=>f.district_code===d.code).length,n:null,source:"Inventaris publik fasilitas SETARA, metode green_occupation_title_match_v5.0"})).sort((a,b)=>b.value-a.value);
      const points=inventory.filter(f=>f.coordinate_valid&&finite(f.latitude)&&finite(f.longitude)).map(f=>({label:f.institution_name,year:"September 2026",geography:f.district_name||"Jawa Barat",lat:Number(f.latitude),lon:Number(f.longitude),value:1,n:null,color:f.is_green?COLORS.green:"#ffffff",stroke:COLORS.all,source:`${f.facility_group_label}; ${f.provider_type_label}; ${f.is_green?"kecocokan langsung Green":"belum teridentifikasi"}`}));
      training=card({id:"training-map",kind:"map",title:`${fmt(inventory.length)} lembaga memenuhi filter inventaris`,subtitle:"Jawa Barat · kecocokan langsung Green · September 2026",rows,points,unit:"lembaga",denominator:"inventaris fasilitas publik SETARA yang sesuai filter; bukan sampel Sakernas",source:"Skillhub Kemnaker, SMK Kemendikdasmen, PDDikti; diolah SETARA",period:"September 2026",note:`${points.length} dari ${inventory.length} lembaga memiliki koordinat valid. Terisi = kecocokan langsung Green; berongga = belum teridentifikasi. Area sentra memakai kab/kota dengan lima total TPT terbesar, bukan jarak ke pabrik.`})+card({id:"training-counts",title:"Di mana lembaga yang memenuhi filter berada?",rows,unit:"lembaga",denominator:"inventaris fasilitas sesuai filter",source:"Inventaris publik SETARA, metode kecocokan langsung Green",period:"September 2026",note:"Inventaris ini berisi 5.918 lembaga sebelum filter dan berbeda dari rekap deck 5.368 lembaga. Belum teridentifikasi tidak berarti non-hijau."});
    }
    if(!YEARS.includes(2024))return config+notice("Inventaris fasilitas: September 2026. Benchmark upah TPT antarprovinsi tidak disertakan dalam edisi 2022; gunakan Matriks upah untuk perbandingan seluruh pekerja.")+`<div class="la-chart-grid">${training}</div>`;
    const benchmarks=jabar.tables.wage_benchmarks.map(row=>({...row,label:row.province_name,geography:row.province_name,value:row.median_wage,n:row.wage_sample_n,sample_n:row.wage_sample_n,raw:row,color:row.province_id===state.province?COLORS.potential:COLORS.all})).sort((a,b)=>b.value-a.value);
    const ratios=jabar.tables.wage_ratios.map(row=>({...row,label:`${row.origin_name} / ${row.destination_name}`,origin:row.origin_province_id,destination:row.destination_province_id,value:row.ratio,n:null,sample_n:null,median_wage:null,geography:`${row.origin_name} / ${row.destination_name}`,year:2024,raw:row}));
    return config+notice("Peta pelatihan memakai inventaris September 2026; pilihan tahun Sakernas tidak mengubah inventaris. Benchmark upah gabungan TPT yang sah tersedia untuk delapan provinsi pada 2024.")+`<div class="la-chart-grid">${training}${card({id:"wage-benchmark",title:"Median upah TPT berbeda antarprovinsi pembanding",subtitle:"Delapan provinsi terpilih · Agustus 2024 · semua status dan gender",rows:benchmarks,unit:"Rp",denominator:"pekerja TPT dengan upah bulanan positif di setiap provinsi",period:"2024",note:"Total pekerja dan n pada benchmark ini hanya mencakup upah positif; berbeda dari total seluruh pekerja TPT. Nilai nominal, bukan daya beli atau manfaat pindah kerja."})}${ratios.length?card({id:"wage-ratio",kind:"matrix",wide:true,title:"Bagaimana median upah TPT dibandingkan antardelapan provinsi?",subtitle:"Baris = provinsi asal; kolom = provinsi pembanding · Agustus 2024 · seluruh status dan gender",rows:ratios,unit:"kali",denominator:"median upah provinsi pada kolom; numerator median provinsi pada baris, hanya pekerja TPT berupah positif",period:"2024",note:"Rasio >1 berarti median provinsi pada baris lebih tinggi daripada provinsi pada kolom. n kedua provinsi ditampilkan pada tooltip; matriks tetap delapan provinsi meski filter utama berubah. Tidak mengukur peluang migrasi, biaya hidup, atau imbal hasil perpindahan."}):""}</div>`;
  }
  function render(){
    if(!data)return;
    const story=isStory();
    app.classList.toggle("la-story-mode",story);
    if(story){state.district="all";state.green="all";state.gender="all";}
    if(state.topic==="ringkasan"&&state.mode==="insights"&&["gender","pendidikan","upah"].includes(state.lens))state.gender="all";
    specs=[];tips=new Map();tipCount=0;exportRows=new Map();tip.hidden=true;
    app.innerHTML=`<header class="la-heading"><div><p class="la-eyebrow">SETARA · Analisis ketenagakerjaan</p><h1>${story?"Pekerjaan hijau di "+esc(provinceName()):"Pekerjaan, industri, dan keterampilan di "+esc(provinceName())}</h1><p>${story?"Membaca basis ekonomi, arah transisi, dan kondisi pekerja melalui cerita daerah.":`Bandingkan skala, komposisi, dan kualitas pekerjaan dari Sakernas Agustus ${YEARS.join(" dan ")}.`}</p></div><button data-action="method">Metode dan cakupan</button></header><nav class="la-topics" aria-label="Topik diagram">${TOPICS.map(([id,title,i],k)=>`<button data-topic="${id}" aria-pressed="${state.topic===id}">${icon(i)}<span><small>${String(k+1).padStart(2,"0")}</small>${esc(title)}</span></button>`).join("")}</nav><div class="la-shell">${story?"":selectors()}<div id="la-content" class="la-content"><div class="la-context"${story?" hidden":""}><span>${esc(districtName())}</span>${state.topic==="ringkasan"?`<span>${esc(scopeName(state.scope))}</span>`:""}<span>${esc(state.topic==="ekosistem"?(MULTI?"Pelatihan 2026 · upah 2024":"Pelatihan 2026"):period())}</span><button data-action="share">Salin tautan</button></div>${({ringkasan:overview,geografi:geography,hijau:greenComposition,jabatan:occupations,profil:profiles,ekosistem:ecosystem}[state.topic])()}${!story&&MULTI&&state.topic!=="ekosistem"?notice("Sakernas 2022 adalah dua survei potong lintang. Selisih bukan bukti perubahan pada pekerja yang sama atau dampak suatu kebijakan."):""}<details class="la-field-questions"${story?" hidden":""}><summary>Pertanyaan untuk dikonfirmasi di lapangan</summary><ul><li>Mesin dan tugas apa yang berubah, pada proses mana, dan kapan?</li><li>Apakah rekrutmen, outsourcing, jam kerja, kontrak, dan upah ikut berubah?</li><li>Siapa yang memperoleh pelatihan menurut jabatan, gender, umur, dan kontrak?</li><li>Apakah kurikulum benar-benar mencakup energi, air, bahan kimia, otomasi, K3, dan MRV?</li></ul></details></div></div>`;
    for(const spec of specs){draw(spec);const button=app.querySelector(`[data-svg="${spec.id}"]`);if(button)button.disabled=!app.querySelector(`[data-plot="${spec.id}"] svg`);}
    const legacy=$("la-legacy");if(legacy)legacy.hidden=story||state.province!=="32";
    syncURL();
  }
  function svgElement(width,height,content){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" style="font-family:Lato,Arial,sans-serif">${content}</svg>`;}
  function wrapped(text,max){const words=text.split(" "),lines=[""];for(const word of words){if((lines.at(-1)+word).length>max&&lines.length<2)lines.push("");lines[lines.length-1]+=(lines.at(-1)?" ":"")+word;}if(lines.at(-1).length>max+5)lines[lines.length-1]=lines.at(-1).slice(0,max+2)+"…";return lines;}
  function draw(spec){
    const host=app.querySelector(`[data-plot="${spec.id}"]`);if(!host)return;
    if(["columns","stack-columns","composition","heatmap","bubble","combo","dots","lollipop"].includes(spec.kind))return drawReference(host,spec);
    if(spec.kind==="paired")return drawPaired(host,spec);
    if(spec.kind==="map")return drawMap(host,spec);
    if(spec.kind==="stack")return drawStack(host,spec);
    if(spec.kind==="matrix")return drawMatrix(host,spec);
    if(spec.kind==="profile-stack")return drawProfileStack(host,spec);
    if(!(spec.rows||[]).some(row=>finite(row.value))){host.innerHTML=empty();return;}
    const rows=expanded.has(spec.id)?spec.rows:spec.rows.slice(0,15);
    const width=Math.max(440,Math.min(1200,host.clientWidth||850)),left=Math.min(310,width*.4),right=100,top=30,rowHeight=48,bottom=48,height=top+rows.length*rowHeight+bottom;
    const values=rows.filter(r=>finite(r.value)).map(r=>Number(r.value));let lo=Math.min(0,...values),hi=Math.max(0,...values);if(lo===hi)hi=lo+1;
    const magnitude=Math.pow(10,Math.floor(Math.log10((hi-lo)/4))),factor=(hi-lo)/4/magnitude,step=([1,2,2.5,5,10].find(v=>v>=factor)||10)*magnitude;
    lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
    const plotWidth=width-left-right,x=value=>left+(value-lo)/(hi-lo)*plotWidth;
    let output="";
    for(let value=lo;value<=hi+step/100;value+=step){output+=`<line x1="${x(value)}" x2="${x(value)}" y1="${top-10}" y2="${height-bottom+4}" stroke="${value===0?"#b9c6d0":"#e5ebef"}"/><text x="${x(value)}" y="${height-bottom+23}" text-anchor="middle" font-size="12" fill="#51677a">${esc(unitFmt(value,spec.unit))}</text>`;}
    rows.forEach((row,i)=>{
      const y=top+i*rowHeight,id=registerTip(row,spec.unit,spec.denominator,spec.period||period()),lines=wrapped(row.label,Math.floor((left-20)/7));
      output+=`<g data-tip="${id}"${row.district?` data-district="${esc(row.district)}"`:""} tabindex="0" role="${row.district?"button":"img"}" aria-label="${esc(row.label+", "+unitFmt(row.value,spec.unit)+", "+sampleText(row))}"><rect x="0" y="${y-8}" width="${width}" height="${rowHeight-1}" fill="${row.district===state.district?"#fbf6e8":"transparent"}"/><text x="0" y="${y+8}" font-size="14" fill="#003a5d">${lines.map((line,j)=>`<tspan x="0" dy="${j?16:0}">${esc(line)}</tspan>`).join("")}</text>`;
      if(finite(row.value)){const color=row.value<0?"#d8634f":row.color||COLORS[row.green]||"#003a5d";output+=`<rect x="${Math.min(x(0),x(row.value))}" y="${y+2}" width="${Math.max(.8,Math.abs(x(row.value)-x(0)))}" height="19" rx="2" fill="${color}"/><text x="${width-3}" y="${y+17}" text-anchor="end" font-size="14" font-weight="700" fill="#003a5d">${esc(unitFmt(row.value,spec.unit))}</text>`;}else output+=`<text x="${left+5}" y="${y+17}" font-size="13" fill="#5f7385">Tidak tersedia${nOf(row)!==null&&nOf(row)<30?" · n<30":""}</text>`;
      output+="</g>";
    });
    host.innerHTML=svgElement(width,height,output)+(rows.length<spec.rows.length?`<p class="la-plot-count">Menampilkan ${rows.length} dari ${spec.rows.length} kategori. Tabel dan CSV memuat seluruh kategori yang sesuai filter.</p>`:'');
  }
  function drawReference(host,spec){
    let rows=spec.rows||[];const kind=spec.kind,groups=[...new Set(rows.map(r=>r.group||r.label))],series=[...new Set(rows.map(r=>r.series||"value"))];
    if(!rows.some(r=>finite(r.value))){host.innerHTML=empty("Tabel sumber belum menyediakan indikator ini untuk sektor, gender, status, atau wilayah pilihan. Pilih kombinasi lain. Rata-rata, kontrak, umur, dan beberapa profil rinci saat ini terutama tersedia untuk TPT Jawa Barat.");return;}
    if(kind==="combo")groups.sort((a,b)=>(rows.find(r=>r.group===b&&r.series==="workers")?.value??-Infinity)-(rows.find(r=>r.group===a&&r.series==="workers")?.value??-Infinity));
    if(["21","23"].includes(spec.reference))groups.sort((a,b)=>(rows.find(r=>r.group===b)?.order??-1)-(rows.find(r=>r.group===a)?.order??-1));
    if(spec.previewGroups&&!expanded.has(spec.id)){groups.splice(spec.previewGroups);rows=rows.filter(r=>groups.includes(r.group||r.label));}
    const missing=`la-ref-missing-${spec.id}`,defs=`<defs><pattern id="${missing}" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#b9c6d0"/></pattern></defs>`;
    const groupName=g=>rows.find(r=>(r.group||r.label)===g)?.group_label||g;
    const rowTip=r=>registerTip(r,chartRowUnit(r,spec.unit),spec.denominator,spec.period);
    const point=(r,x,y,radius=6)=>{const id=rowTip(r);return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${r.color||COLORS.all}" stroke="#fff" stroke-width="1.2" tabindex="0" role="img" data-tip="${id}" aria-label="${esc(r.label+", "+unitFmt(r.value,chartRowUnit(r,spec.unit)))}"/>`;};
    const text=(label,x,y,size=13,color="#003a5d",anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${esc(label)}</text>`;
    const lines=(label,x,y,max=25)=>wrapped(label,max).map((l,i)=>text(l,x,y+i*15)).join("");
    const domain=values=>{let max=Math.max(...values.filter(finite).map(Number),1);const p=10**Math.floor(Math.log10(max/4)),k=([1,2,2.5,5,10].find(x=>x>=max/4/p)||10)*p;return Math.ceil(max/k)*k;};
    let width=Math.max(650,Math.min(1200,host.clientWidth||850)),height=440,output=defs;
    if(kind==="composition"){
      const count=spec.unit==="orang",left=215,right=count?110:20,top=35,rowHeight=38,span=width-left-right;
      const max=count?domain(groups.map(g=>rows.filter(r=>r.group===g).reduce((a,r)=>a+(finite(r.value)?Number(r.value):0),0))):100;
      if(spec.reference==="01")groups.sort((a,b)=>rows.filter(r=>r.group===b).reduce((a,r)=>a+(r.value||0),0)-rows.filter(r=>r.group===a).reduce((a,r)=>a+(r.value||0),0));
      if(spec.reference==="02")groups.sort((a,b)=>(rows.find(r=>r.group===b&&r.series==="03")?.value??-1)-(rows.find(r=>r.group===a&&r.series==="03")?.value??-1));
      height=top+groups.length*rowHeight+45;
      if(count)output+=text("Pangsa fokus",width-4,15,11,"#82613d","end");
      for(let i=0;i<=4;i++){const x=left+span*i/4;output+=`<line x1="${x}" x2="${x}" y1="${top-12}" y2="${height-35}" stroke="#e5ebef"/>`+text(unitFmt(max*i/4,spec.unit),x,height-12,12,"#51677a","middle");}
      groups.forEach((g,i)=>{const y=top+i*rowHeight;output+=lines(groupName(g),3,y+12,28);let offset=0;
        for(const r of rows.filter(r=>r.group===g)){if(!finite(r.value))continue;const w=Math.max(0,r.value/max*span),id=rowTip(r);output+=`<rect x="${left+offset}" y="${y}" width="${w}" height="24" fill="${r.color||COLORS.all}" data-tip="${id}" tabindex="0" aria-label="${esc(r.label+" "+unitFmt(r.value,spec.unit))}"${r.district?` data-district="${r.district}"`:""}/>`;if(w>65)output+=text(unitFmt(r.value,spec.unit),left+offset+w/2,y+16,11,["#003a5d","#00806a","#416f8e"].includes(r.color)?"#fff":"#003a5d","middle");offset+=w;}
        if(count){const focus=rows.find(r=>r.group===g)?.focus_share;output+=text(finite(focus)?fmt(focus,1)+"%":"—",width-4,y+17,12,"#82613d","end");}
        if(!count&&offset<span-.3)output+=`<rect x="${left+offset}" y="${y}" width="${span-offset}" height="24" fill="url(#${missing})"/>`;
      });
    }else if(kind==="heatmap"){
      const left=190,top=95,cell=Math.max(33,Math.min(70,(width-left-20)/series.length)),rh=29,max=domain(rows.map(r=>r.value));width=Math.max(width,left+cell*series.length+20);height=top+groups.length*rh+45;
      series.forEach((s,i)=>{const label=/^\d+$/.test(s)?`KBLI ${s}`:greenName(s);output+=`<text transform="translate(${left+(i+.5)*cell} ${top-12}) rotate(-40)" font-size="12" fill="#003a5d">${esc(label)}</text>`;});
      const shades=["#edf3f8","#c9dce9","#94b8d1","#416f8e","#003a5d"];
      groups.forEach((g,i)=>{output+=text(groupName(g),3,top+i*rh+19,12);series.forEach((s,j)=>{const r=rows.find(r=>r.group===g&&r.series===s),v=r?.value,level=finite(v)?Math.min(4,Math.floor(v/max*4.999)):0,x=left+j*cell,y=top+i*rh,id=r?rowTip(r):null;output+=`<rect x="${x}" y="${y}" width="${cell-1}" height="${rh-1}" fill="${!finite(v)?`url(#${missing})`:spec.unit==="observasi"&&v<30?"#f8d9d0":shades[level]}"${id?` data-tip="${id}" tabindex="0"`:""}/>`;if(finite(v)&&cell>43)output+=text(unitFmt(v,spec.unit),x+cell/2,y+19,10,level>=3?"#fff":"#003a5d","middle");});});
      output+=text(`Warna lebih gelap = nilai lebih tinggi; maksimum ${unitFmt(max,spec.unit)}. Arsiran = tidak tersedia.`,3,height-10,11,"#51677a");
    }else if(kind==="bubble"){
      const valid=rows.filter(r=>finite(r.value)&&finite(r.x)&&r.x>0),left=72,right=25,top=32,bottom=65,ph=height-top-bottom;
      if(!valid.length){host.innerHTML=empty("Pangsa gabungan hijau dan potensial belum tersedia pada sektor-sektor ini. Grafik tidak merekonstruksi proporsi yang disembunyikan.");return;}
      const lo=Math.floor(Math.log10(Math.min(...valid.map(r=>r.x)))),hi=Math.max(lo+1,Math.ceil(Math.log10(Math.max(...valid.map(r=>r.x))))),x=v=>left+(Math.log10(v)-lo)/(hi-lo)*(width-left-right),y=v=>top+ph*(1-v/100),size=Math.max(...valid.map(r=>r.workers||0),1);
      for(let i=0;i<=4;i++){const v=i*25;output+=`<line x1="${left}" x2="${width-right}" y1="${y(v)}" y2="${y(v)}" stroke="#e5ebef"/>`+text(`${v}%`,left-8,y(v)+4,12,"#51677a","end");}
      for(let power=lo;power<=hi;power++)output+=text(compact(10**power),x(10**power),height-34,12,"#51677a","middle");
      const prominent=[...valid].sort((a,b)=>b.workers-a.workers).slice(0,6);
      const placed=[],nodes=valid.map(r=>{const radius=Math.max(.8,Math.sqrt(Math.max(r.workers||0,0)/size)*25);return {x:x(r.x)-radius,y:y(r.value)-radius,w:radius*2,h:radius*2};});
      for(const r of valid){output+=point(r,x(r.x),y(r.value),Math.max(.8,Math.sqrt(Math.max(r.workers||0,0)/size)*25));if(!prominent.includes(r))continue;
        const labels=wrapped(r.label,24),boxW=150,boxH=labels.length*14,radius=Math.max(.8,Math.sqrt(Math.max(r.workers||0,0)/size)*25),preferredX=x(r.x)+radius+boxW+8<width-right?x(r.x)+radius+8:x(r.x)-radius-boxW-8;
        for(const offset of [-15,25,-42,52,-70,80]){const xx=Math.max(left+3,Math.min(width-right-boxW,preferredX)),yy=Math.max(top+10,Math.min(height-bottom-boxH,y(r.value)+offset));const box={x:xx,y:yy-11,w:boxW,h:boxH};if([...placed,...nodes].some(p=>box.x<p.x+p.w&&box.x+box.w>p.x&&box.y<p.y+p.h&&box.y+box.h>p.y))continue;placed.push(box);if(Math.abs(offset)>20)output+=`<path d="M${x(r.x)} ${y(r.value)}L${xx} ${yy}" stroke="#b9c6d0" fill="none"/>`;output+=labels.map((label,i)=>text(label,xx,yy+i*14,11)).join("");break;}
      }
      output+=text("Jumlah pekerja sektor (orang, skala log)",left+(width-left-right)/2,height-7,12,"#51677a","middle");output+=text("Pangsa hijau + potensial hijau (%)",left,15,12,"#51677a");
    }else if(kind==="dots"||kind==="lollipop"){
      const left=215,right=90,top=30,rh=46,max=spec.unit==="%"?100:domain(rows.map(r=>r.value)),x=v=>left+v/max*(width-left-right);height=top+groups.length*rh+45;
      for(let i=0;i<=4;i++){const v=max*i/4;output+=`<line x1="${x(v)}" x2="${x(v)}" y1="${top-12}" y2="${height-35}" stroke="#e5ebef"/>`+text(unitFmt(v,spec.unit),x(v),height-10,12,"#51677a","middle");}
      groups.forEach((g,i)=>{const y=top+i*rh,valid=rows.filter(r=>(r.group||r.label)===g&&finite(r.value));output+=lines(groupName(g),3,y+5,28);if(!valid.length){output+=text("Tidak tersedia",left+8,y+8,12,"#51677a");return;}const xs=valid.map(r=>x(r.value));output+=`<line x1="${kind==="lollipop"?x(0):Math.min(...xs)}" x2="${Math.max(...xs)}" y1="${y}" y2="${y}" stroke="#b9c6d0" stroke-width="2"/>`;valid.forEach(r=>output+=point(r,x(r.value),y));if(valid.length===1)output+=text(unitFmt(valid[0].value,spec.unit),width-3,y+5,12,"#003a5d","end");});
    }else{
      const stacked=kind==="stack-columns",combo=kind==="combo",left=65,right=combo?65:25,top=35,bottom=95;
      width=Math.max(width,groups.length*(combo?85:Math.max(65,series.length*23))+left+right);
      const span=width-left-right,groupWidth=span/groups.length,ph=height-top-bottom,max=stacked||spec.unit==="%"?100:domain(rows.filter(r=>!combo||r.series==="workers").map(r=>r.value));
      const y=v=>top+ph*(1-v/max);
      for(let i=0;i<=4;i++){const v=max*i/4;output+=`<line x1="${left}" x2="${width-right}" y1="${y(v)}" y2="${y(v)}" stroke="#e5ebef"/>`+text(unitFmt(v,combo?"orang":spec.unit),left-8,y(v)+4,12,"#51677a","end");if(combo)output+=text(`${25*i}%`,width-right+10,y(v)+4,12,"#51677a");}
      groups.forEach((g,i)=>{const entries=rows.filter(r=>(r.group||r.label)===g),gx=left+i*groupWidth;output+=wrapped(groupName(g),Math.max(8,Math.floor(groupWidth/7))).map((l,j)=>text(l,gx+groupWidth/2,height-bottom+20+j*15,11,"#003a5d","middle")).join("");let stack=0;
        entries.forEach((r,j)=>{if(!finite(r.value)){
            if(!stacked&&(!combo||r.series==="workers")){const bw=Math.min(25,groupWidth*.8/series.length),xx=gx+groupWidth*.1+j*groupWidth*.8/series.length;output+=`<rect x="${xx}" y="${top+ph-18}" width="${bw}" height="18" fill="url(#${missing})"/>`+text("—",xx+bw/2,top+ph-23,11,"#51677a","middle");}return;
          }const id=rowTip(r);
          if(combo&&r.series!=="workers"){output+=point(r,gx+groupWidth/2+(r.series==="green"?-7:7),top+ph*(1-r.value/100),5);return;}
          const barWidth=stacked||combo?groupWidth*.62:Math.min(25,groupWidth*.8/series.length),x=stacked||combo?gx+groupWidth*.19:gx+groupWidth*.1+j*groupWidth*.8/series.length,yy=stacked?top+ph*(1-(stack+r.value)/100):y(r.value),h=stacked?ph*r.value/100:top+ph-yy;
          output+=`<rect x="${x}" y="${yy}" width="${barWidth}" height="${Math.max(0,h)}" rx="1.5" fill="${r.color||COLORS.all}" data-tip="${id}" tabindex="0" aria-label="${esc(r.label+" "+unitFmt(r.value,chartRowUnit(r,spec.unit)))}"/>`;
          if(!stacked||r.value>=12)output+=text(unitFmt(r.value,chartRowUnit(r,spec.unit)),x+barWidth/2,stacked?yy+h/2+4:yy-8,10,stacked&&["#003a5d","#00806a","#416f8e","#42a38f"].includes(r.color)?"#fff":"#003a5d","middle");stack+=r.value;
        });
        if(stacked&&stack<99.99)output+=`<rect x="${gx+groupWidth*.19}" y="${top}" width="${groupWidth*.62}" height="${ph*(100-stack)/100}" fill="url(#${missing})"/>`;
      });
      if(combo)output+=text("Orang (kiri) · Pangsa % (kanan)",left,16,12,"#51677a");
    }
    host.innerHTML=svgElement(width,height,output)+(rows.some(r=>r.indicative)?notice("Total bertanda sampel <30 bersifat indikatif; lihat n pada tooltip/tabel."):"");host.querySelector("svg").style.minWidth=`${width}px`;
    if(width>(host.clientWidth||850)+10)host.insertAdjacentHTML("beforeend",'<p class="la-plot-count">Geser grafik ke samping untuk membaca semua kategori. Label lengkap tersedia pada tooltip dan tabel.</p>');
  }
  function drawPaired(host,spec){
    const rows=spec.rows||[],groups=[...new Set(rows.map(r=>r.pair_id))];
    if(!rows.some(r=>finite(r.value))){host.innerHTML=empty("Pasangan angka pada kombinasi ini belum tersedia atau tidak dapat ditampilkan. Coba seluruh provinsi, status lain, atau sektor komponen. Nilai kosong bukan nol.");return;}
    const width=Math.max(650,Math.min(1200,host.clientWidth||850)),left=180,right=120,top=44,rowHeight=82,height=top+groups.length*rowHeight+40;
    const max=spec.unit==="%"?100:Math.max(...rows.filter(r=>finite(r.value)).map(r=>Number(r.value)),1)*1.1;
    const magnitude=Math.pow(10,Math.floor(Math.log10(max/4))),factor=max/4/magnitude,step=([1,2,2.5,5,10].find(v=>v>=factor)||10)*magnitude,hi=spec.unit==="%"?100:Math.ceil(max/step)*step;
    const x=v=>left+Number(v)/hi*(width-left-right);
    let output="";
    for(let i=0;i<=4;i++){const v=hi*i/4;output+=`<line x1="${x(v)}" x2="${x(v)}" y1="${top-17}" y2="${height-35}" stroke="#e5ebef"/><text x="${x(v)}" y="${height-13}" text-anchor="middle" font-size="12" fill="#51677a">${esc(unitFmt(v,spec.unit))}</text>`;}
    output+=`<text x="${width-4}" y="22" text-anchor="end" font-size="11" fill="#82613d">Selisih</text>`;
    groups.forEach((group,i)=>{
      const pair=rows.filter(r=>r.pair_id===group),a=pair[0],b=pair[1],y=top+32+i*rowHeight;
      output+=`<text x="3" y="${y-5}" fill="#003a5d" font-size="14" font-weight="700">${wrapped(a?.pair_label||group,23).map((line,j)=>`<tspan x="3" dy="${j?17:0}">${esc(line)}</tspan>`).join("")}</text>`;
      if(finite(a?.value)&&finite(b?.value))output+=`<line x1="${x(a.value)}" x2="${x(b.value)}" y1="${y}" y2="${y}" stroke="#94a7b6" stroke-width="3"/><text x="${width-4}" y="${y+5}" text-anchor="end" font-size="14" font-weight="700" fill="#82613d">${esc(unitFmt(spec.reverseDifference?b.value-a.value:a.value-b.value,spec.unit==="%"?"pp":spec.unit))}</text>`;
      pair.forEach((row,j)=>{
        const id=registerTip(row,spec.unit,spec.denominator,spec.period);
        if(!finite(row.value)){output+=`<text tabindex="0" data-tip="${id}" x="${left+5}" y="${y+(j?31:-16)}" font-size="11" fill="#51677a">${esc(row.side==="female"?"Perempuan":row.side==="male"?"Laki-laki":row.label)}: ${validValue(row.n)&&row.n<30||validValue(row.population_sample_n)&&row.population_sample_n<30?"n&lt;30":"tidak tersedia"}</text>`;return;}
        output+=`<g tabindex="0" role="img" data-tip="${id}" aria-label="${esc(row.label+", "+unitFmt(row.value,spec.unit)+", "+sampleText(row))}"><circle cx="${x(row.value)}" cy="${y}" r="7" fill="${row.color||COLORS.all}" stroke="#fff" stroke-width="2"/><text x="${x(row.value)}" y="${y+(j?28:-17)}" text-anchor="middle" fill="${row.color||COLORS.all}" font-size="14" font-weight="700">${esc(unitFmt(row.value,spec.unit))}${row.indicative?" *":""}</text></g>`;
      });
    });
    host.innerHTML=svgElement(width,height,output)+(rows.some(r=>r.indicative)?notice("* Sampel <30 · total pekerja indikatif. Proporsi dan statistik yang tidak tersedia tetap kosong."):"");host.querySelector("svg").style.minWidth="650px";
  }
  function drawStack(host,spec){
    if(!spec.rows.length){host.innerHTML=empty();return;}
    const width=Math.max(440,host.clientWidth||850),years=[...new Set(spec.rows.map(r=>r.year))],height=years.length*76+35;
    let output=`<defs><pattern id="la-missing" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#b9c6d0"/></pattern></defs>`;
    years.forEach((yr,i)=>{let offset=54;const y=20+i*76,span=width-70;output+=`<text x="0" y="${y+23}" font-size="15" fill="#003a5d">${yr}</text>`;
      for(const row of spec.rows.filter(r=>r.year===yr)){if(!finite(row.value))continue;const w=span*row.value/100,id=registerTip(row,"%",spec.denominator,spec.period||period());output+=`<rect data-tip="${id}" tabindex="0" role="img" aria-label="${esc(row.label+" "+unitFmt(row.value,"%"))}" x="${offset}" y="${y}" width="${w}" height="34" fill="${COLORS[row.green]||"#c3ced6"}"/>`;if(w>70)output+=`<text x="${offset+w/2}" y="${y+23}" text-anchor="middle" fill="${row.green==="green"||row.green==="non_green"?"#ffffff":"#003a5d"}" font-size="14">${fmt(row.value,1)}%</text>`;offset+=w;}
      if(offset<width-16)output+=`<rect x="${offset}" y="${y}" width="${width-16-offset}" height="34" fill="url(#la-missing)"/>`;
    });
    host.innerHTML=svgElement(width,height,output)+`<div class="la-status-legend">${["green","potential","non_green","unknown"].map(g=>`<span><i style="background:${COLORS[g]}"></i>${esc(greenName(g))}</span>`).join("")}<span><i class="la-hatch"></i>Proporsi tidak ditampilkan/tersedia</span></div>`;
  }
  function drawMatrix(host,spec){
    const origins=[...new Map(spec.rows.map(r=>[r.origin,r.origin_name])).entries()],destinations=[...new Map(spec.rows.map(r=>[r.destination,r.destination_name])).entries()];
    const width=Math.max(740,host.clientWidth||850),left=160,top=70,cell=(width-left-20)/Math.max(destinations.length,1),rowHeight=48,height=top+origins.length*rowHeight+35;
    const short={"Jawa Barat":"Jabar","Jawa Tengah":"Jateng","Jawa Timur":"Jatim","Banten":"Banten","Nusa Tenggara Timur":"NTT","DKI Jakarta":"DKI","Sumatera Utara":"Sumut","DI Yogyakarta":"DIY","Daerah Istimewa Yogyakarta":"DIY"};
    const shades=["#edf3f8","#c9dce9","#94b8d1","#416f8e","#003a5d"],max=Math.max(...spec.rows.map(r=>r.value),1);
    let output=`<text x="0" y="18" font-size="12" fill="#51677a">Median baris ÷ median kolom</text>`;
    destinations.forEach(([code,name],i)=>{output+=`<text x="${left+(i+.5)*cell}" y="${top-16}" text-anchor="middle" font-size="13" font-weight="700" fill="#003a5d">${esc(short[name]||name)}</text>`;});
    origins.forEach(([code,name],i)=>{output+=`<text x="0" y="${top+i*rowHeight+27}" font-size="14" fill="#003a5d">${esc(short[name]||name)}</text>`;destinations.forEach(([dest],j)=>{
      const row=spec.rows.find(r=>r.origin===code&&r.destination===dest);if(!row)return;
      const level=Math.min(4,Math.floor(row.value/max*4.999)),id=registerTip(row,"kali",spec.denominator,"2024"),x=left+j*cell,y=top+i*rowHeight;
      output+=`<g data-tip="${id}" tabindex="0" role="img" aria-label="${esc(row.label+" "+unitFmt(row.value,"kali"))}"><rect x="${x+1}" y="${y+1}" width="${cell-2}" height="${rowHeight-2}" fill="${code===dest?"#f3f6f8":shades[level]}" stroke="${code===state.province?"#cc9e42":"#ffffff"}" stroke-width="${code===state.province?2:1}"/><text x="${x+cell/2}" y="${y+29}" text-anchor="middle" font-size="14" fill="${level>=3&&code!==dest?"#ffffff":"#003a5d"}">${fmt(row.value,2)}×</text></g>`;
    });});
    host.innerHTML=svgElement(width,height,output);host.querySelector("svg").style.minWidth="740px";
  }
  function drawProfileStack(host,spec){
    if(!spec.rows.length){host.innerHTML=empty();return;}
    const category=row=>({"1":"sd","2":"smp","3":"sma_smk","4":"tertiary"})[row.category]||row.category;
    const labels={sd:"Maksimal SD",smp:"SMP",sma_smk:"SMA/SMK",tertiary:"Perguruan tinggi"},colors={sd:"#c3ced6",smp:"#93b4cd",sma_smk:"#416f8e",tertiary:"#003a5d"};
    const groups=[...new Set(spec.rows.map(r=>`${r.year}|${r.green}|${r.gender}`))];
    const width=Math.max(560,host.clientWidth||850),left=Math.min(280,width*.39),span=width-left-12,rowHeight=70,height=groups.length*rowHeight+28;
    let output='<defs><pattern id="la-profile-missing" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#b9c6d0"/></pattern></defs>';
    groups.forEach((key,i)=>{
      const records=spec.rows.filter(r=>`${r.year}|${r.green}|${r.gender}`===key),first=records[0],groupName=`${first.year} · ${greenName(first.green)} · ${index.labels.gender[first.gender]}`,y=15+i*rowHeight;
      output+=`<text x="0" y="${y+13}" font-size="14" fill="#003a5d">${wrapped(groupName,Math.floor((left-12)/7)).map((line,j)=>`<tspan x="0" dy="${j?17:0}">${esc(line)}</tspan>`).join("")}</text><text x="0" y="${y+48}" font-size="11" fill="#51677a">n kelompok: ${fmt(first.denominator_sample_n)}</text>`;
      let total=0;
      for(const code of ["sd","smp","sma_smk","tertiary"]){const row=records.find(r=>category(r)===code);if(!row||!finite(row.value))continue;const shown=Math.max(0,Math.min(row.value,100-total)),id=registerTip(row,"%",spec.denominator);output+=`<rect x="${left+total/100*span}" y="${y}" width="${shown/100*span}" height="34" fill="${colors[code]}" data-tip="${id}" tabindex="0" role="img" aria-label="${esc(row.label+" "+unitFmt(row.value,"%"))}"/>`;if(shown/100*span>65)output+=`<text x="${left+(total+shown/2)/100*span}" y="${y+23}" text-anchor="middle" font-size="13" fill="${code==="tertiary"||code==="sma_smk"?"#ffffff":"#003a5d"}">${fmt(row.value,1)}%</text>`;total+=shown;}
      if(total<99.99){const id=registerTip({label:groupName+" · bagian tidak tersedia/ditampilkan",value:null,n:first.denominator_sample_n??null,year:first.year},"%",spec.denominator);output+=`<rect x="${left+total/100*span}" y="${y}" width="${(100-total)/100*span}" height="34" fill="url(#la-profile-missing)" data-tip="${id}" tabindex="0"/>`;if(total===0)output+=`<text x="${left+8}" y="${y+23}" font-size="13" fill="#51677a">Tidak ditampilkan / belum tersedia</text>`;}
    });
    host.innerHTML=svgElement(width,height,output)+`<div class="la-status-legend">${Object.entries(labels).map(([key,label])=>`<span><i style="background:${colors[key]}"></i>${label}</span>`).join("")}<span><i class="la-hatch"></i>Tidak tersedia/ditampilkan</span></div>`;
  }
  function drawMap(host,spec){
    const features=boundary?.features||[];if(!features.length){host.innerHTML=empty("Batas kab/kota untuk wilayah ini belum tersedia; gunakan grafik peringkat di samping.");return;}
    const coords=[];function collect(c){if(typeof c[0]==="number")coords.push(c);else c.forEach(collect);}features.forEach(f=>collect(f.geometry.coordinates));
    const width=Math.max(440,host.clientWidth||850),height=430,pad=20;
    const merc=lat=>-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*180/Math.PI;
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const p of coords){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,merc(p[1]));maxY=Math.max(maxY,merc(p[1]));}const scale=Math.min((width-2*pad)/(maxX-minX),(height-2*pad)/(maxY-minY));
    const px=x=>(width-(maxX-minX)*scale)/2+(x-minX)*scale,py=y=>(height-(maxY-minY)*scale)/2+(merc(y)-minY)*scale;
    const valid=spec.rows.filter(r=>finite(r.value)),max=Math.max(...valid.map(r=>Math.abs(r.value)),1),classes=["#e8eff4","#c5d7e4","#93b4cd","#527f9e","#003a5d"];
    function rings(c){if(typeof c[0][0]==="number")return[c];return c.flatMap(rings);}
    let output="";
    for(const feature of features){const code=feature.properties.district_code,row=spec.rows.find(r=>r.id===code)||{label:feature.properties.district_name_map,value:null,n:null},id=registerTip(row,spec.unit,spec.denominator,spec.period||period());const path=rings(feature.geometry.coordinates).map(ring=>ring.map((p,i)=>`${i?"L":"M"}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join("")+"Z").join("");const bin=Math.min(4,Math.floor(Math.abs(row.value)/max*4.999));const color=!finite(row.value)?"#e4e9ed":state.year==="delta"&&row.value<0?["#fbe4dd","#efb8a7","#e18d75","#c75d45","#8f3827"][bin]:classes[bin];output+=`<path d="${path}" fill="${color}" stroke="${code===state.district?"#cc9e42":"#ffffff"}" stroke-width="${code===state.district?3:1}" fill-rule="evenodd" ${spec.readOnly?"":`data-district="${code}"`} data-tip="${id}" tabindex="0" role="${spec.readOnly?"img":"button"}" aria-label="${esc(row.label+" "+unitFmt(row.value,spec.unit))}"/>`;}
    for(const point of spec.points||[]){if(!finite(point.lon)||!finite(point.lat))continue;const id=registerTip(point,"lembaga",spec.denominator,spec.period||period());output+=`<circle cx="${px(point.lon)}" cy="${py(point.lat)}" r="3" fill="${point.color}" stroke="${point.stroke}" stroke-width=".8" data-tip="${id}" tabindex="0" aria-label="${esc(point.label)}"/>`;}
    host.innerHTML=svgElement(width,height,output)+`<div class="la-map-key">${valid.length?classes.map((c,i)=>`<span><i style="background:${c}"></i>${unitFmt(max*i/5,spec.unit)}–${unitFmt(max*(i+1)/5,spec.unit)}</span>`).join(""):"<span>Tidak ada nilai wilayah yang dapat ditampilkan pada kombinasi ini.</span>"}<span>Abu-abu = angka tidak tersedia${state.year==="delta"?"; coral = penurunan (besar perubahan dibaca pada tooltip)":""}</span></div>`;
  }
  function showTip(target,event){const text=tips.get(target.dataset.tip);if(!text)return;tip.innerHTML=text;tip.hidden=false;const rect=target.getBoundingClientRect();tip.style.left=`${Math.max(8,Math.min(innerWidth-330,(event.clientX??rect.left)+12))}px`;tip.style.top=`${Math.max(8,Math.min(innerHeight-tip.offsetHeight-10,(event.clientY??rect.bottom)+12))}px`;}
  app.addEventListener("pointerover",event=>{const target=event.target.closest("[data-tip]");if(target)showTip(target,event);});
  app.addEventListener("pointermove",event=>{const target=event.target.closest("[data-tip]");if(target)showTip(target,event);else tip.hidden=true;});
  app.addEventListener("focusin",event=>{const target=event.target.closest("[data-tip]");if(target)showTip(target,event);});
  app.addEventListener("pointerleave",()=>tip.hidden=true);app.addEventListener("focusout",()=>tip.hidden=true);
  app.addEventListener("keydown",event=>{if(event.key==="Enter"&&event.target.closest("[data-district]"))event.target.closest("[data-district]").dispatchEvent(new MouseEvent("click",{bubbles:true}));});
  app.addEventListener("change",async event=>{
    const key=event.target.dataset.field;if(!key)return;
    if(key==="storyScope"){state.scope=event.target.value;state.focusMode="manual";}
    else state[key]=event.target.value;
    assistantAnswer=null;tip.hidden=true;
    if(key==="province"){state.district="all";if(isStory())state.focusMode="auto";}
    if(["province","scope","storyScope","comparison","district"].includes(key)||key==="year"&&isStory()){
      try{await loadProvince(state.province);}catch(error){app.removeAttribute("aria-busy");app.querySelector(".la-content")?.insertAdjacentHTML("afterbegin",notice("Data pilihan belum dapat dimuat. Coba pilih kembali provinsi atau sektor.","warning"));}
    }else render();
  });
  app.addEventListener("click",async event=>{
    const button=event.target.closest("button,[data-district],[data-story-jump]");if(!button)return;
    if(button.dataset.storyJump){event.preventDefault();$(button.dataset.storyJump)?.scrollIntoView({block:"start",behavior:"smooth"});return;}
    if(button.dataset.storyFocus){state.scope=button.dataset.storyFocus;state.focusMode="manual";await loadProvince(state.province);return;}
    if(button.hasAttribute("data-story-auto")){state.focusMode="auto";await loadProvince(state.province);return;}
    if(button.dataset.scope){const select=$("la-scope");select.value=button.dataset.scope;select.dispatchEvent(new Event("change",{bubbles:true}));return;}
    if(button.dataset.analysisMode){state.mode=button.dataset.analysisMode;if(isStory())await loadProvince(state.province);else render();return;}
    if(button.dataset.chartStep){state.chart=String(Math.max(1,Math.min(29,Number(state.chart)+(button.dataset.chartStep==="next"?1:-1)))).padStart(2,"0");render();return;}
    if(button.dataset.lens){state.mode="insights";state.lens=button.dataset.lens;assistantAnswer=null;render();return;}
    if(button.dataset.ask){state.mode="insights";assistantAnswer=button.dataset.ask;state.lens=button.dataset.ask;render();return;}
    if(button.dataset.evidence){state.mode="insights";const fact=insightModel?.facts.find(f=>f.id===button.dataset.evidence);if(!fact)return;state.lens=fact.lens;if(fact.lens==="gender"&&fact.indicator)state.gapIndicator=fact.indicator;if(fact.lens==="wilayah"&&fact.indicator)state.compareIndicator=fact.indicator;if(fact.lens==="perubahan"&&fact.indicator)state.changeIndicator=fact.indicator;assistantAnswer=fact.lens;render();app.querySelector('[data-plot="insight-main"]')?.scrollIntoView({block:"center",behavior:"smooth"});return;}
    if(button.dataset.topic){state.topic=button.dataset.topic;if(state.topic==="ringkasan")state.mode="story";if(isStory())await loadProvince(state.province);else render();return;}
    if(button.dataset.district){state.district=button.dataset.district;await loadReference();render();return;}
    if(button.dataset.expand){expanded.has(button.dataset.expand)?expanded.delete(button.dataset.expand):expanded.add(button.dataset.expand);render();return;}
    if(button.dataset.csv){downloadCSV(button.dataset.csv);return;}
    if(button.dataset.svg){downloadSVG(button.dataset.svg);return;}
    const action=button.dataset.action;
    if(action==="bandung"){state.district="3204";await loadReference();render();}
    if(action==="province-all"){state.district="all";await loadReference();render();}
    if(action==="method")openMethod();
    if(action==="guide")openGuide();
    if(action==="share")navigator.clipboard?.writeText(location.href).then(()=>{button.textContent="Tautan tersalin";}).catch(()=>{button.textContent="Salin alamat di browser";});
  });
  function save(name,type,content){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function downloadCSV(id){
    const spec=specs.find(s=>s.id===id),quote=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
    const rows=[["kategori","nilai","unit","estimasi_pekerja","sample_n","n_kelompok_denominator","n_upah_asal","n_upah_pembanding","tahun","geografi","denominator","sumber","status_sampel"],...(exportRows.get(id)||[]).map(r=>[r.label,r.value,chartRowUnit(r,spec.unit),r.workers,nOf(r),r.denominator_sample_n,r.origin_sample_n,r.destination_sample_n,r.year||spec.period||period(),r.geography||districtName(),spec.denominator,sourceText(r.raw||r),finite(nOf(r))&&nOf(r)>0&&nOf(r)<30?"Sampel kecil (n<30), indikatif":""])];
    save(`setara-${id}-${state.province}-${state.year}.csv`,"text/csv;charset=utf-8","\ufeff"+rows.map(r=>r.map(quote).join(",")).join("\n"));
  }
  function fullWrap(text,max){const lines=[""];for(const word of text.split(/\s+/)){if(lines.at(-1).length+word.length>max&&lines.at(-1))lines.push("");lines[lines.length-1]+=(lines.at(-1)?" ":"")+word;}return lines;}
  function downloadSVG(id){
    const spec=specs.find(s=>s.id===id),svg=app.querySelector(`[data-plot="${id}"] svg`);if(!svg)return;
    const parts=svg.getAttribute("viewBox").split(/\s+/).map(Number),w=parts[2],h=parts[3];
    const title=fullWrap(spec.title,Math.floor((w-24)/9)),subtitle=fullWrap(spec.subtitle||`${districtName()} · ${spec.period||period()}`,Math.floor((w-24)/6)),footer=fullWrap(`${spec.source||sourceLabel} · ${spec.period||period()}. Denominator: ${spec.denominator}. Satuan: ${unitTitle(spec.unit)}.${smallCountRows(spec).map(r=>` ${r.label}${r.year?" · "+r.year:""}: ${fmt(r.workers)} pekerja; n=${fmt(nOf(r))}; Sampel kecil (n<30), indikatif.`).join("")}`,Math.floor((w-24)/5.5));
    const legendNodes=[...app.querySelectorAll(`#la-card-${id} .la-chart-legend>span,#la-card-${id} .la-status-legend>span,#la-card-${id} .la-map-key>span`)];
    const legendLines=[];let lx=12,ly=15;
    for(const node of legendNodes){const label=node.textContent.trim();if(!label)continue;const length=label.length*6+26;if(lx+length>w-12){lx=12;ly+=20;}const swatch=node.querySelector('i');const color=swatch?.style.background||'#ffffff';legendLines.push(`<rect x="${lx}" y="${ly-10}" width="10" height="10" fill="${swatch?.classList.contains('la-hatch')?'#d5dde3':esc(color)}" stroke="#b9c6d0"/><text x="${lx+15}" y="${ly}" font-size="11" fill="#51677a">${esc(label)}</text>`);lx+=length;}
    const legendHeight=legendLines.length?ly+12:0;
    const headerHeight=title.length*24+subtitle.length*17+16,total=headerHeight+h+legendHeight+footer.length*15+26;
    const clean=svg.cloneNode(true);clean.setAttribute("width",String(w));clean.setAttribute("height",String(h));const serial=new XMLSerializer().serializeToString(clean);
    const texts=(lines,y,size,color,weight)=>lines.map((line,i)=>`<text x="12" y="${y+i*(size+6)}" font-size="${size}" fill="${color}"${weight?' font-weight="700"':''}>${esc(line)}</text>`).join("");
    save(`setara-${id}-${state.province}-${spec.period||state.year}.svg`,"image/svg+xml",svgElement(w+24,total,`<rect width="100%" height="100%" fill="#ffffff"/>${texts(title,24,18,"#003a5d",true)}${texts(subtitle,title.length*24+20,11,"#51677a")}<g transform="translate(12 ${headerHeight})">${serial}</g><g transform="translate(0 ${headerHeight+h})">${legendLines.join("")}</g>${texts(footer,headerHeight+h+legendHeight+18,10,"#51677a")}`));
  }
  function openMethod(){
    let dialog=$("la-method");if(!dialog){dialog=document.createElement("dialog");dialog.id="la-method";dialog.className="la-method";dialog.setAttribute("aria-labelledby","la-method-title");document.body.append(dialog);}
    dialog.innerHTML=`<button class="la-close" aria-label="Tutup metodologi">×</button><h2 id="la-method-title">Definisi dan batas pembacaan</h2><ul><li><b>Cakupan:</b> 34 wilayah provinsi harmonisasi; 514 kab/kota. Pemekaran provinsi tidak dipisahkan ulang tanpa data yang sesuai.</li><li><b>Manufaktur:</b> industri pengolahan KBLI 10–33; konstruksi tidak termasuk. TPT adalah KBLI 13+14.</li><li><b>Denominator:</b> pangsa TPT memakai seluruh pekerja manufaktur; komposisi hijau memakai seluruh pekerja dalam kelompok sama, termasuk tidak terklasifikasi. Profil sumber yang parsial tidak dinormalisasi ulang menjadi 100%.</li><li><b>Dua potong lintang:</b> 2022 bukan panel pekerja; perbedaan tidak membuktikan relokasi, otomasi, atau dampak kebijakan.</li><li><b>Sampel:</b> total dengan 1–29 observasi bertanda indikatif. Proporsi, upah, dan statistik bersampel kecil tetap kosong. Jika n tidak ada pada tabel, dashboard menyatakannya; standard error/CI/CV tidak tersedia pada paket ini.</li><li><b>Upah:</b> nominal; agregat Kanal 1 memasukkan nilai nol yang tercatat, tabel rinci TPT memakai pendapatan positif. Median dua KBLI tidak dirata-ratakan untuk membuat median TPT. n upah berbeda dari n seluruh pekerja.</li><li><b>Hijau:</b> klasifikasi tugas KBJI, bukan sertifikasi perusahaan atau bukti proses produksi hijau.</li><li><b>Pelatihan:</b> inventaris peta 5.918 lembaga memakai kecocokan langsung Green; rekap deck 5.368 memakai penyaringan luas hijau/potensial. Kedua metode tidak dicampur. Belum terdeteksi tidak berarti non-hijau.</li><li><b>Rincian TPT:</b> workbook profil lengkap terutama Jawa Barat. Daerah lain memakai agregat yang tersedia; sel kosong tidak diisi dengan angka Jawa Barat. Daftar KBJI sumber bisa terbatas 10/15 terbesar.</li></ul><p>Sumber tiap angka dapat ditelusuri lewat tabel di bawah grafik dan unduhan CSV. Selisih persentase dilaporkan dalam poin persentase (pp).</p>`;
    dialog.insertAdjacentHTML("beforeend", '<p><a href="#tentang">Baca Tentang data dan metode lengkap →</a></p>');
    dialog.querySelector("a[href=\"#tentang\"]").onclick=()=>dialog.close();
    dialog.querySelector("button").onclick=()=>dialog.close();dialog.showModal();
  }
  let guideStep=0,guide;
  function openGuide(){if(!guide){guide=document.createElement("aside");guide.className="la-guide";guide.setAttribute("role","dialog");guide.setAttribute("aria-label","Cara menggunakan analisis");document.body.append(guide);}guideStep=0;showGuide();}
  function showGuide(){const steps=isStory()?[["Pilih provinsi","Mulai dari provinsi dan tahun survei. Cerita di bawah mengikuti daerah pilihan; tahun kebijakan pada sumber ditulis terpisah dari tahun Sakernas.",".la-story-controls"],["Baca pasar tenaga kerja","Mulai dari seluruh pekerja provinsi: status hijau, upah, gender, formalitas, dan pendidikan. Bagian ini tidak berubah ketika sektor fokus diganti.","#story-pasar"],["Persempit ke sektor","Setelah memahami kondisi provinsi, pilih lensa transisi daerah atau Baca sektor lain. Angka di bagian selanjutnya mengikuti sektor pilihan.",".la-story-focuses"],["Baca angka dan sampel","Arahkan kursor atau fokuskan batang/titik. Jumlah pekerja, pangsa, dan ukuran sampel menjawab pertanyaan berbeda. Arsiran bukan nol.",".la-chart"],["Periksa bukti dan batasnya","Buka sumber kebijakan serta angka pembentuk cerita. Dua survei bukan panel; kebijakan terbaru tidak menjelaskan selisih 2022 secara kausal.",".la-story-sources"]]:[["Pilih pertanyaan","Pilih salah satu dari 29 grafik yang mengikuti susunan Labor Analysis. Gunakan Sebelumnya/Berikutnya untuk menelusurinya, atau buka Jelajah temuan untuk analisis kesenjangan dan pembanding.",".la-topics"],["Tentukan geografi dan waktu","Pilih provinsi, tahun, dan kabupaten/kota. Tombol Kabupaten Bandung tersedia untuk membuka fokus lapangan dengan satu klik.",".la-controls"],["Periksa cakupan pekerja","Sektor dapat diganti. Pada lensa gender, pendidikan, dan upah, kedua gender dibandingkan sekaligus. Wilayah pembanding bisa Indonesia, provinsi induk, atau provinsi lain.","#la-scope"],["Baca sumbu dan denominator","Jumlah, persen, dan perubahan poin persentase berbeda. Arahkan kursor atau fokuskan suatu batang untuk melihat angka dan sampelnya.",".la-chart"],["Telusuri angka dan artinya","Klik Lihat grafik pada ringkasan, atau tanyakan topik pada Asisten temuan. Buka angka dan sumbernya. Jawaban otomatis hanya memakai fakta tersedia dan belum menjelaskan sebab-akibat.",".la-field-questions"]];document.querySelectorAll(".la-guide-focus").forEach(e=>e.classList.remove("la-guide-focus"));const [title,text,selector]=steps[guideStep],target=app.querySelector(selector);target?.classList.add("la-guide-focus");target?.scrollIntoView({block:"nearest"});guide.innerHTML=`<small>Analisis · langkah ${guideStep+1} dari ${steps.length}</small><h3>${title}</h3><p>${text}</p><div><button data-guide="close">Tutup</button><button data-guide="prev"${guideStep===0?" disabled":""}>Kembali</button><button data-guide="next">${guideStep===steps.length-1?"Selesai":"Lanjut"}</button></div>`;guide.onclick=e=>{const action=e.target.dataset.guide;if(action==="close"||(action==="next"&&guideStep===steps.length-1)){guide.remove();guide=null;document.querySelectorAll(".la-guide-focus").forEach(n=>n.classList.remove("la-guide-focus"));}else if(action==="next"){guideStep++;showGuide();}else if(action==="prev"){guideStep--;showGuide();}};}
  let resizeTimer;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!$("hal-diagram").hidden){tips=new Map();tipCount=0;for(const spec of specs)draw(spec);}},180);});
  window.addEventListener("hashchange",async()=>{
    tip.hidden=true;
    if(!location.hash.startsWith("#diagram")&&guide){guide.remove();guide=null;document.querySelectorAll(".la-guide-focus").forEach(n=>n.classList.remove("la-guide-focus"));}
    if(!location.hash.startsWith("#diagram"))return;
    const topic=location.hash.split(":")[1];
    if(!topic){state.topic="ringkasan";state.mode="story";}
    else if(TOPICS.some(t=>t[0]===topic))state.topic=topic;
    if(!data){init();return;}
    if(isStory())await loadProvince(state.province);else render();
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&guide){guide.remove();guide=null;document.querySelectorAll(".la-guide-focus").forEach(n=>n.classList.remove("la-guide-focus"));}});
  if(location.hash.startsWith("#diagram"))init();
})();
