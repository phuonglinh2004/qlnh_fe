import React, { useState, useEffect, useCallback } from 'react';
import axiosClient from '../api/axiosClient';
import { CalendarCheck, Check, X, Clock, User, Phone, Users, LogIn, ArrowRightLeft, Filter } from 'lucide-react';
import VisualDiningCard from '../components/VisualDiningCard';
import { TABLE_ZONES, getTableZone } from '../constants/tableZones';

const FILTERS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'pending', label: 'Chờ duyệt' },
    { key: 'confirmed', label: 'Đã duyệt' },
    { key: 'seated', label: 'Đã đến' },
    { key: 'closed', label: 'Đã hủy / Không đến' },
];

const STATUS = {
    pending: { label: 'Chờ duyệt', cls: 'bg-amber-100 text-amber-800 border border-amber-200' },
    confirmed: { label: 'Đã duyệt', cls: 'bg-blue-100 text-blue-800 border border-blue-200' },
    seated: { label: 'Đã đến', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200' },
    cancelled: { label: 'Đã hủy', cls: 'bg-rose-100 text-rose-800 border border-rose-200' },
    no_show: { label: 'Không đến', cls: 'bg-slate-200 text-slate-700 border border-slate-300' },
};

function matchFilter(r, filter) {
    if (filter === 'all') return true;
    if (filter === 'closed') return r.status === 'cancelled' || r.status === 'no_show';
    return r.status === filter;
}

export default function Reservations() {
    const [reservations, setReservations] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    // Hộp chọn bàn: mode = 'confirm' (duyệt) | 'assign' (đổi bàn) | 'checkin' (khách đã đến)
    const [modal, setModal] = useState(null); // { reservation, mode }
    const [tables, setTables] = useState([]);
    const [tableId, setTableId] = useState('');
    const [modalZone, setModalZone] = useState('all');
    const [modalError, setModalError] = useState('');
    const [saving, setSaving] = useState(false);

    const fetchReservations = useCallback(async () => {
        try {
            const res = await axiosClient.get('/admin/reservations');
            setReservations(res.data);
        } catch (error) {
            console.error('Lỗi lấy danh sách đặt bàn:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReservations();
    }, [fetchReservations]);

    const openModal = async (reservation, mode) => {
        setModal({ reservation, mode });
        setTableId(reservation.table_id ? String(reservation.table_id) : '');
        setModalZone('all');
        setModalError('');
        try {
            const res = await axiosClient.get('/billing/tables');
            setTables(res.data);
        } catch (error) {
            setModalError('Không tải được danh sách bàn');
        }
    };

    const closeModal = () => {
        setModal(null);
        setModalError('');
    };

    const submitModal = async (e) => {
        if (e) e.preventDefault();
        const { reservation, mode } = modal;
        if (mode !== 'confirm' && !tableId) return setModalError('Hãy chọn bàn');

        setSaving(true);
        setModalError('');
        try {
            if (mode === 'checkin') {
                await axiosClient.put(`/admin/reservations/${reservation.reservation_id}/checkin`, { table_id: tableId });
            } else {
                await axiosClient.put(`/admin/reservations/${reservation.reservation_id}/status`, {
                    status: 'confirmed',
                    table_id: tableId || null,
                });
            }
            closeModal();
            fetchReservations();
        } catch (error) {
            setModalError(error.response?.data?.error || 'Lỗi cập nhật');
        } finally {
            setSaving(false);
        }
    };

    const setStatus = async (r, status, question) => {
        if (question && !window.confirm(question)) return;
        try {
            await axiosClient.put(`/admin/reservations/${r.reservation_id}/status`, { status });
            fetchReservations();
        } catch (error) {
            alert(error.response?.data?.error || 'Lỗi cập nhật');
        }
    };

    const visible = reservations.filter((r) => matchFilter(r, filter));
    const pendingCount = reservations.filter((r) => r.status === 'pending').length;

    const formatLateBadge = (mins) => {
        if (mins < 30) return null;
        let text = '';
        if (mins < 60) text = `Trễ ${mins} phút (Quá 30p)`;
        else if (mins < 1440) text = `Trễ ${Math.floor(mins / 60)} giờ (Quá 30p)`;
        else text = `Quá hẹn ${Math.floor(mins / 1440)} ngày (Quá 30p)`;

        return (
            <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md font-bold flex items-center gap-1 mt-1 whitespace-nowrap w-fit">
                <Clock size={12} className="text-rose-600" /> {text}
            </div>
        );
    };

    const getInitials = (name) => {
        if (!name) return 'KH';
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const titles = { confirm: 'Duyệt đặt bàn', assign: 'Gán / đổi bàn', checkin: 'Khách đã đến: xếp bàn' };

    // ================= CHẾ ĐỘ 2 CỘT KHI CHỌN / ĐỔI BÀN CHO KHÁCH =================
    if (modal) {
        const totalTables = tables.length;
        const totalSeats = tables.reduce((sum, t) => sum + (Number(t.capacity) || 0), 0);
        const availableCount = tables.filter(t => t.status === 'available').length;
        const occupiedCount = tables.filter(t => t.status === 'occupied').length;
        const waitingCount = tables.filter(t => t.status === 'waiting_payment').length;
        const notEnoughCount = tables.filter(t => Number(t.capacity) < modal.reservation.guest_count).length;
        const selectedTableObj = tables.find(t => String(t.table_id) === String(tableId));
        const selectedTableZone = selectedTableObj ? getTableZone(selectedTableObj.table_id) : null;

        // Lọc bàn theo Khu vực / View
        const filteredModalTables = modalZone === 'all'
            ? tables
            : tables.filter(t => getTableZone(t.table_id).key === modalZone);

        return (
            <div className="max-w-[1440px] mx-auto pb-10 animate-in fade-in duration-150">
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                    {/* CỘT TRÁI: SƠ ĐỒ BÀN ĂN DẠNG ĐỒ HỌA MÔ PHỎNG */}
                    <div className="flex-1 w-full bg-white/70 backdrop-blur-xs p-4 md:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                        {/* Header */}
                        <div className="mb-4">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sơ đồ bàn ăn</h1>
                            <p className="text-slate-500 text-xs mt-1">
                                Chọn bàn phù hợp cho khách <strong className="text-blue-600">{modal.reservation.customer_name || 'Khách vãng lai'}</strong> ({modal.reservation.guest_count} người)
                            </p>
                        </div>

                        {/* Thanh lọc theo View/Khu vực */}
                        <div className="flex flex-wrap items-center gap-2 mb-4">
                            <span className="text-xs font-bold text-slate-400 flex items-center gap-1 mr-1">
                                <Filter size={13} /> View:
                            </span>
                            {TABLE_ZONES.map(z => {
                                const isActive = modalZone === z.key;
                                return (
                                    <button
                                        key={z.key}
                                        type="button"
                                        onClick={() => setModalZone(z.key)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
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

                        {/* Dải nhãn tóm tắt thông số */}
                        <div className="flex flex-wrap items-center gap-2 mb-6">
                            <span className="bg-[#1e3a5f] text-white px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-xs">
                                🪑 {totalTables} bàn · {totalSeats} chỗ ngồi
                            </span>
                            <span className="bg-white text-emerald-700 border border-emerald-300 px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                                🟢 Trống · {availableCount}
                            </span>
                            <span className="bg-white text-rose-700 border border-rose-300 px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                                🔴 Có khách · {occupiedCount}
                            </span>
                            <span className="bg-white text-amber-700 border border-amber-300 px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                                🟡 Chờ TT · {waitingCount}
                            </span>
                            <span className="bg-white text-blue-700 border border-blue-400 px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                                🔵 Đang chọn
                            </span>
                            <span className="bg-white text-slate-500 border border-slate-300 px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                                ⚪ Không đủ chỗ · {notEnoughCount}
                            </span>
                        </div>

                        {/* Lưới 4 cột các bàn ăn chuẩn thiết kế media_1795119827308_e91d4c80.jpg */}
                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                            {filteredModalTables.map(t => {
                                const isSelected = String(t.table_id) === String(tableId);
                                const isNotEnough = Number(t.capacity) < modal.reservation.guest_count;
                                const isCheckinDisabled = modal.mode === 'checkin' && (t.status === 'occupied' || t.status === 'waiting_payment');
                                return (
                                    <VisualDiningCard
                                        key={t.table_id}
                                        table={t}
                                        isSelected={isSelected}
                                        guestCount={modal.reservation.guest_count}
                                        showZoneBadge={true}
                                        onClick={() => {
                                            if (isNotEnough || isCheckinDisabled) return;
                                            setTableId(String(t.table_id));
                                        }}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    {/* CỘT PHẢI: BẢNG GÁN / ĐỔI BÀN (THEO MẪU 2 CỘT) */}
                    <div className="w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-4 bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
                        {/* Header Gradient */}
                        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-lg">
                                🪑
                            </div>
                            <div>
                                <h3 className="font-extrabold text-base leading-tight">
                                    {titles[modal.mode]}
                                </h3>
                                <p className="text-[11px] text-blue-100 mt-0.5">Xếp bàn và chỗ ngồi cho khách</p>
                            </div>
                        </div>

                        {/* Nội dung */}
                        <div className="p-4 space-y-4">
                            {/* Thẻ thông tin khách hàng */}
                            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 font-extrabold flex items-center justify-center text-xs">
                                        {getInitials(modal.reservation.customer_name)}
                                    </div>
                                    <div>
                                        <h4 className="font-extrabold text-slate-800 text-sm leading-snug">
                                            {modal.reservation.customer_name || 'Khách vãng lai'}
                                        </h4>
                                        <p className="text-xs text-slate-500">{modal.reservation.customer_phone}</p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    <span className="bg-blue-600 text-white font-bold text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                                        👥 {modal.reservation.guest_count} khách
                                    </span>
                                    <span className="bg-white border border-slate-200 text-slate-700 font-semibold text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                                        🕒 {new Date(modal.reservation.reservation_time).toLocaleString('vi-VN', { hour12: false })}
                                    </span>
                                </div>

                                {modal.reservation.note && (
                                    <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-2.5 py-1.5 rounded-xl font-medium flex items-start gap-1.5">
                                        <span>💬</span>
                                        <span>Ghi chú: {modal.reservation.note}</span>
                                    </div>
                                )}
                            </div>

                            {/* Khu vực Bàn đang chọn */}
                            <div>
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                                    BÀN ĐANG CHỌN
                                </span>
                                {selectedTableObj ? (
                                    <div className="bg-blue-50/70 border-2 border-blue-500 rounded-2xl p-3.5 flex items-center gap-3 shadow-xs">
                                        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-sm">
                                            🪑
                                        </div>
                                        <div>
                                            <h4 className="font-black text-blue-900 text-base leading-tight">
                                                {selectedTableObj.table_number}
                                            </h4>
                                            <p className="text-xs font-semibold text-blue-700 mt-0.5">
                                                {selectedTableObj.capacity} chỗ ngồi · {
                                                    Number(selectedTableObj.capacity) === Number(modal.reservation.guest_count)
                                                        ? 'vừa đủ'
                                                        : `dư ${Number(selectedTableObj.capacity) - Number(modal.reservation.guest_count)} chỗ`
                                                }
                                            </p>
                                            {selectedTableZone && (
                                                <span className="text-[11px] text-blue-600 font-bold block mt-0.5">
                                                    {selectedTableZone.icon} {selectedTableZone.name} ({selectedTableZone.tagline})
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 text-center text-slate-400 text-xs font-medium bg-slate-50/50">
                                        Chưa chọn bàn nào<br/>
                                        <span className="text-[11px] text-slate-400">Nhấp vào một bàn màu xanh trên sơ đồ bên trái</span>
                                    </div>
                                )}
                            </div>

                            <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                ℹ️ Chỉ bàn trống và đủ chỗ mới chọn được. Hệ thống tự động chống trùng lịch trong 2 giờ.
                            </p>

                            {modalError && (
                                <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                                    ⚠️ {modalError}
                                </p>
                            )}

                            {/* Nút hành động */}
                            <div className="space-y-2 pt-2">
                                <button
                                    onClick={submitModal}
                                    disabled={saving || (modal.mode !== 'confirm' && !tableId)}
                                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    {saving ? 'Đang lưu…' : '✓ Lưu bàn đã chọn'}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="w-full bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
                                >
                                    Bỏ chọn / Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ================= DANH SÁCH TỔNG QUAN =================
    return (
        <div className="max-w-[1400px] mx-auto pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-0">
                        <CalendarCheck size={22} className="text-blue-600" /> Đặt bàn trước
                    </h1>
                    <p className="text-slate-500 text-xs mt-1 mb-0">
                        {pendingCount > 0 ? `Có ${pendingCount} yêu cầu đang chờ duyệt` : 'Không có yêu cầu nào chờ duyệt'}
                    </p>
                </div>
                <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 flex-wrap">
                    {FILTERS.map((f) => (
                        <button
                            key={f.key}
                            onClick={() => setFilter(f.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                filter === f.key
                                    ? 'bg-white text-slate-800 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                    <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-200">
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Khách hàng</th>
                        <th className="py-3 px-4 font-semibold text-center whitespace-nowrap">Số khách</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Thời gian đến</th>
                        <th className="py-3 px-4 font-semibold text-center whitespace-nowrap">Bàn</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Ghi chú</th>
                        <th className="py-3 px-4 font-semibold text-center whitespace-nowrap">Trạng thái</th>
                        <th className="py-3 px-4 font-semibold text-center whitespace-nowrap">Thao tác</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loading ? (
                        <tr><td colSpan="7" className="p-8 text-center text-slate-400">Đang tải…</td></tr>
                    ) : visible.length === 0 ? (
                        <tr><td colSpan="7" className="p-8 text-center text-slate-400">Không có đơn đặt bàn nào</td></tr>
                    ) : (
                        visible.map((r) => {
                            const st = STATUS[r.status] || { label: r.status, cls: 'bg-slate-100 text-slate-600' };
                            const lateMinutes = r.status === 'confirmed' ? Math.floor((Date.now() - new Date(r.reservation_time).getTime()) / 60000) : 0;
                            const late = r.status === 'confirmed' && lateMinutes >= 30;
                            return (
                                <tr key={r.reservation_id} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
                                    <td className="p-4 whitespace-nowrap">
                                        <div className="font-bold text-slate-800 flex items-center gap-2">
                                            <User size={15} className="text-blue-500" /> {r.customer_name || 'Khách vãng lai'}
                                        </div>
                                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                                            <Phone size={12} className="text-slate-400" /> {r.customer_phone}
                                        </div>
                                    </td>
                                    <td className="p-4 text-center whitespace-nowrap">
                                        <span className="inline-flex items-center gap-1 font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                                            <Users size={13} className="text-slate-400" /> {r.guest_count} chỗ
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-800 font-medium whitespace-nowrap">
                                        <div className="text-sm font-semibold">
                                            {new Date(r.reservation_time).toLocaleString('vi-VN', { hour12: false })}
                                        </div>
                                        {formatLateBadge(lateMinutes)}
                                        {r.status === 'confirmed' && !late && lateMinutes > 0 && (
                                            <div className="text-[11px] text-amber-600 font-medium flex items-center gap-1 mt-0.5 whitespace-nowrap">
                                                <Clock size={12} /> Đã qua {lateMinutes} phút
                                            </div>
                                        )}
                                    </td>
                                    <td className="p-4 text-center whitespace-nowrap">
                                        {r.table_number ? (
                                            <span className="font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg text-xs">
                                                {r.table_number}
                                            </span>
                                        ) : (
                                            <span className="text-slate-400 text-xs italic">Chưa gán</span>
                                        )}
                                    </td>
                                    <td className="p-4 text-xs text-slate-600 max-w-[200px] truncate" title={r.note || ''}>
                                        {r.note || '-'}
                                    </td>
                                    <td className="p-4 text-center whitespace-nowrap">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold inline-block whitespace-nowrap min-w-[85px] shadow-2xs ${st.cls}`}>
                                            {st.label}
                                        </span>
                                    </td>
                                    <td className="p-4 text-center whitespace-nowrap">
                                        <div className="inline-flex items-center justify-center gap-1.5 flex-nowrap">
                                            {r.status === 'pending' && (
                                                <>
                                                    <button
                                                        onClick={() => openModal(r, 'confirm')}
                                                        className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition flex items-center gap-1 shadow-xs whitespace-nowrap cursor-pointer"
                                                    >
                                                        <Check size={14} /> Duyệt
                                                    </button>
                                                    <button
                                                        onClick={() => setStatus(r, 'cancelled', 'Hủy yêu cầu đặt bàn này?')}
                                                        className="bg-white border border-rose-200 text-rose-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-rose-50 transition flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                                    >
                                                        <X size={14} /> Hủy
                                                    </button>
                                                </>
                                            )}
                                            {r.status === 'confirmed' && (
                                                <>
                                                    <button
                                                        onClick={() => openModal(r, 'checkin')}
                                                        className="bg-blue-600 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-700 transition flex items-center gap-1 shadow-xs whitespace-nowrap cursor-pointer"
                                                    >
                                                        <LogIn size={13} /> Khách đến
                                                    </button>
                                                    <button
                                                        onClick={() => openModal(r, 'assign')}
                                                        className="bg-white border border-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100 transition whitespace-nowrap cursor-pointer"
                                                    >
                                                        {r.table_id ? 'Đổi bàn' : 'Gán bàn'}
                                                    </button>
                                                    {late ? (
                                                        <button
                                                            onClick={() => setStatus(r, 'no_show', `Khách đã quá giờ hẹn trên 30 phút theo quy định. Xác nhận hủy lịch và giải phóng bàn cho khách khác?`)}
                                                            className="bg-rose-600 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-rose-700 transition flex items-center gap-1 shadow-xs whitespace-nowrap cursor-pointer"
                                                        >
                                                            <X size={13} /> Hủy (Quá 30p)
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => setStatus(r, 'no_show', 'Đánh dấu khách này không đến?')}
                                                            className="bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-200 transition whitespace-nowrap cursor-pointer"
                                                        >
                                                            Không đến
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
