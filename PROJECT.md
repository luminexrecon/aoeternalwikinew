# Atlantica Eternal Wiki

> Diperbarui 29 November 2026. Web sudah live, termasuk guide pemain baru, jadwal event, dan badge pengunjung; forum Discussion masih direncanakan.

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
| Discussion (forum) | Rencana; contoh tampilan hanya di komputer lokal (lihat bagian 10) |
| Halaman legal GinsengCounter | Selesai, live |
| Performa antar halaman | Selesai, live (lihat bagian 3) |
| Database Supabase | Terpasang, dipakai semua halaman |
| Deploy ke VPS | Selesai; wiki lama sudah diganti |

## 3. Halaman

| Alamat | Isi |
|---|---|
| `/` | Logo bergerak bertulisan [CC]AfterMath (diklik menuju YouTube @aftermathaoe), tombol Download Game dan Buy GCash, panel streamer, running text RMT/BOT, pencarian gabungan dengan gambar Auto Click (berkelap-kelip; Auto Click diizinkan di server; diklik membuka WhatsApp penjualnya) di sampingnya, dan tiga kartu menuju tiap bagian |
| `/quest` | Daftar quest per kategori, urut level, dengan pencarian |
| `/quest?chain=ID` | Halaman satu quest: level, NPC, lokasi, total hadiah, dan langkah berurutan |
| `/collection` | Total collection effect (29 efek untuk All Classes, Melee, Range, Mage) dengan tombol ke daftar koleksi |
| `/collection-list` | Tabel koleksi bergaya spreadsheet dengan ikon item, pencarian, dan filter Effects, Classes, NPCs. Source yang menyebut NPC penukaran bisa disorot (muncul kotak detail dari NPC Exchange) dan diklik menuju barisnya |
| `/mobs` | Daftar mob dengan rentang level, filter Type, dan pencarian nama, drop, atau lokasi |
| `/mobs?mob=ID` | Halaman satu mob: level, attack, experience, type, item drop, dan lokasi |
| `/exchange` | Daftar tukar item per NPC dan tab: item, bahan, jumlah, batas tukar. Pencarian dua arah: didapat dari NPC mana, dan bisa ditukar jadi apa. Klik nama bahan untuk mencarinya |
| `/banned` | Tabel pemain yang pernah di-banned: Nick, Guild, Nation, Case, Status, dengan pencarian. Menampilkan 25 baris; kalau lebih, daftar berjalan sendiri dan berhenti saat disorot kursor. Saat mencari, hasilnya diam dan bisa digulir manual. Hanya baris di sekitar layar yang dibuat, jadi pencarian bawaan browser (Ctrl+F) tidak menjangkau semua nick |
| `/guide` | New Player Guide: 24 set koleksi pilihan untuk Magic Damage dan Earned Exp, dengan source, harga, total bonus, filter bonus dan kelas, serta pencarian |
| `/legal/homepage`, `/legal/privacy`, `/legal/terms` | Beranda, Kebijakan Privasi, dan Ketentuan Layanan aplikasi GinsengCounter; ditautkan di footer |

Alamat tampil tanpa `.html`; alamat berakhiran `.html` dialihkan otomatis. Halaman legal tetap menjawab juga di alamat `.html` karena alamat itu terdaftar di Google.

Alamat lama `/wiki/` dan `/howtouseoverlay/` diarahkan ke halaman utama.

### Bagian yang tampil di semua halaman

| Bagian | Keterangan |
|---|---|
| Menu | Quest, Collection, Mobs, NPC Exchange, Guide, Banned List. Satu baris pada lebar di atas 920 px |
| Tombol Saweria | Berkelap-kelip (cahaya emas dan dua bintang); diam kalau animasi dimatikan di perangkat |
| Badge pengunjung | "Pengunjung" dan angkanya, di sebelah Saweria; disembunyikan pada lebar 921-1095 px karena tidak muat |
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
| Set koleksi | 281 (1.423 item) |
| Item koleksi bergambar | 1.412 dari 1.423 |
| Mob | 654, dengan 5.866 drop |
| NPC Exchange | 39 NPC, 1.501 penukaran |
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
discussion.html        contoh tampilan forum (belum dipublikasikan)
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
  discussion.js, discussion.css, discussion-sample.js   contoh tampilan forum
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
  royal_chess_fixes.sql, spring_cherry_blossoms.sql,
  guide_packs.sql, succubus_spy_sources.sql   perbaikan data koleksi (sudah dijalankan)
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
- Skrip pihak luar yang berjalan di web: GoatCounter (`gc.zgo.at`, halaman wiki) dan analytics Cloudflare yang disisipkan otomatis.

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
| Source koleksi kosong | 58 set belum punya source sama sekali, misalnya set 198 (Red Heart), 236 (Green Heart), 246, 247, dan 271; set 45 sebagian masih `?`. Isi di `collection_items` |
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

### Sudah diputuskan (27 November 2026)

| Hal | Keputusan |
|---|---|
| Bentuk | Forum sendiri, bukan sekadar tautan ke Discord |
| Login | Email atau Discord (tanpa Google) |
| Moderator | Untuk saat ini hanya [CC]AfterMath |

### Belum diputuskan

| Pertanyaan | Saran |
|---|---|
| Login email pakai kode atau password? | Kode lewat email: tidak ada password yang bisa lupa atau bocor |
| Kategori | General, Quest, Collection, Mobs; tanpa Trade supaya tidak jadi tempat RMT |
| Halaman privasi dan aturan forum | Buat halaman khusus wiki; halaman legal GinsengCounter tidak diubah |
| Tampilan contoh | Menunggu penilaian |

### Contoh tampilan

Sudah dibuat dengan data karangan. Tidak ada yang disimpan, dan menu **Discussion** baru ada di halaman ini. Jalankan `python tools/serve.py`, lalu buka:

| Alamat lokal | Isi |
|---|---|
| http://127.0.0.1:5199/discussion | Daftar topik dengan filter kategori dan pencarian |
| http://127.0.0.1:5199/discussion?topic=2 | Satu diskusi dengan komentar |
| http://127.0.0.1:5199/discussion?as=member&new=1 | Form membuat topik |

Pilihan **Guest**, **Member**, dan **Moderator** di bagian atas hanya ada di contoh.

### Isi versi pertama

| Bagian | Rencana |
|---|---|
| Topik | Kategori, judul 5-100 karakter, isi teks maksimal 5.000 karakter |
| Komentar | Teks maksimal 2.000 karakter, bisa mengutip |
| Nick forum | Dipilih saat pertama masuk, tidak boleh sama; email tidak ditampilkan |
| Laporan | Member bisa melaporkan tulisan |
| Pembatasan | Jeda antar kiriman |
| Aturan forum (usulan) | Sopan; tanpa RMT dan iklan BOT; tidak menuduh pemain lain dengan menyebut nama; satu pertanyaan per topik |

Ditunda: upload gambar, format teks, pesan pribadi, like, notifikasi, dan tombol angkat moderator di web.

### Peran

| Hak | Member | Moderator | Admin |
|---|:-:|:-:|:-:|
| Buat topik dan komentar | ya | ya | ya |
| Ubah atau hapus tulisan sendiri | ya | ya | ya |
| Sembunyikan tulisan orang lain, kunci atau sematkan topik | | ya | ya |
| Blokir akun member | | ya | ya |
| Angkat atau cabut moderator, atur kategori | | | ya |

- Peran disimpan di tabel `profiles` (`member`, `moderator`, `admin`) dan tidak bisa diubah oleh pengguna sendiri.
- Menambah moderator: orangnya mendaftar di web, lalu admin mengubah perannya di Table Editor Supabase. Mencabutnya dengan mengembalikan ke `member`.
- Moderator bekerja lewat web, tanpa akses ke Supabase. Moderator tidak bisa memblokir admin atau sesama moderator.
- Tulisan yang disembunyikan bisa dikembalikan, dan tindakan moderasi dicatat.

### Keamanan

- Semua aturan (siapa boleh menulis dan mengubah apa, batas panjang, jeda kirim) dipasang di database, bukan hanya di tampilan.
- Tulisan pengguna selalu ditampilkan sebagai teks biasa.
- Aturan akses semua tabel diperiksa sebelum pendaftaran dibuka.
- Kunci rahasia layanan email, Discord, dan Turnstile ditempel langsung di dashboard Supabase, tidak masuk repository atau chat.

### Yang perlu disiapkan

| Kebutuhan | Keterangan |
|---|---|
| Layanan email (SMTP) | Email bawaan Supabase hanya mengirim ke anggota tim proyek. Saran: Resend, paket gratis 3.000 email per bulan dan maksimal 100 per hari (dicek 27 November 2026); domain diverifikasi lewat DNS di Cloudflare |
| Aplikasi Discord | Dibuat di Discord Developer Portal |
| Cloudflare Turnstile | Gratis, untuk menahan bot |

### Urutan pengerjaan

1. Contoh tampilan disetujui.
2. Database dan aturan aksesnya (SQL).
3. Login email dan Discord.
4. Halaman forum membaca dan menulis ke database; fitur moderasi.
5. Halaman privasi dan aturan forum.
6. Menu Discussion di semua halaman, pengalihan alamat `.html`, pengecekan di skrip deploy.
7. Pengujian, lalu pendaftaran dibuka.

## 11. Langkah berikutnya

1. Nilai contoh tampilan forum dan jawab pertanyaan di bagian 10.
2. Atur Browser Cache TTL di Cloudflare.
3. Terapkan aturan source per paket pada set di luar guide.
4. Cek di game hal yang belum pasti: set 140, 143, 151, material set 263, dan durasi tiga event.
5. Perbaiki data yang janggal langsung di Supabase (daftarnya di bagian 9).
6. Lengkapi gambar item yang masih kosong.
7. Putuskan apakah price list GCash perlu dibawa ke web baru.
8. Pertimbangkan cadangan data Supabase secara berkala.
