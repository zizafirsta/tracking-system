const fs = require('fs');
const csv = require('csv-parser');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const nimCounter = {}; 
let currentBatch = [];
let totalUploaded = 0;
const BATCH_SIZE = 500; // Ukuran batch yang stabil

/**
 * Fungsi Alias Nama
 */
function generateAliases(name) {
  if (!name) return [];
  const n = name.toString().trim();
  const parts = n.split(' ');
  const aliases = [n];
  if (parts.length > 1) {
    aliases.push(`${parts[0][0]}. ${parts.slice(1).join(' ')}`);
    aliases.push(parts[parts.length - 1]);
  }
  return [...new Set(aliases)];
}

/**
 * Fungsi Upload Batch ke Supabase
 */
async function uploadBatch(batch) {
  try {
    const { error } = await supabase
      .from('alumni_profiles')
      .upsert(batch, { onConflict: 'nim' });

    if (error) throw error;
    totalUploaded += batch.length;
    console.log(`📊 Progress: ${totalUploaded} data berhasil masuk...`);
  } catch (err) {
    console.error(`❌ Gagal mengunggah batch: ${err.message}`);
  }
}

console.log("🚀 Memulai proses upload (Stream Mode)...");

// Membaca file secara streaming agar tidak memakan RAM
const stream = fs.createReadStream('data_fix.csv')
  .pipe(csv({ separator: ',' }));

stream.on('data', async (row) => {
  if (row.nim && row.nama) {
    let originalNim = row.nim.trim();
    let finalNim = originalNim;

    // Logika Duplikat: langsung tambah d1, d2, dst (tanpa strip)
    if (nimCounter[originalNim]) {
      const count = nimCounter[originalNim];
      finalNim = `${originalNim}d${count}`; // Format: 97101014d1
      nimCounter[originalNim] += 1;
    } else {
      nimCounter[originalNim] = 1;
    }

    currentBatch.push({
      nim: finalNim,
      nama_original: row.nama.trim(),
      nama_aliases: generateAliases(row.nama),
      metadata: {
        tahun_masuk: row.tahun_masuk,
        tanggal_lulus: row.tanggal_lulus,
        fakultas: row.fakultas,
        program_studi: row.program_studi
      },
      status_tracking: 'Belum Dilacak'
    });

    // Jika batch sudah mencapai batas, stop stream sementara dan upload
    if (currentBatch.length >= BATCH_SIZE) {
      stream.pause(); // Berhenti baca file sebentar
      await uploadBatch(currentBatch);
      currentBatch = []; // Kosongkan batch
      stream.resume(); // Lanjut baca file
    }
  }
});

stream.on('end', async () => {
  // Upload sisa data yang belum mencapai BATCH_SIZE
  if (currentBatch.length > 0) {
    await uploadBatch(currentBatch);
  }
  console.log(`\n✨ SELESAI!`);
  console.log(`✅ Total data yang diproses: ${totalUploaded}`);
});

stream.on('error', (err) => {
  console.error("❌ Terjadi kesalahan saat membaca file:", err.message);
});