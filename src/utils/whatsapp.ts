export const AGS_WHATSAPP_NUMBER = '6285717821921';
export const AGS_WHATSAPP_BASE_URL = `https://wa.me/${AGS_WHATSAPP_NUMBER}`;

export function buildWhatsAppUrl(message: string): string {
  return `${AGS_WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
}

export function getWhatsAppContactUrl(): string {
  return buildWhatsAppUrl(
    'Halo Admin AGS, saya ingin bertanya mengenai produk kosmetik yang tersedia di AGS. Boleh minta informasi lebih lanjut?'
  );
}

export function getWhatsAppProductUrl(params: {
  name: string;
  priceText: string;
  url: string;
}): string {
  const message = [
    'Halo Admin AGS, saya tertarik dengan produk berikut:',
    '',
    `Nama Produk: ${params.name}`,
    `Harga: ${params.priceText}`,
    `Link Produk: ${params.url}`,
    '',
    'Apakah produk ini masih tersedia? Saya ingin mendapatkan informasi lebih lanjut.',
  ].join('\n');

  return buildWhatsAppUrl(message);
}

export function getWhatsAppWholesaleUrl(): string {
  const message = [
    'Halo Admin AGS, saya tertarik untuk melakukan pembelian secara grosir.',
    '',
    'Boleh saya mendapatkan informasi mengenai:',
    '',
    '1. Daftar harga grosir.',
    '2. Minimal pembelian.',
    '3. Ketersediaan stok.',
    '4. Ketentuan pemesanan grosir.',
    '',
    'Terima kasih.',
  ].join('\n');

  return buildWhatsAppUrl(message);
}

export function getWhatsAppCartUrl(): string {
  const message = [
    'Halo Admin AGS, saya ingin bertanya mengenai produk yang ada di keranjang belanja saya.',
    '',
    'Mohon bantuannya untuk memberikan informasi lebih lanjut sebelum saya melakukan pemesanan.',
  ].join('\n');

  return buildWhatsAppUrl(message);
}

export function getWhatsAppCheckoutHelpUrl(): string {
  const message = [
    'Halo Admin AGS, saya sedang melakukan pemesanan melalui website AGS, tetapi membutuhkan bantuan untuk menyelesaikan proses checkout.',
    '',
    'Mohon bantuannya. Terima kasih.',
  ].join('\n');

  return buildWhatsAppUrl(message);
}
