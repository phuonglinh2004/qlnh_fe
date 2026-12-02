import React, { useState, useEffect } from 'react';
import { CheckCircle2, Clock, User, X, Plus, Minus, ShoppingCart, Search, ArrowRightLeft, Sparkles, Filter } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import VisualDiningCard from '../components/VisualDiningCard';
import { TABLE_ZONES, getTableZone } from '../constants/tableZones';

export default function Tables() {
    // STATE: Dữ liệu bàn từ API
    const [tables, setTables] = useState([]);
    const [selectedZone, setSelectedZone] = useState('all');

    // STATE CHO POPUP GỌI MÓN (POS)
    const [selectedTable, setSelectedTable] = useState(null);
    const [menuItems, setMenuItems] = useState([]);
    const [cart, setCart] = useState([]);
    const [activeCategory, setActiveCategory] = useState('Tất cả');
    const [searchTerm, setSearchTerm] = useState('');

    // STATE CHO POPUP THANH TOÁN
    const [billData, setBillData] = useState(null);
    const [qrUrl, setQrUrl] = useState('');

    // STATE CHO CHỨC NĂNG ĐỔI BÀN & GỘP BÀN
    const [transferFrom, setTransferFrom] = useState(null);
    const [transferTargetId, setTransferTargetId] = useState('');
    const [isTransferring, setIsTransferring] = useState(false);
    const [transferMode, setTransferMode] = useState('transfer'); // 'transfer' (đổi sang bàn trống) | 'merge' (gộp vào bàn có khách)

    // Thống kê tổng số bàn & ghế
    const totalTablesCount = tables.length;
    const totalSeatsCount = tables.reduce((sum, t) => sum + (Number(t.capacity) || 0), 0);
    const availableTablesCount = tables.filter(t => t.status === 'available').length;
    const occupiedTablesCount = tables.filter(t => t.status === 'occupied').length;
    const waitingTablesCount = tables.filter(t => t.status === 'waiting_payment').length;
    const notEnoughForTransferCount = transferFrom ? tables.filter(t => Number(t.capacity) < Number(transferFrom.capacity)).length : 0;
    const selectedTransferTarget = tables.find(t => String(t.table_id) === String(transferTargetId));

    // Hàm load danh sách bàn
    const fetchTables = () => {
        axiosClient.get('/billing/tables').then(res => setTables(res.data)).catch(console.error);
    };

    useEffect(() => {
        fetchTables();
        const interval = setInterval(fetchTables, 5000);
        return () => clearInterval(interval);
    }, []);

    // Load menu khi mở popup gọi món
    useEffect(() => {
        if (selectedTable) {
            axiosClient.get('/menu').then(res => setMenuItems(res.data)).catch(console.error);
        }
    }, [selectedTable]);

    // Lọc bàn theo khu vực/view
    const activeZoneDef = TABLE_ZONES.find(z => z.key === selectedZone) || TABLE_ZONES[0];
    const filteredTables = selectedZone === 'all'
        ? tables
        : tables.filter(t => {
            const z = getTableZone(t.table_id || t.table_number);
            return z.key === selectedZone;
        });

    // --- XỬ LÝ GIỎ HÀNG (POS) ---
    const addToCart = (item) => {
        const existing = cart.find(c => c.item_id === item.item_id);
        if (existing) {
            setCart(cart.map(c => c.item_id === item.item_id ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart([...cart, { ...item, quantity: 1 }]);
        }
    };

    const removeFromCart = (item) => {
        const existing = cart.find(c => c.item_id === item.item_id);
        if (!existing) return;
        if (existing.quantity === 1) {
            setCart(cart.filter(c => c.item_id !== item.item_id));
        } else {
            setCart(cart.map(c => c.item_id === item.item_id ? { ...c, quantity: c.quantity - 1 } : c));
        }
    };

    const handleCheckout = async () => {
        if (cart.length === 0) return alert('Vui lòng chọn món!');
        try {
            await axiosClient.post('/orders', {
                table_id: selectedTable.table_id,
                items: cart.map(c => ({ item_id: c.item_id, quantity: c.quantity, note: '' }))
            });
            alert('Đã gửi đơn xuống Bếp!');
            setSelectedTable(null); setCart([]); setActiveCategory('Tất cả');
            fetchTables();
        } catch (error) {
            alert('Lỗi: ' + (error.response?.data?.message || error.message));
        }
    };

    // --- XỬ LÝ THANH TOÁN (BILL) ---
    const handleOpenBill = async (table) => {
        try {
            const res = await axiosClient.get(`/tables/${table.table_id}/bill`);
            setBillData(res.data);
            const qrRes = await axiosClient.get(`/orders/${res.data.order.order_id}/qr`);
            setQrUrl(qrRes.data.qrUrl);
        } catch (error) {
            alert(error.response?.data?.message || "Bàn này chưa có hóa đơn!");
        }
    };

    const handlePaymentConfirm = async (method) => {
        if (!window.confirm('Xác nhận đã thu tiền và hoàn tất?')) return;
        try {
            await axiosClient.post('/checkout', {
                tableId: billData.order.table_id,
                orderId: billData.order.order_id,
                paymentMethod: method
            });
            alert('Thanh toán thành công!');
            setBillData(null); setQrUrl('');
            fetchTables();
        } catch (error) {
            alert('Lỗi thanh toán: ' + error.message);
        }
    };

    const handleRequestPayment = async (tableId) => {
        if(!window.confirm('Khách đã yêu cầu thanh toán?')) return;
        try {
            await axiosClient.put('/tables/request-payment', { table_id: tableId });
            fetchTables();
        } catch (error) {
            alert('Lỗi cập nhật');
        }
    };

    // --- XỬ LÝ ĐỔI BÀN & GỘP BÀN THÔNG MINH ---
    const openTransferModal = (table, mode = 'transfer') => {
        setTransferFrom(table);
        setTransferMode(mode);
        if (mode === 'transfer') {
            const availableList = tables.filter(t => t.table_id !== table.table_id && t.status === 'available');
            setTransferTargetId(availableList.length > 0 ? String(availableList[0].table_id) : '');
        } else {
            const occupiedList = tables.filter(t => t.table_id !== table.table_id && t.status !== 'available');
            setTransferTargetId(occupiedList.length > 0 ? String(occupiedList[0].table_id) : '');
        }
    };

    const handleTransferOrMerge = async () => {
        if (!transferFrom || !transferTargetId) {
            return alert(transferMode === 'transfer' ? 'Vui lòng chọn bàn trống cần chuyển đến!' : 'Vui lòng chọn bàn có khách cần gộp vào!');
        }
        setIsTransferring(true);
        try {
            if (transferMode === 'transfer') {
                const res = await axiosClient.put('/tables/transfer', {
                    from_table_id: transferFrom.table_id,
                    to_table_id: Number(transferTargetId)
                });
                alert(res.data.message || 'Đổi bàn thành công!');
            } else {
                const res = await axiosClient.put('/tables/merge', {
                    from_table_id: transferFrom.table_id,
                    to_table_id: Number(transferTargetId)
                });
                alert(res.data.message || 'Gộp bàn thành công!');
            }
            setTransferFrom(null);
            setTransferTargetId('');
            fetchTables();
        } catch (error) {
            alert((transferMode === 'transfer' ? 'Lỗi đổi bàn: ' : 'Lỗi gộp bàn: ') + (error.response?.data?.error || error.response?.data?.message || error.message));
        } finally {
            setIsTransferring(false);
        }
    };

    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const categories = ['Tất cả', ...new Set(menuItems.map(item => item.category_name).filter(Boolean))];

    const filteredItems = menuItems.filter(item => {
        const matchCategory = activeCategory === 'Tất cả' || item.category_name === activeCategory;
        const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchCategory && matchSearch;
    });

    return (
        <div className="max-w-[1440px] mx-auto relative h-full pb-10">
            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* CỘT TRÁI: SƠ ĐỒ BÀN ĂN DẠNG ĐỒ HỌA MÔ PHỎNG (MẪU media_1795119827308_e91d4c80.jpg) */}
                <div className="flex-1 w-full bg-white/70 backdrop-blur-xs p-4 md:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                    {/* Header chuẩn layout ảnh mẫu */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl shadow-inner">
                                🪑
                            </div>
                            <div>
                                <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sơ đồ bàn ăn</h1>
                                <p className="text-slate-500 text-xs mt-0.5">
                                    {transferFrom 
                                        ? 'Chọn một bàn trống trên sơ đồ để chuyển bàn cho khách' 
                                        : 'Chọn vào bàn để gọi món hoặc thanh toán'}
                                </p>
                            </div>
                        </div>

                        {/* Thanh chỉ dẫn trạng thái (Legend) như ảnh mẫu */}
                        <div className="flex items-center gap-4 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200/70 text-xs font-bold text-slate-700">
                            <div className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-2xs"></span>
                                <span>Trống</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-2xs"></span>
                                <span>Có khách</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-2xs"></span>
                                <span>Chờ TT</span>
                            </div>
                        </div>
                    </div>

                    {/* Dải lọc theo Khu vực / View bàn ăn */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                        <span className="text-xs font-bold text-slate-400 flex items-center gap-1 mr-1">
                            <Filter size={13} /> View:
                        </span>
                        {TABLE_ZONES.map(z => {
                            const isActive = selectedZone === z.key;
                            return (
                                <button
                                    key={z.key}
                                    type="button"
                                    onClick={() => setSelectedZone(z.key)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                                        isActive
                                            ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-500'
                                            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                                    }`}
                                >
                                    <span>{z.icon}</span>
                                    <span>{z.name}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Dải thông số nhanh */}
                    <div className="flex flex-wrap items-center gap-2 mb-6">
                        <span className="bg-[#1e3a5f] text-white px-3 py-1 rounded-full font-bold text-[11px] shadow-2xs">
                            🪑 {totalTablesCount} bàn · {totalSeatsCount} chỗ
                        </span>
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                            Trống: {availableTablesCount}
                        </span>
                        <span className="bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                            Có khách: {occupiedTablesCount}
                        </span>
                        <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                            Chờ TT: {waitingTablesCount}
                        </span>
                        {transferFrom && (
                            <span className={`${transferMode === 'transfer' ? 'bg-blue-600' : 'bg-purple-600'} text-white px-2.5 py-1 rounded-full font-bold text-[11px] shadow-xs flex items-center gap-1`}>
                                {transferMode === 'transfer' ? `🔄 Đổi từ ${transferFrom.table_number}` : `🔗 Gộp từ ${transferFrom.table_number}`}
                            </span>
                        )}
                    </div>

                    {/* Lưới 4 cột các bàn ăn chuẩn ảnh mẫu media_1795119827308_e91d4c80.jpg */}
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredTables.map(table => {
                            const isSelected = transferFrom && String(table.table_id) === String(transferTargetId);
                            return (
                                <VisualDiningCard
                                    key={table.table_id}
                                    table={table}
                                    isSelected={isSelected}
                                    guestCount={transferFrom && transferMode === 'transfer' ? Number(transferFrom.capacity) : null}
                                    showZoneBadge={true}
                                    onClick={() => {
                                        if (transferFrom) {
                                            if (transferMode === 'transfer') {
                                                // Đang ở chế độ chọn bàn trống để đổi
                                                if (table.status === 'available' && table.table_id !== transferFrom.table_id) {
                                                    setTransferTargetId(String(table.table_id));
                                                }
                                            } else {
                                                // Đang ở chế độ gộp bàn: chọn bàn đang có khách khác
                                                if (table.status !== 'available' && table.table_id !== transferFrom.table_id) {
                                                    setTransferTargetId(String(table.table_id));
                                                }
                                            }
                                        } else {
                                            // Chế độ phục vụ / thu ngân bình thường
                                            if (table.status === 'available') {
                                                setSelectedTable(table);
                                                setCart([]);
                                            } else {
                                                handleOpenBill(table);
                                            }
                                        }
                                    }}
                                    onTransfer={(t) => openTransferModal(t, 'transfer')}
                                    onMerge={(t) => openTransferModal(t, 'merge')}
                                    onOpenBill={(t) => handleOpenBill(t)}
                                    onRequestPayment={(t) => handleRequestPayment(t.table_id)}
                                />
                            );
                        })}
                    </div>
                </div>

                {/* CỘT PHẢI: BẢNG ĐỔI BÀN & GỘP BÀN */}
                {transferFrom && (
                    <div className="w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-4 bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden animate-in fade-in duration-200">
                        {/* Header Gradient */}
                        <div className={`text-white p-4 flex items-center gap-3 transition-colors ${
                            transferMode === 'transfer' 
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600' 
                                : 'bg-gradient-to-r from-purple-600 to-pink-600'
                        }`}>
                            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-lg">
                                {transferMode === 'transfer' ? '🔄' : '🔗'}
                            </div>
                            <div>
                                <h3 className="font-extrabold text-base leading-tight">
                                    {transferMode === 'transfer' ? 'Đổi bàn cho khách' : 'Gộp bàn & Hóa đơn'}
                                </h3>
                                <p className="text-[11px] text-white/80 mt-0.5">
                                    {transferMode === 'transfer' 
                                        ? 'Chuyển sang một bàn TRỐNG trên sơ đồ' 
                                        : 'Ghép vào một bàn ĐANG CÓ KHÁCH khác'}
                                </p>
                            </div>
                        </div>

                        {/* Body */}
                        <div className="p-4 space-y-4">
                            {/* Tab chuyển đổi chế độ: Đổi bàn vs Gộp bàn */}
                            <div className="flex bg-slate-100 p-1 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTransferMode('transfer');
                                        const avail = tables.filter(t => t.table_id !== transferFrom.table_id && t.status === 'available');
                                        setTransferTargetId(avail.length > 0 ? String(avail[0].table_id) : '');
                                    }}
                                    className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                                        transferMode === 'transfer' 
                                            ? 'bg-white text-blue-600 shadow-sm' 
                                            : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    🔄 Đổi bàn trống
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTransferMode('merge');
                                        const occ = tables.filter(t => t.table_id !== transferFrom.table_id && t.status !== 'available');
                                        setTransferTargetId(occ.length > 0 ? String(occ[0].table_id) : '');
                                    }}
                                    className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                                        transferMode === 'merge' 
                                            ? 'bg-white text-purple-700 shadow-sm' 
                                            : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    🔗 Gộp bàn có khách
                                </button>
                            </div>

                            {/* Bàn hiện tại (Bàn nguồn) */}
                            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                                    {transferMode === 'transfer' ? 'BÀN HIỆN TẠI ĐANG DÙNG' : 'BÀN NGUỒN CẦN GỘP'}
                                </span>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 font-black flex items-center justify-center text-sm">
                                            🪑
                                        </div>
                                        <div>
                                            <h4 className="font-extrabold text-slate-800 text-sm">
                                                {transferFrom.table_number}
                                            </h4>
                                            <span className="text-xs text-rose-600 font-semibold">
                                                {transferFrom.capacity} chỗ ngồi · Đang có khách
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                {Number(transferFrom.current_total) > 0 && (
                                    <div className="text-xs text-slate-600 bg-white p-2 rounded-lg border border-slate-200/60 font-semibold flex justify-between">
                                        <span>Tạm tính đơn:</span>
                                        <span className="text-blue-600 font-bold">{Number(transferFrom.current_total).toLocaleString()}đ</span>
                                    </div>
                                )}
                            </div>

                            {/* Bàn đích */}
                            <div>
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                                    {transferMode === 'transfer' ? 'BÀN TRỐNG CHUYỂN ĐẾN' : 'BÀN ĐÍCH GỘP VÀO (ĐÃ CHỌN)'}
                                </span>
                                {selectedTransferTarget ? (
                                    <div className={`border-2 rounded-2xl p-3.5 flex items-center gap-3 shadow-xs ${
                                        transferMode === 'transfer' 
                                            ? 'bg-blue-50/70 border-blue-500' 
                                            : 'bg-purple-50/70 border-purple-500'
                                    }`}>
                                        <div className={`w-11 h-11 rounded-xl text-white flex items-center justify-center font-black text-lg shadow-sm ${
                                            transferMode === 'transfer' ? 'bg-blue-600' : 'bg-purple-600'
                                        }`}>
                                            🪑
                                        </div>
                                        <div>
                                            <h4 className={`font-black text-base leading-tight ${
                                                transferMode === 'transfer' ? 'text-blue-900' : 'text-purple-900'
                                            }`}>
                                                {selectedTransferTarget.table_number}
                                            </h4>
                                            {transferMode === 'transfer' ? (
                                                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                                                    {selectedTransferTarget.capacity} chỗ ngồi · {
                                                        Number(selectedTransferTarget.capacity) === Number(transferFrom.capacity)
                                                            ? 'vừa đủ số lượng'
                                                            : `dư ${Number(selectedTransferTarget.capacity) - Number(transferFrom.capacity)} chỗ ngồi`
                                                    }
                                                </p>
                                            ) : (
                                                <p className="text-xs font-semibold text-purple-700 mt-0.5">
                                                    Đang có khách · Tạm tính: {Number(selectedTransferTarget.current_total || 0).toLocaleString()}đ
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 text-center text-slate-400 text-xs font-medium bg-slate-50/50">
                                        {transferMode === 'transfer' 
                                            ? 'Chưa chọn bàn chuyển đến' 
                                            : 'Chưa chọn bàn để gộp vào'}<br/>
                                        <span className="text-[11px] text-slate-400">
                                            {transferMode === 'transfer' 
                                                ? 'Nhấp vào một bàn màu xanh (Trống) trên sơ đồ' 
                                                : 'Nhấp vào một bàn màu đỏ (Có khách) trên sơ đồ'}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Bảng tính tổng tiền sau gộp (khi ở chế độ gộp bàn) */}
                            {transferMode === 'merge' && selectedTransferTarget && (
                                <div className="bg-purple-50/80 border border-purple-200 rounded-xl p-3 text-xs space-y-1.5">
                                    <div className="flex justify-between font-medium text-slate-600">
                                        <span>Đơn bàn nguồn ({transferFrom.table_number}):</span>
                                        <span>{Number(transferFrom.current_total || 0).toLocaleString()}đ</span>
                                    </div>
                                    <div className="flex justify-between font-medium text-slate-600">
                                        <span>Đơn bàn đích ({selectedTransferTarget.table_number}):</span>
                                        <span>{Number(selectedTransferTarget.current_total || 0).toLocaleString()}đ</span>
                                    </div>
                                    <div className="flex justify-between font-black text-purple-900 border-t border-purple-200/90 pt-1.5 mt-1 text-sm">
                                        <span>Tổng bill sau gộp:</span>
                                        <span className="text-purple-700 font-black">
                                            {(Number(transferFrom.current_total || 0) + Number(selectedTransferTarget.current_total || 0)).toLocaleString()}đ
                                        </span>
                                    </div>
                                </div>
                            )}

                            <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                {transferMode === 'transfer' 
                                    ? 'ℹ️ Hệ thống tự động chuyển toàn bộ món ăn đang làm, tạm tính tiền và trả bàn cũ về trạng thái Trống.'
                                    : `ℹ️ Toàn bộ món ăn của ${transferFrom.table_number} sẽ dồn vào ${selectedTransferTarget ? selectedTransferTarget.table_number : 'bàn đích'}. Bàn ${transferFrom.table_number} sẽ tự động về trạng thái Trống.`}
                            </p>

                            {/* Nút hành động */}
                            <div className="space-y-2 pt-2">
                                <button
                                    onClick={handleTransferOrMerge}
                                    disabled={isTransferring || !transferTargetId}
                                    className={`w-full text-white font-extrabold py-3 px-4 rounded-xl shadow-lg transition-all text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                        transferMode === 'transfer'
                                            ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30'
                                            : 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/30'
                                    }`}
                                >
                                    {isTransferring 
                                        ? 'Đang xử lý…' 
                                        : transferMode === 'transfer' 
                                            ? '✓ Lưu bàn đã chọn' 
                                            : `🔗 Xác nhận Gộp vào ${selectedTransferTarget ? selectedTransferTarget.table_number : 'bàn đích'}`}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setTransferFrom(null); setTransferTargetId(''); }}
                                    className="w-full bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
                                >
                                    Bỏ chọn
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ================= POPUP GỌI MÓN (POS) ================= */}
            {selectedTable && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 md:p-6">
                    <div className="bg-slate-100 rounded-2xl w-full max-w-7xl h-[95vh] md:h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                        <div className="bg-blue-600 text-white p-3 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-4">
                                <h2 className="text-xl font-bold">ORDER - {selectedTable.table_number}</h2>
                            </div>
                            <button onClick={() => setSelectedTable(null)} className="p-2 hover:bg-blue-700 rounded-full transition-colors cursor-pointer"><X size={24} /></button>
                        </div>

                        <div className="flex flex-1 overflow-hidden">
                            <div className="flex-1 flex flex-col min-w-0 bg-white">
                                <div className="p-3 border-b flex gap-4 items-center bg-gray-50">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
                                        <input type="text" placeholder="Tìm món..." className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                                    </div>
                                </div>

                                <div className="flex overflow-x-auto gap-2 p-2 scrollbar-hide border-b bg-white shrink-0">
                                    {categories.map(cat => (
                                        <button key={cat} onClick={() => setActiveCategory(cat)}
                                                className={`whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${activeCategory === cat ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                                            {cat}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex-1 p-3 overflow-y-auto bg-gray-50">
                                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                                        {filteredItems.map(item => (
                                            <div key={item.item_id} className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all flex flex-col group">
                                                <div className="relative h-32 md:h-40 overflow-hidden">
                                                    <img src={item.image_url ? new URL(`../assets/${item.image_url}`, import.meta.url).href : 'https://placehold.co/400x300?text=No+Image'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                                    <span className="absolute top-2 left-2 bg-blue-600 text-white font-bold px-2 py-1 rounded text-sm shadow">{new Intl.NumberFormat('vi-VN').format(item.price / 1000)}k</span>
                                                </div>
                                                <div className="p-2 md:p-3 flex flex-col flex-1">
                                                    <h4 className="font-bold text-gray-800 text-sm md:text-base line-clamp-2 leading-tight flex-1">{item.name}</h4>
                                                    <div className="flex justify-between items-center mt-2">
                                                        <span className="text-blue-600 font-bold text-sm md:text-base">{new Intl.NumberFormat('vi-VN').format(item.price)}đ</span>
                                                        <button onClick={() => addToCart(item)} className="bg-blue-100 text-blue-600 p-2 rounded-full hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"><Plus size={18} /></button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="w-80 md:w-96 bg-white border-l border-gray-300 flex flex-col shrink-0 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.1)]">
                                <div className="p-3 border-b bg-gray-50 flex justify-between items-center">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><ShoppingCart size={18} /> Hóa đơn tạm tính</h3>
                                    <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{cart.length} món</span>
                                </div>

                                <div className="flex-1 p-3 overflow-y-auto bg-gray-50/50">
                                    {cart.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                            <ShoppingCart size={48} className="mb-4 opacity-20"/><p>Chưa có món nào</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {cart.map(item => (
                                                <div key={item.item_id} className="flex justify-between items-center bg-white p-2 md:p-3 rounded-lg border border-gray-200 shadow-sm">
                                                    <div className="flex-1 pr-2">
                                                        <p className="font-bold text-sm text-gray-800 line-clamp-1">{item.name}</p>
                                                        <p className="text-blue-600 text-xs font-semibold mt-0.5">{new Intl.NumberFormat('vi-VN').format(item.price)}đ</p>
                                                    </div>
                                                    <div className="flex items-center gap-1 md:gap-2">
                                                        <button onClick={() => removeFromCart(item)} className="p-1 md:p-1.5 bg-gray-100 rounded hover:bg-gray-200 text-gray-600 cursor-pointer"><Minus size={16}/></button>
                                                        <span className="w-6 md:w-8 text-center font-bold text-sm md:text-base">{item.quantity}</span>
                                                        <button onClick={() => addToCart(item)} className="p-1 md:p-1.5 bg-gray-100 rounded hover:bg-gray-200 text-gray-600 cursor-pointer"><Plus size={16}/></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="p-3 md:p-4 border-t border-gray-300 bg-white">
                                    <div className="flex justify-between items-end mb-3">
                                        <span className="font-medium text-gray-500">Tổng cộng:</span>
                                        <span className="text-2xl md:text-3xl font-black text-blue-600">{new Intl.NumberFormat('vi-VN').format(cartTotal)}đ</span>
                                    </div>
                                    <button onClick={handleCheckout} className="w-full bg-blue-600 text-white py-3 md:py-4 rounded-xl font-bold text-base md:text-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/30 flex justify-center items-center gap-2 cursor-pointer">
                                        <CheckCircle2 size={20} /> Gửi xuống Bếp
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* POPUP THANH TOÁN */}
            {billData && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">Hóa đơn thanh toán</h2>
                            <button onClick={() => { setBillData(null); setQrUrl(''); }} className="p-2 hover:bg-slate-200 rounded-full cursor-pointer"><X size={24} /></button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <div className="space-y-3 mb-6">
                                {billData.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-sm">
                                        <span className="text-slate-800"><span className="font-bold">{item.quantity}x</span> {item.item_name}</span>
                                        <span className="font-semibold text-slate-600">{new Intl.NumberFormat('vi-VN').format(item.item_price * item.quantity)}đ</span>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between items-center border-t pt-4 mb-6">
                                <span className="font-bold text-lg text-slate-800">Tổng cộng:</span>
                                <span className="font-black text-2xl text-orange-600">{new Intl.NumberFormat('vi-VN').format(billData.order.total_amount)}đ</span>
                            </div>
                            {qrUrl && (
                                <div className="flex flex-col items-center justify-center bg-slate-50 p-4 rounded-xl border border-slate-200">
                                    <p className="text-sm text-slate-500 mb-2 font-medium">Quét mã VietQR để chuyển khoản</p>
                                    <img src={qrUrl} alt="VietQR" className="w-64 h-64 object-contain mix-blend-multiply rounded-lg" />
                                </div>
                            )}
                        </div>
                        <div className="p-4 border-t bg-slate-50 flex gap-3">
                            <button onClick={() => handlePaymentConfirm('cash')} className="flex-1 bg-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-300 cursor-pointer">Thu tiền mặt</button>
                            <button onClick={() => handlePaymentConfirm('vietqr')} className="flex-1 bg-emerald-500 text-white font-bold py-3 rounded-xl hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 cursor-pointer">Đã nhận CK</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
