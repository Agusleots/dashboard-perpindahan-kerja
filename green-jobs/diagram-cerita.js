/* Cerita provinsi: konteks kebijakan terdokumentasi dipisahkan dari ukuran
   pekerjaan Sakernas. Rekomendasi lensa bukan peringkat resmi green jobs. */
(function(root){
  "use strict";
  const engine=()=>root.LaborInsights||(typeof require!=="undefined"?require('./diagram-temuan.js'):null);
  const yearOf=state=>state.year==="delta"?2024:Number(state.year);
  const scopeLabel=(scope,index)=>index.labels.scopes[scope]||(scope.startsWith("sector_")?index.labels.sectors[scope.slice(7)]:scope.startsWith("kbli_")?`KBLI ${scope.slice(5)} · ${index.labels.kbli[scope.slice(5)]||scope.slice(5)}`:scope);
  function count(data,scope,year){return engine().lookup(data,{scope,year,district:"all",green:"all",gender:"all"});}
  const eligible=r=>r&&r.n>=30&&r.workers>0&&!r.indicative;
  function basis(data,index,year){
    const den=count(data,"all_workers",year);
    return data.sectors.filter(r=>r.year===year&&r.kind==="sector17"&&r.level==="province"&&r.green==="all"&&r.gender==="all"&&engine().valid(r.workers)).map(r=>({...r,label:index.labels.sectors[r.industry_code],share:eligible(r)&&eligible(den)?100*r.workers/den.workers:null})).sort((a,b)=>b.workers-a.workers);
  }
  function coverage(data,scope,anchorYear=2024){
    const E=engine(),q={scope,year:anchorYear,district:"all",green:"all",gender:"all"},all=E.lookup(data,q),dimensions=[];
    if(!eligible(all))return dimensions;
    if(["green","potential","non_green"].some(g=>eligible(E.lookup(data,{...q,green:g}))))dimensions.push("komposisi status");
    if(["female","male"].every(g=>eligible(E.lookup(data,{...q,gender:g}))))dimensions.push("komposisi gender");
    const groups=["all","green","potential","non_green"].flatMap(g=>["all","female","male"].map(sex=>E.lookup(data,{...q,green:g,gender:sex}))).filter(Boolean);
    if(groups.some(r=>r.n>=30&&E.valid(r.formal)&&r.reliability!=="suppressed"))dimensions.push("formalitas");
    if(groups.some(r=>r.wage_n>=30&&E.valid(r.wage)&&r.wage_reliability!=="suppressed"))dimensions.push("upah");
    return dimensions;
  }
  function selectFocus({data,index,state,research}){
    const year=yearOf(state),anchorYear=Math.max(...(index.meta?.years||[2022,2024])),profile=(research?.provinces||[]).find(p=>p.code===state.province),candidates=(profile?.candidates||[]).map((c,i)=>({...c,position:i,coverage:coverage(data,c.scope,anchorYear),metric:count(data,c.scope,year),anchorMetric:count(data,c.scope,anchorYear),dataLabel:scopeLabel(c.scope,index)}));
    const eligibleCandidates=candidates.filter(c=>eligible(c.anchorMetric));
    for(const c of candidates)c.storyReady=c.coverage.length>=2&&c.coverage.some(d=>d==="komposisi status"||d==="komposisi gender");
    const recommended=eligibleCandidates.find(c=>c.storyReady)||eligibleCandidates[0];
    const fallback=basis(data,index,anchorYear).find(eligible);
    const fallbackScope=fallback?.industry_code==="03"?"manufacturing":fallback?.scope||"all_workers";
    const autoScope=recommended?.scope||fallbackScope;
    const selected=state.focusMode==="manual"?state.scope:autoScope;
    const match=candidates.find(c=>c.scope===selected);
    return {scope:selected,autoScope,profile,candidates,selected:match,reason:state.focusMode==="manual"?"manual":recommended?"policy-and-sample":"statistical-fallback",year};
  }
  const countyName=d=>d.code==="3101"?"Kabupaten Administrasi Kepulauan Seribu":/^(Kota|Kabupaten)\b/i.test(d.name)?d.name:`Kabupaten ${d.name}`;
  function marketOverview({data,index,jabar,state}){
    const E=engine(),year=yearOf(state),name=state.place||data.meta.name;
    const q={scope:"all_workers",year,district:"all",green:"all",gender:"all"};
    const read=(indicator,overrides={})=>E.observe(data,{...q,...overrides},indicator,jabar);
    const total=read("workers"),previous=read("workers",{year:2022});
    const statuses=["green","potential","non_green","unknown"].map(g=>{
      const r=read("workers",{green:g});
      return {...r,unit:"%",denominator:"seluruh pekerja pada wilayah dan tahun yang sama, semua sektor dan gender, termasuk tidak terklasifikasi",value:E.valid(r.value)&&r.n>=30&&total.n>=30&&total.value>0?100*r.value/total.value:null,workers:r.value,denominator_sample_n:total.n,green:g,group:"market",group_label:name,series:g,label:E.GREEN[g],geography:name,color:{green:"#00806a",potential:"#cc9e42",non_green:"#003a5d",unknown:"#c3ced6"}[g]};
    });
    const model=E.build({data,jabar,index,state:{...state,...q,year:String(year),place:name,scopeLabel:"Seluruh pekerja",education:"sd",lens:"gender",gapIndicator:"formal"}});
    const template=id=>(root.LaborChartTemplates||(typeof require!=="undefined"?require('./diagram-grafik.js'):null)).build({data,national:data,jabar,index,state:{...state,...q,year:String(year),chart:id,place:name,provinceName:name,scopeLabel:"Seluruh pekerja"}});
    const education=["green","potential","non_green"].flatMap(g=>Object.entries(E.EDUCATION).map(([category,label])=>{
      const r=E.observe(data,{...q,green:g},"education",jabar,category);
      return {...r,green:g,category,label:`${E.GREEN[g]} · ${label}`,category_label:label,geography:name};
    }));
    const comparison=["green","potential","non_green","unknown"].flatMap(g=>(index.meta?.years||[2022,2024]).map(yr=>{
      const r=read("workers",{year:yr,green:g}),den=read("workers",{year:yr});
      return {...r,label:`${yr} · ${E.GREEN[g]}`,denominator:"seluruh pekerja pada wilayah dan tahun yang sama, semua sektor dan gender, termasuk tidak terklasifikasi",green:g,value:E.valid(r.value)&&r.n>=30&&den.n>=30&&den.value>0?100*r.value/den.value:null,workers:r.value,denominator_sample_n:den.n,unit:"%"};
    }));
    return {name,year,total,previous,statuses,comparison,education,model,template,read,wage:read("wage"),formal:read("formal"),wagePairs:model.genderPairs.wage,formalPairs:model.genderPairs.formal,educationPairs:model.genderPairs.education};
  }
  function questions(scope){
    if(scope==="tpt"||scope==="textile"||scope==="apparel"||["kbli_13","kbli_14"].includes(scope))return ["Pada tahap pemintalan, penenunan, pewarnaan, atau penjahitan, tugas apa yang berubah untuk menghemat energi, air, dan bahan kimia?","Siapa yang menerima pelatihan mesin dan proses baru, dan bagaimana aksesnya menurut gender serta status kontrak?","Apakah perubahan proses diikuti perubahan jam kerja, upah, keselamatan, atau penggunaan pekerja alih daya?"];
    if(scope==="sector_01")return ["Kegiatan lahan, budidaya, kehutanan, atau perikanan mana yang benar-benar berubah, dan bagaimana praktik keberlanjutannya diverifikasi?","Keterampilan apa yang dibutuhkan untuk pengelolaan sumber daya, pemantauan, efisiensi input, atau pengolahan hasil?","Apakah petani, nelayan, masyarakat adat dan pekerja perempuan memperoleh manfaat serta akses pelatihan yang setara?"];
    if(scope==="sector_02"||scope==="kbli_24")return ["Bagaimana kebutuhan tugas berubah pada operasi, pengolahan mineral, efisiensi energi, pengendalian emisi, dan pemulihan lingkungan?","Kelompok pekerja mana yang menghadapi perubahan permintaan keterampilan, dan adakah jalur pelatihan menuju tugas atau sektor lain?","Apakah penggunaan teknologi baru disertai perlindungan keselamatan, kontrak, dan penghasilan pekerja?"];
    if(scope==="sector_04")return ["Teknologi pembangkitan, jaringan, atau layanan energi apa yang berubah, dan tugas apa yang bertambah atau berkurang?","Apakah pelatihan menjangkau pekerja operasi lama, teknisi baru, perempuan, dan pekerja kontrak?","Bagaimana keterampilan energi terbarukan dibedakan dari pekerjaan listrik/gas secara umum dalam data dan pelatihan?"];
    if(scope==="sector_09")return ["Bagaimana penginapan dan usaha makan-minum mengubah penggunaan energi, air, bahan baku, dan pengelolaan sampah?","Apakah perubahan standar layanan memengaruhi tugas, pelatihan, jam kerja, dan penghasilan pekerja?","Siapa yang menanggung biaya perubahan dan siapa yang memperoleh manfaatnya di antara pekerja tetap, kontrak, dan usaha kecil?"];
    if(scope==="sector_08")return ["Apakah perubahan armada, bahan bakar, rantai dingin, atau sistem logistik mengubah tugas pekerja?","Keterampilan perawatan, keselamatan dan operasi apa yang dibutuhkan, dan siapa yang memperoleh pelatihan?","Bagaimana perubahan teknologi memengaruhi pengemudi, pekerja gudang, pekerja kontrak, serta pendapatan mereka?"];
    return ["Proses, teknologi, dan tugas apa yang berubah untuk meningkatkan efisiensi sumber daya dan mengurangi dampak lingkungan?","Siapa yang memperoleh pelatihan dan siapa yang tertinggal menurut gender, pendidikan, serta hubungan kerja?","Apakah perubahan tugas diikuti perubahan kualitas pekerjaan, jam kerja, keselamatan, dan upah?"];
  }
  function build(ctx){
    const {data,national,jabar,index,state,research}=ctx,E=engine(),selection=selectFocus(ctx),year=yearOf(state);
    const name=state.place||index.provinces.find(p=>p.code===state.province)?.name||state.province;
    const q={scope:selection.scope,year,district:"all",green:"all",gender:"all"};
    const read=(indicator,overrides={},dataset=data)=>E.observe(dataset,{...q,...overrides},indicator,jabar,state.education||"sd");
    const total=count(data,"all_workers",year),focus=count(data,selection.scope,year),previous=count(data,selection.scope,2022),natFocus=count(national,selection.scope,year),natTotal=count(national,"all_workers",year);
    const provinceShare=eligible(focus)&&eligible(total)?100*focus.workers/total.workers:null,nationalShare=eligible(natFocus)&&eligible(natTotal)?100*natFocus.workers/natTotal.workers:null;
    const model=E.build({data,jabar,index,state:{...state,...q,year:String(year),province:state.province,place:name,scopeLabel:scopeLabel(selection.scope,index),lens:"gender",gapIndicator:"formal",compareIndicator:"potential_share",education:"sd",changeIndicator:"workers"},reference:national,referenceName:"Indonesia"});
    const statuses=["non_green","potential","green","unknown"].map(g=>{
      const r=read("workers",{green:g}),value=E.valid(r.value)&&r.n>=30&&eligible(focus)&&!r.indicative?100*r.value/focus.workers:null;
      return {...r,unit:"%",denominator:"seluruh pekerja pada sektor dan provinsi yang sama, termasuk tidak terklasifikasi",year,green:g,group:"province",group_label:name,series:g,label:`${name} · ${E.GREEN[g]}`,value,workers:r.value,denominator_sample_n:focus?.n??null,color:{green:"#00806a",potential:"#cc9e42",non_green:"#003a5d",unknown:"#c3ced6"}[g],geography:name};
    });
    const countyParent=["tpt","textile","apparel"].includes(selection.scope)||selection.scope.startsWith("kbli_")?"manufacturing":"all_workers";
    const countyDenominatorLabel=countyParent==="manufacturing"?"seluruh pekerja manufaktur setempat":"seluruh pekerja setempat";
    const countyRows=index.districts.filter(d=>d.province===state.province).map(d=>{
      const r=read("workers",{district:d.code}),den=E.lookup(data,{...q,district:d.code,scope:countyParent});
      return {...r,id:d.code,label:countyName(d),workers:r.value,value:r.value,share:E.valid(r.value)&&r.n>=30&&eligible(den)&&!r.indicative?100*r.value/den.workers:null,geography:countyName(d),year,color:d.code==="3204"?"#cc9e42":"#003a5d"};
    }).filter(r=>E.valid(r.value)).sort((a,b)=>b.value-a.value);
    const mostDependent=[...countyRows].filter(r=>E.valid(r.share)).sort((a,b)=>b.share-a.share)[0]||null;
    const scopedState={...state,province:state.province,scope:selection.scope,district:"all",year:String(year),green:"all",gender:"all",place:name,scopeLabel:scopeLabel(selection.scope,index),provinceName:name};
    const template=id=>(root.LaborChartTemplates||(typeof require!=="undefined"?require('./diagram-grafik.js'):null)).build({data,national,jabar,index,state:{...scopedState,chart:id}});
    const usable=s=>s.rows?.some(r=>E.valid(r.value));
    const qualityCandidates=[{id:"14",lens:"formalitas"},{id:"05",lens:"komposisi gender"}];
    const quality=qualityCandidates.map(c=>({...c,specs:template(c.id)})).find(c=>c.specs.some(usable))||null;
    const educationCandidates=["13","04"].map(id=>({id,specs:template(id)}));
    const education=educationCandidates.find(c=>c.specs.some(usable))||null;
    const wage=template("17").filter(usable);
    const formalFact=model.facts.find(f=>f.id==="gender-formal"),educationFact=model.facts.find(f=>f.id==="gender-education"),wageFact=model.facts.find(f=>f.id==="gender-wage");
    const changes=model.changes;
    const overallWage=read("wage"),wageChange=changes.find(c=>c.indicator==="wage");
    const evidence=[{...read("workers"),label:`${year} · pekerja sektor fokus`,geography:name},{...read("workers",{year:2022}),label:"2022 · pekerja sektor fokus",geography:name},...statuses,...(formalFact?.rows||[]),...(wageFact?.rows||[])];
    return {name,selection,scope:selection.scope,dataLabel:scopeLabel(selection.scope,index),year,total,focus,previous,provinceShare,nationalShare,basis:basis(data,index,year),statuses,countyRows,countyDenominatorLabel,mostDependent,model,quality,education,wage,formalFact,educationFact,wageFact,overallWage,wageChange,changes,evidence,questions:questions(selection.scope),template,market:marketOverview(ctx)};
  }
  const api={selectFocus,build,basis,scopeLabel,eligible,coverage,questions,countyName,marketOverview};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LaborProvinceStory=api;
})(typeof window!=="undefined"?window:globalThis);
