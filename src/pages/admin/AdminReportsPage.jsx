// ====================================================================
// SERBIS - ADMIN FINANCIAL & TRANSACTION REPORTS
// ====================================================================
import React, { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/Badge';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatFullPrintDateTime(dateInput) {
  const date = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function AdminReportsPage() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReportData() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const { data: ordData } = await supabase
          .from('orders')
          .select(`
            id,
            order_number,
            service_id,
            total_price,
            payment_status,
            order_status,
            created_at,
            profiles (
              full_name,
              email
            ),
            services (
              id,
              name
            )
          `)
          .order('created_at', { ascending: false });

        const { data: svcData } = await supabase
          .from('services')
          .select('*');

        setOrders(ordData || []);
        setServices(svcData || []);
      } catch (err) {
        console.error('Error fetching report data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchReportData();
  }, []);

  // Compute stats
  const totalVerifiedRevenue = orders
    .filter((o) => o.payment_status === 'Pembayaran Diterima')
    .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);

  const completedOrders = orders.filter((o) => o.order_status === 'Pesanan Selesai').length;
  const processingOrders = orders.filter((o) =>
    ['Menunggu Verifikasi', 'Pembayaran Diterima', 'Pesanan Diproses', 'Revisi'].includes(
      o.order_status
    )
  ).length;

  // Service breakdown
  const serviceStats = services
    .map((svc) => {
      const matchedOrders = orders.filter((o) => o.service_id === svc.id);
      const count = matchedOrders.length;
      const revenue = matchedOrders
        .filter((o) => o.payment_status === 'Pembayaran Diterima')
        .reduce((acc, curr) => acc + (Number(curr.total_price) || 0), 0);
      return {
        id: svc.id,
        name: svc.name,
        count,
        revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const adminName = profile?.full_name || user?.email?.split('@')[0] || 'Administrator';
  const adminEmail = profile?.email || user?.email || '-';

  // Build clean formal A4 print document inside an isolated iframe
  const handlePrint = () => {
    const printedAt = formatFullPrintDateTime(new Date());

    const transactionRowsHtml =
      orders.length > 0
        ? orders
            .map((order, idx) => {
              const customerName = order.profiles?.full_name || 'Tanpa Nama';
              const customerEmail = order.profiles?.email || '-';
              const serviceName = order.services?.name || 'Layanan Digital';
              const txTime = formatFullPrintDateTime(order.created_at);
              return `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="mono">${escapeHtml(order.order_number)}</td>
                  <td>
                    <div class="bold">${escapeHtml(customerName)}</div>
                    <div class="muted">${escapeHtml(customerEmail)}</div>
                  </td>
                  <td>${escapeHtml(serviceName)}</td>
                  <td>${escapeHtml(txTime)}</td>
                  <td>
                    <div>${escapeHtml(order.payment_status)}</div>
                    <div class="muted">${escapeHtml(order.order_status)}</div>
                  </td>
                  <td class="text-right bold">${escapeHtml(formatRupiah(order.total_price))}</td>
                </tr>
              `;
            })
            .join('')
        : `
          <tr>
            <td colspan="7" class="text-center muted" style="padding: 18px;">
              Belum ada data transaksi tercatat.
            </td>
          </tr>
        `;

    const serviceRowsHtml =
      serviceStats.length > 0
        ? serviceStats
            .map((item, idx) => {
              const percentage =
                totalVerifiedRevenue > 0
                  ? Math.round((item.revenue / totalVerifiedRevenue) * 100)
                  : 0;
              return `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="bold">${escapeHtml(item.name)}</td>
                  <td class="text-center">${item.count} pesanan</td>
                  <td class="text-right bold">${escapeHtml(formatRupiah(item.revenue))}</td>
                  <td class="text-center">${percentage}%</td>
                </tr>
              `;
            })
            .join('')
        : `
          <tr>
            <td colspan="5" class="text-center muted" style="padding: 16px;">
              Belum ada data layanan.
            </td>
          </tr>
        `;

    const reportHtml = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Laporan Transaksi SERBIS - ${escapeHtml(printedAt)}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 14mm 14mm 16mm 14mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
              color: #0f172a;
              background: #ffffff;
              margin: 0;
              padding: 0;
              font-size: 11px;
              line-height: 1.45;
            }
            .doc-header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-bottom: 2px solid #0f172a;
              padding-bottom: 12px;
              margin-bottom: 14px;
            }
            .brand-title {
              font-size: 18px;
              font-weight: 800;
              letter-spacing: -0.02em;
              color: #0f172a;
              margin: 0;
            }
            .brand-sub {
              font-size: 10px;
              font-weight: 700;
              color: #0284c7;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              margin-top: 2px;
            }
            .doc-name {
              font-size: 14px;
              font-weight: 800;
              text-align: right;
              text-transform: uppercase;
              color: #0f172a;
              margin: 0;
            }
            .doc-meta-right {
              font-size: 10px;
              color: #475569;
              text-align: right;
              margin-top: 3px;
            }
            .meta-box {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 10px 12px;
              margin-bottom: 14px;
            }
            .meta-label {
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              color: #64748b;
              font-weight: 700;
            }
            .meta-val {
              font-size: 11px;
              font-weight: 700;
              color: #0f172a;
              margin-top: 2px;
            }
            .kpi-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 8px;
              margin-bottom: 16px;
            }
            .kpi-card {
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 9px 10px;
              background: #ffffff;
            }
            .kpi-label {
              font-size: 9.5px;
              color: #64748b;
              font-weight: 700;
              text-transform: uppercase;
            }
            .kpi-value {
              font-size: 14px;
              font-weight: 800;
              color: #0f172a;
              margin-top: 3px;
            }
            .section-title {
              font-size: 12px;
              font-weight: 800;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 0.03em;
              margin: 16px 0 8px 0;
              padding-bottom: 4px;
              border-bottom: 1px solid #e2e8f0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
              font-size: 10px;
            }
            thead {
              display: table-header-group;
            }
            tr {
              break-inside: avoid;
              page-break-inside: avoid;
            }
            th {
              background: #f1f5f9;
              color: #334155;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 9px;
              letter-spacing: 0.04em;
              border: 1px solid #cbd5e1;
              padding: 7px 8px;
              text-align: left;
            }
            td {
              border: 1px solid #cbd5e1;
              padding: 6px 8px;
              vertical-align: top;
              color: #1e293b;
            }
            tbody tr:nth-child(even) {
              background: #fafbfc;
            }
            tfoot td {
              background: #f1f5f9;
              font-weight: 800;
              color: #0f172a;
              border-top: 2px solid #94a3b8;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: 700; }
            .mono { font-family: Consolas, Monaco, monospace; font-weight: 700; }
            .muted { font-size: 9px; color: #64748b; }
            .signature-row {
              display: flex;
              justify-content: flex-end;
              margin-top: 22px;
              break-inside: avoid;
            }
            .signature-box {
              width: 230px;
              text-align: center;
              font-size: 10px;
            }
            .signature-space {
              height: 48px;
            }
            .signature-name {
              font-weight: 800;
              border-top: 1px solid #334155;
              padding-top: 4px;
            }
          </style>
        </head>
        <body>
          <div class="doc-header">
            <div>
              <h1 class="brand-title">SERBIS</h1>
              <div class="brand-sub">Serba Bisa Digital</div>
            </div>
            <div>
              <h2 class="doc-name">Laporan Transaksi &amp; Penjualan</h2>
              <div class="doc-meta-right">Dokumen Rekapitulasi Resmi Admin</div>
            </div>
          </div>

          <div class="meta-box">
            <div>
              <div class="meta-label">Dicetak Oleh (Admin)</div>
              <div class="meta-val">${escapeHtml(adminName)}</div>
              <div class="muted">${escapeHtml(adminEmail)}</div>
            </div>
            <div>
              <div class="meta-label">Waktu &amp; Tanggal Cetak</div>
              <div class="meta-val">${escapeHtml(printedAt)} WIB</div>
              <div class="muted">Total ${orders.length} transaksi tercatat</div>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Pendapatan Terverifikasi</div>
              <div class="kpi-value">${escapeHtml(formatRupiah(totalVerifiedRevenue))}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Total Transaksi</div>
              <div class="kpi-value">${orders.length}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Pesanan Selesai</div>
              <div class="kpi-value">${completedOrders}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Dalam Pengerjaan</div>
              <div class="kpi-value">${processingOrders}</div>
            </div>
          </div>

          <div class="section-title">Rincian Transaksi Pengguna</div>
          <table>
            <thead>
              <tr>
                <th style="width: 28px;" class="text-center">No</th>
                <th style="width: 112px;">No. Pesanan</th>
                <th>Nama User &amp; Email</th>
                <th>Layanan</th>
                <th style="width: 130px;">Tanggal &amp; Waktu</th>
                <th style="width: 112px;">Status</th>
                <th style="width: 92px;" class="text-right">Nominal</th>
              </tr>
            </thead>
            <tbody>
              ${transactionRowsHtml}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="6" class="text-right">TOTAL PENDAPATAN TERVERIFIKASI</td>
                <td class="text-right">${escapeHtml(formatRupiah(totalVerifiedRevenue))}</td>
              </tr>
            </tfoot>
          </table>

          <div class="section-title">Rekapitulasi Performa Per Layanan</div>
          <table>
            <thead>
              <tr>
                <th style="width: 28px;" class="text-center">No</th>
                <th>Nama Layanan</th>
                <th style="width: 100px;" class="text-center">Jumlah Pesanan</th>
                <th style="width: 120px;" class="text-right">Total Pendapatan</th>
                <th style="width: 85px;" class="text-center">Kontribusi</th>
              </tr>
            </thead>
            <tbody>
              ${serviceRowsHtml}
            </tbody>
          </table>

          <div class="signature-row">
            <div class="signature-box">
              <div>Dicetak pada ${escapeHtml(printedAt)}</div>
              <div>Administrator SERBIS</div>
              <div class="signature-space"></div>
              <div class="signature-name">${escapeHtml(adminName)}</div>
              <div class="muted">${escapeHtml(adminEmail)}</div>
            </div>
          </div>
        </body>
      </html>
    `;

    // Render into a temporary hidden iframe so printing produces a clean A4 document
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    doc.open();
    doc.write(reportHtml);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1000);
      }
    };

    // Allow layout in iframe to settle before invoking print dialog
    setTimeout(triggerPrint, 200);
  };

  return (
    <div className="space-y-8">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Laporan Transaksi &amp; Penjualan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Ringkasan data pendapatan, performa per kategori layanan, dan rincian transaksi pengguna SERBIS.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-sm transition shrink-0"
        >
          <Printer className="w-4 h-4" />
          Cetak Laporan
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Menganalisis data transaksi..." />
      ) : (
        <>
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 block mb-1">
                Pendapatan Bersih
              </span>
              <p className="text-2xl font-extrabold text-emerald-700">
                {formatRupiah(totalVerifiedRevenue)}
              </p>
              <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                Dari pesanan terverifikasi
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 block mb-1">
                Total Transaksi
              </span>
              <p className="text-2xl font-extrabold text-slate-900">
                {orders.length}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Seluruh pesanan masuk</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 block mb-1">
                Pesanan Selesai
              </span>
              <p className="text-2xl font-extrabold text-brand-700">
                {completedOrders}
              </p>
              <p className="text-[11px] text-brand-600 mt-1">100% tuntas</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 block mb-1">
                Dalam Pengerjaan
              </span>
              <p className="text-2xl font-extrabold text-cyan-700">
                {processingOrders}
              </p>
              <p className="text-[11px] text-cyan-600 mt-1">Aktif berproses</p>
            </div>
          </div>

          {/* Transaction Details with User Name, Email & Date/Time */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Rincian Transaksi Pengguna
                </h3>
                <p className="text-xs text-slate-400">
                  Menampilkan nama pengguna, email, waktu transaksi lengkap, dan status pembayaran
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Dicetak oleh: <strong className="text-slate-800">{adminName}</strong> ({adminEmail})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">No. Pesanan</th>
                    <th className="px-5 py-3.5">Nama User &amp; Email</th>
                    <th className="px-5 py-3.5">Layanan</th>
                    <th className="px-5 py-3.5">Waktu &amp; Tanggal</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {orders.length > 0 ? (
                    orders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-4 font-mono font-semibold text-slate-900">
                          {order.order_number}
                        </td>
                        <td className="px-5 py-4">
                          <span className="block font-bold text-slate-900">
                            {order.profiles?.full_name || 'Tanpa Nama'}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {order.profiles?.email || '-'}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-medium text-slate-800">
                          {order.services?.name || 'Layanan Digital'}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          {formatDate(order.created_at, true)}
                        </td>
                        <td className="px-5 py-4 space-y-1">
                          <div>
                            <PaymentStatusBadge status={order.payment_status} size="sm" />
                          </div>
                          <div>
                            <OrderStatusBadge status={order.order_status} size="sm" />
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-slate-900">
                          {formatRupiah(order.total_price)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-5 py-8 text-center text-xs text-slate-400">
                        Belum ada data transaksi tercatat.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Performance breakdown by Service */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                Performa Penjualan Berdasarkan Layanan
              </h3>
              <p className="text-xs text-slate-400">
                Daftar volume pemesanan dan total omset per layanan digital
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Nama Layanan</th>
                    <th className="px-5 py-3.5">Jumlah Pesanan</th>
                    <th className="px-5 py-3.5">Total Pendapatan</th>
                    <th className="px-5 py-3.5">Kontribusi Omset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {serviceStats.map((item) => {
                    const percentage =
                      totalVerifiedRevenue > 0
                        ? Math.round((item.revenue / totalVerifiedRevenue) * 100)
                        : 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-4 font-bold text-slate-900">
                          {item.name}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-700">
                          {item.count} pesanan
                        </td>
                        <td className="px-5 py-4 font-bold text-brand-700">
                          {formatRupiah(item.revenue)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-brand-600 h-2 rounded-full"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="font-semibold text-xs text-slate-600">
                              {percentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

