# Atlantica Eternal Wiki

> Diperbarui 1 Desember 2026. Web sudah live, termasuk forum Discussion (login email dan Discord) dan halaman Auction untuk bid lelang live stream dengan Ginseng.

| | |
|---|---|
| Web | https://aoeternalwiki.my.id/ |
| Repository | https://github.com/luminexrecon/aoeternalwikinew (publik, cabang `main`) |
| Data | Supabase |
| Pembuat | **[CC]AfterMath** |
| Kontributor | **[CC]OneJugo** (New Player Guide; GitHub `rosyiid1440`, pull request #1) |

## 1. Ringkasan

Wiki komunitas untuk server **Atlantica Eternal INA**, dibangun ulang dari wiki lama dengan tampilan yang lebih sederhana dan nyaman di mata. Web berupa halaman statis yang membaca data langsung dari Supabase.

Isi utamanya **Quest**, **Collection** (beserta Collection effect), **Mobs info**, **NPC Exchange**, **Guide** pemain baru, dan jadwal event harian.

**Sasaran pengguna:** pemain game ini. Karena gamenya di PC, wiki dirancang untuk dibuka di PC; tampilan HP bukan prioritas.

**Tidak dibawa dari wiki dan landing page lama:** ledger Class, Mercenary, Craft Calculator, daftar Event (hanya jadwal hariannya yang dibawa), dan lainnya; price list GCash dan tombol Contact GM; panduan Giveaway Overlay.

## 2. Status

| Bagian | Status |
|---|---|
| Halaman utama | Selesai, live |
| Quest | Selesai, live (template sudah disetujui) |
| Collection effect dan Collection list | Selesai, live |
| Mobs info | Selesai, live |
| NPC Exchange | Selesai, live |
| Banned List | Selesai, live dengan data asli |
| Guide pemain baru | Selesai, live |
| Jadwal event harian | Selesai, live, dibaca dari Supabase |
| Badge pengunjung | Selesai, live (GoatCounter) |
| Source koleksi per paket | 24 set guide selesai; set lain belum diperiksa |
| Discussion (forum) | Live; semua orang bisa membaca, pendaftaran terbuka (lihat bagian 10) |
| Auction (bid lelang live stream) | Live; satu lelang sudah dijalankan di web asli (lihat bagian 11) |
| Wiki Tracker (aplikasi offline untuk melacak collection) | Dua ZIP (Windows 64 dan 32-bit) di GitHub Releases; tautan live di kartu Collection dan `/collection`. Kodenya proyek terpisah: github.com/luminexrecon/aoewikitracker |
| Halaman legal GinsengCounter | Selesai, live |
| Performa antar halaman | Selesai, live (lihat bagian 3) |
| Database Supabase | Terpasang, dipakai semua halaman |
| Deploy ke VPS | Selesai; wiki lama sudah diganti |

## 3. Halaman

| Alamat | Isi |
|---|---|
| `/` | Logo bergerak bertulisan [CC]AfterMath (diklik menuju YouTube @aftermathaoe), tombol Download Game dan Buy GCash, panel streamer, running text RMT/BOT, pencarian gabungan dengan gambar Auto Click (berkelap-kelip; Auto Click diizinkan di server; diklik membuka WhatsApp penjualnya) di sampingnya, dan tiga kartu menuju tiap bagian. Selama lelang berjalan, banner **Live auction** muncul di bawah jadwal event |
| `/quest` | Daftar quest per kategori, urut level, dengan pencarian |
| `/quest?chain=ID` | Halaman satu quest: level, NPC, lokasi, total hadiah, dan langkah berurutan |
| `/collection` | Total collection effect (29 efek untuk All Classes, Melee, Range, Mage) dengan tombol ke daftar koleksi dan baris "Offline tracker app" (dua tautan ke halaman rilis `version-1-64bit` dan `version-1-32bit` di repository aoewikitracker). Baris yang sama ada di kartu Collection halaman utama. Tautan ke halaman rilis, jadi mengganti ZIP di rilis yang sama tidak perlu mengubah wiki; hanya nama tag baru yang perlu. Alamatnya ada di `index.html` dan `assets/collection.js` |
| `/collection-list` | Tabel koleksi bergaya spreadsheet dengan ikon item, pencarian, dan filter Effects, Classes, NPCs. Source yang menyebut NPC penukaran bisa disorot (muncul kotak detail dari NPC Exchange) dan diklik menuju barisnya |
| `/mobs` | Daftar mob dengan rentang level, filter Type, dan pencarian nama, drop, atau lokasi |
| `/mobs?mob=ID` | Halaman satu mob: level, attack, experience, type, item drop, dan lokasi |
| `/exchange` | Daftar tukar item per NPC dan tab: item, bahan, jumlah, batas tukar. Pencarian dua arah: didapat dari NPC mana, dan bisa ditukar jadi apa. Klik nama bahan untuk mencarinya |
| `/banned` | Tabel pemain yang pernah di-banned: Nick, Guild, Nation, Case, Status, dengan pencarian. Menampilkan 25 baris; kalau lebih, daftar berjalan sendiri dan berhenti saat disorot kursor. Saat mencari, hasilnya diam dan bisa digulir manual. Hanya baris di sekitar layar yang dibuat, jadi pencarian bawaan browser (Ctrl+F) tidak menjangkau semua nick |
| `/guide` | New Player Guide: 24 set koleksi pilihan untuk Magic Damage dan Earned Exp, dengan source, harga, total bonus, filter bonus dan kelas, serta pencarian |
| `/auction` | Lelang live stream: item, bid tertinggi, hitung mundur, login YouTube, ikut lelang, bid, dan hasil lelang terakhir |
| `/auction-privacy` | Kebijakan privasi lelang web (bahasa Indonesia) |
| `/legal/homepage`, `/legal/privacy`, `/legal/terms` | Beranda, Kebijakan Privasi, dan Ketentuan Layanan aplikasi GinsengCounter; ditautkan di footer |

Alamat tampil tanpa `.html`; alamat berakhiran `.html` dialihkan otomatis. Halaman legal tetap menjawab juga di alamat `.html` karena alamat itu terdaftar di Google.

Alamat lama `/wiki/` dan `/howtouseoverlay/` diarahkan ke halaman utama.

### Bagian yang tampil di semua halaman

| Bagian | Keterangan |
|---|---|
| Menu | NPC Exchange, Guide, Banned List, Discussion, Auction. Quest, Collection, dan Mobs dibuka lewat tiga kartu di halaman utama (klik judul wiki untuk kembali). Satu baris pada lebar di atas 1010 px |
| Tombol Saweria | Berkelap-kelip (cahaya emas dan dua bintang); diam kalau animasi dimatikan di perangkat |
| Badge pengunjung | "Pengunjung" dan angkanya, di sebelah Saweria |
| Jadwal event | Di bawah menu: hitung mundur, tanda "Now" untuk yang sedang berlangsung, bingkai emas untuk yang paling dekat. Jam WIB; pengunjung di zona lain juga melihat jam setempat |
| Footer | Pembuat dan kontributor |

Halaman legal hanya memakai menu dan tombol Saweria: tanpa badge, jadwal, dan penghitung pengunjung.

### Badge pengunjung

- Dihitung [GoatCounter](https://www.goatcounter.com/) (kode `luminexrecon`); dashboard: `luminexrecon.goatcounter.com`. Opsi **Allow adding visitor counts on your website** harus tetap aktif.
- Yang dihitung adalah kunjungan, bukan jumlah orang. Angkanya bisa tertunda sampai 4 jam.
- Pemblokir iklan bisa menyembunyikan badge dan membuat kunjungan tidak terhitung. Pratinjau lokal tidak dihitung.
- Cloudflare Web Analytics juga aktif otomatis; angkanya hanya terlihat di dashboard Cloudflare.

### Performa

Dikerjakan dan diukur 28 November 2026.

| Perubahan | Hasil |
|---|---|
| Halaman utama hanya mengambil angka untuk kartunya; data lengkap untuk pencarian baru diambil ketika kotak pencarian dipakai | Dibuka lagi: unduhan 254 KB menjadi 8 KB |
| Ikon di luar layar tidak diminta (`loading` harus dipasang sebelum `src`) | Collection list dibuka lagi: 5.779 KB menjadi 49 KB |
| Gambar Saweria menjadi WebP 294x80 | 60 KB menjadi 7,6 KB |
| Banned List hanya membuat baris di sekitar layar | Elemen halaman 26.530 menjadi 757; jeda mengetik 0,17-0,3 detik menjadi sekitar 0,01 detik |

Menyimpan salinan data di browser (tampil dulu, diperbarui belakangan) **ditolak** karena dianggap tidak aman. Semua halaman membaca langsung dari Supabase, jadi hasil edit langsung terlihat.

### Jumlah data saat ini

| Data | Jumlah |
|---|---|
| Quest yang tampil (rantai quest) | 285: Main 141, General 36, Recruit 28, Repeat 75, Legion 5 |
| Langkah quest | 2.324 (satu tanpa judul, jadi halaman utama menulis 2.323) |
| Set koleksi | 285 (1.436 item) |
| Item koleksi bergambar | 1.425 dari 1.436 |
| Mob | 654, dengan 5.866 drop |
| NPC Exchange | 39 NPC, 1.521 penukaran |
| Streamer | 11 |
| Jadwal event | 7 |
| Nick di Banned List | 1.891: 1.884 Permanent, 7 Released |

## 4. Aturan tampilan

- Hanya tema gelap. Warna dari `color palette.png`: latar `#241f1c`, permukaan (kartu, tabel) `#2f2a27`.
- Warna aksen per bagian: Quest biru, Collection emas, Mobs hijau.
- Font: Newsreader untuk judul, Geist untuk teks (diambil dari Google Fonts).
- Teks antarmuka berbahasa Inggris (kecuali label badge "Pengunjung"). Peringatan RMT/BOT dua bahasa: berjalan di halaman utama, di footer pada halaman lain.
- Teks halaman tidak bisa diblok; kolom isian tetap bisa.
- Filter berbentuk dropdown pilihan ganda dengan tombol **Clear**. Pilihan dalam satu dropdown berarti salah satu; antar dropdown harus terpenuhi semua.

## 5. Mengedit data

Edit lewat **Table Editor** di dashboard Supabase; perubahan terlihat setelah halaman dimuat ulang, tanpa deploy.

| Bagian | Tabel |
|---|---|
| Quest | `quests`, `quest_steps` |
| Collection | `collection_effects`, `collection_sets`, `collection_set_effects`, `collection_items` |
| Mobs | `mobs`, `mob_drops`, `mob_locations` |
| NPC Exchange | `exchange_npcs`, `exchange_items` |
| Panel streamer | `streamers` |
| Banned List | `banned_users` |
| Jadwal event | `daily_events` |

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
- Sel gabungan: kosongkan sel untuk melanjutkan isi di atasnya. Sumber yang belum diketahui ditulis `?`, jangan dikosongkan, supaya tidak ikut sel di atasnya.
- Label "Event" atau "Aspi event" diisi di kolom `tag`.
- Filter NPC dihitung dari kolom `method`; kolom `npcs` di `collection_sets` tidak dipakai. Daftar pilihannya hanya NPC di Gate Rome, diatur di `NPCS` pada `assets/db.js`; yang belum punya koleksi tetap ditampilkan.
- Kotak detail source mencocokkan nama NPC di `method` (harus sama dengan nama di `exchange_npcs`, ejaan lain didaftarkan di `NPC_SPELLINGS`), lalu nama item; kalau namanya beda, harga yang sama (`Nama Bahan x2500` di `cost` atau `gc_cost`).

**Source per paket** (disepakati 29 November 2026, sudah diterapkan pada 24 set guide)

| Keadaan | Cara menulis |
|---|---|
| Satu penukaran memberi beberapa item | Satu sel gabungan berisi tepat item tersebut; nama paket dalam kurung di baris kedua `cost`, misalnya `Rose x6000` lalu `(Succubus Dress Box)` |
| Item dijual satuan | Sel sendiri |
| Dijual satuan dan juga paket | Harga satuan, ditambah keterangan paketnya |
| Box acak atau box pilihan | Diberi keterangan sendiri; jangan ditulis seolah mendapat semua isi |

Nama dalam kurung harus sama dengan `item` di `exchange_items`, supaya tautan di guide membuka barisnya.

**Update game 3 Desember 2026** (live dan sudah dicek 4 Desember 2026)
- Empat set koleksi baru, ID 281-284 (`supabase/new_sets_2026_12.sql`): Collection: Vanguard, Collecting Chroma Fan Scarves, Sylvia's Bow Collection, Collecting Sylvia's Armor.
- Source Vanguard: Avangard Costume Box (headgear dan suit), Decoration Box (jet), Mount Box (kendaraan), masing-masing 500GC, tanpa pity. Sylvia's Armor: Sylvia Premium Package 80,000GC (mercenary dan armor). Chroma Fan Scarves dan Sylvia's Bow masih `?`.
- Item dan efek diambil dari tabel koleksi client game, `Item/ItemCollectSetInfo.ndt` (hanya dibaca). ID barisnya di bagian akhir tidak sama dengan ID wiki, jadi cocokkan lewat nama item. Set "Golden Acorn Scout" ada di tabel itu tetapi belum dimasukkan.
- Bookworm Ariana (`supabase/bookworm_ariana_2026_12.sql`): tab `Event 1` berisi 23 buku (20 baru, ikon dipotong dari client), `Event 2` 105. Game menampilkan tiga tab "Event"; web dua.
- Urutan kalau update menambah gambar: push, deploy sampai `== done`, purge Cloudflare, baru jalankan SQL. Gambar yang diminta sebelum ada di server tersimpan sebagai 404 di cache sampai di-purge.
- Setelah data koleksi berubah, buat ulang `data.pack` dan ZIP Wiki Tracker, lalu unggah ke GitHub Releases.

**Guide pemain baru**
- Data dibaca dari tabel Collection dan NPC Exchange, jadi koreksi dilakukan di Supabase, bukan di JavaScript.
- Daftar 24 set ditulis menurut ID di `assets/guide.js`; ejaan nama yang berbeda antara kedua tabel dicocokkan di `assets/guide-data.js`.
- Item dalam satu sel gabungan tanpa penukaran senama menampilkan source satu kali. Kalau harganya menyebut paket, tautan "See ..." membuka tab dan menandai baris paket tersebut.

**Jadwal event**
- Satu baris di `daily_events` satu event: `name`, `start_times_wib` (jam WIB 24 jam dipisah koma, misalnya `07:00, 10:00`), `duration_minutes` (kosong kalau tidak diketahui; event hanya dihitung mundur), `position`.
- Jam yang salah format ditolak saat disimpan. Sampai 7 event tampil satu baris.

**NPC Exchange**
- NPC di `exchange_npcs`: `name`, `is_event` (label Event), `hidden` (centang untuk menyembunyikan). Kolom `id` dipakai di alamat halaman. NPC tanpa baris tidak tampil.
- Satu baris di `exchange_items` satu penukaran: `item`, `material`, `amount`, `exchange_limit`, `level_range`, `reset_time`, `tab`, `position`.
- `tab` adalah nama tab di web (misalnya `Event 1`); urutan tab mengikuti baris pertamanya.
- `amount` kosong tampil `?`. `Gold` dan poin (`AoA Points`, `Guild Points`, `Battle Points`, `Fishing Points`, `AT Points`) ditulis persis seperti itu.
- `position` berkelipatan 10 supaya baris bisa disisipkan; baris baru otomatis di urutan terakhir.
- `icon` berisi alamat gambar, misalnya `assets/exchange-icons/oriharukon.png`; kosong tampil sebagai kotak.
- Data awal disalin dari screenshot game dan masuk lewat `supabase/exchange.sql`.

**Banned List**
- Satu baris satu pemain: `nick`, `guild`, `nation`, `case_detail` (kolom Case di web), `status`.
- `status` dipilih dari daftar: `Permanent`, `30 Days`, atau `Released` (masa 30 hari sudah lewat dan tidak kena lagi); wajib diisi.
- Nick yang sama tidak bisa dimasukkan dua kali.
- Urutan di halaman otomatis menurut abjad.
- Tanggal ban disimpan di kolom `banned_on`, belum ditampilkan di web.
- Data awal berasal dari kumpulan pengumuman ban (`banned list/banned list`, hanya di komputer lokal), diolah `tools/banned_build.py` menjadi `supabase/banned_list.sql`.
- Aturan pengolahan: ban 30 hari menjadi `Released` kalau nick tidak muncul lagi di baris sesudahnya, dan `Permanent` kalau muncul; ban lain, termasuk 3 bulan dan yang tanpa lama hukuman, `Permanent`. Nick yang muncul berulang digabung.
- Menambah ban baru: lewat Table Editor, atau tambahkan ke file pengumuman lalu jalankan skrip dan SQL-nya lagi (menjalankan ulang menimpa kasus, status, dan tanggal nick yang ada di file).

**Panel streamer**
- Kolom `name`, `description`, `youtube_url`, `tiktok_url`, `position`.
- Ikon YouTube atau TikTok hanya muncul kalau link-nya diisi.

## 6. Struktur folder

```
index.html, quest.html, collection.html, collection-list.html, mobs.html, exchange.html, banned.html, guide.html
README.md              salinan catatan ini yang disunting di GitHub; tidak diperbarui otomatis
discussion.html, account.html   forum dan akun
auction.html, auction-privacy.html   lelang web dan privasinya
assets/
  style.css            gaya semua halaman
  config.js            URL dan kunci publik Supabase (dibuat write_config.py)
  db.js                membaca dan membentuk data dari Supabase
  common.js            fungsi bersama (pencarian, dropdown filter, status memuat)
  home.js, quest.js, collection.js, mobs.js, exchange.js, banned.js, streamers.js
  source-card.js       kotak detail source di Collection list
  guide.js, guide-data.js, guide.css   halaman guide
  events.js            jadwal event di bawah menu
  visitors.js          badge pengunjung
  count.js             skrip GoatCounter, disimpan sendiri (lisensi ISC)
  discussion.js, discussion-dashboard.js, discussion-media.js, discussion.css   halaman forum
  forum-api.js, forum-account.js, forum-rules.js   login, halaman akun, dan aturan forum
  auction.js, auction.css          halaman Auction
  auction-live.js                  sambungan ke server lelang (dipakai halaman Auction dan banner)
  auction-banner.js                banner lelang di halaman utama
  hero/                gambar karakter lama halaman utama (tidak dipakai lagi)
  logo/                lapisan logo bergerak di halaman utama
  promo/               gambar di samping pencarian halaman utama
  streamers/           logo YouTube dan TikTok
  saweria.webp         tombol Saweria di semua halaman
  item-icons/          ikon 40x40 hasil ekstraksi dari client
  exchange-icons/      ikon NPC Exchange, dipotong dari screenshot
  collection-icons/    gambar buatan sendiri (menggantikan ikon bawaan)
legal/                 halaman legal GinsengCounter
deploy/                konfigurasi nginx dan skrip deploy VPS
supabase/
  schema.sql           tabel utama dan aturan akses
  streamers.sql        tabel panel streamer beserta daftar awalnya
  exchange.sql         tabel NPC Exchange beserta data awalnya
  collection_fixes.sql perbaikan harga dan salah ketik koleksi (sudah dijalankan)
  banned.sql           tabel Banned List beserta 100 nick contoh
  banned_columns.sql   kolom guild, nation, case, status (dijalankan setelah banned.sql)
  banned_list.sql      data asli Banned List (sudah dijalankan); hanya di komputer lokal
  daily_events.sql     tabel jadwal event beserta isinya (sudah dijalankan)
  forum.sql            tabel, aturan, dan fungsi forum (sudah dijalankan)
  forum_check.sql      pemeriksaan hak akses database, hanya membaca
  functions/forum-upload/index.ts   fungsi server pemeriksa gambar forum (Edge Function)
  royal_chess_fixes.sql, spring_cherry_blossoms.sql,
  guide_packs.sql, succubus_spy_sources.sql   perbaikan data koleksi (sudah dijalankan)
  new_sets_2026_12.sql, bookworm_ariana_2026_12.sql   update game Desember 2026 (sudah dijalankan)
tools/
  serve.py             server pratinjau lokal (hanya menyajikan file web)
  write_config.py      membuat assets/config.js dari .env
  sync_icons.py        memasang gambar item ke Supabase
  extract_icons.py     mengambil ikon dari client (hanya membaca)
  export_all_icons.py  mengekspor semua ikon client ke folder "collection icon"
  icon_aliases.json    nama koleksi yang ditulis berbeda dengan nama item di client
  exchange_build.py    membuat exchange.sql dan ikon dari daftar di tools/exchange
  exchange/            daftar NPC Exchange yang disalin dari screenshot
  logo_text.py         membuat teks melingkar logo dari mylogo/Asset 5.png (hanya lokal)
  banned_build.py      menyusun banned_list.sql dari file pengumuman ban (hanya lokal)
  client_items.py      membaca nama item dari client terkini dan dump lama
  guide-*.test.cjs     tes guide
  guide-verification.md   catatan pemeriksaan data guide dari kontributor
  import_supabase.py   impor data awal dari wiki lama
  quests.py, collection_sets.py, mobs.py, item_icons.py   pengolahan data
.env                   kunci Supabase; tidak ikut ke repository
missing-icons.csv      daftar item tanpa gambar
collection icon/       semua ikon client (classified, unclassified); tidak ikut ke repository
color palette.png      acuan warna
Atlantica WorldMap/    gambar peta, belum dipakai; tidak ikut ke repository
NPC EXCHNAGE LIST/     screenshot NPC Exchange (memuat chat dan nick pemain); tidak ikut ke repository
```

`legal/` adalah halaman aplikasi **GinsengCounter** yang alamatnya terdaftar di Google, jadi nama file dan isinya jangan diubah tanpa alasan.

## 7. Cara kerja sehari-hari

Kebutuhan di PC: Python 3. `extract_icons.py` juga membutuhkan Pillow; tes guide membutuhkan Node.js.

| Perintah | Kegunaan |
|---|---|
| `python tools/serve.py` | Pratinjau di http://127.0.0.1:5199/ |
| `node --test tools/guide-data.test.cjs tools/guide-data-extra.test.cjs tools/guide-totals.test.cjs` | Setelah mengubah kode guide |
| `python tools/write_config.py` | Setelah URL atau kunci publik di `.env` berubah |
| `python tools/sync_icons.py` | Setelah menambah gambar atau item (`--check` untuk melihat saja) |
| `python tools/extract_icons.py` | Mengambil ulang ikon dari client, lalu jalankan `sync_icons.py` |
| `python tools/exchange_build.py` | Hanya untuk menyusun data awal NPC Exchange dari screenshot; setelah SQL dijalankan, edit di Supabase |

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

Kalau mengubah file CSS atau JavaScript, naikkan angka `?v=` di semua halaman yang memakainya (file yang belum punya diberi `?v=2`), supaya browser tidak memakai salinan lama.

Pemasangan di server baru:

```
git clone https://github.com/luminexrecon/aoeternalwikinew.git /root/aoeternalwikinew
bash /root/aoeternalwikinew/deploy/vps-deploy.sh
```

Server menyajikan file `.html` serta folder `assets/` dan `legal/` saja.

### Perubahan dari GitHub

- Ambil dulu perubahan di GitHub sebelum push; `README.md` pernah diedit langsung di sana.
- Pull request dari orang lain dibaca dulu seluruhnya sebelum digabung, terutama perubahan di `deploy/` karena skripnya berjalan sebagai root.

## 8. Keamanan

- Secret key Supabase hanya ada di `.env` lokal. Tidak boleh masuk ke file web, repository, hasil deploy, atau chat.
- `assets/config.js` hanya berisi URL dan kunci publik; yang boleh dilakukan pengunjung ditentukan aturan akses di database.
- `python tools/import_supabase.py --replace` **menghapus semua baris** lalu mengimpor ulang dari wiki lama, sehingga editan di dashboard hilang. Jangan dipakai lagi tanpa alasan.
- Detail akses server tidak dicatat di repository ini.
- Skrip pihak luar yang berjalan di web: Turnstile (halaman akun) dan analytics Cloudflare yang disisipkan otomatis. Skrip GoatCounter disimpan sendiri di `assets/count.js`.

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
| Nama dan jumlah NPC Exchange yang belum lengkap | Satu nama terpotong di Pointry (`Exp Concentration License (No Trade...)`) dan 4 baris tanpa jumlah (3 di Nikola, 1 di Halloween Ghost); lengkapi di `exchange_items` |
| Source koleksi kosong | 60 set belum punya source sama sekali, misalnya set 198 (Red Heart), 236 (Green Heart), 246, 247, 271, 282, dan 283; set 45 sebagian masih `?`. Isi di `collection_items` |
| Paket di set lain | Aturan source per paket belum diterapkan di luar 24 set guide |
| Nama berbeda dengan NPC Exchange | Set 143 (Calypso) dan 151 (Halloween Ghost) memakai nama item yang tidak ada di penukaran NPC-nya; set 263 menulis `Repairing Toy` sedangkan Paddle Doll meminta `Regular Toy Repair Hammer`; perlu dicek di game |
| Salah ketik nama item koleksi | Misalnya `Cimson Kronos Warhorse`, `Frankestein Mask`, `Shining Wayangg Decoration`, `Halloween Sharp Sryinge Mount` |
| Harga Blessed Paladin berbeda | Collection set 140 menulis `Rice Box Coupon x5000`, NPC Exchange (Calypso) 2.500; perlu dicek di game |
| Nama koleksi rusak | Set 159 bernama `7256-TextMgr:None` |
| Durasi event belum diketahui | Infinity Challenge, Fishing, dan Daruma! hanya dihitung mundur; isi `duration_minutes` kalau sudah tahu |
| Banned List di layar pendek | Dengan jadwal event di atasnya, layar setinggi 900 px atau kurang perlu menggulir untuk melihat bagian bawah daftar |
| Tombol Buy GCash | Tautan `wa.me/richlucky` dibawa dari landing page lama; perlu dicoba |
| Kuota unduhan data | Per kunjungan sekitar 3-100 KB per bagian; halaman utama sekitar 7 KB, ditambah sekitar 250 KB kalau pencariannya dipakai. Pantau kuota di dashboard Supabase |

## 10. Rencana forum Discussion

Halaman diskusi dengan akun pengguna. Semua orang bisa membaca; hanya yang sudah login bisa menulis.

### Sudah diputuskan (27-30 November 2026)

| Hal | Keputusan |
|---|---|
| Bentuk | Forum sendiri, bukan sekadar tautan ke Discord |
| Login | Email dengan password, atau Discord (tanpa Google) |
| Tampilan contoh | Disetujui |
| Dashboard | Untuk moderator dan admin: tab Kategori, Laporan, Member, dan Log |
| Kategori | Diatur di dashboard. Awalnya General, Quest, Collection, Mobs, dan Announcement (khusus staf); tanpa Trade |
| Kategori berisi topik | Disembunyikan, atau topiknya dipindahkan dulu sebelum dihapus |
| Sematan | Moderator bisa menyematkan topik dan satu komentar per topik |
| Gambar | JPG, PNG, WebP; file maksimal 5 MB, disimpan sebagai WebP maksimal 1600 piksel dan 400 KB; topik 3, komentar 1, 10 per member per hari |
| Video | Hanya tautan YouTube dan TikTok; pemutar dimuat setelah tombol play ditekan |
| Aturan dan privasi | Satu halaman baru berbahasa Indonesia untuk semua, termasuk moderator; halaman legal GinsengCounter tidak diubah |
| Akun dihapus | Tulisannya tetap ada atas nama "Deleted user" |
| Log moderasi | Ditulis otomatis; ditolak database kalau diubah atau dihapus. Pemilik proyek Supabase secara teknis masih bisa membongkar kuncinya |

### Halaman

Alamat live memakai nama yang sama (`/discussion`, `/account`). Di komputer lokal jalankan `python tools/serve.py`, lalu buka:

| Alamat lokal | Isi |
|---|---|
| http://127.0.0.1:5199/discussion | Daftar topik, pencarian, kategori; `?topic=` satu diskusi, `?new=1` topik baru |
| http://127.0.0.1:5199/discussion?page=dashboard | Dashboard moderator dan admin |
| http://127.0.0.1:5199/account | Masuk, akun, nick; `?page=register`, `forgot`, `resend`, `reset`, `rules` |

Pratinjau lokal membaca dan menulis ke Supabase asli, jadi tulisan percobaan ikut tersimpan. Halaman akun sengaja tidak memuat skrip penghitung pengunjung.

### Database (`supabase/forum.sql`)

- Tabel forum (`forum_...`) tertutup untuk web. Halaman membaca dan menulis hanya lewat fungsi database, dan semua aturan diperiksa di dalamnya. Supabase mungkin memberi catatan bahwa tabel-tabel ini tidak punya policy; itu memang disengaja.
- Batas untuk member: topik jeda 1 menit dan 10 per hari; komentar jeda 15 detik dan 100 per hari; laporan 10 per hari. Moderator dan admin tidak dibatasi.
- Tulisan yang dihapus pemiliknya tidak tampil lagi, tetapi masih terlihat oleh moderator dan admin. Topik yang sudah dibalas orang lain tidak bisa dihapus pemiliknya.
- Menjalankan file ini tidak membuka pendaftaran.
- Admin pertama ditetapkan lewat satu baris SQL di akhir file, setelah akunnya terdaftar dan sebelum pendaftaran dibuka untuk umum.
- Sudah dijalankan dan diperiksa dari web pada 30 November 2026. Aturan untuk pengguna yang login baru diuji pada database sementara yang meniru Supabase.

### Peran

| Hak | Member | Moderator | Admin |
|---|:-:|:-:|:-:|
| Buat topik dan komentar | ya | ya | ya |
| Ubah atau hapus tulisan sendiri | ya | ya | ya |
| Sembunyikan tulisan orang lain, kunci atau sematkan | | ya | ya |
| Atur kategori, tangani laporan, lihat log | | ya | ya |
| Blokir akun member | | ya | ya |
| Blokir moderator, angkat atau cabut moderator | | | ya |

Moderator bekerja lewat web, tanpa akses ke Supabase, dan tidak bisa memblokir admin atau sesama moderator.

### Gambar

- Browser menolak file yang bukan JPG, PNG, atau WebP, atau lebih dari 5 MB, lalu menggambarnya ulang sebelum dikirim.
- Langkah itu bisa dilewati, jadi fungsi `forum-upload` di server memeriksa lagi: hanya WebP maksimal 400 KB dan 1600 piksel, digambar ulang dari pikselnya saja, dan gambar kecilnya dibuat di server. Web tidak bisa menyimpan langsung ke penyimpanan.
- Fungsi dipasang lewat dashboard (**Edge Functions → Deploy a new function → Via Editor**, nama `forum-upload`), dengan **Verify JWT** dimatikan karena login diperiksa di dalam fungsi. Isinya ditempel ulang setiap kali file berubah.
- Pengolah gambarnya dimuat dari jsDelivr dan hanya diterima kalau sidik jari filenya cocok.
- Gambar yang diupload tetapi tidak jadi diposting dihapus setelah sehari, saat pemiliknya mengupload lagi.
- Menyembunyikan atau menghapus tulisan **tidak** menghapus file gambarnya. Gambar terlarang dihapus di **Storage → forum-pictures**.
- Diuji dengan server tiruan dan di Supabase asli (screenshot 1600 piksel berhasil). Paket gratis memberi sekitar 1 GB penyimpanan.

### Pengaturan akun di Supabase (30 November 2026)

| Hal | Keadaan |
|---|---|
| Pendaftaran umum | Dibuka 30 November 2026 |
| Confirm email, CAPTCHA Turnstile | Aktif; Site Key publik ada di `forum-api.js`, Secret Key hanya di Supabase |
| Email (SMTP) | Resend, pengirim `noreply@aoeternalwiki.my.id`; paket gratis 3.000 email per bulan, 100 per hari |
| Alamat tautan email | Web live saja; `127.0.0.1` sudah dihapus dari Turnstile, jadi masuk dari komputer lokal tidak bisa |
| Akun admin | [CC]AfterMath, sudah dibuat |
| Login Discord | Tombol muncul di halaman akun kalau provider Discord diaktifkan. Alur memakai PKCE; tidak melewati CAPTCHA Turnstile. Redirect di aplikasi Discord: `https://fuupzoqgkspnxofnspce.supabase.co/auth/v1/callback`; Client Secret hanya di Supabase |

Skrip GoatCounter disimpan sendiri di `assets/count.js`, karena skrip pihak ketiga di halaman wiki dapat membaca sesi login yang tersimpan di browser; perbarui salinannya hanya setelah dibaca. Alamat `127.0.0.1` masih ada di daftar asal fungsi `forum-upload`; upload tetap mewajibkan login.

### Urutan pengerjaan

1. ~~Contoh tampilan.~~
2. ~~Database dan aturan aksesnya.~~
3. ~~Login email dan Discord.~~ Discord sudah tayang dan dicoba; akun Discord dengan email yang sama digabung ke akun yang sudah ada.
4. ~~Halaman forum, dashboard, dan upload gambar.~~
5. ~~Halaman aturan dan privasi.~~ Naskah disetujui; cara meminta penghapusan akun belum menyebut kontak.
6. ~~Menu Discussion di semua halaman, pengalihan alamat `.html`, pengecekan di skrip deploy.~~
7. ~~Push, deploy, uji di web live, pendaftaran dibuka.~~ Daftar akun baru sampai posting belum dikonfirmasi.

## 11. Lelang web (Auction)

Penonton live stream bisa bid lelang Ginseng dari web. Lelangnya **sama** dengan `!joinbid` dan `!bid` di live chat YouTube.

### Cara kerja

| Hal | Keterangan |
|---|---|
| Pembagian | Server proyek stream (repository privat terpisah, `obsoverlay.my.id`) memutuskan setiap ikut lelang dan bid; wiki hanya menampilkan dan meminta |
| Status lelang | Dibaca langsung dari sambungan yang sama dengan overlay OBS. Halaman mengirim sinyal tiap 45 detik, karena sambungan yang diam terputus setelah sekitar 2 menit; putus kurang dari 4 detik tidak ditampilkan |
| Login | YouTube (`youtube.readonly`): hanya ID dan nama channel. Terpisah dari akun forum. Sesi di browser berlaku 30 hari |
| Siapa yang bisa bid | Channel yang sudah punya catatan Ginseng (pernah mengobrol di live chat) |
| Membuat dan menutup lelang | Tetap lewat panel kontrol lelang di proyek stream |
| Konfigurasi Google | Project Google Cloud khusus lelang web, terpisah dari GinsengCounter. Client Secret hanya di server stream, diisi dengan `scripts/setup-web-auction.sh` di repository proyek itu |

Aturan di halaman (ikut sekali dengan biaya yang hangus, bid minimal +5%, uang kembali saat tersalip, tiap bid menambah 30 detik) mengikuti server. Kalau aturan di server diubah, `auction.html` dan `assets/auction-live.js` ikut diubah.

- Tombol cepat mati saat penawar sedang tertinggi; menaikkan bid sendiri lewat nominal, dan butuh saldo sebesar bid baru penuh.
- Tombol mengirim angka yang tertulis; kalau sudah ada bid lebih tinggi, ditolak, bukan dinaikkan diam-diam.

### Batas dari Google

Aplikasi **belum diverifikasi**: penonton melihat layar peringatan, dan batasnya **100 pengguna baru** selama umur project (tidak bisa direset). Sebelum mendekati angka itu, ajukan verifikasi.

### Mencoba di komputer lokal

Halaman lokal mencari server stream di `http://127.0.0.1:3000` (bisa diganti lewat `localStorage` `auction-server`, hanya berlaku di lokal). Server stream lokal memakai database asli.

### Belum dikonfirmasi

- Saling salip antara bid dari web dan dari chat dengan dua peserta di web asli (sudah diuji dengan server dan database tiruan).
- Overlay OBS ikut berubah saat bid dikirim dari web.

## 12. Langkah berikutnya

1. Forum: uji akun baru (email lain) dari daftar sampai posting (bagian 10).
2. Lelang web: uji saling salip dengan penonton kedua sebelum tautannya disebarkan (bagian 11).
3. Atur Browser Cache TTL di Cloudflare.
4. Terapkan aturan source per paket pada set di luar guide.
5. Cek di game hal yang belum pasti: set 140, 143, 151, material set 263, dan durasi tiga event.
6. Perbaiki data yang janggal langsung di Supabase (daftarnya di bagian 9).
7. Lengkapi gambar item yang masih kosong.
8. Putuskan apakah price list GCash perlu dibawa ke web baru.
9. Pertimbangkan cadangan data Supabase secara berkala.
