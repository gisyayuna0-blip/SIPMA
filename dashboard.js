/**
 * pages/dashboard.js
 * Logika halaman Beranda (pages/dashboard.html).
 */
function updateDashboard() {
  const total = masterSiswa.length;
  let hadir = 0,
    telat = 0,
    absen = 0,
    belumDihukum = 0;

  masterSiswa.forEach((s) => {
    const rec = logAbsensi[s.nis];
    const st = rec?.status;
    if (st === "Hadir") hadir++;
    else if (st === "Terlambat") {
      telat++;
      if (!rec.sanksiSelesai) belumDihukum++;
    } else if (["Sakit", "Izin", "Alpa"].includes(st)) absen++;
  });

  document.getElementById("stat-total").innerText = total;
  document.getElementById("stat-hadir").innerText = hadir;
  document.getElementById("stat-telat").innerText = telat;
  document.getElementById("stat-absen").innerText = absen;

  // Perbarui badge antrean sanksi di kartu beranda, sidebar, & bottom nav
  const cardBadge = document.getElementById("card-badge-belum-dihukum");
  const sideBadge = document.getElementById("side-badge-sanksi");
  const navBadge = document.getElementById("nav-badge-sanksi");

  if (belumDihukum > 0) {
    if (cardBadge) {
      cardBadge.innerText = `${belumDihukum} Menunggu`;
      cardBadge.classList.remove("hidden");
    }
    if (sideBadge) {
      sideBadge.innerText = belumDihukum;
      sideBadge.classList.remove("hidden");
    }
    if (navBadge) {
      navBadge.innerText = belumDihukum;
      navBadge.classList.remove("hidden");
    }
  } else {
    if (cardBadge) cardBadge.classList.add("hidden");
    if (sideBadge) sideBadge.classList.add("hidden");
    if (navBadge) navBadge.classList.add("hidden");
  }
}
