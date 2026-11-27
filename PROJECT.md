# Atlantica Eternal Wiki

> Diperbarui 27 November 2026. Web sudah live.

| | |
|---|---|
| Web | https://aoeternalwiki.my.id/ |
| Repository | https://github.com/luminexrecon/aoeternalwikinew (publik, cabang `main`) |
| Data | Supabase |
| Pembuat | **[CC]AfterMath** |

## 1. Ringkasan

Wiki komunitas untuk server **Atlantica Eternal INA**, dibangun ulang dari wiki lama dengan tampilan yang lebih sederhana dan nyaman di mata. Web berupa halaman statis yang membaca data langsung dari Supabase.

Isi utamanya tiga bagian: **Quest**, **Collection** (beserta Collection effect), dan **Mobs info**.

**Sasaran pengguna:** pemain game ini. Karena gamenya di PC, wiki dirancang untuk dibuka di PC; tampilan HP bukan prioritas.

**Tidak dibawa dari wiki dan landing page lama:** ledger Class, Mercenary, Craft Calculator, Event, dan lainnya; price list GCash dan tombol Contact GM; panduan Giveaway Overlay.

## 2. Status

| Bagian | Status |
|---|---|
| Halaman utama | Selesai, live |
| Quest | Selesai, live (template sudah disetujui) |
| Collection effect dan Collection list | Selesai, live |
| Mobs info | Selesai, live |
| Banned List | Selesai, data masih 100 nick contoh |
| Halaman legal GinsengCounter | Selesai, live |
| Database Supabase | Terpasang, dipakai semua halaman |
| Deploy ke VPS | Selesai; wiki lama sudah diganti |

## 3. Halaman

| Alamat | Isi |
|---|---|
| `/` | Gambar karakter, tombol Download Game dan Buy GCash, panel streamer, running text RMT/BOT, pencarian gabungan, dan tiga kartu menuju tiap bagian |
| `/quest` | Daftar quest per kategori, urut level, dengan pencarian |
| `/quest?chain=ID` | Halaman satu quest: level, NPC, lokasi, total hadiah, dan langkah berurutan |
| `/collection` | Total collection effect (29 efek untuk All Classes, Melee, Range, Mage) dengan tombol ke daftar koleksi |
| `/collection-list` | Tabel koleksi bergaya spreadsheet dengan ikon item, pencarian, dan filter Effects, Classes, NPCs |
| `/mobs` | Daftar mob dengan rentang level, filter Type, dan pencarian nama, drop, atau lokasi |
| `/mobs?mob=ID` | Halaman satu mob: level, attack, experience, type, item drop, dan lokasi |
| `/banned` | Tabel pemain yang di-banned: Nick, Guild, Nation, Case, Status, dengan pencarian. Menampilkan 25 baris; kalau lebih, daftar berjalan sendiri dan berhenti saat disorot kursor. Saat mencari, hasilnya diam dan bisa digulir manual |
| `/legal/homepage`, `/legal/privacy`, `/legal/terms` | Beranda, Kebijakan Privasi, dan Ketentuan Layanan aplikasi GinsengCounter; ditautkan di footer |

Alamat tampil tanpa `.html`; alamat berakhiran `.html` dialihkan otomatis. Halaman legal tetap menjawab juga di alamat `.html` karena alamat itu terdaftar di Google.

Alamat lama `/wiki/` dan `/howtouseoverlay/` diarahkan ke halaman utama.

### Jumlah data saat ini

| Data | Jumlah |
|---|---|
| Quest yang tampil (rantai quest) | 285: Main 141, General 36, Recruit 28, Repeat 75, Legion 5 |
| Langkah quest | 2.324 |
| Set koleksi | 281 (1.423 item) |
| Item koleksi bergambar | 1.408 dari 1.423 (11 nama item belum bergambar, 4 baris tanpa nama) |
| Mob | 654, dengan 5.866 drop |
| Streamer | 10 |
| Nick banned | 100 (contoh, berawalan `Dummy`) |

## 4. Aturan tampilan

- Hanya tema gelap. Warna dari `color palette.png`: latar `#241f1c`, permukaan (kartu, tabel) `#2f2a27`.
- Warna aksen per bagian: Quest biru, Collection emas, Mobs hijau.
- Font: Newsreader untuk judul, Geist untuk teks (diambil dari Google Fonts).
- Teks antarmuka berbahasa Inggris. Peringatan RMT/BOT dua bahasa: berjalan di halaman utama, di footer pada halaman lain.
- Filter berbentuk dropdown pilihan ganda dengan tombol **Clear**. Pilihan dalam satu dropdown berarti salah satu; antar dropdown harus terpenuhi semua.

## 5. Mengedit data

Edit lewat **Table Editor** di dashboard Supabase; perubahan terlihat setelah halaman dimuat ulang, tanpa deploy.

| Bagian | Tabel |
|---|---|
| Quest | `quests`, `quest_steps` |
| Collection | `collection_effects`, `collection_sets`, `collection_set_effects`, `collection_items` |
| Mobs | `mobs`, `mob_drops`, `mob_locations` |
| Panel streamer | `streamers` |
| Banned List | `banned_users` |

**Aturan umum**

| Hal | Aturan |
|---|---|
| Urutan langkah, item, efek, drop, streamer | Kolom `position` (angka kecil tampil lebih dulu) |
| Hak akses | Publik hanya bisa membaca; pengeditan hanya lewat dashboard |

**Quest**
- Satu baris di `quests` adalah satu rantai quest; langkahnya di `quest_steps`.
- Misi dan hadiah item: satu baris teks per misi atau item (`Nama ×2` supaya bisa dijumlahkan).
- Centang `hidden` untuk menyembunyikan quest. Saat impor, quest Recruit berhadiah Summoning Book disembunyikan (3 quest).
- Label "Old WP quest" diisi di kolom `tag`.

**Collection**
- Total Collection effect dihitung otomatis dari `collection_set_effects` (view `collection_effect_totals`). Kolom `total_*` di `collection_effects` tidak dipakai.
- Menambah koleksi: isi `collection_sets`, lalu `collection_items`, lalu `collection_set_effects`. Set tanpa item tidak tampil di daftar.
- `class` hanya `All Classes`, `Melee`, `Range`, atau `Mage`. `effect` harus sama persis dengan nama di `collection_effects`. `value` berupa angka.
- Sel gabungan: kosongkan sel untuk melanjutkan isi di atasnya.
- Label "Event" atau "Aspi event" diisi di kolom `tag`.
- Filter NPC dihitung dari kolom `method`; kolom `npcs` di `collection_sets` tidak dipakai.

**Banned List**
- Satu baris satu pemain: `nick`, `guild`, `nation`, `case_detail` (kolom Case di web), `status`.
- `status` dipilih dari daftar: `Permanent` atau `30 Days`; wajib diisi.
- Nick yang sama tidak bisa dimasukkan dua kali.
- Urutan di halaman otomatis menurut abjad.
- Data contoh berawalan `Dummy`. Hapus lewat SQL Editor: `delete from public.banned_users where nick like 'Dummy%';`

**Panel streamer**
- Kolom `name`, `description`, `youtube_url`, `tiktok_url`, `position`.
- Ikon YouTube atau TikTok hanya muncul kalau link-nya diisi.

## 6. Struktur folder

```
index.html, quest.html, collection.html, collection-list.html, mobs.html, banned.html
assets/
  style.css            gaya semua halaman
  config.js            URL dan kunci publik Supabase (dibuat write_config.py)
  db.js                membaca dan membentuk data dari Supabase
  common.js            fungsi bersama (pencarian, dropdown filter, status memuat)
  home.js, quest.js, collection.js, mobs.js, banned.js, streamers.js
  hero/                gambar karakter halaman utama
  streamers/           logo YouTube dan TikTok
  item-icons/          ikon 40x40 hasil ekstraksi dari client
  collection-icons/    gambar buatan sendiri (menggantikan ikon bawaan)
legal/                 halaman legal GinsengCounter
deploy/                konfigurasi nginx dan skrip deploy VPS
supabase/
  schema.sql           tabel utama dan aturan akses
  streamers.sql        tabel panel streamer beserta daftar awalnya
  banned.sql           tabel Banned List beserta 100 nick contoh
  banned_columns.sql   kolom guild, nation, case, status (dijalankan setelah banned.sql)
tools/
  serve.py             server pratinjau lokal (hanya menyajikan file web)
  write_config.py      membuat assets/config.js dari .env
  sync_icons.py        memasang gambar item ke Supabase
  extract_icons.py     mengambil ikon dari client (hanya membaca)
  export_all_icons.py  mengekspor semua ikon client ke folder "collection icon"
  icon_aliases.json    nama koleksi yang ditulis berbeda dengan nama item di client
  client_items.py      membaca nama item dari client terkini dan dump lama
  import_supabase.py   impor data awal dari wiki lama
  quests.py, collection_sets.py, mobs.py, item_icons.py   pengolahan data
.env                   kunci Supabase; tidak ikut ke repository
missing-icons.csv      daftar item tanpa gambar
collection icon/       semua ikon client (classified, unclassified); tidak ikut ke repository
color palette.png      acuan warna
Atlantica WorldMap/    gambar peta, belum dipakai; tidak ikut ke repository
```

`legal/` adalah halaman aplikasi **GinsengCounter** yang alamatnya terdaftar di Google, jadi nama file dan isinya jangan diubah tanpa alasan.

## 7. Cara kerja sehari-hari

Kebutuhan di PC: Python 3. `extract_icons.py` juga membutuhkan Pillow.

| Perintah | Kegunaan |
|---|---|
| `python tools/serve.py` | Pratinjau di http://127.0.0.1:5199/ |
| `python tools/write_config.py` | Setelah URL atau kunci publik di `.env` berubah |
| `python tools/sync_icons.py` | Setelah menambah gambar atau item (`--check` untuk melihat saja) |
| `python tools/extract_icons.py` | Mengambil ulang ikon dari client, lalu jalankan `sync_icons.py` |

### Menambah gambar item

1. Cari nama item di `missing-icons.csv`.
2. Simpan gambar persegi (disarankan PNG 80x80) ke `assets/collection-icons/` dengan nama file dari kolom `file name`.
3. Jalankan `python tools/sync_icons.py`.
4. Commit, push, lalu deploy supaya gambarnya ada di server.

Item yang hanya berbeda awalan (`+7`, `+10`, `[All Grade]`) memakai satu gambar yang sama.

Kalau nama koleksi beda ejaan dengan item di client, tambahkan baris di `tools/icon_aliases.json` (`"nama-file-tanpa-png": "Nama Item di Client"`), lalu jalankan `extract_icons.py` dan `sync_icons.py`.

### Deploy

Untuk perubahan tampilan, kode, atau gambar: commit dan push ke GitHub, lalu jalankan di VPS sebagai root:

```
bash /root/aoeternalwikinew/deploy/vps-deploy.sh
```

Setelah itu purge cache di Cloudflare. Skrip memeriksa halaman setelah memasang; kalau gagal, keadaan sebelumnya dikembalikan.

Pemasangan di server baru:

```
git clone https://github.com/luminexrecon/aoeternalwikinew.git /root/aoeternalwikinew
bash /root/aoeternalwikinew/deploy/vps-deploy.sh
```

Server menyajikan file `.html` serta folder `assets/` dan `legal/` saja.

## 8. Keamanan

- Secret key Supabase hanya ada di `.env` lokal. Tidak boleh masuk ke file web, repository, hasil deploy, atau chat.
- `assets/config.js` hanya berisi URL dan kunci publik; yang boleh dilakukan pengunjung ditentukan aturan akses di database.
- `python tools/import_supabase.py --replace` **menghapus semua baris** lalu mengimpor ulang dari wiki lama, sehingga editan di dashboard hilang. Jangan dipakai lagi tanpa alasan.
- Detail akses server tidak dicatat di repository ini.

## 9. Masalah yang diketahui

| Masalah | Keterangan |
|---|---|
| Cache CSS dan JavaScript 4 jam | Cloudflare perlu diatur: Caching, Configuration, Browser Cache TTL, **Respect Existing Headers**. Sampai itu diubah, sebagian pengunjung bisa melihat tampilan campuran setelah update |
| 3 efek tanpa angka | Dua "damage to boss" dan "Willpower Consumed on Teleport" tampil "-" |
| Salah ketik di quest Blue Guardian | Langkah "Secret Supplier" tertulis `EXP: 40,0000,000`; perbaiki di `quest_steps` (`reward_exp`, `reward_items`) |
| Teks misi dan hadiah quest | Spasi dan baris diperbaiki berbasis pola, sebagian kalimat mungkin masih janggal |
| Data quest Repeat tidak lengkap | Sebagian hanya punya judul dan NPC |
| Sel gabungan koleksi | Perlu dibandingkan dengan spreadsheet asli pada set yang isinya tidak merata, misalnya Baphomet Set Collection |
| Gambar item belum lengkap | Lihat `missing-icons.csv` |
| Tombol Buy GCash | Tautan `wa.me/richlucky` dibawa dari landing page lama; perlu dicoba |
| Ukuran unduhan | Per kunjungan sekitar 50-120 KB per bagian, halaman utama sekitar 260 KB; pantau kuota di dashboard Supabase |

## 10. Langkah berikutnya

1. Atur Browser Cache TTL di Cloudflare.
2. Perbaiki data yang janggal langsung di Supabase.
3. Lengkapi gambar item yang masih kosong.
4. Putuskan apakah price list GCash perlu dibawa ke web baru.
5. Pertimbangkan cadangan data Supabase secara berkala.
