import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { Search, Plus, Pencil, Trash2, X, AlertCircle, Tag, LayoutGrid, Banknote, Percent, Maximize2, Upload, UtensilsCrossed } from 'lucide-react';

export default function Menu() {
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('Tất cả');
    const [subTag, setSubTag] = useState('Tất cả');
    const [loading, setLoading] = useState(false);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        category_id: '',
        sub_category: '',
        price: '',
        hasLarge: false,
        large_price: '',
        portion_desc: 'Vừa / Lớn',
        vat_rate: '8',
        image_url: '',
        is_available: true,
    });
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);

    const handleImageUpload = (file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setErrorMsg('Vui lòng chọn file ảnh (JPG, PNG, WEBP, GIF)');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setErrorMsg('Dung lượng ảnh tối đa 5MB');
            return;
        }
        setErrorMsg('');
        setUploadingImage(true);
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const res = await axiosClient.post('/admin/upload-image', {
                    fileName: file.name,
                    dataUrl: reader.result,
                });
                setFormData(prev => ({ ...prev, image_url: res.data.filename }));
            } catch (err) {
                setErrorMsg(err.response?.data?.error || 'Lỗi tải ảnh lên máy chủ');
            } finally {
                setUploadingImage(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const role = localStorage.getItem('role');
    const isAdmin = role === 'admin';

    // 1. Tải danh mục và danh sách món
    const fetchMenuAndCategories = async () => {
        setLoading(true);
        try {
            const [menuRes, catRes] = await Promise.all([
                isAdmin ? axiosClient.get('/admin/menu') : axiosClient.get('/menu'),
                axiosClient.get('/categories'),
            ]);
            setMenuItems(menuRes.data);
            setCategories(catRes.data);
        } catch (error) {
            console.error('Lỗi tải thực đơn:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMenuAndCategories();
    }, [isAdmin]);

    // 2. Sắp xếp danh mục theo đúng thứ tự chuẩn & lọc món + tag phụ cho Món kêu thêm
    const CATEGORY_ORDER = ['Khai vị', 'Món chính', 'Món lẩu', 'Món kêu thêm', 'Tráng miệng', 'Nước uống'];
    const sortedCategories = [...categories].sort((a, b) => {
        const ia = CATEGORY_ORDER.indexOf(a.category_name);
        const ib = CATEGORY_ORDER.indexOf(b.category_name);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const categoryTabs = ['Tất cả', ...sortedCategories.map(c => c.category_name)];

    const SUB_TAGS = ['Tất cả', 'Thịt', 'Hải sản', 'Nấm', 'Rau', 'Mì & Đậu hũ'];
    const TOPPING_SUB_CATEGORIES = ['Thịt', 'Hải sản', 'Nấm', 'Rau', 'Mì & Đậu hũ'];
    const matchSubTag = (item, tag) => {
        if (tag === 'Tất cả') return true;
        if (item.sub_category) return item.sub_category === tag;
        const n = item.name.toLowerCase();
        if (tag === 'Thịt') return n.includes('thịt') || n.includes('bò') || n.includes('heo') || n.includes('gà');
        if (tag === 'Hải sản') return n.includes('tôm') || n.includes('mực') || n.includes('cua') || n.includes('hải sản') || n.includes('rong biển');
        if (tag === 'Nấm') return n.includes('nấm');
        if (tag === 'Rau') return n.includes('rau') || n.includes('cải');
        if (tag === 'Mì & Đậu hũ') return n.includes('mì') || n.includes('miến') || n.includes('đậu hũ') || n.includes('tàu hủ') || n.includes('phù trúc');
        return true;
    };

    const selectedCategoryObj = sortedCategories.find(c => String(c.category_id) === String(formData.category_id));
    const isAddonCategorySelected = selectedCategoryObj?.category_name === 'Món kêu thêm';

    const filteredItems = menuItems.filter(item => {
        const matchCategory = activeCategory === 'Tất cả' || item.category_name === activeCategory;
        const matchTag = activeCategory !== 'Món kêu thêm' || matchSubTag(item, subTag);
        const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchCategory && matchTag && matchSearch;
    });

    // 3. Mở Modal Thêm mới
    const handleOpenAdd = () => {
        setEditingItem(null);
        const activeCatObj = sortedCategories.find(c => c.category_name === activeCategory);
        const defaultCatId = activeCatObj?.category_id || sortedCategories[0]?.category_id || '';
        const defaultSub = activeCategory === 'Món kêu thêm' && subTag !== 'Tất cả' ? subTag : 'Thịt';
        setFormData({
            name: '',
            category_id: defaultCatId,
            sub_category: defaultSub,
            price: '',
            hasLarge: false,
            large_price: '',
            portion_desc: 'Vừa / Lớn',
            vat_rate: '8',
            image_url: '',
            is_available: true,
        });
        setErrorMsg('');
        setSuccessMsg('');
        setIsModalOpen(true);
    };

    // 4. Mở Modal Chỉnh sửa
    const handleOpenEdit = (item) => {
        setEditingItem(item);
        setFormData({
            name: item.name || '',
            category_id: item.category_id || (sortedCategories[0]?.category_id || ''),
            sub_category: item.sub_category || 'Thịt',
            price: item.price || '',
            hasLarge: Boolean(item.large_price && Number(item.large_price) > 0),
            large_price: item.large_price || '',
            portion_desc: item.portion_desc || 'Vừa / Lớn',
            vat_rate: item.vat_rate !== undefined ? String(item.vat_rate) : '8',
            image_url: item.image_url || '',
            is_available: Boolean(item.is_available),
        });
        setErrorMsg('');
        setSuccessMsg('');
        setIsModalOpen(true);
    };

    // 5. Lưu thông tin (Thêm hoặc Sửa)
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');

        if (!formData.name.trim()) {
            setErrorMsg('Vui lòng nhập tên món ăn');
            return;
        }
        if (!formData.price || Number(formData.price) <= 0) {
            setErrorMsg('Giá món ăn phải lớn hơn 0');
            return;
        }
        if (formData.hasLarge && (!formData.large_price || Number(formData.large_price) <= 0)) {
            setErrorMsg('Vui lòng nhập giá phần lớn hợp lệ');
            return;
        }

        const payload = {
            name: formData.name.trim(),
            category_id: formData.category_id ? Number(formData.category_id) : null,
            sub_category: isAddonCategorySelected ? (formData.sub_category || 'Thịt') : null,
            price: Number(formData.price),
            large_price: formData.hasLarge ? Number(formData.large_price) : null,
            portion_type: formData.hasLarge ? 'sizes' : null,
            portion_desc: formData.hasLarge ? formData.portion_desc : null,
            vat_rate: Number(formData.vat_rate) || 8,
            image_url: formData.image_url.trim() || null,
            is_available: formData.is_available,
        };

        try {
            if (editingItem) {
                // Sửa món
                const res = await axiosClient.put(`/admin/menu/${editingItem.item_id}`, payload);
                setSuccessMsg(res.data.message || 'Cập nhật món ăn thành công!');
            } else {
                // Thêm món mới
                const res = await axiosClient.post('/admin/menu', payload);
                setSuccessMsg(res.data.message || 'Thêm món ăn mới thành công!');
            }
            fetchMenuAndCategories();
            setTimeout(() => {
                setIsModalOpen(false);
            }, 800);
        } catch (error) {
            console.error('Lỗi lưu món ăn:', error);
            setErrorMsg(error.response?.data?.error || 'Lỗi lưu thông tin món ăn');
        }
    };

    // 6. Xóa món ăn
    const handleDelete = async (item) => {
        if (!window.confirm(`Bạn có chắc chắn muốn xóa món "${item.name}"?`)) return;

        try {
            const res = await axiosClient.delete(`/admin/menu/${item.item_id}`);
            alert(res.data.message || 'Thao tác thành công!');
            fetchMenuAndCategories();
        } catch (error) {
            console.error('Lỗi xóa món:', error);
            alert(error.response?.data?.error || 'Không thể xóa món ăn');
        }
    };

    return (
        <div className="pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Thực đơn nhà hàng</h1>
                    <p className="text-slate-500 text-sm mt-1">Xem, tìm kiếm và quản lý danh sách món ăn</p>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Tìm món ăn..."
                            className="pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-full text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {isAdmin && (
                        <button
                            onClick={handleOpenAdd}
                            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-md transition-colors whitespace-nowrap"
                        >
                            <Plus size={18} />
                            Thêm món mới
                        </button>
                    )}
                </div>
            </div>

            {/* Thanh Tab Danh Mục */}
            <div className="flex flex-wrap gap-2 mb-4">
                {categoryTabs.map(cat => (
                    <button
                        key={cat}
                        onClick={() => { setActiveCategory(cat); setSubTag('Tất cả'); }}
                        className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
                            activeCategory === cat
                                ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Bộ lọc phụ (Tag) khi xem Món kêu thêm */}
            {activeCategory === 'Món kêu thêm' && (
                <div className="flex flex-wrap items-center gap-2 mb-5">
                    <span className="text-xs font-medium text-slate-400 mr-1">Nhóm topping:</span>
                    {SUB_TAGS.map(tag => (
                        <button
                            key={tag}
                            onClick={() => setSubTag(tag)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                                subTag === tag
                                    ? 'bg-slate-800 text-white border-slate-800'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            )}

            {/* Danh sách món ăn */}
            {loading ? (
                <div className="py-12 text-center text-slate-400">Đang tải danh sách món ăn...</div>
            ) : filteredItems.length === 0 ? (
                <div className="py-12 text-center text-slate-400">Không tìm thấy món ăn nào</div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {filteredItems.map(item => (
                        <div
                            key={item.item_id}
                            className={`bg-white rounded-2xl overflow-hidden border transition-all flex flex-col justify-between ${
                                item.is_available
                                    ? 'border-slate-200 shadow-sm hover:shadow-md'
                                    : 'border-red-200 bg-slate-50 opacity-80'
                            }`}
                        >
                            <div>
                                {/* Ảnh món */}
                                <div className="relative w-full h-36 bg-slate-100">
                                    <img
                                        src={
                                            item.image_url
                                                ? (item.image_url.startsWith('http')
                                                    ? item.image_url
                                                    : new URL(`../assets/${item.image_url}`, import.meta.url).href)
                                                : 'https://placehold.co/300x200?text=No+Image'
                                        }
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                        onError={(e) => { e.target.src = 'https://placehold.co/300x200?text=No+Image'; }}
                                    />
                                    {!item.is_available && (
                                        <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-md font-bold shadow">
                                            Ngưng bán
                                        </span>
                                    )}
                                    {item.large_price && (
                                        <span className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-md font-semibold shadow">
                                            Có size lớn
                                        </span>
                                    )}
                                </div>

                                {/* Thông tin món */}
                                <div className="p-3">
                                    <p className="text-xs text-orange-600 font-semibold mb-1 truncate">
                                        {item.category_name || 'Chưa phân loại'}
                                        {item.sub_category ? ` · ${item.sub_category}` : ''}
                                    </p>
                                    <h3 className="font-bold text-slate-800 text-sm truncate" title={item.name}>
                                        {item.name}
                                    </h3>

                                    {/* Giá tiêu chuẩn */}
                                    <div className="mt-2 flex items-baseline justify-between">
                                        <span className="text-xs text-slate-500">Giá:</span>
                                        <span className="text-sm font-bold text-slate-900">
                                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                                        </span>
                                    </div>

                                    {/* Giá phần lớn (nếu có) */}
                                    {item.large_price && (
                                        <div className="mt-1 flex items-baseline justify-between text-xs">
                                            <span className="text-slate-500">Lớn ({item.portion_desc}):</span>
                                            <span className="font-semibold text-orange-600">
                                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.large_price)}
                                            </span>
                                        </div>
                                    )}

                                    {/* Thuế VAT */}
                                    <div className="mt-1 flex items-baseline justify-between text-[11px] text-slate-400">
                                        <span>VAT:</span>
                                        <span>{Number(item.vat_rate) || 8}%</span>
                                    </div>
                                </div>
                            </div>

                            {/* Thao tác dành cho Admin */}
                            {isAdmin && (
                                <div className="p-2 border-t border-slate-100 flex gap-2 bg-slate-50/50">
                                    <button
                                        onClick={() => handleOpenEdit(item)}
                                        className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                                    >
                                        <Pencil size={13} />
                                        Sửa
                                    </button>
                                    <button
                                        onClick={() => handleDelete(item)}
                                        className="flex items-center justify-center p-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-lg text-xs transition-colors"
                                        title="Xóa món"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* MODAL THÊM / SỬA MÓN ĂN */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                        {/* Header Modal */}
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center">
                                    <UtensilsCrossed size={18} />
                                </div>
                                <h2 className="font-bold text-slate-800 text-lg mb-0">
                                    {editingItem ? 'Chỉnh sửa món ăn' : 'Thêm món ăn mới'}
                                </h2>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
                            {errorMsg && (
                                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200">
                                    <AlertCircle size={14} />
                                    <span>{errorMsg}</span>
                                </div>
                            )}
                            {successMsg && (
                                <div className="p-3 bg-green-50 text-green-700 text-xs rounded-lg border border-green-200 font-medium">
                                    {successMsg}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                                {/* CỘT TRÁI: Thông tin & Giá */}
                                <div className="space-y-4">
                                    {/* Tên món */}
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Tên món ăn <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input
                                                type="text"
                                                placeholder="VD: Ba chỉ bò nướng"
                                                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Danh mục */}
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Danh mục
                                        </label>
                                        <div className="relative">
                                            <LayoutGrid size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <select
                                                className="w-full pl-9 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white appearance-none transition-colors"
                                                value={formData.category_id}
                                                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                                            >
                                                {sortedCategories.map((c) => (
                                                    <option key={c.category_id} value={c.category_id}>
                                                        {c.category_name}
                                                    </option>
                                                ))}
                                            </select>
                                            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
                                        </div>
                                    </div>

                                    {/* Nhóm topping (chỉ hiện khi chọn Món kêu thêm) */}
                                    {isAddonCategorySelected && (
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                                Nhóm topping (Menu phụ)
                                            </label>
                                            <div className="relative">
                                                <LayoutGrid size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-500" />
                                                <select
                                                    className="w-full pl-9 pr-8 py-2.5 border border-orange-200 bg-orange-50/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400 appearance-none transition-colors"
                                                    value={formData.sub_category || 'Thịt'}
                                                    onChange={(e) => setFormData({ ...formData, sub_category: e.target.value })}
                                                >
                                                    {TOPPING_SUB_CATEGORIES.map((sub) => (
                                                        <option key={sub} value={sub}>
                                                            {sub}
                                                        </option>
                                                    ))}
                                                </select>
                                                <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
                                            </div>
                                        </div>
                                    )}

                                    {/* Giá + VAT */}
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="col-span-2">
                                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                                Giá (VND) <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Banknote size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input
                                                    type="number"
                                                    placeholder="120000"
                                                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors"
                                                    value={formData.price}
                                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                                VAT (%)
                                            </label>
                                            <div className="relative">
                                                <Percent size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    className="w-full pl-8 pr-2.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors"
                                                    value={formData.vat_rate}
                                                    onChange={(e) => setFormData({ ...formData, vat_rate: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Cấu hình phần lớn */}
                                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                                        <div className="flex items-center gap-2.5">
                                            <input
                                                id="hasLargeCheckbox"
                                                type="checkbox"
                                                className="w-4 h-4 shrink-0 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                                                checked={formData.hasLarge}
                                                onChange={(e) => setFormData({ ...formData, hasLarge: e.target.checked })}
                                            />
                                            <label
                                                htmlFor="hasLargeCheckbox"
                                                className="text-xs font-semibold text-slate-700 cursor-pointer select-none mb-0"
                                            >
                                                Có phần lớn (Size lớn)
                                            </label>
                                        </div>

                                        {formData.hasLarge && (
                                            <div className="grid grid-cols-2 gap-3 pt-1">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                        Giá phần lớn
                                                    </label>
                                                    <div className="relative">
                                                        <Banknote size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                                        <input
                                                            type="number"
                                                            placeholder="240000"
                                                            className="w-full pl-8 pr-2.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors"
                                                            value={formData.large_price}
                                                            onChange={(e) => setFormData({ ...formData, large_price: e.target.value })}
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                        Mô tả size
                                                    </label>
                                                    <div className="relative">
                                                        <Maximize2 size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                                        <input
                                                            type="text"
                                                            placeholder="Vừa / Lớn"
                                                            className="w-full pl-8 pr-2.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors"
                                                            value={formData.portion_desc}
                                                            onChange={(e) => setFormData({ ...formData, portion_desc: e.target.value })}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* CỘT PHẢI: Ảnh & Trạng thái */}
                                <div className="space-y-4">
                                    {/* Ảnh món ăn */}
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Ảnh món ăn hoặc URL
                                        </label>
                                        <div
                                            onDragOver={(e) => e.preventDefault()}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                handleImageUpload(e.dataTransfer.files?.[0]);
                                            }}
                                            className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center bg-slate-50/50 hover:border-blue-300 transition-colors space-y-3"
                                        >
                                            {formData.image_url ? (
                                                <img
                                                    src={
                                                        formData.image_url.startsWith('http')
                                                            ? formData.image_url
                                                            : new URL(`../assets/${formData.image_url}`, import.meta.url).href
                                                    }
                                                    alt="Xem trước"
                                                    className="w-full h-36 object-cover rounded-lg border border-slate-200 bg-white"
                                                    onError={(e) => { e.target.style.display = 'none'; }}
                                                />
                                            ) : (
                                                <div className="py-2">
                                                    <Upload size={24} className="mx-auto text-slate-400 mb-1.5" />
                                                    <p className="text-xs text-slate-500 mb-0">
                                                        Kéo thả ảnh vào đây hoặc{' '}
                                                        <label htmlFor="menuImageInput" className="text-blue-600 font-semibold cursor-pointer hover:underline mb-0">
                                                            chọn ảnh từ máy
                                                        </label>
                                                    </p>
                                                </div>
                                            )}

                                            <input
                                                id="menuImageInput"
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                className="hidden"
                                                onChange={(e) => {
                                                    handleImageUpload(e.target.files?.[0]);
                                                    e.target.value = '';
                                                }}
                                            />

                                            {formData.image_url && (
                                                <div>
                                                    <label htmlFor="menuImageInput" className="inline-block text-xs text-blue-600 font-semibold cursor-pointer hover:underline mb-0">
                                                        {uploadingImage ? 'Đang tải ảnh lên...' : 'Đổi ảnh khác từ máy'}
                                                    </label>
                                                </div>
                                            )}

                                            {!formData.image_url && uploadingImage && (
                                                <p className="text-xs text-blue-600 font-medium mb-0">Đang lưu ảnh vào src/assets...</p>
                                            )}

                                            <input
                                                type="text"
                                                placeholder="ba-chi-bo.jpg hoặc https://..."
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-colors text-center"
                                                value={formData.image_url}
                                                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1 mb-0">
                                            <AlertCircle size={11} />
                                            Ảnh chọn từ máy tự động lưu vào src/assets (PNG, JPG, WEBP ≤ 5MB)
                                        </p>
                                    </div>

                                    {/* Trạng thái bán */}
                                    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl bg-white">
                                        <div>
                                            <p className="text-xs font-semibold text-slate-700 mb-0">Trạng thái bán</p>
                                            <p className="text-[11px] text-slate-400 mt-0.5 mb-0">Cho phép khách gọi món này</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer mb-0">
                                            <input
                                                type="checkbox"
                                                className="sr-only peer"
                                                checked={formData.is_available}
                                                onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                                            />
                                            <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Nút hành động */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                                >
                                    {editingItem ? (
                                        'Lưu thay đổi'
                                    ) : (
                                        <><Plus size={16} /> Thêm món ăn</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
