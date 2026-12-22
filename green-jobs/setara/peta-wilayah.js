/* Rincian wilayah di peta green jobs (20 Okt 2026), dipasang siapkan_setara.py sesudah app.js.
   Saat provinsi atau kab/kota ditekan, kode Tila membuka tab Detail di panel kanan (selectMapRegion -> render ->
   renderCockpitRegionDetail). Isi tab itu diganti dengan rincian yang disusun seperti panel Rincian di dashboard
   pembangkit: nama dan kode wilayah, satu kalimat ringkas, tabel angka 2022/selisih, komposisi status pekerjaan,
   peringkat di provinsinya, fasilitas pelatihan, dan angka dari dashboard KOMITMEN lain. Angka mengikuti pilihan
   cakupan pekerja dan gender di panel kiri. Total pekerja sampel 1–29 dapat memakai kolom cadangan berlabel
   indikatif; upah/proporsi yang kosong tetap ditulis "–". Alamat halaman ikut berubah (#peta/32/3273). */
(function(){
  var TAHUN = (globalThis.GREEN_JOBS_EDITION?.years||[2022,2024]).map(String);
  var STATUS = [['green', 'Green jobs', '#00806a'], ['potential', 'Potensi green jobs', '#35b896'],
                ['non_green', 'Bukan green jobs', '#c3ced6'], ['unknown', 'Tidak tergolong (TNI/Polri)', '#e9edf0']];
  var ANGKA = new Intl.NumberFormat('id-ID', {maximumFractionDigits:1});

  function siap(fn){ (function t(){ if(typeof state !== 'undefined' && state.leafletMap && typeof renderCockpitRegionDetail === 'function') fn(); else setTimeout(t, 250); })(); }
  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function baris(th, level, code, status){ return metricRowFrom(state.metricsByYear[th], level, code, state.scope, status, state.gender); }
  function nilai(r, k){ return r && r[k] != null && !isNaN(Number(r[k])) ? Number(r[k]) : null; }
  function nilaiPekerja(r){ return nilai(workerRowForDisplay(r), 'weighted_workers'); }
  function porsiGreen(th, level, code){
    var g = nilai(baris(th, level, code, 'green'), 'weighted_workers');
    var total = classifiedWorkerTotalFrom(state.metricsByYear[th], level, code, state.scope, state.gender);
    return g == null || !(total > 0) ? null : g / total;
  }
  function jutaan(v){ return v >= 1e6 ? ANGKA.format(v / 1e6) + ' juta' : fmt.format(Math.round(v)); }
  /* upah ditulis ringkas (Rp2,5 jt) supaya tabel muat di panel kanan yang sempit */
  var ANGKA2 = new Intl.NumberFormat('id-ID', {maximumFractionDigits:2});
  function rupiah(v){ return 'Rp' + ANGKA2.format(v / 1e6) + ' jt'; }
  function tampil(v, jenis){ return v == null ? '–' : jenis === 'median_monthly_wage' ? rupiah(v) : formatMetric(v, jenis, false); }
  function selisih(a, b, jenis){
    if(a == null || b == null) return '–';
    var d = b - a;
    if(jenis.endsWith('share')){
      var pp = ANGKA.format(Math.abs(d) * 100);
      return (pp === '0' ? '' : d > 0 ? '+' : '−') + pp + ' p.p.';
    }
    return (d > 0 ? '+' : d < 0 ? '−' : '') + (jenis === 'median_monthly_wage' ? rupiah(Math.abs(d)) : formatMetric(Math.abs(d), jenis, false));
  }

  /* wilayah sejajar untuk peringkat: kab/kota di provinsi yang sama, atau semua provinsi */
  function sejajar(geo){
    if(geo.level === 'district')
      return state.adm2.features.filter(function(f){ return String(f.properties.province_code) === String(state.province); })
        .map(function(f){ return String(f.properties.district_code); });
    if(geo.level === 'province') return state.adm1.features.map(function(f){ return String(f.properties.province_code); });
    return [];
  }
  function peringkat(geo, th, ambil){
    var daftar = sejajar(geo).map(function(k){ return [k, ambil(th, geo.level, k)]; }).filter(function(x){ return x[1] != null; })
      .sort(function(a, b){ return b[1] - a[1]; });
    var i = daftar.findIndex(function(x){ return x[0] === String(geo.code); });
    return i < 0 ? null : {ke:i + 1, dari:daftar.length};
  }
  function namaProvinsi(){ var s = document.getElementById('province-filter'); return s && s.selectedOptions[0] ? s.selectedOptions[0].text : ''; }
  function sifatKab(code){
    var f = state.adm2.features.find(function(x){ return String(x.properties.district_code) === String(code); });
    return f ? f.properties : {};
  }

  /* ---- bagian-bagian rincian ---- */
  function kepala(geo, th){
    var balik = '', jenis = {national:'Nasional', province:'Provinsi', district:'Kabupaten/kota'}[geo.level], kode = '';
    if(geo.level === 'district'){
      balik = '<button type="button" class="rw-kembali" data-rw="ke-provinsi">← Kembali ke ' + esc(namaProvinsi()) + '</button>';
      jenis += ' · ' + esc(namaProvinsi());
      var d = sifatKab(geo.code).KODE_DAGRI;
      kode = 'Kode BPS ' + esc(geo.code) + (d ? ' · Kemendagri ' + esc(d) : '');
    } else if(geo.level === 'province'){
      balik = '<button type="button" class="rw-kembali" data-rw="ke-nasional">← Kembali ke Indonesia</button>';
      kode = 'Kode BPS ' + esc(geo.code);
    }
    var cakupan = [state.scope !== 'all_workers' ? scopeLabel() : '', state.gender !== 'all' ? labels[state.gender] : ''].filter(Boolean).join(', ');
    return balik + '<div class="rw-jenis">' + jenis + '</div><h2 class="rw-nama">' + esc(geo.name) + '</h2>'
      + '<div class="rw-meta">' + [kode, 'Sakernas Agustus ' + th, cakupan ? 'Cakupan: ' + esc(cakupan) : ''].filter(Boolean).join(' · ') + '</div>';
  }

  function kalimat(geo, th){
    var rowSemua = workerRowForDisplay(baris(th, geo.level, geo.code, 'all')),
        rowGreen = workerRowForDisplay(baris(th, geo.level, geo.code, 'green')),
        semua = nilaiPekerja(rowSemua), green = nilaiPekerja(rowGreen), porsi = porsiGreen(th, geo.level, geo.code);
    if(semua == null) return '<p class="rw-kalimat">Data jumlah pekerja di ' + esc(geo.name) + ' pada ' + th + ' tidak tersedia.</p>';
    var s = 'Sekitar <b>' + jutaan(semua) + '</b> orang bekerja di ' + esc(geo.name) + ' pada ' + th + '. ';
    s += workerEstimateBadge(rowSemua);
    if(green == null) s += 'Data jumlah pekerja green jobs tidak tersedia.';
    else {
      s += '<b>' + jutaan(green) + '</b> di antaranya bekerja di green jobs' + (porsi != null ? ' (' + pct.format(porsi) + ' dari pekerja yang tergolong)' : '');
      s += workerEstimateBadge(rowGreen);
      var p = rowGreen && rowGreen._workers_indicative ? null : peringkat(geo, th, function(t, l, k){ return nilai(baris(t, l, k, 'green'), 'weighted_workers'); });
      s += p ? ', terbanyak ke-' + p.ke + ' dari ' + p.dari + (geo.level === 'district' ? ' kab/kota di ' + esc(namaProvinsi()) : ' provinsi') + '.' : '.';
    }
    return '<p class="rw-kalimat">' + s + '</p>';
  }

  function tabel(geo){
    var ISI = [
      ['Pekerja', function(t){ return nilaiPekerja(baris(t, geo.level, geo.code, 'all')); }, 'weighted_workers', 'all'],
      ['Green jobs', function(t){ return nilaiPekerja(baris(t, geo.level, geo.code, 'green')); }, 'weighted_workers', 'green'],
      ['Potensi green jobs', function(t){ return nilaiPekerja(baris(t, geo.level, geo.code, 'potential')); }, 'weighted_workers', 'potential'],
      ['Porsi green jobs', function(t){ return porsiGreen(t, geo.level, geo.code); }, 'green_share'],
      ['Median upah bulanan', function(t){ return nilai(baris(t, geo.level, geo.code, 'all'), 'median_monthly_wage'); }, 'median_monthly_wage'],
      ['Median upah green jobs', function(t){ return nilai(baris(t, geo.level, geo.code, 'green'), 'median_monthly_wage'); }, 'median_monthly_wage'],
      ['Pekerja formal', function(t){ return nilai(baris(t, geo.level, geo.code, 'all'), 'formal_share'); }, 'formal_share'],
      ['Pelatihan bersertifikat', function(t){ return nilai(baris(t, geo.level, geo.code, 'all'), 'training_cert_share'); }, 'training_cert_share']
    ];
    if(TAHUN.length===1){var th=TAHUN[0];return '<h3 class="rw-judul">Angka utama</h3><table class="rw-tabel"><thead><tr><th>Indikator</th><th>'+th+'</th></tr></thead><tbody>'+ISI.map(function(r){var row=r[3]?workerRowForDisplay(baris(th,geo.level,geo.code,r[3])):null;return '<tr><th>'+r[0]+'</th><td>'+tampil(r[1](th),r[2])+workerEstimateBadge(row)+'</td></tr>';}).join('')+'</tbody></table><p class="rw-catatan">n adalah observasi survei; total berbobot n&lt;30 tetap ditampilkan sebagai indikatif.</p>';}
    var h = '<h3 class="rw-judul">Angka utama</h3><table class="rw-tabel"><thead><tr><th></th><th>2022</th><th>2024</th><th>Selisih</th></tr></thead><tbody>';
    ISI.forEach(function(r){
      var a = r[1]('2022'), b = r[1]('2024');
      var ra = r[3] ? workerRowForDisplay(baris('2022', geo.level, geo.code, r[3])) : null,
          rb = r[3] ? workerRowForDisplay(baris('2024', geo.level, geo.code, r[3])) : null;
      var beda = ra && rb && a != null && b != null ? {_workers_indicative:Boolean(ra._workers_indicative || rb._workers_indicative),sample_n:Math.min(ra.sample_n, rb.sample_n),_delta:true} : null;
      h += '<tr><th scope="row">' + r[0] + '</th><td>' + tampil(a, r[2]) + workerEstimateBadge(ra) + '</td><td>' + tampil(b, r[2]) + workerEstimateBadge(rb) + '</td><td class="rw-selisih">' + selisih(a, b, r[2]) + workerEstimateBadge(beda) + '</td></tr>';
    });
    return h + '</tbody></table><p class="rw-catatan">Total pekerja berlabel Sampel &lt;30 adalah estimasi indikatif. – berarti data tidak tersedia atau indikator tetap dibatasi karena sampel kecil. Porsi green jobs dihitung dari pekerja yang tergolong (tanpa TNI/Polri).</p>';
  }

  function komposisi(geo, th){
    var v = STATUS.map(function(s){ return nilai(baris(th, geo.level, geo.code, s[0]), 'weighted_workers'); });
    // Penyebut mencakup seluruh pekerja, termasuk kategori yang disembunyikan.
    var jumlah = nilai(baris(th, geo.level, geo.code, 'all'), 'weighted_workers');
    if(!jumlah) return '';
    var batang = '', kunci = '';
    STATUS.forEach(function(s, i){
      var p = v[i] == null ? null : v[i] / jumlah;
      if(p) batang += '<i style="width:' + (100 * p).toFixed(2) + '%;background:' + s[2] + '" title="' + s[1] + ': ' + pct.format(p) + '"></i>';
      kunci += '<li><span class="rw-kotak" style="background:' + s[2] + '"></span>' + s[1] + '<b>' + (p == null ? '–' : pct.format(p)) + '</b></li>';
    });
    return '<h3 class="rw-judul">Status pekerjaan ' + th + '</h3><div class="rw-batang">' + batang + '</div><ul class="rw-kunci">' + kunci + '</ul><p class="rw-catatan">Persentase dari seluruh pekerja pada wilayah, sektor dan gender terpilih, termasuk TNI/Polri. Bagian yang disembunyikan tetap masuk penyebut; batang dapat berjumlah kurang dari 100%.</p>';
  }

  function daftarPeringkat(geo, th){
    if(geo.level === 'national') return '';
    var di = geo.level === 'district' ? ' kab/kota di ' + esc(namaProvinsi()) : ' provinsi';
    var UKUR = [
      ['Pekerja green jobs', function(t, l, k){ return nilai(baris(t, l, k, 'green'), 'weighted_workers'); }],
      ['Porsi green jobs', function(t, l, k){ return porsiGreen(t, l, k); }],
      ['Median upah bulanan', function(t, l, k){ return nilai(baris(t, l, k, 'all'), 'median_monthly_wage'); }],
      ['Pekerja formal', function(t, l, k){ return nilai(baris(t, l, k, 'all'), 'formal_share'); }]
    ];
    var isi = UKUR.map(function(u){
      var p = peringkat(geo, th, u[1]);
      return '<li>' + u[0] + '<b>' + (p ? 'ke-' + p.ke + ' dari ' + p.dari : '–') + '</b></li>';
    }).join('');
    return '<h3 class="rw-judul">Peringkat ' + th + '</h3><ul class="rw-daftar">' + isi + '</ul><p class="rw-catatan">Urutan dari terbesar, di antara' + di + ' yang angkanya tersedia.</p>';
  }

  function fasilitas(geo){
    var semua = (state.greenTrainingFacilities && state.greenTrainingFacilities.facilities) || [];
    var di = semua.filter(function(f){
      return geo.level === 'district' ? String(f.district_code) === String(geo.code)
           : geo.level === 'province' ? String(f.province_code) === String(geo.code) : true;
    });
    if(!di.length) return geo.level === 'national' ? '' :
      '<h3 class="rw-judul">Fasilitas pelatihan</h3><p class="rw-teks">Data fasilitas pelatihan baru tersedia untuk Jawa Barat.</p>';
    var green = di.filter(function(f){ return f.is_green; }), kelompok = {};
    green.forEach(function(f){ kelompok[f.facility_group_label] = (kelompok[f.facility_group_label] || 0) + 1; });
    var rinci = Object.keys(kelompok).sort(function(a, b){ return kelompok[b] - kelompok[a]; })
      .map(function(k){ return fmt.format(kelompok[k]) + ' ' + (k === k.toUpperCase() ? k : k.toLowerCase()); }).join(', ');
    var contoh = green.slice().sort(function(a, b){ return (b.programme_count || 0) - (a.programme_count || 0); }).slice(0, 5)
      .map(function(f){ return '<li>' + esc(f.institution_name) + '<span>' + esc(f.facility_group_label) + '</span></li>'; }).join('');
    return '<h3 class="rw-judul">Fasilitas pelatihan</h3><p class="rw-teks"><b>' + fmt.format(di.length) + '</b> fasilitas tercatat; <b>'
      + fmt.format(green.length) + '</b> punya program yang terkait green jobs' + (rinci ? ' (' + rinci + ')' : '') + '.</p>'
      + (contoh ? '<ul class="rw-fasilitas">' + contoh + '</ul>' : '')
      + '<button type="button" class="rw-tombol" data-rw="fasilitas">Lihat semua di tab Fasilitas</button>';
  }

  /* angka dari dashboard KOMITMEN lain (data/lapisan_lain.json.gz, dimuat peta-lapisan.js) */
  function dashboardLain(geo){
    var D = window.__lapisanLain;
    if(!D) return '';
    var kode;
    if(geo.level === 'district') kode = [String(geo.code)];
    else kode = state.adm2.features.filter(function(f){ return geo.level === 'national' || String(f.properties.province_code) === String(geo.code); })
      .map(function(f){ return String(f.properties.district_code); });
    var grup = {};
    D.lapisan.forEach(function(l){
      var th = l.tahun[l.tahun.length - 1], n = l.nilai[th] || {}, ada = false, jumlah = 0;
      kode.forEach(function(k){ if(n[k] != null){ ada = true; jumlah += n[k]; } });
      (grup[l.dashboard] = grup[l.dashboard] || {tautan:l.tautan, baris:[]}).baris.push('<li>' + esc(l.pendek) + ' ' + th + '<b>' + (ada ? ANGKA.format(jumlah) + ' ' + esc(l.satuan) : '–') + '</b></li>');
    });
    return '<h3 class="rw-judul">Dari dashboard KOMITMEN lain</h3>' + Object.keys(grup).map(function(g){
      return '<div class="rw-lain"><a href="' + grup[g].tautan + '">Dashboard ' + esc(g) + '</a><ul class="rw-daftar">' + grup[g].baris.join('') + '</ul></div>';
    }).join('') + '<p class="rw-catatan">Bisa juga ditampilkan sebagai lingkaran di peta: panel kiri, Lapisan dari dashboard lain.</p>';
  }

  function gambar(geo){
    var target = document.getElementById('cockpit-detail-content');
    if(!target) return;
    var th = state.year === 'delta' ? '2024' : String(state.year);
    target.innerHTML = '<div class="rw">' + kepala(geo, th) + kalimat(geo, th)
      + '<div class="rw-aksi"><button type="button" class="rw-tombol" data-rw="banding">Bandingkan</button>'
      + '<button type="button" class="rw-tombol" data-rw="profil">Profil pekerja</button></div>'
      + tabel(geo) + komposisi(geo, th) + daftarPeringkat(geo, th) + fasilitas(geo) + dashboardLain(geo) + '</div>';
  }

  function perbaruiAlamat(geo){
    if(!/^#peta/.test(location.hash)) return;
    var a = '#peta' + (state.province !== 'all' ? '/' + state.province : '') + (geo.level === 'district' ? '/' + geo.code : '');
    if(location.hash !== a) history.replaceState(null, '', a);
  }

  siap(function(){
    var asli = window.renderCockpitRegionDetail;
    window.renderCockpitRegionDetail = function(geo, m, levelLabel){
      try { gambar(geo); perbaruiAlamat(geo); }
      catch(e){ console.warn('Rincian wilayah gagal disusun', e); asli(geo, m, levelLabel); }
    };
    var wadah = document.getElementById('cockpit-detail-content');
    if(wadah) wadah.addEventListener('click', function(e){
      var t = e.target.closest('[data-rw]');
      if(!t) return;
      var aksi = t.dataset.rw;
      if(aksi === 'ke-provinsi') selectMapRegion('province', state.province);
      else if(aksi === 'ke-nasional'){ var p = document.getElementById('province-filter'); p.value = 'all'; p.dispatchEvent(new Event('change', {bubbles:true})); }
      else if(aksi === 'banding') activateCockpitPane('compare');
      else if(aksi === 'profil') activateCockpitPane('profile');
      else if(aksi === 'fasilitas') activateCockpitPane('facilities');
    });
    /* angka dashboard lain datang belakangan: gambar ulang rincian bila sudah ada */
    document.addEventListener('lapisan-lain-siap', function(){ gambar(activeGeo()); });
    gambar(activeGeo());
  });
})();
