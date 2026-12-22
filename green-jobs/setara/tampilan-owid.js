/* Penataan ulang tampilan dashboard SETARA ke gaya KOMITMEN (Our World in Data), 19 Okt 2026.
   Dipasang green-jobs/siapkan_setara.py sebelum muat-data.js. Hanya mengubah tampilan dan teks label;
   angka dan cara menghitung tetap milik kode Tila.
     1. pita navigasi 52 px: logo, tab Tila (dipindah, jadi klik-nya tetap bekerja), menu Dashboard lain
     2. judul halaman: tambah baris tim dan sumber
     3. label huruf kapital ("PENGATURAN ANALISIS") jadi huruf kalimat
     4. teks: " · " jadi koma, panah dan simbol hias dibuang (juga untuk teks yang dibuat kode Tila belakangan) */
(function(){
  var LOGO = '<span class="pelat-logo" aria-label="Universitas Islam Internasional Indonesia dan KOMITMEN">' +
    '<img src="../../gambar/logo-uiii.png" alt="Universitas Islam Internasional Indonesia">' +
    '<img src="../../gambar/logo-komitmen.png" alt="KOMITMEN"></span>';
  var MENU = '<details class="dash-menu-k"><summary><svg class="ikon-grid" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" fill="currentColor"/></svg><span>Dashboard lain</span>' +
    '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>' +
    '<div class="dash-menu-k-isi">' +
    '<div class="ini"><b>Green jobs</b><span>Jawa Barat dan seluruh Indonesia, 2022 (sedang dibuka)</span></div>' +
    '<a href="https://komitmen-5xmz86.ilhamp2709.workers.dev/pembangkit/"><b>Pembangkit listrik</b><span>Pembangkit dan transmisi listrik Indonesia</span></a>' +
    '<a href="https://komitmen-5xmz86.ilhamp2709.workers.dev/penurunan-tanah/"><b>Penurunan tanah Jawa</b><span>Penurunan tanah per desa dan kab/kota</span></a>' +
    '<a href="https://komitmen-5xmz86.ilhamp2709.workers.dev/batubara-sawit/"><b>Analisis deskriptif wilayah dan RPJMD</b><span>Stranded assets: RPJMD dan data lapangan batu bara dan sawit per provinsi dan kab/kota</span></a>' +
    '</div></details>';

  /* Dokumentasi integrasi terbaru; rincian inventori lama tetap tersedia. */
  var docHeader = document.querySelector('#documentation .documentation-header');
  if(docHeader && !document.getElementById('dokumentasi-lengkap')){
    var docLinks = document.createElement('p');
    docLinks.id = 'dokumentasi-lengkap';
    docLinks.innerHTML = '<a href="../#tentang">Tentang data dan metode seluruh dashboard</a> · <a href="../metode-jaringan.html">Metode khusus Jaringan jabatan</a><br><small>Rincian di bawah mengikuti inventori dan olahan SETARA lama. Komposisi tiga status memakai pekerja terklasifikasi; Ringkasan dan Analisis terbaru memakai seluruh pekerja.</small>';
    docHeader.appendChild(docLinks);
  }

  /* ---- 1. pita navigasi ---- */
  var tabs = document.querySelector('.tabs'), kepala = document.querySelector('.app-header');
  if(tabs && kepala){
    var pita = document.createElement('header');
    pita.className = 'topbar-komitmen';
    pita.innerHTML = LOGO;
    /* Satu pita untuk halaman Green jobs (../) dan dashboard SETARA ini, tujuh tab (keputusan Ilham 20 Okt 2026):
         Ringkasan, Peta, Diagram, Tabel, Jaringan jabatan, Matriks upah, Tentang data.
       "Peta" adalah tab Pekerja dan wilayah milik Tila. Dokumentasi Tila tidak di pita lagi (dibuka dari Tentang data,
       alamat #dokumentasi). Tautan ke ../ berkelas tab-luar, bukan tab: kode Tila memasang klik pada semua .tab. */
    function luar(alamat, teks){ var a = document.createElement('a'); a.className = 'tab-luar'; a.href = alamat.indexOf('.html') > 0 ? '../' + alamat : '../#' + alamat; a.textContent = teks; return a; }
    function tombolTila(id){ return tabs.querySelector('button.tab[data-tab="' + id + '"]'); }
    var NAMA = {workers: 'Peta', transition: 'Jaringan jabatan', feasibility: 'Matriks upah', documentation: 'Dokumentasi'};
    Object.keys(NAMA).forEach(function(id){ var t = tombolTila(id); if(t) t.textContent = NAMA[id]; });
    var judulUpah = document.querySelector('#feasibility .feasibility-header h2');
    if(judulUpah) judulUpah.textContent = 'Matriks upah';
    [luar('ringkasan', 'Ringkasan'), tombolTila('workers'), luar('diagram', 'Analisis'), luar('tabel', 'Tabel'),
     tombolTila('transition'), luar('perpindahan.html', 'Perpindahan kerja'), tombolTila('feasibility'), luar('tentang', 'Tentang data')]
      .forEach(function(x){ if(x) tabs.appendChild(x); });
    [tombolTila('documentation'), tombolTila('survey')].forEach(function(x){ if(x){ x.hidden = true; tabs.appendChild(x); } });
    pita.appendChild(tabs);
    pita.insertAdjacentHTML('beforeend', MENU);
    kepala.parentNode.insertBefore(pita, kepala);
    var menu = pita.querySelector('.dash-menu-k');
    document.addEventListener('click', function(e){ if(menu.open && !menu.contains(e.target)) menu.open = false; });

    /* Alamat per tab: #peta, #jaringan, #matriks, #dokumentasi (#pekerja tetap diterima).
       #peta/32 membuka peta satu provinsi (kode BPS) per kab/kota, dipakai tautan dari halaman Green jobs. */
    var ALAMAT = {workers: 'peta', transition: 'jaringan', feasibility: 'matriks', documentation: 'dokumentasi'};
    var tombol = {pekerja: tombolTila('workers')};
    Object.keys(ALAMAT).forEach(function(id){
      var t = tombolTila(id);
      if(!t) return;
      tombol[ALAMAT[id]] = t;
      t.addEventListener('click', function(){ history.replaceState(null, '', '#' + ALAMAT[id]); });
    });
    function pilih(id, nilai){
      var s = document.getElementById(id);
      if(!s || s.value === nilai) return;
      s.value = nilai;
      s.dispatchEvent(new Event('change', {bubbles: true}));
    }
    function bukaDariAlamat(){
      var bagian = location.hash.slice(1).split('/'), t = tombol[bagian[0]];
      if(t && !t.classList.contains('active')) t.click();
      if(bagian[0] === 'peta' || bagian[0] === 'pekerja'){
        var prov = bagian[1];
        if(prov && /^\d{2}$/.test(prov)){
          pilih('province-filter', prov);
          setTimeout(function(){ pilih('map-geography-level', 'district'); }, 400);
        }
        /* #peta/32/3273 membuka rincian satu kab/kota (peta-wilayah.js menulis alamat ini saat wilayah ditekan) */
        var kab = bagian[2];
        if(prov && kab && /^\d{4}$/.test(kab) && kab.slice(0, 2) === prov)
          setTimeout(function(){ if(typeof selectMapRegion === 'function') selectMapRegion('district', kab, prov); }, 700);
        history.replaceState(null, '', '#peta' + (prov ? '/' + prov : '') + (prov && kab ? '/' + kab : ''));
      }
    }
    window.addEventListener('hashchange', bukaDariAlamat);
    /* klik tab baru bekerja sesudah kode Tila (app.js, dimuat muat-data.js) memasang tombolnya dan petanya siap */
    (function tunggu(){
      if(typeof state !== 'undefined' && state.leafletMap) bukaDariAlamat(); else setTimeout(tunggu, 200);
    })();
  }

  /* ---- 2. judul ---- */
  if(kepala){
    var sub = kepala.querySelector('.subtitle');
    if(sub) sub.insertAdjacentHTML('afterend',
      '<p class="tim">Tim SETARA Kanal 1, KOMITMEN UIII. Sumber: Sakernas Agustus 2022, BPS; diolah SETARA Kanal 1. ' +
      'Total pekerja bersampel kurang dari 30 tampil dengan label indikatif; upah dan proporsi bersampel kecil tetap dikosongkan.</p>');
  }

  /* ---- 3. label kapital jadi huruf kalimat ---- */
  var SINGKATAN = ['KBJI', 'KBLI', 'BIG', 'BPS', 'SMK', 'SETARA', 'UMP', 'UMK'];
  function kalimat(teks){
    var t = teks.toLowerCase().replace(/^\s*kanal \d+\s*[·,]\s*/, '');
    t = t.charAt(0).toUpperCase() + t.slice(1);
    SINGKATAN.forEach(function(s){ t = t.replace(new RegExp('\\b' + s.toLowerCase() + '\\b', 'gi'), s); });
    return t;
  }
  function rapikanLabel(akar){
    akar.querySelectorAll('.eyebrow, .comparison-kicker, .cockpit-detail-kicker, .diagnostic-heading span, .facility-layer-menu>strong').forEach(function(el){
      if(el.children.length === 0 && /[A-Z]/.test(el.textContent) && el.textContent === el.textContent.toUpperCase()){
        var baru = kalimat(el.textContent);
        if(baru !== el.textContent) el.textContent = baru;
      }
    });
  }

  /* ---- 4. teks: titik tengah, panah, simbol hias ---- */
  function rapikanTeks(s){
    return s.replace(/\s+·\s+/g, ', ')
            .replace(/\s*↗/g, '')
            .replace(/←\s*/g, '')
            .replace(/\s*→\s*/g, ' ke ')
            .replace(/^[●◆▲★✚▼■]\s*/, '')
            .replace(/\bDelta\b/g, 'Selisih')   // istilah yang sama dengan tombol tahun
            .replace(/klik untuk drill-down/g, 'tekan untuk rinciannya')
            /* di situs ini angka dari sampel < 30 orang dikosongkan, bukan ditampilkan sebagai "indikatif" */
            .replace(/Estimasi n<30 tetap ditampilkan sebagai indikatif; warna kosong hanya berarti data tidak tersedia\./,
                     'Total pekerja bersampel kurang dari 30 ditampilkan dengan label indikatif. Upah dan proporsi bersampel kecil tetap dikosongkan.');
  }
  function rapikanSimpul(akar){
    var jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT, null), n, ubah = [];
    while((n = jalan.nextNode())){
      if(n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
      if(n.parentNode && n.parentNode.closest('.sampel-indikatif')) continue;
      var baru = rapikanTeks(n.nodeValue);
      // Label ringkas untuk kendali/kartu peta. Catatan metodologi dan data tidak disentuh.
      if(n.parentNode && n.parentNode.closest('#workers') &&
         n.parentNode.closest('.kpi, select, .profile-stat, .cockpit-detail-grid, .bar-list')){
        baru = baru.replace(/^Estimasi jumlah pekerja(?: berbobot)?$/, 'Total pekerja')
                   .replace(/^Estimasi pekerja$/, 'Total pekerja')
                   .replace(/^Green job$/, 'Green jobs')
                   .replace(/^Potential green job$/, 'Potensi green jobs')
                   .replace(/^Non-green job$/, 'Bukan green jobs');
      }
      if(baru !== n.nodeValue) ubah.push([n, baru]);
    }
    ubah.forEach(function(p){ p[0].nodeValue = p[1]; });
    if(akar.querySelectorAll) rapikanLabel(akar);
  }
  rapikanSimpul(document.body);
  var tunda = null, antre = [];
  new MutationObserver(function(daftar){
    daftar.forEach(function(m){
      m.addedNodes.forEach(function(x){ antre.push(x.nodeType === 3 ? x.parentNode : x); });
      if(m.type === 'characterData' && m.target.parentNode) antre.push(m.target.parentNode);
    });
    if(tunda) return;
    tunda = setTimeout(function(){
      var a = antre; antre = []; tunda = null;
      a.forEach(function(x){ if(x && x.isConnected) rapikanSimpul(x); });
    }, 0);
  }).observe(document.body, {childList: true, subtree: true, characterData: true});
})();
