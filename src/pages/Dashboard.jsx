import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

// ---------- Hàm định dạng ----------
const formatMoney = (amount) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

// 1.250.000 -> "1,3tr", 85.000 -> "85k"
const short = (n) => {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',').replace(',0', '')}tr`;
    if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
    return String(n);
};

// "2026-11-07" -> "07/11"
const fmtDay = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

// ---------- Biểu đồ cột doanh thu theo ngày (không cần cài thư viện) ----------
function RevenueChart({ data }) {
    const max = Math.max(...data.map((d) => d.revenue), 1);
    const step = data.length > 14 ? Math.ceil(data.length / 10) : 1; // thưa nhãn khi nhiều ngày
    const showValue = data.length <= 14;

    return (
        <div className="d-flex align-items-end gap-1" style={{ height: 230 }}>
            {data.map((d, i) => (
                <div
                    key={d.date}
                    className="flex-fill d-flex flex-column justify-content-end align-items-center h-100"
                    style={{ minWidth: 0 }}
                    title={`${fmtDay(d.date)}: ${formatMoney(d.revenue)} (${d.orders} đơn)`}
                >
                    <small className="text-muted" style={{ fontSize: '.65rem', minHeight: 14 }}>
                        {showValue && d.revenue > 0 ? short(d.revenue) : ''}
                    </small>
                    <div
                        className="w-100 rounded-top"
                        style={{
                            height: `${(d.revenue / max) * 78}%`,
                            minHeight: d.revenue > 0 ? 4 : 2,
                            background: d.revenue > 0 ? '#2563eb' : '#e5e7eb',
                        }}
                    />
                    <small className="text-muted" style={{ fontSize: '.65rem', minHeight: 16, whiteSpace: 'nowrap' }}>
                        {i % step === 0 ? fmtDay(d.date) : ''}
                    </small>
                </div>
            ))}
        </div>
    );
}

export default function Dashboard() {
    // Số liệu thống kê chung
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalOrders: 0,
        totalCustomers: 0,
        cookingItems: 0,
        recentOrders: [],
    });

    // Biểu đồ
    const [days, setDays] = useState(7);
    const [charts, setCharts] = useState(null);
    const [chartError, setChartError] = useState(false);

    // Xuất báo cáo
    const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
    const [reportYear, setReportYear] = useState(new Date().getFullYear());
    const [isExporting, setIsExporting] = useState(false);

    // Thống kê sản lượng món ăn
    const [dishSales, setDishSales] = useState(null);
    const [dishSalesLoading, setDishSalesLoading] = useState(false);
    const [dishPreset, setDishPreset] = useState('today');
    const [customDate, setCustomDate] = useState('');
    const [dishSearch, setDishSearch] = useState('');
    const [dishCategory, setDishCategory] = useState('Tất cả');
    const [dishFilterType, setDishFilterType] = useState('all'); // 'all' | 'sold' | 'unsold'

    useEffect(() => {
        axiosClient.get('/admin/dashboard/stats')
            .then((res) => setStats(res.data))
            .catch((err) => console.error('Lỗi lấy dashboard:', err));
    }, []);

    // Load sản lượng món bán
    const fetchDishSales = () => {
        setDishSalesLoading(true);
        let url = `/admin/dashboard/item-sales?preset=${dishPreset}`;
        if (dishPreset === 'custom' && customDate) {
            url = `/admin/dashboard/item-sales?date=${customDate}`;
        }
        axiosClient.get(url)
            .then((res) => setDishSales(res.data))
            .catch((err) => console.error('Lỗi lấy sản lượng món:', err))
            .finally(() => setDishSalesLoading(false));
    };

    useEffect(() => {
        fetchDishSales();
    }, [dishPreset, customDate]);

    const handleExportDishSalesCSV = () => {
        if (!dishSales || !dishSales.items) return;
        const totalRev = dishSales.totalRevenueFromDishes || 1;
        const filteredList = (dishSales.items || []).filter(item => {
            const matchSearch = item.item_name.toLowerCase().includes(dishSearch.toLowerCase());
            const matchCat = dishCategory === 'Tất cả' || item.category_name === dishCategory;
            const matchStatus = dishFilterType === 'all' 
                ? true 
                : dishFilterType === 'sold' 
                    ? item.quantity_sold > 0 
                    : item.quantity_sold === 0;
            return matchSearch && matchCat && matchStatus;
        });

        const headers = ['STT', 'Tên món ăn', 'Danh mục', 'Đơn giá (VNĐ)', 'Số lượng đã bán (phần)', 'Doanh thu (VNĐ)', 'Tỷ lệ đóng góp'];
        const rows = filteredList.map((d, i) => [
            i + 1,
            `"${d.item_name.replace(/"/g, '""')}"`,
            `"${d.category_name}"`,
            d.price,
            d.quantity_sold,
            d.total_revenue,
            `"${((d.total_revenue / totalRev) * 100).toFixed(1)}%"`
        ]);
        const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `SanLuongMon_${dishSales.startDate}_${dishSales.endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    useEffect(() => {
        setChartError(false);
        axiosClient.get(`/admin/dashboard/charts?days=${days}`)
            .then((res) => setCharts(res.data))
            .catch((err) => {
                console.error('Lỗi lấy biểu đồ:', err);
                setChartError(true);
            });
    }, [days]);

    const handleExportExcel = async () => {
        setIsExporting(true);
        try {
            const response = await axiosClient.get(
                `/admin/reports/monthly?month=${reportMonth}&year=${reportYear}`,
                { responseType: 'blob' }
            );
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `BaoCao_Thang_${reportMonth}_${reportYear}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            alert('Lỗi tải báo cáo: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsExporting(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'paid': return <span className="badge bg-success">Đã TT</span>;
            case 'pending': return <span className="badge bg-warning text-dark">Chờ TT</span>;
            case 'preparing': return <span className="badge bg-info text-dark">Đang nấu</span>;
            case 'completed': return <span className="badge bg-primary">Hoàn thành</span>;
            case 'cancelled': return <span className="badge bg-danger">Đã hủy</span>;
            default: return <span className="badge bg-secondary">{status}</span>;
        }
    };

    // Cơ cấu thanh toán
    const methodTotal = (name) => charts?.byMethod.find((m) => m.method === name)?.total || 0;
    const cash = methodTotal('cash');
    const vietqr = methodTotal('vietqr');
    const payTotal = cash + vietqr;
    const cashPct = payTotal ? Math.round((cash / payTotal) * 100) : 0;
    const maxQty = Math.max(...(charts?.topItems.map((t) => t.quantity) || [1]), 1);

    return (
        <div>
            {/* HEADER: Tiêu đề + Nút xuất Excel */}
            <div className="d-flex justify-content-between align-items-center mt-2 mb-4 flex-wrap gap-2">
                <h1 className="mb-0">Tổng quan hệ thống</h1>

                <div className="d-flex align-items-center gap-2">
                    <select className="form-select" style={{ width: 'auto' }} value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))}>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>Tháng {m}</option>
                        ))}
                    </select>
                    <select className="form-select" style={{ width: 'auto' }} value={reportYear} onChange={(e) => setReportYear(Number(e.target.value))}>
                        {[2024, 2025, 2026, 2027].map((y) => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                    <button className="btn btn-success fw-bold d-flex align-items-center gap-2" onClick={handleExportExcel} disabled={isExporting}>
                        {isExporting ? (
                            <>
                                <span className="spinner-border spinner-border-sm"></span>
                                Đang xuất...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-file-earmark-excel"></i>
                                Xuất Excel
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* 4 THẺ THỐNG KÊ */}
            <div className="row g-3 mb-4">
                <div className="col-md-3">
                    <div className="card bg-primary text-white h-100">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <div className="small text-white-50 mb-1">Tổng doanh thu</div>
                                    <h4 className="mb-0 fw-bold">{formatMoney(stats.totalRevenue)}</h4>
                                </div>
                                <i className="bi bi-cash-coin fs-1 opacity-50"></i>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card bg-warning text-white h-100">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <div className="small text-white-50 mb-1">Tổng đơn hàng</div>
                                    <h4 className="mb-0 fw-bold">{stats.totalOrders}</h4>
                                </div>
                                <i className="bi bi-receipt fs-1 opacity-50"></i>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card bg-success text-white h-100">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <div className="small text-white-50 mb-1">Khách hàng</div>
                                    <h4 className="mb-0 fw-bold">{stats.totalCustomers}</h4>
                                </div>
                                <i className="bi bi-people fs-1 opacity-50"></i>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card bg-danger text-white h-100">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <div className="small text-white-50 mb-1">Món đang nấu</div>
                                    <h4 className="mb-0 fw-bold">{stats.cookingItems}</h4>
                                </div>
                                <i className="bi bi-fire fs-1 opacity-50"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* BIỂU ĐỒ DOANH THU + TOP MÓN */}
            <div className="row g-3 mb-4">
                <div className="col-lg-8">
                    <div className="card h-100">
                        <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <span><i className="bi bi-bar-chart-line me-1"></i> Doanh thu theo ngày</span>
                            <div className="btn-group btn-group-sm">
                                {[7, 30, 90].map((d) => (
                                    <button key={d} className={`btn ${days === d ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setDays(d)}>
                                        {d} ngày
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="card-body">
                            {chartError ? (
                                <div className="text-center text-muted py-5">Không tải được dữ liệu biểu đồ</div>
                            ) : !charts ? (
                                <div className="text-center text-muted py-5">
                                    <span className="spinner-border spinner-border-sm me-2"></span>Đang tải...
                                </div>
                            ) : (
                                <>
                                    <div className="d-flex gap-4 mb-3 flex-wrap">
                                        <div>
                                            <div className="small text-muted">Hôm nay</div>
                                            <div className="fw-bold fs-5 text-primary">{formatMoney(charts.todayRevenue)}</div>
                                        </div>
                                        <div>
                                            <div className="small text-muted">{days} ngày qua</div>
                                            <div className="fw-bold fs-5">{formatMoney(charts.periodRevenue)}</div>
                                        </div>
                                    </div>
                                    <RevenueChart data={charts.revenueByDay} />

                                    <div className="mt-4">
                                        <div className="small text-muted mb-1">Hình thức thanh toán ({days} ngày qua)</div>
                                        {payTotal === 0 ? (
                                            <div className="small text-muted">Chưa có giao dịch</div>
                                        ) : (
                                            <>
                                                <div className="progress" style={{ height: 22 }}>
                                                    <div className="progress-bar bg-success" style={{ width: `${cashPct}%` }}>
                                                        {cashPct >= 12 ? `Tiền mặt ${cashPct}%` : ''}
                                                    </div>
                                                    <div className="progress-bar bg-info text-dark" style={{ width: `${100 - cashPct}%` }}>
                                                        {100 - cashPct >= 12 ? `VietQR ${100 - cashPct}%` : ''}
                                                    </div>
                                                </div>
                                                <div className="d-flex justify-content-between small text-muted mt-1">
                                                    <span>Tiền mặt: {formatMoney(cash)}</span>
                                                    <span>VietQR: {formatMoney(vietqr)}</span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="card h-100">
                        <div className="card-header">
                            <i className="bi bi-trophy me-1"></i> Món bán chạy ({days} ngày qua)
                        </div>
                        <div className="card-body">
                            {!charts || charts.topItems.length === 0 ? (
                                <div className="text-center text-muted py-5">Chưa có dữ liệu bán hàng</div>
                            ) : (
                                charts.topItems.map((t, i) => (
                                    <div key={t.name} className="mb-3">
                                        <div className="d-flex justify-content-between small">
                                            <span className="fw-semibold text-truncate me-2">{i + 1}. {t.name}</span>
                                            <span className="text-muted text-nowrap">{t.quantity} phần</span>
                                        </div>
                                        <div className="progress" style={{ height: 8 }}>
                                            <div className="progress-bar bg-warning" style={{ width: `${(t.quantity / maxQty) * 100}%` }}></div>
                                        </div>
                                        <div className="small text-muted">{formatMoney(t.revenue)}</div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ================= BÁO CÁO CHI TIẾT SẢN LƯỢNG MÓN BÁN ================= */}
            <div className="card shadow-sm border-0 mb-4 rounded-3 overflow-hidden">
                <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        <h5 className="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
                            <i className="bi bi-clipboard2-data-fill text-primary"></i>
                            Báo cáo Sản lượng Món ăn Đã bán
                        </h5>
                        <small className="text-muted">
                            Khoảng thời gian: <span className="fw-semibold text-primary">{dishSales?.startDate}</span> đến <span className="fw-semibold text-primary">{dishSales?.endDate}</span>
                        </small>
                    </div>

                    <div className="d-flex align-items-center gap-2 flex-wrap">
                        {/* Nút lọc nhanh theo mốc thời gian */}
                        <div className="btn-group btn-group-sm" role="group">
                            <button
                                type="button"
                                className={`btn ${dishPreset === 'today' ? 'btn-primary' : 'btn-outline-secondary'}`}
                                onClick={() => { setDishPreset('today'); setCustomDate(''); }}
                            >
                                Hôm nay
                            </button>
                            <button
                                type="button"
                                className={`btn ${dishPreset === 'yesterday' ? 'btn-primary' : 'btn-outline-secondary'}`}
                                onClick={() => { setDishPreset('yesterday'); setCustomDate(''); }}
                            >
                                Hôm qua
                            </button>
                            <button
                                type="button"
                                className={`btn ${dishPreset === '7days' ? 'btn-primary' : 'btn-outline-secondary'}`}
                                onClick={() => { setDishPreset('7days'); setCustomDate(''); }}
                            >
                                7 ngày qua
                            </button>
                            <button
                                type="button"
                                className={`btn ${dishPreset === '30days' ? 'btn-primary' : 'btn-outline-secondary'}`}
                                onClick={() => { setDishPreset('30days'); setCustomDate(''); }}
                            >
                                30 ngày qua
                            </button>
                            <button
                                type="button"
                                className={`btn ${dishPreset === 'all' ? 'btn-primary' : 'btn-outline-secondary'}`}
                                onClick={() => { setDishPreset('all'); setCustomDate(''); }}
                            >
                                Tất cả
                            </button>
                        </div>

                        {/* Chọn ngày cụ thể */}
                        <div className="d-flex align-items-center gap-1">
                            <input
                                type="date"
                                className="form-control form-control-sm"
                                style={{ width: 'auto' }}
                                value={customDate}
                                onChange={(e) => {
                                    setCustomDate(e.target.value);
                                    setDishPreset('custom');
                                }}
                                title="Chọn ngày cụ thể"
                            />
                        </div>

                        {/* Nút Xuất CSV */}
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-success fw-bold d-flex align-items-center gap-1"
                            onClick={handleExportDishSalesCSV}
                            disabled={!dishSales || dishSales.items?.length === 0}
                            title="Tải bảng sản lượng món ra file Excel/CSV"
                        >
                            <i className="bi bi-file-earmark-spreadsheet"></i>
                            Xuất danh sách món
                        </button>
                    </div>
                </div>

                <div className="card-body p-3 bg-light bg-opacity-50">
                    {/* 4 Thẻ chỉ số tổng kết nhanh */}
                    <div className="row g-2 mb-3">
                        <div className="col-6 col-md-3">
                            <div className="bg-white border rounded-3 p-3 shadow-xs">
                                <span className="small text-muted d-block mb-1">Tổng phần đã bán</span>
                                <div className="fs-4 fw-bold text-primary">
                                    {dishSalesLoading ? '...' : (dishSales?.totalDishesSold || 0).toLocaleString()} <span className="fs-6 text-muted fw-normal">phần</span>
                                </div>
                            </div>
                        </div>
                        <div className="col-6 col-md-3">
                            <div className="bg-white border rounded-3 p-3 shadow-xs">
                                <span className="small text-muted d-block mb-1">Doanh thu từ món</span>
                                <div className="fs-4 fw-bold text-success">
                                    {dishSalesLoading ? '...' : formatMoney(dishSales?.totalRevenueFromDishes || 0)}
                                </div>
                            </div>
                        </div>
                        <div className="col-6 col-md-3">
                            <div className="bg-white border rounded-3 p-3 shadow-xs">
                                <span className="small text-muted d-block mb-1">Món phát sinh đơn</span>
                                <div className="fs-4 fw-bold text-purple-700" style={{ color: '#6f42c1' }}>
                                    {dishSalesLoading ? '...' : `${dishSales?.distinctDishesSold || 0} / ${dishSales?.items?.length || 0}`} <span className="fs-6 text-muted fw-normal">món</span>
                                </div>
                            </div>
                        </div>
                        <div className="col-6 col-md-3">
                            <div className="bg-white border rounded-3 p-3 shadow-xs">
                                <span className="small text-muted d-block mb-1">Món chưa bán được</span>
                                <div className="fs-4 fw-bold text-danger">
                                    {dishSalesLoading ? '...' : (dishSales?.unsoldDishesCount || 0)} <span className="fs-6 text-muted fw-normal">món ế</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Thanh công cụ tìm kiếm và lọc danh mục */}
                    <div className="bg-white border rounded-3 p-2.5 mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-2 flex-wrap flex-grow-1">
                            {/* Ô tìm kiếm */}
                            <div className="input-group input-group-sm" style={{ maxWidth: 260 }}>
                                <span className="input-group-text bg-light border-end-0"><i className="bi bi-search"></i></span>
                                <input
                                    type="text"
                                    className="form-control border-start-0 ps-0"
                                    placeholder="Tìm tên món ăn..."
                                    value={dishSearch}
                                    onChange={(e) => setDishSearch(e.target.value)}
                                />
                            </div>

                            {/* Lọc theo danh mục */}
                            <select
                                className="form-select form-select-sm"
                                style={{ width: 'auto' }}
                                value={dishCategory}
                                onChange={(e) => setDishCategory(e.target.value)}
                            >
                                {['Tất cả', ...new Set((dishSales?.items || []).map(i => i.category_name).filter(Boolean))].map(cat => (
                                    <option key={cat} value={cat}>Danh mục: {cat}</option>
                                ))}
                            </select>

                            {/* Lọc trạng thái món */}
                            <div className="btn-group btn-group-sm">
                                <button
                                    type="button"
                                    className={`btn ${dishFilterType === 'all' ? 'btn-dark' : 'btn-outline-secondary'}`}
                                    onClick={() => setDishFilterType('all')}
                                >
                                    Tất cả ({dishSales?.items?.length || 0})
                                </button>
                                <button
                                    type="button"
                                    className={`btn ${dishFilterType === 'sold' ? 'btn-success' : 'btn-outline-secondary'}`}
                                    onClick={() => setDishFilterType('sold')}
                                >
                                    Đã bán ({dishSales?.distinctDishesSold || 0})
                                </button>
                                <button
                                    type="button"
                                    className={`btn ${dishFilterType === 'unsold' ? 'btn-danger' : 'btn-outline-secondary'}`}
                                    onClick={() => setDishFilterType('unsold')}
                                >
                                    Chưa bán ({dishSales?.unsoldDishesCount || 0})
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* BẢNG DANH SÁCH CHI TIẾT SẢN LƯỢNG TỪNG MÓN */}
                    <div className="bg-white border rounded-3 overflow-hidden shadow-xs">
                        {dishSalesLoading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary spinner-border-sm me-2" role="status"></div>
                                <span className="text-muted">Đang tải sản lượng món ăn...</span>
                            </div>
                        ) : (
                            (() => {
                                const totalRevenueAll = dishSales?.totalRevenueFromDishes || 1;
                                const maxSoldQty = Math.max(...(dishSales?.items || []).map(i => i.quantity_sold), 1);
                                const list = (dishSales?.items || []).filter(item => {
                                    const matchSearch = item.item_name.toLowerCase().includes(dishSearch.toLowerCase());
                                    const matchCat = dishCategory === 'Tất cả' || item.category_name === dishCategory;
                                    const matchStatus = dishFilterType === 'all' 
                                        ? true 
                                        : dishFilterType === 'sold' 
                                            ? item.quantity_sold > 0 
                                            : item.quantity_sold === 0;
                                    return matchSearch && matchCat && matchStatus;
                                });

                                if (list.length === 0) {
                                    return (
                                        <div className="text-center py-5 text-muted">
                                            <i className="bi bi-inbox fs-2 d-block mb-1 text-secondary opacity-50"></i>
                                            Không tìm thấy món ăn nào phù hợp với bộ lọc
                                        </div>
                                    );
                                }

                                return (
                                    <div className="table-responsive" style={{ maxHeight: 420 }}>
                                        <table className="table table-hover align-middle mb-0">
                                            <thead className="table-light sticky-top" style={{ zIndex: 1 }}>
                                                <tr>
                                                    <th style={{ width: 50 }} className="text-center">#</th>
                                                    <th>Tên món ăn</th>
                                                    <th>Danh mục</th>
                                                    <th className="text-end">Đơn giá</th>
                                                    <th style={{ width: 220 }}>Đã bán (phần)</th>
                                                    <th className="text-end">Doanh thu món</th>
                                                    <th style={{ width: 130 }} className="text-center">Đóng góp</th>
                                                    <th style={{ width: 120 }} className="text-center">Trạng thái</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {list.map((item, index) => {
                                                    const pct = totalRevenueAll > 0 ? ((item.total_revenue / totalRevenueAll) * 100).toFixed(1) : 0;
                                                    const barWidth = maxSoldQty > 0 ? Math.round((item.quantity_sold / maxSoldQty) * 100) : 0;
                                                    const isTop = item.quantity_sold > 0 && index < 3;

                                                    return (
                                                        <tr key={item.item_id}>
                                                            <td className="text-center text-muted fw-bold">{index + 1}</td>
                                                            <td>
                                                                <span className="fw-bold text-dark">{item.item_name}</span>
                                                            </td>
                                                            <td>
                                                                <span className="badge bg-secondary-subtle text-secondary-emphasis border px-2 py-1">
                                                                    {item.category_name}
                                                                </span>
                                                            </td>
                                                            <td className="text-end font-monospace">
                                                                {formatMoney(item.price)}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <span className="fw-bold fs-6 text-dark" style={{ minWidth: 45 }}>
                                                                        {item.quantity_sold}
                                                                    </span>
                                                                    <div className="progress flex-grow-1" style={{ height: 6 }}>
                                                                        <div
                                                                            className={`progress-bar ${item.quantity_sold > 0 ? (isTop ? 'bg-primary' : 'bg-info') : 'bg-transparent'}`}
                                                                            style={{ width: `${barWidth}%` }}
                                                                        ></div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="text-end fw-bold text-success font-monospace">
                                                                {formatMoney(item.total_revenue)}
                                                            </td>
                                                            <td className="text-center small text-muted">
                                                                {pct}%
                                                            </td>
                                                            <td className="text-center">
                                                                {item.quantity_sold > 0 ? (
                                                                    isTop ? (
                                                                        <span className="badge bg-warning text-dark border border-warning">
                                                                            🔥 Bán chạy
                                                                        </span>
                                                                    ) : (
                                                                        <span className="badge bg-success-subtle text-success border border-success-subtle">
                                                                            ✓ Đang bán
                                                                        </span>
                                                                    )
                                                                ) : (
                                                                    <span className="badge bg-light text-muted border">
                                                                        Chưa có đơn
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                );
                            })()
                        )}
                    </div>
                </div>
            </div>

            {/* BẢNG 10 ĐƠN HÀNG GẦN NHẤT */}
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="bi bi-table me-1"></i> 10 đơn hàng gần nhất</span>
                    <span className="badge bg-secondary">{stats.recentOrders.length} đơn</span>
                </div>
                <div className="card-body p-0">
                    {stats.recentOrders.length === 0 ? (
                        <div className="text-center py-5 text-muted">
                            <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50"></i>
                            Chưa có đơn hàng nào
                        </div>
                    ) : (
                        <table className="table table-striped table-hover mb-0">
                            <thead>
                            <tr>
                                <th>Mã đơn</th>
                                <th>Bàn</th>
                                <th>Tổng tiền</th>
                                <th>Trạng thái</th>
                                <th>Thời gian</th>
                            </tr>
                            </thead>
                            <tbody>
                            {stats.recentOrders.map((order) => (
                                <tr key={order.order_id}>
                                    <td className="fw-bold">#{order.order_id}</td>
                                    <td>{order.table_number}</td>
                                    <td className="fw-bold text-primary">{formatMoney(order.total_amount)}</td>
                                    <td>{getStatusBadge(order.order_status)}</td>
                                    <td className="text-muted small">{new Date(order.created_at).toLocaleString('vi-VN')}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}