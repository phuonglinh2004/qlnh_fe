import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Tag, Megaphone, Plus, CheckCircle2 } from 'lucide-react';

export default function Voucher() {
    const [vouchers, setVouchers] = useState([]);
    const [marqueeText, setMarqueeText] = useState('');
    const [formData, setFormData] = useState({ code: '', discount_percent: '', min_order_value: 0 });

    useEffect(() => {
        fetchVouchers();
        axiosClient.get('/settings/marquee').then(res => setMarqueeText(res.data.text));
    }, []);

    const fetchVouchers = async () => {
        const res = await axiosClient.get('/admin/vouchers');
        setVouchers(res.data);
    };

    const handleCreateVoucher = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.post('/admin/vouchers', formData);
            alert('Tạo voucher thành công!');
            setFormData({ code: '', discount_percent: '', min_order_value: 0 });
            fetchVouchers();
        } catch (error) {
            alert('Lỗi: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleUpdateMarquee = async () => {
        try {
            await axiosClient.put('/admin/settings/marquee', { text: marqueeText });
            alert('Đã cập nhật câu quảng cáo!');
        } catch (error) {
            alert('Lỗi cập nhật quảng cáo');
        }
    };

    return (
        <div className="max-w-[1400px] mx-auto pb-10 space-y-5">
            {/* Header */}
            <div className="pb-4 border-b border-slate-200">
                <h1 className="text-xl font-bold text-slate-800 mb-0">Voucher & quảng cáo</h1>
                <p className="text-xs text-slate-500 mt-1 mb-0">Quản lý thanh thông báo chạy chữ và danh sách mã giảm giá</p>
            </div>

            {/* Phần 1: Quảng cáo chạy chữ */}
            <div className="bg-white p-5 rounded-xl border border-slate-200">
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-3">
                    <Megaphone size={17} className="text-orange-500" /> Quảng cáo chạy chữ (Marquee)
                </h2>
                <div className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        className="flex-1 px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-100 focus:border-orange-400 outline-none"
                        placeholder="VD: Nhập mã GIAM10 để được giảm 10% hóa đơn..."
                        value={marqueeText}
                        onChange={e => setMarqueeText(e.target.value)}
                    />
                    <button
                        onClick={handleUpdateMarquee}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                        Lưu quảng cáo
                    </button>
                </div>
            </div>

            {/* Phần 2: Tạo & Danh sách Voucher */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                        <Plus size={16} className="text-orange-500" /> Tạo voucher mới
                    </h2>
                    <form onSubmit={handleCreateVoucher} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Mã code</label>
                            <input
                                type="text"
                                required
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-100 focus:border-orange-400 outline-none uppercase"
                                placeholder="VD: GIAM10"
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Giảm giá (%)</label>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                required
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-100 focus:border-orange-400 outline-none"
                                placeholder="VD: 10"
                                value={formData.discount_percent}
                                onChange={e => setFormData({ ...formData, discount_percent: e.target.value })}
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors"
                        >
                            Tạo voucher
                        </button>
                    </form>
                </div>

                {/* Danh sách voucher */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-0">
                            <Tag size={16} className="text-orange-500" /> Danh sách voucher
                        </h2>
                        <span className="text-xs text-slate-400">{vouchers.length} mã</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                            <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-200">
                                <th className="py-3 px-4 font-semibold">Mã code</th>
                                <th className="py-3 px-4 font-semibold">Giảm giá</th>
                                <th className="py-3 px-4 font-semibold">Trạng thái</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                            {vouchers.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="py-8 text-center text-slate-400 text-xs">Chưa có mã giảm giá nào</td>
                                </tr>
                            ) : (
                                vouchers.map(v => (
                                    <tr key={v.voucher_id} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="py-3 px-4 font-bold text-orange-600">{v.code}</td>
                                        <td className="py-3 px-4 font-semibold text-slate-700">{v.discount_percent}%</td>
                                        <td className="py-3 px-4">
                                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-md text-xs font-semibold">
                                                <CheckCircle2 size={12} /> Đang hoạt động
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
