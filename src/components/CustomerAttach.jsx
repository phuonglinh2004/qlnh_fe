import { useState } from 'react';
import axiosClient from '../api/axiosClient';

const box = { border: '1px solid #e5e7eb', borderRadius: 10, padding: '10px 12px', background: '#fff', display: 'grid', gap: 8 };
const input = { flex: 1, minWidth: 0, padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 8, font: 'inherit' };
const btn = { padding: '8px 12px', border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' };
const link = { background: 'none', border: 0, color: '#2563eb', cursor: 'pointer', padding: 0, font: 'inherit', textDecoration: 'underline' };

/**
 * Ô "SĐT khách" ở màn hình thanh toán: nhập số điện thoại để gắn khách vào hóa đơn
 * (cộng điểm, dùng điểm). Chưa có khách trong hệ thống thì nhập thêm tên để tạo mới.
 */
export default function CustomerAttach({ tableId, customer, onDone, showToast }) {
    const [open, setOpen] = useState(false);
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [needName, setNeedName] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const close = () => {
        setOpen(false);
        setPhone('');
        setName('');
        setNeedName(false);
        setError('');
    };

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            const res = await axiosClient.post(`/billing/table/${tableId}/customer`, { phone, full_name: name });
            const c = res.data.customer;
            showToast?.('success', `Đã gắn khách ${c.full_name} (${c.points} điểm)`);
            close();
            onDone?.();
        } catch (err) {
            if (err.response?.data?.need_name) setNeedName(true);
            setError(err.response?.data?.error || 'Không gắn được khách');
        } finally {
            setBusy(false);
        }
    };

    if (!open) {
        return (
            <div style={box}>
                {customer ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontSize: 14 }}>
                            <b>{customer.customer_name}</b> · {customer.customer_phone} · {Number(customer.points) || 0} điểm
                        </span>
                        <button type="button" style={link} onClick={() => setOpen(true)}>Đổi khách</button>
                    </div>
                ) : (
                    <button type="button" style={{ ...link, textAlign: 'left' }} onClick={() => setOpen(true)}>
                        + Nhập SĐT khách để tích điểm
                    </button>
                )}
            </div>
        );
    }

    return (
        <form style={box} onSubmit={submit}>
            <div style={{ display: 'flex', gap: 8 }}>
                <input
                    style={input}
                    type="tel"
                    inputMode="numeric"
                    placeholder="Số điện thoại khách"
                    value={phone}
                    onChange={(e) => { setPhone(e.target.value); setNeedName(false); setError(''); }}
                    autoFocus
                    required
                />
                <button type="button" style={link} onClick={close}>Hủy</button>
            </div>
            {needName && (
                <input
                    style={{ ...input, flex: 'none' }}
                    placeholder="Tên khách mới"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                />
            )}
            {error && <div style={{ color: needName ? '#b45309' : '#b91c1c', fontSize: 13 }}>{error}</div>}
            <button style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>
                {busy ? 'Đang xử lý…' : needName ? 'Tạo khách và gắn vào hóa đơn' : 'Gắn khách vào hóa đơn'}
            </button>
        </form>
    );
}