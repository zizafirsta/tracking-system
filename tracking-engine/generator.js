import { CAMPUS_CONTEXT } from './config.js';

/**
 * Fungsi untuk menghasilkan sekumpulan query pencarian (Dorking)
 * berdasarkan profil alumni dan prioritas sumber.
 */
export function generateSearchQueries(alumni) {
  const queries = [];
  const { nama_original, nama_aliases, metadata } = alumni;
  
  // Mengambil konteks dari config
  const campus = CAMPUS_CONTEXT.main;
  const campusShort = CAMPUS_CONTEXT.short;
  const prodi = metadata?.program_studi || "";

  // Gunakan nama original sebagai identitas utama
  const mainName = nama_original;
  
  // Ambil alias pertama (biasanya inisial) sebagai variasi cadangan jika ada
  const aliasName = (nama_aliases && nama_aliases.length > 1) ? nama_aliases[1] : null;

  // 1. QUERY PROFESIONAL (LinkedIn, GitHub, Portofolio)
  // Mencari profil profesional dengan filter kampus agar tidak tertukar dengan orang lain
  queries.push({
    source: 'PROFESIONAL',
    query: `site:linkedin.com/in "${mainName}" ("${campus}" OR "${campusShort}")`
  });

  if (prodi.toLowerCase().includes('informatika') || prodi.toLowerCase().includes('komputer')) {
    queries.push({
      source: 'PROFESIONAL',
      query: `site:github.com "${mainName}"`
    });
  }

  // 2. QUERY AKADEMIK (Google Scholar, ORCID)
  // Menghubungkan nama dengan program studi untuk validasi karya ilmiah
  queries.push({
    source: 'AKADEMIK',
    query: `site:scholar.google.com "${mainName}" "${prodi}"`
  });

  queries.push({
    source: 'AKADEMIK',
    query: `site:orcid.org "${mainName}"`
  });

  // 3. QUERY UMUM (Index Web, Portal Berita, Directory)
  // Mencari jejak digital umum, mengecualikan media sosial personal seperti Facebook agar hasil lebih bersih
  queries.push({
    source: 'UMUM',
    query: `"${mainName}" "${campus}" "${prodi}" -site:facebook.com -site:instagram.com`
  });

  // Query tambahan menggunakan Alias jika nama original terlalu panjang/umum
  if (aliasName) {
    queries.push({
      source: 'UMUM',
      query: `"${aliasName}" "${campus}" "${prodi}"`
    });
  }

  return queries;
}