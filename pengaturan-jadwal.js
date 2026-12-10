/**
 * pages/pengaturan-jadwal.js
 * Logika halaman Pengaturan Jadwal Absensi (pages/pengaturan-jadwal.html).
 */
function muatFormJadwal() {
  document.getElementById("setting-jam-masuk").value =
    jadwalSekolah.masuk;
  document.getElementById("setting-batas-telat").value =
    jadwalSekolah.batasTelat;
  document.getElementById("setting-jam-istirahat").value =
    jadwalSekolah.istirahat;
  document.getElementById("setting-jam-pulang").value =
    jadwalSekolah.pulang;
}

function simpanJadwalSekolah() {
  jadwalSekolah.masuk =
    document.getElementById("setting-jam-masuk").value || "07:00";
  jadwalSekolah.batasTelat =
    document.getElementById("setting-batas-telat").value || "07:15";
  jadwalSekolah.istirahat =
    document.getElementById("setting-jam-istirahat").value || "10:00";
  jadwalSekolah.pulang =
    document.getElementById("setting-jam-pulang").value || "15:00";

  localStorage.setItem(
    "edisiplin_jadwal_v1",
    JSON.stringify(jadwalSekolah),
  );
  tampilkanToast(
    "success",
    "Jadwal Disimpan",
    "Pengaturan waktu absensi berhasil diperbarui.",
  );
  putarSuara("sukses");
}
