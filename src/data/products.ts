import { PaymentMethod, Product, ProductCategory, ShippingMethod } from '../types/ecommerce';

export const HERO_IMAGE = '/src/assets/images/hero_ags_cosmetics_1796150708617.jpg';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Skincare',
  'Lip & Cheek',
  'Complexion',
  'Body Care',
  'Paket Usaha',
];

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'reguler',
    name: 'Ekspedisi Reguler (JNE / J&T)',
    estimate: '2–4 hari kerja',
    cost: 22000,
    note: 'Gratis ongkir untuk total belanja di atas Rp 1.500.000',
  },
  {
    id: 'kargo',
    name: 'Kargo Grosir Hemat (JNE Trucking / Sentral Cargo)',
    estimate: '3–6 hari kerja',
    cost: 45000,
    note: 'Direkomendasikan untuk paket karton dan pesanan grosir berat > 5 kg',
  },
  {
    id: 'ambil_toko',
    name: 'Ambil Langsung di Gudang AGS',
    estimate: 'Siap dalam 3 jam kerja',
    cost: 0,
    note: 'Gudang Pusat AGS Cilacap — Senin s/d Sabtu 09.00–17.00 WIB',
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'bca',
    name: 'Transfer Bank BCA',
    description: 'Verifikasi otomatis ke rekening resmi PT April Grosir Sentosa',
  },
  {
    id: 'mandiri',
    name: 'Transfer Bank Mandiri',
    description: 'Cocok untuk pembayaran retail maupun transaksi grosir bernilai besar',
  },
  {
    id: 'qris',
    name: 'QRIS Instan',
    description: 'Dukung semua e-wallet & mobile banking tanpa biaya admin tambahan',
  },
  {
    id: 'cod',
    name: 'Bayar di Tempat (COD)',
    description: 'Tersedia untuk pembelian maksimal Rp 2.500.000 di area terjangkau',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'ags-sk-01',
    sku: 'AGS-SRM-01',
    slug: 'lumiere-niacinamide-barrier-serum',
    name: 'Lumière Niacinamide 10% + Ceramide Serum',
    brand: 'AGS Derma Lab',
    category: 'Skincare',
    shortDesc: 'Serum pencerah harian dengan 5x Ceramide untuk kulit lembap dan merata.',
    description:
      'Diformulasikan khusus untuk iklim tropis Indonesia, serum bertekstur ringan ini memadukan Niacinamide 10% grade farmasi dengan kompleks 5x Ceramide dan Panthenol. Membantu menyamarkan noda hitam, mengontrol sebum berlebih, serta memperkuat skin barrier tanpa rasa lengket.',
    netWeight: '30 ml',
    bpomCode: 'NA18251901482',
    stock: 480,
    featured: true,
    image: '/src/assets/images/product_serum_niacinamide_1796150708805.jpg',
    variants: ['30 ml Standar', '30 ml + Refill Pouch'],
    benefits: [
      'Mencerahkan warna kulit kusam dalam 14 hari pemakaian rutin',
      'Menjaga kelembapan skin barrier dengan 5x Ceramide kompleks',
      'Bebas alkohol keras dan pewangi sintetis, aman untuk kulit sensitif',
    ],
    howToUse:
      'Teteskan 2–3 tetes pada wajah bersih setelah toner, tepuk lembut hingga meresap pagi dan malam hari.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 89000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 76000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 66000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 59000 },
    ],
  },
  {
    id: 'ags-lc-02',
    sku: 'AGS-LIP-02',
    slug: 'velvet-petal-matte-lip-cream',
    name: 'Velvet Petal Matte Lip Cream',
    brand: 'Aurelia Beauty',
    category: 'Lip & Cheek',
    shortDesc: 'Lip cream matte lembut dengan Squalane & Vitamin E, transferproof seharian.',
    description:
      'Tekstur whipped velvet yang ringan di bibir tanpa membuat garis bibir terasa kering atau pecah. Diperkaya minyak jojoba dan vitamin E agar tetap nyaman dipakai dari pagi hingga malam.',
    netWeight: '4.5 g',
    bpomCode: 'NA18251302210',
    stock: 620,
    featured: true,
    image: '/src/assets/images/product_velvet_lip_cream_1796150711068.jpg',
    variants: ['01 Rosewood Nude', '02 Dusty Petal', '03 Mulberry Wine'],
    benefits: [
      'Pigmentasi penuh dalam satu kali pulas dengan hasil soft-focus matte',
      'Formula transferproof dan tahan hingga 10 jam',
      'Kemasan doff elegan bersegel higienis siap pajang di etalase toko',
    ],
    howToUse:
      'Aplikasikan dari bagian tengah bibir mengikuti kontur alami, tunggu 30 detik hingga mengeset sempurna.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 65000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 55000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 47000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 42000 },
    ],
  },
  {
    id: 'ags-cx-03',
    sku: 'AGS-CSH-03',
    slug: 'silk-veil-skin-cushion-spf35',
    name: 'Silk Veil Skin Cushion SPF 35 PA+++',
    brand: 'Aurelia Beauty',
    category: 'Complexion',
    shortDesc: 'Cushion medium-to-full coverage dengan hasil satin natural anti-oksidasi.',
    description:
      'Cushion hybrid skincare-makeup dengan teknologi micro-mesh yang menyamarkan pori dan kemerahan secara halus tanpa terasa tebal. Dilengkapi perlindungan UV harian SPF 35 PA+++ dan ekstrak Centella Asiatica.',
    netWeight: '15 g',
    bpomCode: 'NA18250300914',
    stock: 310,
    featured: true,
    image: '/src/assets/images/product_cushion_compact_1796150710713.jpg',
    variants: ['01 Ivory Fair', '02 Warm Sand', '03 Honey Beige'],
    benefits: [
      'Hasil satin natural yang tidak mudah kusam atau teroksidasi',
      'Dilengkapi puff antibakteri berbentuk teardrop untuk sudut wajah',
      'Tersedia dalam tiga shade utama yang sesuai skintone Asia Tenggara',
    ],
    howToUse:
      'Tekan puff perlahan pada bantalan cushion, ratakan ke seluruh wajah dengan gerakan menepuk ringan.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 135000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 116000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 102000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 94000 },
    ],
  },
  {
    id: 'ags-bc-04',
    sku: 'AGS-BDY-04',
    slug: 'botanica-amber-brightening-body-serum',
    name: 'Botanica Amber Brightening Body Serum',
    brand: 'Savera Botanica',
    category: 'Body Care',
    shortDesc: 'Body serum cepat meresap dengan Alpha Arbutin dan Shea Butter.',
    description:
      'Perawatan tubuh konsentrat tinggi yang melembapkan kulit kering sekaligus meratakan rona kulit tubuh. Aroma warm amber dan white tea yang lembut memberikan kesan bersih dan berkelas.',
    netWeight: '300 ml',
    bpomCode: 'NA18250104511',
    stock: 290,
    featured: true,
    image: '/src/assets/images/product_body_lotion_set_1796150709954.jpg',
    variants: ['300 ml Botol Pump', 'Bundle Pump + Body Butter 200 g'],
    benefits: [
      'Mengandung Alpha Arbutin 2% dan Niacinamide untuk kulit tampak cerah',
      'Tekstur serum lotion ringan yang langsung meresap dalam hitungan detik',
      'Botol pump amber melindungi stabilitas bahan aktif dari cahaya',
    ],
    howToUse:
      'Usapkan merata ke seluruh tubuh setiap selesai mandi pagi dan malam hari.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 98000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 84000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 73000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 67000 },
    ],
  },
  {
    id: 'ags-pu-05',
    sku: 'AGS-PKT-05',
    slug: 'paket-usaha-reseller-skincare-12-set',
    name: 'Paket Usaha Skincare Dasar (Isi 12 Set Lengkap)',
    brand: 'AGS Koleksi Mitra',
    category: 'Paket Usaha',
    shortDesc: 'Paket siap jual untuk toko kosmetik dan reseller pemula, margin hingga 35%.',
    description:
      'Paket usaha terkurasi oleh tim AGS berisi 12 set perawatan wajah lengkap (Facial Wash 100ml, Botanical Toner 120ml, Day & Night Cream). Cocok untuk pembukaan toko baru, hampers korporat, atau stok reseller aktif.',
    netWeight: '12 Set (48 pcs produk)',
    bpomCode: 'NA18250103100',
    stock: 85,
    featured: true,
    image: '/src/assets/images/product_paket_usaha_grosir_1796150710274.jpg',
    variants: ['Seri Brightening (12 Set)', 'Seri Acne & Calming (12 Set)'],
    benefits: [
      'Seluruh item sudah bersegel BPOM dengan masa kedaluwarsa > 20 bulan',
      'Termasuk kartu panduan display dan brosur katalog harga eceran',
      'Margin keuntungan reseller rata-rata 28%–35% per set',
    ],
    howToUse:
      'Siap didistribusikan langsung per set atau satuan. Simpan di tempat sejuk terhindar dari sinar matahari langsung.',
    tiers: [
      { minQty: 1, maxQty: 2, label: 'Paket Pemula', price: 1250000 },
      { minQty: 3, maxQty: 5, label: 'Paket Toko', price: 1150000 },
      { minQty: 6, maxQty: null, label: 'Paket Distributor', price: 1050000 },
    ],
  },
  {
    id: 'ags-sk-06',
    sku: 'AGS-SUN-06',
    slug: 'aqua-shield-uv-fluid-spf50',
    name: 'Aqua Shield UV Fluid SPF 50+ PA++++',
    brand: 'AGS Derma Lab',
    category: 'Skincare',
    shortDesc: 'Tabir surya cair tanpa whitecast, nyaman di bawah makeup harian.',
    description:
      'Perlindungan spektrum luas UVA/UVB bertekstur cair sejuk seperti air. Tidak menyumbat pori, tanpa residu putih, dan menjaga riasan wajah tidak mudah geser sepanjang hari.',
    netWeight: '50 ml',
    bpomCode: 'NA18251700891',
    stock: 410,
    featured: true,
    svgVisual: 'sunscreen',
    variants: ['50 ml Standar'],
    benefits: [
      'Perlindungan tinggi SPF 50+ PA++++ teruji in-vivo',
      'Hasil matte-natural tanpa whitecast untuk semua warna kulit',
      'Diperkaya Hyaluronic Acid untuk hidrasi ekstra',
    ],
    howToUse:
      'Kocok sebelum dipakai, aplikasikan sebanyak dua ruas jari 15 menit sebelum beraktivitas.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 78000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 67000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 58000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 52000 },
    ],
  },
  {
    id: 'ags-sk-07',
    sku: 'AGS-MCL-07',
    slug: 'chamomile-gentle-micellar-cleanser',
    name: 'Chamomile Gentle Micellar Water',
    brand: 'Savera Botanica',
    category: 'Skincare',
    shortDesc: 'Pembersih wajah lembut bebas bilas untuk makeup waterproof dan debu.',
    description:
      'Mengangkat sisa riasan, tabir surya, dan polusi dalam sekali usap dengan ekstrak Chamomile yang menenangkan kulit kemerahan.',
    netWeight: '250 ml',
    bpomCode: 'NA18251201843',
    stock: 350,
    featured: false,
    svgVisual: 'micellar',
    variants: ['250 ml Botol', '100 ml Travel Size'],
    benefits: [
      'Formula pH seimbang 5.5 yang tidak perih di area mata',
      'Bebas paraben dan sulfat keras',
      'Kemasan isi besar ekonomis untuk penggunaan pribadi maupun MUA',
    ],
    howToUse:
      'Tuangkan pada kapas bersih, usapkan lembut pada wajah, mata, dan bibir hingga bersih.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 54000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 46000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 39000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 35000 },
    ],
  },
  {
    id: 'ags-cx-08',
    sku: 'AGS-PWD-08',
    slug: 'silk-blur-translucent-loose-powder',
    name: 'Silk Blur Translucent Setting Powder',
    brand: 'Aurelia Beauty',
    category: 'Complexion',
    shortDesc: 'Bedak tabur mikro-halus pengunci riasan bebas kilap hingga 12 jam.',
    description:
      'Partikel bedak sehalus sutra yang menyamarkan tampilan pori dan mengunci foundation maupun cushion agar tidak mudah creasing.',
    netWeight: '18 g',
    bpomCode: 'NA18250400623',
    stock: 270,
    featured: false,
    svgVisual: 'powder',
    variants: ['00 Translucent', '01 Natural Ivory', '02 Warm Caramel'],
    benefits: [
      'Bebas kilap namun tidak membuat wajah tampak cakey',
      'Flashback-free untuk hasil foto profesional dan acara malam',
      'Dilengkapi sifter pengunci agar bedak tidak tumpah saat pengiriman',
    ],
    howToUse:
      'Ambil bedak secukupnya dengan puff atau kuas besar, tepuk lembut pada area T-zone dan bawah mata.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 92000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 79000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 69000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 62000 },
    ],
  },
  {
    id: 'ags-pu-09',
    sku: 'AGS-TON-09',
    slug: 'calming-rose-essence-toner-salon-pack',
    name: 'Rose Hydro-Essence Toner (Seri Retail & Salon)',
    brand: 'Savera Botanica',
    category: 'Body Care',
    shortDesc: 'Essence toner multifungsi dengan air mawar Damaskus dan Allantoin.',
    description:
      'Toner penghidrasi berbahan dasar distilasi kelopak mawar alami yang menyegarkan kulit sekaligus mempersiapkan penyerapan serum berikutnya. Populer di kalangan klinik kecantikan dan reseller.',
    netWeight: '200 ml',
    bpomCode: 'NA18251203901',
    stock: 390,
    featured: false,
    svgVisual: 'toner',
    variants: ['200 ml Standar'],
    benefits: [
      'Menghidrasi instan dan meredakan rasa tertarik setelah cuci muka',
      'Dapat digunakan sebagai kompres wajah (CSM) maupun face mist',
      'Stok berputar cepat untuk toko kosmetik dan klinik perawatan',
    ],
    howToUse:
      'Tuang ke telapak tangan atau kapas, aplikasikan merata pada wajah dan leher yang telah dibersihkan.',
    tiers: [
      { minQty: 1, maxQty: 5, label: 'Retail', price: 68000 },
      { minQty: 6, maxQty: 23, label: 'Semi-Grosir', price: 58000 },
      { minQty: 24, maxQty: 47, label: 'Grosir', price: 49000 },
      { minQty: 48, maxQty: null, label: 'Agen', price: 44000 },
    ],
  },
];
