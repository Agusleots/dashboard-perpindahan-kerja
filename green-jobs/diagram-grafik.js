/* Katalog grafik mengikuti 04_graphs/output/chart_manifest.csv.
   PNG dipakai sebagai acuan, bukan data. Angka selalu dari agregat tersanitasi. */
(function(root){
  "use strict";
  const catalog=[
    [1,"Struktur sektor & wilayah","Jumlah pekerja 17 sektor per kabupaten/kota"],
    [2,"Struktur sektor & wilayah","Komposisi lima kelompok sektor per kabupaten/kota"],
    [3,"Struktur sektor & wilayah","Komposisi 17 sektor per kabupaten/kota"],
    [4,"Profil pekerja","Pendidikan menurut status hijau"],
    [5,"Profil pekerja","Komposisi gender menurut status hijau"],
    [6,"Profil pekerja","Formalitas menurut status hijau"],
    [7,"Profil pekerja","Jenis kontrak menurut status hijau"],
    [8,"Profil pekerja","Rata-rata dan median umur serta jam kerja"],
    [9,"Profil pekerja","Rata-rata dan median upah menurut status hijau"],
    [10,"Upah antarwilayah","Peringkat median upah per kabupaten/kota"],
    [11,"Upah antarwilayah","Median upah wilayah menurut status hijau"],
    [12,"Diagnostik sampel","Ukuran sampel upah per kabupaten/kota"],
    [13,"Gender & kualitas pekerjaan","Komposisi pendidikan menurut status hijau dan gender"],
    [14,"Gender & kualitas pekerjaan","Formalitas menurut status hijau dan gender"],
    [15,"Gender & kualitas pekerjaan","Kontrak tertulis menurut status hijau dan gender"],
    [16,"Gender & kualitas pekerjaan","Umur dan jam kerja menurut status hijau dan gender"],
    [17,"Gender & kualitas pekerjaan","Median upah menurut status hijau dan gender"],
    [18,"Struktur sektor & wilayah","Peta pangsa sektor pilihan per kabupaten/kota"],
    [19,"Struktur sektor & wilayah","Matriks subsektor manufaktur per kabupaten/kota"],
    [20,"Struktur sektor & wilayah","Struktur subsektor manufaktur"],
    [21,"Pekerjaan hijau lintas sektor","Komposisi status hijau pada 17 sektor"],
    [22,"Pekerjaan hijau lintas sektor","Skala dan intensitas pekerjaan terkait transisi pada 17 sektor"],
    [23,"Pekerjaan hijau lintas sektor","Komposisi status hijau pada subsektor manufaktur"],
    [24,"Pekerjaan hijau lintas sektor","Skala dan intensitas pekerjaan terkait transisi pada subsektor manufaktur"],
    [25,"Jabatan & pembanding nasional","Pekerjaan dominan pada sektor pilihan di Indonesia"],
    [26,"Jabatan & pembanding nasional","Komposisi status hijau sektor pilihan di Indonesia"],
    [27,"Pekerjaan hijau lintas sektor","Jumlah pekerja dan pangsa hijau pada 17 sektor"],
    [28,"Pekerjaan hijau lintas sektor","Jumlah pekerja dan pangsa hijau pada subsektor manufaktur"],
    [29,"Jabatan & pembanding nasional","Pekerjaan dominan pada wilayah dan sektor pilihan"]
  ].map(([number,group,title])=>({number,id:String(number).padStart(2,"0"),group,title}));
  const colors={green:"#00806a",potential:"#cc9e42",non_green:"#003a5d",unknown:"#c3ced6",all:"#003a5d",female:"#d8634f",male:"#003a5d"};
  const sectorColors=["#a5cbb7","#596874","#cc9e42","#685737","#528787","#9f7157","#003a5d","#759ab2","#a7bacc","#89719b","#738674","#c7b389","#4a7583","#859ca6","#bdc7bc","#8c9c6c","#b2afb9"];
  const educationColors={sd:"#d8e7dd",smp:"#cc9e42",sma_smk:"#42a38f",tertiary:"#003a5d"};
  function build(ctx){
    const {data,national,jabar,index,state}=ctx,E=root.LaborInsights||require('./diagram-temuan.js'),ok=E.valid;
    const yr=state.year==="delta"?2024:Number(state.year),entry=catalog.find(c=>c.id===state.chart)||catalog[0],number=entry.number;
    const place=state.place,scope=state.scopeLabel,green=state.green,gender=state.gender;
    const q={year:yr,scope:state.scope,district:state.district,green,gender};
    const get=(dataset,query,indicator,edu)=>E.observe(dataset,query,indicator,jabar,edu);
    const read=(indicator,overrides={},dataset=data)=>get(dataset,{...q,...overrides},indicator);
    const cleanNote="Sel kosong bukan nol. Statistik/proporsi kelompok n<30 tetap tidak ditampilkan. Total pekerjanya dapat tampil dengan label indikatif.";
    const result=[];
    const contextSubtitle=`${place} · Agustus ${yr} · ${index.labels.gender[gender]} · ${E.GREEN[green]}`;
    const allSectorSubtitle=`${place} · Agustus ${yr} · ${index.labels.gender[gender]} · seluruh 17 lapangan usaha`;
    const manufacturingSubtitle=`${place} · Agustus ${yr} · ${index.labels.gender[gender]} · seluruh subsektor industri pengolahan`;
    function spec(kind,title,rows,unit,denominator,extra={}){result.push({id:`reference-${entry.id}-${result.length}`,kind,title,rows,unit,denominator,subtitle:`${scope} · ${place} · Agustus ${yr}`,period:`Agustus ${yr}`,note:cleanNote,reference:entry.id,...extra});}
    const groups=green==="all"?["non_green","potential","green"]:[green];
    const genders=gender==="all"?["all","male","female"]:[gender];
    function profile(indicator,g,sex,category){
      const source=jabar.tables.profiles_tpt.find(r=>r.year===yr&&r.indicator===indicator&&r.green===g&&r.gender===sex&&(!category||r.category===category));
      if(state.province==="32"&&state.scope==="tpt"&&state.district==="all"&&source)return {...source,value:source.reliability==="suppressed"?null:source.value,label:source.category_name||indicator,raw:source,n:source.sample_n??null};
      const key={formality:"formal",wage_median:"wage",education:"education",full_time:"full_time"}[indicator];
      if(key)return {...get(data,{...q,green:g,gender:sex},key,category),label:category||indicator};
      return {value:null,n:null,label:indicator,year:yr};
    }
    function wage(district,g){
      const r=state.province==="32"&&state.scope==="tpt"&&gender==="all"?jabar.tables.wages_district.find(r=>r.year===yr&&r.district_id===district&&r.green===g):null;
      return r?{...r,value:r.median_wage,n:r.sample_n,raw:r}:read("wage",{district,green:g});
    }
    const counties=index.districts.filter(d=>d.province===state.province);
    const subgroup=(i,sex,g)=>({...profile(i,g,sex),green:g,gender:sex,year:yr,group:g,group_label:E.GREEN[g],series:sex,label:`${E.GREEN[g]} · ${index.labels.gender[sex]}`,color:colors[sex]});
    if([4,5,6,7,13].includes(number)){
      const rows=[],withSex=number===13,sexes=withSex?(gender==="all"?["male","female"]:[gender]):[gender];
      const eduLabels=E.EDUCATION;
      const definitions=number===4||number===13?Object.entries(eduLabels).reverse():number===5?[["male","Laki-laki"],["female","Perempuan"]]:number===6?[["informal","Informal"],["formal","Formal"]]:[["missing","Jawaban kosong/tidak tersedia"],["verbal","Tanpa kontrak tertulis"],["written","PKWTT/PKWT"]];
      for(const g of groups)for(const sex of sexes)for(const [category,label] of definitions){
        let r;
        if(number===4||number===13)r=profile("education",g,sex,category);
        else if(number===5){const a=read("workers",{green:g,gender:category}),d=read("workers",{green:g,gender:"all"});r={...a,value:a.n>=30&&d.n>=30&&d.value>0?100*a.value/d.value:null,workers:a.value,denominator_sample_n:d.n};}
        else if(number===6){r=profile("formality",g,sex,category);if(category==="informal"&&!(state.province==="32"&&state.scope==="tpt"&&state.district==="all")){const f=profile("formality",g,sex,"formal");r={...f,value:ok(f.value)?100-f.value:null,n:null,denominator_sample_n:f.n};}}
        else r=profile("contract",g,sex,category);
        rows.push({...r,group:withSex?`${g}|${sex}`:g,group_label:withSex?`${E.GREEN[g]} · ${index.labels.gender[sex]}`:E.GREEN[g],series:category,label:`${E.GREEN[g]}${withSex?" · "+index.labels.gender[sex]:""} · ${label}`,year:yr,geography:place,color:educationColors[category]||colors[category]||{formal:"#00806a",informal:"#cc9e42",written:"#00806a",verbal:"#cc9e42",missing:"#89959d"}[category]});
      }
      const legend=definitions.map(([key,label])=>({label,color:educationColors[key]||colors[key]||{formal:"#00806a",informal:"#cc9e42",written:"#00806a",verbal:"#cc9e42",missing:"#89959d"}[key]}));
      spec(number===13?"stack-columns":"composition",entry.title,rows,"%","seluruh pekerja dalam status hijau dan gender yang sama; bukan hanya kategori yang terlihat",{legendItems:legend,note:cleanNote+(number===5?" Komposisi gender dihitung pada seluruh gender; filter gender tidak mengubah denominator grafik ini.":"" )});return result;
    }
    if([8,9,14,15,16,17].includes(number)){
      const indicators=number===8?[["age_mean","Rata-rata umur","tahun"],["age_median","Median umur","tahun"],["hours_mean","Rata-rata jam kerja","jam"],["hours_median","Median jam kerja","jam"]]:number===16?[["age_mean","Umur","tahun"],["hours_mean","Jam kerja","jam"]]:number===9?[["wage_mean","Rata-rata upah","Rp"],["wage_median","Median upah","Rp"]]:[[number===14?"formality":number===15?"contract":"wage_median",entry.title,number===17?"Rp":"%"]];
      const panelUnits=[...new Set(indicators.map(i=>i[2]))];
      for(const unit of panelUnits){const list=indicators.filter(i=>i[2]===unit),rows=[];
        for(const g of groups)for(const [indicator,label] of list)for(const sex of [8,9].includes(number)?[gender]:genders){
          const r=profile(indicator,g,sex,indicator==="formality"?"formal":indicator==="contract"?"written":null);
          const series=[8,9].includes(number)?indicator:sex;
          rows.push({...r,year:yr,group:g,group_label:E.GREEN[g],series,label:`${E.GREEN[g]} · ${[8,9].includes(number)?label:index.labels.gender[sex]}`,color:[8,9].includes(number)?indicator.endsWith("mean")?"#00806a":"#cc9e42":sex==="all"?"#8798a4":colors[sex],geography:place});
        }
        const legend=[8,9].includes(number)?list.map(([id,label])=>({label,color:id.endsWith("mean")?"#00806a":"#cc9e42"})):genders.map(g=>({label:index.labels.gender[g],color:g==="all"?"#8798a4":colors[g]}));
        spec(number===8?"dots":"columns",panelUnits.length>1?unit==="tahun"?"Umur pekerja menurut status hijau":"Jam kerja pekerja menurut status hijau":entry.title,rows,unit,unit==="Rp"?"pekerja dalam kelompok sama dengan upah bulanan positif":"seluruh pekerja dalam kombinasi status hijau dan gender yang sama",{legendItems:legend,note:cleanNote+(unit==="Rp"?" Upah masih nominal. Rata-rata tidak ditaksir dari median.":"")});
      }return result;
    }
    if([10,11,12].includes(number)){
      const rows=[];for(const county of counties)for(const g of number===10?[green]:groups){const r=wage(county.code,g);rows.push({...r,value:number===12?r.n:r.value,group:county.code,group_label:county.name,series:g,label:`${county.name}${number===10?"":" · "+E.GREEN[g]}`,district:county.code,year:yr,geography:county.name,color:colors[g]});}
      rows.sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
      spec(number===10?"lollipop":number===11?"dots":"heatmap",entry.title,rows,number===12?"observasi":"Rp",number===12?"tidak berlaku: jumlah observasi pekerja berupah positif":"pekerja dalam wilayah/status yang sama dengan upah bulanan positif",{subtitle:`${state.provinceName} · ${scope} · Agustus ${yr} · perbandingan seluruh kab/kota · ${index.labels.gender[gender]}`,legendItems:number===11?groups.map(g=>({label:E.GREEN[g],color:colors[g]})):[],note:number===12?"Diagnostik ukuran sampel, bukan jumlah pekerja berbobot atau ukuran presisi statistik. n kecil tetap ditampilkan sebagai ukuran sampel; nilai upahnya tetap disembunyikan.":cleanNote});return result;
    }
    const kind=[19,20,23,24,28].includes(number)?"manufacturing_kbli2":"sector17";
    const sectorBase=data.sectors.filter(r=>r.year===yr&&r.kind===kind&&r.level===(state.district==="all"?"province":"district")&&(state.district==="all"||r.code===state.district)&&r.gender===gender);
    const codes=[...new Set(sectorBase.map(r=>r.industry_code))];
    const industryName=code=>kind==="sector17"?index.labels.sectors[code]:index.labels.kbli[code]||code;
    function combined(code,g,district=state.district){const r=data.sectors.find(r=>r.year===yr&&r.kind===kind&&r.industry_code===code&&r.green===g&&r.gender===gender&&r.level===(district==="all"?"province":"district")&&(district==="all"||r.code===district));return r;}
    const ratio=(a,b)=>a&&b&&a.n>=30&&b.n>=30&&!a.indicative&&!b.indicative&&b.workers>0?100*a.workers/b.workers:null;
    if([1,2,3,19].includes(number)){
      const rows=[];for(const county of counties){const den=read("workers",{district:county.code,scope:number===19?"manufacturing":"all_workers"}),entries=data.sectors.filter(r=>r.year===yr&&r.kind===kind&&r.level==="district"&&r.code===county.code&&r.green===green&&r.gender===gender);
        const buckets=number===2?[["03"],["07"],["02"],["01"],entries.map(r=>r.industry_code).filter(c=>!["03","07","02","01"].includes(c))]:entries.map(r=>[r.industry_code]);
        for(const bucket of buckets){const parts=entries.filter(r=>bucket.includes(r.industry_code));if(!parts.length)continue;const isRest=bucket.length>1,c=isRest?"rest":bucket[0],known=parts.every(r=>ok(r.workers)),workers=known?parts.reduce((n,r)=>n+r.workers,0):null,n=parts.every(r=>ok(r.n))?parts.reduce((n,r)=>n+r.n,0):null;
          const label=isRest?"Sektor lainnya":industryName(c),share=known&&n>=30&&den.n>=30&&den.value>0?100*workers/den.value:null;
          rows.push({group:county.code,group_label:county.name,series:c,label:`${county.name} · ${label}`,value:number===1?workers:share,workers,n,focus_share:(()=>{const focus=read("workers",{district:county.code});return focus.n>=30&&den.n>=30&&den.value>0?100*focus.value/den.value:null;})(),indicative:n>0&&n<30,year:yr,geography:county.name,district:county.code,source:parts.map(r=>r.source).join("; "),color:number===2?{rest:"#527f9e","03":"#cc9e42","07":"#003a5d","02":"#596874","01":"#a5cbb7"}[c]:sectorColors[Number(c)-1]||"#759ab2"});}
      }
      const series=[...new Set(rows.map(r=>r.series))];
      spec(number===19?"heatmap":"composition",entry.title,rows,number===1?"orang":"%",number===1?"jumlah pekerja pada setiap sektor dan kab/kota":number===19?"seluruh pekerja manufaktur di kab/kota yang sama":"seluruh pekerja di kab/kota yang sama",{subtitle:`${state.provinceName} · Agustus ${yr} · perbandingan seluruh kab/kota · ${index.labels.gender[gender]} · ${E.GREEN[green]}`,legendItems:number===19?[]:series.map(c=>({label:c==="rest"?"Sektor lainnya":industryName(c),color:rows.find(r=>r.series===c).color})),note:cleanNote+" Grafik konteks ini membandingkan struktur sektor secara keseluruhan; sektor pilihan tetap menjadi fokus profil pekerja."});return result;
    }
    if(number===18){
      const parent=["tpt","textile","apparel"].includes(state.scope)||state.scope.startsWith("kbli_")?"manufacturing":"all_workers";
      const rows=counties.map(c=>{const a=read("workers",{district:c.code}),b=read("workers",{district:c.code,scope:parent});return {...a,id:c.code,district:c.code,label:c.name,value:a.n>=30&&b.n>=30&&b.value>0?100*a.value/b.value:null,workers:a.value,geography:c.name};});
      spec("map",`Pangsa ${scope} berbeda antarwilayah`,rows,"%",parent==="manufacturing"?"seluruh pekerja manufaktur pada kab/kota yang sama":"seluruh pekerja pada kab/kota yang sama",{subtitle:`${state.provinceName} · Agustus ${yr} · ${index.labels.gender[gender]} · ${E.GREEN[green]}`});return result;
    }
    if(number===20){const den=read("workers",{scope:"manufacturing"});const rows=codes.map(code=>{const r=combined(code,green);return {...r,label:`${code} · ${industryName(code)}`,value:ratio(r,{...den,workers:den.value}),color:state.scope===`kbli_${code}`||state.scope==="tpt"&&["13","14"].includes(code)?colors.potential:colors.all};}).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));spec("bar",entry.title,rows,"%","seluruh pekerja manufaktur pada geografi dan filter yang sama",{subtitle:manufacturingSubtitle+" · "+E.GREEN[green]});return result;}
    if([21,23].includes(number)){
      const rows=codes.flatMap(code=>["non_green","potential","green","unknown"].map(g=>{const r=combined(code,g),d=combined(code,"all");return {...r,group:code,group_label:industryName(code),series:g,green:g,label:`${industryName(code)} · ${E.GREEN[g]}`,value:ratio(r,d),order:(()=>{const a=combined(code,"green"),b=combined(code,"potential");return a&&b&&ok(a.workers)&&ok(b.workers)&&a.n+b.n>=30&&d?.n>=30&&d.workers>0?(a.workers+b.workers)/d.workers:-1;})(),color:colors[g]};}));
      spec("composition",entry.title,rows,"%","seluruh pekerja pada setiap sektor/subsektor, termasuk tidak terklasifikasi",{subtitle:kind==="sector17"?allSectorSubtitle:manufacturingSubtitle,legendItems:["non_green","potential","green","unknown"].map(g=>({label:E.GREEN[g],color:colors[g]})),note:cleanNote+" Status hijau global tidak memotong komposisi; seluruh status tetap dibandingkan."});return result;
    }
    if([22,24,27,28].includes(number)){
      const rows=codes.flatMap(code=>{const d=combined(code,"all"),g=combined(code,"green"),p=combined(code,"potential"),gs=ratio(g,d),ps=ratio(p,d),base={group:code,group_label:industryName(code),year:yr,geography:place};
        if(number===22||number===24)return [{...base,label:industryName(code),value:g&&p&&ok(g.workers)&&ok(p.workers)&&ok(g.n)&&ok(p.n)&&g.n+p.n>=30&&d?.n>=30&&d.workers>0?100*(g.workers+p.workers)/d.workers:null,x:d?.workers,workers:ok(g?.workers)&&ok(p?.workers)?g.workers+p.workers:null,n:ok(g?.n)&&ok(p?.n)?g.n+p.n:null,denominator_sample_n:d?.n,source:[g?.source,p?.source,d?.source].filter(Boolean).join("; "),color:colors.all}];
        return [{...d,...base,label:industryName(code)+" · jumlah",series:"workers",value:d?.workers,unit:"orang",color:colors.all},{...g,...base,label:industryName(code)+" · hijau",series:"green",value:gs,unit:"%",color:colors.green},{...p,...base,label:industryName(code)+" · potensial hijau",series:"potential",value:ps,unit:"%",color:colors.potential}];
      });
      spec(number===22||number===24?"bubble":"combo",entry.title,rows,number===22||number===24?"%":"campuran","seluruh pekerja pada setiap sektor/subsektor; batang jumlah memakai orang",{subtitle:kind==="sector17"?allSectorSubtitle:manufacturingSubtitle,legendItems:number===22||number===24?[{label:"Lingkaran: jumlah pekerja hijau + potensial hijau",color:colors.all}]:[{label:"Jumlah pekerja",color:colors.all},{label:"Hijau",color:colors.green},{label:"Potensial hijau",color:colors.potential}],note:cleanNote+(number===22||number===24?" X = jumlah pekerja sektor (skala log); Y = pangsa hijau + potensial hijau. Luas lingkaran = jumlah pekerja hijau + potensial hijau. Proporsi gabungan hanya dihitung bila total dan n kedua kategori tersedia serta n gabungan ≥30. Ini tidak membuka proporsi kategori kecil secara terpisah.":" Sumbu kiri jumlah pekerja (orang); sumbu kanan pangsa (%). Seluruh status diperhitungkan dalam denominator.")});return result;
    }
    if(number===26){const rows=["non_green","potential","green","unknown"].map(g=>{const r=get(national,{...q,district:"all",green:g},"workers"),d=get(national,{...q,district:"all",green:"all"},"workers");return {...r,label:E.GREEN[g],value:r.n>=30&&d.n>=30&&d.value>0?100*r.value/d.value:null,workers:r.value,color:colors[g]};});spec("columns",entry.title,rows.map(r=>({...r,group:r.green,group_label:r.label,series:"share"})),"%","seluruh pekerja sektor pilihan di Indonesia, termasuk tidak terklasifikasi",{subtitle:`Indonesia · ${scope} · Agustus ${yr} · ${index.labels.gender[gender]}`,note:cleanNote+" Grafik pembanding ini selalu Indonesia, bukan angka provinsi yang dipilih."});return result;}
    if([25,29].includes(number)){
      const useWorkbook=state.scope==="tpt"&&gender==="all"&&(number===25||state.province==="32"&&state.district==="all");
      let rows=[];if(useWorkbook)rows=jabar.tables.occupations_tpt.filter(r=>r.year===yr&&r.province_id===(number===25?"00":"32")&&(green==="all"||r.green===green)).map(r=>({...r,label:`${r.kbji} · ${r.occupation_name}`,value:r.workers,raw:r,color:colors[r.green]}));
      else{const dataset=number===25?national:data,level=number===25?"national":state.district==="all"?"province":"district",p=dataset?.profiles.find(r=>r.year===yr&&r.scope===state.scope&&r.green===green&&r.gender===gender&&r.level===level&&(level!=="district"||r.code===state.district));rows=(p?.occupation||[]).map(r=>({...r,label:`${r.code} · ${index.labels.kbji[r.code]||r.code}`,value:r.workers,source:p.source}));}
      rows.sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));spec("bar",entry.title,rows,"orang","jumlah pekerja pada setiap KBJI dalam sektor dan geografi yang tertulis",{subtitle:`${number===25?"Indonesia":place} · ${scope} · Agustus ${yr} · ${index.labels.gender[gender]}`,note:cleanNote+" Daftar sumber bisa terbatas 10/15 pekerjaan terbesar; median upah dan n yang tidak tersedia tidak diisi dari geografi lain."});return result;
    }
    return result;
  }
  const api={catalog,build};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LaborChartTemplates=api;
})(typeof window!=="undefined"?window:globalThis);
