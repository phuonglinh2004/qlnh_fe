// Danh mục 5 Khu vực / View bàn ăn dựa trên sơ đồ thực tế nhà hàng
export const TABLE_ZONES = [
    {
        key: 'all',
        name: 'Tất cả vị trí',
        icon: '🍽️',
        tagline: 'Toàn bộ 20 bàn ăn',
        description: 'Tất cả 20 bàn ăn tại nhà hàng với nhiều vị trí và sức chứa khác nhau.',
        badge: 'Toàn sàn',
        tableIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
    },
    {
        key: 'balcony',
        name: 'Ban công',
        icon: '🌿',
        tagline: 'View vườn & hồ nước',
        description: 'Ngồi ngoài trời, nhìn ra vườn và mặt hồ. Thoáng mát, nhiều gió, hợp chụp ảnh và bữa tối lãng mạn.',
        tags: ['Thoáng mát', 'View đẹp', 'Ngoài trời'],
        tableIds: [9, 10, 11, 12]
    },
    {
        key: 'window',
        name: 'Cửa sổ',
        icon: '🪟',
        tagline: 'Ánh sáng tự nhiên',
        description: 'Dọc tường kính nhìn ra sân trong. Ánh sáng chan hòa, yên tĩnh, hợp bữa trưa và nhóm nhỏ.',
        tags: ['Sáng sủa', 'Yên tĩnh', 'Nhóm nhỏ'],
        tableIds: [1, 2, 3, 4]
    },
    {
        key: 'front',
        name: 'Mặt tiền & Sảnh',
        icon: '🚪',
        tagline: 'Gần lối vào chính',
        description: 'Gần lối vào chính, nhìn ra đường qua kính lớn. Tiện di chuyển, hợp người lớn tuổi hoặc khách đến muộn.',
        tags: ['Gần lối vào', 'Nhìn ra đường', 'Dễ di chuyển'],
        tableIds: [5, 6, 13, 14]
    },
    {
        key: 'kitchen',
        name: 'Gần bếp',
        icon: '🍳',
        tagline: 'Lên món nhanh nóng hổi',
        description: 'Cạnh cửa lên món nên đồ ăn nóng ra ngay tức thì. Không khí sôi động, hợp nhóm cần phục vụ siêu tốc.',
        tags: ['Lên món nhanh', 'Phục vụ gấp', 'Nóng hổi'],
        tableIds: [7, 8, 15, 16]
    },
    {
        key: 'hall',
        name: 'Giữa phòng',
        icon: '👑',
        tagline: 'Bàn lớn tiệc gia đình',
        description: 'Khu trung tâm rộng rãi, xa cửa và bếp. Không gian ấm cúng, nhiều bàn lớn hợp họp mặt gia đình và sinh nhật.',
        tags: ['Yên tĩnh', 'Bàn lớn', 'Nhóm đông'],
        tableIds: [17, 18, 19, 20]
    }
];

export function getTableZone(tableIdOrNumber) {
    if (!tableIdOrNumber) return TABLE_ZONES[0];
    let id;
    if (typeof tableIdOrNumber === 'number') {
        id = tableIdOrNumber;
    } else {
        const match = String(tableIdOrNumber).match(/\d+/);
        id = match ? parseInt(match[0], 10) : 0;
    }
    const found = TABLE_ZONES.slice(1).find(z => z.tableIds.includes(id));
    return found || {
        key: 'hall',
        name: 'Khu vực chính',
        icon: '🪑',
        tagline: 'Khu vực bàn ăn',
        description: 'Không gian nhà hàng sang trọng',
        tags: ['Thoải mái'],
        tableIds: [id]
    };
}
