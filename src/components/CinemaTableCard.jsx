import React from 'react';
import { Check, Receipt } from 'lucide-react';

export default function CinemaTableCard({
    table,
    isSelected = false,
    guestCount = null,
    onClick,
    mode = 'normal', // 'normal' | 'assign'
    onTransfer,
    onOpenBill,
    onRequestPayment
}) {
    const totalSeats = Number(table.capacity) || 4;
    const topSeats = Math.ceil(totalSeats / 2);
    const bottomSeats = totalSeats - topSeats;

    // Check suitability if guestCount is passed
    const isNotEnoughSeats = guestCount !== null && totalSeats < guestCount;
    const isAvailable = table.status === 'available';
    const isOccupied = table.status === 'occupied';
    const isWaitingPayment = table.status === 'waiting_payment';
    const isReserved = table.status === 'reserved';

    // Status label and colors
    let statusLabel = 'Trống';
    let statusBadgeCls = 'text-emerald-700 bg-emerald-50 border-emerald-300';
    let cardBorderCls = 'border-emerald-200 bg-white hover:border-emerald-400';
    let chairCls = 'bg-emerald-50 border-emerald-400 text-emerald-800';

    if (isSelected) {
        statusLabel = 'Đang chọn';
        statusBadgeCls = 'text-white bg-blue-600 border-blue-600';
        cardBorderCls = 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-400 shadow-md';
        chairCls = 'bg-blue-600 border-blue-700 text-white shadow-xs';
    } else if (isNotEnoughSeats) {
        statusLabel = 'Không đủ chỗ';
        statusBadgeCls = 'text-slate-500 bg-slate-100 border-slate-300';
        cardBorderCls = 'border-slate-200 bg-slate-50/70 opacity-60';
        chairCls = 'bg-slate-100 border-slate-300 text-slate-500';
    } else if (isOccupied) {
        statusLabel = 'Có khách';
        statusBadgeCls = 'text-rose-700 bg-rose-50 border-rose-300';
        cardBorderCls = 'border-rose-200 bg-rose-50/40 hover:border-rose-400';
        chairCls = 'bg-rose-100 border-rose-400 text-rose-800';
    } else if (isWaitingPayment) {
        statusLabel = 'Chờ TT';
        statusBadgeCls = 'text-amber-700 bg-amber-50 border-amber-300';
        cardBorderCls = 'border-amber-200 bg-amber-50/40 hover:border-amber-400';
        chairCls = 'bg-amber-100 border-amber-400 text-amber-800';
    } else if (isReserved) {
        statusLabel = 'Đã đặt';
        statusBadgeCls = 'text-violet-700 bg-violet-50 border-violet-300';
        cardBorderCls = 'border-violet-200 bg-violet-50/40 hover:border-violet-400';
        chairCls = 'bg-violet-100 border-violet-400 text-violet-800';
    }

    // Wooden table width based on capacity
    const getTableWidth = () => {
        if (totalSeats <= 2) return 'w-14 h-11 rounded-full';
        if (totalSeats <= 4) return 'w-20 h-10 rounded-xl';
        if (totalSeats <= 6) return 'w-28 h-10 rounded-xl';
        if (totalSeats <= 8) return 'w-36 h-10 rounded-xl';
        return 'w-44 h-10 rounded-xl';
    };

    // Table number text (e.g. 01, 02)
    const numMatch = table.table_number.match(/\d+/);
    const shortNumber = numMatch ? String(numMatch[0]).padStart(2, '0') : table.table_number;

    // Check fit indicator (Vừa đủ / Dư X chỗ)
    let fitBadge = null;
    if (guestCount !== null && isAvailable && !isNotEnoughSeats) {
        if (totalSeats === guestCount) {
            fitBadge = <span className="bg-emerald-100 text-emerald-700 font-extrabold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200">Vừa đủ</span>;
        } else if (totalSeats > guestCount) {
            fitBadge = <span className="bg-emerald-50 text-emerald-600 font-bold text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-100">Dư {totalSeats - guestCount} chỗ</span>;
        }
    }

    const handleClick = () => {
        if (mode === 'assign') {
            if (isNotEnoughSeats || !isAvailable) return;
        }
        if (onClick) onClick(table);
    };

    return (
        <div
            onClick={handleClick}
            className={`relative p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between select-none ${cardBorderCls} ${
                isSelected ? 'scale-[1.02]' : isNotEnoughSeats ? 'cursor-not-allowed' : 'hover:-translate-y-0.5 hover:shadow-md'
            }`}
        >
            {/* Checkmark badge when selected */}
            {isSelected && (
                <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md ring-2 ring-white z-10">
                    <Check size={14} strokeWidth={3} />
                </div>
            )}

            {/* Header: Table Number & Status badge */}
            <div className="flex justify-between items-center mb-2">
                <span className="font-extrabold text-sm text-slate-800">{table.table_number}</span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadgeCls}`}>
                    {statusLabel}
                </span>
            </div>

            {/* Center: Cinema Chairs + Wooden Desk */}
            <div className="my-2 flex flex-col items-center justify-center">
                {/* Top Row Chairs */}
                <div className="flex items-center justify-center gap-1.5 mb-1.5">
                    {Array.from({ length: topSeats }).map((_, i) => (
                        <div
                            key={`top-${i}`}
                            className={`w-5 h-5 rounded-sm border flex items-center justify-center text-[9px] font-bold transition-colors ${chairCls}`}
                        >
                            {i + 1}
                        </div>
                    ))}
                </div>

                {/* Desk with Table Number */}
                <div
                    style={
                        totalSeats <= 2
                            ? { background: 'linear-gradient(180deg, #c5ccd6 0%, #a8b3c2 100%)' }
                            : { background: 'linear-gradient(180deg, #d8a06e 0%, #be8452 100%)', boxShadow: '0 2px 5px rgba(190,132,82,0.35)' }
                    }
                    className={`flex items-center justify-center text-xs font-black shadow-inner ${
                        totalSeats <= 2 ? 'text-slate-700' : 'text-amber-950'
                    } ${getTableWidth()}`}
                >
                    {shortNumber}
                </div>

                {/* Bottom Row Chairs */}
                <div className="flex items-center justify-center gap-1.5 mt-1.5">
                    {Array.from({ length: bottomSeats }).map((_, i) => (
                        <div
                            key={`bot-${i}`}
                            className={`w-5 h-5 rounded-sm border flex items-center justify-center text-[9px] font-bold transition-colors ${chairCls}`}
                        >
                            {topSeats + i + 1}
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer: Capacity & Fit badge */}
            <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100/80 text-xs">
                <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    🪑 {totalSeats} chỗ ngồi
                </span>
                {fitBadge}
            </div>

            {/* Extra POS Actions (Only in normal mode on Tables.jsx) */}
            {mode === 'normal' && (
                <div className="mt-2 space-y-1.5 pt-1 border-t border-slate-100/80" onClick={(e) => e.stopPropagation()}>
                    {Number(table.current_total) > 0 && (
                        <div className="text-xs font-bold text-slate-700 text-center py-0.5 bg-slate-50 rounded">
                            Tạm tính: {Number(table.current_total).toLocaleString()}đ
                        </div>
                    )}
                    {isOccupied && (
                        <div className="grid grid-cols-2 gap-1.5">
                            {onTransfer && (
                                <button
                                    onClick={() => onTransfer(table)}
                                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 py-1 px-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-0.5 shadow-2xs"
                                >
                                    🔄 Đổi bàn
                                </button>
                            )}
                            {onRequestPayment && (
                                <button
                                    onClick={() => onRequestPayment(table)}
                                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 py-1 px-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-0.5 shadow-2xs"
                                >
                                    Yêu cầu TT
                                </button>
                            )}
                        </div>
                    )}
                    {!isAvailable && onOpenBill && (
                        <button
                            onClick={() => onOpenBill(table)}
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white py-1 px-2 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 shadow-xs"
                        >
                            <Receipt size={12} /> Xem hóa đơn
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
