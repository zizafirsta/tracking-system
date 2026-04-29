import pandas as pd

def format_nama_lengkap(teks):
    # 1. Bersihkan spasi berlebih dan ubah ke Proper Case
    nama = str(teks).strip().title()
    kata = nama.split()
    
    if not kata:
        return nama, nama, nama

    format_1 = nama

    if len(kata) > 1:
        inisial_depan = f"{kata[0][0]}. " + " ".join(kata[1:])
    else:
        inisial_depan = kata[0]
    format_2 = inisial_depan


    if len(kata) > 1:
        nama_pendek = " ".join(kata[1:])
    else:
        nama_pendek = kata[0]
    format_3 = nama_pendek

    return pd.Series([format_1, format_2, format_3])

def proses_file_nama(input_file='nama_nya.csv', output_file='nama_hasil.csv'):
    try:
        # Load CSV
        df = pd.read_csv(input_file)
        
        # Cari kolom yang mengandung kata 'nama'
        col_target = [c for c in df.columns if 'nama' in c.lower()][0]

        # Terapkan fungsi ke kolom nama
        df[['Nama_Proper', 'Nama_Inisial', 'Nama_Pendek']] = df[col_target].apply(format_nama_lengkap)

        # Simpan hasil
        df.to_csv(output_file, index=False)
        print(f"Berhasil memproses nama!")
        print(f"File disimpan sebagai: {output_file}")
        
    except Exception as e:
        print(f"Terjadi kesalahan: {e}")

if __name__ == "__main__":
    proses_file_nama()