# PodVault: Secure Private Document Sharing Platform

> **Brankas Dokumen Kedaulatan Mandiri Berbasis DWeb (W3C Solid Pod) & Zero-Knowledge Client Security**  
> Proyek Mata Kuliah: *Platform-Based Software Engineering* — Universitas Gadjah Mada (2026)

[![TypeScript](https://img.shields.io/badge/Language-TypeScript%205.9-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite%208.3-646CFF.svg)](https://vitejs.dev/)
[![Security](https://img.shields.io/badge/Encryption-AES--GCM--256-green.svg)](https://csrc.nist.gov/publications/detail/sp/800-38d/final)
[![Tests](https://img.shields.io/badge/Unit%20Tests-71%2F71%20Passed-brightgreen.svg)]()
[![QA E2E](https://img.shields.io/badge/QA%20E2E-27%2F27%20Passed-brightgreen.svg)]()
[![Platform](https://img.shields.io/badge/Storage-W3C%20Solid%20Pod-7C3AED.svg)](https://solidproject.org/)

🌐 **Live Demo:** [https://podvault-pbse.vercel.app](https://podvault-pbse.vercel.app)

---

## 📌 1. Gambaran Umum (Overview)

**PodVault** adalah aplikasi web tanpa backend (*Zero-Backend Single Page Application*) untuk mengarsipkan, mengelola, dan membagikan dokumen pribadi berharga (KTP, sertifikat aset, rekam medis, polis asuransi, dokumen legal, maupun gambar/foto dokumen) dengan arsitektur enkripsi ujung-ke-ujung di peramban dan penyimpanan terdesentralisasi di **W3C Solid Pod**.

### Masalah yang Diselesaikan
1. **Risiko Kebocoran Terpusat (*Honeypot Target*):** Penyimpanan awan konvensional mengumpulkan data jutaan pengguna dalam satu basis data penyedia.
2. **Ketergantungan & Pengawasan Platform (*Vendor Lock-in & Surveillance*):** File di server penyedia dapat dipindai atau akses akun dibatasi sepihak.
3. **Kelemahan Penyimpanan Lokal Fisik:** Rentan rusak/hilang dan sulit dibagikan secara aman saat mendesak.
4. **Dilema Berbagi Dokumen (*The Document Sharing Dilemma*):** Mengirim dokumen sensitif via chat/email meninggalkan salinan permanen tanpa batas waktu dan tanpa kontrol pencabutan.

### Solusi PodVault
* **Zero-Knowledge Client Encryption:** Enkripsi **AES-GCM-256** dijalankan sepenuhnya di RAM browser (*Web Crypto API*) sebelum data dikirim ke penyimpanan.
* **Kedaulatan Data dengan Solid Pod (Utama) & Mode Lokal:** Penyimpanan utama terhubung langsung ke **Solid Pod** pengguna (misalnya `solidcommunity.net`) menggunakan autentikasi **Solid-OIDC + DPoP**, dengan opsi penyimpanan lokal **IndexedDB** tetap tersedia di Pengaturan. Server Pod hanya menerima *ciphertext* terenkripsi dan metadata graf semantik RDF.

---

## 🏗️ 2. Arsitektur Inti Sistem

```
[ Pengguna di Browser ]
       │
       ▼
┌────────────────────────────────────────────────────────────────────┐
│ 1. CLIENT ENGINE (TypeScript + Web Crypto API + PDF.js + Canvas)  │
│    - Enkripsi AES-GCM-256 & hashing SHA-256 di memori volatile    │
│    - SecurePdfViewer & SecureImageViewer di HTML5 <canvas>        │
│    - Dynamic Forensic Watermark + Privacy Veil saat jendela blur  │
└────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────────────────────────────┐
│ 2. IDENTITY & KEY LAYER (Envelope Encryption)                     │
│    - Solid-OIDC + DPoP (@inrupt/solid-client-authn-browser)       │
│    - KEK: PBKDF2-SHA256 (600.000 iterasi) dari Passphrase         │
│    - Master Key (MK): 256-bit acak (Kunci Universal)              │
│    - File Key (FK): 256-bit acak per dokumen (dibungkus MK)       │
│    - Shamir's Secret Sharing GF(256) (3-dari-5) untuk Recovery    │
└────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────────────────────────────┐
│ 3. STORAGE LAYER (W3C Solid Pod LDP / IndexedDB Lokal)            │
│    - Solid Pod (Utama): PUT/GET/DELETE ke /vault/* + WAC .acl     │
│    - IndexedDB: Penyimpanan lokal perangkat untuk mode offline    │
│    - Pod HANYA menyimpan Ciphertext, config.json, & RDF Manifest  │
└────────────────────────────────────────────────────────────────────┘
```

---

## ✨ 3. Fitur-Fitur Utama PodVault

| Fitur | Keterangan & Implementasi |
| :--- | :--- |
| **Solid-OIDC Login & WebID Discovery** | Login langsung ke penyedia Solid (`solidcommunity.net` atau provider Solid-OIDC lain) dengan memasukkan URL provider atau WebID lengkap; mendeteksi `solid:oidcIssuer` dan `space:storage` secara otomatis. |
| **Zero-Knowledge Categorized Vault** | Pengelompokan dokumen (*Kependudukan, Kesehatan, Finansial, Kepemilikan Aset, Lainnya*) lengkap dengan proyeksi metadata standar **W3C RDF Turtle (`/vault/manifest.ttl`)** dan **Schema.org JSON-LD (`/vault/manifest.jsonld`)**. |
| **Secure View-Only Renderer (PDF & Gambar)** | Mendukung pratinjau aman untuk **PDF** (`SecurePdfViewer` via PDF.js) dan **Gambar** (`SecureImageViewer` untuk PNG, JPG/JPEG, WEBP, GIF, BMP, SVG) langsung ke HTML5 `<canvas>` dengan proteksi anti klik kanan, `Ctrl+P`, `Ctrl+S`, drag, dan layar privasi saat jendela blur. |
| **Dynamic Forensic Watermark** | Watermark transparan yang dibakar langsung ke piksel kanvas + overlay DOM, memuat WebID pengakses, IP klien (opsional), dan stempel waktu UTC. |
| **Time-Limited Ephemeral Sharing + WAC `.acl`** | Berbagi sementara (1–24 jam) dengan enkripsi ulang memakai kunci sekali pakai di URL fragment (atau passphrase terpisah). Untuk Solid Pod, PodVault otomatis memasang sidecar **W3C WAC `.acl`** public-read khusus file share agar penerima eksternal dapat mengakses tanpa akun Solid, sementara pemilik tetap memegang `acl:Control`. |
| **Emergency Recovery Sheet** | Memecah Master Key menjadi 5 bagian (*shares*) dengan **Shamir's Secret Sharing GF(256)** (ambang 3-dari-5) beserta lembar cetak A4 ber-QR Code. |
| **Anti Vendor Lock-in & Offline Decryptor** | Tombol **Unduh Offline Decryptor (.html)** tersedia langsung di **halaman login** (tanpa perlu login) maupun di **Pengaturan**. Alat offline mendukung dekripsi memakai **Master Key (Hex/Base64Url)** maupun **Passphrase + `vault/config.json`** secara 100% offline. Tersedia juga CLI Python di `scripts/decrypt_offline.py`. |
| **Tamper-Evident Audit Log & Anti-Duplikasi** | Rantai hash SHA-256 (`prevHash -> hash`) untuk setiap aksi penting dan deteksi berkas duplikat via hash SHA-256 plaintext. |

---

## 🔄 4. Alur Penggunaan Lengkap (Usage Flow)

### Skenario A: Masuk & Inisialisasi Brankas (Solid Pod Utama)
1. Buka aplikasi ([https://podvault-pbse.vercel.app](https://podvault-pbse.vercel.app) atau `http://localhost:5173/`).
2. Di halaman awal tersedia **2 pilihan utama** (serta tombol **Unduh Offline Decryptor (.html)** di bagian bawah):
   * **Login via WebID Solid Pod (Utama):** masukkan `https://solidcommunity.net` atau WebID Anda (misal `https://nama.solidcommunity.net/profile/card#me`), lalu login dan otorisasi di Solid Pod. PodVault otomatis mendeteksi URL Pod (`space:storage`) dan WebID Anda.
   * **Buat Brankas Baru:** pilih **Buat Brankas di Solid Pod (Utama)** untuk langsung login & menyiapkan brankas di Pod, atau **Buat Brankas Lokal (IndexedDB)** untuk penyimpanan lokal perangkat.
3. Masukkan **Passphrase** (minimal 12 karakter) untuk menurunkan KEK (PBKDF2 600.000 iterasi) dan membuat Master Key 256-bit di RAM.
4. *(Opsional)* Di menu **Pengaturan**, Anda tetap bisa mengganti penyimpanan antara **Solid Pod** dan **IndexedDB lokal**, atau membuka folder `/vault/` di **SolidOS** untuk memverifikasi isi ciphertext dan manifest RDF.

### Skenario B: Mengunggah & Mengamankan Dokumen
1. Pilih kategori dokumen (*Kependudukan, Kesehatan, Finansial, Aset, Lainnya*) dan tambahkan tag opsional.
2. Unggah file PDF atau gambar (contoh tersedia di `samples/sertifikat-tanah.pdf`).
3. Browser membuat File Key (FK) unik, mengenkripsi dokumen dengan **AES-GCM-256**, membungkus FK dengan Master Key, mengunggah ciphertext ke `/vault/files/<id>.json`, dan memperbarui `manifest.jsonld` & `manifest.ttl`.

### Skenario C: Pratinjau Dokumen Aman (PDF & Gambar)
1. Klik berkas dokumen (PDF atau PNG/JPG/WEBP/GIF/SVG) ➔ klik **"Buka dokumen"**.
2. Dokumen dirender ke `<canvas>` dengan watermark forensik dan kontrol zoom (`−` / `+`).

### Skenario D: Berbagi Dokumen Sementara (Ephemeral Sharing)
1. Buka detail dokumen ➔ klik **"Bagikan"**, pilih durasi (1–24 jam) dan passphrase opsional.
2. PodVault mengenkripsi ulang dengan kunci sementara, menyimpannya ke `/vault/shares/<id>.json`, dan otomatis menulis izin baca publik `/vault/shares/<id>.json.acl` (untuk Solid Pod).
3. Salin tautan dan buka di browser/tab lain (baik yang sudah login PodVault maupun belum): penerima langsung melihat pratinjau dokumen ber-watermark sesuai batas waktu, tanpa bisa mengunduh file mentah. Pemilik bisa mencabut akses kapan saja dari tab **Berbagi**.

### Skenario E: Pemulihan Darurat (Emergency Recovery Sheet)
1. Masuk ke tab **Pemulihan**, buat 5 pecahan Shamir (ambang 3-dari-5), dan cetak/simpan lembar QR Code.
2. Jika lupa passphrase, pulihkan brankas di `#/recovery` menggunakan minimal 3 pecahan.

### Skenario F: Dekripsi Mandiri Tanpa PodVault (Anti Vendor Lock-in)
Jika suatu saat tidak ingin menggunakan aplikasi web PodVault lagi:
1. Unduh **Offline Decryptor (.html)** langsung dari **halaman login** (tanpa perlu login) atau dari menu **Pengaturan**.
2. Ambil file terenkripsi (`.json`) dari folder `/vault/files/` di Solid Pod Anda (atau lewat tombol **Unduh Ciphertext (.json)** di PodVault).
3. Buka `podvault-offline-decryptor.html` secara **100% offline** di browser dan pilih salah satu metode:
   * **Master Key (Hex / Base64):** tempel Kunci Universal 64-karakter hex + pilih file `.json`.
   * **Passphrase + `config.json`:** masukkan passphrase brankas + pilih `/vault/config.json` + pilih file `.json` dari `/vault/files/`.
4. Klik **"Dekripsi Dokumen Asli"** ➔ dokumen asli dipulihkan dengan verifikasi integritas SHA-256.
5. *Alternatif CLI:*
   ```bash
   python scripts/decrypt_offline.py <MASTER_KEY_HEX> <file.encrypted.json> output.pdf
   ```

---

## 🚀 5. Menjalankan Lokal & Deployment Gratis

### Prasyarat
* [Node.js](https://nodejs.org/) versi $\ge 20$ (disarankan Node 22 LTS)
* npm versi $\ge 9$

### Menjalankan Secara Lokal
```bash
git clone https://github.com/Exuvialist/podvault-pbse.git
cd podvault-pbse
npm install
npm run dev
```
Akses di: **`http://localhost:5173/`**

### Pengujian & Build Produksi
```bash
npm run typecheck   # Cek tipe TypeScript
npm test            # Jalankan 71 Unit Tests (Vitest)
npm run build       # Bangun bundel produksi ke dist/
```

### Deploy Gratis
* **Vercel (1-Klik):** Import repo `Exuvialist/podvault-pbse` di Vercel (`vercel.json` sudah dikonfigurasi otomatis untuk Vite `dist/`).
* **GitHub Pages:** Aktifkan **Settings → Pages → Source: GitHub Actions** pada repo; workflow di `.github/workflows/deploy.yml` otomatis membangun dan memublikasikan `dist/`.

---

## 📁 6. Struktur Direktori Proyek

```text
podvault-pbse/
├── .github/workflows/
│   └── deploy.yml                  # Workflow CI/CD GitHub Pages
├── docs/                           # Dokumentasi teknis & arsitektur
│   ├── ARCHITECTURE.md             # Diagram modul & alur data
│   ├── CONTRACT.md                 # Interface baku kriptografi
│   ├── DEPLOY.md                   # Panduan deployment & CSP headers
│   ├── SECURITY.md                 # Model keamanan & batasan desain
│   └── SPEC-SUMMARY.md             # Ringkasan spesifikasi produk
├── src/
│   ├── core/                       # Kriptografi & logika domain murni
│   │   ├── audit.ts                # Tamper-evident hash-chained audit log
│   │   ├── bytes.ts                # Utilitas konversi biner & memory wipe
│   │   ├── crypto.ts               # Primitif WebCrypto (AES-GCM-256, PBKDF2)
│   │   ├── expiry.ts               # Logika kedaluwarsa & TTL tautan
│   │   ├── keys.ts                 # Hierarki kunci (KEK, MK, FK)
│   │   ├── manifest.ts             # Proyeksi graf semantik RDF Turtle / JSON-LD
│   │   ├── shamir.ts               # Matematika Shamir's Secret Sharing GF(256)
│   │   └── types.ts                # Definisi tipe TypeScript bersama
│   ├── features/                   # Layanan fitur aplikasi
│   │   ├── net.ts                  # Resolver IP klien untuk watermark
│   │   ├── recovery.ts             # Generator recovery sheet & parser share
│   │   ├── share.ts                # Layanan ephemeral sharing & link builder
│   │   ├── vault.ts                # Layanan CRUD dokumen & anti-duplikasi
│   │   └── viewer.ts               # SecurePdfViewer & SecureImageViewer (Canvas)
│   ├── storage/                    # Abstraksi layer penyimpanan
│   │   ├── adapter.ts              # Antarmuka StorageAdapter
│   │   ├── config.ts               # Persistensi pengaturan (storageMode, podUrl, webId)
│   │   ├── local.ts                # Adapter IndexedDB lokal
│   │   ├── memory.ts               # Adapter memori untuk unit test
│   │   ├── solid-auth.ts           # Autentikasi Solid-OIDC & discovery storage
│   │   └── solid.ts                # Adapter W3C Solid Pod (LDP + WAC .acl)
│   ├── ui/                         # Antarmuka pengguna (Vanilla TypeScript + CSS)
│   │   ├── views/                  # Halaman (Unlock, Vault, File, Shares, Recovery, Settings, Public Share)
│   │   ├── dom.ts                  # DOM toolkit aman (text-only, bebas XSS)
│   │   ├── shell.ts                # Navigasi & state shell aplikasi
│   │   └── styles.css              # Desain responsif tema gelap (Dark Theme)
│   └── app.ts                      # Bootstrapping, OIDC handling, & hash router
├── scripts/                        # Skrip pembantu & CLI offline
│   ├── decrypt_offline.py          # Standalone Python CLI Decryptor
│   └── make-sample-pdf.mjs         # Generator dokumen uji coba
├── samples/                        # Berkas PDF contoh untuk demonstrasi
├── qa/                             # Laporan QA & tangkapan layar pengujian E2E
├── podvault-offline-decryptor.html # Standalone Single-File Web Decryptor
├── vercel.json                     # Konfigurasi deployment Vercel
├── vite.config.ts                  # Konfigurasi Vite (relative base './')
├── index.html                      # Titik masuk aplikasi web
└── package.json                    # Konfigurasi dependensi & npm scripts
```

---

## 👥 7. Anggota Tim Pengembang

Proyek ini dikembangkan oleh mahasiswa Program Studi S1 Ilmu Komputer, Departemen Ilmu Komputer dan Elektronika, FMIPA Universitas Gadjah Mada:

* **Aloysius Pijar Hutama Indrianto** — NIM: 24/534591/PA/22675
* **Indratanaya Budiman** — NIM: 24/534784/PA/22683

---

## 📄 8. Lisensi

Proyek ini dilisensikan di bawah lisensi terbuka [MIT License](LICENSE).
