import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Package, Eye, X, ArrowLeft, PlusCircle, Printer, Trash2, Plus, Building2, Calendar, User, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PurchaseOrders() {
    const [history, setHistory] = useState([]);
    const [detail, setDetail] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    // State cho Modal tạo phiếu mới
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [suppliers, setSuppliers] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [note, setNote] = useState('');
    const [cart, setCart] = useState([]); // [{ ingredient_id, name, unit, quantity, unit_price }]
    
    // State thêm nhanh một dòng nguyên liệu
    const [selectedIngId, setSelectedIngId] = useState('');
    const [inputQty, setInputQty] = useState('');
    const [inputPrice, setInputPrice] = useState('');

    // State thêm nhanh NCC mới
    const [showAddSupplier, setShowAddSupplier] = useState(false);
    const [newSupName, setNewSupName] = useState('');
    const [newSupPhone, setNewSupPhone] = useState('');
    const [newSupAddress, setNewSupAddress] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const res = await axiosClient.get('/admin/purchase-orders');
            setHistory(res.data);
        } catch (err) {
            console.error("Lỗi lấy lịch sử nhập:", err);
        }
    };

    const openCreateModal = async () => {
        try {
            const [supRes, ingRes] = await Promise.all([
                axiosClient.get('/admin/suppliers'),
                axiosClient.get('/inventory')
            ]);
            setSuppliers(supRes.data);
            setIngredients(ingRes.data);
            setCart([]);
            setSelectedSupplier('');
            setNote('');
            setSelectedIngId('');
            setInputQty('');
            setInputPrice('');
            setIsCreateOpen(true);
        } catch (err) {
            alert('Lỗi tải dữ liệu nguyên liệu hoặc nhà cung cấp');
        }
    };

    // Khi chọn nguyên liệu từ dropdown, tự điền giá vốn gợi ý
    const handleSelectIngredient = (e) => {
        const id = e.target.value;
        setSelectedIngId(id);
        const ing = ingredients.find(i => String(i.ingredient_id) === String(id));
        if (ing) {
            setInputPrice(ing.cost_price || '');
        } else {
            setInputPrice('');
        }
    };

    // Thêm nguyên liệu vào danh sách phiếu nhập
    const handleAddToCart = () => {
        if (!selectedIngId) return alert('Vui lòng chọn một nguyên liệu!');
        const qty = Number(inputQty);
        const price = Number(inputPrice);
        if (!qty || qty <= 0) return alert('Số lượng nhập phải lớn hơn 0!');
        if (isNaN(price) || price < 0) return alert('Đơn giá không hợp lệ!');

        const ing = ingredients.find(i => String(i.ingredient_id) === String(selectedIngId));
        if (!ing) return;

        const existingIdx = cart.findIndex(c => String(c.ingredient_id) === String(selectedIngId));
        if (existingIdx !== -1) {
            const updated = [...cart];
            updated[existingIdx].quantity += qty;
            updated[existingIdx].unit_price = price;
            setCart(updated);
        } else {
            setCart([...cart, {
                ingredient_id: ing.ingredient_id,
                name: ing.name,
                unit: ing.unit,
                quantity: qty,
                unit_price: price
            }]);
        }

        // Reset ô nhập dòng
        setSelectedIngId('');
        setInputQty('');
        setInputPrice('');
    };

    const handleRemoveFromCart = (ingId) => {
        setCart(cart.filter(c => c.ingredient_id !== ingId));
    };

    const handleQuickAddSupplier = async (e) => {
        e.preventDefault();
        if (!newSupName.trim()) return alert('Vui lòng nhập tên nhà cung cấp!');
        try {
            const res = await axiosClient.post('/admin/suppliers', {
                name: newSupName.trim(),
                phone: newSupPhone.trim(),
                address: newSupAddress.trim()
            });
            const created = res.data;
            setSuppliers([...suppliers, created]);
            setSelectedSupplier(created.supplier_id);
            setShowAddSupplier(false);
            setNewSupName('');
            setNewSupPhone('');
            setNewSupAddress('');
            alert(`Đã thêm nhà cung cấp: ${created.name}`);
        } catch (err) {
            alert('Lỗi khi thêm nhà cung cấp');
        }
    };

    const handleSubmitPurchaseOrder = async (e) => {
        e.preventDefault();
        if (cart.length === 0) return alert('Phiếu nhập chưa có nguyên liệu nào!');
        
        setIsSubmitting(true);
        try {
            const payload = {
                supplier_id: selectedSupplier ? Number(selectedSupplier) : null,
                note: note.trim() || 'Nhập kho nguyên liệu',
                items: cart.map(c => ({
                    ingredient_id: c.ingredient_id,
                    quantity: c.quantity,
                    unit_price: c.unit_price
                }))
            };

            const res = await axiosClient.post('/admin/purchase-orders', payload);
            alert(`Tạo phiếu nhập kho thành công!`);
            setIsCreateOpen(false);
            loadHistory();
        } catch (err) {
            alert('Lỗi: ' + (err.response?.data?.error || err.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleViewDetail = async (poId) => {
        try {
            const res = await axiosClient.get(`/admin/purchase-orders/${poId}`);
            setDetail(res.data);
            setIsDetailOpen(true);
        } catch (err) {
            alert('Lỗi lấy chi tiết phiếu nhập');
        }
    };

    // Hàm đọc số tiền thành chữ tiếng Việt chuẩn kế toán
    const docSoThanhChu = (so) => {
        if (!so || isNaN(so) || Number(so) === 0) return 'Không đồng';
        const ChuSo = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
        const Tien = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
        let num = Math.floor(Math.abs(Number(so)));
        let str = '';
        let i = 0;
        while (num > 0) {
            let block = num % 1000;
            if (block > 0) {
                let tram = Math.floor(block / 100);
                let chuc = Math.floor((block % 100) / 10);
                let donvi = block % 10;
                let bStr = '';
                if (tram > 0 || num >= 1000) bStr += ChuSo[tram] + ' trăm ';
                if (chuc === 0 && donvi > 0 && (tram > 0 || num >= 1000)) bStr += 'lẻ ';
                else if (chuc === 1) bStr += 'mười ';
                else if (chuc > 1) bStr += ChuSo[chuc] + ' mươi ';
                if (chuc > 1 && donvi === 1) bStr += 'mốt';
                else if (chuc > 0 && donvi === 5) bStr += 'lăm';
                else if (donvi > 0) bStr += ChuSo[donvi];
                str = bStr.trim() + ' ' + Tien[i] + ' ' + str;
            }
            num = Math.floor(num / 1000);
            i++;
        }
        str = str.trim();
        return (str.charAt(0).toUpperCase() + str.slice(1) + ' đồng chẵn.').replace(/\s+/g, ' ');
    };

    // Hàm in phiếu nhập kho chuẩn Mẫu số 01 - VT (Thông tư 133/2016/TT-BTC)
    const handlePrintOrder = (orderDetail) => {
        const printWindow = window.open('', '_blank', 'width=950,height=920');
        const createdDate = new Date(orderDetail.order.created_at);
        const day = String(createdDate.getDate()).padStart(2, '0');
        const month = String(createdDate.getMonth() + 1).padStart(2, '0');
        const year = createdDate.getFullYear();
        const dateStr = `Ngày ${day} tháng ${month} năm ${year}`;
        const poNumber = `NK${String(orderDetail.order.po_id).padStart(5, '0')}`;
        const supplierName = orderDetail.order.supplier_name || 'CÔNG TY TNHH THỰC PHẨM SẠCH';

        const itemsHtml = orderDetail.items.map((it, idx) => `
            <tr>
                <td style="text-align: center; border: 1px solid #000; padding: 6px 4px;">${idx + 1}</td>
                <td style="border: 1px solid #000; padding: 6px 8px; font-weight: 500;">${it.ingredient_name}</td>
                <td style="text-align: center; border: 1px solid #000; padding: 6px 4px; font-size: 13px;">NL${String(it.ingredient_id).padStart(3, '0')}</td>
                <td style="text-align: center; border: 1px solid #000; padding: 6px 4px;">${it.unit}</td>
                <td style="text-align: right; border: 1px solid #000; padding: 6px 8px;">${Number(it.quantity).toFixed(2)}</td>
                <td style="text-align: right; border: 1px solid #000; padding: 6px 8px;">${Number(it.quantity).toFixed(2)}</td>
                <td style="text-align: right; border: 1px solid #000; padding: 6px 8px;">${new Intl.NumberFormat('vi-VN').format(it.unit_price)}</td>
                <td style="text-align: right; border: 1px solid #000; padding: 6px 8px; font-weight: bold;">${new Intl.NumberFormat('vi-VN').format(it.quantity * it.unit_price)}</td>
            </tr>
        `).join('');

        const totalCostFormatted = new Intl.NumberFormat('vi-VN').format(orderDetail.order.total_cost);
        const totalWords = docSoThanhChu(orderDetail.order.total_cost);

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Phiếu Nhập Kho - ${poNumber}</title>
                <style>
                    @page { size: A4 portrait; margin: 15mm 15mm 15mm 15mm; }
                    body {
                        font-family: 'Times New Roman', Times, serif;
                        font-size: 14px;
                        color: #000;
                        line-height: 1.35;
                        margin: 0;
                        padding: 10px;
                    }
                    .top-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
                    .top-table td { vertical-align: top; }
                    .title-section { text-align: center; margin: 15px 0 10px 0; }
                    .main-title { font-size: 22px; font-weight: bold; margin-bottom: 4px; letter-spacing: 0.5px; }
                    .sub-date { font-style: italic; font-size: 14px; margin-bottom: 3px; }
                    .sub-no { font-weight: bold; font-size: 15px; }
                    .info-block { width: 100%; margin-bottom: 12px; font-size: 14px; line-height: 1.5; }
                    .info-block td { padding: 2px 0; }
                    .data-table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 10px;
                        margin-bottom: 12px;
                        font-size: 13.5px;
                    }
                    .data-table th, .data-table td {
                        border: 1px solid #000;
                    }
                    .data-table th {
                        font-weight: bold;
                        text-align: center;
                        padding: 6px 4px;
                        background: #fff;
                    }
                    .code-col { text-align: center; font-size: 12px; font-style: italic; background: #fff; padding: 3px !important; }
                    .footer-block { width: 100%; font-size: 14px; margin-top: 8px; line-height: 1.6; }
                    .signatures-table { width: 100%; margin-top: 15px; text-align: center; font-size: 14px; }
                    .signatures-table td { width: 25%; vertical-align: top; padding-bottom: 80px; }
                    .btn-print-wrapper { text-align: center; margin-bottom: 15px; }
                    @media print {
                        .btn-print-wrapper { display: none; }
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="btn-print-wrapper">
                    <button onclick="window.print()" style="padding: 10px 24px; font-size: 15px; font-weight: bold; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
                        🖨️ Nhấp vào đây để In Phiếu Nhập Kho
                    </button>
                </div>

                <!-- ĐẦU TRANG -->
                <table class="top-table">
                    <tr>
                        <td style="width: 58%;">
                            <div style="font-weight: bold; font-size: 13px; text-transform: uppercase;">CÔNG TY TNHH QUẢN LÝ NHÀ HÀNG PARADISE MANAGER</div>
                            <div style="font-size: 13px;">Số 235B đường Lê Văn Sỹ, Phường 1,</div>
                            <div style="font-size: 13px;">Quận Tân Bình, Thành phố Hồ Chí Minh, Việt Nam</div>
                            <div style="font-size: 13px;">Hotline: 1900 6868 | MST: 0315889966</div>
                        </td>
                        <td style="width: 42%; text-align: center;">
                            <div style="font-weight: bold; font-size: 14px;">Mẫu số: 01 - VT</div>
                            <div style="font-style: italic; font-size: 12px;">(Ban hành theo Thông tư số 133/2016/TT-BTC</div>
                            <div style="font-style: italic; font-size: 12px;">Ngày 26/08/2016 của Bộ Tài chính)</div>
                        </td>
                    </tr>
                </table>

                <!-- TIÊU ĐỀ PHIẾU -->
                <div class="title-section">
                    <div class="main-title">PHIẾU NHẬP KHO</div>
                    <div class="sub-date">${dateStr}</div>
                    <div style="display: flex; justify-content: center; gap: 40px; margin-top: 4px;">
                        <span class="sub-no">Số: ${poNumber}</span>
                        <span style="font-size: 14px;">Nợ: 156 &nbsp;&nbsp;&nbsp;&nbsp; Có: 331</span>
                    </div>
                </div>

                <!-- THÔNG TIN CHUNG -->
                <table class="info-block">
                    <tr>
                        <td colspan="2">- Họ và tên người giao: <b>${supplierName}</b></td>
                    </tr>
                    <tr>
                        <td colspan="2">- Theo hóa đơn số <b>${orderDetail.order.po_id}</b> ${dateStr} của <b>${supplierName}</b></td>
                    </tr>
                    <tr>
                        <td style="width: 40%;">- Nhập tại kho: <b>Kho NVL</b></td>
                        <td style="width: 60%;">Địa điểm: <b>235B Lê Văn Sỹ, P. 1, Q. Tân Bình, TP. HCM</b></td>
                    </tr>
                </table>

                <!-- BẢNG DANH MỤC VẬT TƯ -->
                <table class="data-table">
                    <thead>
                        <tr>
                            <th rowspan="2" style="width: 35px;">STT</th>
                            <th rowspan="2" style="min-width: 190px;">Tên, nhãn hiệu, quy cách, phẩm chất vật tư, dụng cụ sản phẩm, hàng hóa</th>
                            <th rowspan="2" style="width: 75px;">Mã số</th>
                            <th rowspan="2" style="width: 55px;">Đơn vị tính</th>
                            <th colspan="2" style="width: 140px;">Số lượng</th>
                            <th rowspan="2" style="width: 95px;">Đơn giá</th>
                            <th rowspan="2" style="width: 110px;">Thành tiền</th>
                        </tr>
                        <tr>
                            <th style="width: 70px;">Theo chứng từ</th>
                            <th style="width: 70px;">Thực nhập</th>
                        </tr>
                        <tr class="code-col">
                            <td>A</td>
                            <td>B</td>
                            <td>C</td>
                            <td>D</td>
                            <td>1</td>
                            <td>2</td>
                            <td>3</td>
                            <td>4</td>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                        <tr>
                            <td colspan="7" style="text-align: center; font-weight: bold; padding: 7px;">Cộng</td>
                            <td style="text-align: right; font-weight: bold; padding: 7px;">${totalCostFormatted}</td>
                        </tr>
                    </tbody>
                </table>

                <!-- TỔNG TIỀN BẰNG CHỮ -->
                <div class="footer-block">
                    <div>- Tổng số tiền (Viết bằng chữ): <i><b>${totalWords}</b></i></div>
                    <div>- Số chứng từ gốc kèm theo: <i>01 bản hóa đơn GTGT / biên bản giao nhận hàng hóa.</i></div>
                </div>

                <!-- NGÀY VÀ CHỮ KÝ 4 BÊN -->
                <div style="text-align: right; font-style: italic; margin-top: 15px; margin-right: 25px; font-size: 14px;">
                    ${dateStr}
                </div>

                <table class="signatures-table">
                    <tr>
                        <td>
                            <b>Người lập phiếu</b><br>
                            <span style="font-size: 12.5px; font-style: italic;">(Ký, họ tên)</span>
                        </td>
                        <td>
                            <b>Người giao hàng</b><br>
                            <span style="font-size: 12.5px; font-style: italic;">(Ký, họ tên)</span>
                        </td>
                        <td>
                            <b>Thủ kho</b><br>
                            <span style="font-size: 12.5px; font-style: italic;">(Ký, họ tên)</span>
                        </td>
                        <td>
                            <b>Kế toán trưởng</b><br>
                            <span style="font-size: 12px; font-style: italic;">(Hoặc bộ phận có nhu cầu nhập)</span><br>
                            <span style="font-size: 12.5px; font-style: italic;">(Ký, họ tên)</span>
                        </td>
                    </tr>
                </table>

                <script>
                    window.onload = function() {
                        setTimeout(function() {
                            window.print();
                        }, 500);
                    }
                </script>
            </body>
            </html>
        `;
        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    const formatMoney = (amount) => new Intl.NumberFormat('vi-VN').format(amount) + 'đ';

    const cartTotal = cart.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

    return (
        <div className="max-w-[1400px] mx-auto pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-0">
                        <Package size={21} className="text-orange-500" /> Lịch sử nhập kho
                    </h1>
                    <p className="text-xs text-slate-500 mt-1 mb-0">
                        Quản lý và lập phiếu nhập kho nguyên liệu
                    </p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap w-fit"
                >
                    <PlusCircle size={16} /> Tạo phiếu nhập kho mới
                </button>
            </div>

            {/* Bảng lịch sử */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                {history.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                        <Package size={36} className="mx-auto mb-2 opacity-40" />
                        <p className="text-xs font-medium mb-0">Chưa có phiếu nhập kho nào</p>
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                        <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-200">
                            <th className="py-3 px-4 font-semibold">Mã phiếu</th>
                            <th className="py-3 px-4 font-semibold">Ngày nhập</th>
                            <th className="py-3 px-4 font-semibold">Người lập phiếu</th>
                            <th className="py-3 px-4 font-semibold">Nhà cung cấp</th>
                            <th className="py-3 px-4 font-semibold">Ghi chú</th>
                            <th className="py-3 px-4 font-semibold text-right">Tổng tiền</th>
                            <th className="py-3 px-4 font-semibold text-center">Thao tác</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {history.map(po => (
                            <tr key={po.po_id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3 px-4 font-bold text-slate-800">#PO-{String(po.po_id).padStart(4, '0')}</td>
                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                    {new Date(po.created_at).toLocaleString('vi-VN')}
                                </td>
                                <td className="py-3 px-4 font-semibold text-blue-600">{po.user_name}</td>
                                <td className="py-3 px-4 text-slate-600">{po.supplier_name || 'Mua tự do'}</td>
                                <td className="py-3 px-4 text-slate-400 text-xs">{po.note || '-'}</td>
                                <td className="py-3 px-4 text-right font-bold text-emerald-600 whitespace-nowrap">
                                    {formatMoney(po.total_cost)}
                                </td>
                                <td className="py-3 px-4 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                        <button
                                            onClick={() => handleViewDetail(po.po_id)}
                                            title="Xem chi tiết phiếu nhập"
                                            className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                        >
                                            <Eye size={13} /> Xem
                                        </button>
                                        <button
                                            onClick={async () => {
                                                try {
                                                    const res = await axiosClient.get(`/admin/purchase-orders/${po.po_id}`);
                                                    handlePrintOrder(res.data);
                                                } catch (e) { alert('Lỗi tải phiếu in'); }
                                            }}
                                            title="In phiếu nhập kho"
                                            className="bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                        >
                                            <Printer size={13} /> In
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* MODAL 1: TẠO MỚI PHIẾU NHẬP KHO */}
            {isCreateOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0 flex items-center gap-2">
                                <PlusCircle size={18} className="text-orange-500" /> Lập phiếu nhập kho nguyên liệu
                            </h3>
                            <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>

                        <form onSubmit={handleSubmitPurchaseOrder} className="p-6 space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <div className="flex justify-between items-center mb-1.5">
                                        <label className="text-xs font-semibold text-slate-600 mb-0">Nhà cung cấp</label>
                                        <button type="button" onClick={() => setShowAddSupplier(!showAddSupplier)} className="text-blue-600 text-xs font-semibold hover:underline">
                                            {showAddSupplier ? 'Đóng' : '+ Thêm NCC mới'}
                                        </button>
                                    </div>
                                    <select
                                        value={selectedSupplier}
                                        onChange={(e) => setSelectedSupplier(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    >
                                        <option value="">-- Mua tự do / Không chọn NCC --</option>
                                        {suppliers.map(s => (
                                            <option key={s.supplier_id} value={s.supplier_id}>{s.name} {s.phone ? `(${s.phone})` : ''}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Ghi chú nhập hàng</label>
                                    <input
                                        type="text"
                                        placeholder="VD: Nhập bổ sung cuối tuần..."
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                    />
                                </div>
                            </div>

                            {showAddSupplier && (
                                <div className="bg-slate-50 border border-dashed border-blue-300 rounded-lg p-3.5 space-y-2.5">
                                    <h4 className="text-xs font-bold text-slate-700 mb-0">Thêm nhà cung cấp mới</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                        <input type="text" placeholder="Tên nhà cung cấp *" value={newSupName} onChange={e => setNewSupName(e.target.value)} className="sm:col-span-1 px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white" />
                                        <input type="text" placeholder="Số ĐT" value={newSupPhone} onChange={e => setNewSupPhone(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white" />
                                        <input type="text" placeholder="Địa chỉ" value={newSupAddress} onChange={e => setNewSupAddress(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white" />
                                        <button type="button" onClick={handleQuickAddSupplier} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold">Lưu NCC</button>
                                    </div>
                                </div>
                            )}

                            <div className="bg-orange-50/60 border border-orange-200 rounded-lg p-4 space-y-3">
                                <label className="block text-xs font-bold text-orange-900 mb-0">Thêm nguyên liệu vào phiếu nhập</label>
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                    <div className="sm:col-span-5">
                                        <span className="block text-[11px] font-medium text-slate-500 mb-1">Nguyên liệu</span>
                                        <select
                                            value={selectedIngId}
                                            onChange={handleSelectIngredient}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                        >
                                            <option value="">-- Chọn nguyên liệu --</option>
                                            {ingredients.map(i => (
                                                <option key={i.ingredient_id} value={i.ingredient_id}>
                                                    {i.name} (Tồn: {Number(i.stock_quantity).toLocaleString()} {i.unit})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <span className="block text-[11px] font-medium text-slate-500 mb-1">Số lượng</span>
                                        <input
                                            type="number"
                                            step="any"
                                            min="0.01"
                                            placeholder="SL"
                                            value={inputQty}
                                            onChange={e => setInputQty(e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                        />
                                    </div>
                                    <div className="sm:col-span-3">
                                        <span className="block text-[11px] font-medium text-slate-500 mb-1">Đơn giá (VNĐ)</span>
                                        <input
                                            type="number"
                                            step="1000"
                                            min="0"
                                            placeholder="Đơn giá"
                                            value={inputPrice}
                                            onChange={e => setInputPrice(e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <button
                                            type="button"
                                            onClick={handleAddToCart}
                                            className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                                        >
                                            <Plus size={14} /> Thêm
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-xs font-bold text-slate-700 mb-2">
                                    Chi tiết phiếu nhập ({cart.length} dòng)
                                </div>
                                {cart.length === 0 ? (
                                    <div className="text-center py-6 bg-slate-50 rounded-lg text-slate-400 text-xs border border-slate-100">
                                        Chưa có nguyên liệu nào trong phiếu nhập
                                    </div>
                                ) : (
                                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                                        <table className="w-full text-sm border-collapse">
                                            <thead>
                                            <tr className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                                                <th className="py-2 px-3 text-left font-semibold">Tên nguyên liệu</th>
                                                <th className="py-2 px-3 text-center font-semibold">Số lượng</th>
                                                <th className="py-2 px-3 text-right font-semibold">Đơn giá</th>
                                                <th className="py-2 px-3 text-right font-semibold">Thành tiền</th>
                                                <th className="py-2 px-3 text-center font-semibold">Xóa</th>
                                            </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                            {cart.map(item => (
                                                <tr key={item.ingredient_id}>
                                                    <td className="py-2 px-3 font-semibold text-slate-800">{item.name}</td>
                                                    <td className="py-2 px-3 text-center">{Number(item.quantity).toLocaleString()} {item.unit}</td>
                                                    <td className="py-2 px-3 text-right">{formatMoney(item.unit_price)}</td>
                                                    <td className="py-2 px-3 text-right font-bold text-emerald-600">{formatMoney(item.quantity * item.unit_price)}</td>
                                                    <td className="py-2 px-3 text-center">
                                                        <button type="button" onClick={() => handleRemoveFromCart(item.ingredient_id)} className="text-rose-500 hover:text-rose-700 p-1">
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            </tbody>
                                            <tfoot>
                                            <tr className="bg-slate-50 border-t border-slate-200">
                                                <td colSpan="3" className="py-2.5 px-3 text-right font-bold text-slate-700 text-xs">TỔNG CỘNG:</td>
                                                <td className="py-2.5 px-3 text-right font-bold text-base text-orange-600">{formatMoney(cartTotal)}</td>
                                                <td></td>
                                            </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || cart.length === 0}
                                    className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-lg transition-colors"
                                >
                                    {isSubmitting ? 'Đang lưu...' : 'Xác nhận nhập kho'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: CHI TIẾT PHIẾU NHẬP & IN ẤN */}
            {isDetailOpen && detail && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800 mb-0 flex items-center gap-2">
                                <Package size={18} className="text-orange-500" /> Chi tiết phiếu nhập #PO-{String(detail.order.po_id).padStart(4, '0')}
                            </h3>
                            <button onClick={() => setIsDetailOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
                        </div>

                        <div className="p-6 space-y-5">
                            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                                <div><span className="text-slate-500">Ngày lập:</span> <b>{new Date(detail.order.created_at).toLocaleString('vi-VN')}</b></div>
                                <div><span className="text-slate-500">Người lập:</span> <b className="text-blue-600">{detail.order.user_name}</b></div>
                                <div><span className="text-slate-500">Nhà cung cấp:</span> <b>{detail.order.supplier_name || 'Mua tự do'}</b></div>
                                <div><span className="text-slate-500">Ghi chú:</span> <b>{detail.order.note || '-'}</b></div>
                            </div>

                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                                <table className="w-full text-sm border-collapse">
                                    <thead>
                                    <tr className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                                        <th className="py-2.5 px-3 text-left font-semibold">Tên nguyên liệu</th>
                                        <th className="py-2.5 px-3 text-center font-semibold">Số lượng</th>
                                        <th className="py-2.5 px-3 text-right font-semibold">Đơn giá</th>
                                        <th className="py-2.5 px-3 text-right font-semibold">Thành tiền</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                    {detail.items.map(item => (
                                        <tr key={item.po_item_id}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-800">{item.ingredient_name}</td>
                                            <td className="py-2.5 px-3 text-center">{Number(item.quantity).toLocaleString()} {item.unit}</td>
                                            <td className="py-2.5 px-3 text-right">{formatMoney(item.unit_price)}</td>
                                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{formatMoney(item.quantity * item.unit_price)}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                    <tfoot>
                                    <tr className="bg-slate-50 border-t border-slate-200">
                                        <td colSpan="3" className="py-3 px-3 text-right font-bold text-slate-700 text-xs">TỔNG CỘNG:</td>
                                        <td className="py-3 px-3 text-right font-bold text-base text-orange-600">{formatMoney(detail.order.total_cost)}</td>
                                    </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                                <button
                                    onClick={() => handlePrintOrder(detail)}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                    <Printer size={15} /> In phiếu nhập kho
                                </button>
                                <button
                                    onClick={() => setIsDetailOpen(false)}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
