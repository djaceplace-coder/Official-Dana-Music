import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Sparkles,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  ChatDocumentAttachment,
  Member,
  OrderRequest,
  OrderStatus,
  OrderType,
} from '../../types/database';

interface AdminOrdersPageProps {
  navigateAdmin?: (subroute: string) => void;
}

const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  ticket_order: 'Concert Ticket',
  vip_experience: 'VIP / Soundcheck',
  vinyl_preorder: 'Vinyl Pre-Order',
  merch_order: 'Merch Order',
  offer_claim: 'Partner Offer',
  custom_request: 'Custom Request',
};

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  pending_review: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  awaiting_payment: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  confirmed: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  fulfilled: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cancelled: 'bg-red-500/15 text-red-400 border-red-500/30',
};

export const AdminOrdersPage: React.FC<AdminOrdersPageProps> = ({ navigateAdmin }) => {
  const { orders, updateOrderStatus, deleteOrder, promptMemberChatFromAdmin, members } =
    useDatabase();

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<OrderType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  const [draftStatus, setDraftStatus] = useState<OrderStatus>('pending_review');
  const [draftFulfillmentCode, setDraftFulfillmentCode] = useState('');
  const [draftAdminNotes, setDraftAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [issuingChat, setIssuingChat] = useState(false);
  const [notice, setNotice] = useState('');

  const filteredOrders = orders.filter((order) => {
    if (typeFilter !== 'all' && order.orderType !== typeFilter) return false;
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        order.referenceCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.itemTitle.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null;

  useEffect(() => {
    if (selectedOrder) {
      setDraftStatus(selectedOrder.status);
      setDraftFulfillmentCode(selectedOrder.fulfillmentCode || '');
      setDraftAdminNotes(selectedOrder.adminNotes || '');
    }
  }, [selectedOrder?.id, selectedOrder?.status, selectedOrder?.fulfillmentCode, selectedOrder?.adminNotes]);

  const counts = {
    total: orders.length,
    pending: orders.filter((o) => o.status === 'pending_review').length,
    awaitingPayment: orders.filter((o) => o.status === 'awaiting_payment').length,
    confirmed: orders.filter((o) => o.status === 'confirmed').length,
    fulfilled: orders.filter((o) => o.status === 'fulfilled').length,
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setNotice('');
    try {
      await updateOrderStatus(
        selectedOrder.id,
        draftStatus,
        draftAdminNotes.trim(),
        draftFulfillmentCode.trim()
      );
      setNotice(`Saved status & fulfillment details for ${selectedOrder.referenceCode}.`);
      setTimeout(() => setNotice(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenChatAndIssueDoc = async () => {
    if (!selectedOrder) return;
    setIssuingChat(true);
    setNotice('');
    try {
      const existingMember = members.find(
        (m) =>
          (selectedOrder.memberUid && m.uid === selectedOrder.memberUid) ||
          m.email?.toLowerCase() === selectedOrder.customerEmail.toLowerCase()
      );

      const targetMember: Member = existingMember || {
        uid: selectedOrder.memberUid || `visitor-${selectedOrder.id}`,
        email: selectedOrder.customerEmail,
        displayName: selectedOrder.customerName,
        role: 'member',
        segments: ['diary_club'],
        confirmed18Plus: true,
        notificationPrefs: {
          shows: true,
          presales: true,
          music: true,
          offers: true,
          messages: true,
        },
        status: 'active',
      };

      const isTicketOrVip =
        selectedOrder.orderType === 'ticket_order' ||
        selectedOrder.orderType === 'vip_experience';

      const docAttachment: ChatDocumentAttachment = {
        docType: isTicketOrVip ? 'ticket_invoice' : 'order_receipt',
        title: isTicketOrVip
          ? `Official Ticket & Pass Confirmation — ${selectedOrder.itemTitle}`
          : `Official Order Receipt & Dispatch Summary — ${selectedOrder.itemTitle}`,
        referenceNumber: selectedOrder.referenceCode,
        issueDate: new Date().toISOString().split('T')[0],
        recipientName: selectedOrder.customerName,
        recipientEmail: selectedOrder.customerEmail,
        statusLabel:
          draftStatus === 'fulfilled'
            ? 'PAID & VERIFIED'
            : draftStatus === 'confirmed'
            ? 'ORDER VALIDATED'
            : 'ISSUED / DUE',
        items: [
          {
            description: selectedOrder.itemTitle,
            quantity: selectedOrder.quantity,
            unitPrice: selectedOrder.priceLabel || 'Official Desk Rate',
            total: selectedOrder.priceLabel
              ? `${selectedOrder.quantity} x ${selectedOrder.priceLabel}`
              : 'Confirmed by Desk',
          },
        ],
        subtotal: selectedOrder.priceLabel || 'Official Desk Allocation',
        feesOrTax: 'Included',
        totalAmount: selectedOrder.priceLabel || 'See Official Notes',
        verificationCode: `VER-${selectedOrder.referenceCode}`,
        notes:
          draftAdminNotes.trim() ||
          (draftFulfillmentCode.trim()
            ? `Fulfillment / E-Pass Code: ${draftFulfillmentCode.trim()}`
            : 'Issued directly from officialdanamusic.online Management Desk.'),
      };

      await promptMemberChatFromAdmin(
        targetMember,
        `Hello ${selectedOrder.customerName}, we have reviewed your request (${selectedOrder.referenceCode}) for ${selectedOrder.itemTitle}. Your official receipt & pass details are attached below.`,
        `${selectedOrder.referenceCode} · ${selectedOrder.itemTitle}`,
        { documentAttachment: docAttachment }
      );

      setNotice(
        `Receipt issued & chat synced for ${selectedOrder.customerEmail}. Opening Inbox & Live Chat...`
      );
      if (navigateAdmin) {
        setTimeout(() => navigateAdmin('inbox'), 450);
      }
    } finally {
      setIssuingChat(false);
    }
  };

  const handleDeleteOrder = async (order: OrderRequest) => {
    await deleteOrder(order.id);
    if (selectedOrderId === order.id) {
      setSelectedOrderId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2E3D] pb-4">
        <div>
          <h1 className="text-xl font-bold text-white">
            Orders, Ticket Reservations &amp; Pre-Order Fulfillment
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Every ticket request, «Like A Girl» vinyl pre-order, VIP pass, merch order, and partner
            offer claim across officialdanamusic.online routes directly here.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl border border-[#2A2E3D] bg-[#14161D]">
          <span className="text-[10px] font-mono uppercase text-gray-400 flex items-center justify-between">
            Total Requests <Package className="w-3.5 h-3.5 text-amber-400" />
          </span>
          <p className="text-2xl font-black text-white font-mono mt-1">{counts.total}</p>
        </div>
        <div className="p-4 rounded-xl border border-amber-500/40 bg-[#14161D]">
          <span className="text-[10px] font-mono uppercase text-amber-400 flex items-center justify-between">
            Pending Review <Clock className="w-3.5 h-3.5" />
          </span>
          <p className="text-2xl font-black text-amber-400 font-mono mt-1">{counts.pending}</p>
        </div>
        <div className="p-4 rounded-xl border border-[#2A2E3D] bg-[#14161D]">
          <span className="text-[10px] font-mono uppercase text-sky-400 flex items-center justify-between">
            Awaiting Payment <CreditCard className="w-3.5 h-3.5" />
          </span>
          <p className="text-2xl font-black text-sky-400 font-mono mt-1">
            {counts.awaitingPayment}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[#2A2E3D] bg-[#14161D]">
          <span className="text-[10px] font-mono uppercase text-indigo-400 flex items-center justify-between">
            Confirmed <Ticket className="w-3.5 h-3.5" />
          </span>
          <p className="text-2xl font-black text-indigo-400 font-mono mt-1">{counts.confirmed}</p>
        </div>
        <div className="p-4 rounded-xl border border-[#2A2E3D] bg-[#14161D]">
          <span className="text-[10px] font-mono uppercase text-emerald-400 flex items-center justify-between">
            Fulfilled <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
          <p className="text-2xl font-black text-emerald-400 font-mono mt-1">{counts.fulfilled}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by reference code, name, email, or item..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#14161D] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as OrderType | 'all')}
          className="px-3 py-2 rounded-lg bg-[#14161D] border border-[#2A2E3D] text-white"
        >
          <option value="all">All Order Types</option>
          {(Object.keys(ORDER_TYPE_LABELS) as OrderType[]).map((t) => (
            <option key={t} value={t}>
              {ORDER_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
          className="px-3 py-2 rounded-lg bg-[#14161D] border border-[#2A2E3D] text-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending_review">Pending Review</option>
          <option value="awaiting_payment">Awaiting Payment</option>
          <option value="confirmed">Confirmed</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Split List & Inspector */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] divide-y divide-[#2A2E3D] overflow-hidden">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => (
              <div
                key={order.id}
                onClick={() => setSelectedOrderId(order.id)}
                className={`p-4 cursor-pointer transition-colors ${
                  selectedOrder?.id === order.id ? 'bg-[#1F222E]' : 'hover:bg-[#1F222E]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-1">
                  <span className="text-amber-400 font-bold">{order.referenceCode}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded border uppercase ${
                      STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.pending_review
                    }`}
                  >
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-white truncate">{order.itemTitle}</h4>
                <p className="text-[11px] text-gray-300 mt-0.5 truncate">
                  {order.customerName} &bull;{' '}
                  <span className="text-gray-400 font-mono">{order.customerEmail}</span>
                </p>
                <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono mt-1.5 pt-1.5 border-t border-[#2A2E3D]/60">
                  <span>
                    {ORDER_TYPE_LABELS[order.orderType]} &times;{order.quantity}
                  </span>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 text-center text-xs text-gray-400 space-y-2">
              <Sparkles className="w-6 h-6 mx-auto text-amber-400 opacity-70" />
              <p>No matching orders or ticket reservations yet.</p>
            </div>
          )}
        </div>

        <div className="md:col-span-7">
          {selectedOrder ? (
            <div className="p-6 rounded-xl border border-[#2A2E3D] bg-[#14161D] space-y-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2A2E3D] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="text-amber-400 font-bold">{selectedOrder.referenceCode}</span>
                    <span className="text-gray-500">&bull;</span>
                    <span className="text-gray-300 uppercase">
                      {ORDER_TYPE_LABELS[selectedOrder.orderType]}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">{selectedOrder.itemTitle}</h2>
                  <p className="text-gray-400 font-mono">
                    Submitted {new Date(selectedOrder.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={issuingChat}
                    onClick={handleOpenChatAndIssueDoc}
                    className="px-3 py-1.5 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>
                      {issuingChat ? 'Opening...' : 'Open Live Chat & Issue Receipt/Invoice'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(selectedOrder)}
                    title="Delete Order"
                    className="p-1.5 rounded bg-[#1F222E] text-gray-400 hover:text-red-400 border border-[#2A2E3D]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Customer & Logistics Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg bg-[#0B0C10] border border-[#2A2E3D]">
                <div>
                  <span className="text-[10px] font-mono uppercase text-gray-500 block">
                    Customer Name
                  </span>
                  <span className="font-semibold text-white">{selectedOrder.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-gray-500 block">
                    Confirmation Email
                  </span>
                  <span className="font-mono text-amber-300">{selectedOrder.customerEmail}</span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-gray-500 block">
                    Quantity &amp; Tier
                  </span>
                  <span className="text-white font-mono">
                    x{selectedOrder.quantity}
                    {selectedOrder.priceLabel ? ` · ${selectedOrder.priceLabel}` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-gray-500 block">
                    Phone / City
                  </span>
                  <span className="text-gray-200 flex items-center gap-1">
                    {selectedOrder.city && <MapPin className="w-3 h-3 text-amber-400 shrink-0" />}
                    <span>
                      {[selectedOrder.city, selectedOrder.customerPhone].filter(Boolean).join(' · ') ||
                        'Not provided'}
                    </span>
                  </span>
                </div>
                {selectedOrder.shippingAddress && (
                  <div className="sm:col-span-2 pt-2 border-t border-[#2A2E3D]">
                    <span className="text-[10px] font-mono uppercase text-gray-500 block">
                      Shipping Address
                    </span>
                    <span className="text-white">{selectedOrder.shippingAddress}</span>
                  </div>
                )}
                {selectedOrder.notes && (
                  <div className="sm:col-span-2 pt-2 border-t border-[#2A2E3D]">
                    <span className="text-[10px] font-mono uppercase text-gray-500 block">
                      Fan / Delivery Notes
                    </span>
                    <p className="text-gray-300 whitespace-pre-line">{selectedOrder.notes}</p>
                  </div>
                )}
              </div>

              {/* Fulfillment Update Form */}
              <form onSubmit={handleSaveOrder} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-semibold">Fulfillment Status</label>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as OrderStatus)}
                      className="w-full px-3 py-2 rounded-lg bg-[#1F222E] border border-[#2A2E3D] text-white"
                    >
                      <option value="pending_review">Pending Review</option>
                      <option value="awaiting_payment">Awaiting Payment</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="fulfilled">Fulfilled</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-semibold">
                      Tracking / E-Pass Code
                    </label>
                    <input
                      type="text"
                      value={draftFulfillmentCode}
                      onChange={(e) => setDraftFulfillmentCode(e.target.value)}
                      placeholder="e.g. CH-POST-88421 or EPASS-3004"
                      className="w-full px-3 py-2 rounded-lg bg-[#1F222E] border border-[#2A2E3D] text-white font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400 font-semibold">
                    Admin Fulfillment &amp; Member Dispatch Notes
                  </label>
                  <textarea
                    rows={3}
                    value={draftAdminNotes}
                    onChange={(e) => setDraftAdminNotes(e.target.value)}
                    placeholder="Dispatch timeline, e-pass pickup instructions, or payment link notes..."
                    className="w-full p-3 rounded-lg bg-[#1F222E] border border-[#2A2E3D] text-white"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 disabled:opacity-50"
                  >
                    {saving ? 'Saving Updates...' : 'Save Fulfillment Update'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="p-12 text-center rounded-xl border border-[#2A2E3D] bg-[#14161D] text-xs text-gray-400">
              Select an order or ticket request on the left to review customer details, update
              status, or issue an official verification receipt.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
