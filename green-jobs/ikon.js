/* Ikon topik untuk halaman Green jobs (20 Okt 2026). IKON_TOPIK dan ikonTopik() disalin dari
   peta-dashboard/dashboard-stranded-assets-owid/templat/kode-0b-ikon.js supaya ikonnya persis sama dengan dashboard
   penurunan tanah; ikon "pelatihan" adalah tambahan. Judul bertanda data-ikon="nama" mendapat ikonnya otomatis. */
var IKON_TOPIK = {
  /* topi wisuda: pendidikan dan pelatihan (tambahan Green jobs, 20 Okt 2026) */
  pelatihan: '<path d="M20 8.5 3.5 16 20 23.5 36.5 16z"/><path d="M10.5 20.2v6.3c2.6 2.5 5.8 3.8 9.5 3.8s6.9-1.3 9.5-3.8v-6.3L20 24.6z"/>'
    + '<path d="M33.2 17.6v9.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="33.2" cy="28.2" r="2"/>',
  /* rumah yang terbenam ke tanah, panah turun */
  turun: '<path d="M20 6.5 31.5 16h-23z"/><path d="M12 16h16v6.5H12z"/><rect x="6.5" y="23" width="27" height="3.2" rx="1.2"/>'
    + '<path d="M20 28.5v6M16.3 31.3 20 35l3.7-3.7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  /* dua orang */
  penduduk: '<circle cx="15" cy="12.5" r="4.6"/><path d="M5.5 32c0-6.3 4.2-10.5 9.5-10.5s9.5 4.2 9.5 10.5z"/>'
    + '<circle cx="27.5" cy="14.5" r="3.7"/><path d="M23.4 22.6c1.2-.8 2.6-1.2 4.1-1.2 4.2 0 7 3.4 7 8.3V32h-7.6c0-3.9-1.2-7.1-3.5-9.4z"/>',
  /* rumah dengan air pasang */
  banjir: '<path d="M20 5.5 29.5 13H10.5z"/><path d="M13 13h14v8H13z"/>'
    + '<path d="M6.5 26.5c2.2-2 4.5-2 6.7 0s4.5 2 6.8 0 4.5-2 6.7 0 4.5 2 6.8 0M6.5 33c2.2-2 4.5-2 6.7 0s4.5 2 6.8 0 4.5-2 6.7 0 4.5 2 6.8 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  /* petir */
  listrik: '<path d="M23.5 4.5 9.5 22.5h8.6l-2.6 13 15-19h-8.7z"/>',
  /* pohon sawit dengan tandan buah */
  sawit: '<path d="M18.7 18.5h3.4l1.6 16.5h-6.6z"/>'
    + '<path d="M20.4 17.5C17 11.5 11 10.5 5.5 13.5c5.2-.4 9.4 1 12.6 4.6M20.4 17.5c3.4-6 9.4-7 14.9-4-5.2-.4-9.4 1-12.6 4.6M20.4 17.5c-1-6-5-10-10.4-10.6 4.2 2 6.8 5.6 7.8 10.6M20.4 17.5c1-6 5-10 10.4-10.6-4.2 2-6.8 5.6-7.8 10.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<circle cx="17.2" cy="21" r="1.9"/><circle cx="23.6" cy="21" r="1.9"/>',
  /* bulan sabit dan titik lampu */
  malam: '<path d="M25.5 7a13 13 0 1 0 8 21.5A10.8 10.8 0 0 1 25.5 7z"/><circle cx="30" cy="9" r="1.6"/><circle cx="34" cy="15" r="1.2"/>',
  /* daun */
  lahan: '<path d="M32 7.5C17.5 7.5 8.5 14.5 8.5 25c0 2.1.4 4 1.1 5.6C12 22.5 18.5 17 25.5 13.8c-6.3 4.2-11.4 9.6-13.3 18 1.6.7 3.4 1 5.2 1C27.8 32.8 32 22.5 32 7.5z"/>',
  /* diagram batang */
  data: '<rect x="8" y="21" width="6.2" height="12" rx="1"/><rect x="16.9" y="13" width="6.2" height="20" rx="1"/><rect x="25.8" y="7" width="6.2" height="26" rx="1"/>',
  /* tanda keterangan */
  catatan: '<path fill-rule="evenodd" d="M20 5.5a14.5 14.5 0 1 1 0 29 14.5 14.5 0 0 1 0-29zM18.1 17.2h3.8v11.6h-3.8zM20 10.6a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z"/>',
  /* citra: bingkai foto dengan gunung dan matahari */
  citra: '<path fill-rule="evenodd" d="M6 9.5A2.5 2.5 0 0 1 8.5 7h23A2.5 2.5 0 0 1 34 9.5v21a2.5 2.5 0 0 1-2.5 2.5h-23A2.5 2.5 0 0 1 6 30.5zm3.4.9v19.2h21.2V10.4z"/>'
    + '<path d="M11.5 28l6.3-9 4.5 6 3-3.6 4.2 6.6z"/><circle cx="25.5" cy="14.5" r="2.6"/>'
};
function ikonTopik(nama, kelas){
  var isi = IKON_TOPIK[nama];
  if(!isi) return '';
  return '<span class="ikon-topik' + (kelas ? ' ' + kelas : '') + '" aria-hidden="true"><svg viewBox="0 0 40 40" fill="currentColor">' + isi + '</svg></span>';
}
[].forEach.call(document.querySelectorAll('[data-ikon]'), function(h){
  h.insertAdjacentHTML('afterbegin', ikonTopik(h.dataset.ikon));
  h.classList.add('berikon');
});
