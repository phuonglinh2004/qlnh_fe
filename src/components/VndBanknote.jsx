import React from 'react';
import { VND_BANKNOTE_IMAGES } from '../constants/vndBanknoteImages';

export const DENOMINATIONS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];

/**
 * VndBanknote - Hiển thị hình ảnh thật 100% của tờ tiền Việt Nam Đồng
 * (Trích xuất từ file Ca làm việc.html)
 */
export default function VndBanknote({ value, count = 0, onClick, className = '' }) {
    const imgSrc = VND_BANKNOTE_IMAGES[value] || VND_BANKNOTE_IMAGES[String(value)];
    const hasCount = count > 0;

    return (
        <div
            onClick={onClick}
            title={`Bấm để cộng thêm 1 tờ ${value.toLocaleString('vi-VN')}đ`}
            className={`group relative w-full aspect-[2.1/1] rounded-lg overflow-hidden border transition-all duration-150 select-none cursor-pointer ${
                hasCount
                    ? 'border-slate-300 shadow-md ring-1 ring-blue-400 scale-[1.01]'
                    : 'border-slate-200/90 shadow-2xs hover:shadow-sm hover:scale-[1.005]'
            } ${className}`}
        >
            {/* Huy hiệu số tờ tiền đã đếm (×1, ×2, ×5...) góc trên bên phải */}
            {hasCount && (
                <div className="absolute top-1.5 right-1.5 z-10 bg-white/95 backdrop-blur-xs text-slate-900 font-black text-xs px-2 py-0.5 rounded-full shadow-md border border-slate-200 animate-in fade-in duration-100">
                    ×{count}
                </div>
            )}

            {/* Hình ảnh thật của tờ tiền */}
            {imgSrc ? (
                <img
                    src={imgSrc}
                    alt={`${value.toLocaleString('vi-VN')}đ`}
                    className={`w-full h-full object-cover block pointer-events-none transition-all duration-150 ${
                        hasCount ? 'filter-none opacity-100' : 'filter saturate-[0.55] opacity-75 group-hover:opacity-100 group-hover:saturate-100'
                    }`}
                />
            ) : (
                <div className="w-full h-full bg-slate-100 flex items-center justify-center font-bold text-slate-700">
                    {value.toLocaleString('vi-VN')}đ
                </div>
            )}

            {/* Hiệu ứng bóng phản quang khi rê chuột */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        </div>
    );
}
