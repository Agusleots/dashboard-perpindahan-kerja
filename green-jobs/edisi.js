/* Profil rilis dibaca sebelum modul dashboard; tidak memuat data statistik. */
(function(root){
  "use strict";
  const node=document.getElementById("green-jobs-edition");
  const profile=node?JSON.parse(node.textContent):{id:"pengembangan",years:[2022,2024],defaultYear:2024};
  profile.years=Object.freeze(profile.years.map(Number));
  root.GREEN_JOBS_EDITION=Object.freeze(profile);
})(globalThis);
