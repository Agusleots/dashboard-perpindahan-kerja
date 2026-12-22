/* ==========================================================================
   PENJELASAN ISTILAH HALAMAN GREEN JOBS (20 Okt 2026), meniru dashboard penurunan tanah.
   <button class="istilah" data-ket="nama">teks</button> di index.html, atau istilah(nama, teks) di halaman.js, membuka
   kotak ringkas: jenis, judul, isi singkat, dan "Baca lebih lanjut" ke bagian halaman Tentang data
   (alamat #tentang:<id bagian>). Teksnya diringkas dari halaman Tentang data supaya artinya sama.
   ========================================================================== */
var ISTILAH = {
  'green': {judul:'Green jobs', isi:'<p>Pekerja digolongkan menurut jabatan utamanya (KBJI 4 digit) dengan klasifikasi green jobs Bappenas. Yang digolongkan jabatannya, bukan perusahaan atau sektornya.</p><p>Montir di pabrik semen dan montir di pembangkit surya bisa jatuh di golongan yang sama.</p>', lanjut:'tentang:d-status'},
  'potential': {judul:'Potential green jobs', isi:'<p>Jabatan yang menurut klasifikasi Bappenas bisa menjadi hijau bila tugasnya bergeser, misalnya karena teknologi atau aturan baru.</p>', lanjut:'tentang:d-status'},
  'kbji': {judul:'KBJI 4 digit', isi:'<p>Klasifikasi Baku Jabatan Indonesia dari BPS. Empat digit adalah tingkat yang cukup rinci untuk membedakan, misalnya, montir kendaraan dari operator pembangkit.</p>', lanjut:'tentang:d-status'},
  'bappenas': {judul:'Klasifikasi green jobs Bappenas', isi:'<p>Daftar jabatan yang digolongkan green, potential green, atau non-green oleh Bappenas, lalu dipadankan (<i>crosswalk</i>) ke kode KBJI 4 digit oleh tim SETARA.</p>', lanjut:'tentang:d-status'},
  'tergolong': {judul:'Pekerja yang tergolongkan', isi:'<p>Anggota TNI/Polri tetap masuk jumlah pekerja, tetapi tidak digolongkan dan tidak masuk pembagi, sehingga porsi green, potential green, dan non-green berjumlah 100%.</p>', lanjut:'tentang:d-status'},
  'sakernas': {judul:'Sakernas Agustus', isi:'<p>Survei Angkatan Kerja Nasional BPS, putaran Agustus. Jumlah pekerja adalah perkiraan berbobot dari sampel, bukan hitungan seluruh pekerja.</p>', lanjut:'tentang:d-sumber'},
  'setara': {judul:'SETARA Kanal 1', isi:'<p>Tim kajian ketenagakerjaan dalam program SETARA yang mengolah Sakernas dan data fasilitas pelatihan untuk dashboard ini.</p>', lanjut:'tentang:d-setara'},
  'sampel': {jenis:'beda', judul:'Sampel kurang dari 30 orang', isi:'<p>Angka yang dihitung dari kurang dari 30 orang sampel tidak ditampilkan, di dashboard maupun di berkas unduhan. Pada 2024 porsi green jobs hanya bisa ditampilkan untuk 14 dari 27 kab/kota di Jawa Barat.</p><p>Angka bertanda * berkategori hati-hati.</p>', lanjut:'tentang:d-sampel'},
  'upah': {judul:'Upah median', isi:'<p>Median tertimbang pendapatan bersih sebulan dari pekerjaan. Median kab/kota tidak bisa dijumlahkan atau dirata-ratakan untuk mendapat angka provinsi, dan upah 2022 belum dikoreksi inflasi.</p>', lanjut:'tentang:d-upah'},
  'fasilitas': {judul:'Fasilitas pelatihan', isi:'<p>Mitra pelatihan Kemnaker (Skillhub), SMK, dan perguruan tinggi (PDDikti), diambil September 2026. Disebut Green bila punya paling sedikit satu program yang cocok dengan jabatan green jobs.</p>', lanjut:'tentang:d-fasilitas'},
  'korelasi': {judul:'Korelasi peringkat', isi:'<p>Seberapa searah urutan kab/kota pada dua ukuran: 1 = urutannya sama persis, 0 = tidak ada pola, −1 = berlawanan. Tidak menunjukkan sebab-akibat.</p>', lanjut:''}
};
function istilah(id, teks){ return ISTILAH[id] ? '<button type="button" class="istilah" data-ket="' + id + '">' + teks + '</button>' : teks; }
(function(){
  var kotak = document.createElement('div'), pemicu = null;
  kotak.className = 'ket-kotak'; kotak.id = 'ketKotak'; kotak.setAttribute('role', 'dialog'); kotak.hidden = true;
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
      + (k.lanjut ? '<a class="ket-lanjut" href="#' + k.lanjut + '">Baca lebih lanjut</a>' : '');
    kotak.hidden = false;
    var r = t.getBoundingClientRect(), w = kotak.offsetWidth, h = kotak.offsetHeight;
    var x = Math.max(8, Math.min(r.left, innerWidth - w - 8)), y = r.bottom + 6;
    if(y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    kotak.style.left = (x + scrollX) + 'px'; kotak.style.top = (y + scrollY) + 'px';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('.istilah[data-ket]') : null;
    if(t){ e.preventDefault(); e.stopPropagation(); buka(t); return; }
    if(kotak.hidden) return;
    if(e.target.closest('.ket-tutup') || !e.target.closest('#ketKotak') || e.target.closest('#ketKotak a')) tutup();
  }, true);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') tutup(); });
  window.addEventListener('hashchange', tutup);
})();
