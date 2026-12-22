/* Fakta untuk Diagram. Hanya menghitung agregat yang tersedia; tidak mengimputasi
   sel kosong, menggabungkan median, atau menaksir signifikansi statistik. */
(function (root) {
  "use strict";
  const valid = v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const safe = r => r && r.reliability !== "suppressed" && !r.indicative && (!valid(r.n) || r.n >= 30);
  const GREEN = {all:"Semua status",green:"Hijau",potential:"Potensial hijau",non_green:"Non-hijau",unknown:"Tidak terklasifikasi"};
  const GENDER = {all:"Semua gender",female:"Perempuan",male:"Laki-laki"};
  const EDUCATION = {sd:"Maksimal SD",smp:"SMP",sma_smk:"SMA/SMK",tertiary:"Perguruan tinggi"};
  const INDICATORS = {
    workers:{label:"Jumlah pekerja",unit:"orang",denominator:"jumlah pekerja pada sektor, wilayah, status hijau, dan gender yang sama"},
    green_share:{label:"Pangsa pekerjaan hijau",unit:"%",denominator:"seluruh pekerja pada sektor, wilayah, dan gender yang sama, termasuk tidak terklasifikasi"},
    potential_share:{label:"Pangsa pekerjaan potensial hijau",unit:"%",denominator:"seluruh pekerja pada sektor, wilayah, dan gender yang sama, termasuk tidak terklasifikasi"},
    formal:{label:"Pangsa pekerja formal",unit:"%",denominator:"seluruh pekerja pada sektor, wilayah, status hijau, dan gender yang sama"},
    full_time:{label:"Bekerja ≥35 jam/minggu",unit:"%",denominator:"pekerja pada sektor, wilayah, status hijau, dan gender yang sama dalam cakupan indikator jam kerja sumber"},
    wage:{label:"Median upah nominal",unit:"Rp",denominator:"pekerja pada kelompok yang sama dengan pendapatan tercatat; lihat cakupan sumber"},
    education:{label:"Pangsa pendidikan",unit:"%",denominator:"seluruh pekerja pada sektor, wilayah, status hijau, dan gender yang sama; kategori lain tetap di denominator"}
  };
  function lookup(dataset, q) {
    const level=q.district&&q.district!=="all"?"district":dataset?.meta.province==="IDN"?"national":"province";
    return [...(dataset?.metrics||[]),...(dataset?.sectors||[])].find(r=>r.year===Number(q.year)&&r.scope===q.scope&&r.green===q.green&&r.gender===q.gender&&r.level===level&&(level!=="district"||r.code===q.district))||null;
  }
  function observe(dataset, q, indicator, jabar, education="sd") {
    const info=INDICATORS[indicator],m=lookup(dataset,q);
    const out={indicator,value:null,unit:info.unit,workers:indicator==="wage"?m?.wage_workers??null:m?.workers??null,n:null,denominator_sample_n:null,year:Number(q.year),green:q.green,gender:q.gender,source:m?.source,denominator:info.denominator};
    if(indicator==="workers")return {...out,value:m?.workers??null,n:m?.n??null,indicative:m?.indicative??false};
    if(indicator==="green_share"||indicator==="potential_share"){
      const g=indicator==="green_share"?"green":"potential",num=lookup(dataset,{...q,green:g}),den=lookup(dataset,{...q,green:"all"});
      const ok=num&&den&&safe(num)&&safe(den)&&valid(num.n)&&valid(den.n)&&den.workers>0;
      return {...out,value:ok?100*num.workers/den.workers:null,workers:num?.workers??null,n:num?.n??null,denominator_sample_n:den?.n??null,green:g,source:[num?.source,den?.source].filter(Boolean).join("; "),indicative:num?.indicative??false};
    }
    const workbook=dataset?.meta.province==="32"&&q.district==="all"&&q.scope==="tpt";
    const field={formal:"formality",wage:"wage_median",full_time:"full_time",education:"education"}[indicator];
    const category=indicator==="formal"?"formal":indicator==="education"?education:null;
    if(workbook){
      const r=jabar?.tables.profiles_tpt.find(r=>r.year===Number(q.year)&&r.indicator===field&&r.green===q.green&&r.gender===q.gender&&(!category||r.category===category));
      if(r)return {...out,value:r.reliability!=="suppressed"?r.value:null,workers:r.workers??null,n:r.sample_n??null,denominator_sample_n:r.denominator_sample_n??null,population_sample_n:r.population_sample_n??null,source_id:r.source_id,source_row:r.source_row,source:r.source,raw:r,indicative:r.indicative??false,category:education};
    }
    if(indicator==="education"){
      const level=q.district!=="all"?"district":dataset?.meta.province==="IDN"?"national":"province";
      const p=dataset?.profiles.find(r=>r.year===Number(q.year)&&r.scope===q.scope&&r.green===q.green&&r.gender===q.gender&&r.level===level&&(level!=="district"||r.code===q.district));
      const code={sd:"1",smp:"2",sma_smk:"3",tertiary:"4"}[education],r=p?.education.find(r=>r.code===code);
      return {...out,value:r&&valid(r.share)&&r.n>=30&&p.n>=30?100*r.share:null,workers:r?.workers??null,n:r?.n??null,denominator_sample_n:p?.n??null,source:p?.source,category:education};
    }
    const n=indicator==="wage"?m?.wage_n:m?.n;
    const value=indicator==="wage"?m?.wage:valid(m?.[indicator])?100*m[indicator]:null;
    const ok=m&&safe(m)&&(!valid(n)||n>=30)&&(indicator!=="wage"||m.wage_reliability!=="suppressed");
    return {...out,value:ok?value??null:null,n:n??null};
  }
  function build({data,jabar,index,state,reference,referenceName}) {
    const year=state.year==="delta"?2024:Number(state.year),q={scope:state.scope,year,green:state.green,gender:state.gender,district:state.district};
    const read=(indicator,overrides={})=>observe(data,{...q,...overrides},indicator,jabar,state.education);
    const genderIndicators=["formal","wage","green_share","potential_share","education","full_time"];
    function pairs(indicator,yr=year){
      const groups=["green_share","potential_share"].includes(indicator)?["all"]:state.green==="all"?["all","green","potential","non_green"]:[state.green];
      return groups.flatMap(g=>["female","male"].map(gender=>({...read(indicator,{year:yr,green:g,gender}),pair_id:g,pair_label:GREEN[g],side:gender,label:`${GREEN[g]} · ${GENDER[gender]}`,geography:state.place,color:gender==="female"?"#d8634f":"#003a5d"}))).filter((r,i,rows)=>r.pair_id!=="all"||rows.some(x=>x.pair_id==="all"&&valid(x.value)));
    }
    const genderPairs=Object.fromEntries(genderIndicators.map(ind=>[ind,pairs(ind)]));
    const facts=[];
    function add(id,lens,title,description,rows,question,extra={}) {facts.push({id,lens,title,description,rows,question,...extra});}
    const total=read("workers"),before=read("workers",{year:2022});
    if(valid(total.value))add("scale","perubahan",`${year!==2022&&valid(before.value)&&before.value>0?`Jumlah pekerja ${total.value===before.value?"tetap":`${total.value>before.value?"bertambah":"berkurang"} ${number(Math.abs(100*(total.value-before.value)/before.value),1)}%`} sejak 2022`:`${number(total.value)} pekerja pada sektor terpilih`}`,`${number(total.value)} pekerja pada ${year}.${valid(before.value)&&year!==2022?` Selisih terhadap 2022: ${signed(total.value-before.value)} orang (${before.value>0?signed(100*(total.value-before.value)/before.value,1)+"%":"persentase tidak tersedia"}).`:""}${total.indicative||before.indicative?" Total bersampel kecil bersifat indikatif.":""}`,[total,...year!==2022?[before]:[]],"Perubahan proses, rekrutmen, atau komposisi usaha apa yang perlu dikonfirmasi di lapangan?");
    for(const indicator of genderIndicators){
      const rows=genderPairs[indicator],groups=[...new Set(rows.map(r=>r.pair_id))];
      const complete=groups.map(g=>{const f=rows.find(r=>r.pair_id===g&&r.side==="female"),m=rows.find(r=>r.pair_id===g&&r.side==="male");return f&&m&&valid(f.value)&&valid(m.value)?{f,m,diff:f.value-m.value}:null}).filter(Boolean).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff));
      if(!complete.length)continue;
      const {f,m,diff}=complete[0],amount=indicator==="wage"?rupiah(Math.abs(diff)):`${number(Math.abs(diff),1)} poin persentase`;
      const what=indicator==="education"?`pangsa pendidikan ${EDUCATION[state.education]}`:INDICATORS[indicator].label.toLowerCase();
      const where=f.pair_id==="all"?"seluruh status hijau":GREEN[f.pair_id].toLowerCase();
      const direction=diff===0?"sama dengan":`${diff>0?"lebih tinggi":"lebih rendah"} ${amount} daripada`;
      const unknown=[f,m].some(r=>!valid(r.n));
      add(`gender-${indicator}`,indicator==="education"?"pendidikan":indicator==="wage"?"upah":"gender",`Pada ${where}, ${what} perempuan ${direction} laki-laki`,`${where} · ${year}: perempuan ${display(f.value,f.unit)}, laki-laki ${display(m.value,m.unit)}. ${complete.length>1?"Pasangan dengan selisih absolut terbesar di antara kelompok yang angkanya tersedia. ":""}${indicator==="wage"&&m.value>0?`Rasio median perempuan terhadap laki-laki: ${number(100*f.value/m.value,1)}%. `:""}${unknown?"n indikator tidak dicantumkan lengkap pada sumber. ":""}${indicator==="wage"?"Selisih median belum disesuaikan untuk jam kerja, jabatan, dan pendidikan; bukan ukuran upah untuk pekerjaan yang sama.":indicator==="education"?"Komposisi pendidikan belum mengukur akses pendidikan atau keterampilan hijau aktual.":"Perbedaan deskriptif; belum menunjukkan penyebab atau signifikansi statistik."}`,[f,m],indicator==="wage"?"Apakah jam kerja, jabatan, dan status hubungan kerja berbeda antara perempuan dan laki-laki?":"Bagaimana pembagian jabatan, tugas, dan akses pelatihan pada kedua kelompok?",{indicator,pair_id:f.pair_id,diff});
    }
    const refQuery={...q,district:"all"};
    const comparison=Object.keys(INDICATORS).map(indicator=>{
      const own=read(indicator),other=observe(reference,refQuery,indicator,jabar,state.education);
      return {indicator,own:{...own,label:state.place,side:"selected",pair_id:indicator,pair_label:INDICATORS[indicator].label,geography:state.place,color:"#003a5d"},other:{...other,label:referenceName,side:"reference",pair_id:indicator,pair_label:INDICATORS[indicator].label,geography:referenceName,color:"#cc9e42"}};
    });
    for(const indicator of ["potential_share","green_share","formal","wage"]){
      const c=comparison.find(c=>c.indicator===indicator);if(!valid(c.own.value)||!valid(c.other.value)||state.place===referenceName)continue;
      const diff=c.own.value-c.other.value,amount=indicator==="wage"?rupiah(Math.abs(diff)):`${number(Math.abs(diff),1)} poin persentase`;
      add(`region-${indicator}`,"wilayah",`${INDICATORS[indicator].label} ${diff===0?"sama dengan":`${diff>0?"lebih tinggi":"lebih rendah"} ${amount} dari`} ${referenceName}`,`${state.place}: ${display(c.own.value,c.own.unit)}; ${referenceName}: ${display(c.other.value,c.other.unit)}. Sektor, tahun, gender, dan definisi indikator disamakan. ${indicator.includes("share")?"Status hijau menjadi kategori indikator; denominator tetap seluruh status.":""}`,[c.own,c.other],"Apakah komposisi jabatan dan karakteristik perusahaan menjelaskan perbedaan antardaerah?",{indicator,diff});
    }
    const changes=((index.meta?.years||[2022,2024]).length>1?Object.keys(INDICATORS):[]).filter(ind=>ind!=="education").map(indicator=>{
      const a=read(indicator,{year:2022}),b=read(indicator,{year:2024});
      return {indicator,a,b,diff:valid(a.value)&&valid(b.value)?b.value-a.value:null};
    });
    for(const c of changes){if(!valid(c.diff))continue;const amount=c.a.unit==="Rp"?rupiah(Math.abs(c.diff)):c.a.unit==="%"?number(Math.abs(c.diff),1)+" poin persentase":number(Math.abs(c.diff))+" pekerja";
      add(`change-${c.indicator}`,"perubahan",`${INDICATORS[c.indicator].label} ${c.diff===0?"tetap":`${c.diff>0?"naik":"turun"} ${amount}`} antara 2022`,`2022: ${display(c.a.value,c.a.unit)}; 2024: ${display(c.b.value,c.b.unit)}. ${c.a.indicative||c.b.indicative?"Total bersampel kecil bersifat indikatif. ":""}Dua survei potong lintang; bukan perpindahan pekerja yang sama.${c.indicator==="wage"?" Perubahan upah masih nominal.":""}`,[c.a,c.b],"Tugas atau proses produksi apa yang berubah sejak 2022?",{indicator:c.indicator,diff:c.diff});
    }
    const preferred=state.lens==="gender"?`gender-${state.gapIndicator}`:state.lens==="pendidikan"?"gender-education":state.lens==="upah"?"gender-wage":state.lens==="wilayah"?`region-${state.compareIndicator}`:`change-${state.changeIndicator||"potential_share"}`;
    const lensPriority=[state.lens,"wilayah","perubahan","gender","upah","pendidikan"];
    const ordered=[...facts.filter(f=>f.id===preferred),...facts.filter(f=>f.id!==preferred).sort((a,b)=>lensPriority.indexOf(a.lens)-lensPriority.indexOf(b.lens))];
    const selected=[];for(const fact of ordered){if(selected.some(f=>f.lens===fact.lens))continue;selected.push(fact);if(selected.length===3)break;}
    return {facts,selected,genderPairs,comparison,changes,year,query:q,read};
  }
  const number=(v,digits=0)=>new Intl.NumberFormat("id-ID",{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(v);
  const signed=(v,digits=0)=>(v>0?"+":"")+number(v,digits);
  const rupiah=v=>`Rp${number(v/1e6,2)} jt`;
  const display=(v,unit)=>unit==="Rp"?rupiah(v):number(v,unit==="%"?1:0)+(unit==="%"?"%":" orang");
  const api={valid,lookup,observe,build,INDICATORS,EDUCATION,GREEN};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.LaborInsights=api;
})(typeof window!=="undefined"?window:globalThis);
