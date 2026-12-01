import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { formatRupiah } from '../../utils/pricing';

interface ReportResponse {
  summary: {
    dailySales: number;
    weeklySales: number;
    monthlySales: number;
    filteredRevenue: number;
    totalTransactions: number;
    cancelledTransactions: number;
    totalUnitsSold: number;
  };
  comparison: {
    retail: { orders: number; revenue: number; units: number };
    grosir: { orders: number; revenue: number; units: number };
    campuran: { orders: number; revenue: number; units: number };
  };
  topProducts: {
    productId: string;
    sku: string;
    name: string;
    totalQty: number;
    totalRevenue: number;
    orderCount: number;
  }[];
  dailyTrend: {
    date: string;
    orders: number;
    revenue: number;
  }[];
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function AdminReportsTab() {
  const { adminFetch } = useAdminAuth();
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const res = await adminFetch(`/api/admin/reports?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat laporan penjualan.');
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan penjualan.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch, fromDate, toDate]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows: string[] = [];
    rows.push(
      ['Bagian', 'Nama / Kategori', 'SKU / Periode', 'Jumlah Pesanan / Unit', 'Total Penjualan (IDR)']
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      ['Ringkasan', 'Penjualan Hari Ini', 'Hari Ini', '-', report.summary.dailySales]
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      ['Ringkasan', 'Penjualan 7 Hari Terakhir', 'Mingguan', '-', report.summary.weeklySales]
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      ['Ringkasan', 'Penjualan Bulan Ini', 'Bulanan', '-', report.summary.monthlySales]
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      [
        'Perbandingan',
        'Retail',
        'Transaksi',
        report.comparison.retail.orders,
        report.comparison.retail.revenue,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      [
        'Perbandingan',
        'Grosir',
        'Transaksi',
        report.comparison.grosir.orders,
        report.comparison.grosir.revenue,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    rows.push(
      [
        'Perbandingan',
        'Campuran',
        'Transaksi',
        report.comparison.campuran.orders,
        report.comparison.campuran.revenue,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    for (const prod of report.topProducts) {
      rows.push(
        ['Produk Terlaris', prod.name, prod.sku, prod.totalQty, prod.totalRevenue]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const csvContent = '\uFEFF' + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-penjualan-ags-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalCompRevenue =
    (report?.comparison.retail.revenue || 0) +
    (report?.comparison.grosir.revenue || 0) +
    (report?.comparison.campuran.revenue || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#1F181C] sm:text-3xl">
            Laporan Penjualan
          </h1>
          <p className="mt-1 text-xs text-[#61525A]">
            Rekapitulasi penjualan harian, mingguan, bulanan, produk terlaris, serta perbandingan
            retail dan grosir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadReports()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2D4DC] bg-white px-3.5 py-2 text-xs font-medium text-[#1F181C] hover:bg-[#F6EFF3]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Perbarui</span>
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#C81E73] px-4 py-2 text-xs font-medium text-white hover:bg-[#A6165E] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#EADFE4] bg-white p-4 text-xs">
        <span className="font-medium text-[#1F181C]">Filter Periode Laporan:</span>
        <input
          type="date"
          aria-label="Dari tanggal laporan"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="min-h-[38px] rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-1.5 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
        />
        <span className="text-[#6B5B63]">s/d</span>
        <input
          type="date"
          aria-label="Sampai tanggal laporan"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="min-h-[38px] rounded-md border border-[#E2D4DC] bg-[#FCF9FA] px-3 py-1.5 text-[#1F181C] focus:border-[#C81E73] focus:bg-white focus:outline-none"
        />
        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="rounded border border-[#E2D4DC] px-3 py-1.5 font-medium text-[#61525A] hover:bg-[#F6EFF3]"
          >
            Reset Periode
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="rounded-xl border border-[#EADFE4] bg-white py-16 text-center text-xs text-[#61525A]">
          Menghitung laporan penjualan...
        </div>
      ) : (
        report && (
          <>
            {/* Period KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#EADFE4] bg-white p-5">
                <p className="text-xs font-medium text-[#61525A]">Penjualan Hari Ini</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F181C]">
                  {formatRupiah(report.summary.dailySales)}
                </p>
              </div>
              <div className="rounded-xl border border-[#EADFE4] bg-white p-5">
                <p className="text-xs font-medium text-[#61525A]">Penjualan 7 Hari Terakhir</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F181C]">
                  {formatRupiah(report.summary.weeklySales)}
                </p>
              </div>
              <div className="rounded-xl border border-[#EADFE4] bg-white p-5">
                <p className="text-xs font-medium text-[#61525A]">Penjualan Bulan Ini</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#C81E73]">
                  {formatRupiah(report.summary.monthlySales)}
                </p>
              </div>
              <div className="rounded-xl border border-[#EADFE4] bg-white p-5">
                <p className="text-xs font-medium text-[#61525A]">
                  Transaksi {fromDate || toDate ? '(Terfilter)' : 'Aktif'}
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F181C]">
                  {report.summary.totalTransactions}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#6B5B63]">
                  {report.summary.totalUnitsSold} pcs terjual ·{' '}
                  {formatRupiah(report.summary.filteredRevenue)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Retail vs Grosir Comparison */}
              <section className="rounded-xl border border-[#EADFE4] bg-white p-5 lg:col-span-5">
                <h2 className="border-b border-[#F2E8ED] pb-3 text-sm font-semibold text-[#1F181C]">
                  Perbandingan Pembelian Retail &amp; Grosir
                </h2>
                <div className="mt-4 space-y-4 text-xs">
                  {(
                    [
                      {
                        label: 'Pembelian Retail',
                        data: report.comparison.retail,
                        barClass: 'bg-[#1F181C]',
                      },
                      {
                        label: 'Pembelian Grosir',
                        data: report.comparison.grosir,
                        barClass: 'bg-[#C81E73]',
                      },
                      {
                        label: 'Pembelian Campuran',
                        data: report.comparison.campuran,
                        barClass: 'bg-[#9333EA]',
                      },
                    ] as const
                  ).map((row) => {
                    const pct =
                      totalCompRevenue > 0
                        ? Math.round((row.data.revenue / totalCompRevenue) * 100)
                        : 0;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#1F181C]">{row.label}</span>
                          <span className="font-mono font-semibold tabular-nums text-[#1F181C]">
                            {formatRupiah(row.data.revenue)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F6EFF3]">
                          <div
                            className={`h-full rounded-full ${row.barClass}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="font-mono text-[11px] text-[#6B5B63]">
                          {row.data.orders} pesanan · {row.data.units} pcs produk
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Best Selling Products */}
              <section className="rounded-xl border border-[#EADFE4] bg-white p-5 lg:col-span-7">
                <h2 className="border-b border-[#F2E8ED] pb-3 text-sm font-semibold text-[#1F181C]">
                  Produk Terlaris
                </h2>
                {report.topProducts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#61525A]">
                    Belum ada data produk terjual pada periode ini.
                  </div>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-xs">
                      <thead className="border-b border-[#F2E8ED] text-[#6B5B63]">
                        <tr>
                          <th className="py-2 font-medium">Produk &amp; SKU</th>
                          <th className="py-2 text-right font-medium">Pesanan</th>
                          <th className="py-2 text-right font-medium">Unit Terjual</th>
                          <th className="py-2 text-right font-medium">Pendapatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F6EFF3]">
                        {report.topProducts.map((item) => (
                          <tr key={item.sku}>
                            <td className="py-2.5">
                              <p className="font-medium text-[#1F181C]">{item.name}</p>
                              <p className="font-mono text-[11px] text-[#6B5B63]">{item.sku}</p>
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-[#61525A]">
                              {item.orderCount}
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#1F181C]">
                              {item.totalQty} pcs
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#C81E73]">
                              {formatRupiah(item.totalRevenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
