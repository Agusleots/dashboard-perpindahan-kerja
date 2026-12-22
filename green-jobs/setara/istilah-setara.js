/* ==========================================================================
   PENJELASAN ISTILAH DASHBOARD SETARA (20 Okt 2026), meniru dashboard penurunan tanah dan halaman Green jobs.
   Dipasang green-jobs/siapkan_setara.py sesudah tampilan-owid.js. Tidak mengubah angka atau kode Tila.

   Tanda tanya kecil (abu-abu = arti istilah, kuning = catatan data) dan istilah bergaris bawah membuka kotak ringkas:
   jenis, judul, isi singkat, dan "Baca lebih lanjut" ke tab Dokumentasi SETARA (#dokumentasi) atau ke halaman
   Tentang data Green jobs (../#tentang:<bagian>). Isi istilah green jobs sama dengan ../istilah.js; sisanya diringkas
   dari tab Dokumentasi SETARA (renderDocumentation di app.js).

   PASANG = daftar tempat: selector elemen, nama istilah, dan cara (tanya = tanda tanya di akhir elemen; bungkus = kata
   di dalam elemen dijadikan istilah bergaris bawah). Dipasang lagi bila kode Tila menulis ulang elemennya
   (MutationObserver, ditunda 300 ms); elemen yang sudah dipasang ditandai data-istilah.
   ========================================================================== */
(function(){
  var DOK = '#dokumentasi', TENTANG = '../#tentang:';
  var ISTILAH = {
    'green': {judul:'Green jobs', isi:'<p>Pekerja digolongkan menurut jabatan utamanya (KBJI 4 digit) dengan klasifikasi green jobs Bappenas. Yang digolongkan jabatannya, bukan perusahaan atau sektornya.</p><p>Green, potential green, dan non-green berjumlah 100% dari pekerja yang tergolongkan.</p>', lanjut:TENTANG + 'd-status'},
    'potential': {judul:'Potential green jobs', isi:'<p>Jabatan yang menurut klasifikasi Bappenas bisa menjadi hijau bila tugasnya bergeser, misalnya karena teknologi atau aturan baru.</p>', lanjut:TENTANG + 'd-status'},
    'tni': {judul:'Tidak terklasifikasi (TNI/Polri)', isi:'<p>Anggota TNI/Polri tetap masuk jumlah pekerja, tetapi tidak digolongkan green atau non-green dan tidak masuk pembagi komposisi status.</p>', lanjut:TENTANG + 'd-status'},
    'kbji': {judul:'KBJI 4 digit', isi:'<p>Klasifikasi Baku Jabatan Indonesia dari BPS. Empat digit cukup rinci untuk membedakan, misalnya, montir kendaraan dari operator pembangkit. Status green ditentukan dari kode ini dan pendekatan tugas.</p>', lanjut:DOK},
    'kbli': {judul:'KBLI 2 digit', isi:'<p>Klasifikasi Baku Lapangan Usaha Indonesia: jenis usaha tempat pekerja bekerja. Dua digit adalah golongan pokok, misalnya 05 (pertambangan batu bara).</p><p>Saringan Sektor memakai 17 kategori lapangan usaha yang lebih kasar.</p>', lanjut:DOK},
    'sektor': {judul:'Sektor (17 kategori)', isi:'<p>Kategori lapangan usaha pekerjaan utama di Sakernas (variabel r14akatego), dari pertanian sampai aktivitas jasa lainnya.</p>', lanjut:DOK},
    'berbobot': {judul:'Estimasi berbobot', isi:'<p>Setiap responden Sakernas mewakili sejumlah penduduk menurut bobotnya. Jumlah pekerja adalah jumlah bobot itu, jadi perkiraan populasi, bukan hitungan seluruh pekerja.</p>', lanjut:DOK},
    'sampel': {judul:'Observasi sampel (n)', isi:'<p>Jumlah responden Sakernas yang menjadi dasar angka. Keandalan: n 100 atau lebih kuat, 50–99 moderat, 30–49 hati-hati.</p>', lanjut:DOK},
    'sampel30': {jenis:'beda', judul:'Sampel kurang dari 30 orang', isi:'<p>Total pekerja berbobot dari 1–29 responden ditampilkan dengan label <b>Sampel &lt;30 · indikatif</b>. Angka ini merupakan estimasi populasi dengan sampel kecil dan perlu dibaca hati-hati. Upah, proporsi, profil jabatan, dan matriks upah tetap mengikuti pembatasan sampel sebelumnya.</p>', lanjut:DOK},
    'upah': {judul:'Median upah bulanan', isi:'<p>Upah atau gaji bersih sebulan dari pekerjaan utama, diambil nilai yang di tengah (<i>median</i>) di antara pekerja yang menerima upah. Median kab/kota tidak bisa dijumlah atau dirata-ratakan menjadi angka provinsi.</p>', lanjut:TENTANG + 'd-upah'},
    'formal': {judul:'Pekerja formal', isi:'<p>Pekerja berstatus berusaha dibantu buruh tetap atau buruh/karyawan/pegawai, menurut definisi BPS. Sisanya (berusaha sendiri, pekerja bebas, pekerja keluarga) disebut informal.</p>', lanjut:DOK},
    'pelatihan': {judul:'Pelatihan bersertifikat (1 tahun)', isi:'<p>Persen pekerja yang mengikuti pelatihan bersertifikat dalam setahun terakhir, menurut jawaban responden Sakernas.</p>', lanjut:DOK},
    'fulltime': {judul:'Pekerja full-time', isi:'<p>Persentase pekerja dengan jam aktual seluruh pekerjaan sedikitnya 35 jam seminggu, di antara pekerja dengan data jam valid. Jangan menyamakan langsung dengan angka pekerja penuh BPS tanpa mencocokkan perlakuan sementara tidak bekerja.</p>', lanjut:DOK},
    'selisih': {judul:'Selisih 2024–2022', isi:'<p>Perubahan absolut: angka 2024 dikurangi angka 2022. Untuk indikator persen, selisihnya dalam poin persentase (60% ke 63% = naik 3 poin).</p>', lanjut:DOK},
    'terpapar': {judul:'Terpapar', isi:'<p>Saat ini bekerja di pertambangan. Bukan prediksi bahwa pekerjanya pasti kehilangan pekerjaan karena transisi energi.</p>', lanjut:DOK},
    'fasilitas': {judul:'Fasilitas pelatihan Green', isi:'<p>Mitra pelatihan Kemnaker (Skillhub), SMK, dan perguruan tinggi negeri di Jawa Barat. Disebut Green hanya bila paling sedikit satu programnya cocok langsung dan tervalidasi dengan jabatan Green; status ini tentang keberadaan program, bukan seluruh kurikulum.</p>', lanjut:TENTANG + 'd-fasilitas'},
    'batas34': {jenis:'beda', judul:'Papua memakai batas lama', isi:'<p>Data 2024 dari empat provinsi baru Papua dikembalikan ke provinsi induk lama (Papua dan Papua Barat), supaya peta 2022 bisa dibandingkan. Semua 514 kab/kota tetap terpisah.</p><p>Karena itu Jelajahi wilayah belum menampilkan green jobs untuk keenam provinsi Papua sekarang.</p>', lanjut:DOK},
    'insentif': {judul:'Insentif upah (premium upah)', isi:'<p>Median upah wilayah tujuan dikurangi median upah kelompok asal. Nilai positif berarti upah di tujuan lebih tinggi.</p><p>Ini sinyal awal, bukan prediksi perpindahan: lowongan, biaya hidup, keterampilan, dan kesediaan pindah belum diukur.</p>', lanjut:DOK},
    'kelompok36': {judul:'Kelompok wilayah asal', isi:'<p>Matriks memakai 34 provinsi harmonisasi 2022. Provinsi asal yang dipilih dipecah menjadi Hijau, Potensial hijau, dan Non-hijau; provinsi lain memakai seluruh pekerja. Ukurannya tetap 36 kelompok.</p>', lanjut:DOK},
    'basis-lokal': {judul:'Basis lokal kuat atau lemah', isi:'<p>Sinyal dari stok pekerja dan kedekatan tugas antarjabatan di satu wilayah, bukan ukuran kecukupan terhadap kebutuhan perusahaan.</p>', lanjut:DOK},
    'jaringan': {judul:'Jaringan jabatan (Occupation Network)', isi:'<p>Peta kemiripan tugas antarjabatan KBJI: makin dekat dua jabatan, makin mudah pekerja berpindah di antaranya. Datanya bukan dari sampel Sakernas.</p>', lanjut:DOK}
  };

  /* selector, istilah, cara ('tanya' atau 'bungkus'), kata yang dibungkus */
  var PASANG = [
    ['.kpi-grid .kpi:nth-child(1) > span', 'berbobot', 'tanya'],
    ['.kpi-grid .kpi:nth-child(2) > span', 'upah', 'tanya'],
    ['.kpi-grid .kpi:nth-child(3) > span', 'formal', 'tanya'],
    ['.kpi-grid .kpi:nth-child(4) > span', 'pelatihan', 'tanya'],
    ['.kpi-grid .kpi:nth-child(5) > span', 'sampel', 'tanya'],
    ['.boundary-source', 'batas34', 'tanya'],
    ['.diagnostic-heading span', 'kbji', 'tanya', 'KBJI 4 digit'],
    ['.diagnostic-heading span', 'kbli', 'tanya', 'KBLI 2 digit'],
    ['.method-note', 'terpapar', 'bungkus', 'Terpapar'],
    ['.method-note', 'kbji', 'bungkus', 'KBJI 4 digit'],
    ['.method-note', 'tni', 'bungkus', 'Tidak terklasifikasi—TNI/Polri'],
    ['.method-note', 'selisih', 'bungkus', 'mode delta'],
    ['.method-note', 'sampel30', 'bungkus', 'sampel kurang dari 30'],
    ['.feasibility-header h2', 'insentif', 'tanya'],
    ['.feasibility-note', 'basis-lokal', 'bungkus', 'Basis lokal kuat/lemah'],
    ['.tim', 'sampel30', 'tanya']
  ];
  /* label kendali: label yang memuat select ber-id tertentu */
  var LABEL = [['scope-filter', 'sektor'], ['kbli-filter', 'kbli'], ['green-filter', 'green'], ['year-filter', 'selisih']];
  /* judul panel: h2 dengan teks tertentu */
  var JUDUL = [['Status pekerjaan hijau', 'green'], ['Ketergantungan pertambangan dan potential green job', 'potential'],
               ['Premium upah asal', 'insentif'], ['Kelompok wilayah asal', 'kelompok36']];

  function tombolTanya(id){
    var k = ISTILAH[id], b = document.createElement('button');
    b.type = 'button'; b.className = 'tanya' + (k.jenis === 'beda' ? ' beda' : ''); b.setAttribute('data-ket', id);
    b.setAttribute('aria-label', 'Keterangan: ' + k.judul.replace(/<[^>]+>/g, '')); b.textContent = '?';
    return b;
  }
  function tandai(el, id){ var a = (el.getAttribute('data-istilah') || '').split(' '); if(a.indexOf(id) >= 0) return false; a.push(id); el.setAttribute('data-istilah', a.join(' ').trim()); return true; }
  function bungkus(el, id, kata){
    var jalan = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    while((n = jalan.nextNode())){
      if(n.parentNode.closest('.istilah, .tanya, button, a, select, option')) continue;
      var i = n.nodeValue.indexOf(kata);
      if(i < 0) continue;
      var sisa = n.splitText(i); sisa.splitText(kata.length);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'istilah'; b.setAttribute('data-ket', id); b.textContent = kata;
      sisa.parentNode.replaceChild(b, sisa);
      return true;
    }
    return false;
  }
  function pasang(){
    PASANG.forEach(function(p){
      [].forEach.call(document.querySelectorAll(p[0]), function(el){
        if(p[3] && p[2] === 'tanya' && el.textContent.toLowerCase().indexOf(p[3].toLowerCase()) < 0) return;
        if(el.getAttribute('data-istilah') && el.getAttribute('data-istilah').split(' ').indexOf(p[1]) >= 0) return;
        if(p[2] === 'tanya'){ el.appendChild(tombolTanya(p[1])); tandai(el, p[1]); }
        else if(bungkus(el, p[1], p[3])) tandai(el, p[1]);
      });
    });
    /* label disusun bertumpuk (teks di atas pilihan), jadi teksnya dibungkus span supaya tanda tanya sebaris dengannya */
    LABEL.forEach(function(l){
      var s = document.getElementById(l[0]), lab = s && (s.closest('label') || (s.parentNode && s.parentNode.querySelector('label, .control-label, span')));
      if(!lab || !tandai(lab, l[1])) return;
      var teks = [].filter.call(lab.childNodes, function(n){ return n.nodeType === 3 && n.nodeValue.trim(); })[0];
      if(teks){
        var span = document.createElement('span');
        span.className = 'label-istilah';
        lab.replaceChild(span, teks); span.appendChild(teks); span.appendChild(tombolTanya(l[1]));
      } else lab.appendChild(tombolTanya(l[1]));
    });
    [].forEach.call(document.querySelectorAll('h2, h3'), function(h){
      JUDUL.forEach(function(j){
        if(h.textContent.indexOf(j[0]) === 0 && !h.querySelector('.tanya[data-ket="' + j[1] + '"]')) h.appendChild(tombolTanya(j[1]));
      });
    });
  }

  /* ---- kotak penjelasan ---- */
  var kotak = document.createElement('div'), pemicu = null;
  kotak.className = 'ket-kotak'; kotak.id = 'ketKotakSetara'; kotak.setAttribute('role', 'dialog'); kotak.hidden = true;
  document.body.appendChild(kotak);
  function tutup(){ kotak.hidden = true; pemicu = null; }
  function buka(t){
    var k = ISTILAH[t.getAttribute('data-ket')];
    if(!k) return;
    if(pemicu === t){ tutup(); return; }
    pemicu = t;
    kotak.className = 'ket-kotak' + (k.jenis === 'beda' ? ' beda' : '');
    kotak.innerHTML = '<button type="button" class="ket-tutup" aria-label="Tutup">&times;</button>'
      + '<div class="ket-jenis">' + (k.jenis === 'beda' ? 'Catatan data' : 'Penjelasan') + '</div>'
      + '<div class="ket-judul">' + k.judul + '</div>' + k.isi
      + (k.lanjut ? '<a class="ket-lanjut" href="' + k.lanjut + '">Baca lebih lanjut</a>' : '');
    kotak.hidden = false;
    var r = t.getBoundingClientRect(), w = kotak.offsetWidth, h = kotak.offsetHeight;
    var x = Math.max(8, Math.min(r.left, innerWidth - w - 8)), y = r.bottom + 6;
    if(y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    kotak.style.left = x + 'px'; kotak.style.top = y + 'px';
  }
  /* capture: tanda tanya di dalam label tidak ikut membuka pilihannya, dan klik tidak sampai ke kode Tila */
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('.tanya[data-ket], .istilah[data-ket]') : null;
    if(t && ISTILAH[t.getAttribute('data-ket')]){ e.preventDefault(); e.stopPropagation(); buka(t); return; }
    if(kotak.hidden) return;
    if(e.target.closest('.ket-tutup') || !e.target.closest('#ketKotakSetara') || e.target.closest('#ketKotakSetara a')) tutup();
  }, true);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') tutup(); });
  document.addEventListener('scroll', function(){ if(!kotak.hidden) tutup(); }, true);
  window.addEventListener('hashchange', tutup);

  pasang();
  var tunda = null;
  new MutationObserver(function(){ if(!tunda) tunda = setTimeout(function(){ tunda = null; pasang(); }, 300); })
    .observe(document.body, {childList: true, subtree: true});
})();
