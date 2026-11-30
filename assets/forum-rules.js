// Forum rules and privacy notes, in Indonesian. Used by the account page and the forum.
const RULE_PAGE = [
  ['Aturan forum', [
    'Sopan. Tidak boleh menghina atau menyerang orang lain.',
    'Dilarang jual beli dengan uang sungguhan (RMT) dan iklan BOT.',
    'Jangan menuduh pemain lain dengan menyebut nama.',
    'Gambar dan video mengikuti aturan yang sama. Dilarang konten dewasa, kekerasan, atau data pribadi orang lain.',
    'Cari dulu sebelum membuat topik baru, dan satu pertanyaan untuk satu topik.',
    'Moderator dapat menyembunyikan tulisan, mengunci topik, atau memblokir akun yang melanggar.',
  ]],
  ['Batas kiriman', [
    'Topik: jeda 1 menit, paling banyak 10 per hari.',
    'Komentar: jeda 15 detik, paling banyak 100 per hari.',
    'Gambar: JPG, PNG, atau WebP, paling banyak 10 per hari.',
    'Laporan: paling banyak 10 per hari.',
  ]],
  ['Moderator dan admin', [
    'Moderator dan admin mengikuti aturan yang sama.',
    'Bertindak hanya kalau ada aturan yang dilanggar, dan tulis alasan saat memblokir akun.',
    'Setiap tindakan moderator dan admin dicatat. Catatan ini tidak bisa diubah atau dihapus dari web, oleh siapa pun.',
  ]],
  ['Data Anda', [
    'Yang disimpan: alamat email, nick forum, topik, komentar, gambar, tautan video, laporan, dan waktunya.',
    'Password disimpan dalam bentuk teracak (hash). Tidak ada yang bisa membacanya, termasuk admin.',
    'Member lain dan moderator tidak pernah melihat email Anda. Admin dapat melihatnya di database.',
    'Layanan yang dipakai: Supabase (akun, database, dan gambar), Resend (pengirim email), Cloudflare (jaringan dan pemeriksaan bahwa Anda manusia), dan GoatCounter (penghitung pengunjung, tanpa cookie). Layanan tersebut dapat mencatat alamat IP dan jenis browser Anda.',
    'Kalau Anda masuk dengan Discord, Supabase menerima nama, foto profil, dan alamat email akun Discord Anda.',
    'Setelah masuk, sesi login disimpan di browser Anda sampai Anda menekan Sign out.',
    'Gambar digambar ulang sebelum disimpan, sehingga data tersembunyi seperti lokasi foto ikut hilang. Siapa pun yang tahu alamat gambarnya dapat membukanya, juga setelah tulisannya disembunyikan atau dihapus, sampai admin menghapus filenya.',
    'Gambar pratinjau video diambil dari YouTube. Pemutar YouTube atau TikTok baru dimuat setelah Anda menekan play.',
    'Tulisan yang Anda hapus tidak tampil lagi, tetapi masih dapat dilihat moderator dan admin.',
    'Catatan tindakan moderator menyimpan nick, tindakan, judul topik, alasan, dan waktu secara permanen, juga setelah akun dihapus.',
    'Untuk menghapus akun, minta kepada admin. Tulisan Anda tetap ada atas nama "Deleted user".',
  ]],
]
