import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ProductVisual } from '../../components/ProductVisual';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';
import { PRODUCT_CATEGORIES } from '../../data/products';
import { Product, ProductCategory } from '../../types/ecommerce';
import { formatRupiah, getLowestTierPrice, getRetailPrice } from '../../utils/pricing';

interface ProductFormState {
  name: string;
  brand: string;
  sku: string;
  category: ProductCategory;
  netWeight: string;
  bpomCode: string;
  shortDesc: string;
  description: string;
  howToUse: string;
  variantsText: string;
  benefitsText: string;
  retailPrice: string;
  wholesalePrice: string;
  wholesaleMinQty: string;
  stock: string;
  lowStockThreshold: string;
  isActive: boolean;
  featured: boolean;
  image: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  brand: 'AGS Derma Lab',
  sku: '',
  category: 'Skincare',
  netWeight: '30 ml',
  bpomCode: 'NA18250000000',
  shortDesc: '',
  description: '',
  howToUse: 'Gunakan secara merata sesuai petunjuk pada kemasan.',
  variantsText: 'Standar',
  benefitsText: 'Terdaftar resmi BPOM\nKualitas terjamin gudang AGS',
  retailPrice: '85000',
  wholesalePrice: '65000',
  wholesaleMinQty: '6',
  stock: '100',
  lowStockThreshold: '20',
  isActive: true,
  featured: false,
  image: '',
};

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxSide = 900;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function AdminProductsTab() {
  const { adminFetch } = useAdminAuth();
  const { refreshProducts } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/admin/products');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar produk.');
      setProducts(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar produk.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyLowStock && p.stock > (p.lowStockThreshold ?? 20)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, search, onlyLowStock]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      sku: `AGS-NEW-${Math.floor(100 + Math.random() * 900)}`,
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    const retail = product.retailPrice ?? getRetailPrice(product);
    const wholesale = product.wholesalePrice ?? getLowestTierPrice(product);
    const minQty = product.wholesaleMinQty ?? (product.tiers[1]?.minQty || 6);

    setEditingProduct(product);
    setForm({
      name: product.name,
      brand: product.brand,
      sku: product.sku,
      category: product.category,
      netWeight: product.netWeight,
      bpomCode: product.bpomCode,
      shortDesc: product.shortDesc,
      description: product.description,
      howToUse: product.howToUse,
      variantsText: product.variants.join(', '),
      benefitsText: product.benefits.join('\n'),
      retailPrice: String(retail),
      wholesalePrice: String(wholesale),
      wholesaleMinQty: String(minQty),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold ?? 20),
      isActive: product.isActive !== false,
      featured: product.featured,
      image: product.image || '',
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setModalError(null);
    try {
      const compressed = await compressImageFile(file);
      setForm((prev) => ({ ...prev, image: compressed }));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal memproses foto produk.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const retailPrice = Number(form.retailPrice);
    const wholesalePrice = Number(form.wholesalePrice);
    const wholesaleMinQty = Number(form.wholesaleMinQty);
    const stock = Number(form.stock);
    const lowStockThreshold = Number(form.lowStockThreshold);

    if (!form.name.trim() || !form.shortDesc.trim() || !form.sku.trim()) {
      setModalError('Nama produk, SKU, dan deskripsi singkat wajib diisi.');
      return;
    }
    if (!Number.isFinite(retailPrice) || retailPrice <= 0 || !Number.isFinite(wholesalePrice) || wholesalePrice <= 0) {
      setModalError('Harga retail dan harga grosir harus lebih besar dari 0.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim() || 'AGS Cosmetic',
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      netWeight: form.netWeight.trim() || '30 ml',
      bpomCode: form.bpomCode.trim() || 'NA18250000000',
      shortDesc: form.shortDesc.trim(),
      description: form.description.trim() || form.shortDesc.trim(),
      howToUse: form.howToUse.trim() || 'Gunakan sesuai petunjuk pada kemasan.',
      variants: form.variantsText
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      benefits: form.benefitsText
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
      retailPrice,
      wholesalePrice,
      wholesaleMinQty: Math.max(1, Math.floor(wholesaleMinQty || 6)),
      stock: Math.max(0, Math.floor(stock || 0)),
      lowStockThreshold: Math.max(0, Math.floor(lowStockThreshold || 20)),
      isActive: form.isActive,
      featured: form.featured,
      image: form.image.trim() || null,
    };

    setSaving(true);
    try {
      const url = editingProduct
        ? `/api/admin/products/${encodeURIComponent(editingProduct.id)}`
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await adminFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan produk.');
      }

      await loadProducts();
      await refreshProducts();
      setIsModalOpen(false);
      setActionMsg(
        editingProduct
          ? `Produk "${data.product.name}" berhasil diperbarui.`
          : `Produk baru "${data.product.name}" berhasil ditambahkan.`
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product: Product) => {
    try {
      const res = await adminFetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !(product.isActive !== false) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status produk.');
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.product : p)));
      await refreshProducts();
      setActionMsg(
        `Produk "${data.product.name}" kini ${
          data.product.isActive ? 'Aktif di toko' : 'Nonaktif (disembunyikan)'
        }.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setDeletingId(productId);
    setError(null);
    try {
      const res = await adminFetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus produk.');
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setConfirmDeleteId(null);
      await refreshProducts();
      setActionMsg('Produk berhasil dihapus dari katalog.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus produk.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F181C] sm:text-3xl">
            Manajemen Produk &amp; Stok
          </h1>
          <p className="mt-1 text-xs text-[#61525A]">
            Kelola katalog produk, foto, harga retail &amp; grosir, minimal beli grosir, serta
            pantau stok menipis.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#C81E73] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#A6165E]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Produk Baru</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#EADFE4] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A83]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk, SKU, merek, atau kategori..."
            className="min-h-[40px] w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] py-2 pl-9 pr-3 text-xs text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F181C]">
          <input
            type="checkbox"
            checked={onlyLowStock}
            onChange={(e) => setOnlyLowStock(e.target.checked)}
            className="h-4 w-4 accent-[#C81E73]"
          />
          <span>Tampilkan hanya produk stok menipis</span>
        </label>
      </div>

      {actionMsg && (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#15803D]">
          {actionMsg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-[#EADFE4] bg-white">
        {loading && products.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#61525A]">Memuat daftar produk...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#61525A]">
            Tidak ada produk yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b border-[#EADFE4] bg-[#FCF9FA] text-[#61525A]">
                <tr>
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 text-right font-medium">Harga Retail</th>
                  <th className="px-4 py-3 text-right font-medium">Harga Grosir</th>
                  <th className="px-4 py-3 text-center font-medium">Min. Grosir</th>
                  <th className="px-4 py-3 text-right font-medium">Stok Gudang</th>
                  <th className="px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E8ED]">
                {filteredProducts.map((product) => {
                  const retail = product.retailPrice ?? getRetailPrice(product);
                  const wholesale = product.wholesalePrice ?? getLowestTierPrice(product);
                  const minQty = product.wholesaleMinQty ?? (product.tiers[1]?.minQty || 6);
                  const threshold = product.lowStockThreshold ?? 20;
                  const isLowStock = product.stock <= threshold;
                  const active = product.isActive !== false;

                  return (
                    <tr key={product.id} className="hover:bg-[#FCF9FA]/80">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-14 shrink-0 overflow-hidden rounded border border-[#EADFE4]">
                            <ProductVisual product={product} className="h-full w-full" />
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-[230px] truncate font-semibold text-[#1F181C]">
                              {product.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#6B5B63]">
                              {product.sku} · {product.brand}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[#3D3137]">{product.category}</td>

                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-[#1F181C]">
                        {formatRupiah(retail)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#C81E73]">
                        {formatRupiah(wholesale)}
                      </td>

                      <td className="px-4 py-3 text-center font-mono tabular-nums text-[#3D3137]">
                        {minQty} pcs
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isLowStock && (
                            <AlertTriangle
                              className={`h-3.5 w-3.5 ${
                                product.stock === 0 ? 'text-[#B91C1C]' : 'text-[#D97706]'
                              }`}
                              aria-label="Stok menipis"
                            />
                          )}
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              product.stock === 0
                                ? 'text-[#B91C1C]'
                                : isLowStock
                                ? 'text-[#B45309]'
                                : 'text-[#1F181C]'
                            }`}
                          >
                            {product.stock} pcs
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(product)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                              : 'border-[#E2D4DC] bg-[#F6EFF3] text-[#61525A] hover:bg-[#EADFE4]'
                          }`}
                        >
                          {active ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#E2D4DC] bg-white px-2 py-1 text-[11px] text-[#3D3137]"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === product.id}
                              onClick={() => void handleDeleteProduct(product.id)}
                              className="rounded bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white"
                            >
                              {deletingId === product.id ? '...' : 'Hapus'}
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              aria-label={`Edit ${product.name}`}
                              className="inline-flex items-center gap-1 rounded border border-[#E2D4DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1F181C] hover:border-[#C81E73] hover:text-[#C81E73]"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Hapus ${product.name}`}
                              className="inline-flex items-center justify-center rounded border border-[#E2D4DC] bg-white p-1.5 text-[#8C7A83] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
        >
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-[#1F181C]/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#EADFE4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADFE4] px-6 py-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#1F181C]">
                {editingProduct ? 'Edit Informasi Produk' : 'Tambah Produk Kosmetik Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal produk"
                className="flex h-8 w-8 items-center justify-center rounded border border-[#EADFE4] text-[#3D3137] hover:bg-[#FCF9FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              {modalError && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-[#991B1B]">
                  {modalError}
                </div>
              )}

              {/* Image Upload & URL Preview */}
              <div className="rounded-lg border border-[#EADFE4] bg-[#FCF9FA] p-4">
                <p className="font-semibold text-[#1F181C]">Foto Produk</p>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="h-24 w-28 shrink-0 overflow-hidden rounded-md border border-[#E2D4DC] bg-white">
                    {form.image ? (
                      <img
                        src={form.image}
                        alt="Preview foto produk"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#8C7A83]">
                        <ImagePlus className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#C81E73] bg-white px-3 py-1.5 font-medium text-[#C81E73] hover:bg-[#FDF2F8]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{uploadingImage ? 'Memproses...' : 'Unggah Foto Produk'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImageFile}
                          className="sr-only"
                        />
                      </label>
                      {form.image && (
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, image: '' }))}
                          className="rounded border border-[#E2D4DC] bg-white px-2.5 py-1.5 text-[11px] text-[#61525A] hover:text-[#B91C1C]"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={form.image}
                      onChange={(e) => setForm((prev) => ({ ...prev, image: e.target.value }))}
                      placeholder="Atau tempel URL foto produk (https://...)"
                      className="w-full rounded-md border border-[#E2D4DC] bg-white px-3 py-1.5 text-xs text-[#1F181C] focus:border-[#C81E73] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#1F181C]">Nama Produk *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Contoh: Glow Barrier Vitamin C Serum"
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#1F181C]">Kode SKU *</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#1F181C]">Merek / Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#1F181C]">Kategori *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                    }
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-[#1F181C]">Netto</label>
                    <input
                      type="text"
                      value={form.netWeight}
                      onChange={(e) => setForm((p) => ({ ...p, netWeight: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1F181C]">No. BPOM</label>
                    <input
                      type="text"
                      value={form.bpomCode}
                      onChange={(e) => setForm((p) => ({ ...p, bpomCode: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#1F181C]">Deskripsi Singkat *</label>
                  <input
                    type="text"
                    required
                    value={form.shortDesc}
                    onChange={(e) => setForm((p) => ({ ...p, shortDesc: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#1F181C]">Deskripsi Lengkap</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Pricing & Stock */}
                <div>
                  <label className="block font-medium text-[#1F181C]">Harga Retail (Rp) *</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={form.retailPrice}
                    onChange={(e) => setForm((p) => ({ ...p, retailPrice: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#1F181C]">Harga Grosir (Rp) *</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={form.wholesalePrice}
                    onChange={(e) => setForm((p) => ({ ...p, wholesalePrice: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#1F181C]">
                    Minimal Pembelian Grosir (pcs) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.wholesaleMinQty}
                    onChange={(e) => setForm((p) => ({ ...p, wholesaleMinQty: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-[#1F181C]">Stok Saat Ini *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={form.stock}
                      onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1F181C]">Batas Stok Menipis</label>
                    <input
                      type="number"
                      min={0}
                      value={form.lowStockThreshold}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, lowStockThreshold: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 font-mono text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#1F181C]">
                    Varian Produk (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={form.variantsText}
                    onChange={(e) => setForm((p) => ({ ...p, variantsText: e.target.value }))}
                    placeholder="Contoh: 01 Natural, 02 Beige"
                    className="mt-1 w-full rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-2 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#1F181C]">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                      className="h-4 w-4 accent-[#C81E73]"
                    />
                    <span>Produk Aktif (Tampilkan di Toko)</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#1F181C]">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                      className="h-4 w-4 accent-[#C81E73]"
                    />
                    <span>Tampilkan di Produk Unggulan Home</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#EADFE4] pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] rounded-md border border-[#E2D4DC] bg-white px-4 py-2 font-medium text-[#3D3137] hover:bg-[#FCF9FA]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] rounded-md bg-[#C81E73] px-5 py-2 font-medium text-white hover:bg-[#A6165E] disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
