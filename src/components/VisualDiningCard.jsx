import React from 'react';
import { Check, Clock, User, ArrowRightLeft, Receipt, Combine } from 'lucide-react';
import DiningTableGraphic from './DiningTableGraphic';
import { getTableZone } from '../constants/tableZones';

/**
 * VisualDiningCard - Thẻ bàn ăn chuẩn giao diện mẫu media_1795119827308_e91d4c80.jpg
 * - Header: Bàn XX + Chấm trạng thái (Xanh / Đỏ / Vàng) hoặc dấu Check khi được chọn
 * - Body: Đồ họa mô phỏng tượng trưng bàn gỗ 4 ghế
 * - Footer: Trạng thái (Trống / Có khách / Chờ TT) kèm số sức chứa ghế thật và tạm tính tiền
 */
export default function VisualDiningCard({
    table,
    isSelected = false,
    guestCount = null,
    onClick,
    onTransfer,
    onMerge,
    onOpenBill,
    onRequestPayment,
    showZoneBadge = false,
    showTotal = false,
    selectedLabel = 'Đã chọn'
}) {
    const totalSeats = Number(table.capacity) || 4;
    const isAvailable = table.status === 'available';
    const isOccupied = table.status === 'occupied';
    const isWaitingPayment = table.status === 'waiting_payment';
    const isReserved = table.status === 'reserved';

    // Kiểm tra độ phù hợp sức chứa khi truyền guestCount (khách đặt bàn hoặc đổi bàn)
    const isNotEnoughSeats = guestCount !== null && totalSeats < guestCount;

    // Lấy thông tin Khu vực / View của bàn
    const zone = getTableZone(table.table_id || table.id || table.table_number);

    // Format tên bàn: ví dụ "Bàn 01", "Bàn 12"
    const numMatch = (table.table_number || String(table.id || '')).match(/\d+/);
    const shortNumber = numMatch ? String(numMatch[0]).padStart(2, '0') : (table.table_number || '01');
    const displayTableName = `Bàn ${shortNumber}`;

    // Styling biến đổi theo trạng thái
    if (isSelected) {
        return (
            <div
                onClick={() => onClick && onClick(table)}
                className="relative bg-blue-600 text-white rounded-2xl p-4 shadow-lg ring-2 ring-blue-500 cursor-pointer transform -translate-y-1 transition-all duration-200 flex flex-col items-center justify-between min-h-[195px] select-none"
            >
                {/* Header */}
                <div className="w-full flex items-center justify-between">
                    <span className="font-extrabold text-base tracking-tight">{displayTableName}</span>
                    <div className="w-6 h-6 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-xs">
                        <Check size={14} strokeWidth={3} />
                    </div>
                </div>

                {/* Graphic Bàn ăn mô phỏng */}
                <div className="my-1">
                    <DiningTableGraphic status={table.status} isSelected={true} size={92} />
                </div>

                {/* Footer badge */}
                <div className="w-full flex flex-col items-center gap-1">
                    {showTotal && Number(table.current_total) > 0 && (
                        <div className="text-[11px] font-black text-white bg-blue-800/80 px-2.5 py-0.5 rounded-full shadow-inner">
                            {Number(table.current_total).toLocaleString('vi-VN')}đ
                        </div>
                    )}
                    <div className="w-full flex items-center justify-center gap-1.5 bg-blue-700/80 backdrop-blur-xs py-1.5 px-3 rounded-full text-xs font-bold text-white shadow-inner">
                        <Check size={13} strokeWidth={2.5} />
                        <span>{selectedLabel} · {totalSeats} chỗ</span>
                    </div>
                </div>
            </div>
        );
    }

    // Các trạng thái bình thường
    let cardBg = 'bg-white border-slate-200/90 hover:border-slate-300';
    let statusDot = <div className="w-2.5 h-2.5 rounded-full bg-slate-300"></div>;
    let badgeBg = 'bg-slate-100 text-slate-600';
    let badgeText = `Trống · ${totalSeats} chỗ`;
    let badgeIcon = '🪑';

    if (isNotEnoughSeats) {
        cardBg = 'bg-slate-50/70 border-slate-200 opacity-60 cursor-not-allowed';
        statusDot = <div className="w-2.5 h-2.5 rounded-full bg-slate-400"></div>;
        badgeBg = 'bg-slate-200 text-slate-500';
        badgeText = `Thiếu chỗ (${totalSeats}/${guestCount})`;
        badgeIcon = '⚠️';
    } else if (isOccupied) {
        cardBg = 'bg-[#fff5f5] border-rose-200 hover:border-rose-300 hover:shadow-md';
        statusDot = <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-2xs"></div>;
        badgeBg = 'bg-rose-100/90 text-rose-700 border border-rose-200';
        badgeText = `Có khách · ${totalSeats} chỗ`;
        badgeIcon = '👥';
    } else if (isWaitingPayment) {
        cardBg = 'bg-[#fffdf2] border-amber-200 hover:border-amber-300 hover:shadow-md';
        statusDot = <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-2xs"></div>;
        badgeBg = 'bg-amber-100/90 text-amber-800 border border-amber-200';
        badgeText = `Chờ TT · ${totalSeats} chỗ`;
        badgeIcon = '🕒';
    } else if (isReserved) {
        cardBg = 'bg-violet-50/40 border-violet-200 hover:border-violet-300 hover:shadow-md';
        statusDot = <div className="w-2.5 h-2.5 rounded-full bg-violet-500 shadow-2xs"></div>;
        badgeBg = 'bg-violet-100/90 text-violet-700 border border-violet-200';
        badgeText = `Đã đặt · ${totalSeats} chỗ`;
        badgeIcon = '📅';
    } else {
        // available
        cardBg = 'bg-[#f8fdf9] border-emerald-200/90 hover:border-emerald-300 hover:shadow-md';
        statusDot = <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-2xs"></div>;
        badgeBg = 'bg-emerald-100/90 text-emerald-800 border border-emerald-200';
        badgeText = `Trống · ${totalSeats} chỗ`;
        badgeIcon = '🟢';
    }

    const handleClick = () => {
        if (isNotEnoughSeats) return;
        if (onClick) onClick(table);
    };

    return (
        <div
            onClick={handleClick}
            className={`group relative rounded-2xl border p-4 transition-all duration-200 flex flex-col items-center justify-between min-h-[195px] select-none cursor-pointer ${cardBg}`}
        >
            {/* Header: Tên bàn + Chấm trạng thái */}
            <div className="w-full flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-sm text-slate-800 tracking-tight">{displayTableName}</span>
                    {showZoneBadge && (
                        <span className="text-[10px] text-slate-500 bg-white/80 border border-slate-200 px-1.5 py-0.2 rounded-md font-medium">
                            {zone.name}
                        </span>
                    )}
                </div>
                {statusDot}
            </div>

            {/* Graphic Bàn ăn mô phỏng */}
            <div className="my-1 group-hover:scale-105 transition-transform duration-200">
                <DiningTableGraphic status={table.status} isSelected={false} size={92} />
            </div>

            {/* Footer: Trạng thái & Sức chứa */}
            <div className="w-full flex flex-col items-center gap-1">
                {showTotal && Number(table.current_total) > 0 && (
                    <div className="text-[11px] font-black text-rose-600 bg-white border border-rose-200 px-2 py-0.5 rounded-full shadow-2xs">
                        Tạm tính: {Number(table.current_total).toLocaleString('vi-VN')}đ
                    </div>
                )}

                <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 shadow-2xs ${badgeBg}`}>
                    <span>{badgeIcon}</span>
                    <span>{badgeText}</span>
                </div>

                {/* Các nút thao tác nhanh cho nhân viên (khi có khách) */}
                {(isOccupied || isWaitingPayment) && (onTransfer || onMerge || onOpenBill) && (
                    <div
                        className="mt-1 flex items-center gap-1 w-full justify-center pt-1 border-t border-slate-100 opacity-90 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {onTransfer && (
                            <button
                                type="button"
                                onClick={() => onTransfer(table)}
                                title="Đổi bàn cho khách (chuyển sang bàn trống)"
                                className="flex-1 text-[10px] font-bold py-1 px-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 flex items-center justify-center gap-0.5 transition-colors shadow-2xs"
                            >
                                <ArrowRightLeft size={10} />
                                <span>Đổi bàn</span>
                            </button>
                        )}
                        {onMerge && (
                            <button
                                type="button"
                                onClick={() => onMerge(table)}
                                title="Gộp bàn (ghép vào bàn khác đang có khách)"
                                className="flex-1 text-[10px] font-bold py-1 px-1 rounded-lg bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800 flex items-center justify-center gap-0.5 transition-colors shadow-2xs"
                            >
                                <Combine size={10} />
                                <span>Gộp bàn</span>
                            </button>
                        )}
                        {onOpenBill && (
                            <button
                                type="button"
                                onClick={() => onOpenBill(table)}
                                title="Xem hóa đơn / Thanh toán"
                                className="flex-1 text-[10px] font-bold py-1 px-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700 flex items-center justify-center gap-0.5 transition-colors shadow-2xs"
                            >
                                <Receipt size={10} />
                                <span>Bill</span>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
