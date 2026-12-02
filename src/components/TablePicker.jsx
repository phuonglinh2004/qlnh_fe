import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

/**
 * Hiện khi khách vào /order mà chưa có mã bàn trên đường dẫn.
 * Khách chọn đúng bàn của mình rồi mới được gọi món (tránh gọi nhầm vào Bàn 1).
 */
export default function TablePicker() {
    const navigate = useNavigate();
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        axiosClient.get('/tables/public')
            .then((res) => setTables(res.data))
            .catch(() => setError('Không tải được danh sách bàn. Vui lòng thử lại hoặc nhờ nhân viên hỗ trợ.'))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8">
            <div className="max-w-2xl mx-auto">
                <button onClick={() => navigate('/')} className="text-sm text-slate-500 hover:text-orange-600 mb-4">
                    ← Về trang chủ
                </button>

                <h1 className="text-2xl md:text-3xl font-black text-slate-800">Bạn đang ngồi ở bàn nào?</h1>
                <p className="text-slate-500 mt-2 mb-6">
                    Chọn số bàn ghi trên bàn của bạn để gọi món. Nếu bàn có mã QR, quét mã sẽ vào thẳng bàn.
                </p>

                {loading && <p className="text-slate-400">Đang tải danh sách bàn…</p>}
                {error && <p className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">{error}</p>}

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {tables.map((t) => (
                        <button
                            key={t.table_id}
                            onClick={() => navigate(`/order/table/${t.table_id}`)}
                            className="bg-white border border-slate-200 rounded-2xl py-4 hover:border-orange-500 hover:shadow-md transition text-center"
                        >
                            <div className="font-bold text-slate-800">{t.table_number}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{t.capacity} chỗ</div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}