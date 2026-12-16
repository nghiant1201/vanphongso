/* Tài khoản & phân quyền: người dùng · sơ đồ tổ chức · vai trò × quyền · nhật ký quản trị.
   Quyền của một người = hợp quyền các vai trò được gán (coQuyen trong app.js) + quyền theo vị trí (trưởng đơn vị, BGĐ…). */
const QUYEN = [
  ['xemTatCa','Xem & điều hành toàn hệ thống','Thấy việc, công văn, KPI mọi đơn vị; khoá thẻ KPI, sửa từ điển và tham số KPI'],
  ['taiKhoan','Quản lý tài khoản toàn hệ thống','Tạo / sửa / khoá tài khoản mọi đơn vị, gán mọi vai trò, sửa bảng quyền này'],
  ['taiKhoanDV','Quản lý tài khoản trong đơn vị mình','Tạo / sửa / khoá tài khoản thuộc đơn vị mình; chỉ gán vai trò được phép ở cấp đơn vị'],
  ['toChuc','Sửa sơ đồ tổ chức','Thêm, đổi tên, chuyển, gộp, xoá đơn vị / phòng; chọn trưởng (quản trị đơn vị chỉ sửa bên trong đơn vị mình)'],
  ['saoLuu','Sao lưu, khôi phục, cập nhật','Trang Quản trị hệ thống'],
  ['cvVanThu','Văn thư','Vào sổ công văn đến, đánh dấu đã gửi công văn đi, xem mọi công văn'],
  ['kpiBan','Ban KPI – rà soát','Giữ bước “Ban KS KPI rà soát” khi chấm KPI kỳ'],
  ['kpiChuDL','Chủ dữ liệu KPI','Giữ bước “Chủ dữ liệu xác nhận” số liệu thực hiện'],
  ['kpiPheDuyet','Phê duyệt KPI','Giữ bước “Ban TGĐ phê duyệt & công bố”'],
  ['bangTin','Đăng bảng tin Tổng công ty','Đăng tin cho TẤT CẢ hoặc chọn từng đơn vị; ghim, gỡ mọi tin trên Bảng tin nội bộ'],
  ['bangTinDV','Đăng bảng tin đơn vị mình','Đăng tin chỉ người trong đơn vị mình thấy (gán ở cấp đơn vị)'],
  ['nhomTatCa','Mời mọi người vào nhóm chat','Thêm người ở mọi đơn vị vào nhóm chat (ngoài quyền theo vị trí)'],
  ['kenhTatCa','Vào mọi kênh chat đơn vị','Xem, nhắn trong kênh chat của mọi đơn vị, phòng (trừ kênh đã khoá); không mở việc, công văn, KPI – dành cho thư ký'],   /* bản 227 */
  ['cauHinhVB','Cấu hình luồng văn bản','Bật / thêm loại văn bản, sửa luồng duyệt văn bản, tờ trình, đề xuất của ĐƠN VỊ MÌNH (gán ở Cơ quan Công ty: sửa thêm mẫu chung, xem mọi đơn vị)'],
  ['dnttKeToan','Kế toán thanh toán','Kiểm tra chứng từ đề nghị thanh toán của đơn vị mình, đánh dấu Đã chi / quyết toán tạm ứng'],
];
/* bản 49: nhóm quyền theo nghiệp vụ (màn Vai trò) + quyền rộng cần cân nhắc khi bật */
const NHOM_QUYEN = [['🖥️ Hệ thống & tài khoản',['xemTatCa','taiKhoan','taiKhoanDV','toChuc','saoLuu']],['📄 Văn bản',['cvVanThu','cauHinhVB']],['💰 Đề nghị thanh toán',['dnttKeToan']],
  ['🎯 KPI',['kpiBan','kpiChuDL','kpiPheDuyet']],['📢 Bảng tin & chat',['bangTin','bangTinDV','nhomTatCa']]];
const Q_RONG = ['xemTatCa','taiKhoan','toChuc','saoLuu'];
const tenQuyen = k => (QUYEN.find(q=>q[0]===k)||[,k])[1];
const CAP = {tgd:'Tổng Giám đốc', gd:'Giám đốc / Phó TGĐ', tp:'Trưởng phòng / quản lý', nv:'Nhân viên'};
/* bản 62: Cấp tự suy từ chức danh — tránh Phó TGĐ mà để Cấp "Nhân viên" (mất quyền Ban Giám đốc) */
const HANG_CAP = {nv:0, tp:1, gd:2, tgd:3};
function capTheoCD(t){ t=(t||'').toLowerCase().trim(); const hd=/hđqt|hội đồng quản trị/.test(t);
  if(/^tổng giám đốc/.test(t)) return 'tgd';
  if(/^(phó tổng giám đốc|phó tgđ|giám đốc|phó giám đốc)/.test(t)||(/^(phó )?chủ tịch/.test(t)&&hd)) return 'gd';
  if(/^(trưởng |phó trưởng|phó phòng|kế toán trưởng|quản đốc|phó quản đốc)/.test(t)) return 'tp';
  return null; }
const capThap = u => { const c=capTheoCD(u.title); return c && HANG_CAP[c]>HANG_CAP[u.role||'nv'] ? c : null; };
function goiYCap(v){ const c=capTheoCD(v), s=$('#tk-cap'), g=$('#tk-cap-goi'); if(!c||!s) return; if(s.value!==c){ s.value=c; TK.role=c; if(g) g.textContent='(tự chọn theo chức danh – đổi được)'; } }
function suaCapLoat(){ const ds=S.users.filter(u=>u.trangThai!=='khoa'&&capThap(u)&&suaDuocNguoi(u)); if(!ds.length) return;
  hoi(`Nâng Cấp cho ${ds.length} tài khoản theo đúng chức danh?\n`+ds.map(u=>`• ${u.name} – ${u.title}: ${CAP[u.role||'nv']} → ${CAP[capThap(u)]}`).join('\n'),()=>{
    ds.forEach(u=>{ const c=capThap(u); ghiNK(`Đổi Cấp ${u.name}: ${CAP[u.role||'nv']} → ${CAP[c]} (theo chức danh)`); u.role=c; }); luu(); ve(); toast('Đã cập nhật Cấp '+ds.length+' tài khoản'); }); }
const LOAI_DV = ['Ngành','Khối','Đơn vị','Phòng'];
const IC_DV = {'Hội đồng quản trị':'⚖️','Công ty mẹ':'🏛️','Ngành':'🗂️','Khối':'🏢','Đơn vị':'🏭','Phòng':'👥'};
const VT = id => (S.vaiTro||[]).find(v=>v.id===id);
const chuan = t => (typeof boDau2==='function'?boDau2:x=>x)(String(t||'')).toLowerCase().replace(/\s+/g,' ').trim();
function boDau2(t){ return t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D'); }
function ghiNK(t){ S.nkQT=S.nkQT||[]; S.nkQT.unshift({at:new Date().toISOString(),u:S.me,t}); S.nkQT.length=Math.min(S.nkQT.length,300); }
function donViCua(u){ u=typeof u==='string'?U(u):u; let o=O(u.org); while(o && !['Đơn vị','Khối','Ngành','Công ty mẹ','Hội đồng quản trị'].includes(o.loai)) o=O(o.parent); return o||O('PT'); }
const laQTHT = (u=toi()) => coQuyen(u,'taiKhoan');
function phamViQT(u=toi()){ if(laQTHT(u)) return S.org.map(o=>o.id); if(coQuyen(u,'taiKhoanDV')||coQuyen(u,'toChuc')) return cayDuoi(donViCua(u).id); return []; }
const gocPhamVi = (u=toi()) => laQTHT(u) ? GOC_TC() : donViCua(u).id;
const quanLyDuocTK = (u=toi()) => coQuyen(u,'taiKhoan')||coQuyen(u,'taiKhoanDV');
const ganDuocVai = (v, me=toi()) => laQTHT(me) || (v.dv && coQuyen(me,'taiKhoanDV'));
function suaDuocNguoi(x, me=toi()){ if(!quanLyDuocTK(me) || !phamViQT(me).includes(x.org)) return false;
  if(laQTHT(me)) return true; if(O(gocPhamVi(me)).head===x.id) return false;   // lãnh đạo đơn vị: chỉ Quản trị hệ thống sửa
  return vaiCua(x).every(v=>v.dv); }   // quản trị đơn vị không sửa người đang giữ vai trò cấp hệ thống
const conQTHT = (bo) => S.users.filter(u=>u.id!==bo && coQuyen(u,'taiKhoan')).length;
function nhanVai(u){ return vaiCua(u).map(v=>`<span class="nhan lam">${esc(v.ten)}</span>`).join(' '); }
function quyenViTri(u){ const r=[], dau=donViDungDau(u.id);
  if(dau.length) r.push('Trưởng '+dau.map(o=>tenNgan(o)+(o.id!==u.org&&o.loai!=='Khối'?' (kiêm nhiệm)':'')).join(', ')+': giao & theo dõi việc cấp dưới, xử lý / duyệt phản hồi công văn của đơn vị, đánh giá KPI cấp dưới');
  const kp=kiemNhiem(u.id).filter(k=>k.vai==='pho'); if(kp.length) r.push('Kiêm phó: '+kp.map(k=>k.ten).join(', ')+' – vào kênh điều hành, được gán theo dõi việc của đơn vị');
  const pt=kiemNhiem(u.id).filter(k=>k.vai==='phutrach'); if(pt.length) r.push('Phụ trách: '+pt.map(k=>tenNgan(k.o)).join(', ')+' – quản lý cả nhánh như trưởng: xem / giao việc, đánh giá KPI trưởng đơn vị');
  if(u.role==='tgd'||(u.role==='gd'&&['Ngành','Công ty mẹ','Hội đồng quản trị'].includes((O(u.org)||{}).loai))) r.push('Ban Giám đốc Công ty: mời mọi người vào nhóm chat');
  else if(cayDuoi('CQ').includes(u.org)) r.push('Thuộc Cơ quan Công ty: mời người mọi đơn vị vào nhóm chat');
  return r; }
function danhSachDV(ids, chon, rong){ const goc=S.org.filter(o=>ids.includes(o.id)&&!ids.includes(o.parent));
  const ve=(o,d)=>`<option value="${o.id}" ${o.id===chon?'selected':''}>${'   '.repeat(d)}${esc(o.name)}${o.loai==='Phòng'&&d===0?' – '+esc(viTat(O(o.parent)||{})):''}</option>`+con(o.id).filter(c=>ids.includes(c.id)).map(c=>ve(c,d+1)).join('');
  return (rong?`<option value="">${rong}</option>`:'')+goc.map(o=>ve(o,0)).join(''); }

/* ---------- trang chính ---------- */
function trangTaiKhoan(){ const me=toi();
  if(!quanLyDuocTK(me)&&!coQuyen(me,'toChuc')) return `<div class="the" style="max-width:720px"><h2 style="margin-top:0">Bạn chưa có quyền quản trị tài khoản</h2>
    <div>Trang này dành cho <b>Quản trị hệ thống</b> (P.CNTT – toàn hệ thống) và <b>Quản trị đơn vị</b> (trong đơn vị mình).</div>
    <div style="margin-top:8px">Vai trò của bạn: ${nhanVai(me)||'<b>chưa gán vai trò nào</b>'}</div>
    <div class="ghi-chu" style="margin-top:10px">Bản mẫu: đổi sang vai <b>Võ Đức Thành</b> (quản trị hệ thống) hoặc <b>Mai Ngọc Trâm</b> (quản trị XN Thắng Lợi) để thử.</div></div>`;
  const tab=UI.tkTab||'nguoi', b=(k,ic,t)=>`<button class="${tab===k?'on':''}" onclick="UI.tkTab='${k}';ve()">${ic} ${t}</button>`;
  return `<div class="tab-lon" style="margin-bottom:10px">${b('nguoi','👤','Tài khoản')}${b('tochuc','🏢','Sơ đồ tổ chức')}${b('kiem','🔁','Kiêm nhiệm')}${b('thuky','🗂️','Thư ký lãnh đạo')}${b('kenh','💬','Kênh chat')}${b('vaitro','🛡️','Vai trò')}${b('nhatky','📜','Nhật ký')}</div>
    <div style="margin-bottom:10px">Phạm vi quản trị của bạn: <b>${laQTHT(me)?'Toàn hệ thống':esc(O(gocPhamVi(me)).name)}</b></div>`
    + ({nguoi:tabNguoi, tochuc:tabToChuc, kiem:tabKiem, thuky:()=>tabThuKy(true), kenh:tabKenh, vaitro:tabVaiTro, nhatky:tabNhatKy}[tab]||tabNguoi)(); }

/* ---------- 1. Tài khoản ---------- */
function tabNguoi(){ const me=toi(), pv=phamViQT(me), dv=UI.tkDV&&pv.includes(UI.tkDV)?UI.tkDV:'', tt=UI.tkTT||'';
  if(!quanLyDuocTK(me)) return '<div class="the">Bạn chỉ có quyền sửa sơ đồ tổ chức.</div>';
  const loc=dv?cayDuoi(dv):pv; const ds=S.users.filter(u=>loc.includes(u.org)&&(!tt||(tt==='khoa')===(u.trangThai==='khoa')))
    .sort((a,b)=>(hangCD(a)<5?0:1)-(hangCD(b)<5?0:1)||(hangCD(a)<5&&hangCD(b)<5?hangCD(a)-hangCD(b):0)||thuTu(a.org)-thuTu(b.org)||hangTrong(a,a.org)-hangTrong(b,b.org)||a.name.localeCompare(b.name,'vi'));   /* bản 62: BGĐ lên đầu theo chức danh */
  const lech=S.users.filter(u=>pv.includes(u.org)&&u.trangThai!=='khoa'&&capThap(u)&&suaDuocNguoi(u));
  const nk=S.users.filter(u=>pv.includes(u.org)&&u.trangThai==='khoa').length;
  return `<div class="the"><div class="hang" style="flex-wrap:wrap">
      <button class="nut chinh to" onclick="moSuaTK()">＋ Tạo tài khoản</button><button class="nut" onclick="moNhapTK()">⬆ Nhập từ Excel</button><button class="nut" onclick="taiFileMau()">⬇ Tải file mẫu</button></div>
    <div class="hang" style="margin-top:10px;flex-wrap:wrap"><input class="o" id="tk-tim" style="flex:1;min-width:180px" placeholder="🔍 Tìm tên, mã NV, điện thoại, tên đăng nhập" oninput="locTK(this.value)">
      <select class="vaitro" onchange="UI.tkDV=this.value;ve()">${danhSachDV(pv,dv,'Mọi đơn vị trong phạm vi')}</select>
      <select class="vaitro" onchange="UI.tkTT=this.value;ve()"><option value="">Mọi trạng thái</option><option value="hoatdong" ${tt==='hoatdong'?'selected':''}>Đang hoạt động</option><option value="khoa" ${tt==='khoa'?'selected':''}>Đã khoá (${nk})</option></select></div>
    ${lech.length?`<div class="kiem" style="margin-top:10px">⚠ <b>${lech.length} tài khoản có Cấp thấp hơn chức danh</b> (${lech.slice(0,4).map(u=>esc(u.name)+' – '+esc(u.title)).join('; ')}${lech.length>4?'…':''}) — Cấp quyết định quyền Ban Giám đốc / quản lý. <button class="nut nho" onclick="suaCapLoat()">⇧ Sửa Cấp theo chức danh</button></div>`:''}
    <div style="margin:10px 0 6px"><b>${ds.length}</b> tài khoản</div>
    <div id="ds-tk">${ds.map(u=>{ const tr=O(u.org).head===u.id;
      return `<div class="dong-viec dong-tk ${u.trangThai==='khoa'?'tk-khoa':''}" data-tim="${esc(chuan([u.name,u.ma,u.dt,u.tk,u.title].join(' ')))}" onclick="moSuaTK('${u.id}')">${anh(u,32)}
        <div class="ten"><div class="t mot-dong">${esc(u.name)}${tr?' <span class="nhan">Trưởng</span>':''}${kiemNhiem(u.id).length?` <span class="nhan lam" title="${esc(chuKiem(u.id))}">🔁 Kiêm ${kiemNhiem(u.id).length}</span>`:''}${u.trangThai==='khoa'?' <span class="nhan do">Đã khoá</span>':''}${u.doiMK?' <span class="nhan">Chờ đổi mật khẩu</span>':''}</div>
          <div class="phu"><span>${esc(u.title)}</span><span>· ${esc(tenNgan(O(u.org)))}</span><span>· ${esc(u.ma||'')}</span></div></div><div class="tk-vai">${nhanVai(u)}</div></div>`; }).join('')||'<div>Không có tài khoản nào.</div>'}</div></div>`; }
function thuTu(org){ const i=S.org.findIndex(o=>o.id===org); return i<0?999:i; }
function locTK(q){ q=chuan(q); document.querySelectorAll('#ds-tk .dong-tk').forEach(d=>d.style.display=!q||d.dataset.tim.includes(q)?'':'none'); }

/* hộp tạo / sửa tài khoản */
let TK=null;
function moSuaTK(id){ const me=toi(), pv=phamViQT(me); const x=id?U(id):null;
  if(x&&!suaDuocNguoi(x)){ toast(laQTHT(me)?'Không sửa được':'Lãnh đạo đơn vị / người giữ vai trò cấp hệ thống – chỉ Quản trị hệ thống sửa được'); return; }
  TK = x ? JSON.parse(JSON.stringify(x)) : {id:null, name:'', ma:'', tk:'', dt:'', email:'', title:'', gt:'', org:(UI.tkDV&&pv.includes(UI.tkDV))?UI.tkDV:(pv.includes(me.org)?me.org:pv[0]), role:'nv', vai:[], trangThai:'hoatdong'};
  TK.truong = x ? O(x.org).head===x.id : false; TK.goc = x ? {org:x.org, vai:x.vai.slice(), truong:TK.truong} : null; veTK(); }
function docTK(){ ['name','ma','tk','dt','email','title','gt'].forEach(k=>{ const e=$('#tk-'+k); if(e) TK[k]=e.value.trim(); });
  const o=$('#tk-org'); if(o) TK.org=o.value; const c=$('#tk-cap'); if(c) TK.role=c.value; const t=$('#tk-truong'); if(t) TK.truong=t.checked;
  TK.vai=[...document.querySelectorAll('.tk-vai-chon input:checked')].map(i=>i.value); }
function goiYTK(){ docTK(); if(TK.id||!TK.name) return; const p=boDau2(TK.name).toLowerCase().split(' ').filter(Boolean); if(p.length<2) return;
  let g=p[p.length-1]+'.'+p.slice(0,-1).map(x=>x[0]).join(''), n=g, i=2; while(S.users.some(u=>u.tk===n)) n=g+(i++); $('#tk-tk').value=n; TK.tk=n; }
function veTK(){ const me=toi(), pv=phamViQT(me), x=TK.id?U(TK.id):null, dangTruong=TK.goc&&TK.goc.truong;
  const quyen=[...new Set(TK.vai.map(VT).filter(Boolean).flatMap(v=>v.quyen))];
  const vt=quyenViTri(Object.assign({},TK,{id:TK.id||'_moi'}));
  moHop(`<div class="dau"><h2 style="margin:0">${x?'Sửa tài khoản':'Tạo tài khoản mới'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div><div class="than">
    ${x&&x.trangThai==='khoa'?`<div class="kiem do">Tài khoản đang <b>bị khoá</b> từ ${gioVN(x.khoaLuc||x.taoLuc)}${x.khoaLyDo?' – lý do: '+esc(x.khoaLyDo):''}.</div>`:''}
    <div class="luoi-tk">
      ${TK.id&&TK.anhDD?`<div class="hang add-qt">${anh(TK,44)}<span>Ảnh đại diện</span><button class="nut" onclick="goAnhDD('${TK.id}')">🗑 Gỡ ảnh không phù hợp</button></div>`:''}
      <label>Họ và tên *<input class="o" id="tk-name" value="${esc(TK.name)}" onblur="goiYTK()"></label>
      <label>Mã nhân viên<input class="o" id="tk-ma" value="${esc(TK.ma||'')}" placeholder="VD PT1021"></label>
      <label>Tên đăng nhập *<input class="o" id="tk-tk" value="${esc(TK.tk||'')}" placeholder="tự gợi ý từ họ tên"></label>
      <label>Điện thoại<input class="o" id="tk-dt" value="${esc(TK.dt||'')}" inputmode="tel"></label>
      <label>Email<input class="o" id="tk-email" value="${esc(TK.email||'')}" inputmode="email"></label>
      <label>Giới tính <span style="font-weight:400">(để chào Ông / Bà)</span><select class="o" id="tk-gt"><option value="">Chưa ghi</option><option value="nam" ${TK.gt==='nam'?'selected':''}>Nam – Ông</option><option value="nu" ${TK.gt==='nu'?'selected':''}>Nữ – Bà</option></select></label>
      <label>Chức danh *<input class="o" id="tk-title" value="${esc(TK.title)}" placeholder="VD Nhân viên kế toán" oninput="goiYCap(this.value)"></label>
      <label>Đơn vị / phòng *<select class="o" id="tk-org" onchange="docTK();veTK()" ${dangTruong?'disabled':''}>${danhSachDV(pv,TK.org)}</select></label>
      <label>Cấp <span id="tk-cap-goi" style="font-weight:400"></span><select class="o" id="tk-cap">${Object.entries(CAP).map(([k,t])=>`<option value="${k}" ${TK.role===k?'selected':''}>${t}</option>`).join('')}</select></label></div>
    ${dangTruong?`<div class="ghi-chu">Đang là <b>trưởng ${esc(tenNgan(O(TK.goc.org)))}</b> nên chưa chuyển đơn vị được: chọn trưởng mới ở tab Sơ đồ tổ chức trước.</div>`:''}
    <label class="hang" style="margin-top:8px"><input type="checkbox" id="tk-truong" ${TK.truong?'checked':''} ${dangTruong?'disabled':''} onchange="docTK();veTK()"> Là <b>trưởng</b> ${esc(tenNgan(O(TK.org)))}${O(TK.org).head&&O(TK.org).head!==TK.id&&TK.truong?` <span>(thay ${esc(tenDauDV(O(TK.org).head))})</span>`:''}</label>
    ${x&&coQuyen(me,'toChuc')?`<h3>🔁 Kiêm nhiệm</h3><div class="ghi-chu">Giữ thêm vị trí <b>Trưởng / Phó</b> ở đơn vị khác — VD Phó TGĐ kiêm Giám đốc công ty, phụ trách 1 ngành. Đơn vị chính vẫn là “Đơn vị / phòng” ở trên. Lưu ngay khi bấm.</div><div id="kn-ds">${veKN(x.id)}</div>`:''}
    <h3>Vai trò</h3><div class="tk-vai-chon">${S.vaiTro.map(v=>{ const duoc=ganDuocVai(v), co=TK.vai.includes(v.id);
      return `<label class="${duoc?'':'mo'}"><input type="checkbox" value="${v.id}" ${co?'checked':''} ${duoc?'':'disabled'} onchange="docTK();veTK()"> <b>${esc(v.ten)}</b><span>${v.quyen.map(k=>(QUYEN.find(q=>q[0]===k)||[,k])[1]).join(' · ')}</span></label>`; }).join('')}</div>
    ${!laQTHT(me)?'<div class="ghi-chu">Quản trị đơn vị chỉ gán được Văn thư, Chủ dữ liệu KPI (và vai trò Quản trị hệ thống cho phép).</div>':''}
    <h3>Quyền có được</h3><div class="ghi-chu"><b>Theo vai trò:</b> ${quyen.length?quyen.map(k=>(QUYEN.find(q=>q[0]===k)||[,k])[1]).join(' · '):'chỉ quyền cơ bản (chat, việc của mình, công văn gửi đơn vị mình, KPI của mình)'}<br>
      <b>Theo vị trí (tự động):</b> ${vt.length?vt.join('; '):'không'}${TK.truong&&!(TK.goc&&TK.goc.truong)?'; sẽ thành trưởng '+esc(tenNgan(O(TK.org))):''}</div>
    ${x?`<div class="ghi-chu" style="margin-top:8px">Tạo lúc ${gioVN(x.taoLuc)}${x.mkLuc?' · đặt lại mật khẩu lúc '+gioVN(x.mkLuc):''}</div>`:''}
  </div><div class="chan">${x?`<button class="nut" onclick="datLaiMK('${x.id}')">🔑 Đặt lại mật khẩu</button>${x.trangThai==='khoa'?`<button class="nut" onclick="moKhoaTK('${x.id}')">🔓 Mở khoá</button>`:`<button class="nut" onclick="khoaTK('${x.id}')">🔒 Khoá</button>`}`:''}
    <span style="flex:1"></span><button class="nut" onclick="dongHop()">Huỷ</button><button class="nut chinh" onclick="luuTK()">${x?'Lưu':'Tạo tài khoản'}</button></div>`,'min(720px,96vw)'); }
function luuTK(){ docTK(); const me=toi(), pv=phamViQT(me), x=TK.id?U(TK.id):null;
  if(!TK.name){ toast('Nhập họ và tên'); return; } if(!TK.title){ toast('Nhập chức danh'); return; } if(!TK.tk){ toast('Nhập tên đăng nhập'); return; }
  if(!/^[a-z0-9._-]{3,}$/.test(TK.tk)){ toast('Tên đăng nhập: chữ thường không dấu, số, dấu chấm; ít nhất 3 ký tự'); return; }
  if(S.users.some(u=>u.id!==TK.id&&u.tk===TK.tk)){ toast('Tên đăng nhập đã có người dùng'); return; }
  if(TK.ma&&S.users.some(u=>u.id!==TK.id&&u.ma===TK.ma)){ toast('Mã nhân viên trùng với '+S.users.find(u=>u.id!==TK.id&&u.ma===TK.ma).name); return; }
  if(!pv.includes(TK.org)){ toast('Đơn vị ngoài phạm vi quản trị của bạn'); return; }
  const cu=x?x.vai:[], doi=[...TK.vai.filter(v=>!cu.includes(v)),...cu.filter(v=>!TK.vai.includes(v))];
  if(doi.some(v=>!ganDuocVai(VT(v)))){ toast('Bạn không được gán / gỡ vai trò này'); return; }
  if(x&&x.id===S.me&&coQuyen(x,'taiKhoan')&&!TK.vai.some(v=>VT(v).quyen.includes('taiKhoan'))){ toast('Không tự gỡ quyền quản trị của chính mình'); return; }
  if(x&&coQuyen(x,'taiKhoan')&&!TK.vai.some(v=>VT(v).quyen.includes('taiKhoan'))&&!conQTHT(x.id)){ toast('Phải còn ít nhất 1 người quản lý tài khoản toàn hệ thống'); return; }
  if(TK.truong&&!_thayOk){ const cuT=O(TK.org).head; if(cuT&&cuT!==(x&&x.id)&&U(cuT)){ hopThayTruong(TK.org,cuT,TK.name,()=>{ _thayOk=true; try{ luuTK(); } finally{ _thayOk=false; } }); return; } }
  const ghi=[]; let u=x;
  if(!u){ u={id:uid('u'), taoLuc:new Date().toISOString(), trangThai:'hoatdong', doiMK:true}; S.users.push(u); }
  else { if(u.org!==TK.org) ghi.push(`chuyển ${tenNgan(O(u.org))} → ${tenNgan(O(TK.org))}`); if(doi.length) ghi.push('vai trò: '+(TK.vai.map(v=>VT(v).ten).join(', ')||'không')); if(u.title!==TK.title) ghi.push('chức danh: '+TK.title); }
  if(x&&(u.gt||'')!==(TK.gt||'')) ghi.push('giới tính: '+(TK.gt==='nu'?'Nữ':TK.gt==='nam'?'Nam':'chưa ghi'));
  Object.assign(u,{name:TK.name, ma:TK.ma, tk:TK.tk, dt:TK.dt, email:TK.email, title:TK.title, gt:TK.gt||'', org:TK.org, role:TK.role, vai:TK.vai.slice()});
  if(TK.truong&&O(TK.org).head!==u.id){ const cuT=O(TK.org).head; O(TK.org).head=u.id; ghi.push(`làm trưởng ${tenNgan(O(TK.org))}${cuT?' thay '+tenNg(cuT):''}`); }
  if(x){ ghiNK(`Sửa tài khoản ${u.name}${ghi.length?': '+ghi.join('; '):''}`); dongHop(); luu(); ve(); toast('Đã lưu '+u.name); return; }
  ghiNK(`Tạo tài khoản ${u.name} (${u.tk}) – ${u.title}, ${tenNgan(O(u.org))}${u.vai.length?', vai trò '+u.vai.map(v=>VT(v).ten).join(', '):''}${ghi.length?'; '+ghi.join('; '):''}`);
  dongHop(); luu(); ve(); hienMK(u,'Đã tạo tài khoản'); }
function mkTam(){ const c='ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz', a=new Uint32Array(8); crypto.getRandomValues(a); return [...a].map(x=>c[x%c.length]).join(''); }
function hienMK(u,tieuDe){ const mk=mkTam(); u.doiMK=true; u.mkLuc=new Date().toISOString(); delete u.mkMacDinh; luu(); datMK(u,mk,true).then(luu);   // lưu dạng băm, mật khẩu tạm chỉ hiện 1 lần, bắt đổi khi đăng nhập lần đầu
  hopNho(`<div class="hoi-noi"><b>${tieuDe}: ${esc(u.name)}</b><div style="margin-top:8px">Tên đăng nhập: <b>${esc(u.tk)}</b><br>Mật khẩu tạm: <b class="mk-tam">${mk}</b></div>
    <div class="ghi-chu" style="margin-top:8px">Mật khẩu chỉ hiện <b>một lần</b>. Bản thật: hệ thống tự gửi qua SMS / Zalo ${u.dt?'tới số '+esc(u.dt):''}, hết hạn sau 24 giờ, bắt đổi mật khẩu khi đăng nhập lần đầu.</div></div>
    <div class="hang phai-hang"><button class="nut to chinh" onclick="dongHopNho()">Đã ghi lại</button></div>`); }
function datLaiMK(id){ const u=U(id); hoi(`Đặt lại mật khẩu cho ${u.name}? Mật khẩu cũ hết hiệu lực ngay.`,()=>{ ghiNK('Đặt lại mật khẩu '+u.name); dongHop(); hienMK(u,'Đã đặt lại mật khẩu'); ve(); }); }
function khoaTK(id){ const u=U(id);
  if(id===S.me){ toast('Không tự khoá tài khoản của mình'); return; }
  if(coQuyen(u,'taiKhoan')&&!conQTHT(id)){ toast('Đây là người quản trị cuối cùng – không khoá được'); return; }
  hoiLyDo(`Lý do khoá tài khoản ${u.name}? (nghỉ việc, chuyển công tác, nghi lộ mật khẩu…)`, ly=>{ u.trangThai='khoa'; u.khoaLuc=new Date().toISOString(); u.khoaLyDo=ly;
    const dau=donViDungDau(id); ghiNK(`Khoá tài khoản ${u.name}: ${ly}`); dongHop(); luu(); ve();
    toast(dau.length?`Đã khoá. ${u.name} vẫn đang là trưởng ${dau.map(o=>tenNgan(o)).join(', ')} – nên chọn trưởng mới.`:'Đã khoá '+u.name); }); }
function moKhoaTK(id){ const u=U(id); hoi(`Mở khoá tài khoản ${u.name}?`,()=>{ u.trangThai='hoatdong'; delete u.khoaLyDo; ghiNK('Mở khoá tài khoản '+u.name); dongHop(); luu(); ve(); toast('Đã mở khoá '+u.name); }); }

/* nhập từ Excel (SheetJS 0.20.3 tự phục vụ trong thuvien/ – bản 0.18.5 cũ có lỗ hổng CVE-2023-30533, CVE-2024-22363) */
const COT_TK = [['ma','Mã NV'],['name','Họ và tên'],['title','Chức danh'],['org','Đơn vị / phòng'],['role','Cấp'],['truong','Trưởng đơn vị (x)'],['dt','Điện thoại'],['email','Email'],['vai','Vai trò'],['tk','Tên đăng nhập']];
const napXlsx = () => napThuVien('xlsx/0.20.3/xlsx.full.min.js','XLSX');
async function taiFileMau(){ try{ const X=await napXlsx(), pv=phamViQT();
    const dv=S.org.filter(o=>pv.includes(o.id));
    const a=[COT_TK.map(c=>c[1]), ['PT2001','Nguyễn Văn A','Nhân viên kế toán',dv.find(o=>o.loai==='Phòng')?.id||dv[0].id,'Nhân viên','','0905 123 456','','',''],
      ['PT2002','Trần Thị B','Văn thư',dv[0].id,'Nhân viên','','','','Văn thư','']];
    const wb=X.utils.book_new(); X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(a),'Tai khoan');
    X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Mã đơn vị (ghi vào cột Đơn vị / phòng)','Tên'],...dv.map(o=>[o.id,tenNgan(o)])]),'Don vi');
    X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Vai trò (ghi tên, nhiều vai cách nhau dấu phẩy)','Quản trị đơn vị gán được'],...S.vaiTro.map(v=>[v.ten,v.dv?'Có':'Không'])]),'Vai tro');
    X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Cấp'],...Object.values(CAP).map(x=>[x])]),'Cap');
    X.writeFile(wb,'MauNhapTaiKhoan_VanPhongSo.xlsx'); toast('Đã tải file mẫu'); }
  catch(e){ toast('Không tạo được file mẫu: '+e.message); } }
let NHAP=null;
function moNhapTK(){ NHAP=null; moHop(`<div class="dau"><h2 style="margin:0">Nhập tài khoản từ Excel</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div><div class="than">
    <div>Dùng <a onclick="taiFileMau()">file mẫu</a> (hoặc file danh sách nhân sự có các cột: ${COT_TK.map(c=>'<b>'+c[1]+'</b>').join(', ')}). Đã có <b>Mã NV</b> trong hệ thống thì <b>cập nhật</b>, chưa có thì <b>tạo mới</b>.</div>
    <label class="nut chinh to" style="margin-top:10px">📄 Chọn file Excel / CSV<input type="file" accept=".xlsx,.xls,.csv" class="an" onchange="docFileTK(this.files[0])"></label>
    <div id="nhap-kq" style="margin-top:12px"></div></div>`,'min(980px,96vw)'); }
function timDV(t, pv){ const s=chuan(t); if(!s) return null; const o=S.org.find(o=>o.id.toLowerCase()===s);
  if(o) return o; const a=S.org.filter(o=>chuan(tenNgan(o))===s); if(a.length===1) return a[0]; const b=S.org.filter(o=>chuan(o.name)===s&&pv.includes(o.id)); return b.length===1?b[0]:null; }
function timCap(t){ const s=chuan(t); if(!s) return 'nv'; if(CAP[s]) return s; if(s.includes('tong giam doc')) return 'tgd'; if(s.includes('giam doc')||s.includes('pho tgd')) return 'gd'; if(s.includes('truong')||s.includes('quan ly')||s.includes('quan doc')) return 'tp'; return 'nv'; }
async function docFileTK(f){ if(!f) return; const kq=$('#nhap-kq'); kq.innerHTML='Đang đọc…';
  try{ const X=await napXlsx(), wb=X.read(await f.arrayBuffer()), rows=X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
    const me=toi(), pv=phamViQT(me), mapCot={}; if(!rows.length){ kq.innerHTML='<div class="kiem do">File không có dòng dữ liệu.</div>'; return; }
    Object.keys(rows[0]).forEach(h=>{ const c=chuan(h); const k=COT_TK.find(([k,t])=>chuan(t)===c||c.startsWith(chuan(t).split(' (')[0]))||(c==='ho ten'?['name']:c==='sdt'?['dt']:c==='ma'?['ma']:c.includes('don vi')||c==='phong'?['org']:null); if(k) mapCot[h]=k[0]; });
    const thay=new Set(); NHAP=rows.map((r,i)=>{ const d={dong:i+2}; Object.entries(mapCot).forEach(([h,k])=>d[k]=String(r[h]).trim()); const loi=[];
      if(!d.name) loi.push('thiếu họ tên'); const o=timDV(d.org,pv); if(!o) loi.push('không tìm thấy đơn vị “'+(d.org||'')+'”'); else if(!pv.includes(o.id)) loi.push('đơn vị ngoài phạm vi'); else d.orgId=o.id;
      d.capId=timCap(d.role); d.vaiIds=String(d.vai||'').split(/[,;]/).map(x=>chuan(x)).filter(Boolean).map(x=>{ const v=S.vaiTro.find(v=>chuan(v.ten)===x||v.id===x); if(!v) loi.push('vai trò lạ “'+x+'”'); else if(!ganDuocVai(v)) loi.push('không được gán '+v.ten); return v&&v.id; }).filter(Boolean);
      if(d.ma){ if(thay.has(d.ma)) loi.push('trùng mã trong file'); thay.add(d.ma); }
      const cu=d.ma?S.users.find(u=>u.ma===d.ma):null; if(cu&&!suaDuocNguoi(cu)) loi.push('không có quyền sửa '+cu.name); d.cu=cu&&cu.id; d.loi=loi; return d; });
    const ok=NHAP.filter(d=>!d.loi.length), moi=ok.filter(d=>!d.cu).length;
    kq.innerHTML=`<div class="kiem ${ok.length===NHAP.length?'xanh':'do'}">${NHAP.length} dòng: <b>${moi}</b> tạo mới · <b>${ok.length-moi}</b> cập nhật · <b>${NHAP.length-ok.length}</b> lỗi (bỏ qua)</div>
      <div style="overflow:auto;max-height:calc(46vh / var(--cz,1))"><table class="bang"><tr><th>Dòng</th><th>Mã NV</th><th>Họ tên</th><th>Chức danh</th><th>Đơn vị</th><th>Cấp</th><th>Vai trò</th><th>Kết quả</th></tr>
      ${NHAP.map(d=>`<tr><td>${d.dong}</td><td>${esc(d.ma||'')}</td><td>${esc(d.name||'')}</td><td>${esc(d.title||'')}</td><td>${d.orgId?esc(tenNgan(O(d.orgId))):esc(d.org||'')}</td><td>${CAP[d.capId]}</td><td>${d.vaiIds.map(v=>esc(VT(v).ten)).join(', ')}</td>
        <td>${d.loi.length?`<span class="nhan do">Lỗi</span> ${esc(d.loi.join('; '))}`:d.cu?'<span class="nhan lam">Cập nhật</span>':'<span class="nhan xanh">Tạo mới</span>'}</td></tr>`).join('')}</table></div>
      <div class="hang phai-hang" style="margin-top:10px"><button class="nut chinh to" ${ok.length?'':'disabled'} onclick="xongNhapTK()">Nhập ${ok.length} dòng hợp lệ</button></div>`; }
  catch(e){ kq.innerHTML=`<div class="kiem do">Không đọc được file: ${esc(e.message)}</div>`; } }
function xongNhapTK(){ let tao=0, sua=0; const ten=new Set(S.users.map(u=>u.tk));
  NHAP.filter(d=>!d.loi.length).forEach(d=>{ let u=d.cu?U(d.cu):null;
    if(!u){ const p=boDau2(d.name).toLowerCase().split(' ').filter(Boolean); let g=d.tk||(p[p.length-1]+'.'+p.slice(0,-1).map(x=>x[0]).join('')), n=g, i=2; while(ten.has(n)) n=g+(i++); ten.add(n);
      u={id:uid('u'), tk:n, taoLuc:new Date().toISOString(), trangThai:'hoatdong', doiMK:true, vai:[]}; S.users.push(u); tao++; } else sua++;
    Object.assign(u,{name:d.name, ma:d.ma||u.ma||'', title:d.title||u.title||'', org:d.orgId, role:d.capId, dt:d.dt||u.dt||'', email:d.email||u.email||''});
    u.vai=[...new Set((u.vai||[]).filter(v=>!ganDuocVai(VT(v))).concat(d.vaiIds))];
    if(/^(x|co|có|1|yes)$/i.test(d.truong||'')) O(d.orgId).head=u.id; });
  ghiNK(`Nhập Excel: tạo ${tao}, cập nhật ${sua} tài khoản`); dongHop(); luu(); ve(); toast(`Đã nhập: tạo ${tao}, cập nhật ${sua}. Mật khẩu tạm gửi qua SMS / Zalo (bản thật).`); }

/* ---------- 2. Sơ đồ tổ chức ---------- */
/* bản 228 (anh 14/12/2026 "sơ đồ tổ chức nên cho điều chỉnh lên xuống để chỉnh thứ tự"): ↑↓ đổi chỗ với đơn vị cùng cấp,
   đánh lại thuTu 10, 20, 30… cho cả nhóm anh em – danh bạ, chat, mọi danh sách dùng con() đều theo thứ tự này */
function doiThuTuDV(id,huong){ const o=O(id); if(!o||!coQuyen(toi(),'toChuc')) return; const ds=con(o.parent), i=ds.findIndex(x=>x.id===id), j=i+huong;
  if(i<0||j<0||j>=ds.length) return; [ds[i],ds[j]]=[ds[j],ds[i]]; ds.forEach((x,k)=>{ x.thuTu=(k+1)*10; });
  ghiNK(`Đổi thứ tự: ${o.name} ${huong<0?'lên trên':'xuống dưới'} ${ds[i].name}`); luu(); ve(); }
/* bản 231 (anh chốt 14/12/2026 "đồng ý 1, 2, 3"): QUẢN TRỊ ĐƠN VỊ (quyền toChuc, không phải Quản trị hệ thống) trong cây đơn vị của mình được
   (1) ↑↓ thứ tự, (2) ＋ thêm đơn vị con (loại trong qtdvLoai, không chọn người đứng đầu), (3) ✏️ sửa tên / ký hiệu đơn vị con.
   Đổi người đứng đầu / phó, chuyển cha, gộp, xoá, sửa chính đơn vị gốc: chỉ Quản trị hệ thống. Mức mở chỉnh ở thẻ cấu hình đầu tab (S.cauHinhQT.qtdvOrg / qtdvLoai);
   máy chủ (quyen_worker __loiOrg) kiểm đúng các luật này. */
const MO_QTDV_MD = ['thuTu','them','sua'], LOAI_QTDV_MD = ['Phòng','Tổ','Bộ phận','Ban','Phân xưởng'];
const MUC_QTDV = [['thuTu','↑↓ Đổi thứ tự đơn vị con'],['them','＋ Thêm đơn vị con'],['sua','✏️ Sửa tên / tên viết tắt đơn vị con']];
const moQTDVc = () => Array.isArray((S.cauHinhQT||{}).qtdvOrg) ? S.cauHinhQT.qtdvOrg : MO_QTDV_MD;
const loaiQTDV = () => Array.isArray((S.cauHinhQT||{}).qtdvLoai) ? S.cauHinhQT.qtdvLoai : LOAI_QTDV_MD;
const moQTDV = (k, me=toi()) => laQTHT(me) || moQTDVc().includes(k);
function theCauHinhQTDV(){ if(!laQTHT()) return ''; const mo=moQTDVc(), lo=loaiQTDV(), dsLoai=[...new Set([...LOAI_QTDV_MD,...LOAI_DV,...lo])];
  return `<details class="the" style="margin-bottom:8px"><summary><b>⚙️ Quản trị đơn vị được làm gì trong sơ đồ</b> (người có vai Quản trị đơn vị, trong cây đơn vị của họ)</summary>
    <div style="margin-top:6px">${MUC_QTDV.map(([k,t])=>`<label style="display:block;padding:3px 0"><input type="checkbox" ${mo.includes(k)?'checked':''} onchange="doiCauHinhQTDV('qtdvOrg','${k}',this.checked)"> ${t}</label>`).join('')}
    <div style="margin-top:6px"><b>Loại đơn vị con được tạo:</b> ${dsLoai.map(l=>`<label style="display:inline-block;margin-right:12px"><input type="checkbox" ${lo.includes(l)?'checked':''} onchange="doiCauHinhQTDV('qtdvLoai','${esc(l)}',this.checked)"> ${esc(l)}</label>`).join('')}</div>
    <div class="ghi-chu" style="margin-top:4px">Luôn giữ cho Quản trị hệ thống: <b>đổi người đứng đầu / phó, chuyển đơn vị sang nơi khác, gộp, xoá, sửa chính đơn vị gốc</b>.</div></div></details>`; }
function doiCauHinhQTDV(k, v, bat){ if(!laQTHT()){ toast('Chỉ Quản trị hệ thống đổi được'); return; } const cu=k==='qtdvOrg'?moQTDVc():loaiQTDV();
  const moi=bat?[...new Set([...cu,v])]:cu.filter(x=>x!==v); S.cauHinhQT=Object.assign({},S.cauHinhQT||{},{[k]:moi});
  ghiNK(`Quản trị đơn vị – ${k==='qtdvOrg'?'được làm':'loại đơn vị được tạo'}: ${moi.join(', ')||'không có'}`); luu(); ve(); }
function tabToChuc(){ const me=toi(), sua=coQuyen(me,'toChuc'), pv=phamViQT(me), goc=gocPhamVi(me), qt=laQTHT(me);
  const nut=(o)=>{ if(!sua) return ''; const laGoc=o.id===goc&&!qt;
    const ae=con(o.parent), vt=ae.findIndex(x=>x.id===o.id), ld=ae.length>1&&(qt||(moQTDV('thuTu',me)&&!laGoc&&ae.every(x=>pv.includes(x.id))))?`<button class="nut nho" title="Đưa lên trên" ${vt<=0?'disabled':''} onclick="doiThuTuDV('${o.id}',-1)">↑</button><button class="nut nho" title="Đưa xuống dưới" ${vt>=ae.length-1?'disabled':''} onclick="doiThuTuDV('${o.id}',1)">↓</button>`:'';
    return `<span class="tc-nut">${ld}${moQTDV('them',me)?`<button class="nut nho" title="Thêm đơn vị / phòng con" onclick="moSuaDV(null,'${o.id}')">＋</button>`:''}${laGoc||!moQTDV('sua',me)?'':`<button class="nut nho" title="Sửa" onclick="moSuaDV('${o.id}')">✏️</button>`}${!qt||['PT','HDQT'].includes(o.id)?'':`<button class="nut nho" title="Gộp vào đơn vị khác" onclick="moGopDV('${o.id}')">⇢</button><button class="nut nho" title="Xoá" onclick="xoaDV('${o.id}')">🗑</button>`}</span>`; };
  const ve=(o,d)=>{ const tv=thanhVien(o.id), h=o.head&&U(o.head);
    return `<div class="tc-dong" style="padding-left:${d*22+8}px"><span class="tc-ic">${IC_DV[o.loai]||'•'}</span><div class="ten"><b class="mot-dong">${esc(o.name)}</b>
      <div class="phu">${esc(o.loai)}${nhanLoaiDV(o)} · ${tv.length} người · Trưởng: ${h?`<b>${esc(h.name)}</b>${h.org!==o.id&&o.loai!=='Khối'?' <span class="nhan lam">kiêm nhiệm</span>':''}${h.trangThai==='khoa'?' <span class="nhan do">đã khoá</span>':''}`:'<span class="nhan do">chưa có</span>'}${phoKiem(o.id).length?` · Phó kiêm nhiệm: <b>${phoKiem(o.id).map(x=>esc(tenNg(x))).join(', ')}</b>`:''}</div></div>${nut(o)}</div>`
      + con(o.id).filter(c=>pv.includes(c.id)).map(c=>ve(c,d+1)).join(''); };
  return theCauHinhQTDV()+`<div class="the">${sua?'':'<div class="ghi-chu">Bạn chỉ xem; sửa sơ đồ cần quyền “Sửa sơ đồ tổ chức”.</div>'}${sua&&!qt?'<div class="ghi-chu" style="margin-bottom:6px">Bạn là <b>quản trị đơn vị</b>: đổi thứ tự, thêm, sửa tên đơn vị con trong đơn vị mình. Đổi người đứng đầu / phó, gộp, xoá: nhờ Quản trị hệ thống.</div>':''}
    <div class="ghi-chu" style="margin-bottom:8px">Kênh chat, phạm vi giao việc, nơi nhận công văn và quyền theo cấp đều <b>tự đi theo sơ đồ này</b>: thêm phòng là có kênh chat phòng; đổi trưởng là người mới nhận việc duyệt / phản hồi của đơn vị.</div>
    ${ve(O(goc),0)}</div>`; }
let DV=null;
/* bản 186: hạch toán / MST / cấp trên quản lý – chỉ cho loại "Đơn vị" */
function htmlLoaiDV(o){ if(!o||o.loai!=='Đơn vị') return '';
  const c2=dvCap2Cua(o.id), ds=S.org.filter(x=>x.loai==='Đơn vị'&&x.id!==o.id&&!capTrenCua(x));
  return `<label>Hình thức hạch toán<select class="o" id="dv-ht"><option value="">— chưa ghi —</option>${Object.entries(TEN_HACH_TOAN).map(([k,t])=>`<option value="${k}" ${o.hachToan===k?'selected':''}>${t}</option>`).join('')}</select></label>
    <label>Mã số thuế<input class="o" id="dv-mst" value="${esc(o.mst||'')}" inputmode="numeric" placeholder="10 hoặc 13 số"></label>
    <label>Cấp trên quản lý (đơn vị cấp 2)<select class="o" id="dv-ct" ${c2.length?'disabled':''}><option value="">— Cấp 1 (không có) —</option>${ds.map(x=>`<option value="${x.id}" ${o.capTren===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
    <div class="ghi-chu" style="grid-column:1/-1">${c2.length?`Đơn vị cấp 1 – đang quản lý: <b>${c2.map(x=>esc(x.name)).join(', ')}</b>.`:'Chọn cấp trên ⇒ đơn vị này là <b>cấp 2</b>.'} Chỉ Ban giám đốc đơn vị cấp 1 thấy đơn vị cấp 2 để chỉ đạo; văn thư, sổ công văn, quản trị của cấp 2 vẫn độc lập. Đề nghị thanh toán: ${esc(ghiTrinhTT(o))} (cài ở Đề nghị thanh toán → ⚙️ Luồng duyệt theo đơn vị).</div>`; }
function docLoaiDV(o){ if(!$('#dv-ht')) return [];
  const ht=$('#dv-ht').value, mst=$('#dv-mst').value.replace(/[^0-9-]/g,'').slice(0,14), ct=$('#dv-ct').disabled?(o.capTren||''):$('#dv-ct').value, g=[];
  if((o.hachToan||'')!==ht) g.push('hạch toán: '+(TEN_HACH_TOAN[ht]||'bỏ trống')); if((o.mst||'')!==mst) g.push('MST '+(mst||'bỏ trống')); if((o.capTren||'')!==ct) g.push(ct?'cấp 2 – cấp trên '+O(ct).name:'về cấp 1');
  if(ht) o.hachToan=ht; else delete o.hachToan; if(mst) o.mst=mst; else delete o.mst; if(ct) o.capTren=ct; else delete o.capTren; return g; }
const nhanLoaiDV = o => { if(o.loai!=='Đơn vị'||(!o.hachToan&&!o.capTren&&!dvCap2Cua(o.id).length)) return '';
  const t=capTrenCua(o); return ` · <span class="nhan lam">${o.hachToan==='doclap'?'Độc lập':o.hachToan==='phuthuoc'?'Phụ thuộc':'Chưa ghi hạch toán'} · Cấp ${t?'2 – thuộc '+esc(t.name):'1'}</span>`; };
function moSuaDV(id, cha){ const o=id?O(id):null, p=O(o?o.parent:cha), qt=laQTHT();
  DV=o?{...o}:{id:null, name:'', loai:['Đơn vị','Khối'].includes(p.loai)?'Phòng':(p.loai==='Ngành'?'Đơn vị':'Phòng'), parent:cha, head:null, vt:''};
  if(!qt&&!o&&!loaiQTDV().includes(DV.loai)) DV.loai=loaiQTDV()[0]||'Phòng';   /* bản 231: quản trị đơn vị chỉ tạo loại trong qtdvLoai */
  const pv=phamViQT(), conCua=o?cayDuoi(o.id):[], tv=o?thanhVien(o.id).filter(u=>u.trangThai!=='khoa'):[];
  moHop(`<div class="dau"><h2 style="margin:0">${o?'Sửa '+esc(o.name):'Thêm vào '+esc(p.name)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div><div class="than"><div class="luoi-tk">
    <label>Tên *<input class="o" id="dv-name" value="${esc(DV.name)}" placeholder="VD Phòng Kỹ thuật"></label>
    <label>Tên viết tắt<input class="o" id="dv-vt" value="${esc(DV.vt||'')}" placeholder="VD XN Thắng Lợi"></label>
    <label>Loại<select class="o" id="dv-loai" ${!qt&&o?'disabled':''} ${o?'':`onchange="const k=$('#dv-them-dv'); if(k) k.style.display=this.value==='Đơn vị'?'contents':'none'"`}>${(qt||o?[...new Set([...(DV.loai&&!LOAI_DV.includes(DV.loai)?[DV.loai]:[]),...LOAI_DV])]:loaiQTDV()).map(l=>`<option ${DV.loai===l?'selected':''}>${l}</option>`).join('')}</select></label>
    <label>Thuộc<select class="o" id="dv-cha" ${!qt?'disabled':''}>${danhSachDV(pv.filter(x=>!conCua.includes(x)),DV.parent)}</select></label>
    ${o&&!qt?`<div class="ghi-chu" style="grid-column:1/-1">Người đứng đầu / phó, loại, nơi trực thuộc: <b>Quản trị hệ thống</b> đổi.</div>`:''}
    ${o&&qt?`<label>Trưởng<select class="o" id="dv-head" onchange="$('#dv-ht-o').style.display=thanhVien('${o.id}').some(u=>u.id===this.value)||!this.value?'none':''"><option value="">— chưa có —</option><optgroup label="Người trong đơn vị">${tv.map(u=>`<option value="${u.id}" ${DV.head===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</optgroup>
      <optgroup label="Kiêm nhiệm – người ở đơn vị khác">${S.users.filter(u=>u.trangThai!=='khoa'&&u.org!==o.id&&pv.includes(u.org)).sort((a,b)=>thuTu(a.org)-thuTu(b.org)).map(u=>`<option value="${u.id}" ${DV.head===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)} (${esc(tenNgan(O(u.org)))})</option>`).join('')}</optgroup></select></label>
      <label id="dv-ht-o" style="${DV.head&&!tv.some(u=>u.id===DV.head)?'':'display:none'}">Chức danh kiêm nhiệm<input class="o" id="dv-headTen" value="${esc(o.headTen||'')}" placeholder="${esc(chucKiemMD(o,'truong'))}"></label>`:''}
    ${!qt?'':o?htmlLoaiDV(o):`<div id="dv-them-dv" style="display:${DV.loai==='Đơn vị'?'contents':'none'}">${htmlLoaiDV({...DV,loai:'Đơn vị'})}</div>`}</div>
    ${o&&qt&&!tv.length?'<div class="ghi-chu">Chưa có người trong đơn vị này: tạo / chuyển tài khoản vào trước rồi chọn trưởng.</div>':''}
    ${o?'':'<div class="ghi-chu">Tạo xong sẽ có ngay kênh chat của đơn vị / phòng. Thêm người ở tab Tài khoản.</div>'}</div>
    <div class="chan"><button class="nut" onclick="dongHop()">Huỷ</button><button class="nut chinh" onclick="luuDV()">${o?'Lưu':'Thêm'}</button></div>`,'min(640px,96vw)'); }
function luuDV(){ const name=$('#dv-name').value.trim(), vt=$('#dv-vt').value.trim(), loai=$('#dv-loai').value, cha=$('#dv-cha').value, head=$('#dv-head')?$('#dv-head').value||null:null, headTen=$('#dv-headTen')?$('#dv-headTen').value.trim():'';
  if(!name){ toast('Nhập tên'); return; } if(!phamViQT().includes(cha)){ toast('Ngoài phạm vi'); return; }
  if(!laQTHT()){   /* bản 231: quản trị đơn vị – sửa chỉ tên / tên viết tắt; thêm không kèm người đứng đầu, loại trong qtdvLoai */
    if(DV.id){ if(!moQTDV('sua')||DV.id===gocPhamVi()){ toast('Chỉ Quản trị hệ thống sửa được đơn vị này'); return; } const o=O(DV.id), ghi=[];
      if(o.name!==name) ghi.push(`đổi tên “${o.name}” → “${name}”`); if((o.vt||'')!==vt) ghi.push('tên viết tắt: '+(vt||'bỏ trống'));
      o.name=name; if(vt) o.vt=vt; else delete o.vt; if(ghi.length) ghiNK(`Sửa ${name}: ${ghi.join('; ')}`); dongHop(); luu(); ve(); toast('Đã lưu sơ đồ tổ chức'); return; }
    if(!moQTDV('them')||!loaiQTDV().includes(loai)){ toast('Loại này chỉ Quản trị hệ thống tạo được'); return; } }
  if(DV.id&&!_thayOk){ const o0=O(DV.id); if(o0.head&&o0.head!==head&&U(o0.head)){ hopThayTruong(o0.id,o0.head,head?tenDauDV(head):'',()=>{ _thayOk=true; try{ luuDV(); } finally{ _thayOk=false; } }); return; } }
  if(DV.id){ const o=O(DV.id), ghi=[]; if(o.name!==name) ghi.push(`đổi tên “${o.name}” → “${name}”`); if(o.parent!==cha) ghi.push('chuyển sang '+O(cha).name); if(o.loai!==loai) ghi.push('loại '+loai);
    if((o.head||null)!==head) ghi.push('trưởng: '+(head?tenDauDV(head):'bỏ trống'));
    Object.assign(o,{name,vt,loai,parent:cha,head}); if(!vt) delete o.vt; if(head&&(U(head)||{}).org!==o.id&&headTen) o.headTen=headTen; else delete o.headTen;
    ghi.push(...docLoaiDV(o));   /* bản 186 */
    if(head&&(U(head)||{}).org!==o.id&&(o.head!==DV.head)) ghi.push('trưởng kiêm nhiệm'); if(o.pho) o.pho=o.pho.filter(x=>x.u!==head); ghiNK(`Sửa ${name}${ghi.length?': '+ghi.join('; '):''}`); }
  else { const tat=boDau2(name).replace(/^(Phong|Phan xuong|Cong ty|Nha may|Xi nghiep)\s+/i,'').split(/\s+/).map(x=>x[0]||'').join('').toUpperCase().slice(0,4)||'DV';
    let id=cha+'-'+tat, i=2; while(O(id)) id=cha+'-'+tat+(i++);
    const moi={id,name,loai,parent:cha,head:null,...(vt?{vt}:{})};
    /* bản 193 (anh 14/12/2026): hộp Thêm có luôn hạch toán / MST / cấp trên khi loại = Đơn vị – không phải mở Sửa lần nữa */
    const g=loai==='Đơn vị'?docLoaiDV(moi):[];
    S.org.splice(S.org.findIndex(o=>o.id===cha)+1+cayDuoi(cha).length-1,0,moi); ghiNK(`Thêm ${loai.toLowerCase()} ${name} thuộc ${O(cha).name}${g.length?': '+g.join('; '):''}`); }
  dongHop(); luu(); ve(); toast('Đã lưu sơ đồ tổ chức'); }
function thamChieuDV(id){ const r=[]; if(S.cv.some(c=>(c.nhan||[]).includes(id)||c.tuOrg===id)) r.push('công văn'); if(S.cards.some(c=>c.ot==='o'&&c.oid===id)) r.push('thẻ KPI'); if(S.msgs.some(m=>m.ch==='k:'+id)) r.push('tin nhắn kênh'); return r; }
function xoaDV(id){ const o=O(id);
  if(con(id).length||thanhVien(id).length){ toast(`${o.name} còn ${con(id).length} đơn vị con và ${thanhVien(id).length} người – dùng ⇢ Gộp để chuyển đi trước`); return; }
  const tc=thamChieuDV(id); if(tc.length){ toast(`${o.name} còn gắn với ${tc.join(', ')} cũ – giữ lại để tra cứu lịch sử (đã trống người)`); return; }
  hoi(`Xoá ${o.name}?`,()=>{ const tr=boThungRac('dv',o,o.name); choPhepXoaDB('org',id); S.org=S.org.filter(x=>x.id!==id); ghiNK('Xoá '+o.name); luu(); ve(); toastHoanTac('Đã xoá '+o.name,tr); }); }
function moGopDV(id){ const o=O(id), pv=phamViQT().filter(x=>!cayDuoi(id).includes(x));
  hopNho(`<div class="hoi-noi"><b>Gộp ${esc(o.name)} vào…</b><div style="margin-top:6px">${thanhVien(id).length} người và ${con(id).length} đơn vị con sẽ chuyển sang nơi được chọn.</div></div>
    <select class="o" id="gop-dich" style="width:100%">${danhSachDV(pv,o.parent)}</select>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="gopDV('${id}',$('#gop-dich').value)">Gộp</button></div>`); }
function gopDV(id, dich){ const o=O(id), d=O(dich), n=thanhVien(id).length;
  thanhVien(id).forEach(u=>u.org=dich); con(id).forEach(c=>c.parent=dich); o.head=null; if(!d.head&&n) d.head=null; dongHopNho();
  const tc=thamChieuDV(id); if(!tc.length){ choPhepXoaDB('org',id); S.org=S.org.filter(x=>x.id!==id); }
  ghiNK(`Gộp ${o.name} vào ${d.name}: chuyển ${n} người${tc.length?' (giữ tên cũ vì còn gắn '+tc.join(', ')+')':', xoá đơn vị cũ'}`); luu(); ve(); toast('Đã gộp vào '+d.name); }

/* ---------- bản 55: KIÊM NHIỆM trong hộp tài khoản ---------- */
function veKN(uid){ const pv=phamViQT(), ds=kiemNhiem(uid);
  return `${ds.map(k=>`<div class="kn-dong"><span class="nhan lam">${TEN_VKN[k.vai]}</span><div class="ten"><b class="mot-dong">${esc(k.ten)}</b><div class="mot-dong">${esc(k.o.name)} · ${esc(k.o.loai)}</div></div>${pv.includes(k.o.id)?`<button class="nut nho" title="Thôi kiêm nhiệm" onclick="boKN('${uid}','${k.o.id}','${k.vai}')">✕ Thôi</button>`:''}</div>`).join('')||'<div style="margin:4px 0">Chưa kiêm nhiệm nơi nào.</div>'}
    <div class="kn-them"><select class="o" id="kn-org">${danhSachDV(pv.filter(id=>id!==(U(uid)||{}).org),null)}</select>
      <select class="o" id="kn-vai"><option value="truong">Trưởng (đứng đầu)</option><option value="pho">Phó</option><option value="phutrach">Phụ trách (Phó TGĐ / BGĐ)</option></select>
      <input class="o" id="kn-ten" placeholder="Chức danh kiêm nhiệm (VD Giám đốc Cty Nhôm sắt) – để trống tự đặt">
      <button class="nut" onclick="themKN('${uid}')">＋ Thêm kiêm nhiệm</button></div>`; }
const veLaiKN = uid => { const b=$('#kn-ds'); if(b) b.innerHTML=veKN(uid); else ve(); };
function themKN(uid){ ganKN(uid,$('#kn-org').value,$('#kn-vai').value,$('#kn-ten').value.trim()); }
function ganKN(uid,oid,vai,ten){ const o=O(oid), u=U(uid); if(!u){ toast('Chọn người kiêm nhiệm'); return; }
  if(!o||!phamViQT().includes(oid)){ toast('Ngoài phạm vi'); return; } if(oid===u.org){ toast('Đây là đơn vị chính của '+u.name); return; }
  if(kiemNhiem(uid).some(k=>k.o.id===oid)){ toast(u.name+' đã kiêm nhiệm ở '+o.name); return; }
  const lam=()=>{ if(vai==='truong'){ o.head=uid; if(ten) o.headTen=ten; else delete o.headTen; if(o.pho) o.pho=o.pho.filter(x=>x.u!==uid); }
      else if(vai==='phutrach'){ o.phuTrach=(o.phuTrach||[]).filter(x=>x.u!==uid).concat([{u:uid,...(ten?{ten}:{})}]); }
      else { o.pho=(o.pho||[]).filter(x=>x.u!==uid).concat([{u:uid,...(ten?{ten}:{})}]); }
      ghiNK(`${u.name} ${vai==='phutrach'?'phụ trách':'kiêm nhiệm '+TEN_VKN[vai].toLowerCase()} ${o.name}${ten?' ('+ten+')':''}`); luu(); veLaiKN(uid); toast(vai==='phutrach'?'Đã thêm phụ trách':'Đã thêm kiêm nhiệm'); };
  if(vai==='truong'&&o.head&&o.head!==uid&&U(o.head)){ hopThayTruong(o.id,o.head,u.name+' (kiêm nhiệm)',lam); return; }
  lam(); }
function boKN(uid,oid,vai){ const o=O(oid), u=U(uid);
  hoi(`${u.name} thôi ${vai==='phutrach'?'phụ trách':'kiêm nhiệm '+TEN_VKN[vai].toLowerCase()} ${o.name}?${vai==='truong'?' Đơn vị sẽ chưa có người đứng đầu – chọn trưởng mới ở Sơ đồ tổ chức.':''}`,()=>{
    if(vai==='truong'){ if(o.head===uid) o.head=null; delete o.headTen; } else if(vai==='phutrach') o.phuTrach=(o.phuTrach||[]).filter(x=>x.u!==uid); else o.pho=(o.pho||[]).filter(x=>x.u!==uid);
    ghiNK(`${u.name} thôi ${vai==='phutrach'?'phụ trách':'kiêm nhiệm '+TEN_VKN[vai].toLowerCase()} ${o.name}`); luu(); veLaiKN(uid); toast('Đã cập nhật'); }); }
/* ---------- bản 56: MÀN KIÊM NHIỆM — xem toàn bộ ai kiêm gì trong phạm vi, thêm / thôi ở 1 chỗ ---------- */
function dsKiemNhiem(pv){ return S.users.flatMap(u=>kiemNhiem(u.id).map(k=>({u,...k}))).filter(r=>pv.includes(r.o.id))
  .sort((a,b)=>thuTu(a.o.id)-thuTu(b.o.id)||({truong:0,phutrach:1,pho:2}[a.vai])-({truong:0,phutrach:1,pho:2}[b.vai])||a.u.name.localeCompare(b.u.name,'vi')); }
function tabKiem(){ const me=toi(), sua=coQuyen(me,'toChuc'), pv=phamViQT(me), tim=UI.knTim||'';
  const tatCa=dsKiemNhiem(pv), ds=tatCa.filter(r=>khopTim([r.u.name,r.u.title,r.ten,r.o.name,tenNgan(O(r.u.org))].join(' '),tim));
  const nhomU={}; S.users.filter(u=>u.trangThai!=='khoa').sort((a,b)=>thuTu(a.org)-thuTu(b.org)||a.name.localeCompare(b.name,'vi')).forEach(u=>{ const k=tenNgan(O(u.org)); (nhomU[k]=nhomU[k]||[]).push(u); });
  let h=`<div class="the"><h2>🔁 Kiêm nhiệm</h2>
    <div>Một người giữ thêm vị trí <b>Trưởng / Phó</b> ở đơn vị khác ngoài đơn vị chính — VD <b>Phó TGĐ kiêm Giám đốc công ty</b>, hoặc <b>phụ trách 1 ngành</b> (kiêm Trưởng của Ngành đó).</div>
    <div class="kiem" style="margin-top:8px"><b>Kiêm nhiệm có tác dụng ngay ở các luồng:</b>
      <div>💬 <b>Chat</b> – thấy và gửi được kênh của đơn vị kiêm như trưởng / phó; thêm người vào nhóm trong đơn vị kiêm.</div>
      <div>📄 <b>Công văn</b> – là lãnh đạo sổ của đơn vị kiêm: nhận công văn đến, bút phê, giao xử lý.</div>
      <div>✅ <b>Giao việc</b> – giao việc cho người trong đơn vị kiêm, theo dõi ở Người tôi quản lý.</div>
      <div>💰📑 <b>Đề nghị thanh toán, tờ trình</b> – bước duyệt của người đứng đầu đơn vị kiêm (kiêm Trưởng) tự đến người kiêm.</div>
      <div>🧭 <b>Phụ trách</b> (bản 62) – dành cho Phó TGĐ / BGĐ theo dõi một số phòng, đơn vị mà không làm trưởng: quản lý cả nhánh như trưởng (Người tôi quản lý, xem / giao việc), là <b>cấp trên đánh giá KPI</b> của trưởng đơn vị đó. Không thành lãnh đạo sổ công văn của đơn vị.</div>
      <div><b>Lưu ý:</b> văn bản người kiêm <b>soạn</b> vẫn phát hành theo đơn vị chính.</div></div></div>`;
  if(sua) h+=`<div class="the"><h3>＋ Thêm kiêm nhiệm</h3><div class="kn-them">
      <select class="o" id="knt-u"><option value="">— Chọn người —</option>${Object.entries(nhomU).map(([k,a])=>`<optgroup label="${esc(k)}">${a.map(u=>`<option value="${u.id}">${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</optgroup>`).join('')}</select>
      <select class="o" id="knt-org">${danhSachDV(pv,null)}</select>
      <select class="o" id="knt-vai"><option value="truong">Trưởng (đứng đầu)</option><option value="pho">Phó</option><option value="phutrach">Phụ trách (Phó TGĐ / BGĐ)</option></select>
      <input class="o" id="knt-ten" placeholder="Chức danh kiêm nhiệm (VD Giám đốc Cty Nhôm sắt) – để trống tự đặt">
      <button class="nut chinh" onclick="ganKN($('#knt-u').value,$('#knt-org').value,$('#knt-vai').value,$('#knt-ten').value.trim())">＋ Thêm kiêm nhiệm</button></div>
      <div class="ghi-chu">Chọn <b>Trưởng</b> cho đơn vị đang có trưởng thì hệ thống hỏi trước khi thay; người cũ vẫn ở đơn vị. Mọi thay đổi ghi vào Nhật ký.</div></div>`;
  else h+=`<div class="kiem">Bạn chỉ xem được. Thêm / thôi kiêm nhiệm cần quyền <b>Sửa sơ đồ tổ chức</b>.</div>`;
  h+=`<div class="the"><div class="dau-the"><h3>Danh sách kiêm nhiệm (${tatCa.length})</h3><div class="phai"><input type="search" class="o-tim-viec" placeholder="🔍 Tìm người, đơn vị…" value="${esc(tim)}" data-knt oninput="UI.knTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-knt]');i.focus();i.setSelectionRange(99,99)},250)"></div></div>
    ${ds.length?`<table class="bang"><tr><th>Người</th><th>Đơn vị chính</th><th>Kiêm</th><th>Tại đơn vị</th><th></th></tr>${ds.map(r=>`<tr>
      <td><b>${esc(r.u.name)}</b><div>${esc(r.u.title||'')}</div></td><td>${esc(tenNgan(O(r.u.org)))}</td>
      <td><span class="nhan lam">${TEN_VKN[r.vai]}</span> ${esc(r.ten)}</td><td>${esc(r.o.name)} <span>(${esc(r.o.loai)})</span></td>
      <td>${sua?`<button class="nut nho" onclick="boKN('${r.u.id}','${r.o.id}','${r.vai}')">✕ Thôi kiêm</button>`:''}</td></tr>`).join('')}</table>`
      :`<div>${tatCa.length?'Không có kiêm nhiệm khớp tìm kiếm.':'Chưa có ai kiêm nhiệm trong phạm vi của bạn.'}</div>`}</div>`;
  return h; }

/* ---------- 2b. Kênh chat: ai thấy kênh của từng cấp (bản 51) ---------- */
function tabKenh(){ const me=toi(), sua=coQuyen(me,'toChuc'), pv=phamViQT(me), goc=gocPhamVi(me);
  const dong=(o,d)=>{ const m=cheKenh(o), la=!con(o.id).length, n=thanhVienDV(o.id).length;
    const opt=Object.entries(CHE_KENH).filter(([k])=>!la||k!=='dh').map(([k,[ic,t]])=>`<option value="${k}" ${m.che===k?'selected':''}>${ic} ${t}</option>`).join('');
    return `<div class="kc-dong" style="--thut:${d*18}px"><div class="kc-ten"><b class="mot-dong">${IC_DV[o.loai]||'•'} ${esc(o.name)}</b><div class="phu">${esc(o.loai)}${m.rieng?' · <b>đã chỉnh</b>':' · mặc định'}</div></div>
      <div class="kc-chon">${sua?`<select class="o-nhap" onchange="doiCheKenh('${o.id}',this.value)">${opt}</select>`:`<b>${CHE_KENH[m.che].join(' ')}</b>`}
        ${m.che!=='khoa'?(sua?`<select class="o-nhap" title="Ai được dùng @Tất cả trong kênh này" onchange="doiTatCaKenh('${o.id}',this.value)">${Object.entries(TAT_CA_AI).map(([k,t])=>`<option value="${k}" ${(o.tatCa||'')===k?'selected':''}>📢 @Tất cả: ${t}</option>`).join('')}</select>`:`<span>📢 @Tất cả: ${TAT_CA_AI[o.tatCa||'']}</span>`):''}
        ${sua?`<select class="o-nhap" title="Ai nhận chỉ đạo được Triển khai tiếp cho người khác" onchange="doiTKKenh('${o.id}',this.value)">${Object.entries(TK_AI).map(([k,t])=>`<option value="${k}" ${(o.tk||'')===k?'selected':''}>↘ Triển khai: ${t}</option>`).join('')}</select>`:`<span>↘ Triển khai: ${TK_AI[o.tk||'']}</span>`}
        ${m.che==='dh'?(sua?`<select class="o-nhap" onchange="doiDenKenh('${o.id}',this.value)">${Object.entries(DEN_KENH).map(([k,t])=>`<option value="${k}" ${m.den===k?'selected':''}>${t}</option>`).join('')}</select>`:`<span>${DEN_KENH[m.den]}</span>`):''}</div>
      <div class="kc-so">${m.che==='khoa'?'<span class="nhan">không ai nhắn</span>':`<button class="nut nho" onclick="xemNguoiKenh('${o.id}')">👁 ${n} người</button>`}${sua&&m.rieng?` <button class="nut nho" title="Trả về mặc định" onclick="doiCheKenh('${o.id}','')">↺</button>`:''}</div></div>`
      + con(o.id).filter(c=>pv.includes(c.id)).map(c=>dong(c,d+1)).join(''); };
  return `<div class="the"><div class="kiem" style="margin-bottom:10px">💡 <b>Kênh chat đơn vị là gì?</b> Mỗi công ty, ngành, khối, đơn vị, phòng trong sơ đồ tổ chức tự có 1 kênh chat — không cần ai thêm người. Ở đây chọn <b>ai được thấy và nhắn</b> trong từng kênh:
      <ul style="margin:6px 0 0 18px;padding:0">
      <li>🔒 <b>Khoá – không chat</b>: kênh ẩn, không ai nhắn (người có quyền “Xem tất cả” vẫn đọc lại tin cũ). Dùng cho cấp Công ty: chỉ đạo đi theo Ngành / Đơn vị, thông báo toàn thể đăng ở Bảng tin.</li>
      <li>🔐 <b>Điều hành – chỉ lãnh đạo</b>: người thuộc thẳng cấp đó (ban giám đốc, thư ký…) + trưởng/phó các cấp trực thuộc. Ô thứ hai cho mở rộng xuống sâu hơn: <i>giám đốc/phó các ngành, đơn vị bên dưới</i> hoặc <i>trưởng/phó mọi phòng bên dưới</i>. Nhân viên không thấy.</li>
      <li>👥 <b>Mọi người trong đơn vị</b>: tất cả nhân viên của cấp đó và các cấp dưới (phòng / phân xưởng mặc định là kiểu này).</li>
      <li>📢 <b>@Tất cả</b> (báo mọi người trong kênh, kể cả người đã tắt báo): mặc định <b>chỉ lãnh đạo</b> (trưởng / phó đơn vị, cấp trên) dùng được; chọn <b>Mọi thành viên</b> để nhân viên cũng dùng được.</li>
      <li>↘ <b>Triển khai chỉ đạo</b>: mặc định <b>mọi người nhận chỉ đạo</b> trong đơn vị được giao tiếp cho đồng nghiệp / cấp dưới (trong phạm vi của người chỉ đạo, không giao ngược cấp trên); chọn <b>chỉ trưởng / phó</b> nếu muốn hạn chế.</li></ul>
      <div style="margin-top:6px"><b>Cách chỉnh:</b> (1) tìm dòng đơn vị → (2) chọn kiểu kênh ở ô đầu → (3) nếu là “Điều hành”, chọn tới cấp nào ở ô thứ hai → (4) bấm <b>👁 N người</b> xem đúng danh sách chưa. Lưu ngay, ghi vào Nhật ký; ↺ = trả về mặc định.
      Người đứng đầu cấp trên luôn xem được kênh cấp dưới. Đổi trưởng / phó ở tab 🏢 Sơ đồ tổ chức thì danh sách tự đổi theo.</div></div>
    ${sua?'':'<div class="ghi-chu" style="margin-bottom:8px">Bạn chỉ xem; chỉnh kênh cần quyền “Sửa sơ đồ tổ chức”.</div>'}
    <div class="kc-bang">${dong(O(goc),0)}</div></div>${theTKMoRong()}`; }
/* bản 225: triển khai mở rộng theo chỉ đạo BGĐ / Chủ tịch (cfgCD trong chat.js) */
function theTKMoRong(){ const c=cfgCD(), sua=laQTHT(), dvOpt=S.org.filter(o=>!o.parent||con(o.id).length).map(o=>`<option value="${o.id}" ${c.dv===o.id?'selected':''}>${esc(o.name)}</option>`).join('');
  return `<div class="the"><h2>↘ Triển khai chỉ đạo của BGĐ / Chủ tịch ra các đơn vị</h2>
    <div class="ghi-chu">Trưởng / phó các phòng thuộc đơn vị dưới đây, khi <b>triển khai một chỉ đạo do BGĐ hoặc Chủ tịch HĐQT giao</b>, được giao cho người ở <b>mọi đơn vị</b> (trừ BGĐ, HĐQT và cấp trên của mình). Không có chỉ đạo của BGĐ / Chủ tịch thì chỉ giao cho cấp dưới như cũ.</div>
    <div class="hang" style="margin-top:8px;flex-wrap:wrap"><label><input type="checkbox" ${c.bat?'checked':''} ${sua?'':'disabled'} onchange="doiCfgCD('bat',this.checked)"> <b>Bật</b></label>
      <span>Đơn vị:</span><select class="o-nhap" ${sua?'':'disabled'} onchange="doiCfgCD('dv',this.value)">${dvOpt}</select></div>
    <div class="hang" style="margin-top:10px;flex-wrap:wrap"><label><input type="checkbox" ${c.qtLD?'checked':''} ${sua?'':'disabled'} onchange="doiCfgCD('qtLD',this.checked)"> Tài khoản <b>quản trị không giữ chức</b> được chỉ đạo BGĐ / HĐQT</label></div>
    <div class="ghi-chu">Mặc định <b>tắt</b> (bản 286): tài khoản quản trị chỉ đạo được mọi người <b>trừ</b> Chủ tịch HĐQT, TGĐ, Phó TGĐ. Không ai chỉ đạo được cấp trên của mình.</div>
    ${sua?'':'<div class="ghi-chu">Chỉ quản trị hệ thống chỉnh được.</div>'}</div>`; }
function doiCfgCD(k,v){ if(!laQTHT()){ toast('Chỉ quản trị hệ thống chỉnh được'); return; } S.cauHinhCD=Object.assign({},cfgCD(),{[k]:v});
  ghiNK(k==='qtLD'?`Quản trị không giữ chức chỉ đạo BGĐ / HĐQT: ${v?'cho phép':'chặn'}`:`Triển khai mở rộng theo chỉ đạo BGĐ / CT: ${k==='bat'?(v?'bật':'tắt'):'đơn vị '+((O(v)||{}).name||v)}`); luu(); ve(); toast('Đã lưu'); }
function doiCheKenh(id,che){ if(!coQuyen(toi(),'toChuc')||!phamViQT().includes(id)) return; const o=O(id);
  if(!che){ delete o.kenh; delete o.kenhDen; } else { o.kenh=che; if(che==='dh') o.kenhDen=o.kenhDen||cheMacDinh(o).den||'truc'; else delete o.kenhDen; }
  ghiNK(`Kênh chat ${o.name}: ${che?CHE_KENH[che][1]:'trả về mặc định ('+CHE_KENH[cheMacDinh(o).che][1]+')'}`); luu(); ve(); toast('Đã lưu: '+moTaKenh(o)); }
function doiTatCaKenh(id,v){ if(!coQuyen(toi(),'toChuc')||!phamViQT().includes(id)) return; const o=O(id);   /* bản 196 */
  if(v==='tv') o.tatCa='tv'; else delete o.tatCa; ghiNK(`Kênh chat ${o.name}: @Tất cả – ${TAT_CA_AI[v||'']}`); luu(); ve(); toast('Đã lưu: @Tất cả – '+TAT_CA_AI[v||'']); }
function doiTKKenh(id,v){ if(!coQuyen(toi(),'toChuc')||!phamViQT().includes(id)) return; const o=O(id);   /* bản 199 */
  if(v==='ld') o.tk='ld'; else delete o.tk; ghiNK(`Kênh chat ${o.name}: Triển khai chỉ đạo – ${TK_AI[v||'']}`); luu(); ve(); toast('Đã lưu: Triển khai – '+TK_AI[v||'']); }
function doiDenKenh(id,den){ if(!coQuyen(toi(),'toChuc')||!phamViQT().includes(id)) return; const o=O(id);
  o.kenh='dh'; o.kenhDen=den; ghiNK(`Kênh chat ${o.name}: điều hành, ${DEN_KENH[den].replace(/^\+ /,'thêm ')}`); luu(); ve(); toast('Đã lưu'); }
function xemNguoiKenh(id){ const o=O(id), ds=thanhVienDV(id).map(U).sort((a,b)=>thuTu(a.org)-thuTu(b.org)||a.name.localeCompare(b.name,'vi'));
  hopNho(`<div class="hoi-noi"><b>👁 Ai thấy kênh ${esc(o.name)}</b> (${ds.length} người)<div style="margin-top:4px">${esc(moTaKenh(o))}.</div></div>
    <div style="max-height:calc(55vh / var(--cz,1));overflow:auto">${ds.map(u=>`<div class="hang" style="padding:5px 0;border-bottom:1px solid var(--vien)">${anh(u,26)}<div style="min-width:0"><div class="mot-dong"><b>${esc(u.name)}</b> · ${esc(u.title||'')}</div><div class="mot-dong" style="font-size:13px">${esc(tenNgan(O(u.org)))}</div></div></div>`).join('')||'<div>Chưa có ai.</div>'}</div>
    <div class="ghi-chu">Ngoài danh sách này: người đứng đầu cấp trên và người có quyền “Xem tất cả” cũng xem được.</div>
    <div class="hang phai-hang"><button class="nut to chinh" onclick="dongHopNho()">Đóng</button></div>`); }

/* ---------- 3. Vai trò × quyền ---------- */
/* bản 49: VAI TRÒ dễ dùng — 3 cách xem:
   🛡️ Theo vai trò: chọn vai bên trái → quyền theo nhóm nghiệp vụ (bật / tắt) + người giữ vai (gán / gỡ ngay tại chỗ)
   👤 Tra theo người: gõ tên → vai đang giữ (bật / tắt) + quyền có được, từ vai nào + quyền theo vị trí
   ▦ Bảng tổng: ma trận gọn, cột quyền cố định khi cuộn ngang */
function tabVaiTro(){ const sua=laQTHT(); UI.vtXem=UI.vtXem||'vai';
  const seg=[['vai','🛡️ Theo vai trò'],['nguoi','👤 Tra quyền theo người'],['bang','▦ Bảng tổng']].map(([k,t])=>`<button class="nut ${UI.vtXem===k?'chinh':''}" onclick="UI.vtXem='${k}';ve()">${t}</button>`).join('');
  setTimeout(()=>{ if($('#vt-goiy')) veGoiYVai(UI.vtChon); if($('#vtn-goiy')) veGoiYNguoi(); },0);
  return `<div class="hang vt-seg">${seg}</div>`+vtQTHT(sua)+({vai:vtTheoVai,nguoi:vtTheoNguoi,bang:vtBang}[UI.vtXem]||vtTheoVai)(sua)+vtViTri(); }
/* bản 218: khung "Quyền hệ thống chỉ cho đơn vị quản trị" – chọn đơn vị, liệt kê người giữ vai có quyền hệ thống nhưng KHÔNG có hiệu lực */
function vtQTHT(sua){ const dv=dvQTHT(), c=S.cauHinhQT||{}, ten=k=>(QUYEN.find(q=>q[0]===k)||[,k])[1];
  const ngoai=S.users.filter(u=>u.trangThai!=='khoa'&&vaiCua(u).some(v=>v.quyen.some(k=>Q_HT.includes(k)))&&!trongDVQTHT(u));
  const chon=sua&&laQTHT()?`<select class="o-nhap" style="max-width:340px" onchange="doiDVQTHT(this.value)"><option value="*" ${!dv?'selected':''}>Ai được gán vai đều dùng được (mặc định)</option>${S.org.filter(o=>o.loai!=='Khối').map(o=>`<option value="${o.id}" ${dv===o.id?'selected':''}>${esc(tenNgan(o))}</option>`).join('')}</select>`:`<b>${dv?esc(tenNgan(O(dv))):'không giới hạn'}</b>`;
  return `<div class="the" style="margin:8px 0;border-left:4px solid #c62828"><b>🔒 Quyền quản trị (tài khoản, sao lưu) có hiệu lực với:</b> ${chon} · <b>tài khoản admin luôn có đủ quyền quản trị và xem toàn hệ thống</b>.
    <div style="margin-top:4px">Gồm: ${Q_HT.map(k=>'<b>'+esc(ten(k))+'</b>').join(', ')}. ${dv?'Gán cho người ngoài đơn vị này thì <b>không có tác dụng</b>.':'Chỉ người được gán vai có quyền này mới quản trị được. <b>Xem & điều hành toàn hệ thống</b> không bị giới hạn (BGĐ, Chủ tịch giữ để theo dõi mọi đơn vị).'}</div>
    ${dv&&ngoai.length?`<div style="margin-top:4px"><b>Đang giữ nhưng không có hiệu lực (${ngoai.length}):</b> ${ngoai.map(u=>esc(u.name)).join(', ')}</div>`:''}</div>`; }
function doiDVQTHT(v){ if(!laQTHT()){ toast('Chỉ quản trị hệ thống đổi được'); return; } const cu=dvQTHT();
  S.cauHinhQT=Object.assign({},S.cauHinhQT||{},{dv:v}); if(!laQTHT()){ S.cauHinhQT.dv=cu||'*'; toast('Bạn không thuộc đơn vị này – sẽ mất quyền quản trị. Chọn đơn vị có bạn.'); ve(); return; }
  ghiNK('Quyền hệ thống chỉ có hiệu lực với: '+(v==='*'?'không giới hạn':tenNgan(O(v)))); luu(); ve(); toast('Đã lưu'); }
const demVai = v => S.users.filter(u=>(u.vai||[]).includes(v.id)).length;
function vtNhomQuyen(co, sua, onDoi, nguon){ const khac=QUYEN.map(q=>q[0]).filter(k=>!NHOM_QUYEN.some(n=>n[1].includes(k)));
  return NHOM_QUYEN.concat(khac.length?[['Khác',khac]]:[]).map(([ten,ks])=>`<div class="vt-nhom"><div class="vt-nhom-t">${ten}</div>${ks.map(k=>{ const q=QUYEN.find(x=>x[0]===k); if(!q) return ''; const c=co(k);
    return `<label class="vt-q ${c?'on':''} ${sua?'':'xem'}"><input type="checkbox" ${c?'checked':''} ${sua?'':'disabled'} ${onDoi?`onchange="${onDoi(k)}"`:''}><div><b>${q[1]}</b>${Q_RONG.includes(k)?' <span class="nhan do">quyền rộng</span>':''}${nguon&&c?` <span class="nhan xanh">${esc(nguon(k))}</span>`:''}<div>${q[2]}</div></div></label>`; }).join('')}</div>`).join(''); }
function vtTheoVai(sua){ if(!VT(UI.vtChon)) UI.vtChon=(S.vaiTro[0]||{}).id; const v=VT(UI.vtChon);
  const ds=`<div class="vt-ds"><div class="vt-ds-t">Vai trò (${S.vaiTro.length})</div>${S.vaiTro.map(r=>`<button class="vt-the ${r.id===UI.vtChon?'on':''}" onclick="UI.vtChon='${r.id}';UI.vtTim='';ve()"><b>${esc(r.ten)}</b><span>${demVai(r)} người · ${r.quyen.filter(k=>QUYEN.some(q=>q[0]===k)).length} quyền${r.dv?' · đơn vị gán':''}</span></button>`).join('')}
    ${sua?'<button class="nut" style="width:100%;margin-top:6px" onclick="themVai()">＋ Thêm vai trò</button>':''}</div>
    <select class="o-nhap vt-chon" onchange="UI.vtChon=this.value;UI.vtTim='';ve()">${S.vaiTro.map(r=>`<option value="${r.id}" ${r.id===UI.vtChon?'selected':''}>🛡️ ${esc(r.ten)} – ${demVai(r)} người</option>`).join('')}</select>`;
  if(!v) return `<div class="vt-khung">${ds}<div class="the">Chưa có vai trò nào.</div></div>`;
  const nguoi=S.users.filter(u=>(u.vai||[]).includes(v.id)), gan=ganDuocVai(v), soQ=v.quyen.filter(k=>QUYEN.some(q=>q[0]===k)).length;
  return `<div class="vt-khung">${ds}<div class="the vt-ct">
    <div class="hang" style="flex-wrap:wrap;gap:8px"><h2 style="margin:0">🛡️ ${esc(v.ten)}</h2>${v.he?'<span class="nhan trang">vai trò có sẵn</span>':''}
      ${sua?`<span class="hang" style="margin-left:auto;gap:6px;flex-wrap:wrap"><button class="nut nho" onclick="doiTenVai('${v.id}')">✏️ Đổi tên</button><button class="nut nho" onclick="nhanBanVai('${v.id}')">⧉ Nhân bản</button>${v.he?'':`<button class="nut nho" onclick="xoaVai('${v.id}')">🗑 Xoá</button>`}</span>`:''}</div>
    <div style="margin-top:4px">Đang bật <b>${soQ}/${QUYEN.length}</b> quyền · <b>${nguoi.length}</b> người giữ. ${sua?'Bấm vào dòng quyền để bật / tắt — lưu ngay, ghi nhật ký.':'Chỉ Quản trị hệ thống sửa được quyền của vai trò.'}</div>
    ${sua?`<label class="vt-q ${v.dv?'on':''}" style="margin-top:10px"><input type="checkbox" ${v.dv?'checked':''} onchange="doiVaiDV('${v.id}',this.checked)"><div><b>Cho quản trị đơn vị tự gán vai trò này</b><div>Bật: quản trị từng đơn vị gán vai này cho người trong đơn vị mình (VD văn thư, kế toán thanh toán). Tắt: chỉ Quản trị hệ thống gán.</div></div></label>`:''}
    <h3>Người giữ vai trò (${nguoi.length})</h3>
    <div class="hang" style="flex-wrap:wrap;gap:6px">${nguoi.map(u=>`<span class="nhan den vt-ng"><a onclick="moSuaTK('${u.id}')">${esc(u.name)}</a> · ${esc(tenNgan(O(u.org)||{}))}${u.trangThai==='khoa'?' (khoá)':''}${gan&&suaDuocNguoi(u)?` <a title="Gỡ vai trò" onclick="goVai('${u.id}','${v.id}')">✕</a>`:''}</span>`).join('')||'<span>Chưa có ai.</span>'}</div>
    ${gan?`<input class="o-nhap" style="margin-top:8px" placeholder="＋ Gán vai trò này cho người: gõ tên, chức vụ, phòng…" value="${esc(UI.vtTim||'')}" oninput="UI.vtTim=this.value;veGoiYVai('${v.id}')"><div id="vt-goiy" class="ds-nhan" style="max-height:260px;margin-top:4px"></div>`
      :'<div class="ghi-chu" style="margin-top:6px">Vai trò này chỉ Quản trị hệ thống gán.</div>'}
    <h3>Quyền của vai trò</h3>${vtNhomQuyen(k=>v.quyen.includes(k), sua, k=>`doiQuyen('${v.id}','${k}',this.checked)`)}
  </div></div>`; }
function veGoiYVai(vid){ const v=VT(vid), o=$('#vt-goiy'); if(!v||!o) return; const q=(UI.vtTim||'').trim(); if(!q){ o.innerHTML=''; return; }
  const ds=S.users.filter(u=>!(u.vai||[]).includes(vid)&&suaDuocNguoi(u)&&khopTim(u.name+' '+(u.title||'')+' '+(O(u.org)||{}).name+' '+(u.tk||''),q)).sort((a,b)=>khopTim(b.name,q)-khopTim(a.name,q)).slice(0,8);
  o.innerHTML=ds.map(u=>`<div class="muc-tag" onclick="ganVai('${u.id}','${vid}')">${anh(u,26)}<div style="flex:1;min-width:0"><b>${esc(u.name)}</b><div>${esc(u.title||'')} · ${esc(tenNgan(O(u.org)||{}))}</div></div><span class="nut nho">＋ Gán</span></div>`).join('')||'<div style="padding:8px">Không thấy người phù hợp trong phạm vi bạn quản trị.</div>'; }
function ganVai(uid,vid){ const u=U(uid), v=VT(vid); if(!u||!v||!ganDuocVai(v)||!suaDuocNguoi(u)){ toast('Không đủ quyền gán'); return; }
  u.vai=[...new Set((u.vai||[]).concat(vid))]; ghiNK(`Gán vai trò ${v.ten} cho ${u.name}`); UI.vtTim=''; luu(); ve(); toast(`Đã gán ${v.ten} cho ${u.name}`); }
function goVai(uid,vid){ const u=U(uid), v=VT(vid); if(!u||!v) return;
  hoi(`Gỡ vai trò “${v.ten}” của ${u.name}?`,()=>{ const cu=u.vai.slice(); u.vai=u.vai.filter(x=>x!==vid);
    if(!S.users.some(x=>coQuyen(x,'taiKhoan'))){ u.vai=cu; toast('Phải còn ít nhất 1 người quản lý tài khoản toàn hệ thống'); return; }
    if(u.id===S.me&&v.quyen.includes('taiKhoan')&&!coQuyen(u,'taiKhoan')){ u.vai=cu; toast('Không tự gỡ quyền quản trị của chính mình'); return; }
    ghiNK(`Gỡ vai trò ${v.ten} của ${u.name}`); luu(); ve(); toast('Đã gỡ'); }); }
function datVai(uid,vid,bat){ if(bat) ganVai(uid,vid); else { goVai(uid,vid); ve(); } }
function doiTenVai(vid){ const v=VT(vid); hopNho(`<div class="hoi-noi"><b>Đổi tên vai trò</b></div><input id="vt-ten" class="o-nhap" value="${esc(v.ten)}">
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="luuTenVai('${vid}')">Lưu</button></div>`); setTimeout(()=>$('#vt-ten')?.select(),30); }
function luuTenVai(vid){ const v=VT(vid), t=$('#vt-ten').value.trim().slice(0,60); if(!t){ toast('Nhập tên'); return; } dongHopNho(); if(t===v.ten) return;
  ghiNK(`Đổi tên vai trò ${v.ten} → ${t}`); v.ten=t; luu(); ve(); }
function nhanBanVai(vid){ const v=VT(vid), id=uid('v'); S.vaiTro.push({id,ten:v.ten+' (bản sao)',quyen:v.quyen.slice(),he:false,dv:!!v.dv}); UI.vtChon=id; ghiNK('Nhân bản vai trò '+v.ten); luu(); ve(); toast('Đã nhân bản – đổi tên và chỉnh quyền'); }
function vtTheoNguoi(sua){ const u=U(UI.vtNguoi);
  let h=`<div class="the"><h2 style="margin-top:0">👤 Tra quyền theo người</h2><input class="o-nhap" placeholder="Gõ tên, tài khoản, chức vụ hoặc phòng…" value="${esc(UI.vtNTim||'')}" oninput="UI.vtNTim=this.value;veGoiYNguoi()"><div id="vtn-goiy" class="ds-nhan" style="max-height:260px;margin-top:4px"></div></div>`;
  if(!u) return h+'<div class="ghi-chu" style="margin-top:8px">Chọn một người để xem họ đang giữ vai trò nào, có quyền gì và quyền đó đến từ đâu.</div>';
  const vs=vaiCua(u), sDuoc=suaDuocNguoi(u), khoa=u.trangThai==='khoa', dau=S.org.filter(o=>o.head===u.id);
  h+=`<div class="the" style="margin-top:12px"><div class="hang" style="gap:10px;flex-wrap:wrap">${anh(u,40)}<div><h2 style="margin:0">${esc(u.name)}</h2><div>${esc(u.title||'')} · ${esc((O(u.org)||{}).name||'')}${khoa?' · <span class="nhan do">đã khoá – không có quyền nào</span>':''}</div></div>
      <button class="nut" style="margin-left:auto" onclick="moSuaTK('${u.id}')">✏️ Sửa tài khoản</button><button class="nut" onclick="UI.vtNguoi=null;ve()">✕ Bỏ chọn</button></div>
    <h3>Vai trò đang giữ (${vs.length})</h3><div class="vt-vai-chon">${S.vaiTro.map(v=>{ const co=(u.vai||[]).includes(v.id), duoc=sDuoc&&ganDuocVai(v);
      return `<label class="nut ${co?'chinh':''} ${duoc?'':'mo'}"><input type="checkbox" ${co?'checked':''} ${duoc?'':'disabled'} onchange="datVai('${u.id}','${v.id}',this.checked)"> ${esc(v.ten)}</label>`; }).join('')}</div>
    ${sDuoc?'':'<div class="ghi-chu">Người này ngoài phạm vi bạn quản trị – chỉ xem.</div>'}
    <h3>Quyền theo vị trí (tự có, không cần gán)</h3><ul style="margin:0;padding-left:20px;line-height:1.6">
      ${dau.map(o=>`<li>Trưởng <b>${esc(o.name)}</b>: giao & theo dõi việc người bên dưới, nhận công văn gửi ${esc(tenNgan(o))}, duyệt phản hồi, đánh giá KPI cấp dưới.</li>`).join('')}
      ${typeof laBGDCty==='function'&&laBGDCty(u.id)?'<li><b>Ban Giám đốc Công ty</b>: mời người mọi đơn vị vào nhóm chat, ký văn bản Công ty.</li>':''}
      <li>Mọi người: chat, việc của mình, công văn gửi tới đơn vị mình, thẻ KPI của mình, chữ ký cá nhân.</li></ul>
    <h3>Quyền theo vai trò</h3>${vtNhomQuyen(k=>!khoa&&vs.some(v=>v.quyen.includes(k)), false, null, k=>'từ: '+vs.filter(v=>v.quyen.includes(k)).map(v=>v.ten).join(', '))}</div>`;
  return h; }
function veGoiYNguoi(){ const o=$('#vtn-goiy'); if(!o) return; const q=(UI.vtNTim||'').trim(); if(!q){ o.innerHTML=''; return; }
  const ds=S.users.filter(u=>khopTim(u.name+' '+(u.title||'')+' '+(O(u.org)||{}).name+' '+(u.tk||''),q)).sort((a,b)=>khopTim(b.name,q)-khopTim(a.name,q)).slice(0,8);
  o.innerHTML=ds.map(u=>`<div class="muc-tag" onclick="UI.vtNguoi='${u.id}';UI.vtNTim='';ve()">${anh(u,26)}<div style="flex:1;min-width:0"><b>${esc(u.name)}</b><div>${esc(u.title||'')} · ${esc(tenNgan(O(u.org)||{}))} · ${vaiCua(u).map(v=>esc(v.ten)).join(', ')||'chưa có vai trò'}</div></div><span class="nut nho">Xem</span></div>`).join('')||'<div style="padding:8px">Không thấy ai.</div>'; }
function vtBang(sua){
  return `<div class="the"><div class="dau-the"><h2>▦ Bảng tổng quyền × vai trò</h2>${sua?'<div class="phai"><button class="nut chinh" onclick="themVai()">＋ Thêm vai trò</button></div>':''}</div>
    <div class="ghi-chu" style="margin-bottom:8px">Nhìn toàn cảnh; cột quyền đứng yên khi cuộn ngang. Rê chuột lên tên quyền để xem giải thích. ${sua?'Bấm ô để bật / tắt.':''}</div>
    <div class="vt-bang-cuon"><table class="vt-bang"><thead><tr><th>Quyền</th>${S.vaiTro.map(v=>`<th><a onclick="UI.vtXem='vai';UI.vtChon='${v.id}';ve()">${esc(v.ten)}</a><small>${demVai(v)} người</small></th>`).join('')}</tr></thead>
    <tbody>${NHOM_QUYEN.map(([ten,ks])=>`<tr class="vt-bang-nhom"><td colspan="${S.vaiTro.length+1}">${ten}</td></tr>`+ks.map(k=>{ const q=QUYEN.find(x=>x[0]===k); if(!q) return '';
      return `<tr><td title="${esc(q[2])}">${q[1]}${Q_RONG.includes(k)?' <span class="chu-do">●</span>':''}</td>${S.vaiTro.map(v=>`<td class="o"><input type="checkbox" ${v.quyen.includes(k)?'checked':''} ${sua?'':'disabled'} onchange="doiQuyen('${v.id}','${k}',this.checked)" aria-label="${esc(v.ten)} – ${q[1]}"></td>`).join('')}</tr>`; }).join('')).join('')}</tbody></table></div>
    <div class="ghi-chu" style="margin-top:6px"><span class="chu-do">●</span> quyền rộng – chỉ bật cho vai thật cần.</div></div>`; }
function vtViTri(){ return `<div class="the" style="margin-top:12px"><h2 style="margin-top:0">Quyền theo vị trí (tự động, không cần gán)</h2><ul style="margin:0;padding-left:20px;line-height:1.6">
      <li><b>Trưởng đơn vị / phòng</b> (chọn ở Sơ đồ tổ chức): giao và theo dõi việc của người bên dưới, nhận công văn nội bộ gửi đơn vị, giao người phản hồi, duyệt phản hồi, đánh giá KPI cấp dưới.</li>
      <li><b>Người được chọn ký</b> trên công văn, tờ trình, đề nghị: ký & duyệt văn bản đó.</li>
      <li><b>Ban Giám đốc Công ty</b> và người thuộc <b>Cơ quan Công ty</b>: mời người mọi đơn vị vào nhóm chat; lãnh đạo đơn vị mời trong đơn vị mình, cứ thế xuống cấp.</li>
      <li><b>Mọi người</b>: chat, việc của mình, công văn gửi tới đơn vị mình, thẻ KPI của mình, chữ ký cá nhân.</li></ul></div>`; }
function doiQuyen(v,k,bat){ const r=VT(v), cu=r.quyen.slice(); r.quyen=bat?[...new Set(r.quyen.concat(k))]:r.quyen.filter(x=>x!==k);
  if(!S.users.some(u=>coQuyen(u,'taiKhoan'))){ r.quyen=cu; toast('Phải còn ít nhất 1 người quản lý tài khoản toàn hệ thống'); ve(); return; }
  ghiNK(`${bat?'Bật':'Tắt'} quyền “${QUYEN.find(q=>q[0]===k)[1]}” cho vai trò ${r.ten}`); luu(); ve(); }
function doiVaiDV(v,bat){ const r=VT(v); r.dv=bat; ghiNK(`${bat?'Cho':'Không cho'} quản trị đơn vị gán vai trò ${r.ten}`); luu(); ve(); }
function themVai(){ hoiLyDo('Tên vai trò mới (VD Thư ký giám đốc, Thủ quỹ…)', ten=>{ const id=uid('v'); S.vaiTro.push({id,ten,quyen:[],he:false,dv:false}); UI.vtChon=id; UI.vtXem='vai'; ghiNK('Thêm vai trò '+ten); luu(); ve(); toast('Đã thêm vai trò – bật quyền và gán người'); }); }
function xoaVai(v){ const r=VT(v), n=S.users.filter(u=>u.vai.includes(v)).length;
  hoi(`Xoá vai trò ${r.ten}?${n?' '+n+' người đang giữ sẽ bị gỡ vai trò này.':''}`,()=>{ const tr=boThungRac('vai',r,r.ten,{users:S.users.filter(u=>u.vai.includes(v)).map(u=>u.id)}); S.users.forEach(u=>u.vai=u.vai.filter(x=>x!==v)); choPhepXoaDB('vaiTro',v); S.vaiTro=S.vaiTro.filter(x=>x.id!==v); ghiNK('Xoá vai trò '+r.ten); luu(); ve(); toastHoanTac('Đã xoá vai trò '+r.ten,tr); }); }

/* ---------- 4. Nhật ký ---------- */
function tabNhatKy(){ const ds=(S.nkQT||[]).slice(0,200);
  return `<div class="the"><h2 style="margin-top:0">Nhật ký quản trị</h2><div class="ghi-chu" style="margin-bottom:8px">Mọi thao tác tạo / sửa / khoá tài khoản, đổi quyền, sửa sơ đồ tổ chức đều ghi lại, không xoá được.</div>
    <div class="nhat-ky-cv">${ds.map(l=>`<div>${gioVN(l.at)} · <b>${esc((U(l.u)||{name:l.u}).name)}</b>: ${esc(l.t)}</div>`).join('')||'Chưa có.'}</div></div>`; }
/* bản 61: THAY NGƯỜI ĐỨNG ĐẦU — anh yêu cầu hộp đẹp hơn + chọn chức danh mới cho người bị thay:
   chuyển xuống Phó · ở lại với chức danh khác · điều chuyển đơn vị khác · nghỉ việc (khoá tài khoản) · chưa quyết.
   Dùng chung 3 chỗ đổi trưởng: Kiêm nhiệm, Sơ đồ tổ chức (sửa đơn vị), Tài khoản (đánh dấu làm trưởng). */
let _thayOk=false;
function hopThayTruong(oid,cuId,moiTen,tiep){ const o=O(oid), cu=U(cuId); if(!o||!cu){ tiep(); return; }
  const trongDV=cu.org===o.id, chucPho=(CHUC_KIEM.pho[o.loai]||'Phó')+' '+tenNgan(o), viec=S.tasks.filter(t=>laNguoiLam(t,cuId)&&!['xong','huy'].includes(t.status)).length;
  const dauKhac=S.org.filter(x=>x.head===cuId&&x.id!==oid), pv=phamViQT();
  const lc=(v,ic,t,mo,them='')=>`<label class="thay-lc"><input type="radio" name="thay" value="${v}" ${v===(trongDV?'pho':'giu')?'checked':''} onchange="doiThayLC()"><span class="thay-ic">${ic}</span><span class="thay-nd"><b>${t}</b><span>${mo}</span>${them}</span></label>`;
  hopNho(`<div class="thay-dau"><h2>🔁 Thay người đứng đầu</h2><div><b>${esc(o.name)}</b></div></div>
    <div class="thay-doi"><div class="thay-ng cu">${anh(cu,38)}<div><b>${esc(cu.name)}</b><span>${esc(cu.title||'')}</span></div></div><span class="thay-mui">➜</span>
      <div class="thay-ng moi"><span class="thay-ic">👤</span><div><b>${esc(moiTen||'(bỏ trống)')}</b><span>người đứng đầu mới</span></div></div></div>
    <div class="thay-hoi">Sau khi thay, <b>${esc(cu.name)}</b> sẽ:</div>
    <div class="thay-ds">
      ${lc('pho','🔽',`Chuyển xuống ${esc(chucPho)}`,trongDV?'Ở lại đơn vị, đổi chức danh thành Phó; vẫn thấy việc, kênh chat như lãnh đạo đơn vị.':'Thôi trưởng, giữ vị trí phó kiêm nhiệm ở đơn vị này.')}
      ${trongDV?lc('doi','✏️','Ở lại đơn vị, chức danh khác','Ví dụ: Cố vấn, Chuyên viên cao cấp.',`<input id="thay-cd" class="o-nhap" placeholder="Chức danh mới" value="">`):''}
      ${lc('chuyen','➡️','Điều chuyển sang đơn vị khác','Chọn đơn vị và chức danh mới.',`<select id="thay-dv" class="o-nhap">${danhSachDV(pv.filter(id=>id!==oid),null,'— Chọn đơn vị —')}</select><input id="thay-cd2" class="o-nhap" placeholder="Chức danh ở đơn vị mới">`)}
      ${lc('nghi','🚪','Nghỉ việc / nghỉ hưu','Khoá tài khoản, lưu lý do; lịch sử văn bản, việc vẫn giữ.',`${viec?`<em class="thay-bao">⚠️ Còn <b>${viec}</b> việc đang làm – nên giao lại.</em>`:''}${dauKhac.length?`<em class="thay-bao">⚠️ Vẫn đang đứng đầu ${dauKhac.map(x=>esc(tenNgan(x))).join(', ')} – chọn người thay sau.</em>`:''}`)}
      ${lc('giu','⏸',trongDV?'Chưa quyết – giữ chức danh hiện tại':'Thôi kiêm nhiệm, về đơn vị chính',trongDV?'Chỉ thôi là người đứng đầu, sửa chức danh sau ở Tài khoản.':`Về ${esc(tenNgan(O(cu.org)))} với chức danh ${esc(cu.title||'')}.`)}
    </div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" id="thay-ok">✓ Xác nhận thay</button></div>`);
  $('#hop-nho')?.classList.add('hop-thay'); doiThayLC();
  $('#thay-ok').onclick=()=>{ const v=(document.querySelector('input[name=thay]:checked')||{}).value||'giu'; const ghi=[];
    if(v==='doi'){ const cd=$('#thay-cd').value.trim(); if(!cd){ toast('Ghi chức danh mới'); $('#thay-cd').focus(); return; } cu.title=cd; ghi.push('chức danh '+cd); }
    else if(v==='chuyen'){ const dv=$('#thay-dv').value, cd=$('#thay-cd2').value.trim(); if(!dv){ toast('Chọn đơn vị chuyển đến'); return; } if(!cd){ toast('Ghi chức danh ở đơn vị mới'); $('#thay-cd2').focus(); return; }
      cu.org=dv; cu.title=cd; ghi.push(`chuyển ${tenNgan(O(dv))}, ${cd}`); }
    else if(v==='pho'){ if(trongDV){ cu.title=chucPho; } else { o.pho=(o.pho||[]).filter(x=>x.u!==cuId).concat([{u:cuId,ten:chucPho}]); } ghi.push(chucPho); }
    else if(v==='nghi'){ if(cuId===S.me){ toast('Không tự cho mình nghỉ việc'); return; } if(coQuyen(cu,'taiKhoan')&&!conQTHT(cuId)){ toast(cu.name+' là người quản trị cuối cùng – không khoá được'); return; }
      cu.trangThai='khoa'; cu.khoaLuc=new Date().toISOString(); cu.khoaLyDo='Nghỉ việc (thay người đứng đầu '+tenNgan(o)+')'; cu.nghiViec=homNay(); ghi.push('nghỉ việc, khoá tài khoản'); }
    dongHopNho(); ghiNK(`Thay trưởng ${o.name}: ${cu.name} → ${moiTen||'bỏ trống'}${ghi.length?' · '+cu.name+': '+ghi.join(', '):''}`); tiep(); }; }
function doiThayLC(){ const v=(document.querySelector('input[name=thay]:checked')||{}).value; document.querySelectorAll('.thay-lc').forEach(l=>l.classList.toggle('on',l.querySelector('input').value===v)); }
/* bản 61: cấp HỘI ĐỒNG QUẢN TRỊ trên Công ty CP Phú Tài (anh yêu cầu đưa Chủ tịch nằm trên TGĐ).
   Đơn vị gốc mới HDQT (loại "Hội đồng quản trị", trưởng = Chủ tịch); PT.parent = HDQT; Chủ tịch chuyển về HDQT, thêm vai Ban Giám đốc Công ty.
   Sổ công văn của Chủ tịch vẫn là sổ Công ty (donViPhatHanh dò lên không thấy ⇒ PT). KPI vẫn rã từ PT. */
function diTruHDQT(){ if(O('HDQT')||!O('PT')) return; const ct=U(S.ttrChuTich)||S.users.find(u=>/chủ tịch/i.test(u.title||'')&&u.trangThai!=='khoa');
  S.org.unshift({id:'HDQT',name:'Hội đồng quản trị',vt:'HĐQT',loai:'Hội đồng quản trị',parent:null,head:ct?ct.id:null});
  O('PT').parent='HDQT';
  if(ct){ if(ct.org==='PT') ct.org='HDQT'; ct.vai=ct.vai||[]; if(!ct.vai.includes('bgd')&&VT('bgd')) ct.vai.push('bgd'); } }
