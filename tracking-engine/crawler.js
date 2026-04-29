import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSearchQueries } from './generator.js';
import { getPriority } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const SERPER_API_KEY = process.env.SERPER_API_KEY;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function trackAlumni() {
  console.log("🚀 Menghubungkan ke Database...");

  // 1. Logika 'Ngelanjutin': Ambil yang 'Belum Dilacak' 
  // dan URUTKAN berdasarkan NIM agar tidak balik lagi ke atas
  const { data: targets, error } = await supabase
    .from('alumni_profiles')
    .select('*')
    .eq('status_tracking', 'Belum Dilacak')
    .order('nim', { ascending: true }) // <--- INI KUNCINYA: Urutkan dari NIM terkecil ke terbesar
    .limit(100); // Silakan naikkan limitnya di sini (misal 50 atau 100)

  if (error) {
    console.error("❌ Gagal mengambil data target:", error.message);
    return;
  }

  if (!targets || targets.length === 0) {
    console.log("✅ Semua data sudah selesai diproses atau tidak ada antrian.");
    return;
  }

  console.log(`📋 Memproses Batch Baru: ${targets.length} alumni.`);

  for (const alumni of targets) {
    const currentNIM = String(alumni.nim);
    const prodi = alumni.metadata?.program_studi || "Umum";

    console.log(`\n---------------------------------------------------`);
    console.log(`🔍 Target: ${alumni.nama_original}`);
    console.log(`🆔 NIM   : ${currentNIM}`);
    
    const priorities = getPriority(prodi);
    const allQueries = generateSearchQueries(alumni);
    
    let foundResults = [];

    for (const category of priorities) {
      const targetQueryObj = allQueries.find(q => q.source === category);
      if (!targetQueryObj) continue;

      console.log(`📡 [${category}] Query: ${targetQueryObj.query}`);
      const results = await callSerper(targetQueryObj.query);
      
      if (results && results.length > 0) {
        foundResults = [...foundResults, ...results];
        console.log(`   ✅ Berhasil: ${results.length} link.`);
      }
      await sleep(1000); 
    }

    // 2. Update Status (Jika berhasil, status berubah, 
    // sehingga query 'Belum Dilacak' berikutnya tidak akan mengambil orang ini lagi)
    await updateAlumniStatus(currentNIM, foundResults, alumni.nama_original);
    
    await sleep(1500); 
  }
  console.log(`\n✨ Batch ini Selesai. Jalankan lagi untuk batch berikutnya.`);
}

async function callSerper(query) {
  try {
    const response = await axios({
      method: 'post',
      url: 'https://google.serper.dev/search',
      headers: { 'X-API-KEY': SERPER_API_KEY, 'Content-Type': 'application/json' },
      data: JSON.stringify({ "q": query })
    });
    return response.data.organic?.map(item => ({
      title: item.title,
      link: item.link,
      snippet: item.snippet,
      source_category: item.link.includes('linkedin.com') ? 'LinkedIn' : 
                       item.link.includes('scholar.google') ? 'Scholar' : 'Web'
    })) || [];
  } catch (error) {
    console.error("   ⚠️ Serper Error:", error.message);
    return [];
  }
}

async function updateAlumniStatus(nim, results, nama) {
  // Jika tidak ketemu link sama sekali, tetap beri status 'Tidak Ditemukan' 
  // supaya tidak diproses ulang oleh sistem (pindah dari antrian)
  const status = results.length > 0 ? 'Selesai' : 'Tidak Ditemukan';
  
  const { data, error } = await supabase
    .from('alumni_profiles')
    .update({ 
      status_tracking: status,
      tracking_results: results,
      last_tracked_at: new Date().toISOString()
    })
    .eq('nim', nim)
    .select();

  if (error) {
    console.error(`❌ Gagal Update NIM ${nim}:`, error.message);
  } else if (data && data.length > 0) {
    console.log(`✅ BERHASIL: ${nama} [${status}]`);
  } else {
    console.error(`⚠️ GAGAL: NIM ${nim} tidak ditemukan di tabel.`);
  }
}

trackAlumni();