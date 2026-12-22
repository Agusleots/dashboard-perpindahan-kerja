/* Isi Indonesia dalam kerangka Ringkasan lama: sampul, tiga status, batang,
   rincian wilayah dan temuan. Gaya memakai kelas KOMITMEN yang sudah ada. */
(function(){
  "use strict";
  const host=document.getElementById("ringkasan-nasional");if(!host)return;
  const $=id=>document.getElementById(id),valid=LaborInsights.valid;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const fmt=(v,d=0)=>valid(v)?new Intl.NumberFormat("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d}).format(v):"—";
  const orang=v=>!valid(v)?"—":Math.abs(v)>=1e6?fmt(v/1e6,2)+" juta":Math.abs(v)>=1e3?fmt(v/1e3,1)+" ribu":fmt(v);
  const pct=v=>valid(v)?fmt(v,1)+"%":"—",money=v=>valid(v)?"Rp"+fmt(v/1e6,2)+" juta":"—";
  const statuses=[{key:"green",name:"Pekerjaan hijau",description:"jabatan yang tergolong hijau menurut klasifikasi tugas KBJI",color:"#00806a"},{key:"potential",name:"Potensial hijau",description:"tugas pekerjaannya berpotensi menjadi lebih hijau",color:"#cc9e42"},{key:"non_green",name:"Non-hijau",description:"jabatan di luar dua kelompok tersebut",color:"#003a5d"}];
  const years=globalThis.GREEN_JOBS_EDITION?.years||[2022,2024];
  let national,index,regions,current,year=Math.max(...years),selectedStatus="green",selectedProvince;
  const tip=document.createElement("div");tip.className="tip-batang";tip.hidden=true;document.body.append(tip);
  const sample=r=>valid(r?.n)?`n=${fmt(r.n)}${r.n>0&&r.n<30?" · Sampel kecil (n<30), indikatif":""}`:"n tidak tersedia";
  const tag=r=>r?.n>0&&r.n<30?` <span class="la-small-sample-tag">Sampel kecil (n&lt;30) · n=${fmt(r.n)}</span>`:"";
  const analysisLink=code=>`?prov=${encodeURIComponent(code)}&tahun=${year}#diagram`;
  function provinceRows(status){
    return regions.provinces.map(p=>{const r=p.years[String(year)]?.[status],den=p.years[String(year)]?.all;return {...r,code:p.code,label:p.name,year,green:status,unit:"%",value:r&&valid(r.workers)&&r.n>=30&&!r.indicative&&den?.n>=30&&den.workers>0?100*r.workers/den.workers:null,denominator_sample_n:den?.n,denominator:"seluruh pekerja pada provinsi dan tahun yang sama, termasuk tidak terklasifikasi"};}).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||a.label.localeCompare(b.label,"id"));
  }
  function statusCards(){
    const m=current,g=m.statuses.find(r=>r.green==="green"),p=m.statuses.find(r=>r.green==="potential"),unknown=m.statuses.find(r=>r.green==="unknown");
    $("ringPesan").textContent=`Sekitar ${pct(g.value)} pekerja Indonesia tergolong hijau, dan ${pct(p.value)} berada pada pekerjaan potensial hijau`;
    $("ringPengantar").innerHTML=`Pada Agustus ${year}, <b>${orang(g.workers)} dari ${orang(m.total.value)} pekerja Indonesia</b> berada pada pekerjaan hijau. Sebanyak ${orang(p.workers)} bekerja pada jabatan potensial hijau. Angka ini menggambarkan klasifikasi tugas, bukan jumlah perusahaan hijau atau lowongan baru.`;
    $("ringTahun").innerHTML=years.map(y=>`<button type="button" data-ring-year="${y}" aria-pressed="${y===year}"${y===year?' class="pilih"':""}>${y}</button>`).join("");
    $("ringBatas").innerHTML=statuses.map(s=>{const r=m.statuses.find(r=>r.green===s.key);return `<button type="button" data-ring-status="${s.key}" aria-pressed="${selectedStatus===s.key}"${selectedStatus===s.key?' class="pilih"':""}><span class="kecil">${s.name}</span><b>${pct(r.value)}</b><span class="kecil">${s.description}</span><span class="jiwa mono">${orang(r.workers)} pekerja</span></button>`;}).join("");
    const s=statuses.find(s=>s.key===selectedStatus),r=m.statuses.find(r=>r.green===s.key),before=m.comparison.find(r=>r.year===2022&&r.green===s.key),change=valid(before?.workers)&&valid(r.workers)?r.workers-before.workers:null;
    const wage=m.read("wage",{green:s.key}),formal=m.read("formal",{green:s.key});
    $("ringBatasIsi").innerHTML=`<p><b>${fmt(r.workers)} pekerja Indonesia (${pct(r.value)})</b> berada pada kelompok ${esc(s.name.toLowerCase())} pada ${year}. ${year===2024&&valid(change)?`Jumlahnya ${change>=0?"lebih banyak":"lebih sedikit"} ${orang(Math.abs(change))} dibanding 2022 (${pct(before.value)}).`:""} ${esc(sample(r))}.${tag(r)}</p><p>Median pendapatan bulanan tercatat kelompok ini <b>${money(wage.value)}</b> (${esc(sample(wage))}); proporsi pekerja formal ${pct(formal.value)}.</p><p class="kecil">Pembagi persentase adalah seluruh pekerja Indonesia. Kelompok tidak terklasifikasi berjumlah ${fmt(unknown.workers)} pekerja (${pct(unknown.value)}), sehingga tiga pilihan di atas tidak dinormalisasi ulang menjadi 100%. Selisih dua survei bukan bukti sebab-akibat.</p>`;
  }
  function rank(status,id,selectable){
    const rows=provinceRows(status),max=Math.max(1,...rows.filter(r=>valid(r.value)).map(r=>r.value));
    if(selectable&&!rows.some(r=>r.code===selectedProvince))selectedProvince=rows[0]?.code;
    $(id).innerHTML='<span></span><span></span><span class="kepala-angka">porsi pekerja</span>'+rows.map(r=>{
      const chosen=selectable&&r.code===selectedProvince,tipText=`${r.label}: ${valid(r.value)?pct(r.value)+"; ":""}${fmt(r.workers)} pekerja; ${sample(r)}. Pembagi: seluruh pekerja provinsi tersebut.`,label=selectable?`<button type="button" class="nama-kab${chosen?" pilih":""}" data-ring-prov="${r.code}" aria-pressed="${chosen}">${esc(r.label)}</button>`:`<a class="nama-kab" href="${analysisLink(r.code)}">${esc(r.label)}</a>`;
      return label+`<div class="rel${chosen?" pilih":""}" data-ring-tip="${esc(tipText)}"${selectable?` data-ring-prov="${r.code}"`:""}><i class="tua" style="width:${valid(r.value)?100*r.value/max:0}%;background:${status==="potential"?"#cc9e42":"#00806a"}"></i></div><span class="angka mono" data-ring-tip="${esc(tipText)}">${valid(r.value)?pct(r.value):valid(r.workers)?fmt(r.workers)+" pekerja":"—"}${tag(r)}</span>`;
    }).join("");
  }
  function provinceDetail(){
    const p=regions.provinces.find(p=>p.code===selectedProvince);if(!p)return;
    const d=p.years[String(year)],rows=provinceRows("green"),g=rows.find(r=>r.code===p.code),pot=provinceRows("potential").find(r=>r.code===p.code);
    $("ringKab").innerHTML=`<div class="jenis">Indonesia · Sakernas Agustus ${year}</div><b class="judul">${esc(p.name)}</b><div class="angka-tiga"><span><b>${pct(g.value)}</b><small>pangsa pekerjaan hijau; ${fmt(g.workers)} pekerja · ${esc(sample(g))}${tag(g)}</small></span><span><b>${pct(pot.value)}</b><small>pangsa potensial hijau; ${fmt(pot.workers)} pekerja · ${esc(sample(pot))}${tag(pot)}</small></span><span><b>${money(d.all.wage)}</b><small>median pendapatan bulanan tercatat · n upah=${fmt(d.all.wage_n)}</small></span></div><p class="kecil">Seluruh pekerja provinsi ini: ${fmt(d.all.workers)} orang, n=${fmt(d.all.n)}. Pembagi kedua persentase adalah seluruh pekerja provinsi tersebut. Untuk Papua/Papua Barat, wilayah mengikuti geografi sebelum pemekaran.</p><a class="tombol-utama" href="${analysisLink(p.code)}">Buka Analisis ${esc(p.name)}</a>`;
  }
  function wages(){
    const rows=statuses.map(s=>({...current.read("wage",{green:s.key}),label:s.name,color:s.color})),max=Math.max(1,...rows.filter(r=>valid(r.value)).map(r=>r.value));
    $("ringUpah").innerHTML='<span></span><span></span><span class="kepala-angka">median per bulan</span>'+rows.map(r=>`<span class="nama-kab">${esc(r.label)}</span><div class="rel" tabindex="0" data-ring-tip="${esc(`${r.label}: ${money(r.value)}; ${sample(r)}. Pendapatan tercatat termasuk nilai nol; nominal.`)}"><i class="tua" style="width:${valid(r.value)?100*r.value/max:0}%;background:${r.color}"></i></div><span class="angka mono">${money(r.value)}</span>`).join("");
  }
  function findings(){
    const m=current,top=provinceRows("green").filter(r=>valid(r.value)).slice(0,3),potential=m.statuses.find(r=>r.green==="potential"),green=m.statuses.find(r=>r.green==="green"),f=m.read("wage",{gender:"female"}),male=m.read("wage",{gender:"male"}),formal=m.read("formal",{green:"potential"}),sd=m.education.find(r=>r.green==="potential"&&r.category==="sd");
    const items=[
      ["Kelompok potensial hijau jauh lebih besar daripada kelompok hijau",`${orang(potential.workers)} pekerja (${pct(potential.value)}) tergolong potensial hijau, dibanding ${orang(green.workers)} (${pct(green.value)}) pada kelompok hijau. Ini merupakan ruang untuk menelaah perubahan tugas dan kebutuhan pelatihan, bukan perkiraan penciptaan pekerjaan baru.`,"#diagram","Telusuri Analisis provinsi"],
      ["Pangsa pekerjaan hijau berbeda antarprovinsi",`Pangsa tertinggi yang dapat ditampilkan pada ${year}: ${top.map(r=>r.label+" ("+pct(r.value)+")").join(", ")}. Pangsa Indonesia adalah ${pct(green.value)}; besarnya pangsa tidak sama dengan besarnya jumlah pekerja.`,"setara/#peta","Jelajahi peta Indonesia"],
      ["Upah dan kualitas pekerjaan perlu dibaca menurut gender",`Median upah perempuan ${money(f.value)}, dibanding ${money(male.value)} pada laki-laki. Pada kelompok potensial hijau, proporsi pekerja formal ${pct(formal.value)}. Perbedaan ini belum disesuaikan untuk karakteristik pekerja dan tidak menjelaskan sebab-akibat.`,"#diagram","Baca upah, gender, dan formalitas"],
      ["Pendidikan memberi konteks untuk perencanaan pelatihan",`${valid(sd?.value)?pct(sd.value)+" pekerja potensial hijau berpendidikan maksimal SD. ":""}Pendidikan bukan ukuran keterampilan hijau aktual. Hubungan langsung pendidikan dengan upah memerlukan tabulasi silang yang belum tersedia dalam paket ini.`,"#diagram","Baca profil pendidikan"]
    ];
    $("ringTemuan").innerHTML=items.map((t,i)=>`<div class="kartu"><span class="no">${i+1}</span><div><b class="judul">${esc(t[0])}</b><p>${esc(t[1])}</p><a href="${t[2]}">${esc(t[3])}</a></div></div>`).join("");
  }
  function evidence(){
    const m=current,rows=[{...m.total,label:"Indonesia · seluruh pekerja"},...m.comparison.map(r=>({...r,label:"Indonesia · "+r.label})),...m.wagePairs.map(r=>({...r,label:"Indonesia · median upah · "+r.label})),...m.formalPairs.map(r=>({...r,label:"Indonesia · formalitas · "+r.label})),...m.education.map(r=>({...r,label:"Indonesia · "+r.label})),...provinceRows("green"),...provinceRows("potential")];m.evidence=rows;
    $("ringTabelData").innerHTML=`<table class="tabel"><thead><tr><th>Wilayah / indikator</th><th>Tahun</th><th>Nilai</th><th>Estimasi pekerja</th><th>n indikator</th><th>n denominator</th><th>Sumber</th></tr></thead><tbody>${rows.map(r=>`<tr><th>${esc(r.label)}</th><td>${r.year}</td><td>${r.unit==="Rp"?money(r.value):r.unit==="orang"?fmt(r.value):pct(r.value)}</td><td>${fmt(r.workers)}</td><td>${esc(sample(r))}</td><td>${fmt(r.denominator_sample_n)}</td><td>${esc(r.source)}</td></tr>`).join("")}</tbody></table>`;
  }
  function render(){
    current=LaborProvinceStory.marketOverview({data:national,index,jabar:null,state:{province:"IDN",place:"Indonesia",year:String(year)}});
    host.querySelectorAll('[data-ring-year]:not(button)').forEach(el=>el.textContent=String(year));
    statusCards();rank("green","ringBatang",true);rank("potential","batangPotensi",false);provinceDetail();wages();findings();evidence();tip.hidden=true;
  }
  host.addEventListener("click",e=>{
    if(!current)return;const b=e.target.closest("[data-ring-year],[data-ring-status],[data-ring-prov],#ring-unduh");if(!b)return;
    if(b.dataset.ringYear){if(!years.includes(Number(b.dataset.ringYear)))return;year=Number(b.dataset.ringYear);render();host.querySelector(`[data-ring-year="${year}"]`)?.focus();}
    else if(b.dataset.ringStatus){selectedStatus=b.dataset.ringStatus;statusCards();host.querySelector(`[data-ring-status="${selectedStatus}"]`)?.focus();}
    else if(b.dataset.ringProv){selectedProvince=b.dataset.ringProv;rank("green","ringBatang",true);provinceDetail();host.querySelector(`button[data-ring-prov="${selectedProvince}"]`)?.focus();}
    else if(b.id==="ring-unduh"){
      const quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"',rows=[["wilayah_indikator","tahun","nilai","unit","estimasi_pekerja","sample_n","n_denominator","denominator","sumber","status_sampel"],...current.evidence.map(r=>[r.label,r.year,r.value,r.unit,r.workers,r.n,r.denominator_sample_n,r.denominator,r.source,r.n>0&&r.n<30?"Sampel kecil (n<30), indikatif":""])];
      const url=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(quote).join(",")).join("\n")],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download=`ringkasan-green-jobs-indonesia-${year}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  function showTip(e){const target=e.target.closest('[data-ring-tip]');if(!target){tip.hidden=true;return;}tip.textContent=target.dataset.ringTip;tip.hidden=false;const rect=target.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-280,(e.clientX??rect.left)+14))+"px";tip.style.top=Math.max(8,Math.min(innerHeight-tip.offsetHeight-10,(e.clientY??rect.bottom)+14))+"px";}
  host.addEventListener('pointermove',showTip);host.addEventListener('focusin',showTip);host.addEventListener('pointerleave',()=>tip.hidden=true);host.addEventListener('focusout',()=>tip.hidden=true);
  const json=url=>fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
  Promise.all([json('data/diagram-provinsi/IDN.json'),json('data/diagram-provinsi/index.json'),json('data/ringkasan-provinsi.json')]).then(values=>{[national,index,regions]=values;render();}).catch(error=>{console.error(error);$("ringPengantar").textContent="Data ringkasan Indonesia belum dapat dimuat. Muat ulang halaman atau periksa server lokal.";});
})();
