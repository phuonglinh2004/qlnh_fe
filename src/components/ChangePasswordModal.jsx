import { useState } from 'react';
import axiosClient from '../api/axiosClient';

/** Hộp đổi mật khẩu cho chính người đang đăng nhập */
export default function ChangePasswordModal({ onClose }) {
    const [form, setForm] = useState({ old_password: '', new_password: '', confirm: '' });
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);

    const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (form.new_password.length < 6) return setError('Mật khẩu mới cần ít nhất 6 ký tự');
        if (form.new_password !== form.confirm) return setError('Mật khẩu nhập lại không khớp');
        setBusy(true);
        try {
            await axiosClient.put('/auth/change-password', {
                old_password: form.old_password,
                new_password: form.new_password,
            });
            setDone(true);
        } catch (err) {
            setError(err.response?.data?.error || 'Không đổi được mật khẩu');
        } finally {
            setBusy(false);
        }
    };

    const field = 'w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none';

    return (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
                <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-slate-800">Đổi mật khẩu</h2>
                    <button onClick={onClose} className="px-2 text-2xl leading-none text-slate-500 hover:text-slate-800" aria-label="Đóng">×</button>
                </div>

                {done ? (
                    <div className="p-6 text-center space-y-4">
                        <p className="text-green-700 font-semibold">Đổi mật khẩu thành công!</p>
                        <button onClick={onClose} className="bg-blue-600 text-white px-5 py-2 rounded-xl font-bold">Đóng</button>
                    </div>
                ) : (
                    <form onSubmit={submit} className="p-6 space-y-4">
                        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu hiện tại</label>
                            <input className={field} type="password" name="old_password" value={form.old_password} onChange={update} required autoComplete="current-password" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu mới (ít nhất 6 ký tự)</label>
                            <input className={field} type="password" name="new_password" value={form.new_password} onChange={update} required autoComplete="new-password" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Nhập lại mật khẩu mới</label>
                            <input className={field} type="password" name="confirm" value={form.confirm} onChange={update} required autoComplete="new-password" />
                        </div>
                        <button disabled={busy} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-60">
                            {busy ? 'Đang lưu…' : 'Lưu mật khẩu mới'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}