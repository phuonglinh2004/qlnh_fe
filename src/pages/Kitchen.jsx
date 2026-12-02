import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { io } from 'socket.io-client';
import { Clock, CheckCircle2, ChefHat, Search, Utensils } from 'lucide-react';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');

export default function Kitchen() {
    const [orders, setOrders] = useState([]);
    const [recentlyServed, setRecentlyServed] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [showMenuManager, setShowMenuManager] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    const fetchOrders = async () => {
        try {
            const res = await axiosClient.get('/kitchen/orders');
            setOrders(res.data);
        } catch (error) {
            console.error('Lỗi nạp đơn bếp:', error);
        }
    };

    const fetchMenuItems = async () => {
        try {
            const res = await axiosClient.get('/admin/menu');
            setMenuItems(res.data);
        } catch (error) {
            console.error('Lỗi tải danh mục món:', error);
        }
    };

    const handleToggleAvailable = async (item) => {
        try {
            await axiosClient.put(`/admin/menu/${item.item_id}/toggle`);
            setMenuItems(prev => prev.map(m => m.item_id === item.item_id ? { ...m, is_available: m.is_available ? 0 : 1 } : m));
        } catch (error) {
            alert('Lỗi cập nhật: ' + (error.response?.data?.error || error.message));
        }
    };

    useEffect(() => {
        fetchOrders();
        fetchMenuItems();

        socket.on('new_order', () => {
            const audio = new Audio('https://actions.google.com/sounds/v1/alarms/door_bell.ogg');
            audio.play().catch(e => console.log('Trình duyệt chặn autoplay', e));
            fetchOrders();
        });

        const interval = setInterval(fetchOrders, 30000);
        return () => { socket.off('new_order'); clearInterval(interval); };
    }, []);

    const handleUpdateStatus = async (orderItemId, newStatus) => {
        try {
            await axiosClient.put(`/kitchen/items/${orderItemId}`, { status: newStatus });
            const target = orders.find(o => o.order_item_id === orderItemId);
            if (newStatus === 'served' && target) {
                setRecentlyServed(prev => [{ ...target, completed_at: new Date() }, ...prev.slice(0, 19)]);
            }
            setOrders(orders.map(o => o.order_item_id === orderItemId ? { ...o, item_status: newStatus } : o));
        } catch (error) {
            alert('Lỗi cập nhật trạng thái');
        }
    };

    // Tính thời gian chờ
    const getTimerText = (createdAt) => {
        const created = new Date(createdAt).getTime();
        const diff = Math.max(0, Math.floor((now - created) / 1000));
        const m = Math.floor(diff / 60);
        const s = diff % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // Màu theo thời gian - tinh tế
    const getTimerLevel = (createdAt) => {
        const diff = Math.floor((now - new Date(createdAt).getTime()) / 60000);
        if (diff < 5) return 'green';
        if (diff < 10) return 'amber';
        return 'red';
    };

    const timerStyles = {
        green: { borderColor: '#22c55e', color: '#16a34a', bg: '#f0fdf4' },
        amber: { borderColor: '#f59e0b', color: '#d97706', bg: '#fffbeb' },
        red:   { borderColor: '#ef4444', color: '#dc2626', bg: '#fef2f2' },
    };

    const pendingItems = orders.filter(o => o.item_status === 'pending');
    const cookingItems = orders.filter(o => o.item_status === 'cooking');

    // Nhóm đơn theo bàn (table_number + order_id) cho giao diện KDS chuẩn
    const groupByTable = (items) => {
        const groups = {};
        items.forEach(item => {
            const key = `${item.order_id}`;
            if (!groups[key]) {
                groups[key] = {
                    order_id: item.order_id,
                    table_number: item.table_number,
                    created_at: item.created_at,
                    items: []
                };
            }
            groups[key].items.push(item);
            // Lấy thời gian sớm nhất
            if (new Date(item.created_at) < new Date(groups[key].created_at)) {
                groups[key].created_at = item.created_at;
            }
        });
        return Object.values(groups).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    };

    // Card KDS theo bàn — giống hệ thống KDS thực tế
    const KDSCard = ({ group, type }) => {
        const level = getTimerLevel(group.created_at);
        const style = timerStyles[level];
        const timer = getTimerText(group.created_at);

        return (
            <div
                className="rounded-lg mb-3 overflow-hidden shadow-sm"
                style={{ border: `1px solid ${style.borderColor}30` }}
            >
                {/* Header: Bàn + Thời gian */}
                <div
                    className="flex justify-between items-center px-3 py-2"
                    style={{ backgroundColor: style.bg, borderBottom: `2px solid ${style.borderColor}` }}
                >
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-800">{group.table_number}</span>
                        <span className="text-[10px] text-slate-400">#{group.order_id}</span>
                    </div>
                    <div className="flex items-center gap-1" style={{ color: style.color }}>
                        <Clock size={12} />
                        <span className="text-xs font-bold">{timer}</span>
                    </div>
                </div>

                {/* Danh sách món */}
                <div className="bg-white px-3 py-2">
                    {group.items.map((item, idx) => (
                        <div key={item.order_item_id} className={`flex items-start justify-between py-1.5 ${idx > 0 ? 'border-t border-slate-50' : ''}`}>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-slate-800">
                                    <span className="font-bold text-blue-600 mr-1">{item.quantity}x</span>
                                    <span className="font-medium">{item.item_name}</span>
                                </p>
                                {item.note && (
                                    <p className="text-[11px] text-orange-500 mt-0.5">📝 {item.note}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Nút hành động */}
                <div className="px-3 pb-2.5 bg-white">
                    {type === 'pending' ? (
                        <button
                            onClick={() => group.items.forEach(item => handleUpdateStatus(item.order_item_id, 'cooking'))}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        >
                            <ChefHat size={14} /> Nhận làm
                        </button>
                    ) : (
                        <button
                            onClick={() => group.items.forEach(item => handleUpdateStatus(item.order_item_id, 'served'))}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        >
                            <CheckCircle2 size={14} /> Nấu xong
                        </button>
                    )}
                </div>
            </div>
        );
    };

    const pendingGroups = groupByTable(pendingItems);
    const cookingGroups = groupByTable(cookingItems);

    // Nhóm recently served theo order
    const servedGroups = (() => {
        const groups = {};
        recentlyServed.forEach(item => {
            const key = `${item.order_id}`;
            if (!groups[key]) {
                groups[key] = {
                    order_id: item.order_id,
                    table_number: item.table_number,
                    completed_at: item.completed_at,
                    items: []
                };
            }
            groups[key].items.push(item);
        });
        return Object.values(groups);
    })();

    return (
        <div className="h-full flex flex-col bg-slate-50 min-h-screen">

            {/* ===== HEADER ===== */}
            <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="text-xl">🍳</span>
                    <h1 className="text-base font-bold text-slate-800 mb-0">Bếp KDS</h1>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => { setShowMenuManager(!showMenuManager); if (!showMenuManager) fetchMenuItems(); }}
                        className="bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                        <Utensils size={13} />
                        {showMenuManager ? 'Đóng' : 'Báo hết / còn món'}
                    </button>
                    <div className="flex items-center gap-1.5 ml-2">
                        <span className="text-xs text-slate-500">Chờ nấu:</span>
                        <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">{pendingItems.length}</span>
                        <span className="text-xs text-slate-500 ml-1">Đang nấu:</span>
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{cookingItems.length}</span>
                    </div>
                </div>
            </div>

            {/* ===== QUẢN LÝ MENU BÁO HẾT / CÒN MÓN ===== */}
            {showMenuManager && (
                <div className="mx-5 mt-4 bg-white p-4 rounded-xl border border-slate-200">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-slate-100 mb-3">
                        <div>
                            <h3 className="font-bold text-sm text-slate-800">📋 Tình trạng thực đơn</h3>
                            <p className="text-[11px] text-slate-400">Bấm để báo hết hoặc mở lại món.</p>
                        </div>
                        <div className="relative w-full md:w-52">
                            <Search className="absolute left-3 top-2 text-slate-400" size={14} />
                            <input
                                type="text"
                                placeholder="Tìm món..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 bg-slate-50"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-48 overflow-y-auto">
                        {menuItems
                            .filter(m => !searchTerm || m.name.toLowerCase().includes(searchTerm.toLowerCase()))
                            .map(item => {
                                const on = Boolean(item.is_available);
                                return (
                                    <div key={item.item_id} className="p-2 rounded-lg border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-slate-700 truncate">{item.name}</span>
                                        <button
                                            onClick={() => handleToggleAvailable(item)}
                                            className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded transition-colors ${
                                                on ? 'bg-rose-100 text-rose-600 hover:bg-rose-200' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                                            }`}
                                        >
                                            {on ? 'Hết' : 'Mở'}
                                        </button>
                                    </div>
                                );
                            })}
                    </div>
                </div>
            )}

            {/* ===== 3 CỘT KDS ===== */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-0 lg:gap-px bg-slate-200 mt-0 lg:mt-0 overflow-hidden" style={{ marginTop: showMenuManager ? '16px' : '0' }}>

                {/* CỘT 1: Chưa chế biến */}
                <div className="bg-slate-50 flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                        <h2 className="text-sm font-bold text-slate-700">Chưa chế biến</h2>
                        <span className="text-[11px] font-bold text-slate-500 ml-auto">{pendingGroups.length} đơn</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3">
                        {pendingGroups.map(group => <KDSCard key={group.order_id} group={group} type="pending" />)}
                        {pendingGroups.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 text-center opacity-40">
                                <span className="text-2xl mb-2">🍲</span>
                                <p className="text-xs text-slate-500">Không có đơn nào chờ</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* CỘT 2: Đang chế biến */}
                <div className="bg-slate-50 flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                        <h2 className="text-sm font-bold text-slate-700">Đang chế biến</h2>
                        <span className="text-[11px] font-bold text-slate-500 ml-auto">{cookingGroups.length} đơn</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3">
                        {cookingGroups.map(group => <KDSCard key={group.order_id} group={group} type="cooking" />)}
                        {cookingGroups.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 text-center opacity-40">
                                <span className="text-2xl mb-2">👨‍🍳</span>
                                <p className="text-xs text-slate-500">Bếp đang rảnh</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* CỘT 3: Hoàn thành */}
                <div className="bg-slate-50 flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                        <h2 className="text-sm font-bold text-slate-700">Hoàn thành</h2>
                        <span className="text-[11px] font-bold text-slate-500 ml-auto">{servedGroups.length} đơn</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3">
                        {servedGroups.map(group => (
                            <div key={group.order_id} className="rounded-lg mb-3 overflow-hidden shadow-sm border border-emerald-100">
                                <div className="flex justify-between items-center px-3 py-2 bg-emerald-50 border-b border-emerald-100">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm text-slate-800">{group.table_number}</span>
                                        <span className="text-[10px] text-slate-400">#{group.order_id}</span>
                                    </div>
                                    <span className="text-[10px] text-emerald-600 font-semibold">
                                        ✓ {new Date(group.completed_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <div className="bg-white px-3 py-2">
                                    {group.items.map((item, idx) => (
                                        <p key={item.order_item_id} className={`text-sm text-slate-600 py-1 ${idx > 0 ? 'border-t border-slate-50' : ''}`}>
                                            <span className="font-bold text-emerald-600 mr-1">{item.quantity}x</span>
                                            <span className="line-through opacity-60">{item.item_name}</span>
                                        </p>
                                    ))}
                                </div>
                            </div>
                        ))}
                        {servedGroups.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 text-center opacity-40">
                                <span className="text-2xl mb-2">🛎️</span>
                                <p className="text-xs text-slate-500">Chưa có món hoàn thành</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
