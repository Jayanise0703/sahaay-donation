import { Download, Printer, ShieldCheck, X } from 'lucide-react';
import { formatDateTimeFull, formatINR, formatNumber, getBatchSeal } from '../api/client';
import type { Donation, User } from '../types/donum';

interface ReceiptModalProps {
  donation: Donation | null;
  user: User;
  onClose: () => void;
}

export function ReceiptModal({ donation, user, onClose }: ReceiptModalProps) {
  if (!donation) return null;

  const receiptNo = `REC-SH-${donation.donationId}`;
  const batchSeal = getBatchSeal(donation.donationId, donation.donationDate);
  const formattedAmount =
    donation.type === 'Cash'
      ? `INR ${formatINR(donation.amountOrQuantity).replace('₹', '')}`
      : `${formatNumber(donation.amountOrQuantity)} units (${donation.itemName ?? 'Relief Goods'})`;

  const handleDownload = () => {
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sahaay Receipt ${receiptNo}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #121212; max-width: 680px; margin: 40px auto; padding: 32px; border: 1px solid #E2DFD9; border-radius: 4px; }
  h1 { margin: 0; color: #F15A29; text-align: center; }
  .sub { text-align: center; font-weight: 600; color: #63615C; margin-bottom: 18px; }
  hr { border: none; border-top: 2px solid #F15A29; margin: 20px 0; }
  h2 { text-align: center; font-size: 16px; letter-spacing: 0.08em; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  td { padding: 10px 8px; border-bottom: 1px solid #eee; font-size: 14px; }
  td.label { color: #63615C; font-weight: 600; width: 38%; }
  .note { text-align: center; font-size: 13px; color: #444; margin-top: 24px; line-height: 1.5; }
  .thanks { text-align: center; font-weight: 700; color: #F15A29; margin-top: 16px; }
</style>
</head>
<body>
  <h1>Sahaay</h1>
  <div class="sub">Humanitarian Relief &amp; Dispatch Atlas</div>
  <hr />
  <h2>OFFICIAL DONATION RECEIPT</h2>
  <table>
    <tr><td class="label">Receipt No</td><td>${receiptNo}</td></tr>
    <tr><td class="label">Ledger Batch Seal</td><td>${batchSeal}</td></tr>
    <tr><td class="label">Date</td><td>${formatDateTimeFull(donation.donationDate)}</td></tr>
    <tr><td class="label">Donor Name</td><td>${user.fullName}</td></tr>
    <tr><td class="label">Donor Email</td><td>${user.email}</td></tr>
    <tr><td class="label">Donation Type</td><td>${donation.type}</td></tr>
    <tr><td class="label">Amount / Qty</td><td>${formattedAmount}</td></tr>
    ${donation.campaignName ? `<tr><td class="label">Campaign</td><td>${donation.campaignName}</td></tr>` : ''}
    ${donation.transactionId ? `<tr><td class="label">Transaction ID</td><td>${donation.transactionId}</td></tr>` : ''}
    <tr><td class="label">Status</td><td>Received &amp; Acknowledged</td></tr>
  </table>
  <hr />
  <p class="note">This receipt is issued for tax deduction purposes under Section 80G of the Income Tax Act. Sahaay Foundation is a registered non-profit organization.</p>
  <p class="thanks">Thank you for your verified contribution towards disaster relief.</p>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sahaay_Receipt_${donation.donationId}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div
        className="w-full max-w-lg rounded border shadow-2xl"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: 'var(--rule)' }}>
          <h2 id="receipt-modal-title" className="text-base font-bold" style={{ color: 'var(--text)' }}>
            Section 80G Official Receipt
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="rounded p-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div id="sahaay-receipt-printable" className="px-6 py-6">
          <div className="text-center">
            <div className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--accent)' }}>
              Sahaay
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
              Humanitarian Relief &amp; Dispatch Atlas
            </div>
          </div>

          <div className="my-4 border-t-2" style={{ borderColor: 'var(--accent)' }} />

          <div className="text-center text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text)' }}>
            Official Donation Receipt
          </div>

          <dl className="mt-5 divide-y text-sm" style={{ borderColor: 'var(--rule)' }}>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Receipt No</dt>
              <dd className="font-mono font-semibold" style={{ color: 'var(--text)' }}>
                {receiptNo}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="inline-flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--sky)' }} />
                Batch Seal
              </dt>
              <dd className="font-mono text-xs font-semibold" style={{ color: 'var(--sky-ink)' }}>
                {batchSeal}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Date</dt>
              <dd className="tabular-nums font-medium" style={{ color: 'var(--text)' }}>
                {formatDateTimeFull(donation.donationDate)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Donor Name</dt>
              <dd className="font-semibold" style={{ color: 'var(--text)' }}>
                {user.fullName}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Donor Email</dt>
              <dd style={{ color: 'var(--text)' }}>{user.email}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Donation Type</dt>
              <dd className="font-semibold" style={{ color: 'var(--text)' }}>
                {donation.type}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Amount / Qty</dt>
              <dd className="font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formattedAmount}
              </dd>
            </div>
            {donation.campaignName && (
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="shrink-0" style={{ color: 'var(--muted)' }}>
                  Campaign
                </dt>
                <dd className="text-right font-medium" style={{ color: 'var(--text)' }}>
                  {donation.campaignName}
                </dd>
              </div>
            )}
            {donation.transactionId && (
              <div className="flex justify-between py-2.5">
                <dt style={{ color: 'var(--muted)' }}>Transaction ID</dt>
                <dd className="font-mono text-xs font-semibold" style={{ color: 'var(--text)' }}>
                  {donation.transactionId}
                </dd>
              </div>
            )}
            <div className="flex justify-between py-2.5">
              <dt style={{ color: 'var(--muted)' }}>Status</dt>
              <dd className="font-semibold" style={{ color: 'var(--ok)' }}>
                Received &amp; Acknowledged
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-center text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
            This receipt is issued for tax deduction purposes under Section 80G of the Income Tax Act. Sahaay
            Foundation is a registered non-profit organization.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center justify-end gap-2.5 border-t px-6 py-4"
          style={{ borderColor: 'var(--rule)' }}
        >
          <button
            type="button"
            onClick={handleDownload}
            className="sahaay-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Download receipt
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="sahaay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
