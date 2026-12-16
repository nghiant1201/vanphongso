/* Chữ ký cá nhân + ký văn bản: kéo chữ ký vào ô ký, kéo góc / bấm − + để chỉnh cỡ.
   PDF thật: xem bằng pdf.js, đóng dấu chữ ký vào tệp bằng pdf-lib (tự phục vụ trong thuvien/). */
const PDF_TAM = {};      // id công văn → File PDF dự thảo (chỉ trong phiên này)
const PDF_DA_KY = {};    // id công văn → {url, ten} PDF đã ký (chỉ trong phiên này)
let SO_PDF = null;       // PDF vừa chọn trong hộp soạn, gắn vào công văn khi lưu
function PDF_TAM_CHO(lay){ const f=SO_PDF; if(lay) SO_PDF=null; return f; }
let KY = null;           // trạng thái màn ký đang mở
const CDN = 'thuvien/';   // thư viện PDF tự phục vụ (đã đối chiếu SRI với cdnjs) – không phụ thuộc máy chủ ngoài
const chuKyCua = u => (S.chuKy||{})[u];

function nhanTepSoan(f){ if(/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name)) SO_PDF=f; return ganTep(f); }
function napThuVien(src, ten){ if(window[ten]) return Promise.resolve(window[ten]);
  return new Promise((ok,loi)=>{ const s=document.createElement('script'); s.src=CDN+src; s.onload=()=>window[ten]?ok(window[ten]):loi(new Error('Không nạp được '+ten)); s.onerror=()=>loi(new Error('Không tải được thư viện '+ten+' (cần mạng)')); document.head.appendChild(s); }); }
async function napPdfJs(){ const lib=await napThuVien('pdf.js/3.11.174/pdf.min.js','pdfjsLib'); lib.GlobalWorkerOptions.workerSrc=CDN+'pdf.js/3.11.174/pdf.worker.min.js'; return lib; }

/* ---------- xử lý ảnh chữ ký: bỏ nền trắng, cắt sát, tối đa 500px ---------- */
function catChuKy(nguon, w, h, boNen){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.drawImage(nguon,0,0,w,h);
  const d=g.getImageData(0,0,w,h), p=d.data; let x0=w,y0=h,x1=-1,y1=-1;
  for(let i=0;i<p.length;i+=4){ if(boNen){ const s=(p[i]+p[i+1]+p[i+2])/3; if(s>215) p[i+3]=0; else if(s>160) p[i+3]=Math.round(p[i+3]*(215-s)/55); }
    if(p[i+3]>24){ const k=i/4, x=k%w, y=(k-x)/w; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
  if(x1<0) return null; g.putImageData(d,0,0);
  const le=6; x0=Math.max(0,x0-le); y0=Math.max(0,y0-le); x1=Math.min(w-1,x1+le); y1=Math.min(h-1,y1+le);
  const cw=x1-x0+1, ch=y1-y0+1, tl=Math.min(1,500/Math.max(cw,ch)); const o=document.createElement('canvas'); o.width=Math.round(cw*tl); o.height=Math.round(ch*tl);
  o.getContext('2d').drawImage(c,x0,y0,cw,ch,0,0,o.width,o.height); return o.toDataURL('image/png'); }
function docAnhKy(file, xong){ if(!file) return; if(!/^image\//.test(file.type)){ toast('Chọn tệp ảnh (PNG, JPG)'); return; }
  const r=new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{ const tl=Math.min(1,1200/Math.max(im.width,im.height));
      const url=catChuKy(im,Math.round(im.width*tl),Math.round(im.height*tl),true); if(!url){ toast('Ảnh không thấy nét chữ ký'); return; } luuChuKy(url); xong&&xong(); };
    im.src=r.result; }; r.readAsDataURL(file); }
function luuChuKy(url){ S.chuKy=S.chuKy||{}; S.chuKy[S.me]=url; if(!luu()){ delete S.chuKy[S.me]; return; } toast('Đã lưu chữ ký của bạn'); }
function xoaChuKy(){ hoi('Xoá chữ ký của bạn? Văn bản đã ký trước đây vẫn giữ nguyên.',()=>{ const tr=boThungRac('chuky',S.chuKy[S.me],'Chữ ký của '+toi().name,{uid:S.me}); delete S.chuKy[S.me]; luu(); ve(); toastHoanTac('Đã xoá chữ ký',tr); }); }

/* ---------- vẽ chữ ký bằng tay / chuột ---------- */
function htmlVeKy(){ return `<div class="ve-ky"><canvas id="bang-ve" width="600" height="240"></canvas><span class="ve-goi">Ký vào đây</span></div>
  <div class="hang" style="margin-top:8px"><button class="nut" onclick="xoaBangVe()">↺ Vẽ lại</button><button class="nut chinh" onclick="luuBangVe()">💾 Lưu chữ ký vừa vẽ</button></div>`; }
function ganBangVe(){ const c=$('#bang-ve'); if(!c) return; const g=c.getContext('2d'); g.lineWidth=4; g.lineCap='round'; g.lineJoin='round'; g.strokeStyle='#0d2a8a'; c._co=false;
  const toaDo=e=>{ const r=c.getBoundingClientRect(); return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]; };
  let ve=false; c.onpointerdown=e=>{ ve=true; try{ c.setPointerCapture(e.pointerId); }catch(_){} const [x,y]=toaDo(e); g.beginPath(); g.moveTo(x,y); c._co=true; c.parentNode.classList.add('co'); };
  c.onpointermove=e=>{ if(!ve) return; const [x,y]=toaDo(e); g.lineTo(x,y); g.stroke(); };
  c.onpointerup=c.onpointercancel=()=>{ ve=false; }; }
function xoaBangVe(){ const c=$('#bang-ve'); c.getContext('2d').clearRect(0,0,c.width,c.height); c._co=false; c.parentNode.classList.remove('co'); }
function luuBangVe(){ const c=$('#bang-ve'); if(!c._co){ toast('Hãy ký vào khung trước'); return; } const url=catChuKy(c,c.width,c.height,false); if(!url){ toast('Chưa thấy nét ký'); return; }
  luuChuKy(url); if(KY&&!KY.anh){ KY.anh=url; napLaiKy(); } else ve(); }   /* bản 109: vẽ chữ ký xong ⇒ nạp file PDF như khi tải ảnh chữ ký */

/* ---------- trang "Chữ ký của tôi" ---------- */
/* bản 131 (BUG-00, anh chốt 10/12/2026 “cứ tạo nhưng không bắt buộc nhập”): thêm năm sinh, CCCD, địa chỉ thường trú – TUỲ CHỌN.
   Lưu riêng ở S.hoSo[uid] (máy chủ: RIENG_UID – mỗi người chỉ thấy / sửa phần của mình, người khác kể cả quản trị không nhận được). */
const hoSoRieng = (uidv=S.me) => ((S.hoSo||{})[uidv])||{};
function luuHoSoCN(){ const v=($('#hs-dt')?.value||'').trim(); if(v&&!/^\+?[0-9 .\-]{8,20}$/.test(v)){ toast('Số điện thoại chưa đúng (8–15 chữ số)'); return; }
  const ns=($('#hs-ns')?.value||'').trim(), cc=($('#hs-cccd')?.value||'').replace(/\s/g,''), dc=($('#hs-dc')?.value||'').trim().slice(0,300);
  if(ns&&!/^(19|20)\d\d$/.test(ns)){ toast('Năm sinh ghi 4 số, VD 1985'); return; }
  if(cc&&!/^\d{12}$/.test(cc)){ toast('Số CCCD gồm 12 chữ số'); return; }
  const u=toi(); if(!u||!u.id) return; u.dt=v;
  if(!S.hoSo||typeof S.hoSo!=='object'||Array.isArray(S.hoSo)) S.hoSo={};
  const r={}; if(ns) r.ns=ns; if(cc) r.cccd=cc; if(dc) r.dc=dc; if(Object.keys(r).length) S.hoSo[u.id]=r; else delete S.hoSo[u.id];
  luu(); ve(); toast('Đã lưu hồ sơ'); }
function trangChuKy(){ const ck=chuKyCua(S.me); setTimeout(ganBangVe,30);
  const u=toi(), dv=O(u.org);
  /* bản 116 (UAT anh Vũ C06): HỒ SƠ CÁ NHÂN – họ tên, chức vụ, đơn vị do quản trị cập nhật; người dùng tự sửa số điện thoại.
     Anh chốt 08/12/2026: KHÔNG lưu CCCD, địa chỉ thường trú (dữ liệu cá nhân nhạy cảm – để ở phần mềm nhân sự). */
  return `<div class="the" style="max-width:720px">
    <h3 style="margin-top:0">👤 Hồ sơ cá nhân</h3>
    <div class="ho-so-ca-nhan" style="display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:6px 12px;align-items:center">
      <span>Họ và tên</span><b>${esc(u.name)}</b>
      <span>Chức vụ</span><b>${esc(u.title||'—')}</b>
      <span>Đơn vị công tác</span><b>${esc(dv?tenNgan(dv):'—')}</b>
      ${u.email?`<span>Email</span><b style="word-break:break-all">${esc(u.email)}</b>`:''}
      <span>Điện thoại cá nhân</span><input id="hs-dt" class="o-nhap" inputmode="tel" maxlength="20" value="${esc(u.dt||'')}" placeholder="VD 0905 123 456" style="min-width:0">
      <span>Năm sinh</span><input id="hs-ns" class="o-nhap" inputmode="numeric" maxlength="4" value="${esc(hoSoRieng().ns||'')}" placeholder="Không bắt buộc – VD 1985" style="min-width:0">
      <span>Số CCCD</span><input id="hs-cccd" class="o-nhap" inputmode="numeric" maxlength="14" value="${esc(hoSoRieng().cccd||'')}" placeholder="Không bắt buộc – 12 chữ số" style="min-width:0">
      <span>Địa chỉ thường trú</span><input id="hs-dc" class="o-nhap" maxlength="300" value="${esc(hoSoRieng().dc||'')}" placeholder="Không bắt buộc" style="min-width:0">
      <span></span><div><button class="nut chinh" onclick="luuHoSoCN()">💾 Lưu hồ sơ</button></div>
    </div>
    <div class="ghi-chu" style="margin-top:8px">Họ tên, chức vụ, đơn vị do <b>Quản trị hệ thống</b> cập nhật. Số điện thoại hiện cho đồng nghiệp trong danh bạ.
      <b>Năm sinh, CCCD, địa chỉ: không bắt buộc, chỉ riêng anh/chị xem được</b> (máy chủ không gửi cho người khác).</div></div>
  <div class="the" style="max-width:720px;margin-top:14px">
    <h3 style="margin-top:0">📷 Ảnh đại diện</h3>
    <div class="add-hien">${anh(u,96)}<div><div>${u.anhDD?'Đang dùng ảnh khuôn mặt – mọi người thấy ảnh này khi chat.':'<b>Chưa có ảnh đại diện.</b> Bắt buộc ảnh chụp khuôn mặt để đồng nghiệp nhận ra khi chat.'}</div>
      <button class="nut chinh to" style="margin-top:8px" onclick="moAnhDD()">📷 ${u.anhDD?'Đổi ảnh':'Thêm ảnh khuôn mặt'}</button></div></div></div>
  <div class="the" style="max-width:720px;margin-top:14px">
    <h3 style="margin-top:0">✍️ Chữ ký đang dùng</h3>
    <div class="khung-ky">${ck?`<img src="${ck}" alt="Chữ ký">`:'<b>Chưa có chữ ký.</b> Tải ảnh hoặc vẽ ở dưới.'}</div>
    ${ck?`<div class="hang" style="margin-top:8px"><button class="nut" onclick="xoaChuKy()">🗑 Xoá chữ ký</button></div>`:''}
    <h3>1. Tải ảnh chữ ký lên</h3>
    <div>Ký bằng bút mực xanh / đen lên giấy trắng, chụp rõ hoặc quét. App <b>tự bỏ nền trắng và cắt sát</b> nét ký.</div>
    <div style="margin-top:8px"><label class="nut chinh to">📷 Chọn ảnh chữ ký<input type="file" accept="image/*" class="an" onchange="docAnhKy(this.files[0],ve)"></label></div>
    <h3>2. Hoặc ký trực tiếp</h3>
    <div>Dùng ngón tay (điện thoại) hoặc chuột / bút cảm ứng (máy tính).</div>${htmlVeKy()}
    <div class="ghi-chu" style="margin-top:14px"><b>Dùng ở đâu:</b> khi lãnh đạo bấm <b>✍️ Ký & phát hành</b> một công văn, chữ ký này hiện ra để <b>kéo vào ô ký</b> trên văn bản, kéo góc ◢ để to / nhỏ.<br>
    <b>Lưu ý pháp lý:</b> chữ ký ảnh dùng cho luồng nội bộ. Văn bản gửi cơ quan bên ngoài cần <b>chữ ký số</b> (USB token / ký số từ xa) — bản thật sẽ nối thêm. Bản thật lưu chữ ký trên máy chủ, chỉ chủ tài khoản dùng được, mỗi lần ký đều ghi nhật ký.</div></div>`; }

/* ---------- trang văn bản mẫu (khi dự thảo không phải PDF) ---------- */
function trangMau(c){ const dv=donViPhatHanh(c.tuOrg), ky=U(c.nguoiKy), nn=c.kind==='noibo'?(c.nhan||[]).map(o=>tenNgan(O(o))):[c.noiNhan||''];
  const ngay=new Date(); const tep=(c.files||[])[0];
  return `<div class="vb"><div class="vb-dau"><div class="vb-trai"><div>CÔNG TY CỔ PHẦN PHÚ TÀI</div><b>${esc(dv.name||dv.ten||'')}</b><div class="vb-so">Số: ${c.so?esc(c.so):'…… (cấp khi phát hành)'}</div></div>
    <div class="vb-phai"><b>CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><div><u>Độc lập – Tự do – Hạnh phúc</u></div><i>${typeof chuNgayBH==='function'?chuNgayBH(ngay):((S.diaDanh||'Gia Lai')+', ngày '+ngay.getDate()+' tháng '+(ngay.getMonth()+1)+' năm '+ngay.getFullYear())}</i></div></div>
    <div class="vb-ten"><b>${esc((LOAI_CV[c.loai]||'Công văn').toUpperCase())}</b><div>${esc(c.trich)}</div></div>
    <div class="vb-than">${tep?`<div>Nội dung theo dự thảo đính kèm: <b>${esc(tep.ten)}</b></div>`:''}${'<i></i>'.repeat(9)}</div>
    <div class="vb-cuoi"><div class="vb-nn"><b><i>Nơi nhận:</i></b>${nn.map(x=>`<div>- ${esc(x)};</div>`).join('')}<div>- Lưu: VT.</div></div>
      <div class="vb-ky"><b>${esc((ky.title||'').toUpperCase())}</b><div class="o-ky" id="o-ky"><span>Khu vực ký</span></div><b>${esc(ky.name)}</b></div></div></div>`; }

/* bản 257 (anh 15/12/2026: "đã yêu cầu PDF rồi nên bỏ luôn file mẫu, ko up file thì báo chưa có file trình ký"): công văn (và mọi hồ sơ canPdf)
   CHỈ ký trên PDF – bỏ trang văn bản mẫu. Chưa đính kèm PDF / không tải được ⇒ báo, không cho ký. Riêng đóng số / ngày (cfg.chu) giữ như cũ. */
/* vừa tạo chữ ký xong ⇒ nạp file PDF (công văn: moKySo, hồ sơ khác: moKyChung) */
function napLaiKy(){ if(!KY) return; if(KY.pdf){ veManKy(); return; } if(KY.cfg){ if(KY.cfg.pdfKho) moKyChung(KY.cfg); else veManKy(); } else moKySo(KY.id); }
const canPdfKy = () => !!KY && (!KY.cfg || !!KY.cfg.canPdf);
function trangChoPdfKy(){ const ma=KY.chuaCoPdf;
  if(!ma) return '<div class="ky-trong">⏳ Đang mở file PDF trình ký…</div>';
  return `<div class="ky-trong"><div class="ky-trong-t">📄 ${ma==='tai'?'Không tải được file PDF trình ký':'Chưa có file trình ký'}</div>
    <div>${ma==='tai'?'File PDF đính kèm không mở được trên máy này (mạng chập chờn hoặc file lỗi). Thử đóng rồi mở lại, hoặc bấm <b>📄 Mở PDF</b> chọn file trên máy.<div style="margin-top:10px"><button class="nut chinh" onclick="thuLaiPdfKy()">🔄 Tải lại file từ máy chủ</button></div>':'Văn bản chưa đính kèm bản PDF để ký. <b>Trả lại</b> người soạn để đính kèm PDF, hoặc bấm <b>📄 Mở PDF</b> nếu anh/chị có file trên máy.'}</div></div>`; }
/* bản 276 (anh 16/12/2026 "khi huỷ ký lại, giống như ko tìm thấy file ký" – màn ký treo ở "Đang mở file PDF trình ký…"):
   PDF không mở được (bản lưu trên máy hỏng, mạng treo, đang đổi bản app) trước đây chỉ hiện thông báo thoáng qua rồi treo mãi.
   Nay: lỗi ⇒ hiện "Không tải được" + nút 🔄 Tải lại (bỏ bản lưu trên máy, lấy lại từ máy chủ); quá 20 giây chưa mở được cũng vậy. */
function choPdfKy(k){ setTimeout(()=>{ if(KY===k&&!KY.pdf&&!KY.chuaCoPdf&&KY.anh){ KY.chuaCoPdf='tai'; veManKy(); } }, 20000); }
async function thuLaiPdfKy(){ if(!KY) return; const c=KY.cfg, kid=KY.id, ds=c?[c.pdfKho]:((CVv(kid)||{}).files||[]).filter(f=>f.kho&&laPdf(f)).map(f=>f.kho);
  for(const k of ds.filter(Boolean)){ try{ KHO_MEM.delete(k); }catch(e){} if(typeof boTepMayTai==='function') await boTepMayTai(k); }
  if(!c&&PDF_TAM[kid]) delete PDF_TAM[kid];
  if(c) moKyChung(c); else moKySo(kid); }
/* ---------- màn ký ---------- */
function moKySo(id){ const c=CVv(id); if(!c) return;
  KY={id, anh:chuKyCua(S.me), pdf:null, so:0, trang:0, x:null, y:null, w:.22, vao:false, tl:1};
  anNganKy(); veManKy(); if(PDF_TAM[id]&&!(c.files||[]).some(f=>/_nhay\.pdf$/i.test(f.ten))){ docPdfKy(PDF_TAM[id]); return; }   /* bản 175: đã có bản ký nháy ⇒ ký tiếp trên bản đó */
  const p=(c.files||[]).filter(f=>f.kho&&laPdf(f)&&!/_daky\.pdf$/i.test(f.ten)&&!(c.boTep||[]).includes(f.kho)).pop();   // dự thảo PDF đã đính kèm trước đó
  if(!p){ KY.chuaCoPdf=true; if(KY.anh) veManKy(); return; }
  if(KY.anh){ choPdfKy(KY); layTep(p.kho).then(b=>{ if(!KY||KY.id!==id||KY.pdf) return; if(b) docPdfKy(new File([b],p.ten,{type:'application/pdf'})); else { KY.chuaCoPdf='tai'; veManKy(); } }).catch(()=>{ if(KY&&KY.id===id&&!KY.pdf){ KY.chuaCoPdf='tai'; veManKy(); } }); } }
/* Ký dùng chung cho hồ sơ khác công văn (đề nghị thanh toán, tờ trình):
   cfg = {key, vb:{trich}, mau:()=>html trang mẫu có #o-ky, nut:'Ký duyệt', pdfKho: id tệp PDF trong kho (bản mới nhất), xong:(dat)=>{}}.
   Có PDF ⇒ đóng chữ ký vào PDF, dat.tep = tệp PDF đã ký mới (cất kho); không PDF ⇒ ký trên phiếu mẫu. */
function moKyChung(cfg){ KY={id:cfg.key, anh:cfg.anh||chuKyCua(S.me), pdf:null, so:0, trang:0, x:null, y:null, w:cfg.w||.22, vao:false, tl:1, cfg};
  anNganKy(); veManKy();
  if(!cfg.pdfKho&&cfg.canPdf){ KY.chuaCoPdf=true; if(KY.anh) veManKy(); }
  if(cfg.pdfKho&&KY.anh){ choPdfKy(KY); layTep(cfg.pdfKho).catch(()=>null).then(b=>{ if(!b){ if(KY&&KY.cfg===cfg&&!KY.pdf){ KY.chuaCoPdf='tai'; veManKy(); } return; } if(KY&&KY.cfg===cfg&&!KY.pdf) docPdfKy(new File([b],cfg.pdfTen||'van_ban.pdf',{type:'application/pdf'})); }); } }
/* bản 279 (anh 16/12/2026: "khi bấm ký nhưng tắt ko ký thì không về màn hình [chi tiết] mà về màn hình chính"):
   mở màn ký chỉ ẨN ngăn chi tiết đang mở; bấm ✕ không ký (huyKy) ⇒ hiện lại đúng ngăn đó. Ký xong (dongKy) ⇒ bỏ ngăn cũ như trước, luồng ký tự vẽ lại. */
function anNganKy(){ if(KY&&$('#ngan')) KY.veNgan=NGAN_LAI; ['#man-ngan','#ngan'].forEach(s=>{ const e=$(s); if(e){ e.style.display='none'; e.dataset.anKy='1'; } }); }
function dongKy(){ const fn=KY&&KY.veNgan; $('#ky-man')?.remove(); KY=null; document.querySelectorAll('[data-an-ky]').forEach(e=>e.remove()); veLaiNgan(fn); }
function huyKy(){ const fn=KY&&KY.veNgan, an=document.querySelectorAll('[data-an-ky]'); $('#ky-man')?.remove(); KY=null; an.forEach(e=>{ e.style.display=''; delete e.dataset.anKy; }); if(!an.length) veLaiNgan(fn); }
function veManKy(){ const c=KY.cfg?KY.cfg.vb:CVv(KY.id); $('#ky-man')?.remove(); const m=document.createElement('div'); m.id='ky-man'; m.className='ky-man';
  if(!KY.anh){ m.innerHTML=`<div class="ky-dau"><b style="flex:1">Bạn chưa có chữ ký</b><button class="nut" onclick="huyKy()">✕ Đóng</button></div>
    <div class="ky-cuon"><div class="the" style="max-width:640px;margin:0 auto"><div>Tạo chữ ký một lần, lần sau chỉ cần kéo vào văn bản.</div>
      <div style="margin:10px 0"><label class="nut chinh to">📷 Tải ảnh chữ ký<input type="file" accept="image/*" class="an" onchange="docAnhKy(this.files[0],()=>{KY.anh=chuKyCua(S.me);napLaiKy();})"></label></div>
      <div><b>Hoặc ký trực tiếp:</b></div>${htmlVeKy()}</div></div>`; document.body.appendChild(m); setTimeout(ganBangVe,30); return; }
  const nhieu=KY.pdf&&KY.so>1, vaoTruoc=KY.vao;
  m.innerHTML=`<div class="ky-dau"><div style="flex:1;min-width:0"><b>${KY.cfg&&KY.cfg.tieuDe?esc(KY.cfg.tieuDe):'Ký văn bản'}</b><div class="mot-dong">${esc(c.trich)}</div>${c.dienGiai?`<div class="ky-dg" title="${esc(c.dienGiai)}">📝 ${esc(c.dienGiai)}</div>`:''}</div>
      <label class="nut">📄 ${KY.pdf?'Đổi PDF':'Mở PDF'}<input type="file" accept="application/pdf,.pdf" class="an" onchange="docPdfKy(this.files[0])"></label><button class="nut" onclick="huyKy()" title="Đóng – không ký">✕</button></div>
    <div class="ky-cuon" id="ky-cuon"><div class="ky-trang ${KY.pdf?'pdf':'mau'}" id="ky-trang">${KY.pdf?'<canvas id="ky-canvas"></canvas>':canPdfKy()?trangChoPdfKy():KY.cfg.mau()}
      <div class="ky-kt${!KY.pdf&&canPdfKy()?' an':''}${khoaTrangKy()?' khoa':''}${loaiTrangKy()==='nhay'?' nhay':''}" id="ky-kt"><img src="${KY.anh}" alt="Chữ ký" draggable="false"><span class="ky-goc" id="ky-goc">◢</span></div></div></div>
    <div class="ky-duoi"><div class="ky-goi" id="ky-goi">${KY.cfg&&KY.cfg.goi?KY.cfg.goi:KY.pdf?'Kéo chữ ký tới chỗ ký trên trang. Kéo góc ◢ để to / nhỏ.':'Kéo chữ ký vào khung <b>Khu vực ký</b>. Kéo góc ◢ để to / nhỏ.'}</div>
      ${nhieuTrangKy()?'<div class="ky-ds" id="ky-ds"></div>':''}
      <div class="hang">${nhieu?`<button class="nut" onclick="doiTrangKy(-1)">‹</button><b>Trang ${KY.trang+1}/${KY.so}</b><button class="nut" onclick="doiTrangKy(1)">›</button>`:''}
        ${nhieuTrangKy()?(khoaTrangKy()?`<button class="nut" onclick="boTrangKy(${KY.trang})" title="Mở khoá để đặt lại chữ ký trang này">🔓 Đặt lại trang này</button>`:`<button class="nut" onclick="kyThemTrang()" title="Chốt chữ ký ở đúng vị trí này của trang này rồi chuyển trang khác">🔒 Chốt ký trang này</button>`)+`<label class="nut ky-nhay"><input type="checkbox" ${KY.nhay?'checked':''} onchange="batNhayKy(this.checked)"> Ký nháy các trang còn lại</label>`:''}
        ${KY.cfg&&KY.cfg.thanh?KY.cfg.thanh():''}<span class="nhom-co"><button class="nut" onclick="coKy(1/1.15)" title="Nhỏ lại">−</button><b>Cỡ<span id="ky-pt"></span></b><button class="nut" onclick="coKy(1.15)" title="To lên">＋</button></span>
        <button class="nut" onclick="datVaoO()" ${khoaTrangKy()?'disabled':''}>${KY.cfg&&KY.cfg.nutDat?KY.cfg.nutDat:'🎯 Đặt vào ô ký'}</button>
        <button class="nut ${KY.cfg&&KY.cfg.nutPhu?'':'chinh'} to" onclick="xacNhanKy()">${KY.cfg&&KY.cfg.nutPhu?'':'✅ '}${KY.cfg?esc(KY.cfg.nut||'Ký'):'Ký duyệt – chuyển văn thư'}</button></div></div>`;
  document.body.appendChild(m); ganKeoKy(); veDsTrangKy();
  if(!KY.pdf&&canPdfKy()) return;
  const im=$('#ky-kt img'); const xong=()=>{ KY.tl=im.naturalHeight/im.naturalWidth||.4; if(KY.pdf) veTrangPdf(); else { if(KY.x==null||vaoTruoc) datVaoO(true); else datViTri(); } };
  im.complete?xong():im.onload=xong; }
function trangRect(){ return $('#ky-trang').getBoundingClientRect(); }
function caoKy(){ const r=trangRect(); return KY.w*KY.tl*r.width/r.height; }   // chiều cao chữ ký theo tỷ lệ chiều cao trang
/* bản 171 (anh 11/12/2026: "chọn chỉ ghi số thì không cho nhỏ nữa"): đóng SỐ / NGÀY bằng chữ thì cho nhỏ tới ~6 pt (trước đây chặn ở 5% bề rộng trang ≈ 18 pt cho số 3 chữ số);
   chữ ký ảnh giữ mức cũ. Cạnh chữ "Cỡ" hiện cỡ chữ (pt) sẽ ghi vào PDF */
const nhoNhatKy = () => KY&&KY.cfg&&KY.cfg.chu ? .008 : .05;
function ptChuKy(){ return KY&&KY.bw&&KY.tl ? KY.w*KY.bw*KY.tl/1.35 : 0; }
function datViTri(){ const k=$('#ky-kt'); if(!k) return; const e0=trangHTKy(); if(e0&&e0.loai==='ky') Object.assign(KY,{x:e0.x,y:e0.y,w:e0.w}); const h=caoKy();
  KY.w=Math.max(nhoNhatKy(),Math.min(.7,KY.w)); const pc=$('#ky-pt'); if(pc){ const pt=ptChuKy(); pc.textContent=pt?' '+(Math.round(pt*2)/2).toString().replace('.',',')+' pt':''; } KY.x=Math.max(0,Math.min(1-KY.w,KY.x)); KY.y=Math.max(0,Math.min(1-h,KY.y));
  Object.assign(k.style,{left:KY.x*100+'%',top:KY.y*100+'%',width:KY.w*100+'%'}); kiemVao();
  if(e0&&e0.loai==='nhay') Object.assign(e0,{x:KY.x,y:KY.y,w:KY.w}); }   /* bản 263: chữ ký nháy trang nào lưu vị trí trang đó */
function oKyRect(){ const o=$('#o-ky'); if(!o) return null; const r=trangRect(), b=o.getBoundingClientRect(); return {x:(b.left-r.left)/r.width,y:(b.top-r.top)/r.height,w:b.width/r.width,h:b.height/r.height}; }
function kiemVao(){ const o=oKyRect(); if(!o){ KY.vao=!!KY.pdf; return; } const h=caoKy(), cx=KY.x+KY.w/2, cy=KY.y+h/2;
  KY.vao = cx>o.x && cx<o.x+o.w && cy>o.y && cy<o.y+o.h; $('#o-ky').classList.toggle('vao',KY.vao); $('#ky-kt').classList.toggle('vao',KY.vao);
  $('#o-ky span').textContent=KY.vao?'✓ Đã vào ô ký':'Khu vực ký'; }
function datVaoO(dau){ if(khoaTrangKy()) return; const o=oKyRect();
  if(!o&&KY.cfg&&KY.cfg.viTri){ KY.x=KY.cfg.viTri.x; KY.y=KY.cfg.viTri.y; datViTri(); return; }
  if(!o){ const r=trangRect(); KY.w=Math.min(KY.w,.28); KY.x=.62; KY.y=Math.max(0,.86-caoKy()); datViTri(); if(!dau) toast('Đã đặt chữ ký góc dưới bên phải — kéo tới đúng chỗ ký'); return; }
  const r=trangRect(), toiDaW=o.w*.92, toiDaH=o.h*.92*r.height/r.width/KY.tl;   // vừa khung theo cả rộng lẫn cao
  KY.w=Math.min(toiDaW,toiDaH); const h=caoKy(); KY.x=o.x+(o.w-KY.w)/2; KY.y=o.y+(o.h-h)/2; datViTri(); }
function coKy(k){ if(khoaTrangKy()){ toast('Trang này đã chốt chữ ký – bấm 🔓 Đặt lại trang này để sửa'); return; } const h=caoKy(), cx=KY.x+KY.w/2, cy=KY.y+h/2; KY.w*=k; KY.w=Math.max(nhoNhatKy(),Math.min(.7,KY.w)); KY.x=cx-KY.w/2; KY.y=cy-caoKy()/2; datViTri(); }
function ganKeoKy(){ const k=$('#ky-kt'), goc=$('#ky-goc'); let bd=null;
  const xuong=(e,loai)=>{ e.preventDefault(); e.stopPropagation(); if(khoaTrangKy()){ toast('Trang này đã chốt chữ ký – bấm 🔓 Đặt lại trang này để sửa'); return; } try{ k.setPointerCapture(e.pointerId); }catch(_){} bd={loai,cx:e.clientX,cy:e.clientY,x:KY.x,y:KY.y,w:KY.w,r:trangRect()}; k.classList.add('dang'); };
  goc.onpointerdown=e=>xuong(e,'co'); k.onpointerdown=e=>{ if(e.target!==goc) xuong(e,'keo'); };
  k.onpointermove=e=>{ if(!bd) return; const dx=(e.clientX-bd.cx)/bd.r.width, dy=(e.clientY-bd.cy)/bd.r.height;
    if(bd.loai==='keo'){ KY.x=bd.x+dx; KY.y=bd.y+dy; } else KY.w=Math.max(nhoNhatKy(),bd.w+dx); datViTri(); };
  k.onpointerup=k.onpointercancel=()=>{ if(!bd) return; bd=null; k.classList.remove('dang');
    const o=oKyRect(); if(o&&!KY.vao){ const h=caoKy(), cx=KY.x+KY.w/2, cy=KY.y+h/2, g=.06;   // thả gần ô ký thì hút vào
      if(cx>o.x-g&&cx<o.x+o.w+g&&cy>o.y-g&&cy<o.y+o.h+g){ KY.x=Math.max(o.x,Math.min(o.x+o.w-KY.w,KY.x)); KY.y=Math.max(o.y,Math.min(o.y+o.h-h,KY.y)); datViTri(); } } }; }

/* ---------- PDF ---------- */
async function docPdfKy(f){ if(!f) return; if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){ toast('Chọn tệp PDF'); return; }
  try{ toast('Đang mở PDF…'); const lib=await napPdfJs(), buf=await f.arrayBuffer(); const doc=await lib.getDocument({isEvalSupported:false, data:buf.slice(0)}).promise;
    PDF_TAM[KY.id]=f; Object.assign(KY,{pdf:{doc,buf,ten:f.name},so:doc.numPages,trang:KY.cfg&&KY.cfg.trangDau?0:doc.numPages-1,x:null,vao:false,ds:[],nhay:false,w0:KY.w0||KY.w});
    const k0=KY; if(KY.cfg&&KY.cfg.doPdf){ try{ await KY.cfg.doPdf(doc); }catch(e){ console.warn('doPdf',e); } if(KY!==k0) return; }   /* bản 47: đọc PDF trước khi vẽ (dò ngày có sẵn…) */
    veManKy(); }
  catch(e){ toast('Không mở được PDF: '+e.message); if(KY&&!KY.pdf&&canPdfKy()){ KY.chuaCoPdf='tai'; veManKy(); } } }
async function veTrangPdf(){ const p=await KY.pdf.doc.getPage(KY.trang+1), cv=$('#ky-canvas'); if(!cv) return; const t=$('#ky-trang');
  const vp1=p.getViewport({scale:1}); KY.bw=vp1.width; const rong=t.clientWidth||600, sc=rong/vp1.width*Math.min(2,(window.devicePixelRatio||1)*1.5), vp=p.getViewport({scale:sc});
  cv.width=vp.width; cv.height=vp.height; t.style.aspectRatio=vp1.width+'/'+vp1.height; await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
  if(!KY||!$('#ky-kt')) return;   /* bản 84: đã đóng màn ký khi trang còn đang vẽ */
  if(KY.x==null) datVaoO(true); else datViTri(); }
/* bản 259 (anh 15/12/2026 "có cho ký nhiều trang ko" → "làm cả hai"): KÝ NHIỀU TRANG + KÝ NHÁY CÁC TRANG CÒN LẠI.
   (bản 263 đã đổi: xem ghi chú ngay dưới) KY.ds = chữ ký từng trang;
   KY.nhay = tick "Ký nháy các trang còn lại" ⇒ chữ ký nhỏ góc dưới phải mọi trang chưa có chữ ký. Bấm Ký ⇒ đóng tất cả vào PDF 1 lần.
   Đóng số / ngày (cfg.chu) không dùng. */
const nhieuTrangKy = () => !!(KY&&KY.pdf&&KY.so>1&&!(KY.cfg&&KY.cfg.chu));
/* bản 263 (anh 15/12/2026: "kéo chữ ký đi thì các trang khác cũng bị – ký trang nào chỉ áp dụng trang đó, ký rồi thì lock; ký nháy các trang
   khác: chữ ký nhỏ người dùng nắm kéo, trang nào áp dụng trang đó, vị trí không ăn theo các trang"):
   KY.ds = [{trang,x,y,w,loai:'ky'|'nhay'}] – MỖI TRANG 1 VỊ TRÍ RIÊNG. 'ky' = đã chốt ⇒ khoá (không kéo / đổi cỡ, bấm 🔓 để đặt lại).
   'nhay' = chữ ký nhỏ, kéo được, vị trí lưu cho đúng trang đó. Trang chưa có gì ⇒ chữ ký về vị trí mặc định (không mang theo từ trang trước);
   bấm Ký mà trang đang xem chưa có gì ⇒ ký đầy đủ trang đó như trước. */
const trangHTKy = () => KY&&nhieuTrangKy() ? (KY.ds||[]).find(e=>e.trang===KY.trang) : null;
const loaiTrangKy = () => (trangHTKy()||{}).loai||'';
const khoaTrangKy = () => loaiTrangKy()==='ky';
function viTriNhayKy(){ const r=$('#ky-trang')?trangRect():null, tlTrang=r&&r.width?r.height/r.width:1.414, w=Math.min(.12,KY.bw?90/KY.bw:.12), h=w*(KY.tl||.4)/tlTrang;
  return {x:.95-w, y:Math.max(0,1-.035-h), w}; }
function kyThemTrang(){ if(!nhieuTrangKy()||KY.x==null||khoaTrangKy()) return;
  KY.ds=(KY.ds||[]).filter(e=>e.trang!==KY.trang).concat([{trang:KY.trang,x:KY.x,y:KY.y,w:KY.w,loai:'ky'}]); KY.w0=KY.w;
  toast('Đã chốt chữ ký trang '+(KY.trang+1)+' – chuyển trang khác để đặt tiếp'); veManKy(); }
function boTrangKy(t){ KY.ds=(KY.ds||[]).filter(e=>e.trang!==t); if(t===KY.trang) veManKy(); else veDsTrangKy(); }
function batNhayKy(bat){ KY.ds=KY.ds||[]; KY.nhay=!!bat; const cu=loaiTrangKy();
  if(bat){ const v=viTriNhayKy(); for(let i=0;i<KY.so;i++) if(i!==KY.trang&&!(KY.ds||[]).some(e=>e.trang===i)) KY.ds.push(Object.assign({trang:i,loai:'nhay'},v)); }
  else { KY.ds=(KY.ds||[]).filter(e=>e.loai!=='nhay'); if(cu==='nhay'){ KY.w=KY.w0||KY.w; KY.x=null; } }
  veManKy(); }
function denTrangKy(moi){ KY.ds=KY.ds||[]; moi=Math.max(0,Math.min(KY.so-1,moi)); if(moi===KY.trang) return;
  if(nhieuTrangKy()&&KY.nhay&&!trangHTKy()) KY.ds.push(Object.assign({trang:KY.trang,loai:'nhay'},viTriNhayKy()));   // rời trang chưa chốt khi đang tick ký nháy ⇒ trang đó ký nháy
  KY.trang=moi; const e=trangHTKy();
  if(e) Object.assign(KY,{x:e.x,y:e.y,w:e.w}); else { KY.w=KY.w0||KY.w; KY.x=null; }   // trang chưa có gì ⇒ vị trí mặc định, không ăn theo trang trước
  veManKy(); }
function doiTrangKy(d){ denTrangKy(KY.trang+d); }
function veDsTrangKy(){ const o=$('#ky-ds'); if(!o) return; const ds=KY.ds||[], ky=ds.filter(e=>e.loai==='ky').map(e=>e.trang).sort((a,b)=>a-b), nh=ds.filter(e=>e.loai==='nhay').map(e=>e.trang).sort((a,b)=>a-b), l=loaiTrangKy();
  const so=(t,bo)=>`<span class="ky-ds-t${t===KY.trang?' ht':''}"><button class="ky-ds-so" title="Xem trang ${t+1}" onclick="denTrangKy(${t})">${t+1}</button>${bo?`<button title="Bỏ chữ ký trang ${t+1}" onclick="boTrangKy(${t})">✕</button>`:''}</span>`;
  o.innerHTML=`<div><b>Trang ${KY.trang+1}:</b> ${l==='ky'?'🔒 đã chốt chữ ký – không kéo được (🔓 Đặt lại trang này để sửa)':l==='nhay'?'✒️ ký nháy – kéo chữ ký nhỏ tới chỗ cần nháy, vị trí chỉ áp dụng trang này':'kéo chữ ký tới chỗ ký rồi bấm <b>🔒 Chốt ký trang này</b> (chỉ ký 1 trang thì bấm Ký luôn)'}</div>`
    +(ky.length?`<div><b>Đã chốt ký:</b> ${ky.map(t=>so(t,1)).join('')}</div>`:'')+(nh.length?`<div><b>Ký nháy:</b> ${nh.map(t=>so(t,1)).join('')}</div>`:''); }
/* các chỗ đóng chữ ký: trang đã chốt + trang ký nháy (vị trí riêng từng trang) + trang đang xem nếu chưa có gì */
function choKyPdf(){ const ds0=nhieuTrangKy()?(KY.ds||[]):[], ht=ds0.find(e=>e.trang===KY.trang);
  const ds=ds0.filter(e=>e.loai==='ky').concat(ht?[]:[{trang:KY.trang,x:KY.x,y:KY.y,w:KY.w}]);
  return {ds, nhay:ds0.filter(e=>e.loai==='nhay')}; }
const chuTrangKy = dat => !dat||(!(dat.cacTrang&&dat.cacTrang.length>1)&&!dat.nhay) ? '' : ` – ký trang ${(dat.cacTrang||[]).join(', ')}${dat.nhay?`, ký nháy ${dat.nhay} trang còn lại`:''}`;
async function dongDauPdf(){ const L=await napThuVien('pdf-lib/1.17.1/pdf-lib.min.js','PDFLib'); const doc=await L.PDFDocument.load(KY.pdf.buf.slice(0));
  const tr=doc.getPages()[KY.trang], b=tr.getCropBox(), w=KY.w*b.width, h=w*KY.tl, x=b.x+KY.x*b.width, yTren=b.y+b.height-KY.y*b.height, cfg=KY.cfg||{};
  if(cfg.chu){ /* bản 41: đóng SỐ văn bản bằng CHỮ THẬT (bôi đen / tìm được), không phải ảnh */
    const {f,uni}=await phongPdf(doc,L), co=h/1.35, t=cfg.chu();
    tr.drawText(uni?t:chuWinAnsi(t),Object.assign({x:x+co/13, y:yTren-co*1.05, size:co, font:f, color:L.rgb(0,0,0)}, cfg.nghieng?{ySkew:L.degrees(12)}:{})); }
  else { const png=await doc.embedPng(KY.anh), trs=doc.getPages(), {ds,nhay}=choKyPdf();
    ds.forEach(e=>{ const t=trs[e.trang]; if(!t) return; const bb=t.getCropBox(), ww=e.w*bb.width, hh=ww*KY.tl; t.drawImage(png,{x:bb.x+e.x*bb.width, y:bb.y+bb.height-e.y*bb.height-hh, width:ww, height:hh}); });
    nhay.forEach(e=>{ const t=trs[e.trang]; if(!t) return; const bb=t.getCropBox(), ww=e.w*bb.width, hh=ww*KY.tl; t.drawImage(png,{x:bb.x+e.x*bb.width, y:bb.y+bb.height-e.y*bb.height-hh, width:ww, height:hh}); }); }
  const byt=await doc.save(); const ten=KY.pdf.ten.replace(/(_nhay)?(_daky)?(_coso)?\.pdf$/i,'')+(cfg.duoi||'_daky')+'.pdf'; return {url:URL.createObjectURL(new Blob([byt],{type:'application/pdf'})), ten, byt}; }

async function xacNhanKy(){ if(canPdfKy()&&!KY.pdf){ toast(KY.chuaCoPdf?'Chưa có file PDF trình ký – không ký được':'Đang mở file PDF – chờ một chút rồi bấm lại'); return; }   /* bản 83: TT / tờ trình chỉ ký trên PDF · bản 257: cả công văn */
  const c=KY.cfg?null:CVv(KY.id); if(KY.x==null||!$('#ky-kt')){ toast('Trang chưa hiện xong, chờ một chút rồi bấm lại'); return; }
  const lam=async()=>{ const dat={u:S.me,at:bayGio(),anh:KY.anh,trang:KY.trang,x:+KY.x.toFixed(4),y:+KY.y.toFixed(4),w:+KY.w.toFixed(4),tl:KY.tl,pdf:KY.pdf?KY.pdf.ten:null};
    if(nhieuTrangKy()){ const {ds,nhay}=choKyPdf(); dat.cacTrang=ds.map(e=>e.trang+1).sort((a,b)=>a-b); if(nhay.length) dat.nhay=nhay.length; }   /* bản 259 */
    if(KY.cfg){ const cfg=KY.cfg; if(KY.pdf){ try{ toast('Đang đóng chữ ký vào PDF…'); const r=await dongDauPdf(); const kho=uid('f'); await catTep(kho,new Blob([r.byt],{type:'application/pdf'})); dat.tep={ten:r.ten,co:r.byt.length,loai:'application/pdf',url:null,kho}; }
        catch(e){ toast('Lỗi đóng chữ ký vào PDF: '+e.message); return; } }
      dongKy(); cfg.xong(dat); return; }
    if(KY.pdf){ try{ toast('Đang đóng chữ ký vào PDF…'); const r=await dongDauPdf(); PDF_DA_KY[KY.id]=r; dat.pdfKy=r.ten; const kho=uid('f'); catTep(kho,new Blob([r.byt],{type:'application/pdf'})); c.files=(c.files||[]).filter(f=>f.ten!==r.ten).concat([{ten:r.ten,co:r.byt.length,loai:'application/pdf',url:null,kho}]); }
      catch(e){ toast('Lỗi đóng chữ ký vào PDF: '+e.message); return; } }
    c.chuKyDat=dat; const id=KY.id; dongKy(); if(chuTrangKy(dat)) ghiCV(c,'Ký trên PDF'+chuTrangKy(dat)); kyCV(id); };
  if(!KY.pdf&&!KY.vao) hoi('Chữ ký chưa nằm trong ô “Khu vực ký”. Vẫn ký ở vị trí này?',lam); else lam(); }

/* ---------- xem bản đã ký ---------- */
const fkDaKy = c => { const k=c.chuKyDat; return k&&k.pdfKy&&(c.files||[]).find(f=>f.ten===k.pdfKy&&f.kho) || null; };   /* bản 130: tải bản đã ký cũng qua hộp tải có ghi vết */
function dongDaKy(c){ const k=c.chuKyDat; if(!k) return ''; const r=PDF_DA_KY[c.id];
  return `<div class="cv-daky"><img src="${k.anh}" alt=""><div style="flex:1;min-width:0"><b>Đã ký: ${esc(tenNg(k.u))}</b><div>${gioVN(k.at)}${k.pdf?' · trên tệp '+esc(k.pdf):' · trên văn bản mẫu'}</div></div>
    <div class="hang"><button class="nut" onclick="xemDaKy('${c.id}')">👁 Xem bản đã ký</button>${fkDaKy(c)?`<button class="nut" onclick="moHopTai('${esc(fkDaKy(c).kho)}')">⬇ Tải PDF</button>`:''}</div></div>`; }
async function xemDaKy(id){ const c=CVv(id), k=c.chuKyDat, r=PDF_DA_KY[id]; const fk=k.pdfKy&&(c.files||[]).find(f=>f.ten===k.pdfKy&&f.kho); if(fk&&!r){ moTep(fk.kho); return; } $('#ky-man')?.remove(); const m=document.createElement('div'); m.id='ky-man'; m.className='ky-man';
  m.innerHTML=`<div class="ky-dau"><div style="flex:1;min-width:0"><b>Bản đã ký${c.so?' – '+esc(c.so):''}</b><div class="mot-dong">${esc(c.trich)}</div></div>${fkDaKy(c)?`<button class="nut" onclick="moHopTai('${esc(fkDaKy(c).kho)}')">⬇ Tải PDF</button>`:''}<button class="nut" onclick="dongKy()">✕</button></div>
    <div class="ky-cuon" id="ky-cuon"></div>`; document.body.appendChild(m); const cuon=$('#ky-cuon');
  if(r){ try{ const lib=await napPdfJs(), doc=await lib.getDocument({isEvalSupported:false, data:await fetch(r.url).then(x=>x.arrayBuffer())}).promise;   // đọc lại chính tệp đã đóng dấu
      for(let i=1;i<=doc.numPages;i++){ const p=await doc.getPage(i), vp1=p.getViewport({scale:1}); const d=document.createElement('div'); d.className='ky-trang pdf'; d.style.aspectRatio=vp1.width+'/'+vp1.height; const cv=document.createElement('canvas'); d.appendChild(cv); cuon.appendChild(d);
        const vp=p.getViewport({scale:(d.clientWidth||600)/vp1.width*1.5}); cv.width=vp.width; cv.height=vp.height; await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise; } }
    catch(e){ cuon.innerHTML=`<div class="the">Không hiển thị được PDF: ${esc(e.message)}</div>`; } return; }
  if(k.pdf){ cuon.innerHTML=`<div class="the" style="max-width:640px;margin:0 auto">Tệp <b>${esc(k.pdfKy||k.pdf)}</b> đã ký ở trang ${k.trang+1}. Bản mẫu chỉ giữ tệp PDF trong phiên đã ký; bản thật lưu tệp đã ký trên máy chủ.</div>`; return; }
  cuon.innerHTML=`<div class="ky-trang mau" id="ky-trang">${trangMau(c)}<div class="ky-kt vao co-dinh" style="left:${k.x*100}%;top:${k.y*100}%;width:${k.w*100}%"><img src="${k.anh}" alt="Chữ ký"></div></div>`;
  const o=$('#o-ky'); if(o){ o.classList.add('vao','da'); o.querySelector('span').textContent=''; } }

window.addEventListener('resize',()=>{ if(KY&&KY.anh&&$('#ky-kt')&&!KY.pdf){ KY.vao?datVaoO(true):datViTri(); } });

/* ---------- bản 41: đóng số văn bản ---------- */
/* ảnh xem trước để kéo (chỉ trên màn hình); PDF nhận chữ thật qua cfg.chu. Khung = 1,35 em, chân chữ ở 1,05 em, lề trái em/13 */
function anhChu(t, pt=13, nghieng){ const k=4, em=pt*k, c=document.createElement('canvas'), g=c.getContext('2d'), f=`${nghieng?'italic ':''}${em}px "Times New Roman", Tinos, Times, serif`; g.font=f;
  const w=Math.ceil(g.measureText(t).width+em*(nghieng?.4:2/13)); c.width=w; c.height=Math.ceil(em*1.35); g.font=f; g.fillStyle='#000'; g.textBaseline='alphabetic'; g.fillText(t,em/13,em*1.05);
  return {anh:c.toDataURL('image/png'), w:(w/k)/595}; }
/* phông Times chuẩn của PDF chỉ có bảng mã WinAnsi: Đ → Ð (cùng hình chữ), bỏ dấu phần còn lại */
const chuWinAnsi = t => String(t).replace(/Đ/g,'\u00D0').replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'');

/* bản 42: phông Unicode Tinos (dáng Times New Roman, SIL OFL – thuvien/phong) để ghi chữ CÓ DẤU vào PDF qua fontkit; lỗi thì lui về Times chuẩn bỏ dấu */
let PHONG_TINOS = null;
async function phongPdf(doc, L){ try{ const fk=await napThuVien('fontkit/1.1.1/fontkit.umd.min.js','fontkit'); doc.registerFontkit(fk);
    if(!PHONG_TINOS) PHONG_TINOS=await fetch(CDN+'phong/Tinos-Regular.ttf').then(r=>{ if(!r.ok) throw new Error('không tải được phông'); return r.arrayBuffer(); });
    return {f:await doc.embedFont(PHONG_TINOS,{subset:true}), uni:true}; }
  catch(e){ console.warn('phông Unicode',e); return {f:await doc.embedFont(L.StandardFonts.TimesRoman), uni:false}; } }
