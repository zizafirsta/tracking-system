/**
 * Daftar Sumber Publik yang Diizinkan & Terindeks
 */
export const SEARCH_SOURCES = {
  AKADEMIK: [
    { name: 'Google Scholar', domain: 'scholar.google.com', description: 'Profil penulis & publikasi ilmiah' },
    { name: 'ORCID', domain: 'orcid.org', description: 'ID Peneliti Digital' },
    { name: 'ResearchGate', domain: 'researchgate.net', description: 'Jaringan sosial akademik' }
  ],
  PROFESIONAL: [
    { name: 'LinkedIn', domain: 'linkedin.com/in', description: 'Profil profesional & karir' },
    { name: 'GitHub', domain: 'github.com', description: 'Repositori kode & portofolio IT' },
    { name: 'Kaggle', domain: 'kaggle.com', description: 'Portofolio Data Science' },
    { name: 'Directory Staf', domain: '', description: 'Halaman profil staf perusahaan/instansi' }
  ],
  UMUM: [
    { name: 'Index Web Umum', domain: '', description: 'Pencarian Google/Bing umum' },
    { name: 'Portal Berita', domain: '', description: 'Press release & berita publik' },
    { name: 'Situs Kampus', domain: '.ac.id', description: 'Directory universitas' }
  ]
};

/**
 * Logika Penetapan Aturan Prioritas
 * Menentukan urutan sumber berdasarkan latar belakang Program Studi
 */
export const getPriority = (prodi = "") => {
  const p = prodi.toLowerCase();

  // 1. Prioritas PROFESIONAL (LinkedIn, GitHub, Situs Perusahaan)
  // Cocok untuk prodi Teknik, Komputer, Ekonomi, Bisnis.
  if (
    p.includes('informatika') || 
    p.includes('komputer') || 
    p.includes('sistem informasi') ||
    p.includes('teknik') || 
    p.includes('akuntansi') || 
    p.includes('manajemen') || 
    p.includes('ekonomi')
  ) {
    return ['PROFESIONAL', 'AKADEMIK', 'UMUM'];
  }

  // 2. Prioritas AKADEMIK (Scholar, ORCID)
  // Cocok untuk prodi Kesehatan, Pendidikan, MIPA, Sosial-Riset.
  if (
    p.includes('kedokteran') || 
    p.includes('perawat') || 
    p.includes('pendidikan') || 
    p.includes('guru') || 
    p.includes('biologi') || 
    p.includes('hukum') ||
    p.includes('psikologi') ||
    p.includes('sosiologi')
  ) {
    return ['AKADEMIK', 'PROFESIONAL', 'UMUM'];
  }

  // 3. Prioritas UMUM (Default untuk prodi lainnya)
  return ['UMUM', 'PROFESIONAL', 'AKADEMIK'];
};

/**
 * Metadata Afiliasi Default
 */
export const CAMPUS_CONTEXT = {
  main: "Universitas Muhammadiyah Malang",
  short: "UMM",
  location: "Malang"
};