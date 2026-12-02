import React from 'react';
import {
  CheckCircle2,
  Printer,
  ShieldCheck,
  Receipt,
  Ticket,
  ShoppingBag,
  Calendar,
} from 'lucide-react';
import { ChatDocumentAttachment } from '../../types/database';

export function downloadOfficialDocument(docData: ChatDocumentAttachment): void {
  const rowsHtml = docData.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;">${item.description}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${item.unitPrice}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${item.total}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>${docData.title} — ${docData.referenceNumber}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; color: #1c1714; padding: 40px; max-width: 720px; margin: 0 auto; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1c1714; padding-bottom: 20px; margin-bottom: 24px; }
      .brand { font-size: 22px; font-weight: 800; letter-spacing: 0.04em; }
      .sub { font-size: 11px; color: #51473f; margin-top: 4px; }
      .badge { display: inline-block; padding: 4px 10px; border: 1px solid #059669; color: #059669; font-size: 11px; font-weight: 700; border-radius: 4px; }
      table { width: 100%; border-collapse: collapse; margin: 24px 0; font-size: 13px; }
      th { text-align: left; font-size: 11px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #1c1714; padding-bottom: 8px; }
      .totals { margin-left: auto; width: 260px; font-size: 13px; }
      .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
      .grand { border-top: 2px solid #1c1714; margin-top: 6px; padding-top: 10px !important; font-weight: 800; font-size: 15px; }
      .seal { margin-top: 32px; padding: 14px; background: #f7f4ee; border: 1px solid #e5e0d8; border-radius: 8px; font-size: 11px; color: #44403c; }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <div class="brand">DANA OFFICIAL MANAGEMENT</div>
        <div class="sub">officialdanamusic.online · Biel/Bienne, Switzerland · Verified Document</div>
      </div>
      <div style="text-align:right;">
        <div class="badge">${docData.statusLabel}</div>
        <div class="sub" style="margin-top:8px;">Ref: <strong>${docData.referenceNumber}</strong></div>
        <div class="sub">Issued: ${docData.issueDate}</div>
      </div>
    </div>
    <h2 style="margin:0 0 12px 0;font-size:18px;">${docData.title}</h2>
    <p style="font-size:13px;margin:0 0 18px 0;">
      <strong>Issued To:</strong> ${docData.recipientName} (${docData.recipientEmail})
    </p>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>${docData.subtotal}</span></div>
      <div><span>Fees / Shipping / VAT</span><span>${docData.feesOrTax}</span></div>
      <div class="grand"><span>Total</span><span>${docData.totalAmount}</span></div>
    </div>
    ${docData.notes ? `<p style="font-size:12px;color:#374151;margin-top:20px;"><strong>Official Notes:</strong> ${docData.notes}</p>` : ''}
    <div class="seal">
      <strong>Authenticity Verification Code:</strong> ${docData.verificationCode}<br/>
      Issued directly via officialdanamusic.online DANA Official Management Console.
    </div>
  </body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${docData.referenceNumber.toLowerCase()}-dana-official.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface ChatDocumentCardProps {
  docData?: ChatDocumentAttachment;
  docAttachment?: ChatDocumentAttachment;
  compact?: boolean;
}

export const ChatDocumentCard: React.FC<ChatDocumentCardProps> = ({
  docData,
  docAttachment,
  compact = false,
}) => {
  const doc = docData || docAttachment;
  if (!doc) return null;

  const iconMap = {
    merch_invoice: ShoppingBag,
    ticket_invoice: Ticket,
    booking_invoice: Calendar,
    order_receipt: Receipt,
  };
  const Icon = iconMap[doc.docType] || Receipt;

  const badgeStyles: Record<string, string> = {
    'PAID & VERIFIED': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    'ORDER VALIDATED': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    'BOOKING CONFIRMED': 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    'ISSUED / DUE': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  };

  return (
    <div
      className={`rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden shadow-lg ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent)] font-bold truncate">
              DANA Official Management · Document
            </p>
            <h4 className="font-bold text-[var(--text-primary)] truncate">{doc.title}</h4>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider shrink-0 ${
            badgeStyles[doc.statusLabel] || badgeStyles['ORDER VALIDATED']
          }`}
        >
          {doc.statusLabel}
        </span>
      </div>

      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-[11px] bg-[var(--bg-secondary)]/50">
        <div>
          <span className="text-[var(--text-muted)] block text-[10px]">Issued To</span>
          <span className="font-semibold text-[var(--text-primary)]">{doc.recipientName}</span>
          <span className="block text-[10px] text-[var(--text-muted)] truncate">
            {doc.recipientEmail}
          </span>
        </div>
        <div className="text-right font-mono">
          <span className="text-[var(--text-muted)] block text-[10px]">Reference &amp; Date</span>
          <span className="font-bold text-[var(--text-primary)]">{doc.referenceNumber}</span>
          <span className="block text-[10px] text-[var(--text-muted)]">{doc.issueDate}</span>
        </div>
      </div>

      <div className="px-4 py-3 space-y-2">
        <div className="space-y-1.5">
          {doc.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 py-1 border-b border-[var(--border-subtle)]/60 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="font-medium text-[var(--text-primary)]">{item.description}</p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  Qty {item.quantity} &times; {item.unitPrice}
                </p>
              </div>
              <span className="font-mono font-semibold text-[var(--text-primary)] shrink-0 tabular-nums">
                {item.total}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1 text-[11px]">
          <div className="flex justify-between text-[var(--text-muted)]">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{doc.subtotal}</span>
          </div>
          <div className="flex justify-between text-[var(--text-muted)]">
            <span>Fees / Shipping / VAT</span>
            <span className="font-mono tabular-nums">{doc.feesOrTax}</span>
          </div>
          <div className="flex justify-between text-xs font-bold text-[var(--text-primary)] pt-1 border-t border-[var(--border-subtle)]">
            <span>Total Amount</span>
            <span className="font-mono text-[var(--accent)] tabular-nums">{doc.totalAmount}</span>
          </div>
        </div>

        {doc.notes && (
          <p className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60 p-2.5 rounded-lg border border-[var(--border-subtle)] leading-relaxed">
            {doc.notes}
          </p>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[var(--bg-elevated)]/80 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap text-[10px]">
        <div className="flex items-center gap-1.5 text-emerald-400 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>VERIFIED · {doc.verificationCode}</span>
        </div>
        <button
          type="button"
          onClick={() => downloadOfficialDocument(doc)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)] font-semibold transition-colors"
        >
          <Printer className="w-3 h-3" />
          <span>Download Copy</span>
        </button>
      </div>
    </div>
  );
};

export const VerifiedOrderSeal: React.FC<{ code: string }> = ({ code }) => (
  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400">
    <CheckCircle2 className="w-3 h-3" />
    <span>Verified {code}</span>
  </span>
);
