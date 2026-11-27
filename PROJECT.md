# Atlantica Eternal Wiki (build ulang)

> Draft, 27 November 2026.

## 1. Ringkasan

Wiki komunitas untuk server **Atlantica Eternal INA**, dibangun ulang dari wiki lama dengan tampilan yang lebih sederhana dan nyaman di mata. Dibuat oleh **[CC]AfterMath**.

Ruang lingkup build ulang ini hanya tiga bagian:

1. **Quest**
2. **Collection** dan **Collection effect**
3. **Mobs info**

Ledger lain dari wiki lama (Class, Mercenary, Craft Calculator, Event, dan lainnya) tidak dibawa.

**Sasaran pengguna:** pemain game ini. Karena gamenya di PC, wiki dirancang untuk dibuka di PC; tampilan HP bukan prioritas.

## 2. Status

| Bagian | Status |
|---|---|
| Template halaman utama | Selesai |
| Template Quest | Selesai, sudah disetujui |
| Template Collection effect | Selesai |
| Template Collection list | Selesai (gaya spreadsheet dan ikon item) |
| Template Mobs info | Selesai |
| Database Supabase | Terpasang, data sudah diimpor, semua halaman membaca dari Supabase |
| Deploy | Belum dikerjakan |

## 3. Halaman

| File | Isi |
|---|---|
| `index.html` | Pencarian gabungan (quest, NPC, set koleksi, mob, item drop) dan tiga kartu menuju tiap bagian |
| `quest.html` | Daftar quest per kategori, urut level, dengan pencarian |
| `quest.html?chain=ID` | Halaman satu quest: level, NPC, lokasi, total hadiah, dan langkah berurutan |
| `collection.html` | Total collection effect (29 efek untuk All Classes, Melee, Range, Mage) dengan tombol ke daftar koleksi |
| `collection-list.html` | Tabel koleksi bergaya spreadsheet dengan ikon item, pencarian, dan filter Effects, Classes, NPCs |
| `mobs.html` | Daftar mob dengan rentang level, filter Type, dan pencarian nama, drop, atau lokasi |
| `mobs.html?mob=ID` | Halaman satu mob: level, attack, experience, type, item drop, dan lokasi |

### Jumlah data saat ini

| Data | Jumlah |
|---|---|
| Quest (rantai quest) | 285: Main 141, General 36, Recruit 28, Repeat 75, Legion 5 |
| Set koleksi | 281 (1.423 item) |
| Item koleksi bergambar | 1.133 dari 1.423 (274 nama item belum bergambar) |
| Mob | 654 |

## 4. Aturan tampilan

- Hanya tema gelap. Warna dari `color palette.png`: latar `#241f1c`, permukaan (kartu, tabel) `#2f2a27`.
- Warna aksen per bagian: Quest biru, Collection emas, Mobs hijau.
- Font: Newsreader untuk judul, Geist untuk teks (diambil dari Google Fonts).
- Teks antarmuka berbahasa Inggris; catatan RMT/BOT di footer dua bahasa.
- Filter berbentuk dropdown pilihan ganda dengan tombol **Clear**. Pilihan dalam satu dropdown berarti salah satu; antar dropdown harus terpenuhi semua.

## 5. Aturan data

**Quest**
- Satu halaman mewakili satu rantai quest yang terdiri dari beberapa langkah.
- Perapian teks quest dilakukan sekali saat impor; koreksi berikutnya langsung di Supabase.
- Quest Recruit yang berhadiah Summoning Book disembunyikan (aturan wiki lama, 3 quest).
- Label "Old WP quest" menandai quest yang memberi item koleksi senjata lama.

**Collection**
- Total collection effect dihitung database dari efek tiap set (view `collection_effect_totals`).
- Label "Event" atau "Aspi event" diberikan pada set yang punya biaya penukaran.
- Sel gabungan di tabel disimpulkan dari sel kosong: satu isi melebar ke bawah sampai isi berikutnya.

**Mobs**
- Sumbernya hasil pendataan Monster Book di game.
- Entri bernama "???" tidak ditampilkan.

## 6. Struktur folder

```
index.html, quest.html, collection.html, collection-list.html, mobs.html
assets/
  style.css            gaya semua halaman
  config.js            URL dan kunci publik Supabase (dibuat write_config.py)
  db.js                membaca dan membentuk data dari Supabase
  common.js            fungsi bersama (pencarian, dropdown filter, status memuat)
  home.js, quest.js, collection.js, mobs.js
  item-icons/          ikon 40x40 hasil ekstraksi dari client
  collection-icons/    gambar buatan sendiri (menggantikan ikon bawaan)
legal/                 halaman legal GinsengCounter
deploy/                konfigurasi nginx dan skrip deploy VPS
supabase/
  schema.sql           tabel dan aturan akses
  streamers.sql        tabel panel streamer beserta daftar awalnya
tools/
  serve.py             server pratinjau lokal (hanya menyajikan file web)
  write_config.py      membuat assets/config.js dari .env
  import_supabase.py   impor data awal dari wiki lama
  sync_icons.py        memasang gambar item ke Supabase
  extract_icons.py     mengambil ikon dari client (hanya membaca)
  quests.py, collection_sets.py, mobs.py, item_icons.py   pengolahan data
.env                   kunci Supabase, jangan dibagikan atau di-commit
missing-icons.csv      daftar item tanpa gambar
color palette.png      acuan warna
Atlantica WorldMap/    gambar peta, belum dipakai di web
```

`legal/` berisi halaman Beranda, Kebijakan Privasi, dan Ketentuan Layanan aplikasi **GinsengCounter**. Alamatnya terdaftar di Google, jadi nama file dan isinya jangan diubah tanpa alasan.

File yang perlu di-deploy hanya file `.html` serta folder `assets/` dan `legal/`.

## 7. Cara menjalankan

Kebutuhan: Python 3. `extract_icons.py` juga membutuhkan Pillow.

| Perintah | Kegunaan |
|---|---|
| `python tools/serve.py` | Pratinjau di http://127.0.0.1:5199/ |
| `python tools/write_config.py` | Setelah URL atau kunci publik di `.env` berubah |
| `python tools/sync_icons.py` | Setelah menambah gambar atau item (`--check` untuk melihat saja) |
| `python tools/extract_icons.py` | Mengambil ulang ikon dari client, lalu jalankan `sync_icons.py` |

### Mengedit data

Edit lewat **Table Editor** di dashboard Supabase; perubahan terlihat setelah halaman dimuat ulang.

| Hal | Aturan |
|---|---|
| Urutan langkah, item, drop | Kolom `position` |
| Misi dan hadiah item quest | Satu baris teks per misi atau item |
| Sel gabungan koleksi | Kosongkan sel untuk melanjutkan isi di atasnya |
| Efek set | Satu baris di `collection_set_effects` per efek; total ikut berubah otomatis |
| Filter NPC | Dihitung dari kolom `method`; kolom `npcs` di `collection_sets` tidak dipakai |
| Menyembunyikan quest | Centang `hidden` di tabel `quests` |

### Panel streamer

Edit tabel `streamers`: `name`, `description`, `youtube_url`, `tiktok_url`, dan `position` (angka kecil tampil lebih dulu). Ikon YouTube atau TikTok hanya muncul kalau link-nya diisi.

### Menambah gambar item

1. Cari nama item di `missing-icons.csv`.
2. Simpan gambar persegi (disarankan PNG 80x80) ke `assets/collection-icons/` dengan nama file dari kolom `file name`.
3. Jalankan `python tools/sync_icons.py`.

Item yang hanya berbeda awalan (`+7`, `+10`, `[All Grade]`) memakai satu gambar yang sama.

### Deploy ke VPS

Sebagai root, pertama kali:

```
git clone https://github.com/luminexrecon/aoeternalwikinew.git /root/aoeternalwikinew
bash /root/aoeternalwikinew/deploy/vps-deploy.sh
```

Setiap ada perubahan: push ke GitHub, lalu jalankan baris kedua lagi. Setelah itu purge cache di Cloudflare. Skrip menghapus wiki lama dan folder legal lama hanya setelah web baru terbukti menjawab; kalau gagal, keadaan sebelumnya dikembalikan.

## 8. Masalah yang diketahui

| Masalah | Keterangan |
|---|---|
| 3 efek tanpa angka | Dua "damage to boss" dan "Willpower Consumed on Teleport" tampil "-" |
| Salah ketik di quest Blue Guardian | Langkah "Secret Supplier" tertulis `EXP: 40,0000,000`; perbaiki di `quest_steps` (`reward_exp`, `reward_items`) |
| Teks misi dan hadiah quest | Spasi dan baris diperbaiki berbasis pola, sebagian kalimat mungkin masih janggal |
| Data quest Repeat tidak lengkap | Sebagian hanya punya judul dan NPC |
| Sel gabungan koleksi | Perlu dibandingkan dengan spreadsheet asli pada set yang isinya tidak merata, misalnya Baphomet Set Collection |
| Gambar item belum lengkap | Lihat `missing-icons.csv` |
| Ukuran unduhan | Per kunjungan sekitar 50-120 KB per bagian, halaman utama sekitar 260 KB; pantau kuota di dashboard Supabase |
| Folder belum memakai Git | Belum ada riwayat perubahan |

## 9. Supabase

| Bagian | Tabel |
|---|---|
| Quest | `quests`, `quest_steps` |
| Collection | `collection_effects`, `collection_sets`, `collection_set_effects`, `collection_items` |
| Mobs | `mobs`, `mob_drops`, `mob_locations` |
| Halaman utama | `streamers` (dibuat oleh `supabase/streamers.sql`) |

- Supabase adalah sumber data utama. Publik hanya bisa membaca; pengeditan lewat dashboard.
- `collection_effects` menentukan nama dan urutan efek; angka lamanya tidak lagi ditampilkan.
- `python tools/import_supabase.py --replace` **menghapus semua baris** lalu mengimpor ulang dari wiki lama, sehingga editan di dashboard hilang. Jangan dipakai lagi tanpa alasan.
- Secret key hanya ada di `.env` lokal. Tidak boleh masuk ke file web, repository, hasil deploy, atau chat.

## 10. Langkah berikutnya

1. Tinjau semua halaman dengan data dari Supabase.
2. Lengkapi gambar item yang masih kosong.
3. Perbaiki data yang janggal langsung di Supabase.
4. Tentukan cara deploy. Wiki lama masih berjalan terpisah; hasil baru ditinjau dulu sebelum dipublikasikan.
