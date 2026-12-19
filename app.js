/* Văn phòng số – bản mẫu: lõi, Hôm nay, Giao việc, Danh bạ, Công văn, Quản trị. */
let KEY = 'vanphongso_banmau';   // bản máy chủ: dongbo.js đổi thành khoá riêng từng tài khoản (datKhoaDB)
/* PB_APP = số phiên bản app (khớp tên bộ nhớ đệm trong sw.js: vps-banmau-<PB_APP>). Cập nhật app KHÔNG xoá dữ liệu đang thử:
   chỉ tạo dữ liệu mẫu khi máy CHƯA có dữ liệu; phần mới thêm bằng các bước bổ sung trong taiDuLieu();
   trước mỗi lần lên bản mới, giữ 1 bản dữ liệu cũ ở KEY+'_truoc_capnhat' để khôi phục nếu cần. */
const PB_APP=309, PB_DL = 8;
/* bản 56: lời chào theo giới tính — u.gt (nam / nu) ghi ở Sửa tài khoản; người mẫu có sẵn bảng dưới */
const GT_MAU = {u1:'nam',u2:'nu',u3:'nam',u4:'nam',u5:'nu',u6:'nam',u7:'nu',u8:'nam',u9:'nu',u10:'nam',u11:'nam',u12:'nu',u13:'nam',u14:'nu',u15:'nam',u16:'nu',u17:'nam',u18:'nu',u19:'nam',u20:'nu',
                 u21:'nu',u22:'nu',u23:'nam',u24:'nam',u25:'nu',u26:'nu',u27:'nu',u28:'nu'};
const xungHo = u => { const g=u&&(u.gt!=null?u.gt:GT_MAU[u.id]); return g==='nu'?'Bà ':g==='nam'?'Ông ':''; };
let S;
const UI = {viecTab:'cuatoi', viecLoc:'tatca', viecXem:'ds', viecTim:'', moXong:false, chonNhan:[], kpiNode:'PT', kpiKy:'2027', chamCard:null, chatKenh:null, chatTraLoi:null, chatTim:'', chatMo:{}, keo:null};

/* bản 213 (14/12/2026 – SỰ CỐ MẤT DỮ LIỆU: đăng nhập trên máy chủ xong, máy đẩy nguyên DỮ LIỆU MẪU lên, xoá users / org thật):
   keoToanBoDB từng đi vòng qua bộ nhớ máy (luuCucBoDB rồi taiDuLieu đọc lại) – không ghi được (tab đang dừng / bộ nhớ lỗi) ⇒ đọc ra rỗng ⇒ DU_LIEU_MAU().
   Nay: taiDuLieu(nap) nhận thẳng bản máy chủ; CHẾ ĐỘ ĐỒNG BỘ KHÔNG BAO GIỜ tạo dữ liệu mẫu, các bước di trú thêm dữ liệu mẫu bị bỏ qua. */
const CO_MAU_DB = ['cvHL','khoV','lhV','lhKV','tbV2','tbV','lhHT','btV','dnV','ttV','ttV2','cvVT','hdqtV','tkyV','hcnsV','dxV'];
function taiDuLieu(nap){ const dongBo = typeof DB!=='undefined' && DB.bat; let goc=null;
  if(nap) S = nap; else { try{ goc=localStorage.getItem(KEY); S = JSON.parse(goc); }catch(e){ S=null; } }
  if(!S || typeof S!=='object' || !Array.isArray(S.users)){
    if(dongBo){ DB.khoaGui = true; S = (S && typeof S==='object') ? S : {}; S.users = S.users || []; S.org = S.org || []; S.vaiTro = S.vaiTro || []; console.error('taiDuLieu: dữ liệu đồng bộ hỏng – khoá gửi'); }
    else S = DU_LIEU_MAU(); }
  if(dongBo) CO_MAU_DB.forEach(f=>{ if(!S[f]) S[f]=1; });
  else if(S.banApp!==PB_APP && goc){ try{ localStorage.setItem(KEY+'_truoc_capnhat', goc); }catch(e){} }
  S.phienban=PB_DL; if(!S.cv) S.cv=[]; if(!S.soCV) S.soCV={di:0,den:0};   /* bản 216: S.cv rỗng (máy chủ không còn công văn) KHÔNG được đặt lại bộ đếm số */  S.nhom=S.nhom||[]; S.tb=S.tb||[]; S.cards=S.cards||[];   /* bản 218: máy chủ thật chưa có thẻ KPI nào ⇒ S.cards không có, Hôm nay / Giao việc của người quản lý bị trắng */
  /* bổ sung văn bản lưu trữ + hiệu lực cho dữ liệu đã có (không xoá dữ liệu anh đang thử) */
  if(!S.cvHL && window.CV_LUU_TRU){ CV_LUU_TRU().forEach(c=>{ if(!S.cv.some(x=>x.id===c.id)) S.cv.push(c); });
    const c1=S.cv.find(c=>c.id==='cv1'), c2=S.cv.find(c=>c.id==='cv2'); if(c1&&c1.hieuLuc===undefined) c1.hieuLuc={tu:null,den:'2026-12-31',bai:null}; if(c2&&c2.hieuLuc===undefined) c2.hieuLuc={tu:'2027-01-01',den:null,bai:null}; S.cvHL=1; }
  /* bảng tin nội bộ: thêm tin mẫu + quyền đăng toàn công ty cho BGĐ, Quản trị hệ thống */
  /* kho lưu trữ chat: thêm tin có tệp / ảnh / liên kết mẫu (chỉ thêm tin chưa có) */
  if(!S.khoV && window.KHO_MAU){ KHO_MAU().forEach(m=>{ if(!S.msgs.some(x=>x.id===m.id)) S.msgs.push(m); }); S.khoV=1; }
  if(!S.lhV && window.LICH_MAU){ S.lichHen=(S.lichHen||[]).concat(LICH_MAU()); S.lhV=1; }
  S.lienHe=S.lienHe||{}; S.loiMoi=S.loiMoi||[];
  if(!S.lhKV && window.KETNOI_MAU){ const k=KETNOI_MAU(); Object.entries(k.lienHe).forEach(([a,ds])=>{ const l=S.lienHe[a]=S.lienHe[a]||[]; ds.forEach(b=>{ if(!l.includes(b)) l.push(b); }); }); k.loiMoi.forEach(x=>{ if(S.loiMoi.some(y=>y.id===x.id)) return; S.loiMoi.push(x); if(x.tt==='cho'&&U(x.tu)&&U(x.den)) S.tb.push({id:'tb-'+x.id,u:x.den,loai:'chat',t:`🤝 ${tenNg(x.tu)} muốn kết nối làm việc${x.loiNhan?': “'+x.loiNhan+'”':''}`,di:{k:'ketnoi'},at:x.at,doc:false,bao:true}); }); S.lhKV=1; }
  if(!S.cvSoV && typeof cvDiTruSo==='function'){ try{ cvDiTruSo(); S.cvSoV=1; }catch(e){ console.error('cvDiTruSo',e); } }
  if(!S.tbV2 && window.TB_MAU2){ TB_MAU2().forEach(x=>{ if(!S.tb.some(y=>y.id===x.id)) S.tb.push(x); }); S.tbV2=1; }
  if(!S.dotV){ try{ const g={}; (S.tasks||[]).filter(t=>!t.dot&&!t.parent).forEach(t=>{ const k=[t.creator,t.title,t.due||'',String(t.created||'').slice(0,16)].join('|'); (g[k]=g[k]||[]).push(t); });
    Object.values(g).filter(a=>a.length>1).forEach(a=>{ const d='d'+a[0].id; a.forEach(t=>t.dot=d); }); }catch(e){ console.error('dotV',e); } S.dotV=1; }   /* bản 54: gom việc giao nhiều nơi */
  if(!S.tbV && window.TB_MAU){ TB_MAU().forEach(x=>{ if(!S.tb.some(y=>y.id===x.id)) S.tb.push(x); }); S.tbV=1; }
  /* lịch mẫu họp khách Úc chuyển sang trực tuyến – chỉ sửa lịch mẫu lh8 nếu chưa ai chỉnh hình thức */
  if(!S.lhHT){ const e=(S.lichHen||[]).find(x=>x.id==='lh8'); if(e&&!e.hinhThuc){ e.loai='hop'; e.hinhThuc='on'; e.link='https://teams.microsoft.com/l/meetup-join/vps-mau-khach-uc'; } S.lhHT=1; }
  if(!S.btV && window.TIN_MAU){ S.tin=(S.tin||[]).concat(TIN_MAU().filter(p=>!(S.tin||[]).some(x=>x.id===p.id)));
    (S.vaiTro||[]).forEach(v=>{ if(['bgd','qtht'].includes(v.id)&&!v.quyen.includes('bangTin')) v.quyen.push('bangTin'); });
    /* vai trò cấp đơn vị: chỉ người được gán mới đăng tin cho đơn vị mình */
    if(!S.vaiTro.some(v=>v.id==='btdv')) S.vaiTro.push({id:'btdv',ten:'Đăng bảng tin đơn vị',quyen:['bangTinDV'],he:true,dv:true});
    ['u7','u12','u14'].forEach(id=>{ const u=S.users.find(x=>x.id===id); if(u){ u.vai=u.vai||[]; if(!u.vai.includes('btdv')) u.vai.push('btdv'); } }); S.btV=1; }
  /* đăng nhập (bản 35): tài khoản admin thử nghiệm, mật khẩu mặc định 123456 cho tài khoản thử, email mẫu để thử Quên mật khẩu */
  /* bản 56: giới tính để chào Ông / Bà – người mẫu gán sẵn; người khác tên có "Thị" ⇒ nữ, còn lại để quản trị ghi */
  if(!S.gtV){ try{ (S.users||[]).forEach(u=>{ if(u.gt) return; if(GT_MAU[u.id]) u.gt=GT_MAU[u.id]; else if(/(^|\s)Thị(\s|$)/.test(u.name||'')) u.gt='nu'; }); }catch(e){ console.error('gtV',e); } S.gtV=1; }
  if(!S.dnV){ S.cheDoThu=true;
    if(!S.users.some(u=>u.tk==='admin')) S.users.push({id:'uadmin', name:'Quản trị hệ thống', title:'Tài khoản quản trị (thử nghiệm)', org:'CQ-CNTT', role:'nv', ma:'PT0000', tk:'admin', dt:'', email:'', trangThai:'hoatdong', vai:['qtht'], taoLuc:new Date().toISOString()});
    S.users.forEach(u=>{ if(!u.mk && !u.mkMacDinh) u.mkMacDinh=true; if(!u.email && u.tk) u.email=u.tk+'@mau.vanphongso.test'; });
    S.dnV=1; }
  /* bản 37: Đề nghị thanh toán + Tờ trình (vai Kế toán thanh toán, dữ liệu mẫu) */
  if(!S.ttV && typeof diTruTT==='function'){ try{ diTruTT(); }catch(e){ console.warn('diTruTT',e); } S.ttV=1; }
  /* bản 39: tờ trình 2 loại (TGĐ / Chủ tịch), phòng tham mưu chủ trì, văn thư cấp số ban hành; thêm phòng HC-NS, ĐT-PT, Chủ tịch HĐQT */
  if(!S.ttV2 && typeof diTruTTr2==='function'){ try{ diTruTTr2(); }catch(e){ console.warn('diTruTTr2',e); } S.ttV2=1; }
  /* bản 41: công văn đi qua văn thư cấp số ⇒ mỗi đơn vị cần 1 văn thư mẫu */
  if(!S.cvVT && typeof themVTMau==='function'){ try{ themVTMau(); }catch(e){ console.warn('themVTMau',e); } S.cvVT=1; }
  /* bản 61: thư ký lãnh đạo – 1 thư ký mẫu, uỷ quyền, lịch + đăng ký làm việc mẫu */
  /* bản 61: thêm cấp Hội đồng quản trị trên Công ty CP Phú Tài, Chủ tịch đứng đầu */
  if(!S.hdqtV && typeof diTruHDQT==='function'){ try{ diTruHDQT(); }catch(e){ console.warn('diTruHDQT',e); } S.hdqtV=1; }
  if(!S.tkyV && typeof diTruThuKy==='function'){ try{ diTruThuKy(); }catch(e){ console.warn('diTruThuKy',e); } S.tkyV=1; }
  /* bản 142 (UAT ĐX 16): máy đã lưu bộ loại đề xuất riêng ⇒ Yêu cầu hỗ trợ CNTT chưa có bước nào thì thêm bước TP CNTT; đã tự đặt luồng thì giữ */
  if(!S.dxHtV){ try{ const h=(S.loaiDX||[]).find(l=>l&&l.id==='hotro'); if(h&&!(h.luong||[]).length) h.luong=['cntt']; }catch(e){} S.dxHtV=1; }
  /* bản 77 (anh chốt 07/12/2026): thư ký Ban TGĐ (u28) và văn thư Công ty (u20) thuộc Phòng Hành chính – Nhân sự, không đứng thẳng dưới Cơ quan Công ty.
     Chỉ chuyển người còn ở 'CQ' (anh đã tự xếp chỗ khác thì giữ nguyên). */
  if(!S.hcnsV && O('CQ-HCNS')){ try{ ['u20','u28'].forEach(id=>{ const u=S.users.find(x=>x.id===id); if(u&&u.org==='CQ') u.org='CQ-HCNS'; }); }catch(e){ console.warn('hcnsV',e); } S.hcnsV=1; }
  /* bản 227: vai trò thư ký vào mọi kênh chat đơn vị – chỉ Quản trị hệ thống gán (dv:false); thêm nếu chưa có, không ghi đè bản đã chỉnh */
  /* bản 230: máy chủ chỉ cho Quản trị hệ thống ghi vaiTro ⇒ chế độ đồng bộ chỉ máy qtht thêm (máy khác thêm thì bị từ chối + toast khó hiểu) */
  try{ S.vaiTro=S.vaiTro||[]; const dbBat=typeof DB!=='undefined'&&DB.bat, nd=typeof nguoiDN==='function'?nguoiDN():null;
    if(!S.vaiTro.some(v=>v.id==='tkkenh') && (!dbBat || (nd && typeof laQTHT==='function' && laQTHT(nd)))) S.vaiTro.push({id:'tkkenh',ten:'Thư ký – vào mọi kênh chat đơn vị',quyen:['kenhTatCa'],he:true,dv:false}); }catch(e){ console.warn('tkkenh',e); }
  if(!S.lvbV2 && typeof diTruLuongVB==='function'){ try{ diTruLuongVB(); }catch(e){ console.warn('lvbV2',e); } S.lvbV2=1; }   /* bản 137 (cờ mới: bản 136 lỡ đặt lvbV khi chưa có luongvb.js): luồng văn bản theo đơn vị, Nghị quyết */
  if(!S.dxV && typeof diTruDX==='function'){ try{ diTruDX(); }catch(e){ console.warn('dxV',e); } S.dxV=1; }   /* bản 79: Đề nghị, Đề xuất – 2 đề xuất mẫu */
  if(typeof donThungRac==='function') donThungRac();   /* bản 88: bỏ mục thùng rác quá 30 ngày */
  if(S.banApp!==PB_APP){ S.banApp=PB_APP; luu(); } }
/* khôi phục dữ liệu như trước lần cập nhật gần nhất */
function khoiPhucTruocCapNhat(){ if(typeof DB!=='undefined'&&DB.bat){ toast('Chỉ dùng ở bản mẫu – trên máy chủ không được thay cả bộ dữ liệu'); return; } const t=localStorage.getItem(KEY+'_truoc_capnhat'); if(!t){ toast('Chưa có bản dữ liệu trước cập nhật'); return; }
  hoi('Đưa dữ liệu về như trước lần cập nhật gần nhất? Thay đổi từ sau lần cập nhật sẽ mất.',()=>{ try{ S=JSON.parse(t); S.banApp=PB_APP; luu(); ve(); toast('Đã khôi phục dữ liệu trước cập nhật'); }catch(e){ toast('Bản lưu bị hỏng'); } }); }
function luu(){ if(typeof DB!=='undefined'&&DB.ngung) return false;   /* bản 208: tab đã nhường cho tab khác ⇒ không ghi đè bộ nhớ */
  try{ localStorage.setItem(KEY, JSON.stringify(S)); return true; }catch(e){ S.msgs.pop(); toast('Bộ nhớ bản mẫu đầy – tệp quá lớn. Bản thật lưu tệp trên máy chủ.'); return false; } }

/* ---------- tiện ích ---------- */
const $ = (s,el=document) => el.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* chỉ nhận đường dẫn ảnh / tệp dạng an toàn (ảnh nhúng base64, ảnh SVG mẫu, blob: của chính trình duyệt) – chặn chèn mã qua dữ liệu nhập */
const urlAnToan = u => { u=String(u||''); return (/^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i.test(u) || /^data:image\/svg\+xml;charset=utf-8,[A-Za-z0-9%\-_.!~*()]+$/i.test(u) || /^blob:https?:\/\/[A-Za-z0-9.:\[\]-]+\/[A-Za-z0-9-]+$/.test(u)) ? u : ''; };
/* liên kết ngoài chỉ nhận http(s) – chặn javascript: */
const linkAnToan = u => /^https?:\/\/[^\s"'<>`]+$/i.test(String(u||'').trim()) ? String(u).trim() : '#';
/* làm sạch dữ liệu nhập từ tệp .json: chuỗi không khoảng trắng (mã, id) bỏ ký tự có thể phá mã; url / link phải an toàn */
function lamSachNhap(o, k){ if(Array.isArray(o)) return o.map(x=>lamSachNhap(x,k));
  if(o && typeof o==='object'){ const r={}; for(const [kk,v] of Object.entries(o)){ const k2=String(kk).replace(/['"<>\\`]/g,''); r[k2]=lamSachNhap(v,k2); } return r; }
  if(typeof o==='string'){ if(k==='url') return urlAnToan(o)||null; if(k==='link') return linkAnToan(o)==='#'?'':o.trim();
    if(!/\s/.test(o) && o.length<=80) return o.replace(/['"<>\\`]/g,''); }
  return o; }
const U = id => S.users.find(u=>u.id===id);
/* bản 217 (soát lỗi 14/12/2026): tin / việc / lịch / công văn nhắc tới người không còn trong danh sách (đã xoá, dữ liệu mẫu cũ) từng làm trắng màn hình ⇒ tên an toàn */
const tenNg = id => ((id!=null&&U(id))||{}).name || (id?'(người đã xoá)':'(chưa có)');
/* bản 215 (14/12/2026: nút Soạn văn bản nội bộ không mở – dữ liệu thật có đơn vị chưa có người đứng đầu, head = null): tên người đứng đầu an toàn */
const tenDauDV = id => ((id&&U(id))||{}).name || 'chưa có người đứng đầu';
const O = id => S.org.find(o=>o.id===id);
const toi = () => U(S.me);
const homNay = () => { const d=new Date(); d.setHours(12,0,0,0); return d.toISOString().slice(0,10); };
const soNgay = (a,b) => Math.round((new Date(b+'T12:00:00') - new Date(a+'T12:00:00'))/86400000);
const ngayVN = s => { if(!s) return ''; const [y,m,d]=s.slice(0,10).split('-'); return `${d}/${m}/${y}`; };
const gioVN = iso => { const d=new Date(iso); const p=n=>String(n).padStart(2,'0'); const hn=homNay(); const day=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  const tg=`${p(d.getHours())}:${p(d.getMinutes())}`; if(day===hn) return tg; return `${tg} ${p(d.getDate())}/${p(d.getMonth()+1)}`; };
const so = (n,dec=0) => n==null||isNaN(n) ? '—' : Number(n).toLocaleString('vi-VN',{minimumFractionDigits:0,maximumFractionDigits:dec});
function docSo(s){ if(s==null) return null; s=String(s).trim().replace(/\s/g,''); if(s==='') return null;
  if(s.includes(',')) s=s.replace(/\./g,'').replace(',','.'); else if(/^\d{1,3}(\.\d{3})+$/.test(s)) s=s.replace(/\./g,'');
  const n=parseFloat(s); return isNaN(n)?null:n; }
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,5);
/* quyền = hợp các vai trò được gán (xem taikhoan.js); tài khoản khoá thì không có quyền gì */
const vaiCua = u => ((u&&u.vai)||[]).map(id=>(S.vaiTro||[]).find(v=>v.id===id)).filter(Boolean);
/* bản 219 (anh 14/12/2026: "những ông này thực ra ko biết gì hệ thống để quản trị … quyền này chỉ để cho tp CNTT và admin hoặc gán ai phòng CNTT được làm"):
   QUYỀN HỆ THỐNG (Q_HT) chỉ có hiệu lực với người thuộc ĐƠN VỊ QUẢN TRỊ HỆ THỐNG (mặc định Phòng Công nghệ thông tin, kể cả kiêm nhiệm)
   và tài khoản admin. Gán vai có quyền này cho người ngoài ⇒ không có tác dụng. Đơn vị đổi được ở Quản trị → Vai trò (S.cauHinhQT.dv);
   chọn "không giới hạn" (dv='*') ⇒ như cũ. Máy chủ dùng chính coQuyen ⇒ luật máy chủ cũng theo. */
const Q_HT = ['taiKhoan','saoLuu'];   /* toChuc KHÔNG vào: quản trị đơn vị cần sửa sơ đồ trong đơn vị mình */
/* bản 221 (anh chốt 14/12/2026): "Xem toàn hệ thống: BGĐ và Chủ tịch vẫn giữ … Quản trị (tài khoản, sao lưu): ko phải phòng cntt mà những ai được gán
   còn admin thì mặc định sẽ thấy hết" ⇒ xemTatCa KHÔNG giới hạn; quản trị = ai được gán vai có quyền đó (mặc định không giới hạn theo đơn vị,
   vẫn chọn được đơn vị ở màn Vai trò nếu sau này cần); tài khoản admin luôn có các quyền quản trị + xem hết (Q_ADMIN). */
const Q_ADMIN = ['xemTatCa','taiKhoan','taiKhoanDV','toChuc','saoLuu','cauHinhVB'];
const laTKAdmin = u => !!u && (u.tk==='admin' || u.id==='uadmin');
function dvQTHT(){ const c=S.cauHinhQT||{}; if(!c.dv||c.dv==='*') return null; return O(c.dv)?c.dv:null; }
function trongDVQTHT(u){ if(!u) return false; if(u.tk==='admin'||u.id==='uadmin') return true; const dv=dvQTHT(); if(!dv) return true;
  const thuoc=id=>{ let o=O(id), n=0; while(o&&n++<30){ if(o.id===dv) return true; o=O(o.parent); } return false; };
  if(thuoc(u.org)) return true; return kiemNhiem(u.id).some(k=>k.o&&thuoc(k.o.id)); }
function coQuyen(u,k){ if(typeof u==='string') u=U(u); if(laTKAdmin(u) && u.trangThai!=='khoa' && Q_ADMIN.includes(k)) return true; return !!u && u.trangThai!=='khoa' && vaiCua(u).some(v=>v.quyen.includes(k)) && (!Q_HT.includes(k) || trongDVQTHT(u)); }
const laQuanTri = u => coQuyen(u,'xemTatCa');
/* bản 192 (anh 14/12/2026 "chỉnh theo thứ tự"): con của 1 đơn vị xếp: Khối (Cơ quan Công ty) trước, rồi Ngành theo thứ tự
   Gỗ → Đá → Ô tô → Bất động sản → Viên nén (ngành mới chưa có trong danh sách xếp sau, theo thứ tự tạo); phòng / đơn vị khác giữ thứ tự tạo. */
const THU_TU_NGANH = ['gỗ','đá','ô tô','bất động sản','viên nén'];
const hangDVCon = o => { if(o.loai==='Khối') return 0; if(o.loai!=='Ngành') return 100; const t=(o.name||'').toLowerCase().replace(/^ngành\s*/,'').trim(), i=THU_TU_NGANH.indexOf(t); return i<0?60:1+i; };
const con = id => S.org.filter(o=>o.parent===id).map((o,i)=>[o,i]).sort((a,b)=>((a[0].thuTu!=null||b[0].thuTu!=null)?(a[0].thuTu??1e9)-(b[0].thuTu??1e9):hangDVCon(a[0])-hangDVCon(b[0]))||a[1]-b[1])   /* bản 228: o.thuTu = thứ tự quản trị chỉnh bằng ↑↓ ở Sơ đồ tổ chức; chưa chỉnh thì theo mặc định */.map(x=>x[0]);
/* bản 194 (anh 14/12/2026: "sao quản trị hệ thống nằm ở trong phòng CNTT"): tài khoản HỆ THỐNG (tk admin / u.heThong) không phải nhân sự –
   không tính vào đơn vị, danh bạ, ô tìm / chọn người. Quyền quản trị vẫn đi theo vai (laQuanTri), không theo đơn vị. */
const laTKHT = u => { if(typeof u==='string') u=U(u); return !!u && (u.tk==='admin' || !!u.heThong); };
const thanhVien = id => S.users.filter(u=>u.org===id&&!laTKHT(u));
/* bản 61: gốc sơ đồ tổ chức = Hội đồng quản trị (Chủ tịch) nếu có, trên Công ty CP Phú Tài (TGĐ) */
const GOC_TC = () => O('HDQT')?'HDQT':'PT';
function cayDuoi(id){ const r=[id]; con(id).forEach(c=>r.push(...cayDuoi(c.id))); return r; }
const donViDungDau = uidv => S.org.filter(o=>o.head===uidv);
/* bản 62: PHỤ TRÁCH — o.phuTrach=[{u,ten}] (VD Phó TGĐ phụ trách P.Kế toán, P.Đầu tư): người phụ trách quản lý cả nhánh như trưởng (xem / giao việc, KPI) */
const phuTrachCua = uidv => S.org.filter(o=>(o.phuTrach||[]).some(x=>x.u===uidv));
/* bản 186 (anh chốt 14/12/2026): ĐƠN VỊ CẤP 2 – o.capTren = id đơn vị cấp 1 quản lý (sơ đồ vẫn đặt đơn vị cấp 2 dưới NGÀNH, o.parent không đổi).
   CHỈ Ban giám đốc cấp 1 (trưởng / phó / phụ trách đơn vị cấp 1) thấy cấp 2 để chỉ đạo: việc, công văn, đề nghị, đề xuất, nghỉ phép của cấp 2.
   Văn thư, sổ công văn, quản trị tài khoản, luồng duyệt của cấp 2 VẪN ĐỘC LẬP (không đi theo cayDuoi của cấp 1).
   o.hachToan = 'phuthuoc' (hạch toán 136/336 với Tổng công ty) | 'doclap' (pháp nhân riêng); o.mst = mã số thuế. */
const capTrenCua = o => { o=typeof o==='string'?O(o):o; const t=o&&o.capTren&&o.capTren!==o.id?O(o.capTren):null; return t||null; };
const dvCap2Cua = oid => S.org.filter(o=>o.capTren===oid&&o.id!==oid);
const capDV = o => capTrenCua(o)?2:1;
const TEN_HACH_TOAN = {phuthuoc:'Phụ thuộc (hạch toán 136/336)', doclap:'Độc lập (pháp nhân riêng)'};
function phamVi(uidv){ const u=U(uidv); if(laQuanTri(u)) return S.org.map(o=>o.id); const s=new Set(); donViDungDau(uidv).concat(phuTrachCua(uidv)).forEach(o=>cayDuoi(o.id).forEach(x=>s.add(x)));
  S.org.forEach(o=>{ const c2=dvCap2Cua(o.id); if(c2.length&&(o.head===uidv||(o.phuTrach||[]).some(x=>x.u===uidv)||truongPho(o.id).includes(uidv))) c2.forEach(c=>cayDuoi(c.id).forEach(x=>s.add(x))); });   /* bản 186 */
  return [...s]; }
/* bản 114 (UAT anh Vũ, anh chốt 08/12/2026): CHỈ ĐẠO chỉ dành cho người có cấp dưới – trưởng / phó / phụ trách đơn vị, lãnh đạo, quản trị.
   Nhân viên vẫn giao việc cho đồng nghiệp bằng “＋ Giao việc”. Máy chủ kiểm lại bằng chính hàm này (loiTaoMuc). */
let _cdNho={k:'',v:false,t:0};   /* vẽ chat gọi cho từng tin – nhớ 2 giây */
function duocChiDao(uidv=S.me){ const u=U(uidv); if(!u||!u.id||u.trangThai==='khoa') return false;
  const k=uidv+'|'+S.org.length+'|'+S.users.length, n=Date.now(); if(_cdNho.k===k&&n-_cdNho.t<2000) return _cdNho.v;
  _cdNho={k,t:n,v:false}; return _cdNho.v = laQuanTri(u) || phamVi(uidv).length>0 || S.org.some(o=>truongPho(o.id).includes(uidv)) || (typeof laLanhDao==='function'&&laLanhDao(u)); }
function quanLyCua(uidv){ const u=U(uidv); const o=u&&O(u.org); if(!o) return null; if(o.head!==uidv) return o.head;
  const pt=(o.phuTrach||[]).map(x=>x.u).find(id=>id!==uidv&&U(id)&&U(id).trangThai!=='khoa'); if(pt) return pt;   /* bản 62: trưởng đơn vị có người phụ trách ⇒ người phụ trách là cấp trên */
  const cha=O(o.parent); return cha?cha.head:null; }
function tenNgan(o){ if(!o) return ''; if(o.loai==='Phòng'){ const cha=O(o.parent); return o.name + (cha && cha.loai!=='Khối' ? ' – '+viTat(cha) : ''); } return o.name; }
function viTat(o){ return o.vt || ({'XNTL':'XN Thắng Lợi','NS':'Nhôm sắt','DBD':'Đá Bình Định','CQ':'Cơ quan Cty'})[o.id] || o.name; }
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }
function chuCai(n){ const p=n.split(' '); return (p[p.length-1][0]||'').toUpperCase(); }
/* bản 288 (anh 16/12/2026, video điện thoại: "chuyển qua chuyển lại bị treo"): ảnh đại diện / ảnh trong chat lưu dạng data:base64
   (~18 KB/ảnh) ⇒ trang Chat mỗi lần vẽ nhúng ~800 KB chuỗi ảnh, điện thoại phải giải mã lại hết. anhNhe() đổi data:image MỘT lần
   sang blob: (URL ngắn, trình duyệt giữ ảnh đã giải mã) rồi dùng lại; chỉ dùng để HIỂN THỊ, dữ liệu gốc không đổi. */
const ANH_NHE = new Map();
function anhNhe(url){ url=String(url||''); if(!url.startsWith('data:image/')||url.length<2048) return urlAnToan(url);
  const c=ANH_NHE.get(url); if(c) return c; const a=urlAnToan(url); if(!a||!/;base64,/.test(a)) return a;
  try{ const i=a.indexOf(','), bin=atob(a.slice(i+1)), b=new Uint8Array(bin.length); for(let k=0;k<bin.length;k++) b[k]=bin.charCodeAt(k);
    const o=URL.createObjectURL(new Blob([b],{type:a.slice(5,a.indexOf(';'))})); if(ANH_NHE.size>400) ANH_NHE.clear(); ANH_NHE.set(url,o); return o; }catch(e){ return a; } }
/* bản 289 (anh 16/12/2026 "có cho xem avatar ko, chọn vào thấy hình to hơn, nhưng … ko ảnh hưởng tới dung lượng"): bấm ảnh đại diện
   ⇒ xem to. Dùng lại đúng ảnh đã lưu (256×256, ~18 KB, đã giải mã qua anhNhe) – KHÔNG lưu thêm bản lớn, không tải thêm gì.
   Bấm được ở: ảnh trong tin chat, và ảnh không nằm trong nút / dòng bấm được khác (danh bạ, hồ sơ…); ở dòng chọn người, danh sách kênh… bấm vẫn như cũ. */
function xemAnhDD(uid){ const u=U(uid); const a=u&&anhNhe(u.anhDD); if(!a) return; const o=O(u.org);
  hopNho(`<div style="text-align:center"><img src="${a}" alt="${esc(u.name)}" style="display:block;width:min(256px,72vw);height:min(256px,72vw);border-radius:16px;margin:0 auto 10px;object-fit:cover">
    <b style="font-size:18px">${esc(u.name)}</b><div>${esc(u.title||'')}${o?' · '+esc(tenNgan(o)):''}</div></div>
    <div class="hang phai-hang" style="margin-top:12px">${u.id!==S.me&&typeof moChatRieng==='function'&&typeof nhanDuoc==='function'&&nhanDuoc(S.me,u.id)?`<button class="nut" onclick="dongHopNho();moChatRieng('${u.id}')">💬 Nhắn</button>`:''}<button class="nut to chinh" onclick="dongHopNho()">Đóng</button></div>`); }
document.addEventListener('click', e=>{ const i=e.target&&e.target.closest&&e.target.closest('img.anh-dd[data-u]'); if(!i||!i.dataset.u) return;
  if(!i.closest('.tin') && i.parentElement.closest('[onclick],[onmousedown],a,button,label,select,.muc,.nut-cay,#nut-vai')) return;
  e.preventDefault(); e.stopPropagation(); xemAnhDD(i.dataset.u); }, true);
function anh(u,size=26){ const mau='#0b6e99'; u=u||{name:'?'};
  const a=u&&anhNhe(u.anhDD); if(a) return `<img class="anh-dd" src="${a}" alt="" title="${esc(u.name)}" data-u="${esc(u.id||'')}" style="width:${size}px;height:${size}px">`;   /* bản 86: ảnh khuôn mặt */
  return `<span title="${esc(u.name)}" style="display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;background:${mau};color:#fff;font-weight:700;font-size:${Math.round(size*.45)}px;flex:none">${chuCai(u.name)}</span>`; }

/* ---------- hộp thoại / ngăn kéo ---------- */
/* hỏi xác nhận trong trang (thay confirm của trình duyệt): gọi lại chính hàm sau khi bấm Đồng ý */
let _xnOk=null;
function hoi(msg, chay){ if(_xnOk===msg){ _xnOk=null; return true; }
  hopNho(`<div class="hoi-noi">${esc(msg)}</div><div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" id="hoi-ok">Đồng ý</button></div>`);
  /* _xnOk chỉ sống trong lúc chạy chay(): kiểu gọi lại hàm (if(!hoi(…,()=>f())) return;) dùng nó để qua bước hỏi;
     kiểu truyền thẳng việc cần làm (hoi(…,()=>{…})) thì xoá ngay sau – không để lần sau bỏ qua bước hỏi */
  $('#hoi-ok').onclick=()=>{ dongHopNho(); _xnOk=msg; try{ chay(); } finally{ _xnOk=null; } }; return false; }
function hoiLyDo(tieuDe, xong){ hopNho(`<div class="hoi-noi"><b>${esc(tieuDe)}</b></div><textarea id="hoi-ly" class="o-lon" rows="3" style="width:100%"></textarea>
  <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" id="hoi-ok">Gửi</button></div>`);
  setTimeout(()=>$('#hoi-ly')?.focus(),30);
  $('#hoi-ok').onclick=()=>{ const v=$('#hoi-ly').value.trim(); if(!v){ toast('Cần ghi lý do'); return; } dongHopNho(); xong(v); }; }
/* bản 46: DIỄN GIẢI — ghi chú giải thích cho người ký / duyệt / nhận (không in vào văn bản).
   Dùng chung công văn (cv) và đề nghị thanh toán (tt); tờ trình dùng ô "Diễn giải – tóm tắt nội dung" sẵn có.
   Người soạn sửa / bổ sung được tới khi văn bản phát hành / duyệt xong. */
const DG_LOAI = { cv:{lay:id=>CVv(id), ghi:(x,t)=>ghiCV(x,t), mo:id=>lamMoiCV(id)},
                  tt:{lay:id=>DN(id),  ghi:(x,t)=>ghiTT(x,t), mo:id=>{ ve(); moTT(id); }} };
const suaDuocDG = x => (x.nguoiSoan||x.nguoiTao)===S.me && !['phathanh','xong','duyet','dachi','huy'].includes(x.status);
function hopDG(x,loai){ const sua=suaDuocDG(x); if(!x.dienGiai&&!sua) return '';
  return `<div class="dien-giai"><div class="hang"><b>📝 Diễn giải</b>${sua?`<a style="margin-left:auto" onclick="suaDG('${loai}','${x.id}')">✏️ ${x.dienGiai?'Sửa diễn giải':'Thêm diễn giải'}</a>`:''}</div>${x.dienGiai?`<div class="dg-nd">${esc(x.dienGiai)}</div>`:'<div>Chưa có diễn giải.</div>'}</div>`; }
function suaDG(loai,id){ const x=DG_LOAI[loai].lay(id); if(!x) return;
  hopNho(`<div class="hoi-noi"><b>📝 Diễn giải</b> (không in vào văn bản)</div><textarea id="dg-o" class="o-lon" rows="5" style="width:100%" placeholder="Lý do, căn cứ, điểm cần lưu ý, việc người nhận phải làm…">${esc(x.dienGiai||'')}</textarea>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="luuDG('${loai}','${id}')">💾 Lưu</button></div>`);
  setTimeout(()=>$('#dg-o')?.focus(),30); }
function luuDG(loai,id){ const L=DG_LOAI[loai], x=L.lay(id), v=$('#dg-o').value.trim().slice(0,2000); dongHopNho(); if(!x||v===(x.dienGiai||'')) return;
  x.dienGiai=v; L.ghi(x,v?'Cập nhật diễn giải':'Xoá diễn giải'); luu(); L.mo(id); toast('Đã lưu diễn giải'); }
/* bản 41: thanh giai đoạn — nhìn danh sách biết văn bản đang ở bước nào.
   g = {buoc:[nhãn…], i: bước đang ở (≥ số bước = xong hết), do: quá hạn / bị trả lại, ghi: đang chờ ai} */
function thanhGD(g){ if(!g||!g.buoc||!g.buoc.length) return ''; const n=g.buoc.length, xong=g.i>=n;
  return `<div class="gd">${g.buoc.map((b,k)=>`<span class="gd-b ${k<g.i?'qua':k===g.i?(g.do?'do':'nay'):'sau'}">${k<g.i?'✓ ':''}${esc(b)}</span>`).join('')}<span class="gd-ghi">${xong?'<b>✓ Hoàn tất</b>':g.ghi?esc(g.ghi):''}</span></div>`; }
const khoaGD = g => g ? (g.i>=g.buoc.length?'xong':String(g.i)) : null;
const demGD = (ds,f) => ds.reduce((m,x)=>{ const k=f(x); if(k!=null) m[k]=(m[k]||0)+1; return m; },{});
/* hàng lọc theo bước: bấm 1 bước = chỉ xem văn bản đang ở bước đó, bấm lại = bỏ lọc */
function locGD(dem, buoc, khoa){ const v=UI[khoa];
  return `<div class="loc-gd"><span class="loc-gd-t">Đang ở bước:</span>${buoc.map(([k,t])=>{ const n=dem[k]||0; return `<button class="${v===k?'on':''}" ${n||v===k?'':'disabled'} onclick="UI.${khoa}=UI.${khoa}==='${k}'?null:'${k}';ve()">${esc(t)} <b>${n}</b></button>`; }).join('<i>›</i>')}${v?`<a onclick="UI.${khoa}=null;ve()">✕ Bỏ lọc</a>`:''}</div>`; }
/* bản 40: vẽ lại hộp / ngăn / trang mà vẫn là cái đó (cùng tiêu đề) thì giữ nguyên chỗ đang cuộn — bấm nút không nhảy về đầu */
/* bản 246 (anh 15/12/2026, video iPhone: hàng tab Hướng dẫn tự trượt, vuốt xem tab khác bị kéo về): chỉ căn tab đang chọn ra giữa KHI VỪA ĐỔI TAB;
   các lần vẽ lại sau (tin mới, đồng bộ) giữ nguyên chỗ người dùng đang vuốt tới (traCuon đã trả lại). */
function giuaTabMot(sk, nhom){ const ak=sk&&sk.querySelector('a.on'); if(!ak) return; UI.tabGiua=UI.tabGiua||{};
  const k=(location.hash||'')+'|'+ak.textContent.trim(); if(UI.tabGiua[nhom]===k) return; UI.tabGiua[nhom]=k;
  sk.scrollLeft=ak.offsetLeft-sk.offsetLeft-(sk.clientWidth-ak.offsetWidth)/2; }
const khoaCuon = (e,goc) => e===goc?'@':(e.id?'#'+e.id:e.tagName+'.'+(e.getAttribute('class')||''));
const tieuDeCuon = goc => ((goc.querySelector('h2,h3')||{}).textContent||'').trim();
function chupCuon(goc){ if(!goc) return null; const dem={}, r=[];
  [goc,...goc.querySelectorAll('*')].forEach(e=>{ const k=khoaCuon(e,goc), i=dem[k]=(dem[k]||0)+1; if(e.scrollTop||e.scrollLeft) r.push([k,i,e.scrollTop,e.scrollLeft]); });
  return r.length?{td:tieuDeCuon(goc), r}:null; }
function traCuon(goc,c){ if(!goc||!c||tieuDeCuon(goc)!==c.td) return; const dem={}, map={};
  [goc,...goc.querySelectorAll('*')].forEach(e=>{ const k=khoaCuon(e,goc), i=dem[k]=(dem[k]||0)+1; map[k+'|'+i]=e; });
  c.r.forEach(([k,i,t,l])=>{ const e=map[k+'|'+i]; if(e){ e.scrollTop=t; e.scrollLeft=l; } }); }
/* bản 74 (anh báo 07/12/2026: đang giao việc bấm ra ngoài là mất màn hình): hộp có Ô NHẬP LIỆU (giao việc, đặt lịch, đơn nghỉ, lý do…)
   KHÔNG đóng khi bấm ra ngoài / Esc — rung nhẹ + nhắc bấm Đóng / ✕ / Huỷ. Hộp chỉ để xem vẫn bấm ngoài là đóng.
   Ngăn chi tiết (việc) chỉ giữ lại khi đang gõ dở (ô chữ khác giá trị ban đầu, VD trao đổi chưa gửi). */
/* bản 78: chỉ giữ hộp khi ĐÃ GÕ chữ vào ô nhập (ô chữ / ô nhiều dòng có nội dung); ô tìm kiếm, ô ngày giờ, ô chọn không tính.
   Mọi hộp / ngăn luôn có nút đóng: hộp nào chưa có nút gọi dongHop / dongHopNho / dongNgan thì tự thêm thanh “✕ Đóng” ở đầu. */
function themNutDong(h, fn){ if(!h) return;   /* 'dongHop(' không khớp nhầm 'dongHopNho(' */
  /* bản 125: chỉ tính là nút đóng khi là NÚT (button) bấm vào CHỈ đóng hộp (onclick đúng "fn()"); liên kết / dòng menu không tính – dòng menu kiểu "dongHopNho();moDoiMK()" không tính (hộp Tài khoản của tôi từng mất nút thoát) */
  if([...h.querySelectorAll('button[onclick]')].some(e=>(e.getAttribute('onclick')||'').trim().replace(/;$/,'')===fn+'()')) return;
  const d=document.createElement('div'); d.className='dau dau-dong'; d.innerHTML=`<button class="nut" style="margin-left:auto" onclick="${fn}()">✕ Đóng</button>`; h.prepend(d); }
function giuHop(h){ toast('Bấm Đóng / ✕ / Huỷ để thoát'); h.classList.remove('rung'); void h.offsetWidth; h.classList.add('rung'); }
/* bản 85 (anh dặn 07/12/2026 – LUẬT CHUNG): màn hình con (hộp lớn, hộp nhỏ, ngăn chi tiết) KHÔNG đóng khi bấm ra ngoài hay bấm Esc;
   chỉ nút Huỷ / Đóng / ✕ mới đóng. Màn nào cũng có nút thoát (themNutDong tự thêm “✕ Đóng” nếu màn chưa có). */
function bamNgoai(id){ const h=$('#'+id); if(h) giuHop(h); }
function hopNho(html){ const cu=chupCuon($('#hop-nho')); dongHopNho(); const m=document.createElement('div'); m.className='man'; m.id='man-nho'; m.style.zIndex=40; m.onclick=()=>bamNgoai('hop-nho',dongHopNho);
  const h=document.createElement('div'); h.className='hopthoai hop-nho'; h.id='hop-nho'; h.innerHTML=html; document.body.append(m,h); themNutDong(h,'dongHopNho'); traCuon(h,cu); }
function dongHopNho(){ $('#man-nho')?.remove(); $('#hop-nho')?.remove(); }
/* bản 82 (anh dặn 07/12/2026): TỰ LƯU NHÁP – đang lập đề nghị / tờ trình / đề xuất mà lỡ đóng hộp, thoát trang, tắt app ⇒ tự lưu thành NHÁP để làm tiếp.
   Biểu mẫu đặt UI.tuLuu = hàm lưu im lặng (trả true nếu đã lưu). Gọi khi: gõ (sau 1,5 s), đóng hộp, đổi hộp, ẩn / tắt trang. */
function chayTuLuu(bao){ const f=UI.tuLuu; UI.tuLuu=null; if(!f) return; try{ if(f()&&bao) toast('💾 Đã lưu nháp – mở lại ở “Nháp của tôi” để làm tiếp'); }catch(e){ console.warn('tuLuu',e); } }
const goiTuLuu = () => { try{ if(UI.tuLuu) UI.tuLuu(); }catch(e){ console.warn('tuLuu',e); } };
document.addEventListener('input', e=>{ if(UI.tuLuu&&e.target.closest&&e.target.closest('#hop')){ clearTimeout(window._tuLuuT); window._tuLuuT=setTimeout(goiTuLuu,1500); } });
window.addEventListener('pagehide', goiTuLuu);
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden') goiTuLuu(); });
/* bản 280 (anh 16/12/2026: "luôn luôn như vậy, quay về trang đang xem đừng thoát hết quay về màn hình chính"):
   ngăn chi tiết (công văn, tờ trình, đề nghị, việc) nhớ cách mở lại (NGAN_LAI). Nút trong ngăn đóng ngăn để mở hộp (✏️ Sửa, trả lời…)
   ⇒ hộp nhớ ngăn đó; đóng hộp (huỷ hay lưu) / ký xong ⇒ mở lại đúng ngăn chi tiết (bản mới), không rơi về màn hình chính.
   Người dùng tự bấm ✕ đóng ngăn ⇒ không mở lại. */
let NGAN_LAI = null, NGAN_DONG = null;
const nhoNgan = fn => { NGAN_LAI = fn; };
function veLaiNgan(fn){ if(!fn) return; setTimeout(()=>{ if($('#ngan')) return;
  if($('#ky-man')&&typeof KY!=='undefined'&&KY){ KY.veNgan=KY.veNgan||fn; return; }
  const h=$('#hop'); if(h){ h._veNgan=h._veNgan||fn; return; } try{ fn(); }catch(e){ console.warn('veLaiNgan',e); } }, 60); }
function moHop(html, rong){ const cu=chupCuon($('#hop')); chayTuLuu(false); const ve0=($('#hop')||{})._veNgan||(!$('#ngan')&&NGAN_DONG&&Date.now()-NGAN_DONG.at<600?NGAN_DONG.fn:null); dongHop(); const m=document.createElement('div'); m.className='man tren'; m.id='man-hop'; m.onclick=()=>bamNgoai('hop',dongHop);
  const h=document.createElement('div'); h.className='hopthoai'; h.id='hop'; if(rong) h.style.width=rong; h.innerHTML=html; document.body.append(m,h); themNutDong(h,'dongHop'); traCuon(h,cu); if(ve0) h._veNgan=ve0; }
function dongHop(){ chayTuLuu(true); const fn=($('#hop')||{})._veNgan; $('#man-hop')?.remove(); $('#hop')?.remove(); veLaiNgan(fn); }
function moNgan(html){ const cu=chupCuon($('#ngan')); dongNgan(); const m=document.createElement('div'); m.className='man'; m.id='man-ngan'; m.onclick=()=>bamNgoai('ngan',dongNgan,true);
  const n=document.createElement('div'); n.className='ngan'; n.id='ngan'; n.innerHTML=html; document.body.append(m,n); themNutDong(n,'dongNgan'); traCuon(n,cu); }
function dongNgan(){ if($('#ngan')&&!$('#ngan').dataset.anKy) NGAN_DONG={fn:NGAN_LAI, at:Date.now()}; $('#man-ngan')?.remove(); $('#ngan')?.remove(); }

/* ---------- định tuyến ---------- */
const TRANG = {
  homnay:{ten:'Hôm nay', fn:()=>trangHomNay()},
  chat:{ten:'Chat công việc', fn:()=>trangChat()},
  viec:{ten:'Giao việc', fn:()=>trangViec()},
  chidao:{ten:'Theo dõi chỉ đạo', fn:()=>trangChiDao()},
  'kpi-the':{ten:'KPI – Thẻ & rã chỉ tiêu', fn:()=>giaiThich('the')+trangKpiThe()},
  'kpi-cham':{ten:'KPI – Chấm điểm kỳ', fn:()=>giaiThich('cham')+trangKpiCham()},
  'kpi-phu':{ten:'KPI – Ma trận phủ mục tiêu', fn:()=>giaiThich('phu')+trangKpiPhu()},
  'kpi-tudien':{ten:'KPI – Từ điển', fn:()=>giaiThich('tudien')+trangKpiTuDien()},
  nhansu:{ten:'Danh bạ & tổ chức', fn:()=>trangNhanSu()},
  congvan:{ten:'Văn bản', fn:()=>trangCongVan()},
  dexuat:{ten:'Đề nghị, Đề xuất', fn:()=>trangDeXuat()},
  thanhtoan:{ten:'Đề nghị thanh toán', fn:()=>trangThanhToan()},
  loaidx:{ten:'Loại đề xuất', fn:()=>trangLoaiDX()},
  nhatkytai:{ten:'Nhật ký tải tệp', fn:()=>trangNhatKyTai()},
  totrinh:{ten:'Tờ trình', fn:()=>trangToTrinh()},
  thamso:{ten:'Tham số KPI', fn:()=>giaiThich('thamso')+trangThamSo()},
  chuky:{ten:'Hồ sơ & chữ ký của tôi', fn:()=>trangChuKy()},
  bangtin:{ten:'Bảng tin nội bộ', fn:()=>trangBangTin()},
  lich:{ten:'Lịch của tôi', fn:()=>trangLich()},
  lichld:{ten:'Lịch lãnh đạo', fn:()=>trangLichLD()},
  thongbao:{ten:'Thông báo', fn:()=>trangThongBao()},
  taikhoan:{ten:'Tài khoản & phân quyền', fn:()=>trangTaiKhoan()},
  quantri:{ten:'Quản trị hệ thống', fn:()=>trangQuanTri()},
  huongdan:{ten:'Hướng dẫn', fn:()=>typeof trangHD==='function'?trangHD():''},
};
/* KPI: 1 mục trên menu, bên trong chọn tab (nhớ tab dùng gần nhất) */
/* bản 126 (anh 09/12/2026): TẠM ẨN KPI – lúc nào cần thì đổi KPI_AN=false là mở lại (dữ liệu KPI vẫn giữ nguyên, không xoá) */
const KPI_AN = true;
const KPI_TAB = [['kpi-the','🎯','Thẻ & rã chỉ tiêu'],['kpi-cham','📝','Chấm điểm kỳ'],['kpi-phu','🧩','Ma trận phủ mục tiêu'],['kpi-tudien','📖','Từ điển KPI']];
const laKpi = t => KPI_TAB.some(x=>x[0]===t);
/* Quản trị: 1 mục trên menu, bên trong 3 tab (nhớ tab dùng gần nhất) – anh dặn 04/12/2026 */
const QT_TAB = [['quantri','🛠️','Hệ thống'],['taikhoan','🔐','Tài khoản & phân quyền'],['luongvb','📐','Luồng văn bản'],['thamso','⚙️','Tham số KPI'],['loaidx','📝','Loại đề xuất'],['nhatkytai','📥','Nhật ký tải tệp']].filter(x=>!(KPI_AN&&x[0]==='thamso'));
/* bản 79: nhóm “Đề nghị, Đề xuất” thay mục Đề nghị thanh toán – 2 tab */
const DX_TAB = [['dexuat','📝','Các đề xuất'],['thanhtoan','💰','Thanh toán – tạm ứng']];
const laDXt = t => DX_TAB.some(x=>x[0]===t);
const tabDX = t => `<div class="tab tab-kpi">${DX_TAB.map(([k,ic,ten])=>`<a href="#${k}" class="${t===k?'on':''}">${ic} ${ten}${k==='dexuat'&&typeof viecDX==='function'&&viecDX().length?' ('+viecDX().length+')':k==='thanhtoan'&&viecTT().length?' ('+viecTT().length+')':''}</a>`).join('')}</div>`;
const soDXTT = () => (typeof viecTT==='function'?viecTT().length:0)+(typeof viecDX==='function'?viecDX().length:0);
const laQT = t => QT_TAB.some(x=>x[0]===t);
const tabQT = t => `<div class="tab tab-kpi tab-qt">${QT_TAB.map(([k,ic,ten])=>`<a href="#${k}" class="${t===k?'on':''}">${ic} ${ten}</a>`).join('')}</div>`;
const tabKpi = t => `<div class="tab tab-kpi">${KPI_TAB.map(([k,ic,ten])=>`<a href="#${k}" class="${t===k?'on':''}">${ic} ${ten}</a>`).join('')}</div>`;
const trangHienTai = () => (location.hash.replace(/^#\/?/,'')||'homnay').split('?')[0];
/* bản 280 (anh 16/12/2026 "lúc mình sử dụng thì đôi lúc bị treo luôn"): vẽ 1 màn bị lỗi (dữ liệu thật lạ) thì trước đây dừng giữa chừng ⇒
   bấm Hôm nay / Chat / Việc / Văn bản không đổi gì, trông như treo. Nay: lỗi ⇒ vẫn vẽ menu + thanh dưới (bấm tiếp được), hiện thẻ báo lỗi
   có nội dung + 🔄 Tải lại, ghi nhật ký lỗi trên máy (localStorage vps_loi, 20 lỗi gần nhất). */
const LOI_KEY = 'vps_loi';
function ghiLoiApp(e, noi){ try{ const ds = JSON.parse(localStorage.getItem(LOI_KEY) || '[]'), msg = String((e && (e.message || e.reason && e.reason.message || e.reason)) || e || '?').slice(0,300);
    const st = String((e && (e.stack || e.error && e.error.stack || e.reason && e.reason.stack)) || '').split('\n').slice(0,4).join(' | ').slice(0,500);
    ds.push({at:new Date().toISOString(), pb:PB_APP, trang:location.hash, noi, msg, st, gui:0}); localStorage.setItem(LOI_KEY, JSON.stringify(ds.slice(-20)));
    clearTimeout(ghiLoiApp._h); ghiLoiApp._h = setTimeout(guiLoiMayChuApp, 2000); return msg; }catch(x){ return String(e); } }
/* bản 283: gửi nhật ký lỗi về máy chủ (POST /api/loi – máy chủ giới hạn 30 lỗi / giờ / người, Quản trị hệ thống xem chung).
   Chưa gửi được (mất mạng / chưa đăng nhập) thì để lại gui:0, lần sau gửi tiếp; cùng nội dung trong 60 giây chỉ gửi 1 lần. */
let DANG_GUI_LOI = false;
async function guiLoiMayChuApp(){ if(DANG_GUI_LOI || typeof DB==='undefined' || !DB.bat || !DB.token || typeof apiDB!=='function') return; DANG_GUI_LOI = true;
  try{ const ds = JSON.parse(localStorage.getItem(LOI_KEY) || '[]'); let doi = false; const vua = {};
    for(const x of ds){ if(x.gui) continue; const k = x.msg + '|' + x.trang, t = new Date(x.at).getTime();
      if(vua[k] && t - vua[k] < 60000){ x.gui = 2; doi = true; continue; } vua[k] = t;
      try{ const r = await apiDB('/api/loi', {json:{pb:String(x.pb), trang:x.trang||'', loi:(x.noi?x.noi+': ':'')+(x.msg||''), ngan:x.st||'', may:navigator.userAgent}}); if(r && r.ok){ x.gui = 1; doi = true; } else break; }catch(e){ break; } }
    if(doi){ const moi = JSON.parse(localStorage.getItem(LOI_KEY) || '[]'); moi.forEach(m => { const c = ds.find(x => x.at===m.at && x.msg===m.msg); if(c && c.gui) m.gui = c.gui; }); localStorage.setItem(LOI_KEY, JSON.stringify(moi)); } }
  catch(e){} finally{ DANG_GUI_LOI = false; } }
setTimeout(guiLoiMayChuApp, 8000);
async function moLoiMayChuApp(){ if(!(typeof DB!=='undefined' && DB.bat && laQTHT())){ toast('Chỉ Quản trị hệ thống xem được'); return; }
  let r; try{ r = await apiDB('/api/loi?n=200'); }catch(e){ r = {ok:false, loi:e.message}; }
  if(!r || !r.ok || !Array.isArray(r.loi)){ toast('Không tải được nhật ký lỗi máy chủ' + (r && typeof r.loi==='string' ? ': ' + r.loi : '')); return; }
  const dem = {}; r.loi.forEach(x => { const k = x.loi || '?'; dem[k] = (dem[k]||0) + 1; });
  const top = Object.entries(dem).sort((a,b) => b[1]-a[1]).slice(0,5);
  moHop(`<h3>🌐 Lỗi app trên mọi máy (${r.loi.length} gần nhất)</h3>
    ${top.length ? `<div class="the" style="margin-top:6px"><b>Lỗi gặp nhiều nhất</b>${top.map(([k,n]) => `<div style="word-break:break-word">• <b>${n}×</b> ${esc(k)}</div>`).join('')}</div>` : ''}
    ${r.loi.length ? r.loi.map(x => `<div class="the" style="margin-top:8px"><b>${esc(new Date(x.at).toLocaleString('vi-VN'))}</b> · ${esc(tenNg ? tenNg(x.uid) : x.uid)} · bản ${esc(String(x.pb||''))} · ${esc(x.trang||'')}
      <div style="word-break:break-word"><b>${esc(x.loi||'')}</b></div><div style="word-break:break-word;font-size:13px">${esc((x.ngan||'').slice(0,400))}</div><div style="word-break:break-word;font-size:12px">${esc(x.may||'')}</div></div>`).join('') : '<div class="the" style="margin-top:8px">Chưa có lỗi nào.</div>'}
    <div class="hang" style="gap:8px;margin-top:12px"><button class="nut chinh" onclick="dongHop()">Đóng</button></div>`); }
addEventListener('error', e => { if(e && e.message) ghiLoiApp(e.error || e, 'window'); });
addEventListener('unhandledrejection', e => ghiLoiApp(e && e.reason, 'promise'));
function moNhatKyLoi(){ let ds = []; try{ ds = JSON.parse(localStorage.getItem(LOI_KEY) || '[]'); }catch(e){}
  moHop(`<h3>📋 Nhật ký lỗi trên máy này</h3><div>Chụp màn hình gửi P.CNTT. Lỗi gần nhất ở trên.</div>
    ${ds.length ? ds.slice().reverse().map(x => `<div class="the" style="margin-top:8px"><b>${esc(new Date(x.at).toLocaleString('vi-VN'))}</b> · bản ${esc(String(x.pb))} · ${esc(x.trang||'')} · ${esc(x.noi||'')}${x.gui===1?' · ☁️ đã gửi P.CNTT':''}<div style="word-break:break-word"><b>${esc(x.msg||'')}</b></div><div style="word-break:break-word;font-size:13px">${esc(x.st||'')}</div></div>`).join('') : '<div class="the" style="margin-top:8px">Chưa có lỗi nào.</div>'}
    <div class="hang" style="gap:8px;margin-top:12px;flex-wrap:wrap">${(typeof DB!=='undefined'&&DB.bat&&laQTHT())?'<button class="nut" onclick="moLoiMayChuApp()">🌐 Lỗi mọi máy</button>':''}<button class="nut" onclick="localStorage.removeItem('${LOI_KEY}');dongHop();toast('Đã xoá nhật ký lỗi')">🗑 Xoá nhật ký</button><button class="nut chinh" onclick="dongHop()">Đóng</button></div>`); }
function veLoiTrang(e){ const msg = ghiLoiApp(e, 've'); const t = TRANG[trangHienTai()] ? trangHienTai() : 'homnay';
  try{ $('#menu').innerHTML = veMenu(t); }catch(x){}
  try{ $('#thanh-duoi').innerHTML = veThanhDuoi(t); }catch(x){}
  try{ $('#tieude').textContent = (TRANG[t]||{}).ten || 'Văn phòng số'; }catch(x){}
  try{ $('#noidung').innerHTML = `<div class="the" style="border:2px solid #c62828;margin:12px 0"><b>⚠ Màn này gặp lỗi hiển thị</b>
    <div style="margin-top:6px">App vẫn dùng được: chuyển sang màn khác hoặc bấm <b>🔄 Tải lại</b>. Nếu lặp lại, chụp màn hình này gửi P.CNTT.</div>
    <div style="margin-top:6px;word-break:break-word"><b>Lỗi:</b> ${esc(msg)}</div>
    <div class="hang" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="nut chinh" onclick="location.reload()">🔄 Tải lại</button><button class="nut" onclick="moNhatKyLoi()">📋 Nhật ký lỗi</button></div></div>`; }catch(x){} }
function ve(){ try{ veGocApp(); }catch(e){ console.error('ve lỗi:', e); veLoiTrang(e); } }
function veGocApp(){
  if(typeof nguoiDN==='function' && !nguoiDN()) return;
  { const dn=nguoiDN&&nguoiDN(); if(dn && S.me!==dn.id && !duocDoiVai()){ S.me=dn.id; UI.chatKenh=null; } }   // chế độ thử bị tắt (máy khác / máy chủ) ⇒ về đúng người đăng nhập
  document.body.classList.toggle('doi-vai', duocDoiVai());
  if(typeof dongBoPTB==='function') try{ dongBoPTB(); }catch(e){ console.error('PTB',e); }   // bản 307: PTB theo đúng người đang đăng nhập
  { const cb=$('.chan-ben'); if(cb) cb.innerHTML=`Phiên bản ${PB_APP} · bản mẫu – dữ liệu giả<br>Công ty CP Phú Tài`; }
  let t = TRANG[trangHienTai()] ? trangHienTai() : 'homnay';
  if(KPI_AN && (laKpi(t)||t==='thamso')){ t='homnay'; history.replaceState(null,'','#homnay'); }   // KPI đang tạm ẩn
  if(typeof nhoViTriDS==='function') nhoViTriDS();
  const cuonCu = t!=='chat' && UI.veTrang===t ? chupCuon($('#noidung')) : null; UI.veTrang=t;
  $('#menu').innerHTML = veMenu(t);
  if(laKpi(t)) UI.kpiTab=t; if(laQT(t)) UI.qtTab=t; if(laDXt(t)) UI.dxTab=t;
  $('#tieude').textContent = laKpi(t)?'KPI':laQT(t)?'Quản trị hệ thống':laDXt(t)?'Đề nghị, Đề xuất':TRANG[t].ten;
  $('#vaitro').innerHTML = S.users.map(u=>`<option value="${u.id}" ${u.id===S.me?'selected':''}>${esc(u.name)} — ${esc(u.title)}${kiemNhiem(u.id).length?' · kiêm '+esc(chuKiem(u.id)):''}${u.trangThai==='khoa'?' (đã khoá)':''}</option>`).join('');
  $('#noidung').innerHTML = (laKpi(t)?tabKpi(t):laQT(t)?tabQT(t):laDXt(t)?tabDX(t):'') + TRANG[t].fn() + (['homnay','viec'].includes(t)?`<button class="nut-noi chi-dt" onclick="moGiaoViec('')" title="Giao việc">＋<span class="chu-nut"> Giao việc</span></button>`:'');
  traCuon($('#noidung'),cuonCu);
  if(laKpi(t)||laQT(t)||laDXt(t)) giuaTabMot($('.tab-kpi'),'kpi');
  $('#thanh-duoi').innerHTML = veThanhDuoi(t);
  $('#nut-vai').innerHTML = `${anh(toi(),28)} <span class="chi-dt">${esc(toi().name.split(' ').slice(-1)[0])}</span><span class="an-dt nv-ten"><b>${esc(toi().name)}</b><small>${esc(toi().title||'')}</small></span> ▾`;
  if(typeof nutHDTrang==='function') nutHDTrang(t);
  if(t==='chat'){ traViTriDS(); sauKhiVeChat(); nhoKenhKD(); }
  const n=soTB(); $('#nut-tb').innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); setTimeout(baoHeThong,400);
}
/* thanh 5 nút dưới cùng cho điện thoại */
function veThanhDuoi(t){ const qh=S.tasks.filter(x=>laNguoiLam(x)&&quaHan(x)).length, cd=soChuaDocTong();
  const nhom={homnay:['homnay'],chat:['chat'],viec:['viec','chidao'],congvan:['congvan']};
  const on=k=>nhom[k]&&nhom[k].includes(t)?'on':'';
  const a=(k,href,ic,ten,so,extra='')=>`<a href="${href}" class="${on(k)}" ${extra}><span class="ic">${ic}</span>${ten}${so?`<span class="so-hieu">${so}</span>`:''}</a>`;
  return a('homnay','#homnay','🏠','Hôm nay')+a('chat','#chat','💬','Chat',cd,`onclick="UI.chatXem='ds'"`)+a('viec','#viec','✅','Việc',qh)+a('congvan','#congvan','📄','Văn bản',viecCV().length)
    +`<a onclick="moThem()" class="${['nhansu','quantri','chidao','kpi-cham','kpi-the','kpi-phu','kpi-tudien','thamso','chuky','taikhoan','bangtin','lich','lichld','thongbao','thanhtoan','totrinh','dexuat','loaidx','nhatkytai','huongdan','thungrac'].includes(t)?'on':''}"><span class="ic">☰</span>Thêm${soTTTr()?`<span class="so-hieu">${soTTTr()}</span>`:''}</a>`; }
const soTTTr = () => soDXTT()+(typeof viecTTr==='function'?viecTTr().length:0);
/* Quản trị máy chủ (trang Cockpit: bảo mật, sao lưu, dịch vụ) – anh chốt 08/12/2026: nút riêng, chỉ Quản trị hệ thống (người ĐĂNG NHẬP, không theo vai đang xem).
   Bảo vệ thật nằm ở máy chủ: Cockpit đòi đăng nhập tài khoản Linux "quantri" + cổng 9090 chỉ mở cho IP văn phòng. Chạy thử trên máy IT: localhost:8767. */
/* bản 132 (anh 10/12/2026: "nút này là link tới quản trị hệ thống, bạn đang link tới con VPS"): nút trong hộp tài khoản / màn Thêm mở trang Quản trị hệ thống CỦA APP;
   Cockpit VPS chỉ P.CNTT vào bằng MoQuanTri_VPS.bat, app không còn nút tới VPS.
   bản 138 (anh: "phần tình trạng máy chủ bạn lấy giống như localhost đã chạy, có chạy test các kiểu, click chọn cho ra 1 tab mới"):
   nút 🖥️ Tình trạng máy chủ mở TAB MỚI /api/maychu/trang/ = đúng trang Quản trị máy chủ (quantri/cockpit) do máy chủ app phục vụ;
   lệnh đi qua /api/maychu/lenh (máy chủ chỉ cho Quản trị hệ thống). window.open không noopener để tab mới mang theo phiên đăng nhập (sessionStorage). */
const laQTMC = () => { try{ const u=nguoiDN(); return !!u && typeof laQTHT==='function' && laQTHT(u); }catch(e){ return false; } };
function moTrangMayChu(){ if(!laQTMC()){ toast('Chỉ Quản trị hệ thống mới xem được tình trạng máy chủ'); return; }
  if(!(typeof DB!=='undefined'&&DB.bat)){ toast('Bản mẫu không có máy chủ – trang này chỉ có khi chạy trên VPS'); return; }
  const w=window.open('/api/maychu/trang/','_blank'); if(!w) toast('Trình duyệt chặn mở tab mới – cho phép cửa sổ bật lên rồi bấm lại'); }
/* bản 124 (anh 09/12/2026 "để qua tab nào vẫn thấy tên của mình"): nút tên + ảnh trên THANH TRÊN mọi trang, cả máy tính (trước chỉ điện thoại).
   Máy tính bấm ⇒ hộp Tài khoản của tôi (hồ sơ, đổi mật khẩu, đăng nhập tài khoản khác, thùng rác, quản trị hệ thống, đăng xuất); điện thoại / iPad vẫn mở màn Thêm.
   Bản 127 (anh chốt 09/12/2026): bỏ khối tài khoản ở chân menu trái – mọi thứ đó nằm trong hộp này, chân menu chỉ còn số phiên bản. */
function bamNutVai(){ if(matchMedia('(max-width:900px)').matches){ moThem(); return; } moMenuToi(); }
function moMenuToi(){ const dn=nguoiDN(), u=toi(), o=O(u.org);
  hopNho(`<div class="hang" style="gap:12px;flex-wrap:nowrap;margin-bottom:14px">${anh(u,48)}<div style="min-width:0"><b style="font-size:18px">${esc(u.name)}</b><div>${esc(u.title||'')}${o?' · '+esc(tenNgan(o)):''}</div>${S.me!==dn.id?`<div><b>Đăng nhập: ${esc(dn.name)}</b> – đang xem với vai này</div>`:''}</div></div>
    <div class="menu-toi"><a href="#chuky" onclick="dongHopNho()">👤 Hồ sơ & chữ ký của tôi</a><a onclick="dongHopNho();moDoiMK()">🔑 Đổi mật khẩu</a><a onclick="dongHopNho();moNhatKyLoi()">📋 Nhật ký lỗi máy này</a>${(typeof DB!=='undefined'&&DB.bat)?'<a onclick="dongHopNho();moTabDNKhac()">➕ Đăng nhập tài khoản khác (tab mới)</a>':''}<a href="#thungrac" onclick="dongHopNho()">🗑️ Thùng rác</a>${laQTMC()?'<a onclick="dongHopNho();moTrangMayChu()">🖥️ Tình trạng máy chủ ↗</a>':''}<a onclick="dongHopNho();dangXuat()">🚪 Đăng xuất</a></div>`); }
function moThem(){ const l=(h,ic,ten)=>`<a href="${h}" onclick="dongHop()"><span>${ic}</span><span>${ten}</span></a>`;
  moHop(`<div class="dau"><h2 style="margin:0">Thêm</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
  <div class="the" style="margin-bottom:12px"><div>👤 Đăng nhập: <b>${esc(nguoiDN().name)}</b></div>${duocDoiVai()?`<b style="display:block;margin-top:8px">Xem với vai (chế độ kiểm thử):</b><select class="vaitro" style="width:100%;max-width:none;margin-top:6px;font-size:16px;padding:8px" onchange="dongHop();doiVaiTro(this.value)">${S.users.map(u=>`<option value="${u.id}" ${u.id===S.me?'selected':''}>${esc(u.name)} — ${esc(u.title)}${u.trangThai==='khoa'?' (đã khoá)':''}</option>`).join('')}</select>`:''}
    <div class="hang" style="margin-top:10px"><button class="nut to" onclick="moDoiMK()">🔑 Đổi mật khẩu</button><button class="nut to" onclick="dangXuat()">🚪 Đăng xuất</button>${(typeof DB!=='undefined'&&DB.bat)?'<button class="nut to" onclick="moTabDNKhac()">➕ Tài khoản khác (tab mới)</button>':''}${laQTMC()?`<button class="nut to" onclick="dongHop();moTrangMayChu()">🖥️ Tình trạng máy chủ ↗</button>`:''}</div></div>
  <div class="them-ds">${l('#'+(UI.dxTab||'dexuat'),'📝','Đề nghị, Đề xuất'+(soDXTT()?' ('+soDXTT()+' chờ tôi)':''))}${l('#totrinh','📑','Tờ trình'+(viecTTr().length?' ('+viecTTr().length+' chờ tôi)':''))}${l('#thongbao','🔔','Thông báo'+(soTB()?' ('+soTB()+' chưa đọc)':''))}${l('#lich','📅','Lịch của tôi'+(soLichConLai()?' ('+soLichConLai()+' hôm nay)':''))}${typeof xemLichLD==='function'&&xemLichLD()?l('#lichld','🗓️','Lịch lãnh đạo'+(typeof soDKCho==='function'&&soDKCho()?' ('+soDKCho()+' chờ)':'')):''}${l('#bangtin','📰','Bảng tin nội bộ'+(tinChuaXem()?' ('+tinChuaXem()+' mới)':''))}${l('#huongdan','📘','Hướng dẫn sử dụng – quy định')}${l('#nhansu','👥','Danh bạ & tổ chức')}${l('#chuky','📷','Hồ sơ & chữ ký của tôi'+(toi().anhDD?'':' (chưa có ảnh)'))}${duocChiDao()?l('#chidao','📌','Theo dõi chỉ đạo'):''}${KPI_AN?'':l('#'+(UI.kpiTab||'kpi-cham'),'🎯','KPI')}${l('#thungrac','🗑️','Thùng rác – khôi phục mục đã xoá')}${l('#'+(UI.qtTab||'quantri'),'🛠️','Quản trị hệ thống')}</div>
  <div class="hang" style="margin-top:14px"><b>Cỡ chữ:</b><button class="nut to" onclick="coChu(-1)">A−</button><button class="nut to" onclick="coChu(1)">A+</button></div>
  <div class="ghi-chu" style="margin-top:14px"><b>Cài lên màn hình điện thoại:</b> mở bằng Chrome (Android) → ⋮ → <b>Thêm vào màn hình chính</b>; iPhone mở bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>. Biểu tượng logo Phú Tài hiện như một app.</div><div style="margin-top:10px;font-size:14px">Phiên bản <b>${PB_APP}</b> · cập nhật không xoá dữ liệu đang thử</div></div>`); }
function veMenu(t){
  const qh = S.tasks.filter(x=>laNguoiLam(x) && quaHan(x)).length;
  const cd = soChuaDocTong();
  const a=(k,ten,ic,badge)=>`<a href="#${k}" class="${t===k?'on':''}" title="${ten}"><span>${ic}</span>${ten}${badge||''}</a>`;   /* bản 229: title = tên hiện khi menu thu gọn chỉ còn biểu tượng */
  return a('homnay','Hôm nay','🏠')
   + a('chat','Chat công việc','💬', cd?`<span class="sap" style="background:#c62828">${cd}</span>`:'')
   + a('viec','Giao việc','✅', qh?`<span class="sap" style="background:#c62828">${qh}</span>`:'')
   + a('congvan','Văn bản','📄', (typeof viecCV==='function'&&viecCV().length)?`<span class="sap" style="background:#c62828">${viecCV().length}</span>`:'')
   + `<a href="#${UI.dxTab||'dexuat'}" class="${laDXt(t)?'on':''}" title="Đề nghị, Đề xuất"><span>📝</span>Đề nghị, Đề xuất${soDXTT()?`<span class="sap" style="background:#c62828">${soDXTT()}</span>`:''}</a>`
   + a('totrinh','Tờ trình','📑', (typeof viecTTr==='function'&&viecTTr().length)?`<span class="sap" style="background:#c62828">${viecTTr().length}</span>`:'')
   + (duocChiDao()?a('chidao','Theo dõi chỉ đạo','📌'):'')   /* bản 131: chỉ người được chỉ đạo thấy mục này */
   + `<div class="nhom">Văn phòng</div>`
   + a('thongbao','Thông báo','🔔', soTB()?`<span class="sap" style="background:#c62828">${soTB()}</span>`:'')
   + a('bangtin','Bảng tin nội bộ','📰', (typeof tinChuaXem==='function'&&tinChuaXem())?`<span class="sap" style="background:#c62828">${tinChuaXem()}</span>`:'') + a('lich','Lịch của tôi','📅', (typeof mucNgay==='function'&&soLichConLai())?`<span class="sap" style="background:#0b6e99">${soLichConLai()}</span>`:'') + (typeof xemLichLD==='function'&&xemLichLD()?a('lichld','Lịch lãnh đạo','🗓️', (typeof soDKCho==='function'&&soDKCho())?`<span class="sap" style="background:#c62828">${soDKCho()}</span>`:''):'') + a('nhansu','Danh bạ & tổ chức','👥') + a('chuky','Hồ sơ & chữ ký của tôi','📷')
   + (KPI_AN?'':`<div class="nhom">KPI</div>`
   + `<a href="#${UI.kpiTab||'kpi-cham'}" class="${laKpi(t)?'on':''}" title="KPI"><span>🎯</span>KPI${(()=>{ const n=typeof nguoiXuLyBuoc==='function'?S.cards.filter(c=>c.ky==='2026-Q4'&&nguoiXuLyBuoc(c).includes(S.me)).length:0; return n?`<span class="sap" style="background:#c62828" title="Thẻ KPI chờ tôi xử lý">${n}</span>`:''; })()}</a>`)
   + `<div class="nhom">Quản trị</div>`
   + `<a href="#${UI.qtTab||'quantri'}" class="${laQT(t)?'on':''}" title="Quản trị hệ thống"><span>🛠️</span>Quản trị hệ thống</a>`
   + `<div class="nhom">Trợ giúp</div>` + a('huongdan','Hướng dẫn – quy định','📘');
}
function doiVaiTro(id){ if(!duocDoiVai()){ toast('Chỉ Quản trị hệ thống (bật chế độ kiểm thử) mới xem với vai người khác'); ve(); return; } if(U(id).trangThai==='khoa'){ toast('Tài khoản '+tenNg(id)+' đã bị khoá – không đăng nhập được'); ve(); return; } S.me=id; UI.chatKenh=null; UI.chamCard=null; luu(); if(location.hash!=='#homnay') history.replaceState(null,'',location.pathname+location.search+'#homnay'); ve(); toast('Đang xem với vai: '+tenNg(id)); }

/* số lịch hẹn hôm nay còn lại (chưa qua, chưa xong) */
const soLichConLai = () => typeof mucNgay==='function' ? mucNgay(homNay()).filter(m=>m.k==='hen'&&!xongNgay(m.e,m.d)&&ketThuc(m.e,m.d)>new Date()).length : 0;
/* ---------- việc: tiện ích ---------- */
const TT = {chua:'Chưa làm', dang:'Đang làm', duyet:'Chờ duyệt', xong:'Xong', huy:'Hủy'};
const TT_MAU = {chua:'den', dang:'lam', duyet:'cam', xong:'xanh', huy:'trang'};
/* 1 việc có thể nhiều người làm: assignee = CHỦ TRÌ, phoiHop = người phối hợp */
const nguoiLam = t => [t.assignee,...(t.phoiHop||[])].filter(Boolean);
const laNguoiLam = (t,u=S.me) => nguoiLam(t).includes(u);
/* người THEO DÕI: trưởng / phó phòng không được giao trực tiếp khi giao trong kênh phòng – thấy việc, nhận thông báo, không phải làm */
const laTheoDoi = (t,u=S.me) => (t.theoDoi||[]).includes(u);
const canBo = t => [t.creator,...nguoiLam(t),...(t.theoDoi||[])];
/* trưởng + phó của 1 phòng / đơn vị (phó = người trong đơn vị có chức danh bắt đầu bằng “Phó”) */
function truongPho(oid){ const o=O(oid); if(!o) return []; return [...new Set([o.head,...S.users.filter(u=>u.org===oid&&/^Phó/i.test(u.title||'')).map(u=>u.id),...phoKiem(oid)].filter(Boolean))]; }
/* bản 55: KIÊM NHIỆM — 1 người giữ thêm vị trí ở đơn vị khác (VD Phó TGĐ kiêm Giám đốc công ty / phụ trách 1 ngành).
   Kiêm TRƯỞNG = o.head là người không thuộc đơn vị đó (o.headTen: chức danh kiêm nhiệm, tuỳ chọn) — mọi luồng tìm "người đứng đầu" tự đi đúng người.
   Kiêm PHÓ = o.pho [{u, ten}] — vào truongPho (kênh chat, theo dõi việc…). Đơn vị chính của người đó (u.org) giữ nguyên.
   Cấu hình: Tài khoản → Sửa tài khoản → 🔁 Kiêm nhiệm, hoặc Sơ đồ tổ chức → ✏️ Sửa (chọn trưởng là người đơn vị khác). */
const CHUC_KIEM = { truong:{'Hội đồng quản trị':'Chủ tịch','Phòng':'Trưởng','Đơn vị':'Giám đốc','Ngành':'Phụ trách','Công ty mẹ':'Tổng Giám đốc','Khối':'Phụ trách'}, pho:{'Hội đồng quản trị':'Phó Chủ tịch','Phòng':'Phó','Đơn vị':'Phó Giám đốc','Ngành':'Phó phụ trách','Công ty mẹ':'Phó Tổng Giám đốc','Khối':'Phó phụ trách'} };
const chucKiemMD = (o,vai) => (CHUC_KIEM[vai][o.loai]||(vai==='truong'?'Trưởng':'Phó'))+' '+tenNgan(o);
const phoKiem = oid => ((O(oid)||{}).pho||[]).map(x=>x.u).filter(id=>U(id));
function kiemNhiem(uid){ const u=U(uid); if(!u) return [];
  return S.org.filter(o=>o.head===uid&&o.id!==u.org&&o.loai!=='Khối').map(o=>({o,vai:'truong',ten:o.headTen||chucKiemMD(o,'truong')}))
    .concat(S.org.filter(o=>(o.pho||[]).some(x=>x.u===uid)).map(o=>({o,vai:'pho',ten:(o.pho.find(x=>x.u===uid)||{}).ten||chucKiemMD(o,'pho')})))
    .concat(S.org.filter(o=>(o.phuTrach||[]).some(x=>x.u===uid)).map(o=>({o,vai:'phutrach',ten:(o.phuTrach.find(x=>x.u===uid)||{}).ten||'Phụ trách '+tenNgan(o)}))); }
const TEN_VKN = {truong:'Trưởng', pho:'Phó', phutrach:'Phụ trách'};
const chuKiem = uid => kiemNhiem(uid).map(k=>k.ten).join('; ');
const quaHan = t => t.due && t.due < homNay() && !['xong','huy'].includes(t.status);
function thayViec(t, uidv){ uidv=uidv||S.me; if(laNguoiLam(t,uidv)||laTheoDoi(t,uidv)||t.creator===uidv||(t.cdGoc&&t.cdGoc===uidv)) return true;   /* bản 179: người chỉ đạo gốc thấy mọi việc triển khai từ chỉ đạo của mình */
  const pv=phamVi(uidv); if(nguoiLam(t).some(x=>pv.includes((U(x)||{}).org))) return true; if(t.assigneeOrg && pv.includes(t.assigneeOrg)) return true; return false; }
function nguoiNhanHtml(t){ const ph=t.phoiHop||[]; if(t.assignee) return `${anh(U(t.assignee),20)} ${esc(tenNg(t.assignee))}${ph.length?` <span class="nhan trang" title="Phối hợp: ${esc(ph.map(x=>tenNg(x)).join(', '))}">👥 +${ph.length} phối hợp</span>`:''}`;
  if(t.assigneeOrg) return `<span class="nhan tim">🏢 ${esc(tenNgan(O(t.assigneeOrg)))} – chờ phân công</span>`; return '—'; }
function hanHtml(t){ if(!t.due) return '';
  if(quaHan(t)) return `<span class="nhan do">Quá hạn ${soNgay(t.due,homNay())} ngày</span>`;
  if(t.status==='xong') return `<span class="nhan trang">Hạn ${ngayVN(t.due)}</span>`;
  const n=soNgay(homNay(),t.due); if(n===0) return `<span class="nhan cam">Hạn hôm nay</span>`; if(n===1) return `<span class="nhan cam">Hạn ngày mai</span>`;
  return `<span class="nhan trang">Hạn ${ngayVN(t.due)}</span>`; }
function ghiNhatKy(t,txt){ t.log.push({u:S.me,t:txt,at:new Date().toISOString()}); }
/* bản 70: CHUẨN LUỒNG CÔNG VIỆC
   Chưa làm → Đang làm → (Chờ duyệt) → Xong; Huỷ.
   · Người làm: bắt đầu, báo hoàn thành (người giao khác mình ⇒ Chờ duyệt), rút lại khi đang chờ duyệt.
   · Người giao (hoặc quản trị): duyệt / trả lại (ghi lý do), xác nhận xong, HUỶ (ghi lý do, huỷ luôn việc con còn mở).
   · Việc Xong / Huỷ bị KHOÁ: không sửa, không thêm tệp / việc con / người, không kéo thả, không đổi trạng thái;
     chỉ người giao (hoặc quản trị) bấm “↺ Mở lại” (ghi lý do) mới về Đang làm. Trao đổi vẫn viết được. */
const khoaViec = t => ['xong','huy'].includes(t.status);
const giaoViec = t => t.creator===S.me || laQuanTri(toi());
function loiDoiTT(t, st){ const laNhan=laNguoiLam(t), laGiao=giaoViec(t);
  if(t.status===st) return '';
  if(khoaViec(t)) return (t.status==='xong'?'Việc đã hoàn thành':'Việc đã huỷ')+' – '+(laGiao?'bấm “↺ Mở lại” trong chi tiết việc (ghi lý do) nếu cần làm lại':'chỉ người giao mở lại được');
  if(!laNhan && !laGiao) return 'Chỉ người làm hoặc người giao được đổi trạng thái';
  if(st==='huy' && !laGiao) return 'Chỉ người giao được huỷ việc';
  if(t.status==='duyet'){ if(st==='xong' && !laGiao) return 'Việc đang chờ người giao duyệt';
    if(st==='chua') return 'Việc đang chờ duyệt – người giao bấm “↩ Trả lại” nếu chưa đạt'; }
  return ''; }
/* bản 238 (anh chốt 15/12/2026 "Đồng ý chặn"): việc cha KHÔNG được báo xong / duyệt xong khi còn việc con chưa xong (khác xong, huỷ).
   Tắt được ở Quản trị → Hệ thống → ⚙️ Quy tắc giao việc (S.cauHinhQT.chanViecConMo=false ⇒ chỉ hỏi lại như cũ). Máy chủ cũng chặn. */
const chanViecConMo = () => (S.cauHinhQT||{}).chanViecConMo!==false;
const conMoViec = id => S.tasks.filter(x=>x.parent===id&&!khoaViec(x));
function baoConMoViec(t,conMo){ hopNho(`<div class="hoi-noi"><b style="color:#c62828">⚠ Còn ${conMo.length} việc con chưa xong</b><div style="margin-top:6px">Hoàn thành hoặc huỷ các việc con trước khi báo xong / duyệt “${esc(t.title)}”:</div></div>
  <div style="display:flex;flex-direction:column;gap:4px;margin:8px 0">${conMo.map(x=>`<a class="nut" style="justify-content:flex-start;text-align:left" onclick="dongHopNho();moViec('${x.id}')"><b>${esc(x.title)}</b>&nbsp;· ${esc(tenNg(x.assignee))} · ${TT[x.status]||x.status}</a>`).join('')}</div>
  <div class="hang" style="justify-content:flex-end"><button class="nut chinh" onclick="dongHopNho()">Đã hiểu</button></div>`); }
const baoConMoViecId = id => baoConMoViec(S.tasks.find(x=>x.id===id),conMoViec(id));
function theQuyTacViec(){ const sua=laQTHT(toi()), bat=chanViecConMo();
  return `<div class="the"><h2>⚙️ Quy tắc giao việc</h2><label class="hang" style="align-items:flex-start;gap:8px"><input type="checkbox" ${bat?'checked':''} ${sua?'':'disabled'} onchange="doiChanViecConMo(this.checked)" style="margin-top:4px">
    <span><b>Chặn báo xong khi còn việc con chưa xong</b><br>Bật: việc cha không chuyển được sang Chờ duyệt / Xong khi còn việc con đang mở. Tắt: chỉ hỏi lại.</span></label>${sua?'':'<div class="ghi-chu">Chỉ Quản trị hệ thống chỉnh được.</div>'}</div>`; }
/* bản 268: ⚙️ Quy tắc chat – số giờ người gửi được thu hồi tin (S.cauHinhQT.gioThuHoiTin) */
function theQuyTacChat(){ const sua=laQTHT(toi()), g=gioThuHoiTin();
  return `<div class="the"><h2>⚙️ Quy tắc chat</h2><label class="hang" style="gap:8px;flex-wrap:wrap"><b>Thu hồi tin nhắn trong</b>
    <input type="number" id="qt-gio-th" min="0" max="8760" step="1" value="${g}" ${sua?'':'disabled'} style="width:90px"> <b>giờ</b> kể từ lúc gửi
    ${sua?`<button class="nut chinh" onclick="doiGioThuHoi($('#qt-gio-th').value)">💾 Lưu</button>`:''}</label>
    <div>Quá mốc này người gửi không thu hồi được nữa (máy chủ cũng chặn). Nhập <b>0</b> = không cho thu hồi. Tin chỉ đạo thu hồi trong thẻ chỉ đạo, không theo mốc này.</div>${sua?'':'<div class="ghi-chu">Chỉ Quản trị hệ thống chỉnh được.</div>'}</div>`; }
function doiGioThuHoi(v){ if(!laQTHT(toi())){ toast('Chỉ Quản trị hệ thống chỉnh được'); return; } const g=Math.floor(Number(v));
  if(!Number.isFinite(g)||g<0||g>8760){ toast('Nhập số giờ từ 0 đến 8760'); return; }
  S.cauHinhQT=Object.assign({},S.cauHinhQT||{},{gioThuHoiTin:g}); ghiNK(`Quy tắc chat: thu hồi tin nhắn trong ${g} giờ`); luu(); ve(); toast('Đã lưu'); }
function doiChanViecConMo(v){ if(!laQTHT(toi())){ toast('Chỉ Quản trị hệ thống chỉnh được'); return; } S.cauHinhQT=Object.assign({},S.cauHinhQT||{},{chanViecConMo:!!v});
  ghiNK(`Quy tắc giao việc: ${v?'bật':'tắt'} chặn báo xong khi còn việc con chưa xong`); luu(); ve(); toast('Đã lưu'); }
function datTrangThai(id, st){ const t=S.tasks.find(x=>x.id===id); if(!t) return;
  const laNhan=laNguoiLam(t), laGiao=t.creator===S.me;
  if(t.status===st) return;
  const loi=loiDoiTT(t,st); if(loi){ toast(loi); return; }
  if(st==='huy'){ huyViec(id); return; }
  const conMo=conMoViec(id);
  if((st==='xong'||st==='duyet') && conMo.length && chanViecConMo()){ baoConMoViec(t,conMo); return; }   /* bản 238 */
  if((st==='xong'||st==='duyet') && conMo.length && !datTrangThai.boQua){
    if(!hoi(`Còn ${conMo.length} việc con chưa xong. Vẫn báo hoàn thành việc này?`,()=>{ datTrangThai.boQua=1; try{ datTrangThai(id,st); } finally{ datTrangThai.boQua=0; } })) return; }
  if(st==='xong' && laNhan && !laGiao && !laNguoiLam(t,t.creator)){ st='duyet'; toast('Đã gửi người giao duyệt'); baoTin([t.creator],'viec',`${tenNg(S.me)} báo xong, chờ bạn duyệt: ${t.title}`,{k:'viec',id:t.id}); }
  t.status=st; if(st==='xong') t.doneAt=homNay(); if(st!=='xong') t.doneAt=null; t.huyAt=st==='huy'?homNay():null; if(!t.nhan && laNhan) t.nhan=new Date().toISOString();
  if(['xong','duyet','huy'].includes(st)) baoTin(canBo(t).filter(x=>x!==t.creator||st==='xong'),'viec',`${tenNg(S.me)}: “${t.title}” → ${TT[st]}`,{k:'viec',id:t.id});
  ghiNhatKy(t,'Đổi trạng thái → '+TT[st]); luu(); veLai(); }
function bamHop(e,id){ e.stopPropagation(); const t=S.tasks.find(x=>x.id===id);
  if(khoaViec(t)){ toast(loiDoiTT(t,'dang')); return; }
  if(t.status==='duyet'){ if(giaoViec(t)){ datTrangThai(id,'xong'); if(t.status==='xong') toast('Đã duyệt hoàn thành'); } else toast('Đang chờ người giao duyệt'); return; }
  datTrangThai(id,'xong'); }
function huyViec(id){ const t=S.tasks.find(x=>x.id===id); if(!t) return; const loi=loiDoiTT(t,'huy'); if(loi){ toast(loi); return; }
  const con=S.tasks.filter(x=>x.parent===id&&!khoaViec(x));
  hoiLyDo(`Lý do huỷ việc “${t.title}”?${con.length?` (${con.length} việc con chưa xong cũng huỷ theo)`:''}`, ly=>{ const bay=new Date().toISOString();
    [t,...con].forEach(x=>{ x.status='huy'; x.huyAt=homNay(); x.doneAt=null; x.huyLy=ly; x.comments.push({u:S.me,t:'Huỷ việc: '+ly,at:bay}); ghiNhatKy(x,'Huỷ việc: '+ly); });
    baoTin(canBo(t).filter(x=>x&&x!==S.me),'viec',`${tenNg(S.me)} huỷ việc “${t.title}”: ${ly}`,{k:'viec',id}); luu(); toast('Đã huỷ việc'); veLai(); }); }
function moLaiViec(id){ const t=S.tasks.find(x=>x.id===id); if(!t||!khoaViec(t)) return;
  if(!giaoViec(t)){ toast('Chỉ người giao mở lại được việc'); return; }
  hoiLyDo(`Lý do mở lại việc “${t.title}”?`, ly=>{ const cu=TT[t.status]; t.status='dang'; t.doneAt=null; t.huyAt=null; t.huyLy=null; t.moLai=(t.moLai||0)+1;
    t.comments.push({u:S.me,t:'Mở lại: '+ly,at:new Date().toISOString()}); ghiNhatKy(t,`Mở lại (từ ${cu}): ${ly}`);
    baoTin(canBo(t).filter(x=>x&&x!==S.me),'viec',`${tenNg(S.me)} mở lại việc “${t.title}”: ${ly}`,{k:'viec',id}); luu(); toast('Đã mở lại việc'); veLai(); }); }
function rutBaoXong(id){ const t=S.tasks.find(x=>x.id===id); if(!t||t.status!=='duyet'||!laNguoiLam(t)) return;
  t.status='dang'; ghiNhatKy(t,'Rút lại báo hoàn thành'); luu(); toast('Đã rút lại, việc về Đang làm'); veLai(); }
function thaViec(st){ const id=UI.keo; UI.keo=null; const t=S.tasks.find(x=>x.id===id); if(!t||t.status===st) return;
  if(t.status==='duyet'&&st==='dang'){ if(giaoViec(t)) traLai(id); else if(laNguoiLam(t)) rutBaoXong(id); else toast(loiDoiTT(t,st)); return; }
  datTrangThai(id,st); }
/* nút trạng thái trong chi tiết việc: theo vai, không cho chọn bừa */
function nutTrangThai(t){ const id=t.id, laNhan=laNguoiLam(t), laGiao=giaoViec(t), b=[];
  if(khoaViec(t)){ if(laGiao) b.push(`<button class="nut nho" onclick="moLaiViec('${id}')">↺ Mở lại</button>`); }
  else if(t.status==='duyet'){
    if(laGiao){ const cm=chanViecConMo()?conMoViec(id):[];
      b.push(cm.length?`<button class="nut nho" style="opacity:.5" title="Còn ${cm.length} việc con chưa xong" onclick="baoConMoViecId('${id}')">✔ Duyệt hoàn thành</button><b style="color:#c62828">Còn ${cm.length} việc con chưa xong</b>`:`<button class="nut xanh nho" onclick="datTrangThai('${id}','xong')">✔ Duyệt hoàn thành</button>`,`<button class="nut nho" onclick="traLai('${id}')">↩ Trả lại</button>`); }
    else if(laNhan) b.push(`<button class="nut nho" onclick="rutBaoXong('${id}')">↶ Rút lại báo xong</button>`); }
  else { if(laNhan&&t.status==='chua') b.push(`<button class="nut chinh nho" onclick="datTrangThai('${id}','dang')">▶ Bắt đầu làm</button>`);
    if(laNhan) b.push(`<button class="nut xanh nho" onclick="datTrangThai('${id}','xong')">✔ ${laGiao||laNguoiLam(t,t.creator)?'Hoàn thành':'Báo hoàn thành'}</button>`);
    else if(laGiao) b.push(`<button class="nut xanh nho" onclick="datTrangThai('${id}','xong')">✔ Xác nhận xong</button>`);
    if(laNhan&&t.status==='dang') b.push(`<button class="nut nho" onclick="datTrangThai('${id}','chua')">⏸ Về chưa làm</button>`);
    if(laGiao) b.push(`<button class="nut nho do-chu" onclick="huyViec('${id}')">✖ Huỷ việc</button>`); }
  const buoc=['chua','dang','duyet','xong'];
  const tt=t.status==='huy'?`<div class="tt-buoc"><span class="on huy">✖ Đã huỷ${t.huyAt?' ngày '+ngayVN(t.huyAt):''}</span></div>`
    :`<div class="tt-buoc">${buoc.map((x,i)=>`<span class="${t.status===x?'on':buoc.indexOf(t.status)>i?'qua':''}">${TT[x]}</span>`).join('<i>›</i>')}</div>`;
  const ghi=khoaViec(t)?`<div class="kiem">🔒 ${t.status==='xong'?`Việc đã hoàn thành${t.doneAt?' ngày '+ngayVN(t.doneAt):''}`:'Việc đã huỷ'+(t.huyLy?': '+esc(t.huyLy):'')} – đã khoá, không sửa / đổi trạng thái được.${laGiao?' Cần làm lại thì bấm “↺ Mở lại” và ghi lý do.':' Cần làm lại thì báo người giao mở lại.'}</div>`:'';
  return `${tt}${ghi}${b.length?`<div class="nhom-nut" style="margin-bottom:14px">${b.join('')}</div>`:'<div style="margin-bottom:10px"></div>'}`; }
function veLai(){ const giu=$('#ngan')?.dataset.viec; ve(); if(giu) moViec(giu); }

/* ---------- chọn người nhận (dùng chung cho giao việc & chỉ đạo) ---------- */
let _chonCb=null, _chonDs=[];
/* bản 286 (anh 16/12/2026 "tôi chỉ đạo được các sếp à, có nên chặn phần này ko" – "Làm cả hai"): chan(n) trả lý do ⇒ ô tick bị khoá,
   ghi chú cạnh tên (cấp trên / ngang cấp – nhắn tin hoặc trình tờ trình). Không bỏ khỏi danh sách để vẫn tra được người. */
let _chonChan = null;
const lyChanChon = (t,id) => { try{ return _chonChan ? (_chonChan({t,id})||'') : ''; }catch(e){ return ''; } };
function chonNguoiNhan(dsBanDau, cb, tieuDe, chan){ _chonCb=cb; _chonChan=typeof chan==='function'?chan:null; _chonDs=dsBanDau.slice(); moHop(`<div class="dau"><h2 style="margin:0">${tieuDe||'Chọn người nhận'}</h2><span class="phai" style="margin-left:auto"></span><button class="nut" onclick="dongHop()">Đóng</button></div>
  <div class="than"><input class="tim" id="chon-tim" placeholder="Gõ tên người, phòng, đơn vị… (ví dụ: thắng lợi kế toán)" oninput="veChon()" style="width:100%;border:1px solid var(--vien);border-radius:6px;padding:8px">
  <div id="chon-da" class="hang" style="margin:8px 0"></div>
  <div class="ghi-chu" style="margin-bottom:6px"><b>Mẹo:</b> tick ô đơn vị = giao cho cả đơn vị, trưởng đơn vị nhận và phân tiếp. Bấm <b>"+ từng người"</b> = mỗi thành viên nhận một việc riêng.</div>
  <div id="chon-ds"></div></div>
  <div class="chan"><span id="chon-dem" style="margin-right:auto;font-weight:600"></span><button class="nut chinh" onclick="xongChon()">Xong</button></div>`); veChon(); setTimeout(()=>$('#chon-tim')?.focus(),30); }
function khopTim(txt, q){ if(!q) return true; const bo=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
  const t=bo(txt); return bo(q).split(/\s+/).filter(Boolean).every(w=>t.includes(w)); }
function veChon(){ const q=$('#chon-tim')?.value||''; const co=(t,id)=>_chonDs.some(x=>x.t===t&&x.id===id);
  let h=''; const duyet=(id,cap)=>{ const o=O(id); const ten=o.name+' '+(O(o.parent)?O(o.parent).name:'');
    const mem=xepCD(thanhVien(id),id); const hienDv=khopTim(ten,q); const memHien=mem.filter(u=>khopTim(u.name+' '+u.title+' '+ten,q));
    if(hienDv||memHien.length){ const lo=lyChanChon('o',id), coNg=mem.some(u=>!lyChanChon('u',u.id));
      h+=`<div class="muc dv" style="padding-left:${6+cap*16}px"><input type="checkbox" ${co('o',id)?'checked':''} ${lo&&!co('o',id)?'disabled':''} onchange="batChon('o','${id}')"> 🏢 ${esc(o.name)} <span class="loai nhan trang">${o.loai}</span>${lo?` <span style="font-size:13px;font-weight:600;margin-left:4px">🔒 ${esc(lo)}</span>`:''}
      ${mem.length&&coNg?`<button class="nut-chu" style="margin-left:auto" onclick="chonTungNguoi('${id}')">+ từng người</button>`:''}</div>`;
      (q?memHien:mem).forEach(u=>{ const lu=lyChanChon('u',u.id); h+=`<div class="muc" style="padding-left:${30+cap*16}px"><input type="checkbox" ${co('u',u.id)?'checked':''} ${lu&&!co('u',u.id)?'disabled':''} onchange="batChon('u','${u.id}')"> ${anh(u,20)} ${esc(u.name)} <span>– ${esc(u.title)}</span>${lu?` <span style="font-size:13px;font-weight:600;margin-left:4px">🔒 ${esc(lu)}</span>`:''}</div>`; }); }
    con(id).forEach(c=>duyet(c.id,cap+1)); };
  duyet('PT',0); $('#chon-ds').innerHTML=h||'<div>Không tìm thấy.</div>';
  $('#chon-da').innerHTML=_chonDs.map(x=>`<span class="nhan lam">${x.t==='o'?'🏢 '+esc(tenNgan(O(x.id))):esc(tenNg(x.id))} <a onclick="batChon('${x.t}','${x.id}')">✕</a></span>`).join('');
  $('#chon-dem').textContent=_chonDs.length?`Đã chọn ${_chonDs.length} nơi nhận — mỗi nơi một việc riêng`:'Chưa chọn ai (để trống = giao cho chính mình)'; }
function batChon(t,id){ const i=_chonDs.findIndex(x=>x.t===t&&x.id===id); if(i>=0) _chonDs.splice(i,1); else { const l=lyChanChon(t,id); if(l){ toast('Không chọn được: '+l); veChon(); return; } _chonDs.push({t,id}); } veChon(); }
function chonTungNguoi(oid){ thanhVien(oid).forEach(u=>{ if(!_chonDs.some(x=>x.t==='u'&&x.id===u.id)&&!lyChanChon('u',u.id)) _chonDs.push({t:'u',id:u.id}); }); veChon(); }
function xongChon(){ const cb=_chonCb; _chonChan=null; dongHop(); cb && cb(_chonDs.slice()); }
function tenDsNhan(ds){ if(!ds.length) return 'Chính tôi'; if(ds.length===1){ const x=ds[0]; return x.t==='o'?'🏢 '+tenNgan(O(x.id)):tenNg(x.id); } return ds.every(x=>x.t==='u')?ds.length+' người: '+ds.map(x=>tenNg(x.id).split(' ').slice(-1)[0]).join(', '):ds.length+' nơi nhận'; }

/* Nơi nhận là cả 1 phòng/đơn vị = việc chung, TRƯỞNG đơn vị nhận rồi phân công lại.
   Chặn: giao việc chung cho đơn vị mà chính mình là trưởng (việc quay về chính mình). */
/* bản 201 (anh 14/12/2026: "ở cấp phòng ban mà có nút giao việc cho hdqt là ko hợp lý"): không giao việc NGƯỢC lên cấp trên –
   đơn vị cấp trên của mình (HĐQT, Ban TGĐ, Cơ quan Công ty… với người ở phòng), người thuộc thẳng các đơn vị đó và chuỗi quản lý của mình.
   Đồng nghiệp / đơn vị ngang vẫn giao (nhờ) được như cũ. */
function capTrenDVGV(uidv=S.me){ const s=new Set(), u=U(uidv); let o=u&&O(u.org), n=0;
  while(o&&o.parent&&n++<20){ o=O(o.parent); if(!o||!o.id) break; s.add(o.id); } return s; }
function giaoDuocGV(n,uidv=S.me){ const tren=capTrenDVGV(uidv); if(n.t==='o') return !tren.has(n.id);
  const x=U(n.id); if(!x||!x.id) return false; if(typeof chuoiCapTrenCD==='function'&&chuoiCapTrenCD(uidv).has(n.id)) return false; return !tren.has(x.org); }
const chanGiaoGV = n => (n.t==='u'&&n.id===S.me)||giaoDuocGV(n) ? '' : 'cấp trên – nhắn tin hoặc trình tờ trình';
function loiCapTrenGV(ds){ const sai=(ds||[]).filter(n=>!(n.t==='u'&&n.id===S.me)&&!giaoDuocGV(n));
  return sai.length?'Không giao việc cho cấp trên: '+sai.map(n=>n.t==='u'?(tenNg(n.id)||''):tenNgan(O(n.id))).join(', ')+'. Cần báo / xin ý kiến thì nhắn tin hoặc trình qua tờ trình.':''; }
function loiNoiNhan(ds){ const o=ds.find(n=>n.t==='o'&&O(n.id).head===S.me);
  return o?`Anh/chị đang là trưởng ${tenNgan(O(o.id))}: giao “cả phòng” thì việc quay về chính mình. Bỏ ${tenNgan(O(o.id))} và chọn người cụ thể trong phòng.`:''; }
/* Nhắc: vừa chọn cả phòng vừa chọn người trong phòng đó → thành 2 việc riêng */
function nhacTrung(ds){ const o=ds.filter(n=>n.t==='o'); const trung=ds.filter(n=>n.t==='u'&&o.some(x=>cayDuoi(x.id).includes((U(n.id)||{}).org)));
  return trung.length?`Đã chọn cả ${o.map(x=>tenNgan(O(x.id))).join(', ')} lẫn ${trung.map(n=>tenNg(n.id)).join(', ')} (người trong phòng đó) – sẽ thành các việc riêng. Chỉ cần người cụ thể làm thì bỏ dòng phòng.`:''; }
function taoViec(title, ds, due, priority, x={}){ if(!ds.length) ds=[{t:'u',id:S.me}]; const ids=[];
  if(x.chung && ds.length>1 && ds.every(n=>n.t==='u')) ds=[{t:'u',id:ds[0].id,ph:ds.slice(1).map(n=>n.id)}];   /* 1 việc chung: người đầu chủ trì */
  const dot=ds.length>1?uid('d'):null;   /* bản 54: cùng 1 lần giao cho nhiều nơi ⇒ chung mã đợt, danh sách gom thành 1 dòng */
  ds.forEach(n=>{ const t={id:uid('w'),title,desc:x.desc||'',creator:S.me,assignee:n.t==='u'?n.id:null,assigneeOrg:n.t==='o'?n.id:null,phoiHop:n.ph||[],theoDoi:(x.theoDoi||[]).filter(u=>u!==(n.t==='u'?n.id:O(n.id).head)&&!(n.ph||[]).includes(u)),due:due||null,status:'chua',priority:priority||'tb',parent:x.parent||null,kpi:x.kpi||null,repeat:x.repeat||null,doneAt:null,created:new Date().toISOString(),comments:[],log:[],files:(x.files||[]).map(f=>({...f})),tuChat:x.tuChat||null,nhan:n.t==='u'&&n.id===S.me?new Date().toISOString():null,...(x.them||{})};   /* bản 179: x.them = trường riêng (triển khai: tkTu, cdGoc) – có ngay từ lần ghi đầu để máy chủ kiểm */
    if(t.theoDoi.length) baoTin(t.theoDoi,'viec',`${tenNg(S.me)} giao “${title}” cho ${n.t==='u'?tenNg(n.id):tenNgan(O(n.id))} – bạn được gán theo dõi`,{k:'viec',id:t.id});
    if(dot) t.dot=dot;
    ghiNhatKy(t,'Tạo việc, giao cho '+(n.t==='u'?tenNg(n.id)+(n.ph?' (chủ trì), phối hợp: '+n.ph.map(i=>tenNg(i)).join(', '):''):tenNgan(O(n.id)))); S.tasks.push(t); ids.push(t.id);
    baoTin(n.t==='u'?[n.id,...(n.ph||[])]:[O(n.id).head],'viec',`${tenNg(S.me)} giao việc: ${title}`+(due?` (hạn ${ngayVN(due)})`:''),{k:'viec',id:t.id}); });
  luu(); return ids; }

/* ---------- TRANG: Hôm nay ---------- */
function trangHomNay(){
  const u=toi(), hn=homNay();
  const viecToi=S.tasks.filter(t=>laNguoiLam(t) && !['xong','huy'].includes(t.status));
  const qh=viecToi.filter(quaHan), homnay=viecToi.filter(t=>t.due===hn);
  const cxl=dsChoXuLy(), tuy=hnTuy(), bat=k=>tuy.bat[k];
  /* bản 68–69: 3 ô số; 2 cột TRÁI (Lịch hôm nay, Chat, Việc của tôi…) · PHẢI (thẻ cần trả lời, Phòng tôi, Bảng tin…).
     Bản 69: MỖI NGƯỜI TỰ CHỌN thẻ hiện + thứ tự (⚙️ Tuỳ chỉnh) — lưu S.hnTuy[uid]; chưa chỉnh thì theo mặc định HN_THE.
     Điện thoại / iPad (1 cột): thẻ cần trả lời ngay dưới ô số. */
  const ttin=bat('ttin')?`${theLoiMoiHop()}${theSepHomNay()}${theThuKyHomNay()}`:'';
  const ctx={viecToi, ttin, daChinh:!!tuy.daChinh}, cot=c=>tuy.thu.filter(k=>HN_THE[k]&&HN_THE[k].cot===c&&bat(k)).map(k=>HN_THE[k].ve(ctx)).join('');
  const cardToi=bat('oKpi')?S.cards.find(c=>c.id===`u:${S.me}:2026-Q4`):null, kq=cardToi?ketQuaCaNhan(cardToi):null;
  return `${bangAnhDD()}${typeof bangDayTB==='function'?bangDayTB():''}<div class="hang hn-chao" style="margin-bottom:14px"><div class="hn-ten"><h1>Chào ${xungHo(u)}${esc(u.name)}</h1><div class="hn-chuc">${esc(u.title)} · ${esc(tenNgan(O(u.org)))}</div></div>
    <div style="margin-left:auto" class="hang hn-nut"><button class="nut to" onclick="moTuyHN()" title="Tuỳ chỉnh: chọn thẻ hiện trên trang Hôm nay của bạn">⚙️<span class="chu-nut"> Tuỳ chỉnh</span></button><button class="nut to" onclick="moNhanToi()" title="Nhắn tới…">💬<span class="chu-nut"> Nhắn tới…</span></button><button class="nut chinh to an-dt" onclick="moGiaoViec('')">＋ Giao việc</button></div></div>
  <div class="luoi ${bat('oKpi')?'luoi-4':'luoi-3'} hn-so">
    <div class="the o-so do" onclick="UI.viecTab='cuatoi';UI.viecLoc='quahan';location.hash='#viec'"><span class="ten">Việc quá hạn của tôi</span><span class="so-lon">${qh.length}</span><span class="mo-ta">Bấm để xem</span></div>
    <div class="the o-so cam" onclick="UI.viecTab='cuatoi';UI.viecLoc='homnay';location.hash='#viec'"><span class="ten">Việc hạn hôm nay</span><span class="so-lon">${homnay.length}</span><span class="mo-ta">${viecToi.length} việc đang mở</span></div>
    <div class="the o-so tim" onclick="moChoXuLy()"><span class="ten">Chờ tôi xử lý</span><span class="so-lon">${cxl.n}</span><span class="mo-ta">${cxl.n?'Bấm để xử lý':'Không có gì chờ'}</span></div>
    ${bat('oKpi')?`<div class="the o-so xanh" onclick="UI.chamCard='u:${S.me}:2026-Q4';location.hash='#kpi-cham'"><span class="ten">KPI Quý IV (dự kiến)</span><span class="so-lon">${kq?so(kq.tong,1)+'%':'—'}</span><span class="mo-ta">${kq?`<b>${kq.xepLoai}</b>`:'Chưa có thẻ KPI cá nhân'}</span></div>`:''}
  </div>
  ${theCapNhatMoi()}<div class="cach"></div>
  ${bat('ttin')?`<div class="chi-dt hn-ttin">${ttin||theTrongHN('📩 Cần trả lời','Không có việc cần xử lý.')}</div>`:''}
  <div class="luoi luoi-2"><div class="luoi" id="cot-trai">${cot('trai')||'<div class="the">Cột này trống – bấm <b>⚙️ Tuỳ chỉnh</b> để thêm thẻ.</div>'}</div>
    <div class="luoi">${cot('phai')}</div></div>`;
}
/* bản 69: TUỲ CHỈNH TRANG HÔM NAY — danh mục thẻ; mac = bật mặc định; chi = chỉ ai dùng được (ẩn khỏi danh sách nếu không) */
/* bản 205 (anh 14/12/2026: "cố định đầu mục, vd thẻ cần trả lời nếu không có thì vẫn để và báo không có việc cần xử lý"):
   thẻ đang bật LUÔN hiện tiêu đề; trống thì 1 dòng báo – không tự ẩn nữa (trừ thẻ không thuộc vai: chi()). */
const theTrongHN = (tieuDe, cau, link) => `<div class="the"><div class="dau-the"><h2>${tieuDe}</h2>${link?`<div class="phai">${link}</div>`:''}</div><div class="hn-trong">${cau}</div></div>`;
const HN_THE = {
  lich:   {ten:'📅 Lịch hôm nay', cot:'trai', mac:1, ve:()=>theLichHomNay()},
  tamung: {ten:'💼 Tạm ứng tôi còn nợ', cot:'trai', mac:1, ve:()=>(typeof theTamUngToi==='function'&&theTamUngToi())||theTrongHN('💼 Tạm ứng – tôi còn nợ Công ty','Không có khoản tạm ứng nào phải hoàn.')},   /* bản 81: ngay dưới Lịch hôm nay để điện thoại thấy sớm */
  chat:   {ten:'💬 Chat – tin chưa đọc', cot:'trai', mac:1, ve:()=>`<div class="the"><div class="dau-the"><h2>💬 Chat – tin chưa đọc</h2><div class="phai"><a href="#chat">Mở chat →</a></div></div>${tomTatChat()}</div>`},
  viec:   {ten:'✅ Việc của tôi sắp tới', cot:'trai', mac:1, ve:c=>theViecSapToi(c.viecToi)},
  tuan:   {ten:'📆 Lịch tuần này', cot:'trai', mac:0, ve:()=>theLichTuan()},
  cxl:    {ten:'📥 Danh sách Chờ tôi xử lý', cot:'trai', mac:0, ve:()=>{ const x=dsChoXuLy(); return `<div class="the"><div class="dau-the"><h2>📥 Chờ tôi xử lý (${x.n})</h2></div>${x.h||'<div>Không có gì chờ xử lý.</div>'}</div>`; }},
  ttin:   {ten:'📩 Thẻ cần trả lời (lời mời họp, thư ký xếp lịch)', cot:'phai', mac:1, ve:c=>`<div class="an-dt luoi">${c.ttin||theTrongHN('📩 Cần trả lời','Không có việc cần xử lý.')}</div>`},
  donvi:  {ten:'👥 Phòng tôi hôm nay (người tôi quản lý)', cot:'phai', mac:1, chi:()=>donViDungDau(S.me).length||phuTrachCua(S.me).length, ve:()=>theDonViHomNay()},
  bangtin:{ten:'📰 Bảng tin nội bộ', cot:'phai', mac:1, ve:()=>theBangTinHomNay()||theTrongHN('📰 Bảng tin nội bộ','Chưa có tin nào.','<a href="#bangtin">Xem tất cả →</a>')},
  kpi:    {ten:'🎯 KPI của tôi – Quý IV', cot:'phai', mac:0, ve:()=>{ const c=S.cards.find(c=>c.id===`u:${S.me}:2026-Q4`); return c&&c.rows.length?`<div class="the"><div class="dau-the"><h2>🎯 KPI của tôi – Quý IV/2026</h2><div class="phai"><a onclick="UI.chamCard='${c.id}';location.hash='#kpi-cham'">Chi tiết →</a></div></div>
      ${c.rows.map(r=>{const k=K(r.code); const d=diemDong(c,r); return `<div style="margin-bottom:8px"><div class="hang"><b style="flex:1">${esc(k.name)}</b><span>${d==null?'—':so(d,1)+'%'}</span></div><div class="thanh"><i class="${d==null?'':d>=100?'xanh':d>=80?'':'do'}" style="width:${Math.min(100,d||0)}%"></i></div></div>`;}).join('')}</div>`:`<div class="the"><h2 style="margin-top:0">🎯 KPI của tôi</h2><div>Chưa có thẻ KPI cá nhân quý này.</div></div>`; }},
  hankpi: {ten:'🗓️ Hạn KPI sắp tới', cot:'phai', mac:0, ve:()=>{ const hn=homNay(); return `<div class="the"><div class="dau-the"><h2>🗓️ Hạn KPI sắp tới</h2></div>
      ${(S.lich||[]).filter(l=>l.ngay>=hn).slice(0,6).map(l=>{const n=soNgay(hn,l.ngay); return `<div class="hang" style="padding:6px 0;border-bottom:1px solid #eef1f4"><span class="nhan ${n<=7?'cam':'trang'}" style="min-width:86px;text-align:center">${ngayVN(l.ngay)}</span><div style="flex:1"><b>${esc(l.ten)}</b><div class="mo-ta">${esc(l.ai)} · còn ${n} ngày</div></div></div>`;}).join('')||'<div>Không có hạn KPI sắp tới.</div>'}</div>`; }},
};
const HN_O_KPI = '🎯 Ô số KPI Quý (dự kiến) cạnh 3 ô số';
function hnTuy(uid=S.me){ const g=(S.hnTuy||{})[uid], bat={}, thu=Object.keys(HN_THE).slice();
  Object.entries(HN_THE).forEach(([k,v])=>bat[k]=!!v.mac); bat.oKpi=false;
  /* bản 204 (anh 14/12/2026): HĐQT / Ban TGĐ MẶC ĐỊNH KHÔNG hiện thẻ "người tôi quản lý" – Hôm nay của sếp chỉ là việc của sếp, thư ký,
     những gì gửi tới sếp. Sếp vẫn tự bật lại được ở ⚙️ Tuỳ chỉnh (cờ donviV: đã qua bản này, lựa chọn lưu sau đó được tôn trọng). */
  const sepCao=laSepCaoHN(U(uid)), bgd=laBGDHN(U(uid));
  /* bản 206 (anh 14/12/2026: "Ban giám đốc mà để màn hình tạm ứng còn nợ, bỏ mặc định này"): BGĐ (HĐQT, Ban TGĐ, GĐ / PGĐ đơn vị)
     mặc định TẮT thẻ Tạm ứng còn nợ; cờ tamungV: lựa chọn lưu sau bản này được tôn trọng */
  if(!g){ if(sepCao) bat.donvi=false; if(bgd) bat.tamung=false; return {bat,thu,daChinh:false}; }
  Object.assign(bat,g.bat||{}); if(sepCao&&!g.donviV) bat.donvi=false; if(bgd&&!g.tamungV) bat.tamung=false; if(KPI_AN){ bat.oKpi=false; bat.kpi=false; bat.hankpi=false; } const t=(g.thu||[]).filter(k=>HN_THE[k]); return {bat, thu:[...t,...thu.filter(k=>!t.includes(k))], daChinh:true}; }
function luuTuyHN(f){ S.hnTuy=S.hnTuy||{}; const t=hnTuy(); f(t); S.hnTuy[S.me]={bat:t.bat,thu:t.thu,donviV:1,tamungV:1}; luu(); ve(); moTuyHN(); }
const batTatHN = k => luuTuyHN(t=>t.bat[k]=!t.bat[k]);
function doiThuHN(k,b){ luuTuyHN(t=>{ const c=HN_THE[k].cot, cung=t.thu.filter(x=>HN_THE[x].cot===c), i=cung.indexOf(k), j=i+b; if(j<0||j>=cung.length) return;
  const a=t.thu.indexOf(cung[i]), z=t.thu.indexOf(cung[j]); [t.thu[a],t.thu[z]]=[t.thu[z],t.thu[a]]; }); }
function macDinhHN(){ if(S.hnTuy) delete S.hnTuy[S.me]; luu(); ve(); moTuyHN(); toast('Đã về bố cục mặc định'); }
function moTuyHN(){ const t=hnTuy(), dsCot=c=>t.thu.filter(k=>HN_THE[k].cot===c&&!(KPI_AN&&['kpi','hankpi'].includes(k))&&(!HN_THE[k].chi||HN_THE[k].chi()));
  const dong=(k,i,n)=>`<div class="tuy-dong"><label><input type="checkbox" ${t.bat[k]?'checked':''} onchange="batTatHN('${k}')"> ${esc(HN_THE[k].ten)}</label>
    <span class="tuy-nut"><button class="nut nho" ${i?'':'disabled'} onclick="doiThuHN('${k}',-1)" title="Lên">↑</button><button class="nut nho" ${i<n-1?'':'disabled'} onclick="doiThuHN('${k}',1)" title="Xuống">↓</button></span></div>`;
  const khoi=(c,ten)=>{ const a=dsCot(c); return `<div class="tuy-cot"><h3>${ten}</h3>${a.map((k,i)=>dong(k,i,a.length)).join('')}</div>`; };
  moHop(`<div class="dau"><h2 style="margin:0">⚙️ Tuỳ chỉnh trang Hôm nay của bạn</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Xong</button></div>
    <div class="than"><div style="margin-bottom:8px">Tích thẻ muốn hiện, bấm ↑ ↓ để đổi thứ tự. Chỉ áp cho <b>riêng bạn</b>, người khác không đổi. Trên điện thoại: cột trái hiện trước, cột phải sau.</div>
      ${KPI_AN?'':`<div class="tuy-dong"><label><input type="checkbox" ${t.bat.oKpi?'checked':''} onchange="batTatHN('oKpi')"> ${HN_O_KPI}</label></div>`}
      <div class="tuy-luoi">${khoi('trai','Cột trái')}${khoi('phai','Cột phải')}</div>
      <div style="margin-top:10px"><button class="nut" onclick="macDinhHN()">↺ Về mặc định</button></div></div>`); }
/* bản 69: 2 thẻ cho Hôm nay khỏi trống với vai thường —
   ✅ Việc của tôi sắp tới (mọi người): tối đa 5 việc đang mở, quá hạn lên đầu rồi theo hạn gần nhất.
   👥 Phòng tôi hôm nay (người đứng đầu / phụ trách): mỗi người 1 dòng – việc đang làm, quá hạn, ai chưa có việc; chỉ hiện khi không có thẻ lời mời / thư ký. */
function theViecSapToi(viecToi){ const hn=homNay(), k=t=>quaHan(t)?0:t.due?1:2;
  const ds=viecToi.slice().sort((a,b)=>k(a)-k(b)||(a.due||'').localeCompare(b.due||'')).slice(0,5);
  return `<div class="the"><div class="dau-the"><h2>✅ Việc của tôi sắp tới</h2><div class="phai"><a onclick="UI.viecTab='cuatoi';UI.viecLoc='tatca';location.hash='#viec'">Tất cả ${viecToi.length} việc →</a></div></div>
    ${ds.map(t=>`<div class="dong-viec" onclick="moViec('${t.id}')"><span>${quaHan(t)?'⏰':t.due===hn?'📌':'✅'}</span><div class="ten"><div class="t mot-dong">${esc(t.title)}</div><div class="phu">${hanHtml(t)||'Chưa đặt hạn'}${t.creator&&t.creator!==S.me&&U(t.creator)?' · giao bởi '+esc(tenNg(t.creator)):''}</div></div></div>`).join('')||'<div style="padding:6px 0">Không có việc nào đang mở. 👍</div>'}</div>`; }
const laSepCaoHN = u => !!u && hangCD(u) < 5;   /* Chủ tịch / Phó CT / TV HĐQT / TGĐ / Phó TGĐ */
/* bản 206: Ban giám đốc = HĐQT / Ban TGĐ + Giám đốc, Phó giám đốc, người đứng đầu đơn vị (loại Đơn vị) */
const laBGDHN = u => !!u && (hangCD(u) <= 11 || donViDungDau(u.id).some(o=>o.loai==='Đơn vị'));
/* bản 204: thẻ chỉ liệt kê CẤP QUẢN LÝ dưới mình (người đứng đầu / phụ trách đơn vị, giám đốc, phó, trưởng, phó, quản đốc, KTT);
   chỉ khi phạm vi không có ai cấp quản lý (VD trưởng phòng chỉ có nhân viên) mới liệt kê từng người */
const laCapQLHN = u => donViDungDau(u.id).length>0 || phuTrachCua(u.id).length>0 || hangCD(u) <= 14;
function theDonViHomNay(){ const dv=donViDungDau(S.me).concat(phuTrachCua(S.me)); if(!dv.length) return '';
  const tat0=nguoiQuanLy(); if(!tat0.length) return ''; const ql=tat0.filter(r=>laCapQLHN(r.u)), chiQL=ql.length>0, tat=chiQL?ql:tat0;
  const qh=tat.reduce((s,r)=>s+r.qh,0), trong=chiQL?0:tat.filter(r=>!r.mo).length;
  const ten=dv.length===1?tenNgan(dv[0]):'Người tôi quản lý', moi=`UI.viecTab='phamvi';UI.viecNguoi=null;location.hash='#viec'`;
  return `<div class="the"><div class="dau-the"><h2>👥 ${esc(ten)} hôm nay</h2><div class="phai"><a onclick="${moi}">Xem tất cả →</a></div></div>
    <div class="dv-tom"><b>${tat.length}</b> ${chiQL?'trưởng / phó cấp dưới':'người'} · ${qh?`<b class="chu-do">${qh} việc quá hạn</b>`:'không ai quá hạn'}${trong?` · <b>${trong}</b> người chưa có việc`:''}</div>
    ${tat.slice(0,5).map(r=>`<div class="dong-viec" onclick="UI.viecTab='phamvi';UI.viecNguoi='${r.u.id}';location.hash='#viec'">${anh(r.u,26)}<div class="ten"><div class="t mot-dong">${esc(r.u.name)}</div><div class="phu mot-dong">${esc(r.u.title||'')}</div></div>
      <div class="dv-so">${typeof nghiNgay==='function'&&nghiNgay(homNay(),r.u.id).some(n=>n.tt==='duyet')?'<span class="nhan den">🌴 nghỉ</span>':''}${r.qh?`<span class="nhan do">${r.qh} quá hạn</span>`:''}${r.mo?`<span class="nhan trang">${r.mo} đang làm</span>`:'<span class="nhan trang">chưa có việc</span>'}</div></div>`).join('')}
    ${tat.length>5?`<div style="padding-top:6px"><a onclick="${moi}">+ ${tat.length-5} người nữa →</a></div>`:''}</div>`; }
/* bản 68: CHỜ TÔI XỬ LÝ — gom công văn, đề nghị thanh toán, tờ trình, chỉ đạo chưa nhận, việc chờ duyệt / phân công, KPI; mở trong hộp từ ô số */
function dsChoXuLy(){
  const choDuyet=S.tasks.filter(t=>t.status==='duyet'&&t.creator===S.me);
  const choPhan=S.tasks.filter(t=>!t.assignee&&t.assigneeOrg&&O(t.assigneeOrg).head===S.me&&t.status!=='xong');
  const chuaNhan=S.tasks.filter(t=>t.tuChat&&laNguoiLam(t)&&!t.nhan&&t.status!=='xong');
  const ghCho=S.tasks.filter(t=>choGH(t)&&t.creator===S.me&&!khoaViec(t));
  const kpiCho=KPI_AN?[]:S.cards.filter(c=>c.ky==='2026-Q4'&&nguoiXuLyBuoc(c).includes(S.me));
  const cvCho=viecCV(), ttCho=viecTT(), trCho=viecTTr(), D='dongHop();', ngCho=typeof nghiChoToi==='function'?nghiChoToi():[], dxCho=typeof viecDX==='function'?viecDX():[];
  const h=[
    ...ngCho.map(n=>dongNghiCho(n,D)),
    ...dxCho.map(x=>dongDXCho(x,D)),
    ...cvCho.map(x=>`<div class="dong-viec" onclick="${D}moCV('${x.c.id}')"><span>${x.c.kind==='den'?'📥':x.c.kind==='di'?'📤':'📄'}</span><div class="ten"><div class="t">${x.ten}: ${esc(x.c.trich)}</div><div class="phu">${x.c.khan!=='thuong'?`<span class="nhan do">${KHAN[x.c.khan]}</span>`:''}<b>${soCV(x.c)}</b>${x.o?' · '+esc(tenNgan(O(x.o))):''}${x.c.canPH&&x.o?' · hạn phản hồi '+ngayVN(x.c.hanPH):''}</div></div><button class="nut nho">Mở</button></div>`),
    ...ttCho.map(x=>`<div class="dong-viec" onclick="${D}location.hash='#thanhtoan';setTimeout(()=>moTT('${x.d.id}'),60)"><span>💰</span><div class="ten"><div class="t">${esc(x.ten)}: ${esc(x.d.noiDung)}</div><div class="phu"><b>${esc(x.d.so||'')}</b> · ${tien(x.d.soTien)} · ${esc(tenNg(x.d.nguoiTao))}</div></div><button class="nut nho">Mở</button></div>`),
    ...trCho.map(x=>`<div class="dong-viec" onclick="${D}location.hash='#totrinh';setTimeout(()=>moTTr('${x.d.id}'),60)"><span>📑</span><div class="ten"><div class="t">${esc(x.ten)}: ${esc(x.d.trich)}</div><div class="phu"><b>${esc(x.d.so||'')}</b> · ${esc(tenTr(x.d))}</div></div><button class="nut nho">Mở</button></div>`),
    ...ghCho.map(t=>`<div class="dong-viec" onclick="${D}moViec('${t.id}')"><span>⏰</span><div class="ten"><div class="t">Xin gia hạn: ${esc(t.title)}</div><div class="phu">${esc(tenNg(t.giaHan.u))} · ${esc(noiNhanViec(t).ten)} · từ ${ngayVN(t.giaHan.cu)} đến <b>${ngayVN(t.giaHan.den)}</b></div></div><button class="nut nho">Xem</button></div>`),
    ...chuaNhan.map(t=>`<div class="dong-viec" onclick="${D}moViec('${t.id}')"><span>📌</span><div class="ten"><div class="t">Chỉ đạo chưa bấm nhận: ${esc(t.title)}</div><div class="phu">Từ ${esc(tenNg(t.creator))} · ${hanHtml(t)}</div></div><button class="nut chinh nho" onclick="event.stopPropagation();nhanChiDao('${t.id}');moChoXuLy()">Đã nhận</button></div>`),
    ...choDuyet.map(t=>`<div class="dong-viec" onclick="${D}moViec('${t.id}')"><span>✔️</span><div class="ten"><div class="t">Duyệt hoàn thành: ${esc(t.title)}</div><div class="phu">${nguoiNhanHtml(t)}</div></div><button class="nut xanh nho" onclick="event.stopPropagation();datTrangThai('${t.id}','xong');if((S.tasks.find(x=>x.id==='${t.id}')||{}).status==='xong')moChoXuLy()">Duyệt</button></div>`),
    ...choPhan.map(t=>`<div class="dong-viec" onclick="${D}moViec('${t.id}')"><span>🏢</span><div class="ten"><div class="t">Phân công: ${esc(t.title)}</div><div class="phu">Giao cho ${esc(tenNgan(O(t.assigneeOrg)))} · từ ${esc(tenNg(t.creator))} · ${hanHtml(t)}</div></div><button class="nut nho">Phân cho…</button></div>`),
    ...kpiCho.map(c=>`<div class="dong-viec" onclick="${D}UI.chamCard='${c.id}';location.hash='#kpi-cham'"><span>🎯</span><div class="ten"><div class="t">KPI Quý IV – ${esc(tenChuThe(c))}</div><div class="phu"><span class="nhan lam">${BUOC_TEN[c.stage]}</span> hạn ${ngayVN(S.thamso.hanBuoc[c.stage]||'')}</div></div><button class="nut nho">Mở</button></div>`)];
  return {n:h.length, h:h.join('')}; }
function moChoXuLy(){ const x=dsChoXuLy(); ve();
  moHop(`<div class="dau"><h2 style="margin:0">📥 Chờ tôi xử lý (${x.n})</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div>
    <div class="than">${x.h||'<div style="padding:10px 0">Không có gì chờ xử lý. 👍</div>'}</div>`); }
/* NGƯỜI TÔI QUẢN LÝ (tab trong trang Việc): mọi người trong phạm vi tôi đứng đầu, sắp người quá hạn lên đầu */
function nguoiQuanLy(){ const pv=phamVi(S.me); return S.users.filter(u=>pv.includes(u.org)&&u.id!==S.me&&u.trangThai!=='khoa'&&!laTKHT(u)).map(u=>{
    const v=S.tasks.filter(t=>laNguoiLam(t,u.id)); const mo=v.filter(t=>!['xong','huy'].includes(t.status));
    const c=S.cards.find(c=>c.id===`u:${u.id}:2026-Q4`); return {u,mo:mo.length,qh:v.filter(quaHan).length,hn:mo.filter(t=>t.due===homNay()).length,kq:c?ketQuaCaNhan(c):null}; })
  .sort((a,b)=>b.qh-a.qh||b.mo-a.mo||a.u.name.localeCompare(b.u.name)); }
function veNguoiQuanLy(){ const tim=UI.viecTim||''; const tat=nguoiQuanLy(); let rows=tat.filter(r=>khopTim(r.u.name+' '+r.u.title+' '+O(r.u.org).name+' '+tenNgan(O(r.u.org)),tim));
  if(UI.nqlLoc==='qh') rows=rows.filter(r=>r.qh); const nQh=tat.filter(r=>r.qh).length;
  return `<div class="hang hang-loc" style="margin-bottom:8px"><button class="nut nho ${UI.nqlLoc!=='qh'?'chinh':''}" onclick="UI.nqlLoc='';ve()">Tất cả (${tat.length})</button><button class="nut nho ${UI.nqlLoc==='qh'?'chinh':''}" onclick="UI.nqlLoc='qh';ve()">Có việc quá hạn (${nQh})</button>
    <input placeholder="Tìm người, phòng…" value="${esc(tim)}" data-tim oninput="UI.viecTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" class="o-tim-nql">
    <button class="nut nho" onclick="UI.viecNguoi='*';ve()">☰ Xem tất cả việc</button></div>
  <div class="the"><div class="ds-nguoi">${rows.map(r=>`<div class="dong-nguoi bam" onclick="UI.viecNguoi='${r.u.id}';UI.viecTim='';ve()">${anh(r.u,34)}<div class="ten"><b class="mot-dong">${esc(r.u.name)}</b><div class="phu mot-dong">${esc(r.u.title)} · ${esc(tenNgan(O(r.u.org)))}${r.kq&&!KPI_AN?` · KPI ${so(r.kq.tong,1)}%`:''}</div></div>
     <div class="so-ng">${r.qh?`<span class="nhan do">${r.qh} quá hạn</span>`:''}${r.hn?`<span class="nhan cam">${r.hn} hạn hôm nay</span>`:''}<span class="nhan trang">${r.mo} việc</span></div><button class="nut-chu" title="Nhắn tin" onclick="event.stopPropagation();moChatRieng('${r.u.id}')">💬</button><span class="mui-phai">›</span></div>`).join('')||'<div>Không có ai khớp.</div>'}</div></div>`; }

function dongViec(t){ const nCon=S.tasks.filter(x=>x.parent===t.id); const xong=t.status==='xong';
  return `<div class="dong-viec ${xong?'xong':''}" onclick="moViec('${t.id}')" draggable="${UI.viecXem==='bang'&&!khoaViec(t)}" ondragstart="UI.keo='${t.id}'">
    <span class="hop ${xong?'on':t.status==='duyet'?'cho':''}" onclick="bamHop(event,'${t.id}')" title="${khoaViec(t)?'Đã khoá':t.status==='duyet'?(t.creator===S.me?'Bấm để duyệt':'Đang chờ duyệt'):'Đánh dấu xong'}">${xong?'✓':t.status==='duyet'?'…':''}</span>
    <div class="ten"><div class="t">${t.priority==='cao'?'<span class="nhan do" style="margin-right:4px">Gấp</span>':''}${esc(t.title)}</div>
    <div class="phu">${nguoiNhanHtml(t)}${t.creator!==t.assignee?` · giao bởi ${esc(tenNg(t.creator))}`:''} ${hanHtml(t)} <span class="nhan ${TT_MAU[t.status]}">${['xong','huy'].includes(t.status)?`${t.status==='xong'?'✓ ':''}${TT[t.status]} ${ngayVN(ngayXongViec(t))}`:TT[t.status]}</span>${(t.files||[]).length?` <span title="Có tệp đính kèm">📎${t.files.length}</span>`:''}
      ${t.kpi&&!KPI_AN?`<span class="nhan tim">🎯 ${esc(K(dongKpi(t.kpi)?.code)?.code||'KPI')}</span>`:''}${t.repeat?`<span class="nhan trang">🔁 hằng ${t.repeat==='tuan'?'tuần':'tháng'}</span>`:''}
      ${t.tuChat?`<span class="nhan lam">📌 từ chỉ đạo</span>${t.nhan?'':'<span class="nhan do">chưa nhận</span>'}`:''}${nCon.length?`<span class="nhan trang">${nCon.filter(x=>x.status==='xong').length}/${nCon.length} việc con</span>`:''}${t.comments.length?`<span>💬 ${t.comments.length}</span>`:''}</div></div></div>`; }

/* ---------- TRANG: Giao việc ---------- */
function trangViec(){
  const pv=phamVi(S.me), quanLy=pv.length>0;
  const tab={
    cuatoi:{ten:'Việc của tôi', ds:S.tasks.filter(t=>laNguoiLam(t))},
    toigiao:{ten:'Tôi giao', ds:S.tasks.filter(t=>t.creator===S.me&&!laNguoiLam(t))},
    theodoi:{ten:'Theo dõi', ds:S.tasks.filter(t=>laTheoDoi(t)&&!laNguoiLam(t)&&t.creator!==S.me)},
    choPhan:{ten:'Chờ phân công', ds:S.tasks.filter(t=>!t.assignee&&t.assigneeOrg&&O(t.assigneeOrg).head===S.me)},
  };
  if(quanLy){ const ql=new Set(nguoiQuanLy().map(r=>r.u.id)); tab.phamvi={ten:'Người tôi quản lý', ds:S.tasks.filter(t=>thayViec(t)&&nguoiLam(t).some(x=>ql.has(x)))}; }
  if(!tab[UI.viecTab]) UI.viecTab='cuatoi';
  const xemNguoi=UI.viecTab==='phamvi'&&UI.viecNguoi; if(UI.viecTab!=='phamvi') UI.viecNguoi=null;
  let ds=tab[UI.viecTab].ds.filter(t=>!t.parent || UI.viecTab!=='cuatoi' || laNguoiLam(t));
  if(xemNguoi&&UI.viecNguoi!=='*') ds=ds.filter(t=>laNguoiLam(t,UI.viecNguoi));
  const hn=homNay();
  const loc={tatca:()=>true, quahan:quaHan, homnay:t=>t.due===hn&&t.status!=='xong', duyet:t=>t.status==='duyet', chidao:t=>!!t.tuChat, xong:t=>['xong','huy'].includes(t.status)};
  const soXong=ds.filter(loc.xong).length;
  ds=ds.filter(loc[UI.viecLoc]||loc.tatca).filter(t=>khopTim(chuTimViec(t),UI.viecTim));
  const laXem=UI.viecLoc==='xong'; if(laXem) ds=ds.filter(quaLocNgayViec);
  let h=`<div class="them-nhanh an-dt"><input type="text" id="nhanh-ten" placeholder="Gõ việc cần giao rồi Enter — ví dụ: Gửi báo cáo tồn kho tháng 11" onkeydown="if(event.key==='Enter')moGiaoViec(this.value)">
    <button class="nut chinh to" onclick="moGiaoViec($('#nhanh-ten').value)">＋ Giao việc</button></div>
  <div class="tab">${Object.entries(tab).map(([k,v])=>{ const q=v.ds.filter(quaHan).length; return `<a class="${UI.viecTab===k?'on':''}" onclick="UI.viecTab='${k}';UI.viecNguoi=null;ve()">${v.ten}<span class="dem ${q?'do':''}">${q?q+' quá hạn':v.ds.filter(t=>!['xong','huy'].includes(t.status)).length}</span></a>`; }).join('')}</div>`;
  if(UI.viecTab==='phamvi'&&!UI.viecNguoi) return h+veNguoiQuanLy();
  if(xemNguoi){ const nu=UI.viecNguoi==='*'?null:U(UI.viecNguoi), r=nu&&nguoiQuanLy().find(x=>x.u.id===nu.id);
    h+=`<div class="the dau-nguoi"><button class="nut" onclick="UI.viecNguoi=null;ve()">‹ Người tôi quản lý</button>${nu?`${anh(nu,34)}<div class="ten"><b>${esc(nu.name)}</b><div class="phu">${esc(nu.title)} · ${esc(tenNgan(O(nu.org)))}</div></div>
      <div class="so-ng">${r&&r.qh?`<span class="nhan do">${r.qh} quá hạn</span>`:''}<span class="nhan trang">${r?r.mo:0} việc đang mở</span></div><button class="nut" onclick="moChatRieng('${nu.id}')">💬 Nhắn</button>`:'<b>Tất cả việc của người tôi quản lý</b>'}</div>`; }
  h+=`<div class="hang hang-loc" style="margin-bottom:6px">${[['tatca','Tất cả'],['quahan','Quá hạn'],['homnay','Hạn hôm nay'],['duyet','Chờ duyệt'],['chidao','Từ chỉ đạo'],['xong',`✓ Đã xong / hủy (${soXong})`]].map(([k,t])=>`<button class="nut nho ${UI.viecLoc===k?'chinh':''}" onclick="UI.viecLoc='${k}';ve()">${t}</button>`).join('')}
    <input type="search" placeholder="🔍 Tìm theo tên việc, người…" value="${esc(UI.viecTim)}" oninput="UI.viecTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" data-tim class="o-tim-viec">
    <button class="nut nho an-dt ${UI.viecXem==='ds'?'chinh':''}" onclick="UI.viecXem='ds';ve()">☰ Danh sách</button><button class="nut nho an-dt ${UI.viecXem==='bang'?'chinh':''}" onclick="UI.viecXem='bang';ve()">▦ Bảng kéo thả</button></div>`;
  if(UI.viecXem==='bang'){
    h+=`<div class="bang-keo">${['chua','dang','duyet','xong'].map(st=>{ const c=ds.filter(t=>t.status===st); return `<div class="cot-keo" ondragover="event.preventDefault();this.classList.add('tren')" ondragleave="this.classList.remove('tren')" ondrop="this.classList.remove('tren');if(UI.keo)thaViec('${st}')"><h3><span>${TT[st]}</span><span class="nhan trang">${c.length}</span></h3>${c.map(dongViec).join('')}</div>`; }).join('')}</div>`;
    return h;
  }
  if(laXem) return h+veViecXong(ds);
  const dsG=gomDot(ds), xongG=x=>x.nhom?x.ds.every(t=>['xong','huy'].includes(t.status)):['xong','huy'].includes(x.status);
  const mo=dsG.filter(x=>!xongG(x)), xong=ds.filter(t=>['xong','huy'].includes(t.status)&&!(t.dot&&mo.some(x=>x.nhom&&x.dot===t.dot)));
  const qhG=x=>x.nhom?x.ds.some(quaHan):quaHan(x);
  const nhom=[['Quá hạn',mo.filter(qhG),'do'],['Hôm nay',mo.filter(x=>!qhG(x)&&x.due===hn),'cam'],['7 ngày tới',mo.filter(x=>!qhG(x)&&x.due>hn&&soNgay(hn,x.due)<=7),''],['Sau đó',mo.filter(x=>!qhG(x)&&x.due&&soNgay(hn,x.due)>7),''],['Không có hạn',mo.filter(x=>!qhG(x)&&!x.due),'']];
  nhom.forEach(([ten,l,m])=>{ if(!l.length) return; h+=`<div class="nhom-viec">${m?`<span class="nhan ${m}">${ten}</span>`:ten} <span>(${l.length})</span></div>`+l.sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map(x=>x.nhom?dongDot(x):dongViec(x)).join(''); });
  if(!mo.length) h+=`<div class="the" style="margin-top:10px">Không có việc đang mở trong mục này.</div>`;
  const moX=UI.moXong||!!(UI.viecTim||'').trim();
  if(xong.length) h+=`<div class="nhom-viec"><a onclick="UI.moXong=!UI.moXong;ve()">${moX?'▾':'▸'} Đã xong / hủy (${xong.length})</a> <a style="margin-left:10px;font-weight:600" onclick="UI.viecLoc='xong';ve()">Xem tất cả, lọc theo ngày →</a></div>`+(moX?xong.sort((a,b)=>ngayXongViec(b).localeCompare(ngayXongViec(a))).map(dongViec).join(''):'');
  return h;
}
/* bản 54: GOM VIỆC GIAO NHIỀU NƠI — các việc cùng mã đợt (t.dot) trong danh sách đang xem gom thành 1 dòng:
   "👥 Giao N nơi" + tiến độ chung; bấm mở danh sách từng nơi (đơn vị / người, trạng thái, hạn) — bấm từng nơi mở việc đó. */
function gomDot(ds){ const nh={}; ds.forEach(t=>{ if(t.dot) (nh[t.dot]=nh[t.dot]||[]).push(t); }); const da=new Set(), kq=[];
  ds.forEach(t=>{ if(!t.dot||nh[t.dot].length<2){ kq.push(t); return; } if(da.has(t.dot)) return; da.add(t.dot); const a=nh[t.dot];
    const conMo=a.filter(x=>!['xong','huy'].includes(x.status)), han=(conMo.length?conMo:a).map(x=>x.due).filter(Boolean).sort()[0]||null;
    const hs=(conMo.length?conMo:a).map(x=>x.due).filter(Boolean).sort();
    kq.push({nhom:true, dot:t.dot, ds:a, title:t.title, creator:t.creator, priority:a.some(x=>x.priority==='cao')?'cao':t.priority, due:han, dueMax:hs[hs.length-1]||null}); });
  return kq; }
function noiNhanViec(t){ if(t.assigneeOrg) return {ic:IC_DV[O(t.assigneeOrg).loai]||'🏢', ten:tenNgan(O(t.assigneeOrg)), ai:t.assignee?'Phụ trách: '+tenNg(t.assignee):'Trưởng '+(U(O(t.assigneeOrg).head)||{}).name+' – chờ phân công'};
  const u=U(t.assignee)||{}, o=O(u.org); return {ic:o?(IC_DV[o.loai]||'🏢'):'👤', ten:o?tenNgan(o):(u.name||'—'), ai:'👤 '+[u.name,u.title].filter(Boolean).join(' · ')+((t.phoiHop||[]).length?` · +${t.phoiHop.length} phối hợp`:'')}; }
function dongDot(g){ const a=g.ds, n=a.length, dem=k=>a.filter(t=>t.status===k).length, qh=a.filter(quaHan).length, xong=dem('xong'), mo=!!(UI.dotMo||{})[g.dot];
  const tl=Math.round(xong/n*100);
  return `<div class="dong-viec dong-dot ${mo?'mo':''}" onclick="UI.dotMo=UI.dotMo||{};UI.dotMo['${g.dot}']=!UI.dotMo['${g.dot}'];ve()" title="${mo?'Thu gọn':'Bấm xem danh sách nơi được giao'}">
    <span class="mui-dot">${mo?'▾':'▸'}</span>
    <div class="ten"><div class="t">${g.priority==='cao'?'<span class="nhan do" style="margin-right:4px">Gấp</span>':''}${esc(g.title)}</div>
    <div class="phu"><span class="nhan lam">👥 Giao ${n} nơi</span> · giao bởi ${esc(tenNg(g.creator))}${g.due?` · Hạn ${ngayVN(g.due)}${g.dueMax&&g.dueMax!==g.due?' – '+ngayVN(g.dueMax):''}`:''}
      ${qh?`<span class="nhan do">${qh} quá hạn</span>`:''}${dem('chua')?`<span class="nhan den">${dem('chua')} chưa làm</span>`:''}${dem('dang')?`<span class="nhan lam">${dem('dang')} đang làm</span>`:''}${dem('duyet')?`<span class="nhan cam">${dem('duyet')} chờ duyệt</span>`:''}<span class="nhan xanh">${xong}/${n} xong</span>${dem('huy')?`<span class="nhan trang">${dem('huy')} hủy</span>`:''}${a.filter(choGH).length?`<span class="nhan cam">⏰ ${a.filter(choGH).length} xin gia hạn</span>`:''}</div>
    <div class="thanh dot-thanh"><i style="width:${tl}%"></i></div></div></div>`
  + (mo?`<div class="dot-ds">${a.slice().sort((x,y)=>quaHan(y)-quaHan(x)||['duyet','dang','chua','xong','huy'].indexOf(x.status)-['duyet','dang','chua','xong','huy'].indexOf(y.status)).map(t=>{ const nn=noiNhanViec(t);
      return `<div class="dot-dong" onclick="moViec('${t.id}')"><div class="ten"><b class="mot-dong">${nn.ic} ${esc(nn.ten)}</b><div class="mot-dong">${esc(nn.ai)}</div></div>
        <div class="dot-tt">${hanHtml(t)} <span class="nhan ${TT_MAU[t.status]}">${TT[t.status]}${t.status==='xong'&&t.doneAt?' '+ngayVN(t.doneAt):''}</span>${t.tuChat&&!t.nhan?'<span class="nhan do">chưa nhận</span>':''}${choGH(t)?`<span class="nhan cam">⏰ xin đến ${ngayVN(t.giaHan.den)}</span>`:''}${(t.comments||[]).length?`<span>💬 ${t.comments.length}</span>`:''}</div></div>`; }).join('')}
      ${g.creator===S.me&&a.some(t=>!['xong','huy'].includes(t.status))?`<div class="hang" style="padding:8px 10px"><button class="nut nho" onclick="nhacDot('${g.dot}')">🔔 Nhắc ${a.filter(t=>!['xong','huy'].includes(t.status)).length} nơi chưa xong</button><button class="nut nho" onclick="moDoiHanDot('${g.dot}')">📅 Đổi hạn cả đợt</button></div>`:''}</div>`:''); }
function nhacDot(dot){ const a=S.tasks.filter(t=>t.dot===dot&&!['xong','huy'].includes(t.status)); if(!a.length) return;
  a.forEach(t=>{ const ai=t.assignee?[t.assignee,...(t.phoiHop||[])]:[O(t.assigneeOrg).head]; baoTin(ai.filter(x=>x&&x!==S.me),'viec',`${tenNg(S.me)} nhắc: “${t.title}”${t.due?' – hạn '+ngayVN(t.due):''}`,{k:'viec',id:t.id}); ghiNhatKy(t,'Nhắc tiến độ'); });
  luu(); toast('Đã nhắc '+a.length+' nơi chưa xong'); }
/* bản 45: VIỆC ĐÃ XONG / HỦY — tìm theo tên + lọc năm / tháng / khoảng ngày (theo ngày xong; hủy = ngày hủy), nhóm theo tháng */
const ngayXongViec = t => t.doneAt || t.huyAt || t.due || (t.created||'').slice(0,10) || '';
function chuTimViec(t){ return [t.title,t.desc,nguoiLam(t).map(x=>(U(x)||{}).name).join(' '),(U(t.creator)||{}).name,t.assigneeOrg&&O(t.assigneeOrg)?O(t.assigneeOrg).name:'',(t.files||[]).map(f=>f.ten).join(' ')].filter(Boolean).join(' '); }
const quaLocNgayViec = t => { const d=ngayXongViec(t); return (!UI.vxNam||d.slice(0,4)===UI.vxNam)&&(!UI.vxThang||d.slice(5,7)===UI.vxThang)&&(!UI.vxTu||d>=UI.vxTu)&&(!UI.vxDen||d<=UI.vxDen); };
function veViecXong(ds){ const tatCa=S.tasks.filter(t=>['xong','huy'].includes(t.status)).map(ngayXongViec).filter(Boolean);
  const nam=[...new Set(tatCa.map(d=>d.slice(0,4)))].sort().reverse(), coLoc=UI.vxNam||UI.vxThang||UI.vxTu||UI.vxDen;
  const sel=(k,opt,tat)=>`<select class="o-nhap" onchange="UI.${k}=this.value;ve()"><option value="">${tat}</option>${opt.map(([v,t])=>`<option value="${v}" ${UI[k]===v?'selected':''}>${t}</option>`).join('')}</select>`;
  let h=`<div class="loc-xong">${sel('vxNam',nam.map(y=>[y,'Năm '+y]),'Mọi năm')}${sel('vxThang',[...Array(12)].map((_,i)=>[String(i+1).padStart(2,'0'),'Tháng '+(i+1)]),'Mọi tháng')}
    <label>Từ ngày <input type="date" class="o-nhap" value="${UI.vxTu||''}" onchange="UI.vxTu=this.value;ve()"></label><label>Đến ngày <input type="date" class="o-nhap" value="${UI.vxDen||''}" onchange="UI.vxDen=this.value;ve()"></label>
    ${coLoc?`<button class="nut nho" onclick="UI.vxNam=UI.vxThang=UI.vxTu=UI.vxDen='';ve()">✕ Bỏ lọc ngày</button>`:''}</div>
    <div class="kiem" style="margin:6px 0 4px">✓ <b>${ds.length}</b> việc đã xong / hủy${(UI.viecTim||'').trim()?` khớp “<b>${esc(UI.viecTim.trim())}</b>”`:''}${coLoc?' trong khoảng đã chọn':''} — tính theo <b>ngày hoàn thành</b> (việc hủy: ngày hủy).</div>`;
  if(!ds.length) return h+'<div class="the" style="margin-top:10px">Không có việc đã xong khớp tìm kiếm / bộ lọc.</div>';
  let truoc=null; ds.sort((a,b)=>ngayXongViec(b).localeCompare(ngayXongViec(a))).forEach(t=>{ const d=ngayXongViec(t), k=d?`Tháng ${+d.slice(5,7)}/${d.slice(0,4)}`:'Không rõ ngày';
    if(k!==truoc){ h+=`<div class="nhom-viec">${k} <span>(${ds.filter(x=>{ const e=ngayXongViec(x); return (e?`Tháng ${+e.slice(5,7)}/${e.slice(0,4)}`:'Không rõ ngày')===k; }).length})</span></div>`; truoc=k; }
    h+=dongViec(t); });
  return h; }
/* Giao việc: 3 bước to, dễ bấm trên điện thoại */
let GV=null;
function moGiaoViec(ten){ const d=new Date(); d.setDate(d.getDate()+1); GV={ten:(ten||'').trim(), mota:'', ds:UI.chonNhan.slice(), han:d.toISOString().slice(0,10), gap:false, lap:'', files:[]}; veGiaoViec(); setTimeout(()=>{ if(!GV.ten) $('#gv-ten')?.focus(); },60); }
function veGiaoViec(){ const ngayN=n=>{ const d=new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
  const goiY=[...new Set(S.tasks.filter(t=>t.creator===S.me&&t.assignee&&t.assignee!==S.me).sort((a,b)=>b.created.localeCompare(a.created)).map(t=>t.assignee))].slice(0,4);
  moHop(`<div class="dau"><h2 style="margin:0">＋ Giao việc</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than tang">
    <div class="buoc-lon"><i>1</i>Việc gì?</div><input id="gv-ten" class="o-nhap" value="${esc(GV.ten)}" placeholder="Ví dụ: Gửi báo cáo tồn kho tháng 11" oninput="GV.ten=this.value">
    <textarea id="gv-mota" class="o-nhap gv-mota" rows="3" placeholder="Mô tả chi tiết (nếu có): yêu cầu, cách làm, kết quả cần nộp, lưu ý…" oninput="GV.mota=this.value">${esc(GV.mota||'')}</textarea>
    <div class="buoc-lon"><i>2</i>Giao cho ai?</div>
    <div class="chon-nhanh"><button class="nut to ${GV.ds.length?'chinh':''}" onclick="GV.ten=$('#gv-ten').value;chonNguoiNhan(GV.ds,ds=>{GV.ds=ds;veGiaoViec()},'Giao cho ai?',chanGiaoGV)">👤 ${esc(GV.ds.length?tenDsNhan(GV.ds):'Chọn người / phòng / đơn vị')}</button></div>${htmlCachGiao('GV')}
    ${goiY.length?`<div class="chon-nhanh">${goiY.map(u=>`<button class="nut ${GV.ds.length===1&&GV.ds[0].id===u?'chinh':''}" onclick="GV.ten=$('#gv-ten').value;GV.ds=[{t:'u',id:'${u}'}];veGiaoViec()">${anh(U(u),22)} ${esc(tenNg(u))}</button>`).join('')}</div>`:''}
    <div class="buoc-lon"><i>3</i>Hạn khi nào?</div>
    <div class="chon-nhanh">${[[0,'Hôm nay'],[1,'Ngày mai'],[3,'3 ngày'],[7,'1 tuần']].map(([n,l])=>`<button class="nut to ${GV.han===ngayN(n)?'chinh':''}" onclick="GV.ten=$('#gv-ten').value;GV.han='${ngayN(n)}';veGiaoViec()">${l}</button>`).join('')}</div>
    <div class="hang"><span>Hoặc chọn ngày:</span><input type="date" value="${GV.han}" onchange="GV.ten=$('#gv-ten').value;GV.han=this.value;if(ngayDuHN(this.value))veGiaoViec()" style="border:1px solid #9aa7b2;border-radius:8px;padding:8px;font-size:16px"></div>
    ${typeof htmlNghiGiao==='function'?htmlNghiGiao(uidsNhan(GV.ds),GV.han):''}
    <div class="buoc-lon"><i>4</i>Tệp kèm theo <span style="font-weight:400">(nếu có)</span></div>
    <div class="hang" style="flex-wrap:wrap">${(GV.files||[]).map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="GV.ten=$('#gv-ten').value;GV.files.splice(${i},1);veGiaoViec()">✕</a></span>`).join('')}<label class="nut">📎 Đính kèm tệp<input type="file" multiple class="an" onchange="GV.ten=$('#gv-ten').value;GV.files=(GV.files||[]).concat([...this.files].map(ganTep));veGiaoViec()"></label></div>
    <div class="hang"><label style="font-size:17px"><input type="checkbox" ${GV.gap?'checked':''} onchange="GV.gap=this.checked" style="width:20px;height:20px"> Gấp</label>
      <select onchange="GV.lap=this.value" style="border:1px solid #9aa7b2;border-radius:8px;padding:8px;font-size:16px"><option value="">Không lặp lại</option><option value="tuan" ${GV.lap==='tuan'?'selected':''}>Lặp hằng tuần</option><option value="thang" ${GV.lap==='thang'?'selected':''}>Lặp hằng tháng</option></select></div>
  </div><div class="chan"><button class="nut chinh to" style="flex:1" onclick="GV.ten=$('#gv-ten').value;xongGiaoViec()">✔ Giao việc</button></div>`,'min(640px,96vw)'); }
/* Nhiều người nhận: chọn giao mỗi người 1 việc riêng, hay 1 việc chung (1 chủ trì + phối hợp) */
const hopGV = k => k==='GV'?GV:k==='VC'?VC:CD;
function veHopGV(k){ if(k==='GV'){ if($('#gv-ten')) GV.ten=$('#gv-ten').value; veGiaoViec(); } else if(k==='VC'){ if($('#viec-con')) VC.ten=$('#viec-con').value; veLai(); } else veChiDao(); }
function datCachGiao(k,chung){ hopGV(k).chung=chung; veHopGV(k); }
function datChuTri(k,id){ const o=hopGV(k); o.ds.sort((a,b)=>(b.id===id)-(a.id===id)); veHopGV(k); }
function htmlCachGiao(k){ const o=hopGV(k); const ng=o.ds.filter(n=>n.t==='u'); if(ng.length<2) return '';
  if(ng.length!==o.ds.length){ o.chung=false; return '<div class="ghi-chu">Có cả phòng / đơn vị trong danh sách nên mỗi nơi nhận 1 việc riêng.</div>'; }
  return `<div class="cach-giao"><button class="nut ${o.chung?'':'chinh'}" onclick="datCachGiao('${k}',false)">Mỗi người 1 việc riêng</button><button class="nut ${o.chung?'chinh':''}" onclick="datCachGiao('${k}',true)">👥 1 việc chung, cùng làm</button></div>
  ${o.chung?`<div class="hang" style="flex-wrap:wrap">Người chủ trì: <select onchange="datChuTri('${k}',this.value)">${ng.map(n=>`<option value="${n.id}" ${n.id===ng[0].id?'selected':''}>${esc(tenNg(n.id))}</option>`).join('')}</select></div>
    <div class="ghi-chu">Chủ trì chịu trách nhiệm chính và báo xong; ${ng.length-1} người còn lại <b>phối hợp</b>: cùng thấy việc trong “Việc của tôi”, trao đổi, nộp tệp, nhận thông báo.</div>`
   :`<div class="ghi-chu">Mỗi người nhận 1 việc riêng, theo dõi được từng người.</div>`}`; }
function suaPhoiHop(id){ const t=S.tasks.find(x=>x.id===id); if(!t||khoaViec(t)){ toast(t?loiDoiTT(t,'dang'):'Không thấy việc'); return; }
  chonNguoiNhan((t.phoiHop||[]).map(x=>({t:'u',id:x})), ds=>{ const moi=ds.filter(n=>n.t==='u'&&n.id!==t.assignee).map(n=>n.id);
    const them=moi.filter(x=>!(t.phoiHop||[]).includes(x)); if(typeof choGiaoNghi==='function'&&!choGiaoNghi(them,t.due,null)) return; t.phoiHop=moi; ghiNhatKy(t,'Người phối hợp: '+(moi.map(x=>tenNg(x)).join(', ')||'không còn ai'));
    if(them.length) baoTin(them,'viec',`${tenNg(S.me)} mời bạn phối hợp: ${t.title}`,{k:'viec',id}); luu(); veLai(); }, 'Người phối hợp (chỉ chọn người)'); }
/* bản 226 (chị Hoà báo 14/12/2026 "chọn Ngày hạn không thao tác được"): ô date báo change ở MỖI chữ số năm (0002-…, 0020-…, 0202-…) –
   vẽ lại hộp ngay lúc đó làm mất ô đang gõ, kẹt năm 0002. Chỉ vẽ lại khi năm đã đủ 4 số hợp lý; lúc gửi chặn ngày sai. */
const ngayDuHN = v => /^(19|20)\d\d-\d\d-\d\d$/.test(v||'');
function xongGiaoViec(){ const ten=(GV.ten||'').trim(); if(GV.han&&!ngayDuHN(GV.han)){ toast('Ngày hạn chưa đúng – chọn lại ngày'); return; } if(!ten){ $('#gv-ten').focus(); toast('Nhập việc cần giao'); return; } const loi=loiNoiNhan(GV.ds)||loiCapTrenGV(GV.ds); if(loi){ toast(loi); return; }
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi(uidsNhan(GV.ds),GV.han,xongGiaoViec)) return;   /* bản 74: không giao việc ngày nghỉ phép */
  const ids=taoViec(ten, GV.ds, GV.han, GV.gap?'cao':'tb', {repeat:GV.lap||null, files:GV.files||[], chung:GV.chung, desc:(GV.mota||'').trim()}); dongHop();
  toast(ids.length>1?`Đã giao ${ids.length} việc (mỗi nơi một việc)`:GV.ds.length>1?`Đã giao 1 việc chung cho ${GV.ds.length} người`:'Đã giao việc'); UI.chonNhan=[];
  UI.viecTab=ids.length===1&&S.tasks.find(t=>t.id===ids[0]).assignee===S.me?'cuatoi':'toigiao'; if(location.hash!=='#viec') location.hash='#viec'; else ve(); }

/* ngăn kéo chi tiết việc */
let VC=null;   /* ô thêm việc con: tên, người làm, giao riêng / chung */
function moViec(id){ const t=S.tasks.find(x=>x.id===id); if(!t) return; nhoNgan(()=>moViec(id)); if(!VC||VC.cha!==id) VC={cha:id, ten:'', ds:t.assignee?[{t:'u',id:t.assignee}]:[], chung:false}; docTBTheo(x=>x.k==='viec'&&x.id===id);
  const khoa=khoaViec(t), laNhan=laNguoiLam(t)&&!khoa, laGiao=t.creator===S.me&&!khoa, sua=(t.creator===S.me||laQuanTri(toi()))&&!khoa;
  const conV=S.tasks.filter(x=>x.parent===id); const cha=t.parent?S.tasks.find(x=>x.id===t.parent):null;
  const theNhan=t.assignee?S.cards.filter(c=>c.ot==='u'&&c.oid===t.assignee&&c.rows.length):[];
  const laTruongNhan=!khoa&&!t.assignee&&t.assigneeOrg&&O(t.assigneeOrg).head===S.me;
  const msg=t.tuChat?S.msgs.find(m=>m.id===t.tuChat):null;
  moNgan(`<div class="dau"><input value="${esc(t.title)}" ${sua?'':'disabled'} onchange="suaViec('${id}','title',this.value)"><button class="nut" onclick="dongNgan()">✕</button></div>
  <div class="than">
    ${t.cv&&CVv(t.cv)?`<div class="kiem" style="background:var(--chinh-nhat)">📄 Việc từ công văn <b>${esc(CVv(t.cv).so||CVv(t.cv).soGoc||'')}</b>: ${esc(CVv(t.cv).trich)} <a onclick="dongNgan();moCV('${t.cv}')">Mở công văn →</a></div>`:''}
    ${cha?`<div style="margin-bottom:8px">Thuộc việc: <a onclick="moViec('${cha.id}')">${esc(cha.title)}</a></div>`:''}
    ${msg?`<div class="kiem cam">📌 Việc sinh từ chỉ đạo trong chat <b>${esc(tenKenh(msg.ch))}</b>: “${esc(msg.t||(msg.files||[]).map(f=>f.ten).join(', '))}” <a onclick="dongNgan();moKenh('${msg.ch}','${msg.id}')">Xem trong chat →</a>
      ${t.nhan?`<div>Đã nhận lúc ${gioVN(t.nhan)}</div>`:(laNhan?`<div style="margin-top:6px"><button class="nut chinh nho" onclick="nhanChiDao('${t.id}')">Tôi đã nhận chỉ đạo</button></div>`:'<div><b>Người nhận chưa bấm "Đã nhận".</b></div>')}</div>`:''}
    ${laTruongNhan?`<div class="kiem cam">Việc giao cho <b>${esc(tenNgan(O(t.assigneeOrg)))}</b> — anh/chị là trưởng đơn vị, hãy phân cho người thực hiện:<div class="hang" style="margin-top:6px"><select id="phan-cho">${cayDuoi(t.assigneeOrg).flatMap(o=>thanhVien(o)).map(u=>`<option value="${u.id}">${esc(u.name)} – ${esc(tenNgan(O(u.org)))}</option>`).join('')}</select><button class="nut chinh nho" onclick="phanCho('${id}')">Phân cho</button></div></div>`:''}
    ${nutTrangThai(t)}
    ${theGH(t)}
    <div class="truong">
      ${t.assignee&&(t.phoiHop||[]).length?`<label>Chủ trì</label><div>${anh(U(t.assignee),20)} ${esc(tenNg(t.assignee))}</div>
      <label>Phối hợp</label><div>${t.phoiHop.map(x=>`${anh(U(x),20)} ${esc(tenNg(x))}`).join(' · ')}${sua?` <a onclick="suaPhoiHop('${id}')">✏️ Sửa</a>`:''}</div>`
      :`<label>Người nhận</label><div>${nguoiNhanHtml(t)}${sua&&t.assignee?` <a onclick="suaPhoiHop('${id}')">＋ Thêm người cùng làm</a>`:''}</div>`}
      <label>Người giao</label><div>${anh(U(t.creator),20)} ${esc(tenNg(t.creator))}</div>
      ${(t.theoDoi||[]).length?`<label>Theo dõi</label><div>${t.theoDoi.map(x=>`${anh(U(x),20)} ${esc(tenNg(x))}`).join(' · ')}</div>`:''}
      <label>Hạn</label><div class="hang han-viec"><input type="date" value="${t.due||''}" ${sua?'':'disabled'} onchange="suaViec('${id}','due',this.value)">${xinGHduoc(t)?`<button class="nut nho" onclick="moXinGH('${id}')">⏰ Xin gia hạn</button>`:''}</div>
      <label>Ưu tiên</label><select ${sua?'':'disabled'} onchange="suaViec('${id}','priority',this.value)">${[['tb','Bình thường'],['cao','Gấp'],['thap','Thấp']].map(([v,l])=>`<option value="${v}" ${t.priority===v?'selected':''}>${l}</option>`).join('')}</select>
      <label>Lặp lại</label><select ${sua?'':'disabled'} onchange="suaViec('${id}','repeat',this.value||null)">${[['','Không'],['tuan','Hằng tuần'],['thang','Hằng tháng']].map(([v,l])=>`<option value="${v}" ${(t.repeat||'')===v?'selected':''}>${l}</option>`).join('')}</select>
      ${KPI_AN?'':`<label>Gắn KPI</label><select ${(sua||laNhan)?'':'disabled'} onchange="suaViec('${id}','kpi',this.value?JSON.parse(this.value):null)"><option value="">— Không gắn —</option>
        ${theNhan.map(c=>c.rows.map(r=>{ const v=JSON.stringify({card:c.id,row:r.id}); const on=t.kpi&&t.kpi.card===c.id&&t.kpi.row===r.id; return `<option value='${v}' ${on?'selected':''}>${kyTen(c.ky)} · ${r.code} ${esc(K(r.code).name)}</option>`; }).join('')).join('')}</select>`}
      <label>Mô tả</label><textarea rows="3" ${sua?'':'disabled'} onchange="suaViec('${id}','desc',this.value)">${esc(t.desc)}</textarea>
    </div>
    <h3>Tệp đính kèm (${(t.files||[]).length})</h3>${(t.files||[]).map(f=>`<div class="tep-viec">${tepHtml(f)}${f.u?`<div class="lien-ket">${esc(tenNg(f.u))} thêm lúc ${gioVN(f.at)}</div>`:''}</div>`).join('')||'<div>Không có tệp.</div>'}
    ${sua||laNhan||laTruongNhan?`<label class="nut" style="margin:6px 0 14px">📎 Thêm tệp${laNhan&&!laGiao?' (nộp kết quả)':''}<input type="file" multiple class="an" onchange="themTepViec('${id}',this.files)"></label>`:''}
    <h3>Việc con (${conV.length})</h3>
    ${conV.map(c=>`<div class="hang" style="padding:4px 0"><span class="hop ${c.status==='xong'?'on':''}" onclick="bamHop(event,'${c.id}')">${c.status==='xong'?'✓':''}</span><a onclick="moViec('${c.id}')" style="flex:1;min-width:0">${esc(c.title)}</a><span>${c.assignee?esc(tenNg(c.assignee))+((c.phoiHop||[]).length?` <span class="nhan trang">+${c.phoiHop.length}</span>`:''):c.assigneeOrg?'🏢 '+esc(tenNgan(O(c.assigneeOrg))):''}</span> ${hanHtml(c)}</div>`).join('')}
    ${sua||laNhan||laTruongNhan?`<div class="viec-con-moi"><input id="viec-con" value="${esc(VC.ten)}" placeholder="Thêm việc con…" oninput="VC.ten=this.value" onkeydown="if(event.key==='Enter')themViecCon('${id}')">
      <button class="nut nho" onclick="VC.ten=$('#viec-con').value;chonNguoiNhan(VC.ds,ds=>{VC.ds=ds;veLai()},'Việc con giao cho ai?',chanGiaoGV)">👤 ${esc(VC.ds.length?tenDsNhan(VC.ds):'Chọn người làm')}</button>
      <button class="nut chinh nho" onclick="themViecCon('${id}')">＋ Thêm</button></div>${htmlCachGiao('VC')}<div style="margin-bottom:14px"></div>`:''}
    <h3>Trao đổi (${t.comments.length})</h3>
    ${t.comments.map(c=>`<div class="binh-luan"><span class="ai">${esc(tenNg(c.u))}</span> · ${gioVN(c.at)}<div>${blHtml(c)}</div></div>`).join('')||'<div>Chưa có trao đổi.</div>'}
    <div class="hang o-bl" style="margin:8px 0 14px"><div id="goi-y-bl" class="goi-y-tag an"></div><input id="viec-bl" autocomplete="off" placeholder="Viết trao đổi… gõ @ để nhắc tên người trong việc" style="flex:1;min-width:0;border:1px solid var(--vien);border-radius:6px;padding:6px 8px" oninput="goiYBL(this,'${id}')" onkeydown="phimBL(event,'${id}')" onblur="setTimeout(()=>$('#goi-y-bl')?.classList.add('an'),150)"><button class="nut chinh" onclick="themBinhLuan('${id}')">Gửi</button></div>
    <h3>Nhật ký</h3>${t.log.slice().reverse().map(l=>`<div class="nhat-ky">${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')||'<div class="nhat-ky">—</div>'}
  </div>`); $('#ngan').dataset.viec=id; }
function suaViec(id,f,v){ const t=S.tasks.find(x=>x.id===id); if(!t||khoaViec(t)){ toast(t?loiDoiTT(t,'dang'):'Không thấy việc'); veLai(); return; }
  if(f==='due'&&v&&typeof choGiaoNghi==='function'){ const ds=nguoiLam(t).filter(u=>u!==t.creator); if(!choGiaoNghi(ds,v,()=>suaViec(id,f,v))){ veLai(); return; } } if(f==='due'&&choGH(t)&&v!==t.due){ ketGH(t,'doi',`Người giao đổi hạn thành ${ngayVN(v)} (thay cho yêu cầu gia hạn)`); baoTin([t.giaHan.u],'viec',`${tenNg(S.me)} đổi hạn “${t.title}” thành ${ngayVN(v)}`,{k:'viec',id}); }
  t[f]=v; ghiNhatKy(t,'Sửa '+({title:'tên',due:'hạn',priority:'ưu tiên',desc:'mô tả',kpi:'gắn KPI',repeat:'lặp lại'}[f]||f)); luu(); veLai(); }
function themViecCon(id){ const v=$('#viec-con').value.trim(); if(!v){ toast('Nhập tên việc con'); return; } const t=S.tasks.find(x=>x.id===id); if(!t||khoaViec(t)){ toast('Việc đã khoá'); return; }
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi(uidsNhan(VC.ds),t.due,()=>themViecCon(id))) return;
  const ids=taoViec(v, VC.ds, t.due, 'tb', {parent:id, chung:VC.chung}); VC.ten=''; if(VC.ds.length>1) toast(ids.length>1?`Đã tạo ${ids.length} việc con (mỗi người 1 việc)`:`Đã tạo 1 việc con chung cho ${VC.ds.length} người`); veLai(); setTimeout(()=>$('#viec-con')?.focus(),30); }
function themBinhLuan(id){ const v=$('#viec-bl').value.trim(); if(!v) return; const t=S.tasks.find(x=>x.id===id); if(!t) return;
  const tag=nguoiTrongViec(t).filter(u=>u!==S.me&&v.includes('@'+tenNg(u))), c={u:S.me,t:v,at:new Date().toISOString()}; if(tag.length) c.tag=tag; t.comments.push(c);
  if(tag.length) baoTin(tag,'viec',`${tenNg(S.me)} nhắc bạn trong việc “${t.title}”: ${v.slice(0,90)}`,{k:'viec',id},{nhac:1});
  baoTin(canBo(t).filter(u=>!tag.includes(u)),'viec',`${tenNg(S.me)} trao đổi trong việc: ${t.title}`,{k:'viec',id}); luu(); veLai(); setTimeout(()=>$('#viec-bl')?.focus(),30); }
/* bản 120 (anh hỏi 09/12/2026 "phần trao đổi muốn @người trong luồng công việc đó"): gõ @ trong ô Trao đổi ⇒ gợi ý người TRONG việc
   (người giao · chủ trì · phối hợp · theo dõi · trưởng đơn vị nhận · người đã trao đổi). Người được @ nhận thông báo riêng "nhắc bạn…", tên in đậm. */
function nguoiTrongViec(t){ const o=t.assigneeOrg?O(t.assigneeOrg):null;
  return [...new Set([t.creator,...nguoiLam(t),...(t.theoDoi||[]),o&&o.head,...(t.comments||[]).map(c=>c.u)])].filter(u=>u&&U(u)&&U(u).trangThai!=='khoa'); }
function blHtml(c){ let h=esc(c.t); (c.tag||[]).forEach(id=>{ const n=U(id)?.name; if(n) h=h.split('@'+esc(n)).join(`<b class="nhac ${id===S.me?'toi':''}">@${esc(n)}</b>`); }); return h; }
function goiYBL(o,id){ const t=S.tasks.find(x=>x.id===id), hop=$('#goi-y-bl'); if(!t||!hop) return;
  const m=o.value.slice(0,o.selectionStart).match(/@([^@\n]{0,25})$/); if(!m){ hop.classList.add('an'); return; }
  const ds=nguoiTrongViec(t).filter(u=>u!==S.me).map(U).filter(u=>khopTim(u.name+' '+(u.title||''),m[1])).slice(0,7);
  if(!ds.length){ hop.classList.add('an'); return; }
  const vai=u=>u.id===t.creator?'Người giao':u.id===t.assignee?'Chủ trì':(t.phoiHop||[]).includes(u.id)?'Phối hợp':(t.theoDoi||[]).includes(u.id)?'Theo dõi':t.assigneeOrg&&O(t.assigneeOrg).head===u.id?'Trưởng đơn vị nhận':'Đã trao đổi';
  hop.innerHTML=ds.map((u,i)=>`<div class="muc-tag ${i===0?'on':''}" onmousedown="event.preventDefault();chenTagBL('${u.id}')">${anh(u,30)}<div style="min-width:0"><b class="mot-dong">${esc(u.name)}</b><div class="mot-dong">${vai(u)}${u.title?' · '+esc(u.title):''}</div></div></div>`).join(''); hop.classList.remove('an'); }
function chenTagBL(uidv){ const o=$('#viec-bl'); if(!o) return; const vt=o.selectionStart, truoc=o.value.slice(0,vt).replace(/@([^@\n]{0,25})$/,'@'+tenNg(uidv)+' ');
  o.value=truoc+o.value.slice(vt); $('#goi-y-bl')?.classList.add('an'); o.focus(); o.setSelectionRange(truoc.length,truoc.length); }
function phimBL(e,id){ const hop=$('#goi-y-bl'); if(hop&&!hop.classList.contains('an')&&(e.key==='Enter'||e.key==='Tab')){ e.preventDefault(); hop.querySelector('.muc-tag')?.dispatchEvent(new MouseEvent('mousedown')); return; }
  if(e.key==='Escape'&&hop){ hop.classList.add('an'); return; } if(e.key==='Enter') themBinhLuan(id); }
/* bản 120 (anh hỏi 09/12/2026 "yêu cầu thay đổi ngày của từng đơn vị"): XIN GIA HẠN TỪNG NƠI. Giao nhiều nơi = mỗi nơi 1 việc riêng ⇒ hạn riêng.
   Người nhận / trưởng đơn vị nhận bấm ⏰ Xin gia hạn (ngày mới + lý do) → người giao (hoặc quản trị) Đồng ý = đổi hạn riêng nơi đó / Không đồng ý (lý do).
   t.giaHan={u,den,ly,at,cu,tt:'cho'|'dong'|'tuchoi'|'doi'|'rut',xl}; mọi bước vào Trao đổi + Nhật ký; báo đúng người; người giao thấy trong Chờ tôi xử lý. */
const choGH = t => !!(t&&t.giaHan&&t.giaHan.tt==='cho');
function xinGHduoc(t,u=S.me){ return !!t.due && !khoaViec(t) && !['xong','huy'].includes(t.status) && t.creator!==u && !choGH(t)
  && (laNguoiLam(t,u) || !!(t.assigneeOrg && O(t.assigneeOrg) && O(t.assigneeOrg).head===u)); }
const duyetGHduoc = t => choGH(t) && !khoaViec(t) && (t.creator===S.me || laQuanTri(toi()));
const ngaySauGH = (s,n=1) => { const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
function moXinGH(id){ const t=S.tasks.find(x=>x.id===id); if(!t||!xinGHduoc(t)){ toast('Không xin gia hạn được việc này'); return; }
  const mi=ngaySauGH(t.due>homNay()?t.due:homNay());
  hopNho(`<div class="hoi-noi"><b>⏰ Xin gia hạn</b><div>${esc(t.title)}</div><div>Hạn hiện tại: <b>${ngayVN(t.due)}</b> · Người giao: <b>${esc(tenNg(t.creator))}</b></div></div>
    <div style="margin:8px 0 4px"><b>Xin gia hạn đến ngày</b></div><input type="date" id="gh-ngay" min="${mi}" value="${mi}" style="width:100%;border:1px solid var(--vien);border-radius:6px;padding:6px 8px">
    <div style="margin:10px 0 4px"><b>Lý do</b></div><textarea id="gh-ly" class="o-lon" rows="3" style="width:100%" placeholder="Vì sao cần thêm thời gian, đã làm tới đâu…"></textarea>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="guiXinGH('${id}')">⏰ Gửi xin gia hạn</button></div>`); }
function guiXinGH(id){ const t=S.tasks.find(x=>x.id===id); if(!t||!xinGHduoc(t)){ dongHopNho(); toast('Không xin gia hạn được việc này'); return; }
  const den=$('#gh-ngay').value, ly=$('#gh-ly').value.trim(); if(!den||den<=t.due){ toast('Ngày xin gia hạn phải sau hạn hiện tại '+ngayVN(t.due)); return; } if(!ly){ toast('Cần ghi lý do'); return; }
  const at=new Date().toISOString(); t.giaHan={u:S.me,den,ly,at,cu:t.due,tt:'cho'};
  t.comments.push({u:S.me,t:`⏰ Xin gia hạn từ ${ngayVN(t.due)} đến ${ngayVN(den)}: ${ly}`,at}); ghiNhatKy(t,`Xin gia hạn đến ${ngayVN(den)}`);
  baoTin([t.creator],'viec',`${tenNg(S.me)} xin gia hạn “${t.title}” từ ${ngayVN(t.due)} đến ${ngayVN(den)}: ${ly.slice(0,80)}`,{k:'viec',id}); luu(); dongHopNho(); toast('Đã gửi xin gia hạn tới '+tenNg(t.creator)); veLai(); }
function ketGH(t,tt,txt,them){ const g=t.giaHan, at=new Date().toISOString(); g.tt=tt; g.xl=Object.assign({u:S.me,at},them||{}); t.comments.push({u:S.me,t:txt,at}); ghiNhatKy(t,txt); }
function duyetGH(id){ const t=S.tasks.find(x=>x.id===id); if(!t||!duyetGHduoc(t)){ toast('Không còn yêu cầu gia hạn chờ xem xét'); veLai(); return; } const g=t.giaHan;
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi(nguoiLam(t).filter(u=>u!==t.creator),g.den,()=>duyetGH(id))) return;
  t.due=g.den; ketGH(t,'dong',`✔ Đồng ý gia hạn đến ${ngayVN(g.den)}`);
  baoTin([g.u,...nguoiLam(t)],'viec',`${tenNg(S.me)} đồng ý gia hạn “${t.title}” đến ${ngayVN(g.den)}`,{k:'viec',id}); luu(); toast('Đã đồng ý – hạn mới '+ngayVN(g.den)); veLai(); }
function tuChoiGH(id){ const t0=S.tasks.find(x=>x.id===id); if(!t0||!duyetGHduoc(t0)){ toast('Không còn yêu cầu gia hạn chờ xem xét'); return; }
  hoiLyDo('Lý do không đồng ý gia hạn?', ly=>{ const t=S.tasks.find(x=>x.id===id); if(!duyetGHduoc(t)) return; ketGH(t,'tuchoi',`✗ Không đồng ý gia hạn (giữ hạn ${ngayVN(t.due)}): ${ly}`,{ly});
    baoTin([t.giaHan.u],'viec',`${tenNg(S.me)} không đồng ý gia hạn “${t.title}” – giữ hạn ${ngayVN(t.due)}: ${ly.slice(0,80)}`,{k:'viec',id}); luu(); veLai(); }); }
function rutGH(id){ const t=S.tasks.find(x=>x.id===id); if(!choGH(t)||t.giaHan.u!==S.me) return; ketGH(t,'rut','Rút lại yêu cầu gia hạn');
  baoTin([t.creator],'viec',`${tenNg(S.me)} rút lại yêu cầu gia hạn “${t.title}”`,{k:'viec',id}); luu(); veLai(); }
function theGH(t){ if(!choGH(t)) return ''; const g=t.giaHan, id=t.id;
  return `<div class="kiem cam">⏰ <b>${esc(tenNg(g.u))}</b> xin gia hạn từ <b>${ngayVN(g.cu)}</b> đến <b>${ngayVN(g.den)}</b> (thêm ${soNgay(g.cu,g.den)} ngày) · ${gioVN(g.at)}<div>Lý do: ${esc(g.ly)}</div>
    ${duyetGHduoc(t)?`<div class="hang" style="margin-top:6px;flex-wrap:wrap;gap:6px"><button class="nut chinh nho" onclick="duyetGH('${id}')">✔ Đồng ý – hạn mới ${ngayVN(g.den)}</button><button class="nut nho" onclick="tuChoiGH('${id}')">✗ Không đồng ý</button></div>`
      :`<div style="margin-top:4px"><b>Đang chờ ${esc(tenNg(t.creator))} xem xét.</b>${g.u===S.me?` <a onclick="rutGH('${id}')">Rút lại</a>`:''}</div>`}</div>`; }
/* người giao đổi hạn cả đợt giao nhiều nơi trong 1 lần (nơi đã xong / hủy giữ nguyên) */
function moDoiHanDot(dot){ const a=S.tasks.filter(t=>t.dot===dot&&!['xong','huy'].includes(t.status)&&!khoaViec(t)); if(!a.length||a[0].creator!==S.me&&!laQuanTri(toi())) return;
  const han=a.map(t=>t.due).filter(Boolean).sort();
  hopNho(`<div class="hoi-noi"><b>📅 Đổi hạn cả ${a.length} nơi chưa xong</b><div>${esc(a[0].title)}</div><div>Hạn hiện tại: <b>${han.length?ngayVN(han[0])+(han[han.length-1]!==han[0]?' – '+ngayVN(han[han.length-1]):''):'chưa đặt'}</b></div></div>
    <div style="margin:8px 0 4px"><b>Hạn mới cho tất cả</b></div><input type="date" id="dh-ngay" min="${homNay()}" value="${han[han.length-1]||homNay()}" style="width:100%;border:1px solid var(--vien);border-radius:6px;padding:6px 8px">
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="doiHanDot('${dot}',$('#dh-ngay').value)">Đổi hạn</button></div>`); }
function doiHanDot(dot,den){ if(!den){ toast('Chọn ngày'); return; } const a=S.tasks.filter(t=>t.dot===dot&&!['xong','huy'].includes(t.status)&&!khoaViec(t)); if(!a.length) return;
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi([...new Set(a.flatMap(t=>nguoiLam(t)))].filter(u=>u!==S.me),den,()=>doiHanDot(dot,den))) return;
  a.forEach(t=>{ if(t.due===den) return; if(choGH(t)) ketGH(t,'doi',`Người giao đổi hạn cả đợt thành ${ngayVN(den)}`); t.due=den; ghiNhatKy(t,'Sửa hạn cả đợt: '+ngayVN(den));
    baoTin(t.assignee?nguoiLam(t):[O(t.assigneeOrg)?.head],'viec',`${tenNg(S.me)} đổi hạn “${t.title}” thành ${ngayVN(den)}`,{k:'viec',id:t.id}); });
  dongHopNho(); luu(); toast('Đã đổi hạn '+a.length+' nơi thành '+ngayVN(den)); ve(); }
function phanCho(id){ const t=S.tasks.find(x=>x.id===id); if(!t||khoaViec(t)){ toast(t?loiDoiTT(t,'dang'):'Không thấy việc'); return; } const u=$('#phan-cho').value;
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi([u],t.due,()=>phanCho(id))) return; t.assignee=u; ghiNhatKy(t,'Phân cho '+tenNg(u)); luu(); toast('Đã phân cho '+tenNg(u)); veLai(); }
function traLai(id){ const t0=S.tasks.find(x=>x.id===id); if(!t0||t0.status!=='duyet'||!giaoViec(t0)){ toast('Chỉ người giao trả lại được việc đang chờ duyệt'); return; }
  hoiLyDo('Lý do trả lại?', ly=>{ const t=S.tasks.find(x=>x.id===id); t.status='dang'; baoTin(nguoiLam(t),'viec',`${tenNg(S.me)} trả lại việc “${t.title}”: ${ly}`,{k:'viec',id}); t.comments.push({u:S.me,t:'Trả lại: '+ly,at:new Date().toISOString()}); ghiNhatKy(t,'Trả lại'); luu(); veLai(); } ); }
function nhanChiDao(id){ const t=S.tasks.find(x=>x.id===id); if(!t) return; t.nhan=new Date().toISOString(); if(t.status==='chua') t.status='dang'; ghiNhatKy(t,'Đã nhận chỉ đạo'); luu(); toast('Đã xác nhận nhận chỉ đạo'); veLai(); }

/* ---------- TRANG: Danh bạ & tổ chức ---------- */
function trangNhanSu(){ const sel=UI.nsNode&&O(UI.nsNode)?UI.nsNode:GOC_TC(); const o=O(sel), cay=dbNhanh(sel,0,dbNguon(sel));
  return `<div class="luoi luoi-ben"><div class="the"><div class="dau-the"><h2>Sơ đồ tổ chức</h2></div><div class="cay">${cayHtml(GOC_TC(),id=>`UI.nsNode='${id}';ve()`,sel,false)}</div>
    ${typeof quanLyDuocTK==='function'&&quanLyDuocTK(toi())?`<div class="cach"></div><div class="hang" style="flex-wrap:wrap;gap:6px"><button class="nut" onclick="moNhapTK()">⬆ Nhập nhân sự từ Excel</button><button class="nut" onclick="taiFileMau()">⬇ Tải file mẫu</button></div>
      <div class="ghi-chu" style="margin-top:6px">${laQTHT(toi())?'Bạn nhập được cho mọi đơn vị.':'Bạn nhập được cho <b>'+esc(donViCua(toi()).name)+'</b>.'} Ai được nhập do bảng quyền quyết định (Quản trị → Tài khoản & phân quyền).</div>`:''}</div>
  <div class="the"><div class="dau-the"><h2>${esc(o.name)}</h2><span class="nhan trang">${o.loai}</span><div class="phai">${typeof thayKenh!=='function'||thayKenh('k:'+sel)?`<button class="nut" onclick="moKenh('k:${sel}')">💬 Nhắn ${esc(o.loai.toLowerCase())} này</button>`:''}${giaoDuocGV({t:'o',id:sel})?`<button class="nut" onclick="UI.chonNhan=[{t:'o',id:'${sel}'}];moGiaoViec('')">✅ Giao việc cho ${esc(o.loai.toLowerCase())}</button>`:''}</div></div>
    <div class="hang" style="margin-bottom:6px;flex-wrap:wrap"><div>Người đứng đầu: <b>${o.head?esc(tenDauDV(o.head)):'—'}</b> · ${cay.n} người</div>
      ${con(sel).length?`<div class="phai"><button class="nut nho" onclick="dbMoHet('${sel}',true)">▾ Mở hết</button><button class="nut nho" onclick="dbMoHet('${sel}',false)">▸ Thu gọn</button></div>`:''}</div>
    <div class="db-cay">${cay.h}</div>
    <div class="ghi-chu" style="margin-top:10px"><b>Xếp theo chức danh:</b> Hội đồng quản trị → Ban Tổng Giám đốc → Cơ quan Công ty và các đơn vị (cùng cấp); trong mỗi đơn vị trưởng đứng đầu, rồi phó, rồi nhân viên. Bấm dòng đơn vị để mở / thu.
      <b>Cấp 1 / Cấp 2:</b> đơn vị cấp 2 nằm ngay dưới đơn vị cấp 1 quản lý nó – cấp 1 xem và chỉ đạo việc của cấp 2; văn thư, sổ công văn, luồng duyệt cấp 2 vẫn riêng. <b>Quyền xem tự suy ra từ sơ đồ:</b> người đứng đầu (hoặc người <b>phụ trách</b>) thấy việc, chat và KPI của toàn bộ nhánh dưới; nhân viên chỉ thấy phần của mình.</div></div></div>`; }
/* bản 62: DANH BẠ DẠNG CÂY — Chủ tịch (HĐQT) ▸ Ban Tổng Giám đốc (TGĐ + Phó TGĐ ở bất cứ đơn vị nào) ▸ Cơ quan Công ty | các Ngành / đơn vị cùng cấp.
   Người đã đưa lên HĐQT / Ban TGĐ không lặp lại ở đơn vị chính (dòng đơn vị ghi "Đứng đầu: …"). Tài khoản đã khoá (nghỉ việc) không hiện. */
function hangCD(u){ const t=(u.title||'').toLowerCase().trim(), hd=/hđqt|hội đồng quản trị/.test(t)||u.org==='HDQT';
  if(/^chủ tịch/.test(t)&&hd) return 0; if(/^phó chủ tịch/.test(t)&&hd) return 1; if(/^thành viên/.test(t)&&hd) return 2;
  if(/^tổng giám đốc/.test(t)||u.role==='tgd') return 3; if(/^phó (tổng giám đốc|tgđ)/.test(t)) return 4;
  if(/^giám đốc/.test(t)) return 10; if(/^phó giám đốc/.test(t)) return 11; if(/^kế toán trưởng/.test(t)) return 12;
  if(/^(trưởng|quản đốc)/.test(t)) return 13; if(/^phó/.test(t)) return 14; if(/^thư ký/.test(t)) return 15; return 20; }
const hangTrong = (u,oid) => (O(oid)||{}).head===u.id ? -1 : hangCD(u);
const xepCD = (ds,oid) => ds.map((u,i)=>[u,i]).sort((a,b)=>hangTrong(a[0],oid)-hangTrong(b[0],oid)||a[1]-b[1]).map(x=>x[0]);
function dbNguon(sel){ const cay=cayDuoi(sel), song=u=>u&&u.trangThai!=='khoa'&&!laTKHT(u), trong=S.users.filter(u=>song(u)&&cay.includes(u.org));
  /* bản 185 (anh 14/12/2026: "ông Hoè và ông Hoài nằm trong HĐQT"): người KIÊM thành viên HĐQT (o.pho / phuTrach của HDQT) hiện ở HĐQT
     và VẪN ở Ban TGĐ theo chức chính */
  const kiemHD=u=>u.org!=='HDQT'&&kiemNhiem(u.id).some(k=>k.o.id==='HDQT');
  const dsHD=cay.includes('HDQT')?trong.filter(u=>u.org==='HDQT'||hangCD(u)<3||kiemHD(u)):[];
  const dsBG=cay.includes('PT')?trong.filter(u=>(!dsHD.includes(u)||kiemHD(u))&&(u.org==='PT'||(hangCD(u)>=3&&hangCD(u)<5))):[];
  const da=new Set([...dsHD,...dsBG].map(u=>u.id));
  return oid => oid==='HDQT'?dsHD : oid==='PT'?dsBG
    : thanhVien(oid).filter(u=>song(u)&&!da.has(u.id)).concat(S.users.filter(u=>song(u)&&u.org!==oid&&!da.has(u.id)&&kiemNhiem(u.id).some(k=>k.o.id===oid))); }
const dbMoCua = (oid,d) => { const m=(UI.dbMo||{})[oid]; return m===undefined ? (d===0||oid==='PT') : m; };
function dbMo(oid,d){ UI.dbMo=UI.dbMo||{}; UI.dbMo[oid]=!dbMoCua(oid,d); ve(); }
function dbMoHet(sel,v){ UI.dbMo=UI.dbMo||{}; cayDuoi(sel).forEach(id=>UI.dbMo[id]=v); UI.dbMo[sel]=true; ve(); }
function dbDong(u,oid){ const k=u.org!==oid?kiemNhiem(u.id).find(x=>x.o.id===oid):null, ld=['HDQT','PT'].includes(oid);
  const nhan=k?`<span class="nhan lam">${k.vai==='phutrach'?'Phụ trách':'Kiêm nhiệm'}</span>`:(!ld&&O(oid).head===u.id?'<span class="nhan lam">Trưởng</span>':'');
  const dau=ld&&u.org!==oid?donViDungDau(u.id).map(o=>'Đứng đầu '+tenNgan(o)).join('; '):'';
  /* bản 190 (anh 14/12/2026): dòng ở đơn vị chính ghi thêm chức kiêm nhiệm – VD Lê Văn Luận: Phó TGĐ · Kiêm: Giám đốc Xí nghiệp 380 */
  const kiem=k?'':kiemNhiem(u.id).filter(x=>x.o.id!==oid).map(x=>x.ten).join('; ');
  return `<div class="db-nguoi"><div class="db-ten">${anh(u,22)} <b class="mot-dong">${esc(u.name)}</b>${nhan}</div>
    <div class="db-cd">${k?esc(k.ten)+`<div class="db-phu">Chính: ${esc(u.title||'')}</div>`:esc(u.title||'')}${kiem?`<div class="db-phu">Kiêm: ${esc(kiem)}</div>`:''}${dau?`<div class="db-phu">${esc(dau)}</div>`:''}</div>
    <div class="db-nut">${u.id===S.me?'':`<button class="nut-chu" onclick="moChatRieng('${u.id}')">${nhanDuoc(S.me,u.id)?'💬 Nhắn':'🤝 Kết nối'}</button>`}${giaoDuocGV({t:'u',id:u.id})?`<button class="nut-chu" onclick="UI.chonNhan=[{t:'u',id:'${u.id}'}];moGiaoViec('')">✅ Giao việc</button>`:''}</div></div>`; }
/* bản 191 (anh 14/12/2026 duyệt): danh bạ ghi rõ CẤP – đơn vị có nhãn "Cấp 1" / "Cấp 2 · thuộc …", đơn vị cấp 2 xếp NGAY DƯỚI đơn vị cấp 1
   của nó (lùi vào, có vạch nối). CHỈ hiển thị – không đổi o.parent (cấp 2 vẫn văn thư / sổ / duyệt riêng, xem bản 186); số người tính riêng từng đơn vị. */
function xepCapDB(cs){ const ids=new Set(cs.map(c=>c.id)), kq=[];
  cs.filter(c=>!(c.capTren&&ids.has(c.capTren))).forEach(c=>{ kq.push(c); cs.filter(x=>x.capTren===c.id&&x.id!==c.id).forEach(x=>kq.push(x)); });
  return kq; }
function nhanCapDB(o){ if(!o||o.loai!=='Đơn vị') return ''; const t=capTrenCua(o);
  return t?`<span class="db-cap c2">Cấp 2 · thuộc ${esc(tenNgan(t))}</span>`:`<span class="db-cap">Cấp 1</span>`; }
function dbNhanh(oid,d,tvCua){ const o=O(oid), tv=xepCD(tvCua(oid),oid), nh=xepCapDB(con(oid)).map(c=>dbNhanh(c.id,d+1,tvCua));
  const ids=new Set([...tv.map(u=>u.id),...nh.flatMap(x=>x.ids)]);
  const than=tv.map(u=>dbDong(u,oid)).join('')+nh.map(x=>x.h).join('');
  if(d===0) return {n:ids.size,ids:[...ids],h:than||'<div style="padding:8px 0">Chưa có ai.</div>'};
  const mo=dbMoCua(oid,d), ten=oid==='HDQT'?'⚖️ Hội đồng quản trị':oid==='PT'?'👔 Ban Tổng Giám đốc':((typeof IC_DV!=='undefined'&&IC_DV[o.loai])||'🏢')+' '+esc(o.name);
  const ptU=(o.phuTrach||[]).map(x=>U(x.u)).filter(u=>u&&u.trangThai!=='khoa'&&!tv.includes(u));
  const dau=['HDQT','PT'].includes(oid)?'':[o.head&&U(o.head)&&!tv.some(u=>u.id===o.head)?`Đứng đầu: <b>${esc(tenDauDV(o.head))}</b>`:'',ptU.length?`Phụ trách: <b>${ptU.map(u=>esc(u.name)).join(', ')}</b>`:''].filter(Boolean).map(x=>`<span class="db-dau">${x}</span>`).join('');
  return {n:ids.size,ids:[...ids],h:`<div class="db-khoi ${capTrenCua(o)&&O(o.capTren)&&O(o.capTren).parent===o.parent?'db-cap2':''}"><div class="db-nhom" onclick="dbMo('${oid}',${d})"><span class="mui">${mo?'▾':'▸'}</span><b>${ten}</b>${nhanCapDB(o)}<span class="db-dem">· ${ids.size} người</span>${dau}</div>${mo?`<div class="db-con">${than}</div>`:''}</div>`}; }
function cayHtml(id, onClickFn, sel, hienNguoi, dem){ const o=O(id); const cs=con(id);
  const mo = UI['cay_'+id]!==false;
  let h=`<div class="nut-cay ${sel===id?'on':''}" onclick="${onClickFn(id)}"><span class="mui" onclick="event.stopPropagation();UI['cay_${id}']=${!mo};ve()">${cs.length||hienNguoi?(mo?'▾':'▸'):'·'}</span><span class="ten-cay">${esc(o.name)}</span>${dem?dem(id):''}</div>`;
  if(mo && (cs.length||hienNguoi)){ h+=`<div class="con">`+cs.map(c=>cayHtml(c.id,onClickFn,sel,hienNguoi,dem)).join('');
    if(hienNguoi) h+=xepCD(thanhVien(id),id).map(u=>`<div class="nut-cay nguoi ${sel==='u:'+u.id?'on':''}" onclick="${onClickFn('u:'+u.id)}"><span class="mui">👤</span><span class="ten-cay">${esc(u.name)}</span>${dem?dem('u:'+u.id):''}</div>`).join('');
    h+='</div>'; }
  return h; }

/* ---------- TRANG: Công văn (sắp có) ---------- */
/* bản 287 (anh 16/12/2026 "nên để những ai không có quyền nhấn vào có thông báo bạn ko có quyền quản trị"): tab Hệ thống chỉ cho
   Quản trị hệ thống / quyền xem tất cả / sao lưu; người khác thấy thông báo + các tab quản trị mình được dùng (vps_loi 44–48: S.saoluu chưa có ⇒ lỗi 'map'). */
const duocQTHeThong = (u=toi()) => !!u && (laQuanTri(u) || coQuyen(u,'taiKhoan') || coQuyen(u,'saoLuu'));
function tabQTDuoc(u=toi()){ const r=[];
  if(typeof quanLyDuocTK==='function'&&quanLyDuocTK(u)||coQuyen(u,'toChuc')) r.push('taikhoan');
  if(typeof soSuaLVB==='function'&&(soSuaLVB(u.id).length||xemHetLVB(u.id))) r.push('luongvb');
  return QT_TAB.filter(x=>r.includes(x[0])); }
function khongQuyenQT(){ const ds=tabQTDuoc();
  return `<div class="the" style="max-width:720px"><h2 style="margin-top:0">🔒 Bạn không có quyền quản trị hệ thống</h2>
    <div>Phần <b>Hệ thống</b> (đăng nhập, quy tắc, sao lưu, đồng bộ) chỉ dành cho <b>Quản trị hệ thống</b> (P.CNTT). Cần cấp quyền thì liên hệ P.CNTT.</div>
    ${ds.length?`<div style="margin-top:10px">Bạn được dùng: ${ds.map(([k,ic,ten])=>`<a class="nut" href="#${k}" style="margin:4px 6px 0 0">${ic} ${ten}</a>`).join('')}</div>`:''}
    <div style="margin-top:10px"><a class="nut chinh" href="#homnay">🏠 Về Hôm nay</a></div></div>`; }
function trangQuanTri(){ if(!duocQTHeThong()) return khongQuyenQT(); const qt=coQuyen(toi(),'saoLuu');
  return theDangNhap() + theAIPTB() + theQuyTacViec() + theQuyTacChat() + `<div class="luoi luoi-2"><div class="luoi">
  <div class="the"><div class="dau-the"><h2>Sao lưu & khôi phục</h2><div class="phai"><button class="nut chinh" ${qt?'':'disabled'} onclick="saoLuuNgay()">Sao lưu ngay</button></div></div>
    <div class="ghi-chu" style="margin-bottom:8px">Tự sao lưu <b>23:00 mỗi đêm</b>, giữ <b>30 bản</b> gần nhất, có bản sao đẩy lên OneDrive / Google Drive của công ty.</div>
    <table class="bang"><tr><th>Bản sao lưu</th><th>Dung lượng</th><th></th></tr>${(S.saoluu||[]).map(b=>`<tr><td>${esc(b.ten)}</td><td>${b.co}</td><td><button class="nut nho" ${qt?'':'disabled'} onclick="hoi('Khôi phục về ${esc(b.ten)}? Dữ liệu hiện tại sẽ được sao lưu trước.',()=>toast('Bản thật: tự sao lưu hiện trạng rồi khôi phục'))">Khôi phục</button></td></tr>`).join('')}</table></div>
  ${theCapNhat()}
  <div class="the chi-mau"><h2>Dữ liệu của bản mẫu</h2><div class="ghi-chu">Bản mẫu lưu trong trình duyệt của máy này (chỉ để thử luồng).</div><div class="cach"></div>
    <div class="hang"><a class="nut" href="#thungrac">🗑️ Thùng rác (${(S.thungRac||[]).length})</a><label class="nut">⬆ Nhập dữ liệu<input type="file" accept=".json" class="an" onchange="nhapJson(this)"></label>${localStorage.getItem(KEY+'_truoc_capnhat')?'<button class="nut" onclick="khoiPhucTruocCapNhat()">↩ Khôi phục dữ liệu trước lần cập nhật</button>':''}<button class="nut do" onclick="if(typeof DB!=='undefined'&&DB.bat){ toast('Chỉ dùng ở bản mẫu'); return; } hoi('Đặt lại toàn bộ dữ liệu mẫu ban đầu?',()=>{S=DU_LIEU_MAU();luu();ve();toast('Đã đặt lại dữ liệu mẫu')})">Đặt lại dữ liệu mẫu</button></div></div>
  </div><div class="luoi">
  <div class="the"><h2>Tình trạng máy chủ</h2><table class="bang"><tr><td>Nơi chạy</td><td><b>Máy phòng IT (chạy thử)</b> → sau chuyển VPS</td></tr><tr><td>Ổ đĩa</td><td>12 / 200 GB <div class="thanh"><i style="width:6%"></i></div></td></tr><tr><td>Người đang dùng</td><td>—</td></tr><tr><td>HTTPS</td><td><span class="nhan xanh">Tự gia hạn</span></td></tr></table></div>
  <div class="the"><h2>Cài đặt lên VPS — 1 lệnh</h2><div class="ghi-chu"><ol><li>Thuê VPS Ubuntu 24.04 (4 nhân / 8 GB / 200 GB), trỏ tên miền con về IP của VPS.</li><li>Chép thư mục cài đặt lên VPS, chạy <code>sudo ./caidat.sh</code>, trả lời 3 câu: tên miền, email quản trị, mật khẩu ban đầu.</li><li>Trên máy chạy thử: bấm <b>Sao lưu ngay</b> → tải bản sao lưu → trên VPS bấm <b>Khôi phục</b>. Xong việc chuyển.</li></ol>Mọi việc quản trị hằng ngày làm trên trang này, không cần gõ lệnh.</div></div>
  </div></div>`; }
function saoLuuNgay(){ const d=new Date(); const p=n=>String(n).padStart(2,'0'); S.saoluu.unshift({ten:`vanphongso_${homNay()}_${p(d.getHours())}${p(d.getMinutes())}.bak`,co:'18 MB'}); luu(); ve(); toast('Đã sao lưu'); }
function xuatJson(){ toast('Không cho xuất dữ liệu ra tệp'); }   // anh chốt 08/12/2026: bỏ Xuất dữ liệu (.json) – dữ liệu không được mang ra ngoài
function nhapJson(inp){ if(typeof DB!=='undefined'&&DB.bat){ toast('Chỉ dùng ở bản mẫu – trên máy chủ không được thay cả bộ dữ liệu'); return; } const f=inp.files[0]; if(!f) return; f.text().then(t=>{ try{ const d=JSON.parse(t); if(!d||!Array.isArray(d.users)) throw 0; S=lamSachNhap(d); luu(); taiDuLieu(); if(!batDauPhien()) return; ve(); toast('Đã nhập dữ liệu (đã lọc nội dung không an toàn)'); }catch(e){ toast('Tệp không đúng định dạng bản mẫu.'); } }); }

/* ---------- khởi động ---------- */
window.addEventListener('hashchange', ()=>{ dongNgan(); NGAN_DONG=null; ve(); });
document.addEventListener('keydown', e=>{ if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){ e.preventDefault(); moNhanToi(); } if(e.key==='Escape'){ if($('#hop-nho')) bamNgoai('hop-nho',dongHopNho); else if($('#hop')) bamNgoai('hop',dongHop); else if($('#ngan')) bamNgoai('ngan',dongNgan,true); } });
/* bản 300 (anh 17/12/2026: điện thoại kéo xuống bị thoát ra màn hình chính): tải lại trang (kéo xuống, lên bản mới, mạng chập chờn) ⇒ Ở LẠI trang đang xem, kể cả kênh chat đang mở.
   Chỉ đăng nhập mới (vaoApp) / đổi "Xem với vai" / trang không tồn tại mới về Hôm nay; trang không có quyền thì chính trang đó báo như cũ. */
const KD_KENH='vps_kenh_dang_xem';
function nhoKenhKD(){ try{ if(UI.chatKenh) sessionStorage.setItem(KD_KENH, JSON.stringify({u:S.me, ch:UI.chatKenh, xem:UI.chatXem||''})); }catch(e){} }
function giuTrangKD(){ const t=trangHienTai(); if(!TRANG[t]){ history.replaceState(null,'',location.pathname+location.search+'#homnay'); return; }
  if(t==='chat' && !UI.chatKenh) try{ const k=JSON.parse(sessionStorage.getItem(KD_KENH)||'null'); if(k && k.u===S.me && k.ch){ UI.chatKenh=k.ch; if(k.xem) UI.chatXem=k.xem; } }catch(e){} }
window.addEventListener('DOMContentLoaded', ()=>{ taiDuLieu(); const cb=$('.chan-ben'); if(cb) cb.innerHTML=`Phiên bản ${PB_APP} · bản mẫu – dữ liệu giả<br>Công ty CP Phú Tài`; if(!batDauPhien()) return; giuTrangKD(); ve(); setTimeout(kiemNhacLich,1500); });

/* tệp của việc: người giao đính kèm, người nhận nộp kết quả; nội dung nằm trong kho tệp (kho.js) */
function themTepViec(id, files){ const t=S.tasks.find(x=>x.id===id); if(!t||khoaViec(t)){ toast(t?loiDoiTT(t,'dang'):'Không thấy việc'); return; } const ds=[...files].map(f=>({...ganTep(f), u:S.me, at:new Date().toISOString()}));
  t.files=(t.files||[]).concat(ds); ghiNhatKy(t,'Thêm tệp: '+ds.map(f=>f.ten).join(', '));
  const bao=canBo(t).filter(x=>x&&x!==S.me); if(bao.length) baoTin(bao,'viec',`${tenNg(S.me)} thêm tệp vào việc: ${t.title}`,{k:'viec',id});
  luu(); ve(); moViec(id); toast('Đã thêm '+ds.length+' tệp'); }

/* Điện thoại: bảng có dòng tiêu đề tự đổi thành từng thẻ (mỗi dòng 1 thẻ, ô ghi kèm tên cột) – khỏi kéo ngang.
   Bảng ma trận (.ma-tran, .ma-quyen) giữ nguyên dạng bảng, kéo ngang. */
function theHoaBang(goc){ (goc||document).querySelectorAll('table.bang:not([data-the])').forEach(t=>{ t.dataset.the='1';
    if(t.matches('.ma-tran,.ma-quyen')) return;
    const dau=[...t.rows].find(r=>r.querySelector('th')); if(!dau||dau.cells.length<3) return;
    const ten=[...dau.cells].map(c=>c.textContent.trim()); dau.classList.add('dau-bang'); t.classList.add('bang-the'); if(/^Mã/.test(ten[0])) t.classList.add('co-ma');
    [...t.rows].forEach(r=>{ if(r===dau) return; let i=0; [...r.cells].forEach(c=>{ const l=ten[i]||''; if(l&&i>0){ if(/^(Chức danh|Đơn vị)$/.test(l)) c.classList.add('o-phu'); else c.dataset.l=l; } else if(!l) c.classList.add('o-nut'); i+=c.colSpan||1; }); }); }); }
new MutationObserver(()=>theHoaBang()).observe(document.documentElement,{childList:true,subtree:true});
/* bản 165: hàng cuộn ngang (tab, lọc, giai đoạn…) trên máy tính – lăn chuột dọc thì cuộn ngang, như vuốt trên điện thoại */
const SEL_NGANG='.tab,.hang-loc,.loc-gd,.lb-ds,.kho-tab,.tb-chip,.fb-loc,.cuon-ngang', laChuot=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
function muiNgang(){ if(!laChuot()) return; document.querySelectorAll(SEL_NGANG).forEach(el=>{ let t=el.querySelector(':scope>.mui-ng.trai'), p=el.querySelector(':scope>.mui-ng.phai');
    if(el.scrollWidth<=el.clientWidth+2&&!(t&&!t.classList.contains('an'))&&!(p&&!p.classList.contains('an'))){ t&&t.remove(); p&&p.remove(); return; }
    const nut=(c,k,d)=>{ const b=document.createElement('button'); b.type='button'; b.className='mui-ng '+c; b.textContent=k; b.title=d<0?'Xem các mục bên trái':'Xem thêm các mục bên phải';
      b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); el.scrollBy({left:d*Math.max(160,el.clientWidth*0.7),behavior:'smooth'}); }; return b; };
    if(!t){ t=nut('trai','‹',-1); el.prepend(t); } if(!p){ p=nut('phai','›',1); el.append(p); }
    t.classList.toggle('an', el.scrollLeft<=1); p.classList.toggle('an', el.scrollLeft>=el.scrollWidth-el.clientWidth-1); }); }
let _hMN=0; const henMuiNgang=()=>{ cancelAnimationFrame(_hMN); _hMN=requestAnimationFrame(muiNgang); };
new MutationObserver(henMuiNgang).observe(document.body,{childList:true,subtree:true}); addEventListener('resize',henMuiNgang);
document.addEventListener('scroll', e=>{ const el=e.target; if(el&&el.matches&&el.matches(SEL_NGANG)) henMuiNgang(); }, true);
document.addEventListener('wheel', e=>{ if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)) return; const el=e.target.closest&&e.target.closest(SEL_NGANG); if(!el||el.scrollWidth<=el.clientWidth+1) return;
  const max=el.scrollWidth-el.clientWidth, moi=Math.max(0,Math.min(max,el.scrollLeft+e.deltaY)); if(moi===el.scrollLeft) return; el.scrollLeft=moi; e.preventDefault(); }, {passive:false});
