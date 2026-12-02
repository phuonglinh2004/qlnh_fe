import React from 'react';

/**
 * DiningTableGraphic - Mô phỏng đồ họa bàn ăn nhà hàng tượng trưng (bàn gỗ trung tâm + 4 ghế armchair)
 * Chuẩn theo phong cách hình ảnh thiết kế: media_1795119827308_e91d4c80.jpg
 */
export default function DiningTableGraphic({
    status = 'available',     // 'available' | 'occupied' | 'waiting_payment' | 'reserved'
    isSelected = false,
    className = '',
    size = 110
}) {
    // Màu sắc chuyển đổi theo trạng thái
    let tableFill = '#b78051';
    let tableStroke = '#9f6a3d';
    let chairFill = '#cca077';
    let chairStroke = '#ad7f56';
    let chairArmFill = '#be8e64';

    if (isSelected) {
        // Tông màu xanh dương đồng bộ khi chọn (như Bàn 12 trong ảnh mẫu)
        tableFill = '#3b82f6';
        tableStroke = '#2563eb';
        chairFill = '#60a5fa';
        chairStroke = '#3b82f6';
        chairArmFill = '#4b8ff7';
    } else if (status === 'occupied') {
        // Tông màu ấm khi có khách
        tableFill = '#b87752';
        tableStroke = '#995a37';
        chairFill = '#c98a63';
        chairStroke = '#ad6f49';
        chairArmFill = '#ba7b54';
    } else if (status === 'waiting_payment') {
        // Tông màu vàng cam khi chờ thanh toán
        tableFill = '#b8824f';
        tableStroke = '#9a6937';
        chairFill = '#cca06f';
        chairStroke = '#af8151';
        chairArmFill = '#be905e';
    }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 120 120"
            className={`transition-transform duration-200 select-none ${className}`}
            style={{ filter: isSelected ? 'drop-shadow(0 4px 10px rgba(59,130,246,0.35))' : 'drop-shadow(0 3px 6px rgba(0,0,0,0.08))' }}
        >
            <defs>
                <linearGradient id={`grad-table-${isSelected ? 'sel' : status}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={tableFill} stopOpacity="1" />
                    <stop offset="100%" stopColor={tableStroke} stopOpacity="1" />
                </linearGradient>
                <linearGradient id={`grad-chair-${isSelected ? 'sel' : status}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={chairFill} stopOpacity="1" />
                    <stop offset="100%" stopColor={chairArmFill} stopOpacity="1" />
                </linearGradient>
            </defs>

            {/* Ghế TRÊN (Top Chair) */}
            <g id="top-chair">
                {/* Tay vịn trái */}
                <rect x="41" y="16" width="6" height="12" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Tay vịn phải */}
                <rect x="73" y="16" width="6" height="12" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Đệm tựa lưng */}
                <rect x="43" y="12" width="34" height="14" rx="7" fill={`url(#grad-chair-${isSelected ? 'sel' : status})`} stroke={chairStroke} strokeWidth="1.2" />
            </g>

            {/* Ghế DƯỚI (Bottom Chair) */}
            <g id="bottom-chair">
                {/* Tay vịn trái */}
                <rect x="41" y="92" width="6" height="12" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Tay vịn phải */}
                <rect x="73" y="92" width="6" height="12" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Đệm tựa lưng */}
                <rect x="43" y="94" width="34" height="14" rx="7" fill={`url(#grad-chair-${isSelected ? 'sel' : status})`} stroke={chairStroke} strokeWidth="1.2" />
            </g>

            {/* Ghế TRÁI (Left Chair) */}
            <g id="left-chair">
                {/* Tay vịn trên */}
                <rect x="16" y="41" width="12" height="6" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Tay vịn dưới */}
                <rect x="16" y="73" width="12" height="6" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Đệm tựa lưng */}
                <rect x="12" y="43" width="14" height="34" rx="7" fill={`url(#grad-chair-${isSelected ? 'sel' : status})`} stroke={chairStroke} strokeWidth="1.2" />
            </g>

            {/* Ghế PHẢI (Right Chair) */}
            <g id="right-chair">
                {/* Tay vịn trên */}
                <rect x="92" y="41" width="12" height="6" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Tay vịn dưới */}
                <rect x="92" y="73" width="12" height="6" rx="3" fill={chairArmFill} stroke={chairStroke} strokeWidth="1" />
                {/* Đệm tựa lưng */}
                <rect x="94" y="43" width="14" height="34" rx="7" fill={`url(#grad-chair-${isSelected ? 'sel' : status})`} stroke={chairStroke} strokeWidth="1.2" />
            </g>

            {/* BÀN ĂN GỖ TRUNG TÂM (Center Wooden Table) */}
            <rect
                x="36"
                y="36"
                width="48"
                height="48"
                rx="10"
                ry="10"
                fill={`url(#grad-table-${isSelected ? 'sel' : status})`}
                stroke={tableStroke}
                strokeWidth="1.5"
            />

            {/* Điểm nhấn vân bàn viền mềm */}
            <rect
                x="40"
                y="40"
                width="40"
                height="40"
                rx="7"
                ry="7"
                fill="none"
                stroke={isSelected ? '#93c5fd' : '#dfb288'}
                strokeWidth="0.8"
                strokeOpacity="0.45"
            />
        </svg>
    );
}
