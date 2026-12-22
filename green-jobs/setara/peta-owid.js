/* Halaman Peta SETARA disamakan dengan halaman Peta dashboard KOMITMEN lain (pembangkit, penurunan tanah),
   tahap C di green-jobs/RENCANA-satu-dashboard-green-jobs.md (20 Okt 2026). Dipasang sesudah app.js oleh muat-data.js.
   Hanya menata ulang tampilan; pilihan tetap disimpan di daftar pilihan (select) milik Tila, jadi kode Tila yang
   menghitung dan menggambar tidak berubah.
     C2. panel kiri: pilihan pendek jadi tombol; panel kiri dan kanan bisa disembunyikan
     C3. judul peta dengan tahun, subjudul satuan, kaki "Sumber" (anatomi grafik OWID di skill gaya-dashboard-komitmen)
     C4. legenda kotak bertingkat (5 kelas) menggantikan batang gradasi; kelasnya dihitung tambalan 7 di app.js
     C5. panel kanan: "Yang sedang tampil" lalu peringkat 10 tertinggi/terendah di sub-tab Ringkasan
     C6. (20 Okt 2026, sore) disamakan persis dengan halaman Peta dashboard penurunan tanah: panel kiri berupa kelompok
         yang bisa dilipat, judul dan legenda peta pindah ke kotak "Arti warna" di kanan bawah peta, tombol zoom di
         kanan atas, tombol Sembunyikan bergaya sama. Gayanya di gaya-owid.css bagian C6.
     C8. (20 Okt 2026, malam) kelengkapan seperti dashboard penurunan tanah: kotak cari provinsi dan kab/kota di atas peta,
         tooltip berisi angka 2022, skala jarak di kiri bawah, dan tombol "Cara pakai peta".
     C10. (20 Okt 2026, malam) zoom roda mulus seperti peta dashboard pembangkit, lihat pasangZoomMulus.
     C11. (20 Okt 2026, malam) tirai muat dibuka di sini sesudah peta tertata. */
(function(){
  function siap(fn){
    (function tunggu(){ if(typeof state !== 'undefined' && state.leafletMap) fn(); else setTimeout(tunggu, 200); })();
  }
  function petaUlang(){ setTimeout(function(){ state.leafletMap.invalidateSize(); }, 30); }

  /* ---- C2a. pilihan pendek jadi tombol (seperti "Titik pembangkit / Per kab/kota" di dashboard pembangkit) ---- */
  var TOMBOL = {
    'year-filter': {'2024': '2024', '2022': '2022', 'delta': 'Selisih'},
    'map-geography-level': {'province': 'Provinsi', 'district': 'Kab/kota'},
    'gender-filter': {'all': 'Semua', 'male': 'Laki-laki', 'female': 'Perempuan'}
  };
  function jadikanTombol(id, label){
    var sel = document.getElementById(id);
    if(!sel || sel.dataset.tombol) return;
    sel.dataset.tombol = '1';
    var wadah = document.createElement('div');
    wadah.className = 'pilih-tombol';
    wadah.setAttribute('role', 'group');
    Object.keys(label).forEach(function(nilai){
      if(![].some.call(sel.options, function(o){ return o.value === nilai; })) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label[nilai]; b.dataset.nilai = nilai;
      b.addEventListener('click', function(){
        if(sel.disabled || sel.value === nilai) return;
        sel.value = nilai;
        sel.dispatchEvent(new Event('change', {bubbles: true}));
        sinkron();
      });
      wadah.appendChild(b);
    });
    sel.classList.add('select-tersembunyi');
    sel.insertAdjacentElement('afterend', wadah);
    function sinkron(){
      wadah.querySelectorAll('button').forEach(function(b){
        var aktif = b.dataset.nilai === sel.value;
        b.classList.toggle('aktif', aktif);
        b.setAttribute('aria-pressed', aktif ? 'true' : 'false');
        b.disabled = sel.disabled;
      });
    }
    sel.addEventListener('change', sinkron);
    /* kode Tila juga mengubah pilihan sendiri (mis. tombol Kembali ke nasional, Reset semua) */
    new MutationObserver(sinkron).observe(sel, {attributes: true});
    setInterval(sinkron, 800);
    sinkron();
  }

  /* ---- C2b. panel kiri dan kanan bisa disembunyikan (tombol "Sembunyikan" seperti dashboard pembangkit) ---- */
  function pasangSembunyikan(){
    var kokpit = document.querySelector('.worker-cockpit');
    var kiri = document.querySelector('.cockpit-filter-panel'), kanan = document.querySelector('.cockpit-sidebar');
    if(!kokpit || !kiri || !kanan || kokpit.dataset.sembunyi) return;
    kokpit.dataset.sembunyi = '1';
    function tombol(teks, kelas, fn){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tombol-sembunyi ' + kelas; b.textContent = teks;
      b.addEventListener('click', fn);
      return b;
    }
    function atur(sisi, tutup){ kokpit.classList.toggle(sisi + '-tutup', tutup); petaUlang(); }
    var reset = document.getElementById('reset-filters');
    var bKiri = tombol('\u2039 Sembunyikan', 'di-kiri', function(){ atur('kiri', true); });
    if(reset) reset.insertAdjacentElement('beforebegin', bKiri); else kiri.prepend(bKiri);
    kanan.prepend(tombol('Sembunyikan \u203a', 'di-kanan', function(){ atur('kanan', true); }));
    var peta = document.querySelector('.cockpit-map-panel');
    peta.appendChild(tombol('Pilihan \u203a', 'buka-kiri', function(){ atur('kiri', false); }));
    peta.appendChild(tombol('\u2039 Rincian', 'buka-kanan', function(){ atur('kanan', false); }));
  }

  /* ---- C3. judul + tahun, subjudul satuan, kaki sumber ---- */
  var SATUAN = {
    weighted_workers: 'Dalam jumlah orang, perkiraan berbobot dari Sakernas Agustus.',
    median_monthly_wage: 'Rupiah per bulan, nominal; median tertimbang pendapatan kerja yang tercatat, termasuk nilai nol.',
    formal_share: 'Dalam persen dari pekerja pada kelompok terpilih yang bekerja formal.',
    training_cert_share: 'Persentase pekerja dengan data indikator valid yang mengikuti pelatihan bersertifikat dalam setahun terakhir.',
    full_time_share: 'Persentase pekerja dengan data jam kerja valid yang bekerja sedikitnya 35 jam seminggu.'
  };
  function nilai(id){ var e = document.getElementById(id); return e ? e.value : ''; }
  function pasangJudul(){
    var judul = document.getElementById('map-title');
    if(!judul || judul.dataset.owid) return;
    judul.dataset.owid = '1';
    var sub = document.createElement('p');
    sub.className = 'peta-subjudul';
    judul.insertAdjacentElement('afterend', sub);
    function perbarui(){
      var th = nilai('year-filter'), selisih = th === 'delta';
      if(!judul.querySelector('.tahun')){
        var t = document.createElement('span');
        t.className = 'tahun';
        t.textContent = ' ' + (selisih ? '2022' : th);
        judul.appendChild(t);
      }
      var m = nilai('map-metric');
      var teks = SATUAN[m] || (/share/.test(m) ? 'Dalam persen dari pekerja pada kelompok terpilih.' : '');
      if(selisih) teks = 'Selisih 2024 dibanding 2022. ' + (/share/.test(m) ? 'Dalam poin persentase.' : teks.replace(/^Dalam /, 'Satuan: ').replace(/ dari Sakernas Agustus\./, '.'));
      sub.textContent = teks;
    }
    new MutationObserver(perbarui).observe(judul, {childList: true, characterData: true, subtree: true});
    ['year-filter', 'map-metric'].forEach(function(id){
      var e = document.getElementById(id);
      if(e) e.addEventListener('change', function(){ var t = judul.querySelector('.tahun'); if(t) t.remove(); setTimeout(perbarui, 50); });
    });
    perbarui();

    var kaki = document.querySelector('.cockpit-map-panel .map-footer');
    if(kaki && !document.querySelector('.peta-sumber')){
      kaki.insertAdjacentHTML('afterend',
        '<p class="peta-sumber">Sumber: Sakernas Agustus 2022, BPS; diolah SETARA Kanal 1. Batas wilayah: BIG Satu Peta, ' +
        'diolah KOMITMEN. Total pekerja berlabel Sampel &lt;30 adalah estimasi indikatif; upah dan proporsi bersampel kecil tetap dikosongkan. KOMITMEN UIII. ' +
        '<a href="../#tentang">Tentang data ini</a></p>');
    }
  }

  /* ---- C4. legenda kotak bertingkat ---- */
  var KELAS = 5;
  function gambarLegenda(){
    var k = window.__skalaPeta, kaki = document.querySelector('.cockpit-map-panel .map-footer');
    if(!k || !kaki) return;
    var wadah = kaki.querySelector('.legenda-kelas');
    if(!wadah){ wadah = document.createElement('div'); wadah.className = 'legenda-kelas'; kaki.prepend(wadah); }
    if(!k.ada){ wadah.innerHTML = ''; return; }
    var lo = hexToRgb(k.palette.low), mi = hexToRgb(k.palette.mid), hi = hexToRgb(k.palette.high);
    function warna(t){ return t <= .5 ? mixRgb(lo, mi, t * 2) : mixRgb(mi, hi, (t - .5) * 2); }
    var akar = k.metric === 'weighted_workers' && !k.delta;
    function nilaiTepi(t){ return k.min + (k.max - k.min) * (akar ? t * t : t); }
    var html = '<div class="lk-kotak">';
    for(var i = 0; i < KELAS; i++) html += '<span style="background:' + warna(i / (KELAS - 1)) + '"></span>';
    html += '</div><div class="lk-angka">';
    for(var j = 1; j < KELAS; j++) html += '<span style="left:' + (j * 100 / KELAS) + '%">' + formatMetric(nilaiTepi(j / KELAS), k.metric, k.delta) + '</span>';
    html += '</div>';
    wadah.innerHTML = html;
    wadah.title = k.delta ? 'Kelas sama lebar, simetris di sekitar nol' : 'Kelas sama lebar di antara persentil 10 dan 90; nilai di luar rentang masuk kelas paling ujung';
  }
  document.addEventListener('skala-peta', gambarLegenda);

  /* ---- C5. panel kanan seperti dashboard pembangkit: angka yang sedang tampil, lalu peringkat wilayah.
     Panel peringkat milik Tila (diisi lewat id ranking-high/ranking-low) dipindah dari sub-tab Bandingkan
     ke sub-tab Ringkasan, tepat di bawah angka utama; kode Tila tetap mengisinya. ---- */
  function aturPanelKanan(){
    var ringkas = document.querySelector('.cockpit-side-pane'), peringkat = document.querySelector('.ranking-panel');
    var kpi = ringkas && ringkas.querySelector('.kpi-grid');
    if(peringkat && kpi && !peringkat.dataset.dipindah){
      peringkat.dataset.dipindah = '1';
      kpi.insertAdjacentElement('afterend', peringkat);
    }
    var label = document.querySelector('.cockpit-context-heading .eyebrow');
    if(label) label.textContent = 'Yang sedang tampil';
  }

  /* ---- C6a. panel kiri: tiap kelompok pilihan (fieldset Tila) jadi kelompok yang bisa dilipat, seperti
     "Wilayah", "Yang diwarnai", "Tampilan" di dashboard penurunan tanah. Isinya dipindah, bukan disalin, jadi
     id dan kode Tila tetap bekerja. ---- */
  function jadikanKelompok(){
    var panel = document.querySelector('#workers .cockpit-filter-panel');
    if(!panel || panel.dataset.kelompok) return;
    panel.dataset.kelompok = '1';
    panel.classList.add('komitmen-filter-panel');
    function kelompok(judul, isiEl){
      var d = document.createElement('details');
      d.className = 'kelompok-k'; d.open = true;
      d.innerHTML = '<summary>' + judul + '</summary><div class="isi"></div>';
      while(isiEl.firstChild) d.querySelector('.isi').appendChild(isiEl.firstChild);
      return d;
    }
    panel.querySelectorAll('fieldset.filter-group').forEach(function(fs){
      var lg = fs.querySelector('legend'), judul = lg ? lg.textContent.replace(/^\s*\d+\s*/, '').trim() : '';
      if(lg) lg.remove();
      var d = kelompok(judul, fs);
      fs.replaceWith(d);
    });
    var ringkas = panel.querySelector('.filter-summary-line');
    if(ringkas){
      var wadah = document.createElement('div');
      wadah.appendChild(ringkas);
      var d = kelompok('Cakupan aktif', wadah);
      panel.querySelector('.filter-workspace').appendChild(d);
    }
  }

  /* ---- C6b. kotak "Arti warna" di kanan bawah peta: judul, satuan, cara membaca, pita warna, dan arti tiap kelas
     (padanan kotak Arti warna dashboard penurunan tanah). Judul peta dan legenda bawaan Tila disembunyikan. ---- */
  var KW = null;
  function pasangKotakWarna(){
    var peta = document.querySelector('#workers .cockpit-map-panel');
    if(!peta || KW) return;
    KW = document.createElement('div');
    KW.className = 'kotak-warna-k';
    KW.innerHTML = '<button type="button" class="kw-kepala"><span>Arti warna</span><span class="kw-panah" aria-hidden="true"></span></button>'
      + '<div class="kw-isi"><div class="kw-judul"></div><div class="kw-sub"></div>'
      + '<p class="kw-baca">Makin gelap, makin besar angkanya. Total pekerja sampel kecil diberi label indikatif. Upah dan proporsi bersampel kecil tetap dikosongkan.</p>'
      + '<div class="kw-pita"></div><div class="kw-ujung"><span></span><span></span></div><div class="kw-daftar"></div>'
      + '<p class="kw-sumber">Sumber: Sakernas Agustus 2022, BPS; diolah SETARA Kanal 1. Batas wilayah: BIG Satu Peta. '
      + '<a href="../#tentang">Tentang data ini</a></p></div>';
    peta.appendChild(KW);
    KW.querySelector('.kw-kepala').addEventListener('click', function(){ KW.classList.toggle('kecil'); });
    /* tombol Kembali ke nasional dipindah ke pojok kiri atas peta, seperti tombol "Cara pakai peta" */
    var balik = document.getElementById('map-back-national-map');
    if(balik){ balik.classList.add('tombol-peta-kiri'); peta.appendChild(balik); }
    /* tombol zoom di kanan atas */
    if(state.leafletMap.zoomControl) state.leafletMap.zoomControl.setPosition('topright');
    var judul = document.getElementById('map-title');
    if(judul) new MutationObserver(isiKotakWarna).observe(judul, {childList: true, characterData: true, subtree: true});
    isiKotakWarna();
  }
  function isiKotakWarna(){
    if(!KW) return;
    var judul = document.getElementById('map-title'), sub = document.querySelector('.peta-subjudul');
    KW.querySelector('.kw-judul').textContent = judul ? judul.textContent.trim() : '';
    KW.querySelector('.kw-sub').textContent = sub ? sub.textContent : '';
    var k = window.__skalaPeta;
    if(!k || !k.ada){ KW.querySelector('.kw-pita').innerHTML = ''; KW.querySelector('.kw-daftar').innerHTML = ''; return; }
    var lo = hexToRgb(k.palette.low), mi = hexToRgb(k.palette.mid), hi = hexToRgb(k.palette.high);
    function warna(t){ return t <= .5 ? mixRgb(lo, mi, t * 2) : mixRgb(mi, hi, (t - .5) * 2); }
    var akar = k.metric === 'weighted_workers' && !k.delta;
    function tepi(t){ return formatMetric(k.min + (k.max - k.min) * (akar ? t * t : t), k.metric, k.delta); }
    var w = [], baris = [];
    for(var i = 0; i < KELAS; i++){
      w.push(warna(i / (KELAS - 1)));
      var teks = i === 0 ? 'di bawah ' + tepi(1 / KELAS) : i === KELAS - 1 ? 'lebih dari ' + tepi((KELAS - 1) / KELAS)
               : tepi(i / KELAS) + ' sampai ' + tepi((i + 1) / KELAS);
      baris.push('<div class="baris"><span class="kotak" style="background:' + w[i] + '"></span><span>' + teks + '</span></div>');
    }
    baris.push('<div class="baris"><span class="kotak arsir"></span><span>' + (k.metric === 'weighted_workers' ? 'tidak ada data; label Sampel &lt;30 menandai estimasi indikatif' : 'tidak ada data atau sampel kurang dari 30 orang') + '</span></div>');
    KW.querySelector('.kw-pita').innerHTML = w.map(function(c){ return '<i style="background:' + c + '"></i>'; }).join('');
    var u = KW.querySelectorAll('.kw-ujung span');
    u[0].textContent = k.delta ? 'turun' : 'rendah'; u[1].textContent = k.delta ? 'naik' : 'tinggi';
    KW.querySelector('.kw-daftar').innerHTML = baris.join('');
  }
  document.addEventListener('skala-peta', function(){ setTimeout(isiKotakWarna, 0); });

  /* ---- C8a. cari provinsi atau kab/kota (kotak "cari-peta" dashboard penurunan tanah) ---- */
  function pasangCari(){
    var peta = document.querySelector('#workers .cockpit-map-panel');
    var D = globalThis.__SETARA_EMBEDDED_DATA;
    if(!peta || !D || peta.querySelector('.cari-peta-k')) return;
    var daftar = [];
    D.adm1.features.forEach(function(f){ var p = f.properties; daftar.push({jenis:'province', kode:String(p.province_code), nama:p.province_name_map || p.province_name_big, ket:'Provinsi'}); });
    D.adm2.features.forEach(function(f){ var p = f.properties; daftar.push({jenis:'district', kode:String(p.district_code), prov:String(p.province_code), nama:p.district_name_map, ket:p.province_name_map}); });
    var wadah = document.createElement('div');
    wadah.className = 'cari-peta-k';
    wadah.innerHTML = '<input type="search" placeholder="Cari provinsi atau kab/kota…" aria-label="Cari provinsi atau kab/kota" autocomplete="off"><div class="cari-hasil-k" hidden></div>';
    peta.appendChild(wadah);
    var input = wadah.querySelector('input'), hasil = wadah.querySelector('.cari-hasil-k');
    function bersih(t){ return String(t || '').toLowerCase().replace(/^(kab\.?|kabupaten|kota)\s+/, ''); }
    function cari(){
      var q = bersih(input.value.trim());
      if(q.length < 2){ hasil.hidden = true; return; }
      var cocok = daftar.filter(function(d){ return bersih(d.nama).indexOf(q) >= 0 || String(d.nama).toLowerCase().indexOf(q) >= 0; })
        .sort(function(a, b){ return (bersih(a.nama).indexOf(q) === 0 ? 0 : 1) - (bersih(b.nama).indexOf(q) === 0 ? 0 : 1) || (a.jenis === 'province' ? -1 : 1); }).slice(0, 12);
      hasil.innerHTML = cocok.length ? cocok.map(function(d, i){
        return '<button type="button" data-i="' + daftar.indexOf(d) + '">' + d.nama + '<span>' + d.ket + '</span></button>';
      }).join('') : '<p>Tidak ditemukan.</p>';
      hasil.hidden = false;
    }
    function pilih(d){
      hasil.hidden = true; input.value = d.nama;
      if(d.jenis === 'province'){ selectMapRegion('province', d.kode); return; }
      var lv = document.getElementById('map-geography-level');
      if(lv && lv.value !== 'district'){ lv.value = 'district'; lv.dispatchEvent(new Event('change', {bubbles:true})); }
      selectMapRegion('district', d.kode, d.prov);
      setTimeout(function(){                                   /* perbesar ke kab/kota yang dipilih */
        if(!state.boundaryLayer) return;
        state.boundaryLayer.eachLayer(function(l){
          if(String(l.feature.properties.district_code) === d.kode) state.leafletMap.fitBounds(l.getBounds(), {padding:[40, 40], maxZoom:10.5});
        });
      }, 400);
    }
    input.addEventListener('input', cari);
    input.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ var b = hasil.querySelector('button'); if(b){ e.preventDefault(); pilih(daftar[+b.dataset.i]); } }
      if(e.key === 'Escape'){ hasil.hidden = true; }
    });
    hasil.addEventListener('click', function(e){ var b = e.target.closest('button[data-i]'); if(b) pilih(daftar[+b.dataset.i]); });
    document.addEventListener('click', function(e){ if(!wadah.contains(e.target)) hasil.hidden = true; });
    L.DomEvent.disableClickPropagation(wadah); L.DomEvent.disableScrollPropagation(wadah);
  }

  /* ---- C8b. tooltip: nama, angka besar, lalu angka 2022 dengan garis kecil (OWID: tooltip berisi riwayat tempat itu) ---- */
  function pasangTooltip(){
    state.leafletMap.on('tooltipopen', function(e){
      var lay = e.tooltip._source, f = lay && lay.feature;
      if(!f || state.year === 'delta' || globalThis.GREEN_JOBS_EDITION?.years.length===1) return;
      var p = f.properties, level = p.district_code != null ? 'district' : 'province';   /* batas kab/kota membawa district_code, batas provinsi tidak */
      var kode = String(level === 'district' ? p.district_code : p.province_code), m = state.mapMetric;
      var a = metricRowFrom(state.metricsByYear['2022'], level, kode, state.scope, state.green, state.gender);
      var b = metricRowFrom(state.metricsByYear['2024'], level, kode, state.scope, state.green, state.gender);
      if(m === 'weighted_workers'){ a = workerRowForDisplay(a); b = workerRowForDisplay(b); }
      var va = metricIsDisplayable(a, m) ? Number(a[m]) : null, vb = metricIsDisplayable(b, m) ? Number(b[m]) : null;
      var el = e.tooltip.getElement();
      if(!el || el.querySelector('.tip-riwayat')) return;
      var garis = '';
      if(va != null && vb != null){
        var lo = Math.min(va, vb), hi = Math.max(va, vb), y = function(v){ return hi === lo ? 9 : 16 - 14 * (v - lo) / (hi - lo); };
        garis = '<svg width="44" height="18" viewBox="0 0 44 18" aria-hidden="true"><line x1="4" y1="' + y(va) + '" x2="40" y2="' + y(vb) + '" stroke="#003a5d" stroke-width="1.5"/>'
          + '<circle cx="4" cy="' + y(va) + '" r="2.2" fill="#003a5d"/><circle cx="40" cy="' + y(vb) + '" r="2.6" fill="#003a5d"/></svg>';
      }
      el.insertAdjacentHTML('beforeend', '<div class="tip-riwayat">' + garis + '<span>2022: <b>' + (va == null ? 'n.a.' : formatMetric(va, m)) + '</b>' + workerEstimateBadge(a) + '</span>'
        + '<span>2024: <b>' + (vb == null ? 'n.a.' : formatMetric(vb, m)) + '</b>' + workerEstimateBadge(b) + '</span></div>');
    });
  }

  /* ---- C8c. skala jarak di kiri bawah ---- */
  function pasangSkala(){
    if(state.__skala) return;
    state.__skala = L.control.scale({metric:true, imperial:false, position:'bottomleft', maxWidth:120}).addTo(state.leafletMap);
  }

  /* ---- C8d. "Cara pakai peta": kartu langkah yang menyorot satu bagian (pola panduan dashboard penurunan tanah) ---- */
  var LANGKAH = [
    {sorot:'#map', judul:'Peta ini mewarnai tiap wilayah',
     isi:'Makin gelap warnanya, makin besar angkanya. Total pekerja bersampel kurang dari 30 diberi label indikatif. Upah dan proporsi bersampel kecil tetap dikosongkan. Geser peta untuk berpindah; gulir atau cubit untuk memperbesar.'},
    {sorot:'.cari-peta-k', judul:'Cari tempat Anda',
     isi:'Ketik nama provinsi atau kab/kota, lalu pilih satu hasil untuk membukanya di peta beserta rinciannya.'},
    {sorot:'#workers .cockpit-filter-panel', judul:'Ganti apa yang diwarnai',
     isi:'Panel ini memilih tahun, wilayah, kelompok pekerja (sektor, status green, gender), dan angka yang diwarnai. Lapisan dari dashboard lain (pembangkit, analisis deskriptif wilayah dan RPJMD) ada di bagian bawah panel.'},
    {sorot:'.kotak-warna-k', judul:'Lupa arti warnanya?',
     isi:'Kotak "Arti warna" selalu menjelaskan apa yang sedang diwarnai, satuannya, dan batas tiap kelas.'},
    {sorot:'#workers .cockpit-sidebar', judul:'Tekan satu wilayah untuk melihat rinciannya',
     isi:'Angka wilayah yang ditekan muncul di panel ini, beserta peringkat kab/kota tertinggi dan terendah.'}
  ];
  function pasangPanduan(){
    var peta = document.querySelector('#workers .cockpit-map-panel');
    if(!peta || peta.querySelector('.bantuan-peta-k')) return;
    var tombol = document.createElement('button');
    tombol.type = 'button'; tombol.className = 'bantuan-peta-k'; tombol.textContent = 'Cara pakai peta';
    peta.appendChild(tombol);
    L.DomEvent.disableClickPropagation(tombol);
    var kartu = null, n = 0, disorot = null;
    function tutup(){ if(kartu){ kartu.remove(); kartu = null; } if(disorot){ disorot.classList.remove('disorot-panduan-k'); disorot = null; } }
    function tampil(){
      var L1 = LANGKAH[n];
      if(disorot) disorot.classList.remove('disorot-panduan-k');
      disorot = document.querySelector(L1.sorot); if(disorot) disorot.classList.add('disorot-panduan-k');
      if(!kartu){ kartu = document.createElement('div'); kartu.className = 'panduan-k'; kartu.setAttribute('role', 'dialog'); document.body.appendChild(kartu); }
      kartu.innerHTML = '<div class="panduan-no">Langkah ' + (n + 1) + ' dari ' + LANGKAH.length + '</div><b class="panduan-judul">' + L1.judul + '</b><p>' + L1.isi + '</p>'
        + '<div class="panduan-tombol"><button type="button" data-p="tutup">Tutup</button>'
        + (n > 0 ? '<button type="button" data-p="balik">Sebelumnya</button>' : '')
        + (n < LANGKAH.length - 1 ? '<button type="button" data-p="maju" class="utama">Berikutnya</button>' : '<button type="button" data-p="tutup" class="utama">Selesai</button>') + '</div>';
      kartu.onclick = function(e){
        var b = e.target.closest('button[data-p]'); if(!b) return;
        if(b.dataset.p === 'tutup') tutup(); else { n += b.dataset.p === 'maju' ? 1 : -1; tampil(); }
      };
    }
    tombol.addEventListener('click', function(){ n = 0; tampil(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') tutup(); });
  }

  /* Judul dan sumber berada di luar kanvas, seperti peta dashboard KOMITMEN lain.
     Elemen peta, kontrol, dan legenda hanya dipindah; data dan lapisan batas tetap memakai kode asli. */
  function pasangTataPeta(){
    var panel = document.querySelector('#workers .cockpit-map-panel');
    var peta = document.getElementById('map');
    if(!panel || !peta || panel.querySelector('.peta-kanvas-k')) return;
    var kanvas = document.createElement('div');
    kanvas.className = 'peta-kanvas-k';
    peta.before(kanvas);
    Array.from(panel.children).forEach(function(anak){
      if(anak !== kanvas && !anak.matches('.panel-heading, .map-footer, .peta-sumber')) kanvas.appendChild(anak);
    });
    var pita = document.querySelector('.topbar-komitmen');
    var bingkai;
    function ukur(){
      if(pita) document.documentElement.style.setProperty('--tinggi-pita-green-jobs', (pita.getBoundingClientRect().bottom + window.scrollY) + 'px');
      cancelAnimationFrame(bingkai);
      bingkai = requestAnimationFrame(function(){ state.leafletMap.invalidateSize({pan:false}); });
    }
    var pengamat = new ResizeObserver(ukur);
    pengamat.observe(kanvas);
    if(pita) pengamat.observe(pita);
    ukur();
    // Legenda dapat dilipat dengan keyboard dan mengumumkan statusnya.
    var kepala = KW && KW.querySelector('.kw-kepala');
    if(kepala){
      kepala.setAttribute('aria-expanded', 'true');
      kepala.addEventListener('click', function(){ kepala.setAttribute('aria-expanded', String(!KW.classList.contains('kecil'))); });
    }
    var fasilitas = document.getElementById('facility-layer-button');
    var menu = document.getElementById('facility-layer-menu');
    if(fasilitas && menu){
      menu.setAttribute('role', 'group');
      menu.setAttribute('aria-label', 'Pilih layer fasilitas');
      menu.insertAdjacentHTML('beforeend', '<small class="facility-style-note">Solid: Green. Lingkaran berongga: belum teridentifikasi. Warna menunjukkan jenis fasilitas.</small>');
      fasilitas.addEventListener('keydown', function(e){
        if(e.key !== 'ArrowDown') return;
        e.preventDefault();
        menu.hidden = false;
        fasilitas.setAttribute('aria-expanded', 'true');
        menu.querySelector('button, input').focus();
      });
      menu.addEventListener('keydown', function(e){ if(e.key === 'Escape') fasilitas.focus(); });
      // Kode asli menggambar ulang peta saat semua layer dihapus. Segarkan juga
      // keterangan layer di panel kanan agar sesuai dengan pilihan yang terlihat.
      function segarkanRincian(){ var geo = activeGeo(); renderCockpitContext(geo, displayMetricFor(geo)); }
      document.getElementById('facility-layer-clear').addEventListener('click', segarkanRincian);
      document.getElementById('facility-layer-chips').addEventListener('click', function(e){
        if(e.target.closest('[data-remove-layer]')) segarkanRincian();
      });
    }
  }

  /* ---- C10. zoom roda yang mengikuti tangan, seperti peta SVG di dashboard pembangkit (20 Okt 2026) ----
     Zoom roda bawaan Leaflet 1.9 menunggu 70 ms, lalu beranimasi 0,25 detik, dan selama animasi itu putaran roda
     berikutnya dibuang (_tryAnimatedZoom). Akibatnya peta terasa tertahan dan melompat. Di sini roda diperlakukan
     seperti pinch di ponsel: tiap bingkai peta langsung diperbesar dengan transformasi CSS (murah), titik di bawah
     kursor tetap di tempat, dan batas digambar ulang sekali saja setelah roda berhenti. Laju sama dengan dashboard
     pembangkit: satu klik roda (100 px) = x1,18. */
  function pasangZoomMulus(){
    var peta = state.leafletMap, wadah = peta.getContainer();
    peta.scrollWheelZoom.disable();
    peta.options.zoomSnap = 0;                        /* zoom pecahan, supaya tidak melompat ke 0,25 terdekat */
    var LAJU = Math.log(1.18) / Math.LN2 / 100;       /* tingkat zoom per piksel roda */
    var z = null, c = null, bingkai = 0, henti = 0;
    function gambar(){ bingkai = 0; peta._move(c, z, {pinch:true, round:false}); }
    function selesai(){
      var zz = z, cc = c; z = null;
      if(bingkai){ cancelAnimationFrame(bingkai); bingkai = 0; }
      peta._resetView(cc, zz, true);                  /* tutup seperti akhir pinch tanpa animasi: batas digambar ulang sekali */
    }
    wadah.addEventListener('wheel', function(e){
      e.preventDefault(); e.stopPropagation();
      if(peta._animatingZoom) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1);
      if(e.ctrlKey) d *= 6;                           /* cubit di trackpad mengirim angka kecil */
      if(z === null){ peta._stop(); peta._moveStart(true, false); z = peta.getZoom(); c = peta.getCenter(); }
      var zBaru = Math.max(peta.getMinZoom(), Math.min(peta.getMaxZoom(), z - Math.max(-0.5, Math.min(0.5, d * LAJU))));
      if(zBaru !== z){
        /* titik di bawah kursor tetap: hitung pusat baru dari keadaan sekarang */
        var setengah = peta.getSize().divideBy(2), titik = peta.mouseEventToContainerPoint(e);
        var tetap = peta.unproject(peta.project(c, z).add(titik.subtract(setengah)), z);
        c = peta.unproject(peta.project(tetap, zBaru).subtract(titik.subtract(setengah)), zBaru);
        z = zBaru;
        if(!bingkai) bingkai = requestAnimationFrame(gambar);
      }
      clearTimeout(henti); henti = setTimeout(selesai, 160);
    }, {passive:false});
  }

  siap(function(){
    pasangZoomMulus();
    Object.keys(TOMBOL).forEach(function(id){ jadikanTombol(id, TOMBOL[id]); });
    pasangSembunyikan();
    pasangJudul();
    gambarLegenda();
    aturPanelKanan();
    jadikanKelompok();
    pasangKotakWarna();
    pasangCari();
    pasangTooltip();
    pasangSkala();
    pasangPanduan();
    pasangTataPeta();
    var label = document.querySelector('.cockpit-context-heading .eyebrow');
    if(label) label.textContent = 'Rincian';
    /* tata letak berubah sesudah peta digambar: hitung ulang ukuran peta lalu pusatkan lagi ke wilayah yang tampil */
    setTimeout(function(){
      state.leafletMap.invalidateSize();
      if(state.boundaryLayer && state.boundaryLayer.getBounds().isValid())
        state.leafletMap.fitBounds(state.boundaryLayer.getBounds(), {paddingTopLeft:[14, 50], paddingBottomRight:[KW ? 290 : 14, 14], animate:false});   // sisakan tempat untuk kotak Arti warna
      /* C11. buka tirai muat (dibuat siapkan_setara.py) sesudah peta tertata */
      var tirai = document.getElementById('tirai-muat');
      if(tirai){ tirai.classList.add('buka'); setTimeout(function(){ tirai.remove(); }, 250); }
      document.dispatchEvent(new Event('peta-siap'));
    }, 60);
  });
})();
