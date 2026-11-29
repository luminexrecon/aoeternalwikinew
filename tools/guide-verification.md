# Batas verifikasi guide

Diperiksa 28 November 2026 terhadap tabel publik Supabase dan `tools/exchange/*.txt`.
Tidak ada perubahan database atau file game. Status server langsung tidak diuji.

## Tambahan 29 November 2026

Player meminta Jupiter Weapon Collection #4, Red Heart #198, Green Heart #236,
dan Eternal Costumized Set #255 (Muramasa dan enam senjata quest lain). Total kini
24 set. Sumber #4 adalah box dari Olympus Tower, #255 Main Quest. Sumber #198/#236
kosong di Collection list; tidak dibuatkan NPC/harga fiktif. Guide secara eksplisit
mengizinkan set pilihan ini meski tidak berelasi dengan Exchange. Total nominal
saat diuji: Magic Damage +111%, Earned Exp +77% untuk tiap kelas.

## Acuan awal: konfirmasi player

Guide kini merangkum 20 set yang disebut player, bukan menyaring lewat kecocokan
nama Exchange. ID: 40, 44, 46, 49, 50, 74, 77, 93, 97, 140, 143, 148, 151, 167,
206, 262, 263, 265, 268, 275. Dua Eternal Costumized Set dipetakan ke #262/#263
berdasarkan daftar kostum dan koreksi Wedding/Santa; set lain bernama sama tidak
ikut. Sumber dan biaya Collection tetap tampil meski tidak ada nama offer persis.

Player mengonfirmasi Wedding Hairstyle/Dress pada Crying Anna, Santa Hat/Outfit
(Event) pada Little Match Girl, dan The Returned Maid pada Manager Michael.
Royal Crown/Outfit memakai ikon offer Exchange yang sesuai, bukan ikon Cafe Maid.
Koreksi berlaku di guide dan Collection list lokal melalui `correctCollection()`.
Spring Cherry Blossoms tetap masuk sesuai konfirmasi player, tetapi empat nama
item kosong di sumber; nama tersebut tidak ditebak dari daftar NPC.

## Perbaikan yang diterapkan

`assets/guide-data.js` memiliki daftar eksplisit koreksi ejaan. Setiap target harus
masih ada sebagai offer pada sumber NPC yang disebut Collection (jika disebut).
Nama harga dan tautan tetap menggunakan offer Exchange, bukan hasil tebakan.

Koreksi ejaan mencakup Bomris Headpiece, Therymathias Dragon Horns, Shining Wayang
Decoration, Plain Funny Decorations, Crimson Kronos Warhorse, Frankenstein Mask,
Halloween Sharp Syringe Mount, Halloween Simple Intravenous Decoration, Halloween
Ghost Decorations, Valentine's Affectionate Hat/Outfit, Raiment Of Endless Eyes,
Vestment Of The Waves, Battle Of The Waves Seahorse, Azure Leader's Wings/Majesty,
Merciless Spirit Commander Head Decoration/Outfit, Creepy Clerk's Costume, serta
Headress/Headdress pada dua item. Spasi titik dua dan NoTrade/No Trade dinormalisasi.
Alias ikon digunakan sebagai petunjuk ejaan saja, bukan bukti kesamaan varian.

## Rute tidak boleh dianggap langsung

- Pegasus/Dark Pegasus: Nikola menukar box +5; Collection meminta armor +10.
- Gilgamesh/Osiris/Ghost: Tigerfield K.T menawarkan Equipment Box, bukan masing-masing
  senjata LEGEND yang diminta. Isi/hasil box perlu bukti terpisah.
- Ocean/Ashura/Destroyer/Blood Knight: tidak ada masing-masing item LEGEND dengan nama
  tersebut pada offer Tigerfield K.T. Jangan anggap Nostalgic Weapon memberi item pasti.
- Eternity: offer bernama Eternity Weapon dan HMG 'R.I.P.' tidak menjamin +10/LEGEND.
- Aspiration: banyak offer berupa box/full set; nama box tidak membuktikan isi, jumlah,
  grade, peluang, atau jumlah pembelian untuk menyelesaikan Collection.
- Matador, Wedding, Santa, Dark King Arthur: offer set/box bukan harga per potong.
- Spring Cherry Blossoms: nama keempat item belum dicatat di Collection.
- Set yang sebagian itemnya dari TBS, Alchemy, atau sumber kosong tidak punya rute
  penukaran langsung lengkap.
- Nama berbeda besar seperti Blessed Paladin/Divine Protector, Retro, Dream
  Interpretation, Cruel Blood Succubus: kemiripan tema/ikon/harga belum cukup untuk
  membuktikan identitas. Tidak dipaksakan menjadi alias.
- Varian Event/No Trade/LEGEND dan enhancement tidak dihapus saat matching.

Set terkait NPC Exchange tetap ditampilkan meski sebagian item belum punya offer
pasti, berupa box/enhancement, atau jumlah bahan tidak diketahui. Sumber Collection
dan batas bukti ditulis per item; harga tidak ditebak. Total bonus mencakup seluruh
set yang tampil, bukan hanya rute langsung lengkap, dan bukan maksimum aktif yang
terverifikasi. Collection list asli tetap utuh.

## Verifikasi lanjutan yang diperlukan

Untuk memasukkan rute yang dikeluarkan: bukti isi box/item ID, syarat grade registrasi,
dan screenshot tooltip/Collection pada server Eternal INA. Jangan menyebut verifikasi
terhadap repo sebagai verifikasi in-game. Efek dan harga yang tampil masih bergantung
pada akurasi tabel wiki; perubahan live dibaca kembali setiap pembukaan halaman.
