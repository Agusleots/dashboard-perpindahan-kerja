/* Dipakai halaman awal, 7 Stream, dan Kalender: tombol tema dan alat bantu tampilan data komitmen.js. */
(function(){
  var akar = document.documentElement, tombol = document.getElementById('tombolTema');
  var BULAN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7z" fill="currentColor"/></svg>',
      MATAHARI = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  function gelap(){ return akar.getAttribute('data-theme') === 'dark'; }
  function tulis(){ tombol.innerHTML = gelap() ? MATAHARI + '<span>Tema terang</span>' : BULAN + '<span>Tema gelap</span>'; }
  if(tombol){
    tombol.onclick = function(){
      var baru = gelap() ? 'light' : 'dark';
      akar.setAttribute('data-theme', baru);
      try{ localStorage.setItem('tema-dashboard', baru); }catch(_){}
      tulis();
    };
    tulis();
  }
})();

var KOSONG = '<p class="kosong">Informasi masih belum tersedia.</p>';

var STATUS = {
  'belum-dimulai': { label: 'Belum dimulai', warna: 'var(--st-belum)' },
  'berjalan':      { label: 'Berjalan',      warna: 'var(--st-jalan)' },
  'tertunda':      { label: 'Tertunda',      warna: 'var(--st-tunda)' },
  'selesai':       { label: 'Selesai',       warna: 'var(--st-selesai)' }
};

var NAMA_BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}

// hanya http(s) atau alamat relatif; skema lain (mis. javascript:, data:) dibuang
function urlAman(u){
  u = String(u || '').trim();
  if(!u) return '#';
  return /^[a-z][a-z0-9+.-]*:/i.test(u) && !/^https?:/i.test(u) ? '#' : u;
}

function daftarTeks(arr){
  if(!arr || !arr.length) return KOSONG;
  return '<ul>' + arr.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
}

function daftarTautan(arr){
  if(!arr || !arr.length) return KOSONG;
  return '<ul>' + arr.map(function(t){
    // butir tanpa url (dokumen yang belum ditaruh di situs) tampil sebagai teks biasa
    if(!t.url) return '<li>' + esc(t.judul) + '</li>';
    var luar = /^https?:/i.test(t.url || '');
    return '<li><a href="' + esc(urlAman(t.url)) + '"' + (luar ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t.judul || t.url) + '</a></li>';
  }).join('') + '</ul>';
}

function namaStream(s){ return s && s.nama ? s.nama : 'Stream ' + s.no; }

function lencanaStatus(s){
  var st = STATUS[s.status];
  return '<span class="lencana" style="--warna:' + (st ? st.warna : 'var(--st-belum)') + '">' + (st ? st.label : 'Status belum diisi') + '</span>';
}

function batangProgres(s){
  var st = STATUS[s.status], ada = typeof s.progres === 'number';
  var p = ada ? Math.max(0, Math.min(100, s.progres)) : 0;
  return '<div class="batang" role="progressbar" aria-valuemin="0" aria-valuemax="100"' + (ada ? ' aria-valuenow="' + p + '"' : '') +
         ' style="--warna:' + (st ? st.warna : 'var(--st-belum)') + '"><span style="width:' + p + '%"></span></div>' +
         '<div class="kecil">' + (ada ? 'Progres ' + p + '%' : 'Progres belum diisi') + '</div>';
}

function tanggalPanjang(iso){
  var d = new Date(iso + 'T00:00:00');
  return isNaN(d) ? esc(iso) : d.getDate() + ' ' + NAMA_BULAN[d.getMonth()] + ' ' + d.getFullYear();
}
