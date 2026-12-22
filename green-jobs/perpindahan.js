/* Halaman Perpindahan kerja. Data: data/perpindahan.json, dibuat kode/bangun.py.
   jabatan: [kode, nama, status, upah, sekolah, pekerja, sampel30, keluar, masuk, hijau, golongan]
   tujuan : [indeks, skor, bawah90, atas90, bukti(2 langsung, 1 golongan, 0 lemah), orang, beda_upah, beda_sekolah, aktivitas] */
(function(){
  var $ = function(id){ return document.getElementById(id); }, akar = document.documentElement;
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var angka = function(v, d){ return v.toLocaleString('id-ID', {minimumFractionDigits:d || 0, maximumFractionDigits:d || 0}); };
  var tanda = function(v, d){ return (v > 0 ? '+' : v < 0 ? '−' : '') + angka(Math.abs(v), d); };
  var rupiah = function(v){ return v == null ? 'sampel kecil' : 'Rp' + angka(v / 1e6, 1) + ' juta'; };
  var HIJAU = {green:'Hijau', potential:'Potensial hijau', non_green:'Non-hijau'};
  var BUKTI = ['Bukti lemah', 'Pola golongan jabatan', 'Terlihat langsung'];

  function tema(){ var g = akar.getAttribute('data-theme') === 'dark'; $('pp-tema').textContent = g ? 'Tema terang' : 'Tema gelap'; }
  $('pp-tema').onclick = function(){
    var b = akar.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; akar.setAttribute('data-theme', b);
    try{ localStorage.setItem('tema-dashboard', b); }catch(_){} tema();
  };
  tema();

  var nav = document.querySelector('.tab-hal'), aktif = nav.querySelector('.aktif');   // di HP tab aktif digulir ke tengah
  nav.scrollLeft = aktif.offsetLeft - nav.offsetLeft - (nav.clientWidth - aktif.offsetWidth) / 2;

  var D, M, asal = -1, semua = false, banding = false, urut = -1;

  /* tooltip: elemen dengan data-tip; ikut kursor atau fokus papan ketik */
  var tip = $('pp-tip');
  function taruh(x, y){ tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x + 14)) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, y + 14)) + 'px'; }
  document.addEventListener('mousemove', function(e){
    var t = e.target.closest && e.target.closest('[data-tip]');
    if(!t){ tip.hidden = true; return; }
    tip.innerHTML = t.getAttribute('data-tip'); tip.hidden = false; taruh(e.clientX, e.clientY);
  });
  document.addEventListener('focusin', function(e){
    var t = e.target.closest && e.target.closest('[data-tip]');
    if(!t || !e.target.matches(':focus-visible')){ tip.hidden = true; return; }
    var r = t.getBoundingClientRect(); tip.innerHTML = t.getAttribute('data-tip'); tip.hidden = false; taruh(r.left, r.bottom);
  });

  /* ------------------------------------------------ semua jabatan */
  function gambarSemua(){
    var hit = {}, P = D.peta, G = 26, letak = {};
    D.jabatan.forEach(function(j){ hit[j[2]] = (hit[j[2]] || 0) + 1; });
    P.titik.forEach(function(t){ letak[t[0]] = t; });
    var besar = P.titik.slice().sort(function(a, b){ return D.jabatan[b[0]][5] - D.jabatan[a[0]][5]; });
    /* label tetap: jabatan terbesar, dilewati bila menabrak label yang sudah ada */
    var kotak = [], label = {};
    besar.forEach(function(t){
      var n = pendek(D.jabatan[t[0]][1]), w = n.length * 6.1, x = Math.max(w / 2 - G, Math.min(P.lebar + G - w / 2, t[1])), k = [x - w / 2 - 4, t[2] - 27, x + w / 2 + 4, t[2] - 9];
      if(kotak.length < 22 && k[1] > -G && !kotak.some(function(q){ return k[0] < q[2] && k[2] > q[0] && k[1] < q[3] && k[3] > q[1]; }) &&
         !P.titik.some(function(q){ return q !== t && q[1] > k[0] - 6 && q[1] < k[2] + 6 && q[2] > k[1] - 6 && q[2] < k[3] + 6; })){ kotak.push(k); label[t[0]] = [x, n]; }
    });
    var svg = '<svg viewBox="' + [-G, -G, P.lebar + 2 * G, P.tinggi + 2 * G].join(' ') + '" role="group" aria-label="Jaringan ' + P.titik.length + ' jabatan yang perpindahannya terlihat langsung">' +
      P.sisi.map(function(s){ var a = letak[s[0]], b = letak[s[1]]; return '<line data-a="' + s[0] + '" data-b="' + s[1] + '" x1="' + a[1] + '" y1="' + a[2] + '" x2="' + b[1] + '" y2="' + b[2] + '" stroke-width="' + (1 + 1.4 * (s[2] - 1)).toFixed(1) + '"/>'; }).join('') +
      P.titik.map(function(t){
        var j = D.jabatan[t[0]], r = Math.max(4.5, Math.min(13, 3.4 + Math.sqrt(j[5]) / 190));
        return '<g class="n" tabindex="0" role="button" data-i="' + t[0] + '" aria-label="' + esc(j[0] + ' ' + j[1]) + '" data-tip="' + esc('<b>' + esc(j[1]) + '</b><br>KBJI ' + j[0] + ', ' + angka(j[5]) + ' pekerja<br>Klik untuk melihat tujuannya') + '"><circle class="bidik" cx="' + t[1] + '" cy="' + t[2] + '" r="14"/><circle cx="' + t[1] + '" cy="' + t[2] + '" r="' + r.toFixed(1) + '"/></g>'; }).join('') +
      Object.keys(label).map(function(i){ return '<text x="' + label[i][0] + '" y="' + (letak[i][2] - 15) + '" text-anchor="middle">' + esc(label[i][1]) + '</text>'; }).join('') + '</svg>';
    $('pp-tengah').innerHTML = '<h2>Perpindahan yang terlihat langsung</h2><p class="pp-kecil">Tiap titik satu jabatan, makin besar makin banyak pekerjanya. Garis menghubungkan jabatan yang orangnya lebih sering saling pindah daripada perkiraan acak, dengan sedikitnya 5 orang di sampel. Klik titik untuk melihat tujuannya.</p>' +
      '<div class="pp-jaring">' + svg + '</div>' +
      '<div class="pp-angka"><div><b>' + hit['ada bukti langsung'] + '</b><span>jabatan punya tujuan yang terlihat langsung</span></div><div><b>' + hit['hanya pola golongan'] + '</b><span>hanya didukung pola golongannya</span></div><div><b>' + hit['bukti lemah'] + '</b><span>buktinya lemah</span></div><div><b>' + hit['tidak ada data perpindahan'] + '</b><span>tidak punya data perpindahan</span></div></div>' +
      '<p class="pp-kaki">Sumber: Sakernas Agustus 2022, BPS; diolah penulis. Jabatan yang tidak tampil di gambar tetap bisa dicari di kolom Jabatan asal.</p>';
    $('pp-kanan').innerHTML = '<h3>Coba mulai dari sini</h3><div class="pp-contoh">' + ['8153', '5223', '9329', '6111', '8322', '4110'].filter(function(k){ return idx(k) >= 0; }).map(function(k){ return '<button type="button" class="pp-tombol" data-i="' + idx(k) + '">' + esc(pendek(D.jabatan[idx(k)][1])) + '</button>'; }).join('') + '</div>' +
      '<h3>Bedanya dengan Jaringan jabatan</h3><p><a href="setara/#jaringan">Jaringan jabatan</a> mencari jabatan yang kalimat tugasnya mirip. Laman ini mencari jabatan yang orangnya memang saling pindah.</p>' +
      '<h3>Seberapa bisa dipercaya?</h3><p>Pada data yang disisihkan untuk uji, sepuluh tujuan teratas versi ini dipilih 1,61 kali lebih sering daripada perkiraan acak. Versi kemiripan teks 1,46 kali. Pada data yang sengaja diacak, angkanya 1,06 sampai 1,09.</p>' +
      '<p>Bedanya nyata tapi kecil, dan pada data 2025 keduanya setara. <a href="#metode">Bandingkan 7 metode</a></p>';
    var s = $('pp-tengah').querySelector('svg');
    function sorot(i){
      s.classList.toggle('sorot', i != null);
      s.querySelectorAll('.dekat').forEach(function(x){ x.classList.remove('dekat'); });
      if(i == null) return;
      var d = {}; d[i] = 1;
      s.querySelectorAll('line').forEach(function(l){ if(l.dataset.a === i || l.dataset.b === i){ l.classList.add('dekat'); d[l.dataset.a] = d[l.dataset.b] = 1; } });
      s.querySelectorAll('g.n').forEach(function(n){ if(d[n.dataset.i]) n.classList.add('dekat'); });
    }
    s.addEventListener('mouseover', function(e){ var n = e.target.closest('g.n'); sorot(n ? n.dataset.i : null); });
    s.addEventListener('mouseleave', function(){ sorot(null); });
    s.addEventListener('focusin', function(e){ var n = e.target.closest('g.n'); if(n) sorot(n.dataset.i); });
    s.addEventListener('focusout', function(){ sorot(null); });
    s.addEventListener('keydown', function(e){ var n = e.target.closest('g.n'); if(n && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); pilih(+n.dataset.i); } });
  }
  function pendek(n){ n = n.replace(/ (dan|atau) Ybdi| YTDL| Ybdi/gi, ''); return n.length > 30 ? n.slice(0, 28).replace(/[ ,]+\S*$/, '') + '…' : n; }
  function idx(k){ for(var i = 0; i < D.jabatan.length; i++) if(D.jabatan[i][0] === k) return i; return -1; }

  /* ------------------------------------------------ satu jabatan */
  function lolos(){
    var b = +$('pp-bukti').value, h = $('pp-hijau').value, u = $('pp-upah').checked, s = $('pp-sekolah').checked;
    return D.tujuan[asal].filter(function(t){ return t[4] >= b && (!h || D.jabatan[t[0]][9] === h) && (!u || t[6] > 0) && (!s || (t[7] != null && t[7] <= 2)); });
  }
  function ket(t){
    return [t[6] == null ? 'beda upah tidak tersedia' : 'median upah ' + (Math.round(t[6] * 100) === 0 ? 'sama' : tanda(Math.round(t[6] * 100)) + '%'),
            t[7] == null ? null : 'sekolah ' + (Math.abs(t[7]) < .05 ? 'sama' : tanda(t[7], 1) + ' tahun'),
            t[5] === '0' ? 'belum ada yang pindah di sampel' : t[5].replace('-', '–') + ' orang pindah di sampel'].filter(Boolean).join(', ');
  }
  var pos = function(v){ return Math.max(0, Math.min(100, v * 25)); };   // sumbu 0 sampai 4
  function gambarSatu(){
    var j = D.jabatan[asal], T = lolos(), kuat = D.tujuan[asal].filter(function(t){ return t[4] > 0; }).length, tampil = semua ? T : T.slice(0, 10);
    var isi = '<h2>Dari ' + esc(j[1]) + '</h2><p class="pp-kecil">KBJI ' + j[0] + '. ' + (kuat ? kuat + ' tujuan didukung bukti kuat.' : '') + '</p>';
    if(j[2] === 'tidak ada data perpindahan') isi += '<div class="pp-pesan">Tidak ada orang di sampel yang jelas pindah dari atau ke jabatan ini' + (kuat ? ', jadi tujuan di bawah hanya mengikuti pola golongan jabatannya.' : '. Daftar kemiripan teks tugas di kolom keterangan bisa jadi petunjuk awal, tapi belum dicek dengan perpindahan nyata.') + '</div>';
    else if(!kuat) isi += '<div class="pp-pesan">Belum ada tujuan yang terbukti lebih sering dipilih daripada acak. Datanya terlalu sedikit untuk memberi saran.</div>';
    if(T.length){
      isi += '<ul class="pp-kunci" aria-label="Arti tanda">' + [2, 1, 0].filter(function(b){ return b >= +$('pp-bukti').value; }).map(function(b){ return '<li><i class="pp-titik b' + b + '"></i>' + BUKTI[b] + '</li>'; }).join('') + '<li>Garis: rentang 90%</li></ul>' +
        '<div class="pp-sumbu" aria-hidden="true"><div></div><div class="pp-rel"><span style="left:25%">1 = acak</span><span style="left:50%">2 kali</span><span style="left:75%">3 kali</span></div><div></div></div>' +
        tampil.map(function(t){
          var k = D.jabatan[t[0]];
          return '<div class="pp-baris' + (t[4] ? '' : ' lemah') + '"><div><button type="button" class="pp-nama" data-i="' + t[0] + '">' + esc(k[1]) + '</button><span class="pp-ket">' + ket(t) + (k[9] !== 'non_green' ? ', ' + HIJAU[k[9]].toLowerCase() : '') + '</span></div>' +
            '<div class="pp-rel" data-tip="' + esc('<b>' + esc(k[1]) + '</b><br>' + BUKTI[t[4]] + '<br>' + angka(t[1], 2) + ' kali perkiraan acak, rentang ' + angka(t[2], 2) + ' sampai ' + angka(t[3], 2) + (t[8] ? '<br>Aktivitas yang sama: ' + esc(t[8]) : '')) + '"><i class="pp-rentang" style="left:' + pos(t[2]) + '%;width:' + (pos(t[3]) - pos(t[2])) + '%"></i><i class="pp-titik b' + t[4] + '" style="left:' + pos(t[1]) + '%"></i></div>' +
            '<div class="pp-nilai" aria-label="' + angka(t[1], 2) + ' kali perkiraan acak">' + angka(t[1], 1) + '×</div></div>'; }).join('') +
        '<div class="pp-aksi">' + (T.length > 10 ? '<button type="button" class="pp-tombol" id="pp-lagi">' + (semua ? 'Tampilkan 10 teratas' : 'Tampilkan semua ' + T.length) + '</button>' : '') + '<button type="button" class="pp-tombol" id="pp-unduh">Unduh CSV</button></div>' +
        '<p class="pp-kaki">Skor 2 berarti orang saling pindah 2 kali lebih sering daripada perkiraan acak pada orang seprovinsi, sejenis kelamin, dan setingkat pendidikan. Selisih upah adalah beda median dua jabatan, bukan kenaikan yang akan diterima. Skor bukan peluang diterima kerja. Sumber: Sakernas Agustus 2022, BPS; diolah penulis.</p>';
    } else if(D.tujuan[asal].length) isi += '<div class="pp-pesan">' + (kuat ? 'Tidak ada tujuan yang cocok dengan pilihan saringan.' : 'Pilih “Tampilkan juga yang lemah” kalau tetap ingin melihat skornya.') + '</div>';
    $('pp-tengah').innerHTML = isi;
    var K = {}; D.tujuan[asal].forEach(function(t){ K[t[0]] = t[4]; });
    var ada = D.teks[asal].filter(function(x){ return K[x[0]] > 0; }).length;
    $('pp-kanan').innerHTML = '<h3>Tentang jabatan ini</h3><dl class="pp-fakta"><dt>Pekerja, 2022</dt><dd>' + angka(j[5]) + (j[6] ? '' : '*') + '</dd><dt>Median upah sebulan</dt><dd>' + rupiah(j[3]) + '</dd><dt>Rata-rata sekolah</dt><dd>' + (j[4] == null ? 'sampel kecil' : angka(j[4], 1) + ' tahun') + '</dd><dt>Status hijau</dt><dd>' + HIJAU[j[9]] + '</dd><dt>Pindah keluar, sampel</dt><dd>' + j[7].replace('-', '–') + ' orang</dd><dt>Pindah masuk, sampel</dt><dd>' + j[8].replace('-', '–') + ' orang</dd></dl>' + (j[6] ? '' : '<p>* Sampel di bawah 30, angka hanya gambaran.</p>') +
      '<h3>Menurut kemiripan teks tugas</h3><p>Sepuluh teratas dari Jaringan jabatan (Top 5%, menurut proporsi). ' + (D.teks[asal].length ? ada + ' dari ' + D.teks[asal].length + ' juga didukung bukti perpindahan yang kuat.' : 'Tidak ada pasangan untuk jabatan ini.') + '</p><ol>' +
      D.teks[asal].map(function(x){ return '<li><button type="button" data-i="' + x[0] + '">' + esc(D.jabatan[x[0]][1]) + '<small>' + (K[x[0]] > 0 ? '✓ didukung perpindahan' : 'belum terbukti dari perpindahan') + '</small></button></li>'; }).join('') + '</ol>';
    if($('pp-lagi')) $('pp-lagi').onclick = function(){ semua = !semua; gambarSatu(); };
    if($('pp-unduh')) $('pp-unduh').onclick = unduh;
  }
  function unduh(){
    var j = D.jabatan[asal], q = function(s){ return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    var b = [['kbji_asal', 'jabatan_asal', 'kbji_tujuan', 'jabatan_tujuan', 'skor', 'bawah90', 'atas90', 'bukti', 'orang_pindah_di_sampel', 'beda_median_upah', 'beda_tahun_sekolah', 'aktivitas_sama', 'status_hijau_tujuan']]
      .concat(lolos().map(function(t){ var k = D.jabatan[t[0]]; return [j[0], j[1], k[0], k[1], t[1], t[2], t[3], BUKTI[t[4]], "'" + t[5], t[6], t[7], t[8], HIJAU[k[9]]]; }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + b.map(function(r){ return r.map(q).join(','); }).join('\r\n')], {type:'text/csv'}));
    a.download = 'perpindahan_' + j[0] + '.csv'; a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ------------------------------------------------ bandingkan metode. Data: data/metode.json, dimuat saat tab dibuka
     M.atas[asal][metode] = indeks sepuluh tujuan teratas; tiga metode pertama memakai perpindahan, empat sisanya hanya isi tugas */
  var METODE = [
    ['Gabungan', 'Perpindahan nyata, dibantu kesamaan aktivitas. Ini yang dipakai di Hasil utama.', 'gabungan', 'Neffke dan Henning (2013), Mealy dkk. (2018)'],
    ['Perpindahan', 'Orangnya lebih sering saling pindah daripada perkiraan acak.', 'perpindahan', 'Neffke dan Henning (2013)'],
    ['Perpindahan + teks', 'Perpindahan nyata, dibantu kemiripan teks tugas.', 'perpindahan-teks', 'Neffke dan Henning (2013), Reimers dan Gurevych (2019)'],
    ['Kemiripan teks', 'Kalimat uraian tugasnya mirip menurut model bahasa. Ini yang dipakai di laman Jaringan jabatan.', 'teks', 'Reimers dan Gurevych (2019)'],
    ['Aktivitas sama', 'Kegiatan dan objek kerjanya sama. Aktivitas yang jarang diberi bobot lebih besar.', 'aktivitas', 'Mealy dkk. (2018)'],
    ['Jenis kegiatan', 'Porsi 28 jenis kegiatannya mirip.', 'kegiatan', 'Gathmann dan Schönberg (2010)'],
    ['Tipe tugas', 'Porsi lima tipe tugasnya mirip: rutin manual, rutin kognitif, nonrutin manual, nonrutin analitis, dan nonrutin interaktif.', 'tipe', 'Autor, Levy, dan Murnane (2003)']], ARUS = 3;
  function gambarBanding(){
    if(!M){
      $('pp-tengah').innerHTML = '<p>Memuat data…</p>'; $('pp-kanan').innerHTML = '';
      fetch('data/metode.json?v=3').then(function(r){ if(!r.ok) throw r.status; return r.json(); }).then(function(d){ M = d; if(banding) gambarBanding(); })
        .catch(function(e){ console.error(e); if(banding) $('pp-tengah').innerHTML = '<div class="pp-pesan">Data perbandingan gagal dimuat. Muat ulang halaman.</div>'; });
      return;
    }
    if(asal < 0){
      var pj = function(v){ return (v - .5) / .1 * 100; };
      $('pp-tengah').innerHTML = '<h2>Tujuh cara mengukur kedekatan jabatan</h2><p class="pp-kecil">Skor menunjukkan seberapa baik tiap metode menebak tujuan pindah orang yang datanya disisihkan. 0,5 berarti sama dengan menebak acak.</p>' +
        '<div class="pp-uji"><div class="pp-sumbu" aria-hidden="true"><div></div><div class="pp-rel"><span style="left:0;transform:none">0,50 = acak</span><span style="left:50%">0,55</span><span style="left:100%;transform:translateX(-100%)">0,60</span></div><div></div></div>' +
        METODE.map(function(m, i){ return [m, M.skor[i], i]; }).sort(function(a, b){ return b[1][0] - a[1][0]; }).map(function(x){ var u = x[1];
          return '<div class="pp-baris' + (x[2] ? '' : ' utama') + '"><div><b><a href="metode-perpindahan.html#' + x[0][2] + '">' + x[0][0] + '</a></b><span class="pp-ket">' + x[0][1] + '</span></div><div class="pp-rel"><i class="pp-rentang" style="left:' + pj(u[1]) + '%;width:' + (pj(u[2]) - pj(u[1])) + '%"></i><i class="pp-titik' + (x[2] ? ' b1' : '') + '" style="left:' + pj(u[0]) + '%"></i></div><div class="pp-nilai">' + angka(u[0], 3) + '</div></div>'; }).join('') + '</div>' +
        '<p class="pp-kaki">Garis: rentang 95%. Sumber: Sakernas Agustus 2022, BPS; diolah penulis.</p>';
      $('pp-kanan').innerHTML = '<h3>Bandingkan untuk satu jabatan</h3><p>Cari jabatan di kolom Jabatan asal, atau mulai dari sini.</p><div class="pp-contoh">' + ['8153', '5223', '9329', '6111', '8322', '4110'].filter(function(k){ return idx(k) >= 0; }).map(function(k){ return '<button type="button" class="pp-tombol" data-i="' + idx(k) + '">' + esc(pendek(D.jabatan[idx(k)][1])) + '</button>'; }).join('') + '</div>';
      return;
    }
    var j = D.jabatan[asal], A = M.atas[asal], B = {}, K = {};
    D.tujuan[asal].forEach(function(t){ K[t[0]] = t[4]; });
    A.forEach(function(a, m){ a.forEach(function(x, q){ var b = B[x] = B[x] || {i:x, r:[], arus:0, tugas:0, baik:99}; b.r[m] = q + 1; b[m < ARUS ? 'arus' : 'tugas']++; b.baik = Math.min(b.baik, q + 1); }); });
    var R = Object.keys(B).map(function(x){ return B[x]; }), kosong = !A[1].length, bagian;
    if(urut >= 0) bagian = [['Sepuluh teratas menurut ' + METODE[urut][0], R.filter(function(b){ return b.r[urut]; }).sort(function(a, b){ return a.r[urut] - b.r[urut]; })]];
    else {
      var s = function(a, b){ return b.arus + b.tugas - a.arus - a.tugas || a.baik - b.baik || a.i - b.i; };
      bagian = [['Dipilih kedua kelompok', R.filter(function(b){ return b.arus && b.tugas; }).sort(s)], ['Hanya dari perpindahan nyata', R.filter(function(b){ return !b.tugas; }).sort(s)], ['Hanya dari isi tugas', R.filter(function(b){ return !b.arus; }).sort(s)]];
    }
    var sisa = 0, badan = bagian.filter(function(g){ return g[1].length; }).map(function(g){
      var n = semua || urut >= 0 ? g[1].length : Math.min(g[1].length, 8); sisa += g[1].length - n;
      return '<tbody><tr class="pp-sub"><th colspan="8" scope="colgroup"><span>' + g[0] + ' (' + g[1].length + ' jabatan)</span></th></tr>' + g[1].slice(0, n).map(function(b){
        var k = D.jabatan[b.i], e = K[b.i] || 0, sel = '';
        for(var m = 0; m < METODE.length; m++) sel += '<td class="' + (m === ARUS ? 'pisah ' : '') + (b.r[m] ? b.r[m] <= 3 ? 'atas' : 'masuk' : '') + '">' + (b.r[m] ? '<span>' + b.r[m] + '</span>' : '<span aria-label="tidak masuk">·</span>') + '</td>';
        return '<tr><th scope="row"><i class="pp-titik b' + e + '" role="img" aria-label="' + BUKTI[e] + '"></i><button type="button" class="pp-nama" data-i="' + b.i + '">' + esc(k[1]) + '</button></th>' + sel + '</tr>'; }).join('') + '</tbody>'; }).join('');
    $('pp-tengah').innerHTML = '<h2>Dari ' + esc(j[1]) + '</h2><p class="pp-kecil">KBJI ' + j[0] + '. Angka di tabel adalah peringkat tujuan di tiap metode, dari 1 sampai 10. Titik kecil berarti tidak masuk sepuluh teratas. Klik nama metode untuk melihat daftarnya saja.</p>' +
      (kosong ? '<div class="pp-pesan">Tidak ada orang di sampel yang jelas pindah dari atau ke jabatan ini, jadi tiga metode yang memakai perpindahan dikosongkan.</div>' : '') +
      '<div class="pp-tabel" tabindex="0" role="region" aria-label="Tabel perbandingan metode"><table><thead><tr><td></td><th colspan="3" scope="colgroup">Memakai perpindahan nyata</th><th colspan="4" scope="colgroup" class="pisah">Hanya memakai isi tugas</th></tr><tr><th scope="col">Jabatan tujuan</th>' +
      METODE.map(function(m, i){ return '<th scope="col"' + (i === ARUS ? ' class="pisah"' : '') + '><button type="button" data-m="' + i + '" aria-pressed="' + (urut === i) + '" data-tip="' + esc('<b>' + m[0] + '</b><br>' + m[1] + '<br>Skor uji ' + angka(M.skor[i][0], 3)) + '">' + m[0] + '</button></th>'; }).join('') + '</tr></thead>' + badan + '</table></div>' +
      '<div class="pp-aksi">' + (urut >= 0 ? '<button type="button" class="pp-tombol" id="pp-semua-metode">Kembali ke semua metode</button>' : sisa || semua ? '<button type="button" class="pp-tombol" id="pp-lagi">' + (semua ? 'Ringkas lagi' : 'Tampilkan ' + sisa + ' jabatan lainnya') + '</button>' : '') + '</div>' +
      '<ul class="pp-kunci" aria-label="Bukti dari perpindahan nyata">' + [2, 1, 0].map(function(b){ return '<li><i class="pp-titik b' + b + '"></i>' + BUKTI[b] + '</li>'; }).join('') + '</ul>' +
      '<p class="pp-kaki">Tanda di depan nama menunjukkan kekuatan bukti dari perpindahan nyata menurut metode Gabungan. Masuk sepuluh teratas belum tentu terbukti. Tiga metode pertama memakai data perpindahan yang sama, jadi wajar kalau hasilnya mirip. Sumber: Sakernas Agustus 2022, BPS, dan KBJI 2014; diolah penulis.</p>';
    $('pp-kanan').innerHTML = '<h3>Arti tiap metode</h3><dl class="pp-arti">' + METODE.map(function(m, i){ return '<dt><a href="metode-perpindahan.html#' + m[2] + '">' + m[0] + '</a><span>' + angka(M.skor[i][0], 3) + '</span></dt><dd>' + m[1] + '<small>Dasar: ' + m[3] + '</small></dd>'; }).join('') + '</dl><p>Klik nama metode untuk membaca ide, cara hitung, dan artikel ilmiahnya. Angka di kanan adalah skor uji. 0,5 berarti sama dengan menebak acak. <a href="metode-perpindahan.html#uji">Lihat semua uji</a></p>';
    $('pp-tengah').querySelectorAll('[data-m]').forEach(function(b){ b.onclick = function(){ var m = +b.dataset.m; urut = urut === m ? -1 : m; gambarBanding(); $('pp-tengah').querySelector('[data-m="' + m + '"]').focus(); }; });
    if($('pp-lagi')) $('pp-lagi').onclick = function(){ semua = !semua; gambarBanding(); };
    if($('pp-semua-metode')) $('pp-semua-metode').onclick = function(){ urut = -1; gambarBanding(); };
  }

  /* ------------------------------------------------ kendali */
  function gambar(){
    tip.hidden = true; $('pp-semua').hidden = asal < 0; $('pp-saring').hidden = asal < 0 || banding;
    $('pp-tab-utama').setAttribute('aria-pressed', !banding); $('pp-tab-metode').setAttribute('aria-pressed', banding);
    if(banding) gambarBanding(); else if(asal < 0) gambarSemua(); else gambarSatu();
  }
  function alamat(i, b){ return (i < 0 ? '' : D.jabatan[i][0]) + (b ? (i < 0 ? '' : '/') + 'metode' : ''); }   // #8153, #8153/metode, atau #metode
  function pilih(i){ location.hash = alamat(i, banding); if(i >= 0) scrollTo(0, 0); }
  function pindahTab(b){ if(!D || b === banding) return; var h = alamat(asal, b); history.pushState(null, '', location.pathname + location.search + (h ? '#' + h : '')); dariAlamat(); }
  $('pp-tab-utama').onclick = function(){ pindahTab(false); }; $('pp-tab-metode').onclick = function(){ pindahTab(true); };
  function dariAlamat(){ var h = location.hash.slice(1); banding = /(^|\/)metode$/.test(h); asal = idx(h.split('/')[0]); semua = false; urut = -1; $('pp-cari').value = asal < 0 ? '' : D.jabatan[asal][0] + ' ' + D.jabatan[asal][1]; $('pp-cari-pesan').textContent = ''; gambar(); }
  document.addEventListener('click', function(e){ var t = e.target.closest && e.target.closest('[data-i]'); if(t) pilih(+t.dataset.i); });
  $('pp-semua').onclick = function(){ history.pushState(null, '', location.pathname + location.search + (banding ? '#metode' : '')); dariAlamat(); };
  ['pp-bukti', 'pp-hijau', 'pp-upah', 'pp-sekolah'].forEach(function(i){ $(i).addEventListener('change', function(){ if(asal >= 0) gambarSatu(); }); });
  function cari(paksa){
    var v = $('pp-cari').value.trim().toLowerCase(); if(!v) return;
    var i = D.jabatan.findIndex(function(j){ return v === j[0] || v === (j[0] + ' ' + j[1]).toLowerCase() || v === j[1].toLowerCase(); });
    if(i < 0 && paksa){ var c = D.jabatan.filter(function(j){ return (j[0] + ' ' + j[1]).toLowerCase().indexOf(v) >= 0; }); if(c.length === 1) i = D.jabatan.indexOf(c[0]); else $('pp-cari-pesan').textContent = c.length ? c.length + ' jabatan cocok. Pilih satu dari daftar.' : 'Tidak ada jabatan yang cocok.'; }
    if(i >= 0 && i !== asal) pilih(i);
  }
  $('pp-cari').addEventListener('input', function(){ $('pp-cari-pesan').textContent = ''; cari(false); });
  $('pp-cari').addEventListener('keydown', function(e){ if(e.key === 'Enter') cari(true); });
  $('pp-cari').addEventListener('focus', function(){ this.select(); });
  fetch('data/perpindahan.json?v=4').then(function(r){ if(!r.ok) throw r.status; return r.json(); }).then(function(d){
    D = d; $('pp-daftar').innerHTML = D.jabatan.map(function(j){ return '<option value="' + esc(j[0] + ' ' + j[1]) + '">'; }).join('');
    addEventListener('hashchange', dariAlamat); addEventListener('popstate', dariAlamat); dariAlamat();
  }).catch(function(e){ console.error(e); $('pp-tengah').innerHTML = '<div class="pp-pesan">Data gagal dimuat. Muat ulang halaman, dan pastikan dibuka lewat server, bukan langsung dari berkas.</div>'; });
})();
