import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSearchQueries } from './generator.js';
import { getPriority } from './config.js';

// 1. Inisialisasi Path dan Konfigurasi Environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// 2. Deklarasi Konstanta Global
const SERPAPI_KEY = process.env.SERPAPI_API_KEY;
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log("-----------------------------------------");
console.log("🚀 ENGINE: SerpApi (Google Search)");
console.log("🔑 Key Terdeteksi:", SERPAPI_KEY ? "YA" : "TIDAK");
console.log("-----------------------------------------");

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function processSingleAlumni(alumni) {
  const currentNIM = String(alumni.nim);
  const prodi = alumni.metadata?.program_studi || "Umum";

  console.log(`🔍 Melacak: ${alumni.nama_original} (${currentNIM})`);
  
  const priorities = getPriority(prodi);
  const allQueries = generateSearchQueries(alumni);
  
  let foundResults = [];
  const limitedPriorities = priorities.slice(0, 2);

  for (const category of limitedPriorities) {
    const targetQueryObj = allQueries.find(q => q.source === category);
    if (!targetQueryObj) continue;

    const results = await callSerpApi(targetQueryObj.query);
    
    if (results && results.length > 0) {
      foundResults = [...foundResults, ...results];
    }
    await sleep(500); 
  }

  await updateAlumniStatus(currentNIM, foundResults, alumni.nama_original);
}

async function trackAlumni() {
  const START_NIM = '202410630114006'; 
  const BATCH_SIZE = 100; 
  const CONCURRENCY = 5; 

  console.log(`🚀 START: Melanjutkan dari NIM ${START_NIM}`);

  const { data: targets, error } = await supabase
    .from('alumni_profiles')
    .select('*')
    .eq('status_tracking', 'Belum Dilacak')
    .gte('nim', START_NIM) 
    .order('nim', { ascending: true }) 
    .limit(BATCH_SIZE);

  if (error) {
    console.error("❌ Supabase Error:", error.message);
    return;
  }

  if (!targets || targets.length === 0) {
    console.log("✅ Semua data sudah diproses.");
    return;
  }

  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const chunk = targets.slice(i, i + CONCURRENCY);
    await Promise.all(chunk.map(alumni => processSingleAlumni(alumni)));
    console.log(`✅ Progress: ${i + chunk.length}/${targets.length} selesai.`);
    await sleep(2000); 
  }
}

/**
 * Request ke SerpApi
 */
async function callSerpApi(query) {
  try {
    // Sanitasi sederhana agar query aman
    const cleanQuery = query.replace(/['"’`‘]/g, "").trim();

    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: "google",
        q: cleanQuery,
        api_key: SERPAPI_KEY
      }
    });
    
    // SerpApi mengembalikan hasil organik di properti 'organic_results'
    return response.data.organic_results?.map(item => ({
      title: item.title,
      link: item.link,
      snippet: item.snippet,
      source_category: item.link.includes('linkedin.com') ? 'LinkedIn' : 
                       item.link.includes('scholar.google') ? 'Scholar' : 'Web'
    })) || [];

  } catch (error) {
    const status = error.response?.status;
    
    if (status === 401 || status === 403) {
      console.error("\n❌ FATAL: SerpApi Unauthorized/Quota Exceeded.");
      process.exit(1); 
    }

    console.error(`  ⚠️ SerpApi Error [${status || 'ERR'}]: ${query.substring(0, 20)}...`);
    return [];
  }
}

async function updateAlumniStatus(nim, results, nama) {
  try {
    await supabase
      .from('alumni_profiles')
      .update({ 
        status_tracking: 'Selesai',
        tracking_results: results,
        last_tracked_at: new Date().toISOString()
      })
      .eq('nim', nim);
    console.log(`   ✅ UPDATED: ${nama}`);
  } catch (err) {
    console.error(`❌ DB Error NIM ${nim}:`, err.message);
  }
}

trackAlumni();