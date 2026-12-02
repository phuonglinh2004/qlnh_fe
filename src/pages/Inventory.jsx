import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import {
    Package,
    PlusCircle,
    AlertTriangle,
    CheckCircle2,
    Edit2,
    Trash2,
    BookOpen,
    X,
    Search
} from 'lucide-react';

const UNIT_OPTIONS = [
    { label: 'Viên (bò viên, chả viên...)', value: 'viên' },
    { label: 'Con (tôm, cua, ghẹ...)', value: 'con' },
    { label: 'Gram - g (thịt, nấm, rau...)', value: 'g' },
    { label: 'Kilogram - kg (gạo, xương lẩu...)', value: 'kg' },
    { label: 'Lon / Chai (nước ngọt, bia...)', value: 'lon' },
    { label: 'Phần / Vá (cốt lẩu, sốt...)', value: 'phần' },
    { label: 'Gói / Bịch (mì, bún gói...)', value: 'gói' },
    { label: 'Mililít - ml (sữa, syrup...)', value: 'ml' }
];

function Inventory() {
    const [tab, setTab] = useState('inventory'); // 'inventory' | 'recipes'
    const [ingredients, setIngredients] = useState([]);
    const [recipes, setRecipes] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);

    // Form data
    const [selectedItem, setSelectedItem] = useState(null);
    const [ingForm, setIngForm] = useState({
        name: '',
        unit: 'viên',
        stock_quantity: 0,
        cost_price: '',
        min_stock: 10
    });
    const [importAmount, setImportAmount] = useState('');
    const [importPrice, setImportPrice] = useState('');
    const [recipeForm, setRecipeForm] = useState({
        item_id: '',
        ingredient_id: '',
        amount_needed: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [ingRes, recRes, menuRes] = await Promise.all([
                axiosClient.get('/inventory'),
                axiosClient.get('/inventory/recipes'),
                axiosClient.get('/menu')
            ]);
            setIngredients(ingRes.data);
            setRecipes(recRes.data);
            setMenuItems(menuRes.data);
        } catch (err) {
            console.error('Lỗi nạp dữ liệu kho:', err);
        }
    };

    const handleAddIngredient = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.post('/inventory', ingForm);
            alert('Thêm nguyên liệu mới thành công!');
            setIsAddModalOpen(false);
            setIngForm({ name: '', unit: 'viên', stock_quantity: 0, cost_price: '', min_stock: 10 });
            loadData();
        } catch (err) {
            alert(err.response?.data?.error || 'Lỗi thêm nguyên liệu!');
        }
    };

    const handleEditIngredient = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.put(`/inventory/${selectedItem.ingredient_id}`, ingForm);
            alert('Cập nhật nguyên liệu thành công!');
            setIsEditModalOpen(false);
            setSelectedItem(null);
            loadData();
        } catch (err) {
            alert(err.response?.data?.error || 'Lỗi cập nhật!');
        }
    };

    const handleDeleteIngredient = async (id, name) => {
        if (!window.confirm(`Bạn có chắc muốn xóa nguyên liệu "${name}" khỏi kho? Các công thức liên quan sẽ bị xóa theo!`)) return;
        try {
            await axiosClient.delete(`/inventory/${id}`);
            alert('Đã xóa nguyên liệu!');
            loadData();
        } catch (err) {
            alert('Lỗi khi xóa!');
        }
    };

    const handleImportStock = async (e) => {
        e.preventDefault();
        if (!selectedItem || !importAmount) return;
        try {
            await axiosClient.post('/inventory/import', {
                ingredient_id: selectedItem.ingredient_id,
                amount: Number(importAmount),
                cost_price: importPrice ? Number(importPrice) : null
            });
            alert(`Nhập kho thành công cho: ${selectedItem.name}!`);
            setIsImportModalOpen(false);
            setSelectedItem(null);
            setImportAmount('');
            setImportPrice('');
            loadData();
        } catch (err) {
            alert('Lỗi nhập kho!');
        }
    };

    const handleAddRecipe = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.post('/inventory/recipes', recipeForm);
            alert('Đã thiết lập định lượng cho món!');
            setIsRecipeModalOpen(false);
            setRecipeForm({ item_id: '', ingredient_id: '', amount_needed: '' });
            loadData();
        } catch (err) {
            alert(err.response?.data?.error || 'Lỗi thiết lập định lượng!');
        }
    };

    const handleDeleteRecipe = async (recipeId) => {
        if (!window.confirm('Xác nhận xóa liên kết định lượng này?')) return;
        try {
            await axiosClient.delete(`/inventory/recipes/${recipeId}`);
            alert('Đã xóa định lượng!');
            loadData();
        } catch (err) {
            alert('Lỗi khi xóa định lượng!');
        }
    };

    const activeSelectedIngredient = ingredients.find(
        (ing) => String(ing.ingredient_id) === String(recipeForm.ingredient_id)
    );

    const filteredIngredients = ingredients.filter(i =>
        !searchTerm || i.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredRecipes = recipes.filter(r =>
        !searchTerm || r.item_name.toLowerCase().includes(searchTerm.toLowerCase()) || r.ingredient_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="max-w-[1400px] mx-auto pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-0">
                        <Package size={21} className="text-orange-500" /> Quản lý kho & định lượng nguyên liệu
                    </h1>
                    <p className="text-xs text-slate-500 mt-1 mb-0">
                        Theo dõi tồn kho nguyên liệu và thiết lập định lượng trừ kho cho từng món
                    </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="relative w-56">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder={tab === 'inventory' ? 'Tìm nguyên liệu...' : 'Tìm món hoặc nguyên liệu...'}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                        />
                    </div>
                    {tab === 'inventory' ? (
                        <button
                            onClick={() => {
                                setIngForm({ name: '', unit: 'viên', stock_quantity: 0, cost_price: '', min_stock: 10 });
                                setIsAddModalOpen(true);
                            }}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                            <PlusCircle size={16} /> Thêm nguyên liệu
                        </button>
                    ) : (
                        <button
                            onClick={() => setIsRecipeModalOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                            <PlusCircle size={16} /> Cài định lượng món
                        </button>
                    )}
                </div>
            </div>

            {/* Thanh Tab Chuyển Đổi */}
            <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 mb-5">
                <button
                    onClick={() => { setTab('inventory'); setSearchTerm(''); }}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                        tab === 'inventory'
                            ? 'bg-white text-slate-800 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                    <Package size={15} /> Tồn kho nguyên liệu ({ingredients.length})
                </button>
                <button
                    onClick={() => { setTab('recipes'); setSearchTerm(''); }}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                        tab === 'recipes'
                            ? 'bg-white text-slate-800 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                    <BookOpen size={15} /> Công thức định lượng ({recipes.length})
                </button>
            </div>

            {/* TAB 1: DANH SÁCH TỒN KHO NGUYÊN LIỆU */}
            {tab === 'inventory' && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                        <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-200">
                            <th className="py-3 px-4 font-semibold">Tên nguyên vật liệu</th>
                            <th className="py-3 px-4 font-semibold">Đơn vị</th>
                            <th className="py-3 px-4 font-semibold">Tồn hiện tại</th>
                            <th className="py-3 px-4 font-semibold">Giá vốn</th>
                            <th className="py-3 px-4 font-semibold">Trạng thái</th>
                            <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {filteredIngredients.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="py-10 text-center text-slate-400 text-xs">
                                    Không tìm thấy nguyên liệu nào
                                </td>
                            </tr>
                        ) : (
                            filteredIngredients.map((item) => {
                                const isLow = Number(item.stock_quantity) <= Number(item.min_stock);
                                return (
                                    <tr key={item.ingredient_id} className={`hover:bg-slate-50/60 transition-colors ${isLow ? 'bg-amber-50/40' : ''}`}>
                                        <td className="py-3 px-4 font-semibold text-slate-800">{item.name}</td>
                                        <td className="py-3 px-4">
                                            <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-medium">
                                                {item.unit}
                                            </span>
                                        </td>
                                        <td className={`py-3 px-4 font-bold ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                                            {Number(item.stock_quantity).toLocaleString()} {item.unit}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-emerald-600">
                                            {Number(item.cost_price).toLocaleString()}đ / {item.unit}
                                        </td>
                                        <td className="py-3 px-4">
                                            {isLow ? (
                                                <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-md text-xs font-semibold">
                                                    <AlertTriangle size={12} /> Sắp hết
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-md text-xs font-semibold">
                                                    <CheckCircle2 size={12} /> Đầy đủ
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    onClick={() => {
                                                        setSelectedItem(item);
                                                        setImportPrice(item.cost_price);
                                                        setIsImportModalOpen(true);
                                                    }}
                                                    className="bg-orange-500 hover:bg-orange-600 text-white px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                                                >
                                                    + Nhập thêm
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setSelectedItem(item);
                                                        setIngForm({
                                                            name: item.name,
                                                            unit: item.unit,
                                                            stock_quantity: item.stock_quantity,
                                                            cost_price: item.cost_price,
                                                            min_stock: item.min_stock
                                                        });
                                                        setIsEditModalOpen(true);
                                                    }}
                                                    title="Sửa thông tin"
                                                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-1.5 rounded-md transition-colors"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteIngredient(item.ingredient_id, item.name)}
                                                    title="Xóa nguyên liệu"
                                                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-1.5 rounded-md transition-colors"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* TAB 2: CÔNG THỨC ĐỊNH LƯỢNG MÓN ĂN (BOM) */}
            {tab === 'recipes' && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                        <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-200">
                            <th className="py-3 px-4 font-semibold">Món ăn trên menu</th>
                            <th className="py-3 px-4 font-semibold">Nguyên liệu tiêu hao</th>
                            <th className="py-3 px-4 font-semibold text-center">Định lượng / 1 phần</th>
                            <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {filteredRecipes.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="py-10 text-center text-slate-400 text-xs">
                                    Chưa có công thức định lượng nào
                                </td>
                            </tr>
                        ) : (
                            filteredRecipes.map((rec) => (
                                <tr key={rec.recipe_id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="py-3 px-4 font-semibold text-slate-800">{rec.item_name}</td>
                                    <td className="py-3 px-4 font-medium text-orange-600">{rec.ingredient_name}</td>
                                    <td className="py-3 px-4 text-center font-bold text-emerald-600">
                                        {Number(rec.amount_needed).toLocaleString()} <span className="text-slate-500 font-normal">{rec.unit}</span>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        <button
                                            onClick={() => handleDeleteRecipe(rec.recipe_id)}
                                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                                        >
                                            Xóa
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* MODAL 1: THÊM NGUYÊN LIỆU MỚI */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md shadow-xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0">Thêm nguyên liệu mới</h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleAddIngredient} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tên nguyên vật liệu</label>
                                <input
                                    required
                                    placeholder="VD: Tôm sú, Bò viên..."
                                    value={ingForm.name}
                                    onChange={e => setIngForm({ ...ingForm, name: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Đơn vị tính</label>
                                    <select
                                        value={ingForm.unit}
                                        onChange={e => setIngForm({ ...ingForm, unit: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    >
                                        {UNIT_OPTIONS.map((u) => (
                                            <option key={u.value} value={u.value}>{u.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Số lượng ban đầu</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={ingForm.stock_quantity}
                                        onChange={e => setIngForm({ ...ingForm, stock_quantity: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Giá vốn (đ / {ingForm.unit})</label>
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        placeholder="VD: 5000"
                                        value={ingForm.cost_price}
                                        onChange={e => setIngForm({ ...ingForm, cost_price: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Báo hết khi &le;</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={ingForm.min_stock}
                                        onChange={e => setIngForm({ ...ingForm, min_stock: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
                                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg">Lưu nguyên liệu</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: CHỈNH SỬA NGUYÊN LIỆU */}
            {isEditModalOpen && selectedItem && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md shadow-xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0">Chỉnh sửa nguyên liệu</h3>
                            <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleEditIngredient} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tên nguyên vật liệu</label>
                                <input
                                    required
                                    value={ingForm.name}
                                    onChange={e => setIngForm({ ...ingForm, name: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Đơn vị tính</label>
                                    <select
                                        value={ingForm.unit}
                                        onChange={e => setIngForm({ ...ingForm, unit: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    >
                                        {UNIT_OPTIONS.map((u) => (
                                            <option key={u.value} value={u.value}>{u.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tồn hiện tại</label>
                                    <input
                                        type="number"
                                        value={ingForm.stock_quantity}
                                        onChange={e => setIngForm({ ...ingForm, stock_quantity: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Giá vốn (đ / {ingForm.unit})</label>
                                    <input
                                        required
                                        type="number"
                                        value={ingForm.cost_price}
                                        onChange={e => setIngForm({ ...ingForm, cost_price: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Báo hết khi &le;</label>
                                    <input
                                        type="number"
                                        value={ingForm.min_stock}
                                        onChange={e => setIngForm({ ...ingForm, min_stock: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
                                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg">Lưu thay đổi</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: NHẬP THÊM HÀNG */}
            {isImportModalOpen && selectedItem && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-sm shadow-xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0">Nhập thêm: {selectedItem.name}</h3>
                            <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleImportStock} className="p-5 space-y-4">
                            <p className="text-xs text-slate-500 mb-0">
                                Tồn kho hiện tại: <strong className="text-slate-800">{Number(selectedItem.stock_quantity).toLocaleString()} {selectedItem.unit}</strong>
                            </p>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Số lượng nhập thêm ({selectedItem.unit})</label>
                                <input
                                    required
                                    type="number"
                                    min="1"
                                    placeholder={`Nhập số ${selectedItem.unit}...`}
                                    value={importAmount}
                                    onChange={e => setImportAmount(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Giá vốn mới (đ / {selectedItem.unit})</label>
                                <input
                                    type="number"
                                    placeholder={selectedItem.cost_price}
                                    value={importPrice}
                                    onChange={e => setImportPrice(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsImportModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
                                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg">Xác nhận nhập</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: CÀI CÔNG THỨC ĐỊNH LƯỢNG (BOM) */}
            {isRecipeModalOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md shadow-xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0">Cài đặt định lượng món</h3>
                            <button onClick={() => setIsRecipeModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleAddRecipe} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">1. Chọn món ăn trên thực đơn</label>
                                <select
                                    required
                                    value={recipeForm.item_id}
                                    onChange={e => setRecipeForm({ ...recipeForm, item_id: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                                >
                                    <option value="">-- Chọn món ăn --</option>
                                    {menuItems.map(item => (
                                        <option key={item.item_id} value={item.item_id}>{item.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">2. Chọn nguyên liệu tiêu hao</label>
                                <select
                                    required
                                    value={recipeForm.ingredient_id}
                                    onChange={e => setRecipeForm({ ...recipeForm, ingredient_id: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                                >
                                    <option value="">-- Chọn nguyên liệu kho --</option>
                                    {ingredients.map(ing => (
                                        <option key={ing.ingredient_id} value={ing.ingredient_id}>
                                            {ing.name} ({ing.unit})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    3. Định lượng trừ kho cho 1 phần{' '}
                                    {activeSelectedIngredient && <span className="text-orange-600">({activeSelectedIngredient.unit})</span>}
                                </label>
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    placeholder={activeSelectedIngredient ? `Nhập số ${activeSelectedIngredient.unit}...` : 'Chọn nguyên liệu trước...'}
                                    value={recipeForm.amount_needed}
                                    onChange={e => setRecipeForm({ ...recipeForm, amount_needed: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsRecipeModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
                                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Lưu định lượng</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Inventory;
