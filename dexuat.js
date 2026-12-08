/* ===== ĐỀ XUẤT – 1 MÀN HÌNH TẠO MỌI LOẠI ĐỀ NGHỊ (bản 79, anh yêu cầu 07/12/2026) =====
   Anh: “hiện tại chỉ có đề nghị thanh toán, thực tế còn nhiều đề nghị khác – làm sao 1 màn hình tạo hết”.
   • Menu: nhóm “📝 Đề nghị, Đề xuất” thay mục Đề nghị thanh toán – 2 tab: Các đề xuất · Thanh toán – tạm ứng (Tờ trình giữ mục riêng).
   • Nút “＋ Tạo đề xuất” mở hộp CHỌN LOẠI (ô tìm + nhóm). Loại có phân hệ riêng thì mở đúng phân hệ đó:
       Đề nghị thanh toán / tạm ứng / hoàn ứng → thanhtoan.js · Tờ trình → totrinh.js · Đơn xin nghỉ phép → nghi.js.
     Loại còn lại dùng 1 BIỂU MẪU CHUNG: trường riêng từng loại + tiêu đề, nội dung, tệp, hạn duyệt mong muốn, liên kết đề xuất,
     người theo dõi. LUỒNG DUYỆT CỐ ĐỊNH THEO VỊ TRÍ (anh chốt 07/12/2026): mỗi loại đặt các vai (trưởng phòng › HC-NS › giám đốc…),
     tự tìm đúng người theo phòng / đơn vị người đề xuất – mọi đơn vị cùng luồng; người tạo không tự đổi người duyệt.
     ĐƠN VỊ THÀNH VIÊN chỉ cần TẢI FILE đề xuất / đề nghị (mẫu Word, PDF riêng) lên: có file thì chỉ bắt buộc Tên đề xuất.
   • Duyệt lần lượt: ✔ Đồng ý · ↩ Trả lại bổ sung · ✗ Không đồng ý. Duyệt xong → (nếu loại có) người thực hiện bấm “Đã thực hiện xong”.
   • QUẢN TRỊ thêm / sửa / tắt loại đề xuất KHÔNG cần sửa mã: tab “📝 Loại đề xuất” trong Quản trị hệ thống.
   Dữ liệu: S.loaiDX=[{id,ten,ic,nhom,moTa,truong:[{k,ten,kieu,bb,ds}],luong:[vai],xuLy:vai|'',tat}]
            S.dx=[{id,so,loai,dv,org,nguoiTao,tieuDe,f:{},bang:[],noiDung,files:[],han,lienKet,duyet:[{u,vai,kq,yk,at}],buoc,theoDoi:[],xuLy,ketQua,status,log,taoLuc,capNhat}]
   status: nhap | trinh | tralai | duyet | xong | tuchoi | huy.  Sổ số riêng từng đơn vị: S.soDV[dv].dx → “12/ĐX-XNTL”. */
const TT_DX = {nhap:['Nháp','trang'], trinh:['Đang duyệt','lam'], tralai:['Trả lại – cần bổ sung','cam'], duyet:['Đã duyệt','xanh'], xong:['Hoàn tất','xanh'], tuchoi:['Không duyệt','do'], huy:['Đã huỷ','trang']};
const VAI_DX = {ql:'Cấp trên trực tiếp', tp:'Trưởng phòng / bộ phận', hcns:'Trưởng phòng Hành chính – Nhân sự', kt:'Kế toán trưởng', gd:'Giám đốc đơn vị', cntt:'Trưởng phòng CNTT Công ty', tgd:'Ban TGĐ phụ trách'};
const KIEU_DX = {text:'Chữ 1 dòng', dai:'Đoạn văn', so:'Số', tien:'Số tiền', ngay:'Ngày', gio:'Giờ', chon:'Chọn 1 trong danh sách', bang:'Bảng hàng hoá (tên, ĐVT, SL, đơn giá)'};
const NHOM_DX = ['Tài chính','Nhân sự','Hành chính','Công nghệ thông tin','Trình duyệt – khác'];
/* loại có phân hệ riêng – chỉ chuyển sang, không sửa ở Quản trị */
const LK_DX = [
  {id:'@tt', ic:'💵', ten:'Đề nghị thanh toán', nhom:'Tài chính', moTa:'Thanh toán cho nhà cung cấp / người nhận – kèm hoá đơn, chứng từ', mo:()=>moLapTT({loai:'tt'})},
  {id:'@tu', ic:'💼', ten:'Đề nghị tạm ứng', nhom:'Tài chính', moTa:'Tạm ứng công tác phí, mua hàng… – phải hoàn ứng sau khi chi', mo:()=>moLapTT({loai:'tu'})},
  {id:'@hu', ic:'↩️', ten:'Đề nghị hoàn ứng', nhom:'Tài chính', moTa:'Quyết toán khoản đã tạm ứng', mo:()=>moLapTT({loai:'hu'})},
  {id:'@nghi', ic:'🌴', ten:'Đơn xin nghỉ phép', nhom:'Nhân sự', moTa:'Nghỉ phép năm, việc gia đình, việc cá nhân, ốm, không lương', mo:()=>moXinNghi(homNay())}];   /* bản 83 (anh dặn 07/12/2026): bỏ Tờ trình khỏi hộp Tạo đề xuất cho đỡ rối – tờ trình lập ở mục 📑 Tờ trình */
const t_ = (k,ten,kieu,bb,ds) => ({k,ten,kieu,bb:!!bb,...(ds?{ds}:{})});
const LOAI_DX_GOC = [
  {id:'khenthuong', ic:'🏅', ten:'Đề nghị khen thưởng', nhom:'Nhân sự', moTa:'Khen cá nhân / tập thể có thành tích', luong:['tp','hcns','gd'], xuLy:'hcns',
    truong:[t_('f1','Cá nhân / tập thể được khen','text',1), t_('f2','Hình thức khen thưởng','chon',1,['Giấy khen','Tiền thưởng','Giấy khen + tiền thưởng','Bằng khen (trình cấp trên)']), t_('f3','Số tiền thưởng (nếu có)','tien'), t_('f4','Thành tích','dai',1)]},
  {id:'kyluat', ic:'⚠️', ten:'Đề nghị xử lý kỷ luật', nhom:'Nhân sự', moTa:'Người lao động vi phạm nội quy', luong:['tp','hcns','gd'], xuLy:'hcns',
    truong:[t_('f1','Người vi phạm','text',1), t_('f2','Ngày vi phạm','ngay',1), t_('f3','Hình thức đề nghị','chon',1,['Khiển trách','Kéo dài thời hạn nâng lương','Cách chức','Sa thải']), t_('f4','Nội dung vi phạm','dai',1)]},
  {id:'tuyendung', ic:'👥', ten:'Đề xuất tuyển dụng nhân sự', nhom:'Nhân sự', moTa:'Bổ sung / thay thế người', luong:['tp','hcns','gd'], xuLy:'hcns',
    truong:[t_('f1','Vị trí cần tuyển','text',1), t_('f2','Số lượng','so',1), t_('f3','Cần có mặt trước ngày','ngay'), t_('f4','Lý do tuyển','chon',1,['Thay thế người nghỉ việc','Bổ sung do tăng việc','Vị trí mới']), t_('f5','Yêu cầu (bằng cấp, kinh nghiệm…)','dai')]},
  {id:'thanhlyhd', ic:'📄', ten:'Thanh lý hợp đồng lao động', nhom:'Nhân sự', moTa:'Chấm dứt HĐLĐ, bàn giao', luong:['tp','hcns','gd'], xuLy:'hcns',
    truong:[t_('f1','Người lao động','text',1), t_('f2','Ngày nghỉ việc','ngay',1), t_('f3','Lý do','chon',1,['Hết hạn hợp đồng','Người lao động xin nghỉ','Hai bên thoả thuận','Khác']), t_('f4','Bàn giao công việc, tài sản','dai')]},
  {id:'tangca', ic:'⏱️', ten:'Đăng ký làm thêm giờ', nhom:'Nhân sự', moTa:'Tăng ca ngoài giờ / ngày nghỉ', luong:['tp','gd'], xuLy:'',
    truong:[t_('f1','Ngày làm thêm','ngay',1), t_('f2','Từ giờ','gio',1), t_('f3','Đến giờ','gio',1), t_('f4','Số người','so',1), t_('f5','Công việc cần làm','dai',1)]},
  {id:'congtac', ic:'✈️', ten:'Đề nghị đi công tác', nhom:'Nhân sự', moTa:'Đi công tác trong / ngoài nước', luong:['tp','gd'], xuLy:'',
    truong:[t_('f1','Nơi đến','text',1), t_('f2','Từ ngày','ngay',1), t_('f3','Đến ngày','ngay',1), t_('f4','Phương tiện','chon',0,['Xe Công ty','Máy bay','Tàu / xe khách','Tự túc']), t_('f5','Dự trù kinh phí','tien')]},
  {id:'vpp', ic:'✏️', ten:'Mua văn phòng phẩm', nhom:'Hành chính', moTa:'Giấy, mực, bút, sổ…', luong:['tp','hcns'], xuLy:'hcns',
    truong:[t_('f1','Danh sách cần mua','bang',1)]},
  {id:'suachua', ic:'🔧', ten:'Đề xuất sửa chữa thiết bị làm việc', nhom:'Hành chính', moTa:'Máy in, điều hoà, bàn ghế, điện nước…', luong:['tp','hcns'], xuLy:'hcns',
    truong:[t_('f1','Thiết bị','text',1), t_('f2','Vị trí đặt','text'), t_('f3','Mức độ','chon',1,['Bình thường','Gấp – ảnh hưởng công việc']), t_('f4','Hiện trạng hư hỏng','dai',1)]},
  {id:'muasam', ic:'🛒', ten:'Đề xuất mua sắm thiết bị / tài sản', nhom:'Hành chính', moTa:'Máy tính, máy móc, dụng cụ…', luong:['tp','kt','gd'], xuLy:'hcns',
    truong:[t_('f1','Danh sách cần mua','bang',1), t_('f2','Mục đích sử dụng','dai',1)]},
  {id:'xe', ic:'🚗', ten:'Đăng ký xe công tác', nhom:'Hành chính', moTa:'Đặt xe Công ty', luong:['tp'], xuLy:'hcns',
    truong:[t_('f1','Ngày đi','ngay',1), t_('f2','Giờ đi','gio',1), t_('f3','Nơi đến','text',1), t_('f4','Số người đi','so',1), t_('f5','Ngày về','ngay')]},
  {id:'taikhoan', ic:'💻', ten:'Đề nghị cấp tài khoản / quyền phần mềm', nhom:'Công nghệ thông tin', moTa:'SAP, Văn phòng số, email…', luong:['tp','cntt'], xuLy:'cntt',
    truong:[t_('f1','Phần mềm','chon',1,['SAP','Văn phòng số','Email Công ty','Khác']), t_('f2','Người được cấp','text',1), t_('f3','Quyền / chức năng cần cấp','dai',1)]},
  {id:'hotro', ic:'🛠️', ten:'Yêu cầu hỗ trợ CNTT', nhom:'Công nghệ thông tin', moTa:'Máy tính, mạng, phần mềm bị lỗi – gửi thẳng Phòng CNTT', luong:[], xuLy:'cntt',
    truong:[t_('f1','Thiết bị / phần mềm','text',1), t_('f2','Mô tả lỗi','dai',1)]},
  {id:'khac', ic:'📝', ten:'Đề xuất / đề nghị khác', nhom:'Trình duyệt – khác', moTa:'Nội dung chưa có loại riêng – hoặc tải file đề nghị của đơn vị lên', luong:['tp','gd'], xuLy:'', truong:[]}];
const DXr = id => (S.dx||[]).find(d=>d.id===id);
const loaiDXds = () => S.loaiDX||LOAI_DX_GOC;
const LDX = id => loaiDXds().find(l=>l.id===id) || {id, ic:'📝', ten:'Đề xuất', truong:[], luong:['tp','gd'], xuLy:''};
const ghiDX = (d,t) => { (d.log=d.log||[]).push({u:S.me,t,at:bayGio()}); d.capNhat=bayGio(); };
const nhanTTDX = d => `<span class="nhan ${TT_DX[d.status][1]}">${TT_DX[d.status][0]}</span>`;
const buocDX = d => d.status==='trinh' ? d.duyet[d.buoc] : null;
const tongBangDX = b => (b||[]).reduce((s,r)=>s+(+r.sl||0)*(+r.gia||0),0);
function phongTenDX(dv,re){ const p=S.org.find(o=>o.loai==='Phòng'&&re.test(o.name)&&soCua(o.id)===dv&&o.head&&U(o.head)); return p?p.head:null; }
function nguoiVaiDX(vai,d){ const dv=d.dv, o=O(d.org);
  if(vai==='ql') return quanLyCua(d.nguoiTao);
  if(vai==='tp') return o&&o.loai==='Phòng'&&o.head ? o.head : quanLyCua(d.nguoiTao);   /* bản 96 (UAT anh Vũ): người ở phân xưởng / tổ ⇒ cấp trên trực tiếp, không bỏ bước */
  if(vai==='hcns') return phongTenDX(dv,/hành chính|nhân sự|tổ chức/i) || (dv==='PT'&&O('CQ-HCNS')?O('CQ-HCNS').head:null);
  if(vai==='kt') return ketoanTruong(dv);
  if(vai==='gd') return O(dv)?O(dv).head:null;
  if(vai==='cntt') return O('CQ-CNTT')?O('CQ-CNTT').head:null;
  if(vai==='tgd') return banTGD(dv);
  return null; }
const conHoatDong = u => u && U(u) && U(u).trangThai!=='khoa';
function luongMacDinhDX(d){ const r=[]; (LDX(d.loai).luong||[]).forEach(v=>{ let u=nguoiVaiDX(v,d), vai=v, thay=null;
    if(!u&&v==='hcns'){ u=nguoiVaiDX('gd',d); vai='gd'; thay='hcns'; }   /* đơn vị không có phòng HC-NS ⇒ giám đốc đơn vị duyệt thay – nhãn ghi đúng là Giám đốc (bản 96) */
    const cu=r.find(x=>x.u===u); if(cu){ if(thay||v==='gd') { cu.vai='gd'; if(thay) cu.thay=thay; } return; }
    if(conHoatDong(u)&&u!==d.nguoiTao) r.push(thay?{u,vai,thay,kq:null}:{u,vai,kq:null}); }); return r; }
const nhanVaiDX = b => VAI_DX[b.vai] ? VAI_DX[b.vai]+(b.thay?` (thay ${VAI_DX[b.thay].replace(/^Trưởng phòng /,'phòng ')})`:'') : '';
function xuLyMacDinhDX(d){ const v=LDX(d.loai).xuLy; if(!v) return null; const u=nguoiVaiDX(v,d); return conHoatDong(u)?u:null; }
function thayDX(d,u=S.me){ if(d.status==='nhap') return d.nguoiTao===u;
  return d.nguoiTao===u || laQuanTri(U(u)) || (d.duyet||[]).some(b=>b.u===u) || (d.theoDoi||[]).includes(u) || d.xuLy===u || phamVi(u).includes(d.org); }
/* việc đề xuất chờ 1 người */
function viecDX(u=S.me){ const r=[];
  (S.dx||[]).forEach(d=>{ const b=buocDX(d);
    if(b&&b.u===u) r.push({d,ten:'Chờ bạn duyệt'});
    if(d.status==='duyet'&&d.xuLy===u) r.push({d,ten:'Đã duyệt – chờ bạn thực hiện'});
    if(d.status==='tralai'&&d.nguoiTao===u) r.push({d,ten:'Bị trả lại – bổ sung và gửi lại'}); });
  return r; }
function dongDXCho(x,D=''){ const d=x.d, l=LDX(d.loai);
  return `<div class="dong-viec" onclick="${D}diToiDX('${d.id}')"><span>${l.ic}</span><div class="ten"><div class="t">${esc(x.ten)}: ${esc(d.tieuDe)}</div><div class="phu"><b>${esc(d.so||'')}</b> · ${esc(l.ten)} · ${esc(U(d.nguoiTao).name)}</div></div><button class="nut nho">Mở</button></div>`; }
function diToiDX(id){ UI.dxTab='dexuat'; if(location.hash!=='#dexuat'){ location.hash='#dexuat'; setTimeout(()=>moDX(id),80); } else { ve(); moDX(id); } }

/* ---------- 1) HỘP CHỌN LOẠI ---------- */
function moTaoDX(){ UI.dxChonTim=''; veChonDX(); }
function veChonDX(){ const tim=UI.dxChonTim||'';
  const ds=[...LK_DX, ...loaiDXds().filter(l=>!l.tat)].filter(l=>khopTim(l.ten+' '+(l.moTa||'')+' '+l.nhom,tim));
  const nhom=[...NHOM_DX, ...new Set(ds.map(l=>l.nhom).filter(n=>!NHOM_DX.includes(n)))];
  const html=nhom.map(n=>{ const a=ds.filter(l=>l.nhom===n); return a.length?`<div class="nhom-viec">${esc(n)}</div><div class="dx-chon">${a.map(l=>`<button class="dx-loai" onclick="chonLoaiDX('${l.id}')"><span class="dx-ic">${l.ic}</span><span><b>${esc(l.ten)}</b><span class="dx-mt">${esc(l.moTa||'')}</span></span></button>`).join('')}</div>`:''; }).join('');
  if($('#dx-ds')){ $('#dx-ds').innerHTML=html||'<div style="padding:10px 0">Không có loại nào khớp. Chọn <b>📝 Đề xuất khác</b> hoặc nhờ quản trị thêm loại mới.</div>'; return; }
  moHop(`<div class="dau"><h2 style="margin:0">📝 Tạo đề xuất mới</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕ Đóng</button></div><div class="than">
    <input class="o-nhap" type="search" data-tim placeholder="🔍 Gõ tìm loại đề xuất – VD: khen thưởng, sửa chữa, tạm ứng…" value="${esc(tim)}" oninput="UI.dxChonTim=this.value;veChonDX()" style="width:100%;margin-bottom:6px">
    <button class="dx-loai dx-tai" onclick="chonLoaiDX('khac')"><span class="dx-ic">📎</span><span><b>Chỉ cần tải file đề xuất / đề nghị lên</b><span class="dx-mt">Đơn vị đã có mẫu Word / Excel / PDF riêng: tải file lên, ghi tên là gửi – tự duyệt theo luồng vị trí</span></span></button>
    <div id="dx-ds">${html}</div>
    <div class="ghi-chu" style="margin-top:10px">Chưa có loại phù hợp? Chọn <b>📝 Đề xuất khác</b>. Quản trị thêm loại mới ở <b>Quản trị hệ thống → 📝 Loại đề xuất</b>.</div></div>`);
  setTimeout(()=>$('#hop [data-tim]')?.focus(),50); }
function chonLoaiDX(id){ const lk=LK_DX.find(l=>l.id===id); dongHop(); if(lk){ lk.mo(); return; } moLapDX(id); }

/* ---------- 2) BIỂU MẪU CHUNG ---------- */
let DXF=null;
function moLapDX(loai,id){ const cu=id?DXr(id):null, me=toi();
  DXF=cu?JSON.parse(JSON.stringify(cu)):{id:null, loai, dv:soToi(), org:me.org, nguoiTao:S.me, tieuDe:'', f:{}, bang:[], noiDung:'', files:[], han:'', lienKet:'', theoDoi:[], duyet:null, xuLy:undefined};
  DXF.duyet=luongMacDinhDX(DXF); DXF.xuLy=xuLyMacDinhDX(DXF);   /* luồng theo vị trí – tính lại mỗi lần (người đổi vị trí thì theo người mới) */
  if(!DXF.bang.length) DXF.bang=[{ten:'',dvt:'',sl:'',gia:''}];
  veLapDX(); }
function docLapDX(){ if(!$('#dx-td')) return; const v=s=>$(s)?$(s).value:undefined;
  DXF.tieuDe=v('#dx-td'); DXF.noiDung=v('#dx-nd'); DXF.han=v('#dx-han')||''; DXF.lienKet=v('#dx-lk')||'';
  LDX(DXF.loai).truong.forEach(t=>{ if(t.kieu==='bang') return; const e=$('#dx-f-'+t.k); if(e) DXF.f[t.k]=t.kieu==='tien'||t.kieu==='so'?docSo(e.value):e.value; });
  document.querySelectorAll('#dx-bang tr[data-i]').forEach(tr=>{ const i=+tr.dataset.i, g=c=>tr.querySelector('[data-c="'+c+'"]').value; DXF.bang[i]={ten:g('ten'),dvt:g('dvt'),sl:docSo(g('sl')),gia:docSo(g('gia'))}; }); }
function oTruongDX(t){ const v=DXF.f[t.k], id='dx-f-'+t.k, bb=t.bb&&!DXF.files.length?' <b class="chu-do">*</b>':'';
  if(t.kieu==='bang') return `<label class="nhan-o">${esc(t.ten)}${bb}</label>${bangNhapDX()}`;
  const nhan=`<label class="nhan-o" for="${id}">${esc(t.ten)}${bb}</label>`;
  if(t.kieu==='dai') return nhan+`<textarea id="${id}" class="o-nhap" rows="3">${esc(v||'')}</textarea>`;
  if(t.kieu==='chon') return nhan+`<select id="${id}" class="o-nhap"><option value="">— chọn —</option>${(t.ds||[]).map(o=>`<option ${v===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
  if(t.kieu==='ngay') return nhan+`<input id="${id}" type="date" class="o-nhap" value="${esc(v||'')}">`;
  if(t.kieu==='gio') return nhan+`<input id="${id}" type="time" class="o-nhap" value="${esc(v||'')}">`;
  if(t.kieu==='tien'||t.kieu==='so') return nhan+`<input id="${id}" class="o-nhap" inputmode="decimal" value="${v!=null&&v!==''?so(v):''}" placeholder="${t.kieu==='tien'?'VD: 2.000.000':'VD: 2'}">`;
  return nhan+`<input id="${id}" class="o-nhap" value="${esc(v||'')}">`; }
function bangNhapDX(){ const b=DXF.bang, tong=tongBangDX(b);
  return `<div class="dx-bang-boc"><table class="dx-bang" id="dx-bang"><thead><tr><th>Tên hàng / quy cách</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th></th></tr></thead><tbody>
    ${b.map((r,i)=>`<tr data-i="${i}"><td><input data-c="ten" value="${esc(r.ten||'')}" placeholder="VD: Giấy A4 Double A"></td><td><input data-c="dvt" value="${esc(r.dvt||'')}" placeholder="ram"></td>
      <td><input data-c="sl" inputmode="decimal" value="${r.sl!=null&&r.sl!==''?so(r.sl):''}"></td><td><input data-c="gia" inputmode="decimal" value="${r.gia!=null&&r.gia!==''?so(r.gia):''}"></td>
      <td><button class="nut nho" title="Xoá dòng" onclick="docLapDX();DXF.bang.splice(${i},1);if(!DXF.bang.length)DXF.bang.push({});veLapDX()">✕</button></td></tr>`).join('')}</tbody></table></div>
    <div class="hang" style="margin-top:6px"><button class="nut nho" onclick="docLapDX();DXF.bang.push({ten:'',dvt:'',sl:'',gia:''});veLapDX()">＋ Thêm dòng</button><span style="margin-left:auto">Tổng dự kiến: <b>${tien(tong)}</b></span></div>`; }
function chonNguoiDX(id,boQua){ const nhom={}; S.users.filter(u=>u.trangThai!=='khoa'&&!boQua.includes(u.id)).forEach(u=>{ const k=tenNgan(O(soCua(u.org))); (nhom[k]=nhom[k]||[]).push(u); });
  return `<select id="${id}" class="o-nhap"><option value="">— chọn người —</option>${Object.entries(nhom).map(([k,ds])=>`<optgroup label="${esc(k)}">${ds.map(u=>`<option value="${u.id}">${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</optgroup>`).join('')}</select>`; }
function veLapDX(){ const l=LDX(DXF.loai), dsLoai=loaiDXds().filter(x=>!x.tat||x.id===DXF.loai);
  const lk=(S.dx||[]).filter(d=>d.id!==DXF.id&&d.nguoiTao===S.me&&d.status!=='nhap').slice(-30).reverse();
  const nd=DXF.duyet.map((b,i)=>`<div class="dx-nd"><span class="dx-stt">${i+1}</span>${anh(U(b.u),22)}<div class="ten"><b>${esc(U(b.u).name)}</b><div class="phu">${esc(nhanVaiDX(b)||U(b.u).title||'')}</div></div></div>`).join('');
  moHop(`<div class="dau"><h2 style="margin:0">${l.ic} ${DXF.id?'Sửa đề xuất':'Đề xuất mới'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕ Đóng</button></div><div class="than">
    <div class="luoi dx-form">
     <div>
      <label class="nhan-o">Loại đề xuất <b class="chu-do">*</b></label>
      <div class="hang" style="flex-wrap:nowrap"><select id="dx-loai" class="o-nhap" onchange="docLapDX();DXF.loai=this.value;DXF.duyet=luongMacDinhDX(DXF);DXF.xuLy=xuLyMacDinhDX(DXF);veLapDX()">${NHOM_DX.concat([...new Set(dsLoai.map(x=>x.nhom))].filter(n=>!NHOM_DX.includes(n))).map(n=>{ const a=dsLoai.filter(x=>x.nhom===n); return a.length?`<optgroup label="${esc(n)}">${a.map(x=>`<option value="${x.id}" ${x.id===DXF.loai?'selected':''}>${x.ic} ${esc(x.ten)}</option>`).join('')}</optgroup>`:''; }).join('')}</select>
        ${DXF.id?'':`<button class="nut" title="Chọn lại từ danh sách mọi loại (gồm thanh toán, tờ trình, nghỉ phép)" onclick="dongHop();moTaoDX()">☰</button>`}</div>
      <div class="dx-tep${DXF.files.length?' co':''}"><b>📎 File đề xuất / đề nghị</b> <span>– Word, Excel, PDF, ảnh. Đơn vị có mẫu riêng thì chỉ cần tải file lên: <b>đã có file thì các ô bên dưới không bắt buộc</b>.</span>
        ${nutMau('docLapDX();taiMauDX()',l.mau&&l.mau.kho?'của đơn vị':l.ten.toLowerCase())}
        <div class="hang" style="margin-top:6px">${DXF.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="docLapDX();DXF.files.splice(${i},1);veLapDX()">✕</a></span>`).join('')}
        <label class="nut ${DXF.files.length?'':'chinh'}">📎 ${DXF.files.length?'Thêm tệp':'Tải file lên'}<input type="file" multiple class="an" accept=".doc,.docx,.xls,.xlsx,.pdf,image/*" onchange="docLapDX();DXF.files=DXF.files.concat([...this.files].map(ganTep));if(!DXF.tieuDe&&DXF.files[0])DXF.tieuDe=DXF.files[0].ten.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');veLapDX()"></label></div></div>
      <label class="nhan-o" for="dx-td">Tên đề xuất <b class="chu-do">*</b></label><input id="dx-td" class="o-nhap" value="${esc(DXF.tieuDe||'')}" placeholder="VD: ${esc(l.ten)} – ${esc(l.moTa||'').split(/[,–]/)[0]}">
      ${l.truong.map(oTruongDX).join('')}
      <label class="nhan-o" for="dx-nd">${l.truong.length?'Ghi chú thêm':'Nội dung đề xuất'+(DXF.files.length?'':' <b class="chu-do">*</b>')}</label><textarea id="dx-nd" class="o-nhap" rows="${l.truong.length?2:5}" placeholder="Lý do, căn cứ, đề nghị cụ thể…">${esc(DXF.noiDung||'')}</textarea>
     </div>
     <div>
      <label class="nhan-o">Phòng ban</label><div><b>${esc(O(DXF.org).name)}</b> · ${esc(tenNgan(O(DXF.dv)))}</div>
      <label class="nhan-o">Luồng duyệt <span style="font-weight:400">– cố định theo vị trí, duyệt lần lượt từ trên xuống</span></label>
      ${nd||'<div class="kiem">Không có bước duyệt – gửi xong là <b>duyệt luôn</b>'+(DXF.xuLy?', chuyển thẳng người thực hiện':'')+'.</div>'}
      <label class="nhan-o">Người thực hiện sau khi duyệt</label>
      <div>${DXF.xuLy?`${anh(U(DXF.xuLy),20)} <b>${esc(U(DXF.xuLy).name)}</b> · ${esc(VAI_DX[LDX(DXF.loai).xuLy]||U(DXF.xuLy).title||'')}`:'Không cần – duyệt xong là hoàn tất.'}</div>
      <div class="ghi-chu" style="margin-top:4px">Người duyệt / thực hiện tự lấy theo <b>vị trí</b> trong phòng, đơn vị của người đề xuất – mọi đơn vị cùng một luồng. Đơn vị không có phòng HC-NS thì giám đốc đơn vị duyệt thay; vị trí khác không có thì bỏ qua bước đó. Đổi luồng: quản trị vào <b>Quản trị hệ thống → 📝 Loại đề xuất</b>.</div>
      <label class="nhan-o">Người theo dõi <span style="font-weight:400">– được báo khi có kết quả</span></label>
      <div class="hang">${DXF.theoDoi.map((u,i)=>`<span class="nhan den">${esc(U(u).name)} <a onclick="docLapDX();DXF.theoDoi.splice(${i},1);veLapDX()">✕</a></span>`).join('')||'<span>Chưa có</span>'}</div>
      <div class="hang" style="flex-wrap:nowrap;margin-top:4px">${chonNguoiDX('dx-them-td',[S.me,...DXF.theoDoi])}<button class="nut" onclick="const v=$('#dx-them-td').value;if(!v)return;docLapDX();DXF.theoDoi.push(v);veLapDX()">＋ Thêm</button></div>
      <label class="nhan-o" for="dx-han">Thời hạn duyệt mong muốn</label><input id="dx-han" type="date" class="o-nhap" min="${homNay()}" value="${esc(DXF.han||'')}">
      <label class="nhan-o" for="dx-lk">Liên kết với đề xuất</label><select id="dx-lk" class="o-nhap"><option value="">— không —</option>${lk.map(d=>`<option value="${d.id}" ${DXF.lienKet===d.id?'selected':''}>${esc(d.so||'')} – ${esc(d.tieuDe.slice(0,60))}</option>`).join('')}</select>
     </div>
    </div></div>
    <div class="chan"><button class="nut to" onclick="luuDX(false)">Lưu nháp</button><button class="nut chinh to" onclick="luuDX(true)">📨 Gửi duyệt</button></div>`); UI.tuLuu=tuLuuDX; }
/* bản 82: tự lưu nháp đề xuất đang lập */
function tuLuuDX(){ if(!$('#dx-td')||!DXF) return false; docLapDX();
  const bang=(DXF.bang||[]).filter(r=>r&&(r.ten||'').trim());
  if(!((DXF.tieuDe||'').trim()||(DXF.noiDung||'').trim()||DXF.files.length||bang.length||Object.values(DXF.f||{}).some(v=>v!=null&&String(v).trim()!==''))) return false;
  let d=DXF.id?DXr(DXF.id):null; if(d&&!['nhap','tralai'].includes(d.status)) return false;
  const giu={loai:DXF.loai, dv:DXF.dv, org:DXF.org, nguoiTao:DXF.nguoiTao, tieuDe:(DXF.tieuDe||'').trim().slice(0,200)||'(chưa đặt tên) '+LDX(DXF.loai).ten, f:JSON.parse(JSON.stringify(DXF.f||{})), bang, noiDung:DXF.noiDung||'', files:DXF.files.slice(), han:DXF.han, lienKet:DXF.lienKet, theoDoi:DXF.theoDoi.slice(), duyet:luongMacDinhDX(DXF), xuLy:xuLyMacDinhDX(DXF)};
  S.dx=S.dx||[];
  if(!d){ d=Object.assign(giu,{id:uid('dx'),so:'',status:'nhap',buoc:0,log:[],taoLuc:bayGio()}); S.dx.push(d); DXF.id=d.id; ghiDX(d,'Tự lưu nháp'); }
  else { Object.assign(d,giu); d.capNhat=bayGio(); }
  d.tuLuu=bayGio(); luu(); return true; }
function luuDX(gui){ docLapDX(); const l=LDX(DXF.loai);
  DXF.tieuDe=(DXF.tieuDe||'').trim().slice(0,200); DXF.noiDung=(DXF.noiDung||'').trim().slice(0,3000);
  DXF.bang=(DXF.bang||[]).filter(r=>r&&(r.ten||'').trim()).map(r=>({ten:r.ten.trim().slice(0,150),dvt:(r.dvt||'').trim().slice(0,20),sl:r.sl,gia:r.gia}));
  if(!DXF.tieuDe){ toast('Nhập tên đề xuất'); $('#dx-td')?.focus(); if(!DXF.bang.length) DXF.bang=[{}]; return; }
  if(gui&&!DXF.files.length){ const thieu=l.truong.find(t=>t.bb&&(t.kieu==='bang'?!DXF.bang.length:(DXF.f[t.k]==null||String(DXF.f[t.k]).trim()==='')));
    if(thieu){ toast('Cần nhập: '+thieu.ten); if(!DXF.bang.length) DXF.bang=[{}]; veLapDX(); $('#dx-f-'+thieu.k)?.focus(); return; }
    if(!l.truong.length&&!DXF.noiDung){ toast('Nhập nội dung đề xuất'); $('#dx-nd')?.focus(); return; } }
  UI.tuLuu=null; S.dx=S.dx||[]; let d=DXF.id?DXr(DXF.id):null;
  const giu={id:DXF.id, loai:DXF.loai, dv:DXF.dv, org:DXF.org, nguoiTao:DXF.nguoiTao, tieuDe:DXF.tieuDe, f:DXF.f, bang:DXF.bang, noiDung:DXF.noiDung, files:DXF.files, han:DXF.han, lienKet:DXF.lienKet, theoDoi:DXF.theoDoi, duyet:luongMacDinhDX(DXF), xuLy:xuLyMacDinhDX(DXF)};
  if(!d){ d=Object.assign(giu,{id:uid('dx'),so:'',status:'nhap',buoc:0,log:[],taoLuc:bayGio()}); S.dx.push(d); ghiDX(d,'Tạo đề xuất'); }
  else { if(!['nhap','tralai'].includes(d.status)){ toast('Đề xuất đã gửi – không sửa được'); return; } Object.assign(d,giu,{log:d.log}); ghiDX(d,'Sửa đề xuất'); }
  dongHop(); UI.dxTab='dexuat';
  if(gui&&pdfDauDX(d)){ luu(); if(location.hash!=='#dexuat') location.hash='#dexuat'; else ve(); setTimeout(()=>kyGuiDX(d.id),80); return; }   /* bản 109: có PDF ⇒ người đề xuất ký trước khi gửi */
  if(gui){ guiDX(d); } else { d.status=d.status==='tralai'?'tralai':'nhap'; toast('Đã lưu nháp'); }
  luu(); if(location.hash!=='#dexuat'){ location.hash='#dexuat'; setTimeout(()=>moDX(d.id),80); } else { ve(); moDX(d.id); } }
function guiDX(d,dat){ const lan2=d.status==='tralai'; if(!d.so) d.so=`${soMoi(d.dv,'dx')}/ĐX-${d.dv}`;
  d.duyet.forEach(b=>{ b.kq=null; b.yk=''; b.at=null; b.ky=null; }); d.buoc=0; d.ketQua=null; d.traLai=null; d.tepKy=null; d.kyND=null;   /* gửi lại ⇒ ký lại từ đầu trên file mới */
  if(dat){ d.kyND={at:dat.at, pdf:!!dat.tep, tep:dat.tep||null}; if(dat.tep) d.tepKy=dat.tep; }   /* chữ ký người đề xuất – người duyệt ký nối tiếp trên bản này */
  ghiDX(d,(lan2?'Bổ sung và gửi lại':'Gửi duyệt')+(dat&&dat.tep?' – đã ký trên '+dat.tep.ten:''));
  if(!d.duyet.length){ xongDuyetDX(d); toast('Đã gửi – không cần duyệt'); return; }
  d.status='trinh'; baoTin([d.duyet[0].u],'dx',`${U(S.me).name} gửi đề xuất “${d.tieuDe}” (${LDX(d.loai).ten.toLowerCase()}), chờ bạn duyệt`,{k:'dx',id:d.id});
  toast('Đã gửi tới '+U(d.duyet[0].u).name); }
function xongDuyetDX(d){ d.status='duyet'; const ng=[d.nguoiTao,...(d.theoDoi||[])];
  if(d.xuLy){ baoTin([d.xuLy],'dx',`Đề xuất “${d.tieuDe}” đã duyệt – chờ bạn thực hiện`,{k:'dx',id:d.id}); ghiDX(d,'Duyệt xong – chuyển '+U(d.xuLy).name+' thực hiện'); }
  else { d.status='xong'; ghiDX(d,'Duyệt xong – hoàn tất'); }
  baoTin(ng,'dx',`✅ Đề xuất “${d.tieuDe}” đã được duyệt${d.xuLy?' – '+U(d.xuLy).name+' thực hiện':''}`,{k:'dx',id:d.id}); }

/* ---------- 3) XEM / DUYỆT ---------- */
function giaTriDX(t,v){ if(v==null||v==='') return '—'; if(t.kieu==='tien') return tien(v); if(t.kieu==='so') return so(v); if(t.kieu==='ngay') return ngayVN(v); return esc(v); }
function bangXemDX(b){ if(!b||!b.length) return '—';
  return `<div class="dx-bang-boc"><table class="dx-bang xem"><thead><tr><th>Tên hàng</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>${b.map(r=>`<tr><td>${esc(r.ten)}</td><td>${esc(r.dvt||'')}</td><td>${r.sl!=null?so(r.sl):''}</td><td>${r.gia!=null?so(r.gia):''}</td><td>${so((+r.sl||0)*(+r.gia||0))}</td></tr>`).join('')}
    <tr><td colspan="4"><b>Tổng cộng</b></td><td><b>${so(tongBangDX(b))}</b></td></tr></tbody></table></div>`; }
function moDX(id){ const d=DXr(id); if(!d) return; if(!thayDX(d)){ toast('Anh/chị không có quyền xem đề xuất này'); return; }
  docTBTheo(x=>x.k==='dx'&&x.id===id); const l=LDX(d.loai), b=buocDX(d), me=S.me, laToi=d.nguoiTao===me, lk=d.lienKet&&DXr(d.lienKet);
  const ky=d.duyet.map((x,i)=>`<div class="dx-nd"><span class="dx-stt">${i+1}</span>${anh(U(x.u),22)}<div class="ten"><b>${esc(U(x.u).name)}</b><div class="phu">${x.kq==='dy'?`<span class="nhan xanh">✔ Đồng ý</span> ${gioVN(x.at)}`:x.kq==='kdy'?`<span class="nhan do">✗ Không đồng ý</span> ${gioVN(x.at)}`:x.kq==='tl'?`<span class="nhan cam">↩ Trả lại</span> ${gioVN(x.at)}`:d.status==='trinh'&&i===d.buoc?'<b>⏳ Đang chờ duyệt</b>':'Chưa tới lượt'}${x.yk?` · “${esc(x.yk)}”`:''}</div></div></div>`).join('');
  const nut=[];
  if(b&&b.u===me) nut.push(`<button class="nut xanh" onclick="dongYDX('${id}')">✔ Đồng ý</button>`,`<button class="nut" onclick="traLaiDX('${id}')">↩ Trả lại bổ sung</button>`,`<button class="nut do-chu" onclick="khongDYDX('${id}')">✗ Không đồng ý</button>`);
  if(d.status==='duyet'&&(d.xuLy===me||laQuanTri(toi()))) nut.push(`<button class="nut xanh" onclick="xongThucHienDX('${id}')">✔ Đã thực hiện xong</button>`);
  if(laToi&&['nhap','tralai'].includes(d.status)) nut.push(`<button class="nut chinh" onclick="dongHop();moLapDX(null,'${id}')">✏️ Sửa${d.status==='tralai'?' & gửi lại':''}</button>`);
  if(laToi&&d.status==='nhap') nut.push(`<button class="nut chinh" onclick="guiNhapDX('${id}')">📨 Gửi duyệt</button>`,`<button class="nut do-chu" onclick="xoaNhapDX('${id}')">🗑️ Xoá nháp</button>`);
  if(laToi&&d.status==='trinh') nut.push(`<button class="nut" onclick="nhacDX('${id}')">🔔 Nhắc ${esc(U(b.u).name)}</button>`);
  if(laToi&&['trinh','tralai'].includes(d.status)) nut.push(`<button class="nut" onclick="huyDX('${id}')">✖ Huỷ đề xuất</button>`);
  moHop(`<div class="dau"><h2 style="margin:0">${l.ic} ${esc(d.tieuDe)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕ Đóng</button></div><div class="than">
    <div class="hang" style="margin-bottom:8px;flex-wrap:wrap">${nhanTTDX(d)} <b>${esc(d.so||'Chưa có số')}</b> · ${esc(l.ten)}</div>
    <div class="truong">
      <label>Người đề xuất</label><div>${anh(U(d.nguoiTao),20)} <b>${esc(U(d.nguoiTao).name)}</b> · ${esc(tenNgan(O(d.org)))}</div>
      ${l.truong.filter(t=>t.kieu==='bang'?(d.bang||[]).length:d.f[t.k]!=null&&d.f[t.k]!=='').map(t=>`<label>${esc(t.ten)}</label><div>${t.kieu==='bang'?bangXemDX(d.bang):giaTriDX(t,d.f[t.k])}</div>`).join('')}
      ${d.noiDung?`<label>${l.truong.length?'Ghi chú':'Nội dung'}</label><div style="white-space:pre-wrap">${esc(d.noiDung)}</div>`:''}
      ${d.files.length?`<label>File đề xuất</label><div class="hang">${d.files.map(f=>`<a class="nhan den" onclick="${nhanTep(f)}">📎 ${esc(f.ten)}</a>`).join('')}</div>`:''}
      ${d.tepKy?`<label>Bản đã ký</label><div class="hang"><button class="nut" onclick="moTep('${d.tepKy.kho}')">📄 Bản PDF đã ký mới nhất (${(d.duyet||[]).filter(x=>x.ky&&x.ky.tep).length+(d.kyND&&d.kyND.tep?1:0)} chữ ký${d.kyND&&d.kyND.tep?', có chữ ký người đề xuất':''})</button></div>`:''}
      ${d.han?`<label>Mong muốn duyệt trước</label><div>${ngayVN(d.han)}${d.status==='trinh'&&d.han<homNay()?' <b class="chu-do">– đã quá hạn</b>':''}</div>`:''}
      ${lk?`<label>Liên kết</label><div><a onclick="moDX('${lk.id}')">${esc(lk.so||'')} – ${esc(lk.tieuDe)}</a></div>`:''}
      ${d.xuLy?`<label>Người thực hiện</label><div>${esc(U(d.xuLy).name)}${d.ketQua?` · <span class="nhan xanh">✔ xong ${gioVN(d.ketQua.at)}</span>${d.ketQua.gc?' – '+esc(d.ketQua.gc):''}`:''}</div>`:''}
      ${(d.theoDoi||[]).length?`<label>Người theo dõi</label><div>${d.theoDoi.map(u=>esc(U(u).name)).join(', ')}</div>`:''}
      ${d.traLai&&d.status==='tralai'?`<label>Lý do trả lại</label><div><b>${esc(U(d.traLai.u).name)}:</b> ${esc(d.traLai.ly)}</div>`:''}
    </div>
    <h3>Người duyệt</h3>${ky||'<div>Không cần duyệt.</div>'}
    ${['xong','tuchoi','huy'].includes(d.status)||d.status==='duyet'?`<div class="kiem" style="margin-top:10px">🔒 Đề xuất ${TT_DX[d.status][0].toLowerCase()} – không sửa được.</div>`:''}
    ${nut.length?`<div class="nhom-nut" style="margin:12px 0">${nut.join('')}</div>`:''}
    <h3>Nhật ký</h3>${(d.log||[]).slice().reverse().map(x=>`<div class="nhat-ky">${gioVN(x.at)} · <b>${esc(U(x.u).name)}</b>: ${esc(x.t)}</div>`).join('')}</div>`); }
function lamMoiDX(id){ luu(); ve(); if($('#hop')) moDX(id); }
function dongYDX(id){ const d=DXr(id), b=d&&buocDX(d); if(!b||b.u!==S.me){ toast('Chưa tới lượt bạn duyệt'); return; }
  hopNho(`<div class="hoi-noi"><b>✔ Đồng ý đề xuất “${esc(d.tieuDe)}”</b></div><textarea id="dx-yk" class="o-lon" rows="2" style="width:100%" placeholder="Ý kiến (không bắt buộc)"></textarea>
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut" onclick="dongHopNho()">Huỷ</button><button class="nut xanh" onclick="xongDongYDX('${id}')">✔ Đồng ý</button></div>`); }
/* bản 96 (UAT anh Vũ): đề xuất có file PDF ⇒ mỗi cấp bấm Đồng ý là ĐÓNG CHỮ KÝ nối tiếp vào bản PDF đã ký mới nhất (dùng chung moKyChung như đề nghị thanh toán).
   Không có PDF (chỉ Word / Excel / ảnh, hoặc nhập trên biểu mẫu) ⇒ ghi nhận đồng ý trên app như cũ. Gửi lại sau trả lại ⇒ ký lại từ đầu. */
const pdfKyDX = d => d.tepKy || (d.files||[]).find(f=>f.kho&&laPdf(f)) || (d.files||[]).find(f=>laPdf(f));
function xongDongYDX(id){ const d=DXr(id), b=d&&buocDX(d); if(!b||b.u!==S.me) return; const yk=($('#dx-yk')?.value||'').trim().slice(0,300); dongHopNho();
  if(pdfKyDX(d)) kyPdfDX(id,yk); else chotDongYDX(id,yk,null); }
async function kyPdfDX(id,yk){ const d=DXr(id); let p=pdfKyDX(d);
  try{ p=await damBaoPdf(p,[LDX(d.loai).ten, 'Số: '+(d.so||'……'), 'Người đề xuất: '+U(d.nguoiTao).name+' – '+tenNgan(O(d.org)), 'Nội dung: '+(d.tieuDe||'')]); }
  catch(e){ toast('Không mở được file PDF: '+e.message); return; }
  moKyChung({key:'dx:'+id, vb:{trich:d.tieuDe,dienGiai:d.noiDung}, canPdf:true, mau:MAU_CHO_PDF, nut:'Ký & đồng ý', pdfKho:p.kho, pdfTen:p.ten, xong:dat=>chotDongYDX(id,yk,dat)}); }
/* bản 109 (anh: "người gửi đề xuất chưa cho gán chữ ký vào file đề nghị up lên"): bấm Gửi duyệt mà có file PDF ⇒ mở màn ký cho người đề xuất,
   ký xong mới gửi; file đã có chữ ký sẵn ⇒ "Gửi không ký". Đóng màn ký ⇒ đề xuất nằm ở nháp, bấm Gửi duyệt lại. */
const pdfDauDX = d => (d.files||[]).find(f=>f.kho&&laPdf(f)) || (d.files||[]).find(f=>laPdf(f));
async function kyGuiDX(id){ const d=DXr(id); if(!d||d.nguoiTao!==S.me||!['nhap','tralai'].includes(d.status)) return; let p=pdfDauDX(d);
  try{ p=await damBaoPdf(p,[LDX(d.loai).ten, 'Số: '+(d.so||'……'), 'Người đề xuất: '+U(d.nguoiTao).name+' – '+tenNgan(O(d.org)), 'Nội dung: '+(d.tieuDe||'')]); }
  catch(e){ toast('Không mở được file PDF để ký: '+e.message+' – đề xuất đã lưu nháp'); moDX(id); return; }
  toast('Ký vào file đề xuất rồi bấm “Ký & gửi duyệt” – file đã ký sẵn thì bấm “Gửi không ký”');
  moKyChung({key:'dxg:'+id, vb:{trich:d.tieuDe,dienGiai:d.noiDung}, canPdf:true, mau:MAU_CHO_PDF, nut:'Ký & gửi duyệt', pdfKho:p.kho, pdfTen:p.ten,
    thanh:()=>`<button class="nut" onclick="dongKy();guiKhongKyDX('${id}')" title="File đã có chữ ký của bạn – gửi luôn">📨 Gửi không ký</button>`,
    xong:dat=>chotGuiDX(id,dat)}); }
function chotGuiDX(id,dat){ const d=DXr(id); if(!d||d.nguoiTao!==S.me||!['nhap','tralai'].includes(d.status)) return; guiDX(d,dat); luu(); ve(); moDX(id); }
function guiKhongKyDX(id){ chotGuiDX(id,null); }
function chotDongYDX(id,yk,dat){ const d=DXr(id), b=d&&buocDX(d); if(!b||b.u!==S.me) return;
  Object.assign(b,{kq:'dy',yk,at:bayGio()}); if(dat){ b.ky={at:dat.at, pdf:!!dat.tep, tep:dat.tep||null}; if(dat.tep) d.tepKy=dat.tep; }
  ghiDX(d,'Đồng ý'+(yk?': '+yk:'')+(dat&&dat.tep?' – đã ký trên '+dat.tep.ten:'')); d.buoc++;
  if(d.buoc>=d.duyet.length) xongDuyetDX(d);
  else { const k=d.duyet[d.buoc]; baoTin([k.u],'dx',`Đề xuất “${d.tieuDe}” của ${U(d.nguoiTao).name} chờ bạn duyệt`,{k:'dx',id}); baoTin([d.nguoiTao],'dx',`${U(S.me).name} đồng ý đề xuất “${d.tieuDe}” – chuyển ${U(k.u).name}`,{k:'dx',id}); }
  toast('Đã đồng ý'); lamMoiDX(id); }
function traLaiDX(id){ const d=DXr(id), b=d&&buocDX(d); if(!b||b.u!==S.me) return;
  hoiLyDo('Cần bổ sung / sửa gì?', ly=>{ Object.assign(b,{kq:'tl',yk:ly,at:bayGio()}); d.status='tralai'; d.traLai={u:S.me,ly,at:bayGio()}; ghiDX(d,'Trả lại: '+ly);
    baoTin([d.nguoiTao],'dx',`${U(S.me).name} trả lại đề xuất “${d.tieuDe}”: ${ly}`,{k:'dx',id}); toast('Đã trả lại người đề xuất'); lamMoiDX(id); }); }
function khongDYDX(id){ const d=DXr(id), b=d&&buocDX(d); if(!b||b.u!==S.me) return;
  hoiLyDo('Lý do không đồng ý?', ly=>{ Object.assign(b,{kq:'kdy',yk:ly,at:bayGio()}); d.status='tuchoi'; ghiDX(d,'Không đồng ý: '+ly);
    baoTin([d.nguoiTao,...(d.theoDoi||[])],'dx',`✗ ${U(S.me).name} không đồng ý đề xuất “${d.tieuDe}”: ${ly}`,{k:'dx',id}); toast('Đã ghi không đồng ý'); lamMoiDX(id); }); }
function xongThucHienDX(id){ const d=DXr(id); if(!d||d.status!=='duyet') return;
  hopNho(`<div class="hoi-noi"><b>✔ Đã thực hiện xong “${esc(d.tieuDe)}”</b></div><textarea id="dx-gc" class="o-lon" rows="2" style="width:100%" placeholder="Kết quả (không bắt buộc) – VD: đã mua đủ, giao Phòng KD ngày 10/12"></textarea>
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut" onclick="dongHopNho()">Huỷ</button><button class="nut xanh" onclick="xongTH2DX('${id}')">✔ Xác nhận</button></div>`); }
function xongTH2DX(id){ const d=DXr(id); if(!d||d.status!=='duyet') return; const gc=($('#dx-gc')?.value||'').trim().slice(0,300); dongHopNho();
  d.status='xong'; d.ketQua={u:S.me,at:bayGio(),gc}; ghiDX(d,'Đã thực hiện xong'+(gc?': '+gc:''));
  baoTin([d.nguoiTao,...(d.theoDoi||[])],'dx',`✅ ${U(S.me).name} đã thực hiện xong đề xuất “${d.tieuDe}”${gc?': '+gc:''}`,{k:'dx',id}); toast('Đã hoàn tất'); lamMoiDX(id); }
function guiNhapDX(id){ const d=DXr(id); if(!d||d.nguoiTao!==S.me) return; dongHop(); moLapDX(null,id); setTimeout(()=>luuDX(true),30); }
function xoaNhapDX(id){ hoi('Xoá bản nháp này?',()=>{ const tr=boThungRac('dx',S.dx.find(d=>d.id===id)); S.dx=S.dx.filter(d=>d.id!==id); luu(); dongHop(); ve(); toastHoanTac('Đã xoá bản nháp',tr); }); }
function nhacDX(id){ const d=DXr(id), b=buocDX(d); if(!b) return; baoTin([b.u],'dx',`${U(S.me).name} nhắc duyệt đề xuất “${d.tieuDe}”`,{k:'dx',id}); ghiDX(d,'Nhắc '+U(b.u).name); toast('Đã nhắc '+U(b.u).name); lamMoiDX(id); }
function huyDX(id){ const d=DXr(id); if(!d||d.nguoiTao!==S.me) return;
  hoiLyDo('Lý do huỷ đề xuất?', ly=>{ const b=buocDX(d); d.status='huy'; ghiDX(d,'Huỷ: '+ly); if(b) baoTin([b.u],'dx',`${U(S.me).name} đã huỷ đề xuất “${d.tieuDe}”`,{k:'dx',id}); lamMoiDX(id); }); }

/* ---------- 4) TRANG ---------- */
function dongDX(d){ const l=LDX(d.loai), b=buocDX(d), tong=(l.truong.some(t=>t.kieu==='bang')?tongBangDX(d.bang):0)||(+(Object.entries(d.f||{}).find(([k])=>(l.truong.find(t=>t.k===k)||{}).kieu==='tien')||[])[1]||0);
  return `<div class="dong-viec" onclick="moDX('${d.id}')"><span class="cv-ic">${l.ic}</span>
    <div class="ten"><div class="t">${esc(d.tieuDe)}</div><div class="phu"><b>${esc(d.so||'Nháp')}</b> · ${esc(l.ten)} · ${esc(U(d.nguoiTao).name)} · ${esc(tenNgan(O(d.org)))} ${nhanTTDX(d)}${b?` chờ <b>${esc(U(b.u).name)}</b>`:''}${d.status==='duyet'&&d.xuLy?` chờ <b>${esc(U(d.xuLy).name)}</b> thực hiện`:''}${d.status==='trinh'&&d.han&&d.han<homNay()?' <b class="chu-do">quá hạn duyệt</b>':''}</div></div>
    ${tong?`<div class="tt-tien">${tien(tong)}</div>`:''}</div>`; }
function trangDeXuat(){ S.dx=S.dx||[]; const vc=viecDX(), cho=new Set(vc.map(x=>x.d.id)), tat=S.dx.filter(d=>thayDX(d));
  if(!UI.dxLoc) UI.dxLoc=vc.length?'cho':'cuatoi';
  const LOC={cho:['Cần tôi xử lý',d=>cho.has(d.id)], cuatoi:['Của tôi',d=>d.nguoiTao===S.me], dangduyet:['Đang duyệt',d=>d.status==='trinh'], chothuchien:['Chờ thực hiện',d=>d.status==='duyet'], xong:['Hoàn tất',d=>d.status==='xong'], tuchoi:['Không duyệt / huỷ',d=>['tuchoi','huy'].includes(d.status)], tatca:['Tất cả',d=>d.status!=='nhap'||d.nguoiTao===S.me]};
  const ds=tat.filter(LOC[UI.dxLoc][1]).filter(d=>!UI.dxLoai||d.loai===UI.dxLoai).filter(d=>khopTim([d.tieuDe,d.so,d.noiDung,LDX(d.loai).ten,U(d.nguoiTao).name,tenNgan(O(d.org))].join(' '),UI.dxTim||'')).sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||''));
  const cuaToi=tat.filter(d=>d.nguoiTao===S.me), dangCho=cuaToi.filter(d=>d.status==='trinh'), daDuyet=cuaToi.filter(d=>['duyet','xong'].includes(d.status)), traLai=cuaToi.filter(d=>['tralai','tuchoi'].includes(d.status));
  const loaiCo=[...new Set(tat.map(d=>d.loai))].map(LDX);
  /* bản 96 (UAT anh Vũ): đơn xin nghỉ phép tạo từ trang này cũng hiện trong danh sách – bấm mở đơn (dữ liệu vẫn ở S.nghi, lịch vẫn thấy) */
  const LOC_NG={cho:n=>n.tt==='cho'&&n.duyet===S.me, cuatoi:n=>n.u===S.me, dangduyet:n=>n.tt==='cho', chothuchien:()=>false, xong:n=>n.tt==='duyet', tuchoi:n=>['tuchoi','huy'].includes(n.tt), tatca:()=>true};
  const ngXem=(typeof xemDuocNghi==='function'?(S.nghi||[]).filter(xemDuocNghi):[]);
  if(ngXem.length) loaiCo.push({id:'@nghi', ic:'🌴', ten:'Đơn xin nghỉ phép'});
  const ngDs=(!UI.dxLoai||UI.dxLoai==='@nghi')?ngXem.filter(LOC_NG[UI.dxLoc]).filter(n=>khopTim([tenNghi(n),'nghỉ phép',U(n.u).name,n.lyDo].join(' '),UI.dxTim||'')):[];
  const dsTron=[...ds.filter(()=>UI.dxLoai!=='@nghi').map(d=>({k:d.capNhat||'',h:()=>dongDX(d)})), ...ngDs.map(n=>({k:(n.log&&n.log.length?n.log[n.log.length-1].at:n.at)||'',h:()=>dongNghiDX(n)}))].sort((a,b)=>b.k.localeCompare(a.k));
  const demLoc=k=>tat.filter(LOC[k][1]).length+ngXem.filter(LOC_NG[k]).length;
  return `<div class="hang" style="margin-bottom:10px;flex-wrap:wrap;gap:10px"><div>Mọi loại đề xuất – đề nghị tạo ở <b>một chỗ</b>: chọn loại là ra đúng biểu mẫu.</div>
      <button class="nut chinh to" style="margin-left:auto" onclick="moTaoDX()">＋ Tạo đề xuất</button></div>
    ${bangNhap(S.dx.filter(d=>d.status==='nhap'&&d.nguoiTao===S.me),"moLapDX(null,","UI.dxLoc='cuatoi';ve()",'đề xuất')}
    <div class="dx-nhanh">${[...LK_DX.slice(0,1),...loaiDXds().filter(l=>!l.tat).slice(0,5),LK_DX[3]].map(l=>`<button class="nut" onclick="chonLoaiDX('${l.id}')">${l.ic} ${esc(l.ten)}</button>`).join('')}<button class="nut" onclick="moTaoDX()">☰ Tất cả loại…</button></div>
    <div class="luoi luoi-4" style="margin:12px 0">
      <div class="the o-so tim" onclick="UI.dxLoc='cho';ve()"><span class="ten">Chờ tôi xử lý</span><span class="so-lon">${vc.length}</span><span class="mo-ta">Duyệt · thực hiện · bổ sung</span></div>
      <div class="the o-so xanh" onclick="UI.dxLoc='cuatoi';ve()"><span class="ten">Của tôi – đang chờ duyệt</span><span class="so-lon">${dangCho.length}</span><span class="mo-ta">${cuaToi.length} đề xuất đã tạo</span></div>
      <div class="the o-so xanh" onclick="UI.dxLoc='cuatoi';ve()"><span class="ten">Của tôi – đã duyệt</span><span class="so-lon">${daDuyet.length}</span><span class="mo-ta">gồm chờ thực hiện</span></div>
      <div class="the o-so ${traLai.length?'do':'cam'}" onclick="UI.dxLoc='cuatoi';ve()"><span class="ten">Bị trả lại / không duyệt</span><span class="so-lon">${traLai.length}</span><span class="mo-ta">Mở để xem lý do</span></div></div>
    <div class="hang hang-loc" style="margin:10px 0 6px">${Object.entries(LOC).map(([k,[t]])=>`<button class="nut nho ${UI.dxLoc===k?'chinh':''}" onclick="UI.dxLoc='${k}';ve()">${t} (${demLoc(k)})</button>`).join('')}</div>
    <div class="hang" style="margin-bottom:8px;gap:8px;flex-wrap:wrap"><select class="o-nhap" style="max-width:320px;flex:1 1 180px" onchange="UI.dxLoai=this.value;ve()"><option value="">Mọi loại đề xuất</option>${loaiCo.map(l=>`<option value="${l.id}" ${UI.dxLoai===l.id?'selected':''}>${l.ic} ${esc(l.ten)}</option>`).join('')}</select>
      <input placeholder="Tìm tên, số, người đề xuất…" value="${esc(UI.dxTim||'')}" data-tim oninput="UI.dxTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" style="border:1px solid var(--vien);border-radius:6px;padding:6px 8px;min-width:0;flex:1 1 180px;max-width:320px;margin-left:auto"></div>
    <div>${dsTron.map(x=>x.h()).join('')||`<div class="the">${UI.dxLoc==='cho'?'Không có đề xuất nào chờ bạn. 👍':'Chưa có đề xuất nào.'} Bấm <b>＋ Tạo đề xuất</b> để tạo mới.</div>`}</div>
    <div class="ghi-chu" style="margin-top:10px">Đề nghị thanh toán / tạm ứng / hoàn ứng và tờ trình có quy trình ký riêng – xem ở tab <a href="#thanhtoan">💰 Thanh toán – tạm ứng</a> và <a href="#totrinh">📑 Tờ trình</a>. Đơn xin nghỉ phép hiện cả ở đây và trong <a href="#lich">📅 Lịch của tôi</a>.</div>`; }
function dongNghiDX(n){ const cho=n.tt==='cho'&&n.duyet;
  return `<div class="dong-viec" onclick="moNghi('${n.id}')"><span class="cv-ic">🌴</span>
    <div class="ten"><div class="t">Đơn xin nghỉ phép – ${esc(tenNghi(n))} · ${esc(khoangNghi(n))}</div><div class="phu"><b>${soNgayNghi(n).toString().replace('.',',')} ngày</b> · ${esc(U(n.u).name)} · ${esc(tenNgan(O(U(n.u).org)))} ${nhanTTNghi(n)}${cho?` chờ <b>${esc(U(n.duyet).name)}</b>`:''}</div></div></div>`; }

/* ---------- 5) QUẢN TRỊ: LOẠI ĐỀ XUẤT ---------- */
const sauLoaiDX = () => { if(!S.loaiDX) S.loaiDX=JSON.parse(JSON.stringify(LOAI_DX_GOC)); return S.loaiDX; };
const quanLyLoaiDX = () => laQuanTri(toi()) || coQuyen(toi(),'taiKhoan');
function trangLoaiDX(){ const qt=quanLyLoaiDX(), ds=loaiDXds();
  return `<div class="the"><div class="dau-the"><h2>📝 Loại đề xuất</h2><div class="phai">${qt?`<button class="nut chinh" onclick="moSuaLoaiDX()">＋ Thêm loại</button>`:''}</div></div>
    <div class="ghi-chu" style="margin-bottom:8px">Mỗi loại có <b>trường riêng</b>, <b>người duyệt mặc định</b> (theo vai – tự tìm đúng người theo phòng / đơn vị của người đề xuất; đơn vị không có phòng HC-NS thì giám đốc đơn vị duyệt thay, vai khác không có thì bỏ qua bước) và <b>người thực hiện</b> sau khi duyệt. Luồng cố định theo vị trí – người đề xuất không tự đổi được, chỉ thêm người theo dõi.${qt?'':' <b>Chỉ quản trị sửa được.</b>'}</div>
    ${NHOM_DX.concat([...new Set(ds.map(l=>l.nhom))].filter(n=>!NHOM_DX.includes(n))).map(n=>{ const a=ds.filter(l=>l.nhom===n), b=LK_DX.filter(l=>l.nhom===n); return a.length||b.length?`<div class="nhom-viec">${esc(n)}</div>
      ${b.map(l=>`<div class="dong-viec"><span>${l.ic}</span><div class="ten"><div class="t">${esc(l.ten)}</div><div class="phu">Phân hệ riêng – quy trình ký cố định</div></div></div>`).join('')}
      ${a.map(l=>`<div class="dong-viec" ${qt?`onclick="moSuaLoaiDX('${l.id}')"`:''}><span>${l.ic}</span><div class="ten"><div class="t">${esc(l.ten)} ${l.tat?'<span class="nhan trang">đang tắt</span>':''}</div><div class="phu">${l.truong.length} trường · duyệt: ${(l.luong||[]).map(v=>VAI_DX[v]).join(' › ')||'không cần'}${l.xuLy?' · thực hiện: '+VAI_DX[l.xuLy]:''}</div></div>${qt?'<button class="nut nho">Sửa</button>':''}</div>`).join('')}`:''; }).join('')}</div>`; }
let LDF=null;
function moSuaLoaiDX(id){ if(!quanLyLoaiDX()) return; const cu=id?loaiDXds().find(l=>l.id===id):null;
  LDF=cu?JSON.parse(JSON.stringify(cu)):{id:null,ic:'📝',ten:'',nhom:'Hành chính',moTa:'',truong:[],luong:['tp','gd'],xuLy:'',tat:false}; veSuaLoaiDX(); }
function docSuaLoaiDX(){ if(!$('#ld-ten')) return; LDF.ten=$('#ld-ten').value; LDF.ic=$('#ld-ic').value||'📝'; LDF.nhom=$('#ld-nhom').value.trim()||'Trình duyệt – khác'; LDF.moTa=$('#ld-mt').value; LDF.xuLy=$('#ld-xl').value; LDF.tat=!$('#ld-bat').checked;
  document.querySelectorAll('#ld-truong [data-i]').forEach(r=>{ const t=LDF.truong[+r.dataset.i], g=c=>r.querySelector('[data-c="'+c+'"]'); t.ten=g('ten').value; t.kieu=g('kieu').value; t.bb=g('bb').checked; if(t.kieu==='chon') t.ds=(g('ds')?.value||'').split(',').map(s=>s.trim()).filter(Boolean); else delete t.ds; }); }
function veSuaLoaiDX(){ const L=LDF;
  moHop(`<div class="dau"><h2 style="margin:0">${L.id?'Sửa':'Thêm'} loại đề xuất</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕ Đóng</button></div><div class="than">
    <div class="luoi luoi-2" style="gap:10px"><div><label class="nhan-o">Tên loại <b class="chu-do">*</b></label><input id="ld-ten" class="o-nhap" value="${esc(L.ten)}" placeholder="VD: Đề nghị cấp đồng phục"></div>
      <div class="hang" style="gap:8px;flex-wrap:nowrap;align-items:flex-end"><div style="width:80px"><label class="nhan-o">Biểu tượng</label><input id="ld-ic" class="o-nhap" value="${esc(L.ic)}" maxlength="4"></div>
        <div style="flex:1"><label class="nhan-o">Nhóm</label><input id="ld-nhom" class="o-nhap" list="ld-nhom-ds" value="${esc(L.nhom)}"><datalist id="ld-nhom-ds">${NHOM_DX.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div></div></div>
    <label class="nhan-o">Mô tả ngắn (hiện khi chọn loại)</label><input id="ld-mt" class="o-nhap" value="${esc(L.moTa||'')}">
    <label class="nhan-o">File mẫu Word của đơn vị <span style="font-weight:400">– không bắt buộc; không có thì app tự tạo mẫu từ các trường bên dưới</span></label>
    <div class="hang">${L.mau&&L.mau.ten?`<span class="nhan den">📄 ${esc(L.mau.ten)} <a onclick="docSuaLoaiDX();delete LDF.mau;veSuaLoaiDX()">✕</a></span>`:''}<label class="nut">📎 ${L.mau&&L.mau.ten?'Đổi':'Tải'} file mẫu<input type="file" accept=".doc,.docx,.xls,.xlsx,.pdf" class="an" onchange="docSuaLoaiDX();if(this.files[0])LDF.mau=ganTep(this.files[0]);veSuaLoaiDX()"></label></div>
    <label class="nhan-o">Các trường cần nhập <span style="font-weight:400">– ngoài Tên đề xuất, ghi chú, tệp đính kèm có sẵn</span></label>
    <div id="ld-truong">${L.truong.map((t,i)=>`<div class="ld-dong" data-i="${i}"><input data-c="ten" class="o-nhap" value="${esc(t.ten)}" placeholder="Tên trường"><select data-c="kieu" class="o-nhap" onchange="docSuaLoaiDX();veSuaLoaiDX()">${Object.entries(KIEU_DX).map(([k,v])=>`<option value="${k}" ${t.kieu===k?'selected':''}>${v}</option>`).join('')}</select>
      <label class="ld-bb"><input type="checkbox" data-c="bb" ${t.bb?'checked':''}> Bắt buộc</label>${t.kieu==='chon'?`<input data-c="ds" class="o-nhap ld-ds" value="${esc((t.ds||[]).join(', '))}" placeholder="Các lựa chọn, cách nhau dấu phẩy">`:''}
      <button class="nut nho" onclick="docSuaLoaiDX();LDF.truong.splice(${i},1);veSuaLoaiDX()">✕</button></div>`).join('')||'<div>Chưa có trường riêng – chỉ nhập nội dung.</div>'}</div>
    <button class="nut nho" style="margin-top:6px" onclick="docSuaLoaiDX();LDF.truong.push({k:'f'+Date.now().toString(36),ten:'',kieu:'text',bb:false});veSuaLoaiDX()">＋ Thêm trường</button>
    <label class="nhan-o">Người duyệt mặc định (theo thứ tự)</label>
    <div class="hang">${L.luong.map((v,i)=>`<span class="nhan den">${i+1}. ${esc(VAI_DX[v])} <a onclick="docSuaLoaiDX();LDF.luong.splice(${i},1);veSuaLoaiDX()">✕</a></span>`).join('')||'<span>Không cần duyệt (gửi thẳng người thực hiện)</span>'}</div>
    <div class="hang" style="flex-wrap:nowrap;margin-top:4px"><select id="ld-them" class="o-nhap"><option value="">— thêm bước duyệt —</option>${Object.entries(VAI_DX).filter(([k])=>!L.luong.includes(k)).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="nut" onclick="const v=$('#ld-them').value;if(!v)return;docSuaLoaiDX();LDF.luong.push(v);veSuaLoaiDX()">＋ Thêm</button></div>
    <label class="nhan-o">Người thực hiện sau khi duyệt</label><select id="ld-xl" class="o-nhap"><option value="">Không cần – duyệt xong là hoàn tất</option>${Object.entries(VAI_DX).map(([k,v])=>`<option value="${k}" ${L.xuLy===k?'selected':''}>${v}</option>`).join('')}</select>
    <label class="hang" style="margin-top:10px;gap:6px"><input type="checkbox" id="ld-bat" ${L.tat?'':'checked'}> Đang dùng (bỏ chọn để ẩn khỏi danh sách tạo mới – đề xuất cũ vẫn giữ)</label></div>
    <div class="chan">${L.id&&!(S.dx||[]).some(d=>d.loai===L.id)?`<button class="nut do-chu to" onclick="xoaLoaiDX('${L.id}')">🗑️ Xoá loại</button>`:''}<button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuLoaiDX()">💾 Lưu</button></div>`); }
function luuLoaiDX(){ docSuaLoaiDX(); const L=LDF; L.ten=(L.ten||'').trim().slice(0,80); if(!L.ten){ toast('Nhập tên loại'); $('#ld-ten')?.focus(); return; }
  L.truong=L.truong.filter(t=>(t.ten||'').trim()).map(t=>({...t,ten:t.ten.trim().slice(0,80)}));
  const bad=L.truong.find(t=>t.kieu==='chon'&&!(t.ds||[]).length); if(bad){ toast('Trường “'+bad.ten+'” cần các lựa chọn'); return; }
  const ds=sauLoaiDX(); if(L.id){ const i=ds.findIndex(x=>x.id===L.id); if(i>=0) ds[i]=L; } else { L.id='l'+Date.now().toString(36); ds.push(L); }
  luu(); dongHop(); ve(); toast('Đã lưu loại “'+L.ten+'”'); }
function xoaLoaiDX(id){ hoi('Xoá loại đề xuất này?',()=>{ const tr=boThungRac('loaidx',sauLoaiDX().find(l=>l.id===id)); S.loaiDX=sauLoaiDX().filter(l=>l.id!==id); ghiNK('Xoá loại đề xuất'); luu(); dongHop(); ve(); toastHoanTac('Đã xoá loại đề xuất',tr); }); }

/* ---------- 6) DI TRÚ (cờ S.dxV): 2 đề xuất mẫu ---------- */
function diTruDX(){ S.dx=S.dx||[]; if(S.dx.length) return; const ng=n=>congNgay(homNay(),n), t=bayGio();
  const tao=(o)=>{ if(!U(o.nguoiTao)||!O(o.org)) return; const d=Object.assign({f:{},bang:[],noiDung:'',files:[],han:'',lienKet:'',theoDoi:[],ketQua:null,log:[],taoLuc:t,capNhat:t},o);
    d.so=`${soMoi(d.dv,'dx')}/ĐX-${d.dv}`; d.duyet=luongMacDinhDX(d); d.xuLy=xuLyMacDinhDX(d); d.buoc=0; d.status='trinh'; d.log.push({u:d.nguoiTao,t:'Gửi duyệt',at:t}); if(d.duyet.length) S.dx.push(d); };
  tao({id:'dx1',loai:'vpp',dv:'XNTL',org:'XNTL-KD',nguoiTao:'u8',tieuDe:'Mua văn phòng phẩm tháng 12/2026 – Phòng KH-KD',han:ng(3),bang:[{ten:'Giấy A4 Double A 70gsm',dvt:'ram',sl:20,gia:78000},{ten:'Mực in HP 107A',dvt:'hộp',sl:2,gia:650000},{ten:'Bút bi Thiên Long TL-027',dvt:'hộp',sl:3,gia:55000}]});
  tao({id:'dx2',loai:'suachua',dv:'XNTL',org:'XNTL-PX',nguoiTao:'u10',tieuDe:'Sửa điều hoà phòng điều độ Phân xưởng Tinh chế',han:ng(1),f:{f1:'Điều hoà Daikin 18.000 BTU',f2:'Phòng điều độ – Phân xưởng Tinh chế',f3:'Gấp – ảnh hưởng công việc',f4:'Chảy nước, không lạnh từ 05/12'}}); }
