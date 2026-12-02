import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, Check, ChevronDown, ChevronUp } from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const STORAGE_KEY = 'service_calls';
const DING = 'https://actions.google.com/sounds/v1/alarms/door_bell.ogg';

const loadSaved = () => {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
};

/**
 * Hiện yêu cầu "Gọi phục vụ" từ khách ở góc phải dưới màn hình nhân viên.
 * Gắn MỘT lần trong AdminLayout để mọi trang đều nhận được: <ServiceCallAlert />
 */
export default function ServiceCallAlert() {
    const [calls, setCalls] = useState(loadSaved);
    const [expanded, setExpanded] = useState(true);
    const role = localStorage.getItem('role');
    const enabled = role !== 'kitchen'; // bếp không cần nhận

    // Giữ danh sách khi chuyển trang hoặc tải lại
    useEffect(() => {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(calls));
        } catch {
            /* bỏ qua */
        }
    }, [calls]);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!enabled || !token) return;

        const socket = io(SOCKET_URL);
        // Vào phòng "staff" mỗi lần (kết nối lại) đều gửi token
        socket.on('connect', () => socket.emit('join_staff', token));

        socket.on('service_called', (call) => {
            setCalls((prev) => [
                call,
                // cùng bàn, cùng yêu cầu thì thay bằng lần mới nhất
                ...prev.filter((c) => !(c.table_number === call.table_number && c.type === call.type)),
            ].slice(0, 30));
            setExpanded(true);
            new Audio(DING).play().catch(() => {}); // trình duyệt có thể chặn âm thanh
        });

        return () => socket.disconnect();
    }, [enabled]);

    const done = (id) => setCalls((prev) => prev.filter((c) => c.id !== id));

    if (!enabled || calls.length === 0) return null;

    return (
        <div className="fixed bottom-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between px-4 py-3 bg-amber-500 text-white font-semibold"
            >
                <span className="flex items-center gap-2">
                    <Bell size={18} className="animate-pulse" />
                    Khách đang gọi ({calls.length})
                </span>
                {expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </button>

            {expanded && (
                <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {calls.map((c) => {
                        const isBill = c.type === 'Yêu cầu tính tiền';
                        return (
                            <li key={c.id} className={`flex items-center gap-3 px-4 py-3 ${isBill ? 'bg-rose-50' : ''}`}>
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-slate-800">{c.table_number}</p>
                                    <p className={`text-sm ${isBill ? 'text-rose-600 font-semibold' : 'text-slate-600'}`}>{c.type}</p>
                                    <p className="text-xs text-slate-400">
                                        {new Date(c.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => done(c.id)}
                                    className="flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium"
                                >
                                    <Check size={16} /> Xong
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}