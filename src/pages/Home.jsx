import { useEffect, useMemo, useState } from 'react';
import axiosClient from '../api/axiosClient';
import membershipCard from '../assets/membership.png';

/* ============================================================
   CẤU HÌNH - sửa ở đây
   ============================================================ */
const INFO = {
    name: 'Paradise',
    slogan: 'Thiên đường ẩm thực',
    tagline: 'Những món ăn hấp dẫn, đem đến những trải nghiệm khó quên.',
    phone: '0703249845',
    phoneDisplay: '0703 249 845',
    address: '237 Lê Văn Sỹ, Phường Tân Sơn Hòa, TP. Hồ Chí Minh',
    hours: '10:00 – 22:00, mỗi ngày', // sửa theo giờ thật của quán
    facebookPage: 'https://www.facebook.com/',
    messengerUser: 'paradise.restaurant', // m.me/<tên fanpage>
    instagram: 'https://www.instagram.com/',
};

// Ảnh món nằm trong src/assets, image_url trong DB là tên file (giống trang CustomerOrder)
// Quy tắc tích điểm lấy từ orderController: 100.000đ được 1 điểm, 1 điểm giảm 10.000đ

const CATEGORY_BY_ID = { 1: 'Khai vị', 2: 'Món chính', 3: 'Tráng miệng', 4: 'Nước uống', 7: 'Món lẩu', 10: 'Món kêu thêm' };
const CATEGORY_ORDER = ['Khai vị', 'Món chính', 'Món lẩu', 'Món kêu thêm', 'Tráng miệng', 'Nước uống'];
const FEATURED_NAMES = ['Lẩu Thái Hải Sản Chua Cay', 'Bò Tảng Nướng Đá', 'Lẩu Bò Nhúng Dấm', 'Tôm Sú Nướng Muối Ớt'];

// Dữ liệu dự phòng lấy từ file SQL, dùng khi chưa gọi được API
const s = (category, name, price, img, portion, large) => ({ category, name, price, img, portion, large });
const FALLBACK_MENU = [
    s('Khai vị', 'Gỏi cuốn', 45000, 'goi-cuon.png'),
    s('Khai vị', 'Khoai Tây Chiên Lắc Phô Mai', 35000, 'khoai-tay-chien-lac-pho-mai.jpg'),
    s('Khai vị', 'Cá Viên Chiên', 30000, 'ca-vien-chien.jpg'),
    s('Món chính', 'Bò Tảng Nướng Đá', 250000, 'bo-tang-nuong-da.jpg'),
    s('Món chính', 'Ba Chỉ Heo Nướng Than Hoa', 120000, 'ba-chi-heo-cuon-nam-kim-cham-nuong.jpg'),
    s('Món chính', 'Gà Nướng Muối Ớt', 150000, 'ga-nuong-muoi-ot.jpg'),
    s('Món chính', 'Ba chỉ bò nướng', 120000, 'ba-chi-bo.jpg', '150g / 300g', 240000),
    s('Món chính', 'Tôm Sú Nướng Muối Ớt', 150000, 'tom-su-nuong-muoi-ot.jpg'),
    s('Món chính', 'Mực Ống Hấp Gừng', 120000, 'muc-ong-hap-gung.jpg'),
    s('Món chính', 'Bò Lúc Lắc Khoai Tây', 95000, 'bo-luc-lac-khoai-tay.jpg'),
    s('Món chính', 'Sườn Nướng Mật Ong', 85000, 'suon-heo-nuong-mat-ong.jpg'),
    s('Món chính', 'Cơm chiên', 65000, 'com-chien-duong-chau.jpg'),
    s('Món lẩu', 'Lẩu Thái Hải Sản Chua Cay', 189000, 'lau-thai-hai-san.jpg'),
    s('Món lẩu', 'Lẩu Bò Nhúng Dấm', 220000, 'lau-bo-nhung-giam.png'),
    s('Món lẩu', 'Lẩu Gà Lá É', 195000, 'lau-ga-la-e.jpg'),
    s('Món kêu thêm', 'Thịt bò nhúng lẩu', 69000, 'thit-bo-nhung-lau.png', '150g / 300g', 138000),
    s('Món kêu thêm', 'Tôm phi thủy (Tôm viên)', 45000, 'tom-phi-thuy.png'),
    s('Món kêu thêm', 'Tàu hủ phô mai', 35000, 'tau-hu-pho-mai.png', '4 viên / 8 viên', 70000),
    s('Món kêu thêm', 'Tàu hủ ky cuộn', 30000, 'tau-hu-ky-cuon.png'),
    s('Món kêu thêm', 'Rong biển', 20000, 'rong-bien.png'),
    s('Món kêu thêm', 'Rau muống', 15000, 'rau-muong.png'),
    s('Món kêu thêm', 'Phù trúc', 25000, 'phu-truc.png', '100g / 200g', 50000),
    s('Món kêu thêm', 'Nấm kim châm', 25000, 'nam-kim-cham.png', '1 bịch / 2 bịch', 50000),
    s('Món kêu thêm', 'Nấm hương', 25000, 'nam-huong.png', '100g / 200g', 50000),
    s('Món kêu thêm', 'Nấm đùi gà', 30000, 'nam-dui-ga.png', '1 cây / 2 cây', 60000),
    s('Món kêu thêm', 'Mì ăn liền', 10000, 'mi-an-lien.png'),
    s('Món kêu thêm', 'Miến dong', 15000, 'mien-dong.png'),
    s('Món kêu thêm', 'Đậu hũ non', 15000, 'dau-phu.png', '2 miếng / 4 miếng', 30000),
    s('Món kêu thêm', 'Combo hỗn hợp nấm', 45000, 'combo-hon-hop-nam.png', 'Vừa / Lớn', 90000),
    s('Món kêu thêm', 'Cải thìa', 15000, 'cai-thia.png'),
    s('Món kêu thêm', 'Cải thảo', 15000, 'cai-thao.png'),
    s('Tráng miệng', 'Bánh Flan Caramel', 20000, 'banh-flan-caramel.jpg'),
    s('Tráng miệng', 'Chè Thái Thập Cẩm', 25000, 'che-thai.jpg'),
    s('Nước uống', 'Trà Đào Cam Sả', 35000, 'tra-dao-cam-sa.jpg'),
    s('Nước uống', 'Cà Phê Sữa Đá', 25000, 'ca-phe-sua-da.jpg'),
];

const STEPS = [
    { title: 'Nhận bàn', text: 'Nhân viên xếp bàn phù hợp, từ 2 đến 10 khách.' },
    { title: 'Gọi món trên điện thoại', text: 'Quét mã tại bàn, chọn món và phần nhỏ hay phần lớn, ghi chú riêng cho từng món.' },
    { title: 'Bếp lên món', text: 'Đơn gửi thẳng vào bếp. Cần thêm nước đá, khăn lạnh hay nước lẩu thì bấm Gọi phục vụ.' },
    { title: 'Thanh toán', text: 'Tiền mặt hoặc VietQR, dùng điểm tích lũy để giảm hóa đơn.' },
];

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;
const imgSrc = (u) => (!u ? '' : /^(https?:)?\/\//.test(u) ? u : new URL(`../assets/${u}`, import.meta.url).href);

const normalize = (m) => ({
    category: m.category_name ?? CATEGORY_BY_ID[m.category_id] ?? m.category ?? 'Khác',
    name: m.name,
    price: Number(m.price),
    img: m.image_url ?? m.img ?? '',
    portion: m.portion_desc ?? m.portion ?? null,
    large: m.large_price ? Number(m.large_price) : (m.large ?? null),
    available: !(m.is_available === 0 || m.is_available === false),
});

const mapQuery = encodeURIComponent(INFO.address);
const MAP_EMBED = `https://www.google.com/maps?q=${mapQuery}&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

/* ============================================================ */

const Icon = {
    phone: (<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>),
    messenger: (<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M12 2C6.5 2 2 6.1 2 11.2c0 2.9 1.4 5.4 3.7 7.1V22l3.4-1.9c.9.2 1.9.4 2.9.4 5.5 0 10-4.1 10-9.3S17.5 2 12 2zm1 12.5-2.5-2.7-4.9 2.7 5.4-5.7 2.6 2.7 4.8-2.7-5.4 5.7z" /></svg>),
    whatsapp: (<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21l1.6-4.6A9 9 0 1 1 8 19.6L3 21z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a4.5 4.5 0 0 1-2-2l.8-1-1-2L9 8.5z" /></svg>),
    pin: (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>),
};

// Ảnh món: lỗi hoặc thiếu ảnh thì hiện ô màu với chữ cái đầu
function Pic({ src, name, className }) {
    const [bad, setBad] = useState(false);
    if (!src || bad) return <div className={`${className} ph`} role="img" aria-label={name}><span>{name.charAt(0)}</span></div>;
    return <img className={className} src={src} alt={name} loading="lazy" onError={() => setBad(true)} />;
}

export default function Home() {
    const [menu, setMenu] = useState(FALLBACK_MENU.map(normalize));
    const [tab, setTab] = useState('Món Lẩu');
    const [showAll, setShowAll] = useState(false);
    const [form, setForm] = useState({ name: '', phone: '', date: '', time: '18:00', guests: 2, note: '' });
    const [status, setStatus] = useState('idle'); // idle | sending | ok | error
    const [errMsg, setErrMsg] = useState('');
    const [promo, setPromo] = useState('');

    // Thực đơn và câu quảng cáo lấy từ backend (cùng API với trang gọi món)
    useEffect(() => {
        axiosClient.get('/menu/public')
            .then((res) => {
                if (Array.isArray(res.data) && res.data.length) setMenu(res.data.map(normalize));
            })
            .catch(() => {}); // lỗi thì giữ danh sách món dự phòng
        axiosClient.get('/settings/marquee')
            .then((res) => setPromo(res.data?.text || ''))
            .catch(() => {});
    }, []);

    const categories = useMemo(() => {
        const present = [...new Set(menu.map((m) => m.category))];
        return [...CATEGORY_ORDER.filter((c) => present.includes(c)), ...present.filter((c) => !CATEGORY_ORDER.includes(c))];
    }, [menu]);

    const featured = useMemo(() => {
        const picked = FEATURED_NAMES.map((n) => menu.find((m) => m.name === n)).filter(Boolean);
        if (picked.length >= 4) return picked;
        const more = menu.filter((m) => m.img && ['Món Nướng', 'Món Lẩu', 'Hải sản'].includes(m.category) && !picked.includes(m));
        return [...picked, ...more].slice(0, 4);
    }, [menu]);

    const activeTab = categories.includes(tab) ? tab : categories[0];
    const items = menu.filter((m) => m.category === activeTab);
    const shown = showAll ? items : items.slice(0, 8);

    const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setStatus('sending');
        setErrMsg('');
        try {
            await axiosClient.post('/reservations', {
                full_name: form.name,
                phone: form.phone,
                guest_count: Number(form.guests),
                reservation_time: `${form.date} ${form.time}:00`,
                note: form.note,
            });
            setStatus('ok');
            setForm({ name: '', phone: '', date: '', time: '18:00', guests: 2, note: '' });
        } catch (err) {
            setErrMsg(err.response?.data?.error || '');
            setStatus('error');
        }
    };

    const go = (id) => (e) => {
        e.preventDefault();
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="pd">
            <style>{css}</style>

            {/* Nút liên hệ nổi */}
            <aside className="float" aria-label="Liên hệ nhanh">
                <a className="fb fb-phone" href={`tel:${INFO.phone}`} aria-label="Gọi điện" data-tip="Gọi ngay">{Icon.phone}</a>
                <a className="fb fb-mess" href={`https://m.me/${INFO.messengerUser}`} target="_blank" rel="noreferrer" aria-label="Nhắn Messenger" data-tip="Messenger">{Icon.messenger}</a>
                <a className="fb fb-zalo" href={`https://zalo.me/${INFO.phone}`} target="_blank" rel="noreferrer" aria-label="Nhắn Zalo" data-tip="Zalo"><span>Zalo</span></a>
                <a className="fb fb-wa" href={`https://wa.me/84${INFO.phone.slice(1)}`} target="_blank" rel="noreferrer" aria-label="Nhắn WhatsApp" data-tip="WhatsApp">{Icon.whatsapp}</a>
            </aside>

            {/* Thanh khuyến mãi */}
            {promo && <div className="promo">{promo}</div>}

            {/* Điều hướng */}
            <header className="nav">
                <a href="#top" className="brand" onClick={go('top')}>{INFO.name}</a>
                <nav aria-label="Điều hướng chính">
                    <a href="#signature" onClick={go('signature')}>Món đặc trưng</a>
                    <a href="#menu" onClick={go('menu')}>Thực đơn</a>
                    <a href="#how" onClick={go('how')}>Cách gọi món</a>
                    <a href="#book" onClick={go('book')}>Đặt bàn</a>
                    <a href="#map" onClick={go('map')}>Địa chỉ</a>
                </nav>
                <a href="#book" className="btn btn-coral small" onClick={go('book')}>Đặt bàn</a>
            </header>

            {/* Hero */}
            <section id="top" className="hero">
                <div className="hero-inner">
                    <p className="hero-kicker">{INFO.name} Restaurant</p>
                    <h1>{INFO.slogan}</h1>
                    <p className="hero-sub">{INFO.tagline} Lẩu nghi ngút, nướng thơm than hoa, hải sản tươi cho cả bàn.</p>
                    <div className="hero-cta">
                        <a href="#menu" className="btn btn-coral" onClick={go('menu')}>Xem thực đơn</a>
                        <a href="#book" className="btn btn-ghost" onClick={go('book')}>Đặt bàn trước</a>
                    </div>
                    <dl className="stats">
                        <div><dt>Món trong thực đơn</dt><dd>{menu.length}</dd></div>
                        <div><dt>Nhóm món</dt><dd>{categories.length}</dd></div>
                        <div><dt>Bàn từ 2 đến 10 khách</dt><dd>20</dd></div>
                    </dl>
                </div>
                <div className="collage" aria-hidden="true">
                    <div className="ring" />
                    {featured.slice(0, 3).map((f, i) => (
                        <Pic key={f.name} src={imgSrc(f.img)} name={f.name} className={`c c${i + 1}`} />
                    ))}
                </div>
            </section>

            {/* Món đặc trưng */}
            <section id="signature" className="section">
                <div className="section-head">
                    <h2>Món đặc trưng</h2>
                    <p>Bốn món được chọn để mở đầu bữa ăn: nước lẩu đậm vị, thịt nướng đá và hải sản nướng muối ớt.</p>
                </div>
                <div className="sig">
                    {featured.map((f, i) => (
                        <article className={`sig-card sig-${i}`} key={f.name}>
                            <Pic src={imgSrc(f.img)} name={f.name} className="sig-img" />
                            <div className="sig-body">
                                <span className="sig-cat">{f.category}</span>
                                <h3>{f.name}</h3>
                                <span className="sig-price">{vnd(f.price)}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Câu chuyện */}
            <section id="story" className="story-band">
                <div className="story">
                    <h2>Có những bữa ăn khiến bạn quên hết bộn bề.</h2>
                    <div className="story-text">
                        <p>
                            Chúng tôi đặt tên quán là <strong>Paradise</strong> vì một ý nghĩ rất giản dị: cả ngày
                            chạy theo công việc, ai cũng cần một nơi để dừng lại. Một chiếc bàn, vài người thân
                            quen, nồi lẩu sôi và những xiên thịt nướng làm câu chuyện kéo dài thêm một chút.
                        </p>
                        <p>
                            Thực đơn ở Paradise không cầu kỳ. Món nào lên bàn cũng được chọn kỹ từ nguyên liệu,
                            nêm nếm cẩn thận và trình bày để bạn muốn chụp lại trước khi ăn. Gọi món theo ý bạn,
                            ăn theo nhịp của bạn.
                        </p>
                        <p className="story-end">Hẹn gặp bạn tại Lê Văn Sỹ.</p>
                    </div>
                </div>
            </section>

            {/* Thực đơn */}
            <section id="menu" className="section">
                <div className="section-head">
                    <h2>Thực đơn</h2>
                    <p>Chọn nhóm món để xem. Món có hai phần sẽ ghi rõ phần nhỏ và phần lớn.</p>
                </div>
                <div className="tabs" role="tablist" aria-label="Nhóm món">
                    {categories.map((c) => (
                        <button key={c} role="tab" aria-selected={c === activeTab} className={c === activeTab ? 'tab on' : 'tab'}
                                onClick={() => { setTab(c); setShowAll(false); }}>
                            {c}
                        </button>
                    ))}
                </div>
                <div className="grid">
                    {shown.map((m) => (
                        <article className="card" key={m.name}>
                            <Pic src={imgSrc(m.img)} name={m.name} className="card-img" />
                            <div className="card-body">
                                <h3>{m.name}</h3>
                                {m.portion && m.large ? (
                                    <p className="portion">{m.portion}<br />{vnd(m.price)} / {vnd(m.large)}</p>
                                ) : (
                                    <p className="price">{vnd(m.price)}</p>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
                {items.length > 8 && (
                    <div className="more">
                        <button className="btn btn-outline" onClick={() => setShowAll(!showAll)}>
                            {showAll ? 'Thu gọn' : `Xem thêm ${items.length - 8} món`}
                        </button>
                    </div>
                )}
            </section>

            {/* Cách gọi món */}
            <section id="how" className="how-band">
                <div className="how">
                    <div className="section-head">
                        <h2>Gọi món dễ như nhắn tin</h2>
                        <p>Không cần chờ nhân viên cầm sổ. Bạn gọi, bếp nhận ngay.</p>
                    </div>
                    <ol className="steps">
                        {STEPS.map((st, i) => (
                            <li key={st.title}>
                                <span className="step-n">{i + 1}</span>
                                <h3>{st.title}</h3>
                                <p>{st.text}</p>
                            </li>
                        ))}
                    </ol>
                    <div style={{ marginTop: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        <a href="#book" className="btn btn-coral" onClick={go('book')}>Đặt bàn trải nghiệm ngay</a>
                        <small style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem' }}>
                            💡 Quý khách quét mã QR dán trên mặt bàn khi đến dùng bữa tại nhà hàng
                        </small>
                    </div>
                </div>
            </section>

            {/* Thẻ thành viên */}
            <section id="member" className="section member">
                <img className="member-card" src={membershipCard} alt="Thẻ thành viên Paradise" />
                <div className="member-text">
                    <h2>Ăn càng nhiều, giảm càng sâu</h2>
                    <p>Đăng ký thẻ thành viên bằng số điện thoại ngay trên trang gọi món. Mỗi hóa đơn đều được cộng điểm.</p>
                    <ul>
                        <li><strong>100.000đ</strong> trong hóa đơn được 1 điểm</li>
                        <li><strong>1 điểm</strong> giảm 10.000đ cho lần thanh toán sau</li>
                    </ul>
                    <a href="#book" className="btn btn-coral" onClick={go('book')}>Đặt bàn & Tích điểm ngay</a>
                </div>
            </section>

            {/* Đặt bàn */}
            <section id="book" className="book">
                <div className="book-wrap">
                    <div className="book-info">
                        <h2>Giữ chỗ cho bữa tối của bạn</h2>
                        <p>Điền thông tin, Paradise sẽ gọi xác nhận trong thời gian sớm nhất.</p>
                        
                        <div style={{ background: '#fff', padding: '28px 32px', borderRadius: '24px', boxShadow: '0 24px 50px -32px rgba(10,47,53,.55)', border: '1px solid rgba(10,47,53,.06)' }}>
                            <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '14px 20px', margin: 0, fontSize: '0.95rem' }}>
                                <dt style={{ fontWeight: 600, color: 'var(--lagoon)', whiteSpace: 'nowrap' }}>Địa chỉ</dt>
                                <dd style={{ margin: 0 }}>{INFO.address}</dd>
                                
                                <dt style={{ fontWeight: 600, color: 'var(--lagoon)', whiteSpace: 'nowrap' }}>Giờ mở cửa</dt>
                                <dd style={{ margin: 0 }}>{INFO.hours}</dd>
                                
                                <dt style={{ fontWeight: 600, color: 'var(--lagoon)', whiteSpace: 'nowrap' }}>Điện thoại</dt>
                                <dd style={{ margin: 0 }}><a href={`tel:${INFO.phone}`} style={{ color: 'var(--coral)', textDecoration: 'none', fontWeight: 600 }}>{INFO.phoneDisplay}</a></dd>
                                
                                <dt style={{ fontWeight: 600, color: 'var(--coral)', whiteSpace: 'nowrap' }}>Quy định</dt>
                                <dd style={{ margin: 0, color: '#4a5568', lineHeight: 1.5 }}>
                                    Giữ bàn tối đa <strong>30 phút</strong> so với giờ hẹn. Quá 30 phút chưa đến nhận bàn, hệ thống tự động giải phóng bàn.
                                </dd>
                            </dl>
                        </div>
                    </div>
                    <form className="form" onSubmit={submit}>
                        <label>Họ tên
                            <input name="name" value={form.name} onChange={update} required autoComplete="name" />
                        </label>
                        <label>Số điện thoại
                            <input name="phone" type="tel" value={form.phone} onChange={update} required autoComplete="tel" />
                        </label>
                        <div className="row">
                            <label>Ngày
                                <input name="date" type="date" value={form.date} onChange={update} required />
                            </label>
                            <label>Giờ
                                <input name="time" type="time" value={form.time} onChange={update} required />
                            </label>
                            <label>Số người
                                <input name="guests" type="number" min="1" max="50" value={form.guests} onChange={update} required />
                            </label>
                        </div>
                        <label>Ghi chú
                            <textarea name="note" rows="2" value={form.note} onChange={update} placeholder="Dịp đặc biệt, dị ứng thực phẩm, yêu cầu chỗ ngồi…" />
                        </label>
                        <button className="btn btn-coral full" disabled={status === 'sending'}>
                            {status === 'sending' ? 'Đang gửi…' : 'Đặt bàn'}
                        </button>
                        {status === 'ok' && <p className="msg ok" role="status">Đã nhận yêu cầu đặt bàn. Paradise sẽ gọi xác nhận cho bạn.</p>}
                        {status === 'error' && <p className="msg err" role="alert">{errMsg || `Chưa gửi được. Vui lòng thử lại hoặc gọi ${INFO.phoneDisplay}.`}</p>}
                    </form>
                </div>
            </section>

            {/* Bản đồ */}
            <section id="map" className="section">
                <div className="map-card">
                    <div className="map-text">
                        <h2>Tìm Paradise</h2>
                        <p className="map-addr">{INFO.address}</p>
                        <p>{INFO.hours}</p>
                        <div className="map-btns">
                            <a className="btn btn-coral" href={MAP_LINK} target="_blank" rel="noreferrer">Chỉ đường</a>
                            <a className="btn btn-outline" href={`tel:${INFO.phone}`}>Gọi {INFO.phoneDisplay}</a>
                        </div>
                    </div>
                    <iframe title="Bản đồ Paradise Restaurant" src={MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                </div>
            </section>

            {/* Chân trang - Phong cách Haidilao */}
            <footer className="footer">
                <div className="footer-grid">
                    {/* Cột 1: Giới thiệu */}
                    <div className="footer-col">
                        <h3>Giới thiệu về {INFO.name}</h3>
                        <p className="footer-desc">
                            {INFO.name} là chuỗi nhà hàng lẩu nướng & ẩm thực cao cấp, nơi hội tụ trọn vẹn hương vị tinh túy từ bò tảng nướng đá, hải sản tươi sống đến các set lẩu nghi ngút khói đậm đà. Với không gian sang trọng, ấm cúng và cung cách phục vụ tận tâm, {INFO.name} tự hào là điểm hẹn hoàn hảo cho những bữa ăn trọn vẹn bên gia đình, bạn bè và đối tác.
                        </p>
                        <div className="footer-tags">
                            <strong>#Cụm từ tìm kiếm</strong>
                            <span>paradise | nhà hàng paradise | lẩu nướng paradise | bò tảng nướng đá | lẩu thái hải sản | ẩm thực sài gòn</span>
                        </div>
                    </div>

                    {/* Cột 2: Trung tâm hỗ trợ */}
                    <div className="footer-col">
                        <h3>Trung tâm hỗ trợ</h3>
                        <ul className="footer-links">
                            <li><a href="#book" onClick={go('book')}>• Đặt bàn trước</a></li>
                            <li><a href="#menu" onClick={go('menu')}>• Thực đơn món ăn</a></li>
                            <li><a href="#signature" onClick={go('signature')}>• Món đặc trưng</a></li>
                            <li><a href="#how" onClick={go('how')}>• Quy trình phục vụ tại bàn</a></li>
                            <li><a href="#story" onClick={go('story')}>• Câu chuyện thương hiệu</a></li>
                            <li><a href="#member" onClick={go('member')}>• Thẻ thành viên ưu đãi</a></li>
                            <li><a href="#map" onClick={go('map')}>• Hướng dẫn chỉ đường</a></li>
                        </ul>
                    </div>

                    {/* Cột 3: Các món ăn */}
                    <div className="footer-col">
                        <h3>Các món ăn</h3>
                        <ul className="footer-links">
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Khai vị'); }}>• Khai vị & Ăn nhẹ</a></li>
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Món chính'); }}>• Món chính (Nướng & Chế biến)</a></li>
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Món lẩu'); }}>• Món lẩu đặc sắc</a></li>
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Món kêu thêm'); }}>• Món kêu thêm (Rau, Nấm, Mì)</a></li>
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Tráng miệng'); }}>• Tráng miệng</a></li>
                            <li><a href="#menu" onClick={(e) => { go('menu')(e); setTab('Nước uống'); }}>• Thức uống giải khát</a></li>
                        </ul>
                    </div>

                    {/* Cột 4: Liên hệ */}
                    <div className="footer-col">
                        <h3>Liên hệ</h3>
                        <ul className="footer-contact">
                            <li><strong>Địa chỉ:</strong> {INFO.address}</li>
                            <li><strong>Điện thoại:</strong> <a href={`tel:${INFO.phone}`}>{INFO.phoneDisplay}</a></li>
                            <li><strong>Giờ phục vụ:</strong> {INFO.hours}</li>
                            <li><strong>Website:</strong> paradiserestaurant.vn</li>
                        </ul>
                        <div className="footer-socials">
                            <a href={INFO.facebookPage} target="_blank" rel="noreferrer">Facebook</a>
                            <a href={`https://zalo.me/${INFO.phone}`} target="_blank" rel="noreferrer">Zalo</a>
                            <a href={INFO.instagram} target="_blank" rel="noreferrer">Instagram</a>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom">
                    Copyright {new Date().getFullYear()} © <strong>{INFO.name} Restaurant VN</strong>. All rights reserved.
                </div>
            </footer>
        </div>
    );
}

/* ============================================================
   CSS
   ============================================================ */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Playfair+Display:wght@600;800&display=swap&subset=vietnamese');

.pd { --lagoon:#0a2f35; --lagoon-2:#11454c; --coral:#ff6a4d; --sun:#ffc247; --mint:#bfe6d8; --paper:#f7f8f5; --ink:#14201f; --muted:#5c6b69;
  font-family:'Be Vietnam Pro',system-ui,sans-serif; color:var(--ink); background:var(--paper); line-height:1.65; overflow-x:hidden; }
.pd *,.pd *::before,.pd *::after { box-sizing:border-box; }
.pd h1,.pd h2,.pd h3,.pd p,.pd figure,.pd dl,.pd dd,.pd ul,.pd ol { margin:0; padding:0; }
.pd h1,.pd h2 { font-family:'Playfair Display',Georgia,serif; font-weight:800; line-height:1.1; }
.pd h3 { font-weight:700; line-height:1.3; }
.pd a { color:inherit; }
.pd button { font-family:inherit; }
.pd :focus-visible { outline:3px solid var(--sun); outline-offset:3px; }

/* Nút nổi */
.float { position:fixed; right:16px; top:50%; transform:translateY(-50%); z-index:50; display:flex; flex-direction:column; gap:12px; }
.fb { position:relative; width:52px; height:52px; border-radius:50%; display:grid; place-items:center; color:#fff; text-decoration:none; box-shadow:0 6px 18px rgba(0,0,0,.25); transition:transform .15s; }
.fb:hover { transform:scale(1.1); }
.fb::after { content:attr(data-tip); position:absolute; right:62px; background:var(--ink); color:#fff; font-size:.8rem; padding:4px 10px; border-radius:6px; white-space:nowrap; opacity:0; pointer-events:none; transition:opacity .15s; }
.fb:hover::after,.fb:focus-visible::after { opacity:1; }
.fb-phone { background:var(--coral); }
.fb-phone::before { content:''; position:absolute; inset:0; border-radius:50%; border:2px solid var(--coral); animation:ring 2.2s ease-out infinite; }
.fb-mess { background:#0084ff; } .fb-zalo { background:#0068ff; font-weight:700; font-size:.8rem; } .fb-wa { background:#25d366; }
@keyframes ring { from { transform:scale(1); opacity:.8; } to { transform:scale(1.7); opacity:0; } }

/* Khuyến mãi + nav */
.promo { background:var(--sun); color:var(--lagoon); text-align:center; font-weight:600; font-size:.9rem; padding:8px 16px; }
.nav { position:sticky; top:0; z-index:40; display:flex; align-items:center; justify-content:space-between; gap:24px; padding:14px clamp(16px,4vw,56px); background:rgba(10,47,53,.94); backdrop-filter:blur(10px); color:#fff; }
.nav .brand { font-family:'Playfair Display',serif; font-weight:800; font-size:1.5rem; text-decoration:none; color:var(--sun); }
.nav nav { display:flex; gap:28px; }
.nav nav a { text-decoration:none; font-size:.95rem; opacity:.85; }
.nav nav a:hover { opacity:1; }

/* Buttons */
.btn { display:inline-block; border:0; cursor:pointer; font:600 1rem 'Be Vietnam Pro',sans-serif; padding:14px 28px; border-radius:999px; text-decoration:none; text-align:center; transition:transform .15s; }
.btn:hover { transform:translateY(-2px); }
.btn.small { padding:9px 20px; font-size:.9rem; }
.btn.full { width:100%; }
.btn:disabled { opacity:.6; cursor:wait; }
.btn-coral { background:var(--coral); color:#fff; }
.btn-ghost { border:2px solid rgba(255,255,255,.7); color:#fff; }
.btn-outline { border:2px solid var(--lagoon); color:var(--lagoon); background:transparent; }

/* Hero */
.hero { background:var(--lagoon); color:#fff; display:grid; grid-template-columns:1.05fr .95fr; align-items:center; gap:clamp(24px,4vw,64px); padding:clamp(56px,8vw,110px) clamp(20px,6vw,80px); overflow:hidden; }
.hero-inner { max-width:620px; justify-self:end; animation:rise .9s ease both; }
.hero-kicker { color:var(--sun); font-weight:600; margin-bottom:16px; }
.hero h1 { font-size:clamp(2.8rem,6.5vw,5.2rem); }
.hero-sub { margin:20px 0 30px; font-size:1.1rem; opacity:.9; max-width:50ch; }
.hero-cta { display:flex; gap:14px; flex-wrap:wrap; }
.stats { display:flex; gap:32px; flex-wrap:wrap; margin-top:40px; padding-top:24px; border-top:1px solid rgba(255,255,255,.2); }
.stats div { display:flex; flex-direction:column-reverse; }
.stats dd { font-family:'Playfair Display',serif; font-size:2rem; font-weight:800; color:var(--sun); line-height:1.1; }
.stats dt { font-size:.82rem; opacity:.75; max-width:14ch; }
@keyframes rise { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:none; } }

.collage { position:relative; aspect-ratio:1; width:100%; max-width:560px; justify-self:start; }
.ring { position:absolute; inset:6%; border-radius:50%; border:2px solid rgba(255,194,71,.45); }
.ring::after { content:''; position:absolute; inset:12%; border-radius:50%; background:radial-gradient(circle at 35% 30%,var(--sun),var(--coral) 75%); opacity:.9; }
.c { position:absolute; object-fit:cover; border:6px solid var(--lagoon); box-shadow:0 20px 40px -20px rgba(0,0,0,.6); }
.c1 { width:54%; aspect-ratio:3/4; left:0; top:4%; border-radius:200px 200px 24px 24px; }
.c2 { width:46%; aspect-ratio:1; right:0; top:0; border-radius:50%; }
.c3 { width:50%; aspect-ratio:4/3; right:4%; bottom:2%; border-radius:24px; }
.ph { display:grid; place-items:center; background:var(--lagoon-2); color:var(--sun); font-family:'Playfair Display',serif; font-size:2.4rem; font-weight:800; }

/* Section */
.section { padding:clamp(60px,8vw,110px) clamp(20px,6vw,80px); max-width:1240px; margin:0 auto; }
.section-head { margin-bottom:40px; }
.section-head h2 { font-size:clamp(2rem,4.5vw,3rem); }
.section-head p { margin-top:12px; color:var(--muted); max-width:54ch; }

/* Món đặc trưng */
.sig { display:grid; grid-template-columns:1.3fr 1fr 1fr; grid-template-rows:260px 260px; gap:20px; }
.sig-0 { grid-row:1 / 3; }
.sig-card { position:relative; border-radius:24px; overflow:hidden; background:var(--lagoon-2); color:#fff; }
.sig-img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition:transform .5s; }
.sig-card:hover .sig-img { transform:scale(1.05); }
.sig-card::after { content:''; position:absolute; inset:0; background:linear-gradient(to top,rgba(10,47,53,.92),rgba(10,47,53,0) 60%); pointer-events:none; }
.sig-body { position:absolute; left:0; right:0; bottom:0; z-index:2; padding:22px; display:grid; gap:4px; }
.sig-cat { color:var(--sun); font-size:.85rem; font-weight:600; }
.sig-body h3 { font-size:1.25rem; }
.sig-0 .sig-body h3 { font-size:1.8rem; font-family:'Playfair Display',serif; }
.sig-price { font-weight:700; }

/* Câu chuyện */
.story-band { background:var(--mint); padding:clamp(60px,8vw,110px) clamp(20px,6vw,80px); }
.story { max-width:1240px; margin:0 auto; display:grid; grid-template-columns:1fr 1fr; gap:32px clamp(32px,6vw,90px); align-items:start; }
.story h2 { font-size:clamp(2.1rem,4.8vw,3.4rem); color:var(--lagoon); }
.story-text { display:grid; gap:18px; color:#2f4a47; font-size:1.05rem; max-width:56ch; }
.story-text strong { color:var(--ink); }
.story-end { color:#b8321a; font-weight:600; }

/* Thực đơn */
.tabs { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:32px; }
.tab { border:1.5px solid #cbd6d3; background:#fff; color:var(--ink); border-radius:999px; padding:9px 20px; cursor:pointer; font-weight:500; font-size:.95rem; }
.tab:hover { border-color:var(--lagoon); }
.tab.on { background:var(--lagoon); border-color:var(--lagoon); color:#fff; }
.grid { display:grid; grid-template-columns:repeat(4,1fr); gap:22px; }
.card { background:#fff; border-radius:18px; overflow:hidden; box-shadow:0 1px 0 rgba(0,0,0,.05),0 12px 28px -20px rgba(10,47,53,.5); }
.card-img { display:block; width:100%; aspect-ratio:4/3; object-fit:cover; }
.card-body { padding:14px 16px 18px; display:grid; gap:4px; }
.card h3 { font-size:1rem; }
.price { color:var(--coral); font-weight:700; }
.portion { color:var(--muted); font-size:.85rem; line-height:1.45; }
.more { text-align:center; margin-top:32px; }

/* Cách gọi món */
.how-band { background:var(--lagoon); color:#fff; padding:clamp(60px,8vw,110px) clamp(20px,6vw,80px); }
.how { max-width:1240px; margin:0 auto; }
.how .section-head p { color:rgba(255,255,255,.75); }
.steps { list-style:none; display:grid; grid-template-columns:repeat(4,1fr); gap:28px; margin-bottom:40px; }
.steps li { padding-top:20px; border-top:3px solid var(--sun); }
.step-n { display:inline-grid; place-items:center; width:36px; height:36px; border-radius:50%; background:var(--sun); color:var(--lagoon); font-weight:700; margin-bottom:12px; }
.steps h3 { margin-bottom:6px; }
.steps p { color:rgba(255,255,255,.75); font-size:.95rem; }

/* Thẻ thành viên */
.member { display:grid; grid-template-columns:1fr 1fr; gap:clamp(28px,6vw,80px); align-items:center; }
.member-card { width:100%; max-width:440px; justify-self:center; border-radius:20px; background:var(--lagoon); padding:18px; object-fit:contain; box-shadow:0 30px 60px -35px rgba(10,47,53,.7); }
.member-text { display:grid; gap:18px; justify-items:start; }
.member-text h2 { font-size:clamp(2rem,4.5vw,3rem); color:var(--lagoon); }
.member-text p { color:var(--muted); max-width:50ch; }
.member-text ul { list-style:none; display:grid; gap:10px; }
.member-text li { padding-left:16px; border-left:4px solid var(--sun); }
.member-text strong { color:var(--coral); }

/* Đặt bàn */
.book { padding:clamp(60px,8vw,110px) clamp(20px,6vw,80px); }
.book-wrap { max-width:1240px; margin:0 auto; display:grid; grid-template-columns:1fr 1.1fr; gap:clamp(32px,6vw,90px); align-items:start; }
.book-info h2 { font-size:clamp(2rem,4.5vw,3rem); margin-bottom:16px; color:var(--lagoon); }
.book-info > p { color:var(--muted); margin-bottom:28px; }
.book dl { display:grid; grid-template-columns:auto 1fr; gap:10px 20px; }
.book dt { font-weight:600; color:var(--lagoon); }
.form { background:#fff; padding:32px; border-radius:24px; display:grid; gap:16px; box-shadow:0 24px 50px -32px rgba(10,47,53,.55); }
.form label { display:grid; gap:6px; font-size:.9rem; font-weight:500; }
.form input,.form textarea { font:inherit; padding:12px 14px; border:1.5px solid #cfd8d5; border-radius:12px; background:#fff; width:100%; }
.form input:focus,.form textarea:focus { border-color:var(--coral); outline:none; box-shadow:0 0 0 3px rgba(255,106,77,.22); }
.row { display:grid; grid-template-columns:1.3fr 1fr .8fr; gap:12px; }
.msg { padding:12px 14px; border-radius:12px; font-size:.95rem; }
.msg.ok { background:#dff3e6; color:#1e5a33; } .msg.err { background:#fbe0dc; color:#8a1c1c; }

/* Bản đồ */
.map-card { display:grid; grid-template-columns:1fr 1.6fr; border-radius:24px; overflow:hidden; background:#fff; box-shadow:0 20px 50px -30px rgba(10,47,53,.5); }
.map-text { padding:clamp(24px,4vw,48px); display:grid; gap:14px; align-content:center; }
.map-text h2 { font-size:clamp(1.8rem,3.5vw,2.4rem); color:var(--lagoon); }
.map-addr { font-weight:600; } .map-text p { color:var(--muted); }
.map-btns { display:flex; gap:12px; flex-wrap:wrap; margin-top:8px; }
.map-card iframe { width:100%; height:100%; min-height:380px; border:0; }

/* Footer Haidilao Style */
.footer { background:#161d1c; color:#cbd5e1; padding-top:56px; border-top:1px solid rgba(255,255,255,.08); }
.footer-grid { max-width:1240px; margin:0 auto; padding:0 clamp(20px,6vw,80px); display:grid; grid-template-columns:1.4fr 1fr 1fr 1.2fr; gap:40px; }
.footer-col h3 { color:#fff; font-size:1.15rem; font-weight:700; margin-bottom:20px; font-family:'Be Vietnam Pro',sans-serif; }
.footer-desc { font-size:.9rem; line-height:1.7; color:#94a3b8; margin-bottom:16px; }
.footer-tags { font-size:.82rem; color:#64748b; line-height:1.6; }
.footer-tags strong { color:#94a3b8; display:block; margin-bottom:4px; }
.footer-links { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:11px; }
.footer-links li a { color:#94a3b8; text-decoration:none; font-size:.9rem; transition:color .15s, transform .15s; display:inline-block; }
.footer-links li a:hover { color:var(--sun); transform:translateX(3px); }
.footer-contact { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:12px; font-size:.9rem; color:#94a3b8; line-height:1.6; }
.footer-contact strong { color:#e2e8f0; }
.footer-contact a { color:var(--coral); text-decoration:none; font-weight:600; }
.footer-socials { display:flex; gap:12px; margin-top:8px; }
.footer-socials a { color:#cbd5e1; text-decoration:none; font-size:.85rem; padding:4px 12px; background:rgba(255,255,255,.06); border-radius:6px; border:1px solid rgba(255,255,255,.08); transition:all .15s; }
.footer-socials a:hover { background:var(--lagoon-2); color:var(--sun); border-color:var(--sun); }
.footer-bottom { margin-top:48px; background:#0e1312; padding:18px 20px; text-align:center; font-size:.85rem; color:#64748b; border-top:1px solid rgba(255,255,255,.05); }

/* Responsive */
@media (max-width:1060px) {
  .grid { grid-template-columns:repeat(3,1fr); }
  .steps { grid-template-columns:1fr 1fr; }
  .footer-grid { grid-template-columns:1fr 1fr; gap:36px; }
}
@media (max-width:960px) {
  .nav nav { display:none; }
  .hero { grid-template-columns:1fr; }
  .hero-inner { justify-self:start; }
  .collage { max-width:420px; margin:0 auto; }
  .story,.book-wrap,.map-card,.member { grid-template-columns:1fr; }
  .sig { grid-template-columns:1fr 1fr; grid-template-rows:none; grid-auto-rows:240px; }
  .sig-0 { grid-row:auto; grid-column:1 / -1; }
}
@media (max-width:620px) {
  .grid { grid-template-columns:1fr 1fr; gap:14px; }
  .sig { grid-template-columns:1fr; }
  .steps { grid-template-columns:1fr; }
  .row { grid-template-columns:1fr 1fr; } .row label:last-child { grid-column:1 / -1; }
  .form { padding:22px; }
  .float { top:auto; bottom:16px; transform:none; gap:10px; }
  .fb { width:46px; height:46px; } .fb::after { display:none; }
  .footer-grid { grid-template-columns:1fr; gap:30px; }
}
@media (prefers-reduced-motion:reduce) {
  .hero-inner,.fb-phone::before { animation:none; }
  .btn,.fb,.sig-img { transition:none; }
}
`;
