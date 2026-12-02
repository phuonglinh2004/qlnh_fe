import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axiosClient from '../api/axiosClient';
import { Play, Square, Clock, History, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import VndBanknote, { DENOMINATIONS } from '../components/VndBanknote';

const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
const time = (t) => (t ? new Date(t).toLocaleString('vi-VN', { hour12: false }) : '—');

const formatDuration = (ms) => {
    if (ms <= 0) return '00:00:00';
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const durationText = (start, end) => {
    if (!start) return '—';
    const minutes = Math.max(0, Math.round(((end ? new Date(end) : new Date()) - new Date(start)) / 60000));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}g ${m}p` : `${m} phút`;
};

export default function Shift() {
    const [currentShift, setCurrentShift] = useState(null);
    const [startingCash, setStartingCash] = useState(5000000);
    const [history, setHistory] = useState([]);
    const [nowTime, setNowTime] = useState(new Date());

    const [billCounts, setBillCounts] = useState({
        500000: 0, 200000: 0, 100000: 0,
        50000: 0, 20000: 0, 10000: 0,
        5000: 0, 2000: 0, 1000: 0,
    });

    const [vietqrActual, setVietqrActual] = useState('');
    const [handoverNotes, setHandoverNotes] = useState('');
    const [adminBypass, setAdminBypass] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    const userRole = localStorage.getItem('role') || 'Thu ngân';
    const userName = localStorage.getItem('full_name') || 'Quản Lý';
    const isAdmin = userRole === 'admin';

    useEffect(() => {
        const timer = setInterval(() => setNowTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const currentHour = nowTime.getHours();
    const isWithinOperatingHours = currentHour >= 8 && currentHour < 22;
    const canOpenShift = isWithinOperatingHours || (isAdmin && adminBypass);

    const loadShift = useCallback(async () => {
        try {
            const res = await axiosClient.get('/shifts/current/me');
            setCurrentShift(res.data);
        } catch (error) {
            console.error('Lỗi lấy thông tin ca làm việc:', error);
        }
    }, []);

    const loadHistory = useCallback(async () => {
        try {
            const res = await axiosClient.get('/shifts/history');
            setHistory(res.data);
        } catch (error) {
            console.error('Lỗi lấy lịch sử ca:', error);
        }
    }, []);

    useEffect(() => {
        loadShift();
        loadHistory();
        const interval = setInterval(() => { loadShift(); loadHistory(); }, 10000);
        return () => clearInterval(interval);
    }, [loadShift, loadHistory]);

    const live = useMemo(() => {
        return history.find((h) => h.shift_id === currentShift?.shift_id) || null;
    }, [history, currentShift]);

    const elapsedMs = currentShift ? Math.max(0, nowTime.getTime() - new Date(currentShift.start_time).getTime()) : 0;
    const elapsedTimeString = formatDuration(elapsedMs);

    const countedCashTotal = useMemo(() => {
        return DENOMINATIONS.reduce((sum, denom) => sum + (billCounts[denom] || 0) * denom, 0);
    }, [billCounts]);

    const cashRevenue = live ? Number(live.cash_total || 0) : 0;
    const vietqrRevenue = live ? Number(live.vietqr_total || 0) : 0;
    const totalRevenue = live ? Number(live.revenue || 0) : 0;
    const orderCount = live ? Number(live.order_count || 0) : 0;
    const expectedCashInDrawer = currentShift ? Number(currentShift.starting_cash || 0) + cashRevenue : 0;
    const cashDiff = countedCashTotal - expectedCashInDrawer;

    const handleAddBill = (denom) => {
        setBillCounts((prev) => ({ ...prev, [denom]: (prev[denom] || 0) + 1 }));
    };
    const handleMinusBill = (denom) => {
        setBillCounts((prev) => ({ ...prev, [denom]: Math.max(0, (prev[denom] || 0) - 1) }));
    };
    const handleResetBills = () => {
        setBillCounts({ 500000: 0, 200000: 0, 100000: 0, 50000: 0, 20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0 });
    };

    const handleOpenShift = async () => {
        if (!canOpenShift) {
            alert('Ngoài giờ quy định: Nhà hàng chỉ cho phép mở ca từ 08:00 đến 22:00!');
            return;
        }
        try {
            await axiosClient.post('/shifts/open', { starting_cash: Number(startingCash) || 0, bypass_hours: adminBypass });
            alert('Đã mở ca làm việc thành công!');
            handleResetBills();
            setVietqrActual('');
            setHandoverNotes('');
            loadShift();
            loadHistory();
        } catch (error) {
            alert(error.response?.data?.error || 'Lỗi mở ca làm việc');
        }
    };

    const handleCloseShift = async () => {
        if (!currentShift) return;
        let confirmMsg = `Xác nhận đóng ca #${currentShift.shift_id}?\n\n` +
            `• Doanh thu: ${money(totalRevenue)} (${orderCount} đơn)\n` +
            `• Tiền mặt thu: ${money(cashRevenue)}\n` +
            `• Dự kiến trong két: ${money(expectedCashInDrawer)}\n` +
            `• Thực đếm: ${money(countedCashTotal)}\n`;
        if (countedCashTotal === 0) {
            confirmMsg += `⚠️ Chưa kiểm đếm tiền trong két. Vẫn tiếp tục?`;
        } else if (cashDiff !== 0) {
            confirmMsg += `⚠️ Chênh lệch: ${cashDiff > 0 ? '+' : ''}${money(cashDiff)}. Tiếp tục?`;
        }
        if (!window.confirm(confirmMsg)) return;

        setIsClosing(true);
        try {
            const res = await axiosClient.post('/shifts/close', {
                shift_id: currentShift.shift_id,
                counted_cash: countedCashTotal,
                vietqr_actual: Number(vietqrActual) || vietqrRevenue,
                notes: handoverNotes,
            });
            const d = res.data;
            alert(
                `✓ Đóng ca #${currentShift.shift_id} thành công!\n` +
                `Doanh thu: ${money(d.totalRevenue)} (${d.orderCount} đơn)\n` +
                `Tiền mặt: ${money(d.cashRevenue)} · VietQR: ${money(d.vietqrRevenue)}\n` +
                `Bàn giao: ${money(d.expectedCash)}`
            );
            handleResetBills();
            setVietqrActual('');
            setHandoverNotes('');
            loadShift();
            loadHistory();
        } catch (error) {
            alert(error.response?.data?.error || 'Lỗi đóng ca');
        } finally {
            setIsClosing(false);
        }
    };

    // ─── Giao diện ───
    return (
        <div className="max-w-[1400px] mx-auto px-4 pb-10">

            {/* ══ HEADER ══ */}
            <div className="flex items-center justify-between py-4 border-b border-slate-200 mb-5">
                <div>
                    <h1 className="text-lg font-bold text-slate-800">Ca làm việc</h1>
                    <p className="text-xs text-slate-400 mt-0.5">Quản lý doanh thu và đối chiếu khi đóng ca</p>
                </div>
                {currentShift ? (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Ca #{currentShift.shift_id} đang mở
                    </span>
                ) : (
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                        Chưa mở ca
                    </span>
                )}
            </div>

            {/* ══ 4 CHỈ SỐ ══ */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <p className="text-[11px] text-slate-400 font-medium mb-1">Thời gian làm việc</p>
                    <p className="text-xl font-bold text-slate-800 font-mono">
                        {currentShift ? elapsedTimeString : nowTime.toLocaleTimeString('vi-VN')}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                        {currentShift ? `Mở lúc ${new Date(currentShift.start_time).toLocaleTimeString('vi-VN', {hour:'2-digit',minute:'2-digit'})}` : 'Giờ hiện tại'}
                    </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <p className="text-[11px] text-slate-400 font-medium mb-1">Tiền đầu ca</p>
                    <p className="text-xl font-bold text-slate-800">
                        {currentShift ? money(currentShift.starting_cash) : money(startingCash)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">{currentShift?.full_name || userName}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <p className="text-[11px] text-slate-400 font-medium mb-1">Doanh thu</p>
                    <p className="text-xl font-bold text-emerald-600">{money(totalRevenue)}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                        TM {money(cashRevenue)} · QR {money(vietqrRevenue)}
                    </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <p className="text-[11px] text-slate-400 font-medium mb-1">Số đơn</p>
                    <p className="text-xl font-bold text-slate-800">{orderCount}</p>
                    <p className="text-[10px] text-slate-400 mt-1">Đã thanh toán trong ca</p>
                </div>
            </div>

            {/* ══ NẾU CHƯA MỞ CA ══ */}
            {!currentShift ? (
                <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-lg mx-auto">
                    <h2 className="text-base font-bold text-slate-800 mb-1">Mở ca làm việc</h2>
                    <p className="text-xs text-slate-400 mb-4">Nhập tiền mặt đầu ca để bắt đầu nhận order</p>

                    {/* Thông báo khung giờ */}
                    <div className={`text-xs p-3 rounded-lg mb-4 ${
                        isWithinOperatingHours
                            ? 'bg-slate-50 border border-slate-200 text-slate-600'
                            : 'bg-red-50 border border-red-200 text-red-700'
                    }`}>
                        <span className="font-semibold">Giờ mở ca: 08:00 – 22:00</span>
                        {!isWithinOperatingHours && (
                            <span className="block mt-1">⚠️ Hiện tại {nowTime.toLocaleTimeString('vi-VN')} — ngoài khung giờ cho phép</span>
                        )}
                    </div>

                    {/* Input tiền */}
                    <label className="block text-xs font-semibold text-slate-600 mb-2">Tiền mặt đầu ca (VNĐ)</label>
                    <input
                        type="number"
                        step="10000"
                        value={startingCash}
                        onChange={(e) => setStartingCash(Number(e.target.value) || 0)}
                        className="w-full text-lg font-bold text-slate-800 py-2.5 px-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none mb-3 text-center"
                    />
                    <div className="flex gap-2 justify-center mb-4">
                        {[1000000, 2000000, 3000000, 5000000].map((amt) => (
                            <button
                                key={amt}
                                type="button"
                                onClick={() => setStartingCash(amt)}
                                className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                    startingCash === amt
                                        ? 'bg-slate-800 text-white border-slate-800'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                                }`}
                            >
                                {money(amt)}
                            </button>
                        ))}
                    </div>

                    {/* Admin bypass */}
                    {isAdmin && !isWithinOperatingHours && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-center justify-between text-xs text-amber-800 mb-4">
                            <span className="font-medium flex items-center gap-1.5">
                                <ShieldAlert size={13} /> Admin: bỏ qua giờ quy định
                            </span>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" checked={adminBypass} onChange={(e) => setAdminBypass(e.target.checked)} className="sr-only peer" />
                                <div className="w-8 h-4.5 bg-slate-300 rounded-full peer peer-checked:bg-amber-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all"></div>
                            </label>
                        </div>
                    )}

                    {/* Nút mở ca */}
                    <button
                        onClick={handleOpenShift}
                        disabled={!canOpenShift}
                        className={`w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                            canOpenShift
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                    >
                        <Play size={16} fill="currentColor" /> Bắt đầu mở ca
                    </button>
                </div>
            ) : (
                /* ══ ĐÃ MỞ CA: 2 CỘT ══ */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

                    {/* Cột trái: Kiểm đếm tiền */}
                    <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                            <div>
                                <h2 className="text-sm font-bold text-slate-800">Kiểm đếm tiền mặt trong két</h2>
                                <p className="text-[11px] text-slate-400 mt-0.5">Bấm vào tờ tiền hoặc dùng nút +/- để đếm</p>
                            </div>
                            <button
                                type="button"
                                onClick={handleResetBills}
                                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                            >
                                <RotateCcw size={11} /> Đặt lại
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {DENOMINATIONS.map((denom) => {
                                const count = billCounts[denom] || 0;
                                const subtotal = count * denom;
                                return (
                                    <div
                                        key={denom}
                                        className={`rounded-lg p-2.5 flex flex-col items-center gap-2 border transition-colors ${
                                            count > 0 ? 'bg-white border-slate-300' : 'bg-slate-50 border-slate-100'
                                        }`}
                                    >
                                        <VndBanknote value={denom} count={count} onClick={() => handleAddBill(denom)} />
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleMinusBill(denom)}
                                                disabled={count === 0}
                                                className="w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-600 text-sm font-bold flex items-center justify-center hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                            >–</button>
                                            <input
                                                type="number"
                                                min="0"
                                                value={count === 0 ? '' : count}
                                                placeholder="0"
                                                onChange={(e) => {
                                                    const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                                    setBillCounts((prev) => ({ ...prev, [denom]: val }));
                                                }}
                                                className="w-10 text-center font-bold text-sm text-slate-800 bg-white border border-slate-200 rounded py-0.5 focus:ring-1 focus:ring-blue-400 outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleAddBill(denom)}
                                                className="w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-600 text-sm font-bold flex items-center justify-center hover:bg-slate-100 transition-colors"
                                            >+</button>
                                        </div>
                                        <span className={`text-[11px] font-semibold ${count > 0 ? 'text-slate-700' : 'text-slate-400'}`}>
                                            {money(subtotal)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Cột phải: Phiếu đối chiếu */}
                    <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 lg:sticky lg:top-4 space-y-4">
                        <h2 className="text-sm font-bold text-slate-800 pb-3 border-b border-slate-100">Phiếu đối chiếu đóng ca</h2>

                        {/* Bảng đối chiếu */}
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between text-slate-500">
                                <span>Tiền đầu ca</span>
                                <span className="font-semibold text-slate-700">{money(currentShift.starting_cash)}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>+ Tiền mặt thu trong ca</span>
                                <span className="font-semibold text-slate-700">{money(cashRevenue)}</span>
                            </div>
                            <div className="pt-2 border-t border-slate-100 flex justify-between">
                                <span className="font-semibold text-slate-700">Dự kiến trong két</span>
                                <span className="font-bold text-slate-800">{money(expectedCashInDrawer)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="font-semibold text-slate-700">Thực đếm</span>
                                <span className="font-bold text-blue-600">{money(countedCashTotal)}</span>
                            </div>
                        </div>

                        {/* Trạng thái chênh lệch */}
                        {countedCashTotal === 0 ? (
                            <div className="bg-slate-50 text-slate-400 py-2 px-3 rounded text-xs text-center border border-slate-200">
                                Chọn số tờ để đối chiếu
                            </div>
                        ) : cashDiff === 0 ? (
                            <div className="bg-emerald-50 text-emerald-700 py-2 px-3 rounded text-xs text-center border border-emerald-200 font-semibold flex items-center justify-center gap-1">
                                <CheckCircle2 size={13} /> Khớp 100%
                            </div>
                        ) : cashDiff > 0 ? (
                            <div className="bg-blue-50 text-blue-700 py-2 px-3 rounded text-xs text-center border border-blue-200 font-semibold">
                                Thừa: +{money(cashDiff)}
                            </div>
                        ) : (
                            <div className="bg-red-50 text-red-700 py-2 px-3 rounded text-xs text-center border border-red-200 font-semibold">
                                Thiếu: -{money(Math.abs(cashDiff))}
                            </div>
                        )}

                        {/* VietQR */}
                        <div className="pt-3 border-t border-slate-100 space-y-1.5">
                            <label className="block text-[11px] font-semibold text-slate-600">Đối soát VietQR</label>
                            <input
                                type="number"
                                value={vietqrActual}
                                onChange={(e) => setVietqrActual(e.target.value)}
                                placeholder="Nhập tổng chuyển khoản từ app NH"
                                className="w-full text-xs p-2 rounded border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none"
                            />
                            <p className="text-[10px] text-slate-400">
                                Hệ thống ghi nhận: <span className="font-semibold text-slate-600">{money(vietqrRevenue)}</span>
                            </p>
                        </div>

                        {/* Ghi chú */}
                        <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold text-slate-600">Ghi chú bàn giao</label>
                            <textarea
                                rows={2}
                                value={handoverNotes}
                                onChange={(e) => setHandoverNotes(e.target.value)}
                                placeholder="VD: chi tiền mua đá, ship..."
                                className="w-full text-xs p-2 rounded border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none resize-none"
                            />
                        </div>

                        {/* Nút đóng ca */}
                        <button
                            type="button"
                            onClick={handleCloseShift}
                            disabled={isClosing}
                            className="w-full py-2.5 rounded-lg font-bold text-sm text-white bg-red-600 hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <Square size={14} fill="currentColor" />
                            {isClosing ? 'Đang chốt ca…' : 'Kết thúc và đóng ca'}
                        </button>
                    </div>
                </div>
            )}

            {/* ══ LỊCH SỬ CA ══ */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mt-5">
                <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-100">
                    <History size={16} className="text-slate-400" />
                    <h2 className="text-sm font-bold text-slate-800">
                        {isAdmin ? 'Lịch sử ca — toàn bộ nhân viên' : 'Lịch sử ca của bạn'}
                    </h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead>
                        <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] tracking-wider">
                            <th className="py-2 px-3 font-semibold">Ca</th>
                            {isAdmin && <th className="py-2 px-3 font-semibold">Nhân viên</th>}
                            <th className="py-2 px-3 font-semibold">Giờ mở</th>
                            <th className="py-2 px-3 font-semibold">Giờ đóng</th>
                            <th className="py-2 px-3 font-semibold">Thời lượng</th>
                            <th className="py-2 px-3 text-right font-semibold">Đầu ca</th>
                            <th className="py-2 px-3 text-right font-semibold">Doanh thu</th>
                            <th className="py-2 px-3 text-right font-semibold">TM</th>
                            <th className="py-2 px-3 text-right font-semibold">QR</th>
                            <th className="py-2 px-3 text-center font-semibold">Đơn</th>
                            <th className="py-2 px-3 text-center font-semibold">T.Thái</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                        {history.length === 0 ? (
                            <tr>
                                <td colSpan={isAdmin ? 11 : 10} className="py-10 text-center text-slate-400">
                                    Chưa có ca làm việc nào
                                </td>
                            </tr>
                        ) : (
                            history.map((h) => {
                                const isOpen = h.status === 'open';
                                return (
                                    <tr key={h.shift_id} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-2.5 px-3 font-bold text-slate-700">#{h.shift_id}</td>
                                        {isAdmin && (
                                            <td className="py-2.5 px-3">
                                                <span className="font-semibold text-slate-700">{h.full_name}</span>
                                                <span className="text-[10px] text-slate-400 ml-1">{h.role}</span>
                                            </td>
                                        )}
                                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{time(h.start_time)}</td>
                                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{time(h.end_time)}</td>
                                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{durationText(h.start_time, h.end_time)}</td>
                                        <td className="py-2.5 px-3 text-right text-slate-600">{money(h.starting_cash)}</td>
                                        <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{money(h.revenue)}</td>
                                        <td className="py-2.5 px-3 text-right text-slate-600">{money(h.cash_total)}</td>
                                        <td className="py-2.5 px-3 text-right text-slate-600">{money(h.vietqr_total)}</td>
                                        <td className="py-2.5 px-3 text-center font-semibold text-slate-700">{h.order_count}</td>
                                        <td className="py-2.5 px-3 text-center">
                                            {isOpen ? (
                                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Đang mở</span>
                                            ) : (
                                                <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">Đã đóng</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
