/**
 * pages/eksekusi-sanksi.js
 * Logika halaman Pos 2: Eksekusi Sanksi (pages/eksekusi-sanksi.html).
 */
// ==========================================
// LOGIKA POS 2: EKSEKUSI SANKSI / TINDAK LANJUT
// ==========================================
function gantiSubTabSanksi(tab) {
  subTabSanksiAktif = tab;
  const btnBelum = document.getElementById("subtab-sanksi-belum");
  const btnSudah = document.getElementById("subtab-sanksi-sudah");
  const countBelum = document.getElementById("count-sanksi-belum");
  const countSudah = document.getElementById("count-sanksi-sudah");

  if (tab === "belum") {
    btnBelum.className =
      "py-2.5 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-2 bg-white text-rose-600 shadow-xs";
    countBelum.className =
      "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700";

    btnSudah.className =
      "py-2.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 text-slate-500 hover:text-slate-700";
    countSudah.className =
      "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-600";
  } else {
    btnSudah.className =
      "py-2.5 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-2 bg-white text-emerald-600 shadow-xs";
    countSudah.className =
      "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700";

    btnBelum.className =
      "py-2.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 text-slate-500 hover:text-slate-700";
    countBelum.className =
      "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-600";
  }

  renderDaftarSanksi();
}

function hitungMenitTelat(jamGerbang) {
  if (!jamGerbang || jamGerbang === "-") return null;
  const partsGerbang = jamGerbang.replace(".", ":").split(":");
  const batasStr = jadwalSekolah?.batasTelat || jadwalSekolah?.masuk || "07:15";
  const partsBatas = batasStr.replace(".", ":").split(":");
  if (partsGerbang.length < 2 || partsBatas.length < 2) return null;

  const menitGerbang = parseInt(partsGerbang[0], 10) * 60 + parseInt(partsGerbang[1], 10);
  const menitBatas = parseInt(partsBatas[0], 10) * 60 + parseInt(partsBatas[1], 10);
  if (isNaN(menitGerbang) || isNaN(menitBatas)) return null;

  return Math.max(0, menitGerbang - menitBatas);
}

function ambilInfoAtribut(keterangan) {
  if (!keterangan || !keterangan.includes("Atribut:")) return [];
  const bagianAtribut = keterangan.split("Atribut:")[1] || "";
  return bagianAtribut
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function bukaModalDetailSanksi(nis) {
  const siswa = masterSiswa.find((s) => s.nis === nis);
  const record = logAbsensi[nis];
  if (!siswa || !record) return;

  const menitTelat = hitungMenitTelat(record.jamGerbang);
  const batasStr = jadwalSekolah?.batasTelat || jadwalSekolah?.masuk || "07:15";
  const daftarAtribut = ambilInfoAtribut(record.keterangan);

  document.getElementById("detail-sanksi-nama").innerText = siswa.nama;
  document.getElementById("detail-sanksi-kelas").innerText = `${siswa.kelas} • NIS: ${siswa.nis}`;
  document.getElementById("detail-sanksi-jam").innerText =
    `Scan Gerbang: ${record.jamGerbang} (Batas: ${batasStr})`;
  document.getElementById("detail-sanksi-menit").innerText =
    menitTelat !== null ? `Telat ${menitTelat} Menit` : "Terlambat";

  const atributBox = document.getElementById("detail-sanksi-atribut-box");
  const atributListEl = document.getElementById("detail-sanksi-atribut-list");

  if (daftarAtribut.length > 0) {
    atributBox.className = "p-3 rounded-2xl bg-rose-50 border border-rose-200/80 space-y-1.5";
    atributListEl.innerHTML = `
      <p class="text-[11px] font-bold text-rose-700 mb-1">Atribut Tidak Lengkap (${daftarAtribut.length}):</p>
      <ul class="list-disc list-inside space-y-0.5 text-rose-800 font-medium">
        ${daftarAtribut.map((a) => `<li>${esc(a)}</li>`).join("")}
      </ul>
    `;
  } else {
    atributBox.className = "p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 space-y-1";
    atributListEl.innerHTML = `<span class="text-emerald-700 font-semibold"><i class="fa-solid fa-circle-check mr-1"></i>Atribut lengkap (tidak ada pelanggaran atribut).</span>`;
  }

  document.getElementById("detail-sanksi-modal").classList.remove("hidden");
}

function tutupModalDetailSanksi() {
  document.getElementById("detail-sanksi-modal").classList.add("hidden");
}

function renderDaftarSanksi() {
  const container = document.getElementById("sanksi-list-container");
  if (!container) return;

  // Ambil semua siswa yang statusnya Terlambat atau memiliki catatan pelanggaran gerbang
  const siswaTerlambat = masterSiswa.filter(
    (s) => logAbsensi[s.nis]?.status === "Terlambat",
  );

  const belumDihukum = siswaTerlambat.filter(
    (s) => !logAbsensi[s.nis]?.sanksiSelesai,
  );
  const sudahDihukum = siswaTerlambat.filter(
    (s) => logAbsensi[s.nis]?.sanksiSelesai === true,
  );

  document.getElementById("count-sanksi-belum").innerText =
    belumDihukum.length;
  document.getElementById("count-sanksi-sudah").innerText =
    sudahDihukum.length;

  const daftarTampil =
    subTabSanksiAktif === "belum" ? belumDihukum : sudahDihukum;

  if (daftarTampil.length === 0) {
    const pesanKosong =
      subTabSanksiAktif === "belum"
        ? "Semua siswa terlambat sudah menyelesaikan sanksi atau belum ada siswa terlambat hari ini."
        : "Belum ada siswa yang menyelesaikan sanksi hari ini.";
    const ikonKosong =
      subTabSanksiAktif === "belum"
        ? "fa-circle-check text-emerald-400"
        : "fa-clipboard-list text-slate-300";

    container.innerHTML = `
      <div class="py-12 px-4 text-center space-y-2">
        <i class="fa-solid ${ikonKosong} text-3xl"></i>
        <p class="text-xs font-semibold text-slate-500 max-w-xs mx-auto leading-relaxed">${pesanKosong}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = daftarTampil
    .map((s) => {
      const record = logAbsensi[s.nis];
      const daftarAtribut = ambilInfoAtribut(record.keterangan);
      const tandaAtributHtml =
        daftarAtribut.length > 0
          ? `<span title="Atribut Tidak Lengkap: ${esc(daftarAtribut.join(", "))}" class="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200/80 shrink-0"><i class="fa-solid fa-triangle-exclamation"></i>Atribut Tidak Lengkap</span>`
          : "";

      if (subTabSanksiAktif === "belum") {
        return `
          <div class="py-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-slate-800 truncate">${esc(s.nama)}</p>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">${esc(s.kelas)}</span>
                ${tandaAtributHtml}
              </div>
              <div class="flex flex-wrap items-center gap-1.5 mt-1">
                <span class="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-md">
                  <i class="fa-solid fa-clock mr-1"></i>Masuk: ${record.jamGerbang}
                </span>
                <span class="text-[11px] text-slate-500 truncate">${esc(record.keterangan || "Terlambat Gerbang")}</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                onclick="bukaModalDetailSanksi('${s.nis}')"
                title="Lihat detail menit keterlambatan & atribut"
                class="tombol-sentuh rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700 active:scale-95 transition flex items-center justify-center text-xs"
              >
                <i class="fa-solid fa-eye"></i>
              </button>
              <button
                onclick="tandaiSanksiSelesai('${s.nis}')"
                class="tombol-sentuh bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition flex items-center gap-1.5"
              >
                <i class="fa-solid fa-check"></i>
                <span>Selesai</span>
              </button>
            </div>
          </div>
        `;
      } else {
        return `
          <div class="py-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-slate-800 truncate">${esc(s.nama)}</p>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">${esc(s.kelas)}</span>
                ${tandaAtributHtml}
              </div>
              <div class="flex flex-wrap items-center gap-1.5 mt-1">
                <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                  <i class="fa-solid fa-circle-check mr-1"></i>Sanksi Tuntas (${record.jamSanksi || "-"})
                </span>
                <span class="text-[11px] text-slate-400 truncate">${esc(record.keterangan || "Terlambat Gerbang")}</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                onclick="bukaModalDetailSanksi('${s.nis}')"
                title="Lihat detail menit keterlambatan & atribut"
                class="tombol-sentuh rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700 active:scale-95 transition flex items-center justify-center text-xs"
              >
                <i class="fa-solid fa-eye"></i>
              </button>
              <button
                onclick="batalkanSanksiSelesai('${s.nis}')"
                title="Kembalikan ke Belum Dihukum"
                class="tombol-sentuh bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition"
              >
                <i class="fa-solid fa-rotate-left mr-1"></i>Batal
              </button>
            </div>
          </div>
        `;
      }
    })
    .join("");
}

function tandaiSanksiSelesai(nis) {
  const siswa = masterSiswa.find((s) => s.nis === nis);
  if (!siswa || !logAbsensi[nis]) return;

  const jamSekarang = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  logAbsensi[nis].sanksiSelesai = true;
  logAbsensi[nis].jamSanksi = jamSekarang;

  catatAktivitas(
    `${siswa.nama} (${siswa.kelas})`,
    `Sanksi keterlambatan selesai pukul ${jamSekarang}`,
    "success",
  );

  logAbsensi[nis].diubah = Date.now();
  simpanData();
  renderDaftarSanksi();
  updateDashboard();
  putarSuara("sukses");
  tampilkanToast(
    "success",
    "Sanksi Selesai",
    `${siswa.nama} dipindahkan ke daftar Sudah Dihukum.`,
  );
}

function batalkanSanksiSelesai(nis) {
  const siswa = masterSiswa.find((s) => s.nis === nis);
  if (!siswa || !logAbsensi[nis]) return;

  logAbsensi[nis].sanksiSelesai = false;
  logAbsensi[nis].jamSanksi = "-";

  logAbsensi[nis].diubah = Date.now();
  simpanData();
  renderDaftarSanksi();
  updateDashboard();
  tampilkanToast(
    "warning",
    "Status Dikembalikan",
    `${siswa.nama} dikembalikan ke daftar Belum Dihukum.`,
  );
}
