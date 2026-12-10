/**
 * pages/rekap-laporan.js
 * Logika halaman Rekap & Laporan (pages/rekap-laporan.html).
 */
function renderRekap() {
  const filterKelas = document.getElementById("filter-rekap-kelas").value;
  const filterStatus = document.getElementById(
    "filter-rekap-status",
  ).value;
  const container = document.getElementById("rekap-grouped-container");

  const daftarKelasUnik = [...new Set(masterSiswa.map((s) => s.kelas))];
  const targetKelas =
    filterKelas === "SEMUA" ? daftarKelasUnik : [filterKelas];

  const potongan = [];

  targetKelas.forEach((namaKelas) => {
    const semuaSiswaKelas = masterSiswa.filter(
      (s) => s.kelas === namaKelas,
    );
    if (semuaSiswaKelas.length === 0) return;

    let hadir = 0,
      telat = 0,
      sia = 0,
      belum = 0;
    semuaSiswaKelas.forEach((s) => {
      const st = logAbsensi[s.nis]?.status || "Belum Dicek";
      if (st === "Hadir") hadir++;
      else if (st === "Terlambat") telat++;
      else if (["Sakit", "Izin", "Alpa"].includes(st)) sia++;
      else belum++;
    });

    const siswaTampil = semuaSiswaKelas.filter((s) => {
      const st = logAbsensi[s.nis]?.status || "Belum Dicek";
      if (filterStatus === "SEMUA") return true;
      if (filterStatus === "SIA")
        return ["Sakit", "Izin", "Alpa"].includes(st);
      return st === filterStatus;
    });

    const barisSiswaHTML =
      siswaTampil.length === 0
        ? `<p class="text-xs text-slate-400 text-center py-4">Tidak ada siswa pada filter status ini.</p>`
        : siswaTampil
            .map((s) => {
              const record = logAbsensi[s.nis] || {
                status: "Belum Dicek",
                jamGerbang: "-",
                keterangan: "",
              };
              let badgeClass = "bg-slate-100 text-slate-600";
              if (record.status === "Hadir")
                badgeClass = "bg-emerald-100 text-emerald-700";
              else if (record.status === "Terlambat")
                badgeClass = "bg-amber-100 text-amber-700";
              else if (["Sakit", "Izin", "Alpa"].includes(record.status))
                badgeClass = "bg-rose-100 text-rose-700";

              const statusSanksiBadge =
                record.status === "Terlambat"
                  ? record.sanksiSelesai
                    ? `<span class="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded"><i class="fa-solid fa-check mr-1"></i>Sanksi Selesai</span>`
                    : `<span class="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded"><i class="fa-solid fa-gavel mr-1"></i>Belum Dihukum</span>`
                  : "";

              return `
                      <div class="py-3 flex items-center justify-between gap-2">
                          <div>
                              <p class="text-sm font-bold text-slate-800">${esc(s.nama)}</p>
                              <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                                  <span class="text-[11px] text-slate-500">NIS: ${s.nis}</span>
                                  ${record.jamGerbang !== "-" ? `<span class="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded"><i class="fa-solid fa-clock mr-1"></i>Gerbang: ${record.jamGerbang}</span>` : ""}
                                  ${statusSanksiBadge}
                                  ${record.keterangan ? `<span class="text-[10px] font-semibold text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded"><i class="fa-solid fa-note-sticky mr-1"></i>${esc(record.keterangan)}</span>` : ""}
                              </div>
                          </div>
                          <span class="text-xs font-bold px-3 py-1 rounded-xl shrink-0 ${badgeClass}">${record.status}</span>
                      </div>
                  `;
            })
            .join("");

    potongan.push(`
              <div class="kartu-kelas bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
                  <div class="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                      <div>
                          <h3 class="text-sm font-extrabold text-slate-800">Kelas ${esc(namaKelas)}</h3>
                          <div class="flex flex-wrap items-center gap-x-2 mt-1 text-[10px] font-bold whitespace-nowrap">
                              <span class="text-emerald-600">Hadir: ${hadir}</span> •
                              <span class="text-amber-600">Telat: ${telat}</span> •
                              <span class="text-rose-600">S/I/A: ${sia}</span> •
                              <span class="text-slate-400">Belum: ${belum}</span>
                          </div>
                      </div>
                      <button data-kelas="${esc(namaKelas)}" onclick="downloadCSV(this.dataset.kelas)" class="text-[11px] font-bold bg-white hover:bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-1.5 rounded-xl shadow-xs transition shrink-0">
                          <i class="fa-solid fa-download mr-1"></i>CSV Kelas
                      </button>
                  </div>
                  <div class="px-4 divide-y divide-slate-100">
                      ${barisSiswaHTML}
                  </div>
              </div>
          `);
  });
  container.innerHTML = potongan.join("");
}

function downloadCSV(kelasFilter = "SEMUA") {
  const daftarKelasUnik = [...new Set(masterSiswa.map((s) => s.kelas))];
  const targetKelas =
    kelasFilter === "SEMUA" ? daftarKelasUnik : [kelasFilter];
  let csvContent = "";

  targetKelas.forEach((namaKelas, index) => {
    const siswaKelas = masterSiswa.filter((s) => s.kelas === namaKelas);
    let hadir = 0,
      telat = 0,
      sia = 0,
      belum = 0;

    siswaKelas.forEach((s) => {
      const st = logAbsensi[s.nis]?.status || "Belum Dicek";
      if (st === "Hadir") hadir++;
      else if (st === "Terlambat") telat++;
      else if (["Sakit", "Izin", "Alpa"].includes(st)) sia++;
      else belum++;
    });

    csvContent += `=== KELAS: ${namaKelas} ===\n`;
    csvContent += `Ringkasan:,Hadir: ${hadir},Terlambat: ${telat},S/I/A: ${sia},Belum Dicek: ${belum}\n`;
    csvContent += `No,NIS,Nama Siswa,Kelas,Status Kedisiplinan,Jam Keterlambatan Gerbang,Status Sanksi,Keterangan / Atribut\n`;

    siswaKelas.forEach((s, idx) => {
      const record = logAbsensi[s.nis] || {
        status: "Belum Dicek",
        jamGerbang: "-",
        keterangan: "",
        sanksiSelesai: false,
      };
      const statusSanksiCsv =
        record.status === "Terlambat"
          ? record.sanksiSelesai
            ? "Sudah Dihukum"
            : "Belum Dihukum"
          : "-";
      const ketCsv = record.keterangan ? selCsv(record.keterangan) : "-";
      csvContent += `${idx + 1},${selCsv(s.nis)},${selCsv(s.nama)},${selCsv(s.kelas)},${record.status},${record.jamGerbang},${statusSanksiCsv},${ketCsv}\n`;
    });

    if (index < targetKelas.length - 1) {
      csvContent += "\n";
    }
  });

  const blob = new Blob(["\ufeff" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const tanggal = tglLokal();
  const suffix =
    kelasFilter === "SEMUA"
      ? "Semua_Kelas"
      : kelasFilter.replace(/[^a-zA-Z0-9]/g, "_");
  a.href = url;
  a.download = `Rekap_Kedisiplinan_${suffix}_${tanggal}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  putarSuara("sukses");
  tampilkanToast(
    "success",
    "Laporan Diunduh",
    `File CSV (${kelasFilter}) berhasil disimpan.`,
  );
}

async function downloadRiwayat() {
  await riwayatSiap;
  const semua = { ...riwayatAbsensi, [tanggalAktif]: logAbsensi };
  let csv = "Tanggal,NIS,Nama,Kelas,Status,Jam Gerbang,Sanksi,Keterangan\n";
  Object.keys(semua).sort().forEach((tgl) => {
    Object.entries(semua[tgl]).forEach(([nis, r]) => {
      const s = masterSiswa.find((x) => x.nis === nis) || daftarHapus.filter((h) => h.NIS === nis).map((h) => ({ nama: h.NAMA_SISWA, kelas: h.KELAS_TERAKHIR }))[0] || {};
      const sanksi = r.status === "Terlambat" ? (r.sanksiSelesai ? "Sudah" : "Belum") : "-";
      csv += [tgl, nis, s.nama, s.kelas, r.status, r.jamGerbang, sanksi, r.keterangan].map(selCsv).join(",") + "\n";
    });
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" }));
  a.download = `Riwayat_Absensi_${tglLokal()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
