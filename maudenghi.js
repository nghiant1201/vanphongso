/* ===== MẪU GIẤY ĐỀ NGHỊ (WORD) THEO TỪNG NGHIỆP VỤ (bản 80, anh dặn 07/12/2026) =====
   Anh: “theo từng nghiệp vụ, vd đề nghị thanh toán có nút tải file đề nghị mẫu – bằng file Word – sau đó người dùng tạo file đề nghị và chuyển PDF up lên”.
   ⇒ Nút “⬇ Tải mẫu (Word)” trong biểu mẫu: Đề nghị thanh toán = Mẫu 05-TT · tạm ứng = Mẫu 03-TT · hoàn ứng (thanh toán tiền tạm ứng) = Mẫu 04-TT
      (Thông tư 99/2025/TT-BTC, áp dụng từ 01/01/2026 – mẫu tham khảo, Phòng Kế toán đối chiếu bản gốc) · Tờ trình (thể thức NĐ 30/2020)
      · từng loại đề xuất (trường của loại). Mẫu ĐIỀN SẴN thông tin đã nhập; ô chưa nhập để dòng chấm.
      Loại đề xuất có file mẫu riêng do quản trị tải lên (S.loaiDX[].mau) thì tải file đó.
   File Word dạng HTML (.doc) – Word mở / sửa / Lưu thành PDF bình thường, không cần thư viện. */
function taiBlob(b,ten){ const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=ten; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },3000); }
function taiWord(ten, than){ const html=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(ten)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>@page WordSection1{size:21cm 29.7cm;margin:2cm 1.5cm 2cm 3cm}div.WordSection1{page:WordSection1}
body{font-family:"Times New Roman",serif;font-size:13pt;color:#000}p{margin:3pt 0;line-height:1.3}table{border-collapse:collapse;width:100%}td{vertical-align:top;padding:2pt 4pt}
.c{text-align:center}.r{text-align:right}.k td,.k th{border:1px solid #000;padding:3pt 6pt}.k th{font-weight:bold;text-align:center}.ky td{text-align:center;font-size:12pt}.ten{font-size:15pt;font-weight:bold;text-align:center;margin-top:12pt}</style></head>
<body><div class="WordSection1">${than}</div></body></html>`;
  taiBlob(new Blob(['﻿'+html],{type:'application/msword'}), ten.replace(/[\\/:*?"<>|]+/g,' ').slice(0,90)+'.doc'); toast('Đã tải mẫu – điền xong: Tệp → Lưu thành → PDF rồi tải file PDF lên'); }
const cham = (v,n=60) => v!=null&&String(v).trim()!=='' ? esc(String(v)) : '.'.repeat(n);
/* đọc số tiền thành chữ (VD 4.000.000 → “Bốn triệu đồng”) */
function docSoChu(n){ n=Math.round(Math.abs(+n||0)); if(!n) return 'Không đồng';
  const cs=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'], dvi=['',' nghìn',' triệu',' tỷ',' nghìn tỷ',' triệu tỷ'];
  const doc3=(x,du)=>{ const t=Math.floor(x/100), c=Math.floor(x%100/10), d=x%10, s=[];
    if(du||t) s.push(cs[t]+' trăm');
    if(c>1){ s.push(cs[c]+' mươi'); if(d===1) s.push('mốt'); else if(d===5) s.push('lăm'); else if(d) s.push(cs[d]); }
    else if(c===1){ s.push('mười'); if(d===5) s.push('lăm'); else if(d) s.push(cs[d]); }
    else if(d){ if(du||t) s.push('lẻ'); s.push(cs[d]); }
    return s.join(' '); };
  const g=[]; while(n>0){ g.push(n%1000); n=Math.floor(n/1000); }
  const r=[]; for(let i=g.length-1;i>=0;i--) if(g[i]) r.push(doc3(g[i], i<g.length-1)+dvi[i]);
  const s=r.join(' ').replace(/\s+/g,' ').trim(); return s.charAt(0).toUpperCase()+s.slice(1)+' đồng'; }
const ngayChu = () => { const d=new Date(), ng=d.getDate(), th=d.getMonth()+1; return `ngày ${ng<10?'0'+ng:ng} tháng ${th<3?'0'+th:th} năm ${d.getFullYear()}`; };   /* NĐ30: ngày < 10, tháng 1–2 thêm 0 */
const kyBang = ds => `<table class="ky" style="margin-top:14pt"><tr>${ds.map(([cv])=>`<td style="width:${Math.floor(100/ds.length)}%"><b>${esc(cv)}</b><br><i>(Ký, họ tên)</i></td>`).join('')}</tr>
  <tr>${ds.map(()=>'<td style="height:70pt"></td>').join('')}</tr><tr>${ds.map(([,ten])=>`<td><b>${esc(ten||'')}</b></td>`).join('')}</tr></table>`;
/* đầu chứng từ kế toán: đơn vị · bộ phận | mẫu số */
const dauCT = (dv,org,mau) => `<table><tr><td style="width:55%">Đơn vị: <b>${esc(O(dv).name)}</b><br>Bộ phận: ${esc(O(org)?O(org).name:'')}</td>
  <td class="c" style="width:45%"><b>Mẫu số ${mau} - TT</b><br><i style="font-size:11pt">(Kèm theo Thông tư số 99/2025/TT-BTC ngày 27/10/2025 của Bộ trưởng Bộ Tài chính)</i></td></tr></table>`;
/* đầu văn bản hành chính NĐ30 */
const dauVB = (dv,org,soKH) => `<table><tr><td class="c" style="width:42%">CÔNG TY CỔ PHẦN PHÚ TÀI<br><b>${esc(dv==='PT'?(O(org)?O(org).name:''):O(dv).name).toUpperCase()}</b><br>Số: ......./${soKH}</td>
  <td class="c" style="width:58%"><b>CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập – Tự do – Hạnh phúc</b><br><i>${typeof diaDanhVB==='function'?diaDanhVB():(S.diaDanh||'Gia Lai')}, ${ngayChu()}</i></td></tr></table>`;
const kinhGui = dv => dv==='PT' ? 'Tổng Giám đốc Công ty CP Phú Tài' : 'Giám đốc '+O(dv).name;

/* ---------- 1) Đề nghị thanh toán / tạm ứng / hoàn ứng (dùng LT đang lập) ---------- */
const TEN_MAU_TT = {tt:'giấy đề nghị thanh toán (Mẫu 05-TT)', tu:'giấy đề nghị tạm ứng (Mẫu 03-TT)', hu:'giấy thanh toán tiền tạm ứng (Mẫu 04-TT)'};
function taiMauTT(){ const d=LT, nd=U(d.nguoiTao), l=luongTT(d), so=d.soTien, tu=d.tuUng&&DN(d.tuUng);
  const NH={nd:d.loai==='tu'?'Người đề nghị tạm ứng':'Người đề nghị thanh toán', tp:'Trưởng phòng', kt:'Kế toán kiểm tra', ktt:'Kế toán trưởng', gd:'Giám đốc', tct:'Ban TGĐ'};
  const ky=l.filter(b=>b.vai!=='goc').map(b=>[NH[b.vai]||BUOC_TT[b.vai], tenNg(b.u)]);   /* bản 297: bước gửi hồ sơ gốc không có chỗ ký */
  const kem=(d.hoaDon||[]).length+(d.files.hoaDon||[]).length+(d.files.chungTu||[]).length;
  let than;
  if(d.loai==='tu') than=`${dauCT(d.dv,d.org,'03')}<p class="ten">GIẤY ĐỀ NGHỊ TẠM ỨNG</p><p class="c"><i>${ngayChu()}</i></p><p class="c">Số: ${cham(d.so,12)}</p><br>
    <p>Kính gửi: <b>${esc(kinhGui(d.dv))}</b></p><p>Tên tôi là: <b>${esc(nd.name)}</b></p><p>Bộ phận (hoặc địa chỉ): ${esc(O(d.org).name)}</p>
    <p>Đề nghị cho tạm ứng số tiền: <b>${so?so_(so)+' đồng':cham('',30)}</b> (Viết bằng chữ): <i>${so?docSoChu(so):cham('',50)}</i></p>
    <p>Lý do tạm ứng: ${cham(d.noiDung)}${d.dienGiai?'. '+esc(d.dienGiai):''}</p><p>Thời hạn thanh toán: ${d.hanTT?'trước ngày '+ngayVN(d.hanTT)+'; ':''}hoàn ứng trong ${hanHU()} ngày kể từ ngày nhận tiền</p>${kyBang(ky.slice().reverse())}`;
  else if(d.loai==='hu'){ const a=tu?+tu.soTien||0:null, b=+so||0;
    than=`${dauCT(d.dv,d.org,'04')}<p class="ten">GIẤY THANH TOÁN TIỀN TẠM ỨNG</p><p class="c"><i>${ngayChu()}</i></p><p class="c">Số: ${cham(d.so,12)}</p><br>
    <p>Họ và tên người thanh toán: <b>${esc(nd.name)}</b></p><p>Bộ phận (hoặc địa chỉ): ${esc(O(d.org).name)}</p><p>Số tiền tạm ứng được thanh toán theo bảng dưới đây:</p>
    <table class="k"><tr><th style="width:70%">Diễn giải</th><th>Số tiền</th></tr>
      <tr><td><b>A. Số tiền tạm ứng</b></td><td class="r"><b>${a!=null?so_(a):''}</b></td></tr><tr><td>1. Số tạm ứng các kỳ trước chưa chi hết</td><td></td></tr>
      <tr><td>2. Số tạm ứng kỳ này: ${tu?esc(tu.so||'')+' – '+esc(tu.noiDung):'Phiếu chi số …… ngày ……'}</td><td class="r">${a!=null?so_(a):''}</td></tr>
      <tr><td><b>B. Số tiền đã chi</b></td><td class="r"><b>${b?so_(b):''}</b></td></tr><tr><td>1. Chứng từ số …… ngày …… (kèm ${kem||'……'} chứng từ)</td><td class="r">${b?so_(b):''}</td></tr>
      <tr><td><b>C. Chênh lệch</b></td><td></td></tr><tr><td>1. Số tạm ứng chi không hết (A – B)</td><td class="r">${a!=null&&a>b?so_(a-b):''}</td></tr><tr><td>2. Chi quá số tạm ứng (B – A)</td><td class="r">${a!=null&&b>a?so_(b-a):''}</td></tr></table>
    ${kyBang(ky.slice().reverse())}`; }
  else than=`${dauCT(d.dv,d.org,'05')}<p class="ten">GIẤY ĐỀ NGHỊ THANH TOÁN</p><p class="c"><i>${ngayChu()}</i></p><p class="c">Số: ${cham(d.so,12)}</p><br>
    <p>Kính gửi: <b>${esc(kinhGui(d.dv))}</b></p><p>Họ và tên người đề nghị thanh toán: <b>${esc(nd.name)}</b></p><p>Bộ phận (hoặc địa chỉ): ${esc(O(d.org).name)}</p>
    <p>Nội dung thanh toán: ${cham(d.noiDung)}${d.dienGiai?'. '+esc(d.dienGiai):''}</p>${d.ncc?`<p>Người nhận tiền / đơn vị cung cấp: ${esc(d.ncc)}</p>`:''}
    <p>Số tiền: <b>${so?so_(so)+' đồng':cham('',30)}</b> (Viết bằng chữ): <i>${so?docSoChu(so):cham('',50)}</i></p>
    <p>(Kèm theo ${kem||'……'} chứng từ gốc)</p>${kyBang(ky)}`;
  taiWord({tt:'Giấy đề nghị thanh toán 05-TT',tu:'Giấy đề nghị tạm ứng 03-TT',hu:'Giấy thanh toán tiền tạm ứng 04-TT'}[d.loai]+(d.noiDung?' – '+d.noiDung:''), than); }
const so_ = n => so(n);

/* ---------- 2) Tờ trình (dùng LR đang soạn) ---------- */
function taiMauTTr(){ const d=LR, ky=U(d.nguoiKy)||U(d.nguoiTao), ct=d.loai==='ct';
  const than=`${dauVB(d.dv,d.org,'TTr-'+(d.dv==='PT'?String(d.org).split('-').pop():d.dv))}<p class="ten">TỜ TRÌNH</p><p class="c"><b>${cham((d.trich||'').replace(/^V\/v\s*$/,''),50)}</b></p><br>
    <p class="c">Kính gửi: <b>${ct?'Chủ tịch Hội đồng quản trị Công ty CP Phú Tài':d.loai==='pt'&&U(d.ptgd)?'Ông/Bà '+esc(U(d.ptgd).name)+' – Phó Tổng Giám đốc Công ty CP Phú Tài':'Tổng Giám đốc Công ty CP Phú Tài'}</b></p><br>
    <p style="text-indent:1.27cm">Căn cứ ${'.'.repeat(80)}</p>
    <p style="text-indent:1.27cm">${d.noiDung?esc(d.noiDung).replace(/\n/g,'</p><p style="text-indent:1.27cm">'):'Nội dung trình (lý do, phương án, đề xuất): '+'.'.repeat(120)}</p>
    ${d.kinhPhi?`<p style="text-indent:1.27cm">Kinh phí đề xuất: <b>${so(d.kinhPhi)} đồng</b> (${docSoChu(d.kinhPhi).toLowerCase()}).</p>`:''}
    <p style="text-indent:1.27cm">Kính trình ${ct?'Chủ tịch Hội đồng quản trị':'Tổng Giám đốc'} xem xét, phê duyệt./.</p><br>
    <table><tr><td style="width:50%;font-size:12pt"><b><i>Nơi nhận:</i></b><br>- Như trên;<br>- Lưu: VT, ${esc(O(d.org)?O(d.org).name:'')}.</td>
      <td class="c" style="width:50%"><b>${esc((ky&&ky.title||'').toUpperCase())}</b><br><br><br><br><br><b>${esc(ky?ky.name:'')}</b></td></tr></table>`;
  taiWord('Tờ trình – '+((d.trich||'').replace(/^V\/v\s*/,'')||'mẫu'), than); }

/* ---------- 3) Đề xuất (dùng DXF đang lập) ---------- */
function taiMauDX(){ const d=DXF, l=LDX(d.loai);
  if(l.mau&&l.mau.kho){ layTep(l.mau.kho).then(b=>{ if(b){ taiBlob(b,l.mau.ten); toast('Đã tải mẫu của đơn vị – điền xong lưu thành PDF rồi tải lên'); } else taiMauDXGoc(d,l); }).catch(()=>taiMauDXGoc(d,l)); return; }
  taiMauDXGoc(d,l); }
function taiMauDXGoc(d,l){ const nd=U(d.nguoiTao);
  const truong=l.truong.map(t=>t.kieu==='bang'
    ? `<p><b>${esc(t.ten)}:</b></p><table class="k"><tr><th>STT</th><th>Tên hàng / quy cách</th><th>ĐVT</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr>
        ${((d.bang||[]).filter(r=>r&&r.ten).length?d.bang.filter(r=>r&&r.ten):[{},{},{}]).map((r,i)=>`<tr><td class="c">${i+1}</td><td>${esc(r.ten||'')}</td><td class="c">${esc(r.dvt||'')}</td><td class="r">${r.sl!=null&&r.sl!==''?so(r.sl):''}</td><td class="r">${r.gia!=null&&r.gia!==''?so(r.gia):''}</td><td class="r">${r.sl&&r.gia?so(r.sl*r.gia):''}</td></tr>`).join('')}
        <tr><td colspan="5" class="c"><b>Tổng cộng</b></td><td class="r"><b>${tongBangDX(d.bang)?so(tongBangDX(d.bang)):''}</b></td></tr></table>`
    : `<p>${esc(t.ten)}: ${t.kieu==='tien'&&d.f[t.k]?'<b>'+so(d.f[t.k])+' đồng</b> ('+docSoChu(d.f[t.k]).toLowerCase()+')':t.kieu==='ngay'&&d.f[t.k]?ngayVN(d.f[t.k]):cham(d.f[t.k])}</p>`).join('');
  const ky=[['Người đề xuất',nd.name], ...luongMacDinhDX(d).map(b=>[VAI_DX[b.vai]||'Người duyệt', tenNg(b.u)])];
  const than=`${dauVB(d.dv,d.org,'ĐX-'+d.dv)}<p class="ten">${esc(l.ten.toUpperCase())}</p>${d.tieuDe?`<p class="c"><b>${esc(d.tieuDe)}</b></p>`:''}<br>
    <p>Kính gửi: <b>${esc(kinhGui(d.dv))}</b></p><p>Họ và tên người đề xuất: <b>${esc(nd.name)}</b> – ${esc(nd.title||'')}</p><p>Bộ phận: ${esc(O(d.org).name)}</p>
    ${truong}<p>${l.truong.length?'Ghi chú':'Nội dung đề xuất'}: ${d.noiDung?esc(d.noiDung).replace(/\n/g,'<br>'):'.'.repeat(l.truong.length?60:200)}</p>
    <p>Kính đề nghị xem xét, giải quyết./.</p>${kyBang(ky.slice(0,5))}`;
  taiWord(l.ten+(d.tieuDe?' – '+d.tieuDe:''), than); }
/* nút + hướng dẫn 3 bước dùng chung trong các biểu mẫu */
const nutMau = (goi,ten) => `<div class="mau-dn"><button class="nut" onclick="${goi}">⬇ Tải mẫu ${esc(ten)} (Word)</button><span><b>1.</b> Tải mẫu (đã điền sẵn) · <b>2.</b> Hoàn chỉnh trong Word · <b>3.</b> Tệp → Lưu thành → <b>PDF</b> rồi tải file PDF lên</span></div>`;
