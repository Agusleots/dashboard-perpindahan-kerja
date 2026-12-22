/* Dibuat green-jobs/siapkan_setara.py. Memuat data dashboard SETARA dari berkas terpisah,
   menyusunnya kembali sebagai globalThis.__SETARA_EMBEDDED_DATA (bentuk yang dikenal kode Tila),
   lalu menjalankan app.js.
   Muat bertahap (20 Okt 2026): BAGIAN dimuat dulu karena dipakai saat aplikasi Tila dimulai; SUSULAN (profil 2022,
   hanya dipakai bila periode 2022 dipilih) dimuat sesudah peta tampil. Selama memuat, #tirai-muat menutupi halaman
   dan menunjukkan kemajuan unduhan; tirai dibuka peta-owid.js lewat event 'peta-siap'. */
(function(){
  const UKURAN = {"data/metrics_2022.json.gz": 1333857,   "data/adm1.json.gz": 943497, "data/adm2.json.gz": 1695695, "data/fasilitas.json.gz": 669145, "data/transisi.json.gz": 19178, "data/profiles_2022.json.gz": 1804110};
  let terunduh = 0, total = 0;
  function kemajuan(){
    const t = document.getElementById('tirai-muat');
    if(!t || !total) return;
    const mb = v => (v / 1048576).toLocaleString('id-ID', {maximumFractionDigits:1});
    t.querySelector('.tm-angka').textContent = 'Mengunduh data: ' + mb(terunduh) + ' dari ' + mb(total) + ' MB';
    t.querySelector('.tm-batang i').style.width = Math.min(100, 100 * terunduh / total) + '%';
  }
  // Berkas .json.gz dibaca sebagai bita. Kalau server sudah membuka mampatannya sendiri, bita pertama
  // bukan tanda gzip (1f 8b), dan isinya langsung dibaca sebagai JSON.
  async function bacaJsonGz(url, hitung){
    const alamat = url.startsWith("data/metrics_") || url.startsWith("data/industri/") ? url + (url.includes("?") ? "&" : "?") + "v=20261023-indikatif-2" : url;
    const r = await fetch(alamat);
    if(!r.ok) throw new Error(url + ': ' + r.status);
    let bita;
    if(hitung && r.body){
      const potong = [], baca = r.body.getReader();
      let n = 0;
      for(;;){ const {done, value} = await baca.read(); if(done) break; potong.push(value); n += value.length; terunduh += value.length; kemajuan(); }
      bita = new Uint8Array(n); let i = 0; for(const p of potong){ bita.set(p, i); i += p.length; }
    } else bita = new Uint8Array(await r.arrayBuffer());
    if(bita[0] === 0x1f && bita[1] === 0x8b){
      const arus = new Blob([bita]).stream().pipeThrough(new DecompressionStream('gzip'));
      return JSON.parse(await new Response(arus).text());
    }
    return JSON.parse(new TextDecoder().decode(bita));
  }
  window.__bacaJsonGz = bacaJsonGz;

  const BAGIAN = {
  "metrics_2022": "data/metrics_2022.json.gz",
  
  
  "adm1": "data/adm1.json.gz",
  "adm2": "data/adm2.json.gz",
  "fasilitas": "data/fasilitas.json.gz",
  "transisi": "data/transisi.json.gz"
};
  const SUSULAN = {
  "profiles_2022": "data/profiles_2022.json.gz"
};
  const KUNCI_INDUSTRI = {"2022": ["kbli_01", "kbli_02", "kbli_03", "kbli_05", "kbli_06", "kbli_07", "kbli_08", "kbli_09", "kbli_10", "kbli_11", "kbli_12", "kbli_13", "kbli_14", "kbli_15", "kbli_16", "kbli_17", "kbli_18", "kbli_19", "kbli_20", "kbli_21", "kbli_22", "kbli_23", "kbli_24", "kbli_25", "kbli_26", "kbli_27", "kbli_28", "kbli_29", "kbli_30", "kbli_31", "kbli_32", "kbli_33", "kbli_35", "kbli_36", "kbli_37", "kbli_38", "kbli_39", "kbli_41", "kbli_42", "kbli_43", "kbli_45", "kbli_46", "kbli_47", "kbli_49", "kbli_50", "kbli_51", "kbli_52", "kbli_53", "kbli_55", "kbli_56", "kbli_58", "kbli_59", "kbli_60", "kbli_61", "kbli_62", "kbli_63", "kbli_64", "kbli_65", "kbli_66", "kbli_68", "kbli_69", "kbli_70", "kbli_71", "kbli_72", "kbli_73", "kbli_74", "kbli_75", "kbli_77", "kbli_78", "kbli_79", "kbli_80", "kbli_81", "kbli_82", "kbli_84", "kbli_85", "kbli_86", "kbli_87", "kbli_88", "kbli_90", "kbli_91", "kbli_92", "kbli_93", "kbli_94", "kbli_95", "kbli_96", "kbli_97", "kbli_98", "kbli_99", "sector_01", "sector_02", "sector_03", "sector_04", "sector_05", "sector_06", "sector_07", "sector_08", "sector_09", "sector_10", "sector_11", "sector_12", "sector_13", "sector_14", "sector_15", "sector_16", "sector_17"]};
  // EDISI: hanya berkas tahun yang diizinkan yang diunduh.
  const years=globalThis.GREEN_JOBS_EDITION?.years||[2022,2024];
  for(const table of [BAGIAN,SUSULAN,UKURAN])for(const key of Object.keys(table)){
    const match=key.match(/202[24]/);if(match&&!years.includes(Number(match[0])))delete table[key];
  }
  for(const key of Object.keys(KUNCI_INDUSTRI))if(!years.includes(Number(key)))delete KUNCI_INDUSTRI[key];
  if(years.length===1&&years[0]===2022){BAGIAN.profiles_2022=SUSULAN.profiles_2022;delete SUSULAN.profiles_2022;}
  total = Object.values(BAGIAN).reduce((a, url) => a + (UKURAN[url] || 0), 0);
  kemajuan();
  function gagal(err){
    console.error(err);
    const t = document.getElementById('tirai-muat');
    if(t){ t.classList.add('galat'); t.querySelector('.tm-judul').textContent = 'Data dashboard gagal dimuat';
           t.querySelector('.tm-angka').textContent = 'Periksa sambungan internet, lalu muat ulang halaman.'; }
  }
  // profil 2022 digabung dengan rincian KBLI yang mungkin sudah dimuat lebih dulu (ensureIndustryScope di app.js)
  function pasangSusulan(){
    Object.entries(SUSULAN).forEach(([k, url]) => bacaJsonGz(url).then(v => {
      const th = k.split('_')[1], ada = state.profilesByYear[th];
      state.profilesByYear[th] = ada && ada.groups ? {...v, groups:[...v.groups, ...ada.groups]} : v;
      const pilih = document.getElementById('year-filter');
      if(state.year === th && pilih) pilih.dispatchEvent(new Event('change', {bubbles:true}));
    }).catch(e => console.warn('Data susulan gagal dimuat', url, e)));
  }
  Promise.all(Object.entries(BAGIAN).map(([k, url]) => bacaJsonGz(url, true).then(v => [k, v]))).then(daftar => {
    const b = Object.fromEntries(daftar);
    const industri = {};
    for(const [tahun, kunci] of Object.entries(KUNCI_INDUSTRI)){
      industri[tahun] = {};
      for(const k of kunci) industri[tahun][k] = '@data/industri/' + tahun + '/' + k + '.json.gz';
    }
    const t = document.getElementById('tirai-muat');
    if(t) t.querySelector('.tm-angka').textContent = 'Menggambar peta...';
    globalThis.__SETARA_EMBEDDED_DATA = {
      metricsByYear: Object.fromEntries(years.map(y=>[String(y),b['metrics_'+y]])),
      profilesByYear: Object.fromEntries(years.filter(y=>b['profiles_'+y]).map(y=>[String(y),b['profiles_'+y]])),
      industryScopesCompressed: industri,
      adm1: b.adm1, adm2: b.adm2,
      greenTrainingFacilities: b.fasilitas,
      transitionFeasibility: b.transisi
    };
    const s = document.createElement('script');
    s.src = 'app.js?v=20261026-tahun-tanpa-label-1';
    s.onload = () => {
      // tambahan KOMITMEN yang membutuhkan peta Tila sudah ada
      for(const nama of ['peta-desa.js', 'peta-owid.js?v=20261026-edisi-2022-1', 'peta-lapisan.js?v=20261023-indikatif-2', 'peta-wilayah.js?v=20261026-edisi-2022-1']){
        const t = document.createElement('script'); t.src = nama; document.body.appendChild(t);
      }
      pasangSusulan();
    };
    s.onerror = gagal;
    document.body.appendChild(s);
  }).catch(gagal);
})();
