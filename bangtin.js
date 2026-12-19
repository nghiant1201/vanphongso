/* BẢNG TIN NỘI BỘ (mục Văn phòng)
   S.tin = [{id,u,at,loai,pham,tieuDe,noi,anh:[tệp ảnh],files:[tệp],ghim,thich:[uid],bl:[{u,t,at}],xem:[uid],sua}]
   pham = 'PT' (tất cả) hoặc [id đơn vị…] (chỉ người trong các đơn vị đó – kể cả phòng bên dưới – và cấp quản lý thấy).
   Ai đăng được (CHỈ người được gán quyền):
   - quyền 'bangTin'   (Tổng công ty): gửi TẤT CẢ hoặc chọn từng đơn vị;
   - quyền 'bangTinDV' (gán ở cấp đơn vị): gửi cho đơn vị mình, chỉ người trong đơn vị thấy.
   Mọi người: xem, thích, bình luận. */
const LOAI_TIN = {tb:'📢 Thông báo', hd:'🎉 Hoạt động', cm:'🎂 Chúc mừng', td:'🧑‍💼 Tuyển dụng nội bộ', qd:'📘 Quy định – hướng dẫn'};
const TIN = id => (S.tin||[]).find(p=>p.id===id);
const dangTCT = (u=S.me) => coQuyen(u,'bangTin');
/* đơn vị người này đăng được: Tổng công ty → mọi đơn vị (và “Tất cả”); quyền đơn vị → đơn vị của mình */
function dvDangDuoc(u=S.me){ if(U(u).trangThai==='khoa') return [];
  if(dangTCT(u)) return S.org.filter(o=>o.id!=='PT'&&(o.loai==='Đơn vị'||o.parent==='CQ'||o.id==='CQ')).map(o=>o.id);
  if(coQuyen(u,'bangTinDV')){ const g=donViCua(U(u)); return g&&g.id!=='PT'?[g.id]:[(U(u)||{}).org]; } return []; }
const coQuyenDang = (u=S.me) => dangTCT(u) || dvDangDuoc(u).length>0;
const dsPham = p => p.pham==='PT'?['PT']:[].concat(p.pham);
/* ai thấy tin: “Tất cả” → mọi người; tin đơn vị → người trong đơn vị đó (cả phòng bên dưới) + người quản lý đơn vị + quản trị */
function thayBT(p, u=S.me){ if(p.pham==='PT' || p.u===u || laQuanTri(U(u))) return true;
  return dsPham(p).some(id=>cayDuoi(id).includes((U(u)||{}).org) || phamVi(u).includes(id)); }
/* người THUỘC phạm vi tin (để gửi thông báo): người trong đơn vị nhận + người đứng đầu cấp trên trực tiếp; quản trị xem được nhưng không bị báo */
function trongPham(p,u){ if(p.pham==='PT') return true; const ql=new Set(); donViDungDau(u).forEach(o=>cayDuoi(o.id).forEach(x=>ql.add(x)));
  return dsPham(p).some(id=>cayDuoi(id).includes((U(u)||{}).org)||ql.has(id)); }
/* bản 236: sửa / gỡ / xoá mục của NGƯỜI KHÁC chỉ Quản trị hệ thống (laQTHT) – xemTatCa (BGĐ) chỉ để xem, điều hành; máy chủ cũng chặn */ 
const suaDuocTin = p => p.u===S.me || laQTHT(toi()) || dangTCT();
const goDuocTin = p => !!p && (p.u===S.me || laQTHT(toi()));   /* bản 207: chỉ người đăng / quản trị gỡ được tin (máy chủ cũng chặn) */
const tinChuaXem = () => (S.tin||[]).filter(p=>thayBT(p)&&p.u!==S.me&&!(p.xem||[]).includes(S.me)).length;
const tenPham = ph => { const d=ph==='PT'?['PT']:[].concat(ph); if(d[0]==='PT') return 'Tất cả – toàn công ty'; const t=d.map(id=>tenNgan(O(id))); return t.length>2?t.slice(0,2).join(', ')+' +'+(t.length-2)+' đơn vị':t.join(', '); };

function trangBangTin(){ S.tin=S.tin||[]; const loc=UI.btLoai||'', pv=UI.btPham||'';
  let ds=S.tin.filter(p=>thayBT(p)).filter(p=>!loc||p.loai===loc).filter(p=>!pv||(pv==='PT'?p.pham==='PT':p.pham!=='PT'))
    .filter(p=>khopTim((p.tieuDe||'')+' '+p.noi+' '+tenNg(p.u),UI.btTim||''));
  ds.sort((a,b)=>(b.ghim?1:0)-(a.ghim?1:0)||b.at.localeCompare(a.at));
  /* mở trang = đã xem các tin đang hiện */
  let doi=false; ds.forEach(p=>{ p.xem=p.xem||[]; if(!p.xem.includes(S.me)){ p.xem.push(S.me); doi=true; } }); if(doi){ luu(); setTimeout(()=>{ $('#menu').innerHTML=veMenu('bangtin'); },0); }
  const ghim=S.tin.filter(p=>thayBT(p)&&p.ghim).sort((a,b)=>b.at.localeCompare(a.at));
  const tim=`<input class="fb-tim" placeholder="🔍 Tìm trên bảng tin…" value="${esc(UI.btTim||'')}" data-tim oninput="UI.btTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)">`;
  return `<div class="fb"><div class="fb-giua">
    ${coQuyenDang()?`<div class="the fb-soan"><div class="fb-soan-dau">${anh(toi(),40)}<button class="fb-o" onclick="moDangTin()">${esc(toi().name.split(' ').slice(-1)[0])} ơi, có tin gì muốn chia sẻ${dangTCT()?'':' với đơn vị'}?</button></div>
      <div class="fb-soan-nut"><button onclick="moDangTin(null,'tb')">📢 Thông báo</button><button onclick="moDangTin(null,'hd')">📷 Ảnh</button><button onclick="moDangTin(null,'cm')">🎂 Chúc mừng</button></div></div>`
      :`<div class="the fb-ghichu">Anh/chị xem, thích và bình luận được. Chỉ người được gán quyền mới đăng tin.</div>`}
    <div class="fb-tim-giua">${tim}</div>
    <div class="fb-loc">${[['','Tất cả'],...Object.entries(LOAI_TIN)].map(([k,t])=>`<button class="${loc===k?'on':''}" onclick="UI.btLoai='${k}';ve()">${t}</button>`).join('')}</div>
    ${ds.map(theTin).join('')||'<div class="the">Chưa có tin nào.</div>'}
  </div>
  <div class="fb-phai">
    <div class="the">${tim}</div>
    <div class="the"><h3>Phạm vi</h3>${[['','🗂️ Mọi tin'],['PT','🏛️ Tin toàn công ty'],['dv','🏭 Tin đơn vị / phòng']].map(([k,t])=>`<a class="fb-muc ${pv===k?'on':''}" onclick="UI.btPham='${k}';ve()">${t}</a>`).join('')}</div>
    ${ghim.length?`<div class="the"><h3>📌 Tin đã ghim</h3>${ghim.map(p=>`<a class="fb-muc" onclick="document.getElementById('tin-${p.id}')?.scrollIntoView({behavior:'smooth',block:'start'})">${esc((p.tieuDe||p.noi).slice(0,60))}</a>`).join('')}</div>`:''}
    <div class="the ghi-chu"><b>Ai đăng được tin?</b><br>• Người có quyền <b>Đăng bảng tin Tổng công ty</b>: gửi tất cả hoặc chọn từng đơn vị.<br>• Người được gán <b>Đăng bảng tin đơn vị</b>: gửi trong đơn vị mình, chỉ người trong đơn vị thấy.<br>Gán quyền ở <a href="#taikhoan">Tài khoản & phân quyền</a>.</div>
  </div></div>`; }

function theTin(p){ const tg=U(p.u), noi=p.noi||'', dai=noi.length>360, mo=(UI.btMo||{})[p.id];
  const thich=p.thich||[], toiThich=thich.includes(S.me), bl=p.bl||[], hienBL=(UI.btBL||{})[p.id]?bl:bl.slice(-2);
  const tenThich=thich.length?(toiThich?'Bạn'+(thich.length>1?` và ${thich.length-1} người khác`:''):tenNg(thich[thich.length-1]).split(' ').slice(-2).join(' ')+(thich.length>1?` và ${thich.length-1} người khác`:'')):'';
  const anhs=(p.anh||[]);
  return `<div class="the fb-tin" id="tin-${p.id}">
    ${p.ghim?'<div class="fb-ghim">📌 Tin đã ghim</div>':''}
    <div class="fb-dau">${anh(tg,40)}<div class="ten"><b class="mot-dong">${esc(tg.name)}</b><div class="phu">${LOAI_TIN[p.loai]||''} · ${gioVN(p.at)}${p.sua?' · đã sửa':''} · <span title="Ai thấy tin này">${p.pham==='PT'?'🏛️':'🏭'} ${esc(tenPham(p.pham))}</span></div></div>
      ${suaDuocTin(p)?`<button class="fb-ba" title="Tuỳ chọn" onclick="menuTin('${p.id}')">⋯</button>`:''}</div>
    ${p.tieuDe?`<div class="fb-tieude">${esc(p.tieuDe)}</div>`:''}
    ${noi?`<div class="fb-noi">${esc(dai&&!mo?noi.slice(0,340)+'…':noi)}${dai?` <a onclick="UI.btMo=UI.btMo||{};UI.btMo['${p.id}']=${!mo};ve()">${mo?'Thu gọn':'Xem thêm'}</a>`:''}</div>`:''}
    ${anhs.length?`<div class="fb-anh n${Math.min(anhs.length,4)}">${anhs.slice(0,4).map((f,i)=>typeof anTepBM==='function'&&anTepBM(f)?`<div class="o-anh" onclick="toast(BAO_KHONG_XEM)"><span>🔒 Tệp bảo mật cao</span></div>`:`<div class="o-anh" onclick="${f.kho?`moTep('${f.kho}')`:f.url?'xemTep(this.querySelector(\'img\').src)':''}">${f.url?`<img src="${urlAnToan(f.url)}" alt="">`:`<span>🖼️ ${esc(f.ten)}</span>`}${i===3&&anhs.length>4?`<b>+${anhs.length-4}</b>`:''}</div>`).join('')}</div>`:''}
    ${(p.files||[]).length?`<div class="fb-tep">${p.files.map(tepHtml).join('')}</div>`:''}
    <div class="fb-dem"><span>${thich.length?`<i class="cx-h cx-like"></i> ${esc(tenThich)}`:''}</span><span>${bl.length?`<a onclick="UI.btBL=UI.btBL||{};UI.btBL['${p.id}']=1;ve()">${bl.length} bình luận</a> · `:''}${(p.xem||[]).length} đã xem</span></div>
    <div class="fb-nut"><button class="${toiThich?'on':''}" onclick="thichTin('${p.id}')"><i class="cx-h cx-like"></i> ${toiThich?'Đã thích':'Thích'}</button><button onclick="$('#bl-${p.id}').focus()">💬 Bình luận</button></div>
    ${bl.length>2&&!(UI.btBL||{})[p.id]?`<a class="fb-xembl" onclick="UI.btBL=UI.btBL||{};UI.btBL['${p.id}']=1;ve()">Xem ${bl.length-2} bình luận trước</a>`:''}
    ${hienBL.map(b=>`<div class="fb-bl">${anh(U(b.u),30)}<div><div class="bong"><b>${esc(tenNg(b.u))}</b><div>${esc(b.t)}</div></div><div class="phu">${gioVN(b.at)}</div></div></div>`).join('')}
    <div class="fb-viet">${anh(toi(),30)}<input id="bl-${p.id}" placeholder="Viết bình luận…" onkeydown="if(event.key==='Enter')guiBL('${p.id}')"><button title="Gửi" onclick="guiBL('${p.id}')">➤</button></div>
  </div>`; }

function thichTin(id){ const p=TIN(id); p.thich=p.thich||[]; const i=p.thich.indexOf(S.me); if(i>=0) p.thich.splice(i,1); else { p.thich.push(S.me); baoTin([p.u],'tin',`${tenNg(S.me)} thích tin: ${p.tieuDe||p.noi.slice(0,50)}`,{k:'tin',id}); } luu(); ve(); }
function guiBL(id){ const o=$('#bl-'+id), t=o.value.trim(); if(!t) return; const p=TIN(id); p.bl=p.bl||[]; p.bl.push({u:S.me,t,at:new Date().toISOString()});
  baoTin([p.u,...p.bl.map(b=>b.u)],'tin',`${tenNg(S.me)} bình luận tin “${(p.tieuDe||p.noi).slice(0,50)}”: ${t.slice(0,60)}`,{k:'tin',id}); luu(); ve(); setTimeout(()=>$('#bl-'+id)?.focus(),30); }
function menuTin(id){ const p=TIN(id);
  hopNho(`<div class="hoi-noi"><b>${esc(p.tieuDe||'Tin')}</b></div><div style="display:flex;flex-direction:column;gap:6px">
    <button class="nut to" onclick="dongHopNho();ghimTinBT('${id}')">${p.ghim?'📌 Bỏ ghim':'📌 Ghim lên đầu'}</button>
    ${p.u===S.me||laQTHT(toi())?`<button class="nut to" onclick="dongHopNho();moDangTin('${id}')">✏️ Sửa tin</button>`:''}
    ${goDuocTin(p)?`<button class="nut to" onclick="dongHopNho();xoaTin('${id}')">🗑 Gỡ tin</button>`:''}<button class="nut to" onclick="dongHopNho()">Đóng</button></div>`); }
function ghimTinBT(id){ const p=TIN(id); p.ghim=!p.ghim; luu(); ve(); toast(p.ghim?'Đã ghim lên đầu bảng tin':'Đã bỏ ghim'); }
function xoaTin(id){ if(!goDuocTin(TIN(id))){ toast('Chỉ người đăng hoặc quản trị gỡ được tin'); return; } hoi('Gỡ tin này khỏi bảng tin?', ()=>{ const p0=(S.tin||[]).find(p=>p.id===id), tr=boThungRac('tin',p0); S.tin=S.tin.filter(p=>p.id!==id); luu(); ve(); toastHoanTac('Đã gỡ tin',tr); }); }

/* đăng / sửa tin */
let BT=null;
function moDangTin(id,loai){ const p=id?TIN(id):null; if(!p&&!coQuyenDang()){ toast('Anh/chị chưa được gán quyền đăng tin'); return; }
  const dv=dvDangDuoc(); BT=p?JSON.parse(JSON.stringify(p)):{id:null,loai:'tb',pham:dangTCT()?'PT':[dv[0]],tieuDe:'',noi:'',anh:[],files:[],ghim:false,bao:true}; if(p) BT.bao=false; if(!p&&loai) BT.loai=loai; veDangTin(); }
function docDangTin(){ const t=$('#bt-tieude'), n=$('#bt-noi'); if(t) BT.tieuDe=t.value; if(n) BT.noi=n.value; }
function chonDVTin(id,on){ docDangTin(); let d=BT.pham==='PT'?[]:[].concat(BT.pham); d=on?[...new Set([...d,id])]:d.filter(x=>x!==id); BT.pham=d; veDangTin(); }
function htmlPhamTin(){ const dv=dvDangDuoc();
  if(!dangTCT()) return `<div class="the" style="padding:8px 10px">🏭 <b>${esc(tenPham(BT.pham))}</b> – chỉ người trong đơn vị thấy tin này</div>`;
  const tat=BT.pham==='PT', chon=tat?[]:[].concat(BT.pham);
  return `<div class="hang"><button class="nut ${tat?'chinh':''}" onclick="docDangTin();BT.pham='PT';veDangTin()">🏛️ Tất cả – toàn công ty</button><button class="nut ${!tat?'chinh':''}" onclick="docDangTin();BT.pham=BT.pham==='PT'?[]:BT.pham;veDangTin()">🏭 Chọn từng đơn vị</button></div>
    ${tat?'':`<div class="ds-nhan" style="margin-top:6px"><div class="hang" style="margin-bottom:4px"><button class="nut nho" onclick="docDangTin();BT.pham=S.org.filter(o=>o.loai==='Đơn vị').map(o=>o.id);veDangTin()">Các đơn vị thành viên</button><button class="nut nho" onclick="docDangTin();BT.pham=con('CQ').map(o=>o.id);veDangTin()">Các phòng Cơ quan Công ty</button><button class="nut nho" onclick="docDangTin();BT.pham=[];veDangTin()">Bỏ chọn</button></div>
      ${dv.map(id=>`<label><input type="checkbox" ${chon.includes(id)?'checked':''} onchange="chonDVTin('${id}',this.checked)"> ${esc(O(id).name)}${O(id).parent&&O(id).parent!=='PT'?` <span>(${esc(viTat(O(O(id).parent)))})</span>`:''}</label>`).join('')}</div>
      <div class="ghi-chu">${chon.length?`Đã chọn ${chon.length} đơn vị – chỉ người trong các đơn vị này thấy tin.`:'<b>Chưa chọn đơn vị nào.</b>'}</div>`}`; }
function veDangTin(){
  moHop(`<div class="dau"><h2 style="margin:0">${BT.id?'✏️ Sửa tin':'📰 Đăng tin lên bảng tin'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">Loại tin</label><div class="hang" style="flex-wrap:wrap">${Object.entries(LOAI_TIN).map(([k,t])=>`<button class="nut ${BT.loai===k?'chinh':''}" onclick="docDangTin();BT.loai='${k}';veDangTin()">${t}</button>`).join('')}</div>
    <label class="nhan-o">Gửi cho ai?</label>${htmlPhamTin()}
    <label class="nhan-o">Tiêu đề</label><input id="bt-tieude" class="o-nhap" value="${esc(BT.tieuDe)}" placeholder="Ví dụ: Lịch nghỉ Tết Dương lịch 2027">
    <label class="nhan-o">Nội dung</label><textarea id="bt-noi" class="o-nhap" rows="6" placeholder="Nội dung tin…">${esc(BT.noi)}</textarea>
    <label class="nhan-o">Ảnh, tệp đính kèm</label><div class="hang" style="flex-wrap:wrap">${BT.anh.map((f,i)=>`<span class="nhan den">🖼️ ${esc(f.ten)} <a onclick="docDangTin();BT.anh.splice(${i},1);veDangTin()">✕</a></span>`).join('')}${BT.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="docDangTin();BT.files.splice(${i},1);veDangTin()">✕</a></span>`).join('')}
      <label class="nut">📷 Thêm ảnh / tệp<input type="file" multiple class="an" onchange="docDangTin();themTepTin(this.files)"></label></div>
    <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px"><label><input type="checkbox" ${BT.ghim?'checked':''} onchange="BT.ghim=this.checked"> 📌 Ghim lên đầu bảng tin</label>
      <label><input type="checkbox" ${BT.bao?'checked':''} onchange="BT.bao=this.checked"> 🔔 Gửi thông báo cho mọi người trong phạm vi</label></div>
  </div><div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuTin()">${BT.id?'Lưu':'📰 Đăng tin'}</button></div>`,'min(680px,96vw)'); }
/* ảnh ≤ 1,5 MB giữ thêm bản xem nhanh để hiện ngay trên bảng tin */
function themTepTin(files){ let cho=files.length; const xong=()=>{ if(--cho<=0) veDangTin(); };
  [...files].forEach(f=>{ const x=ganTep(f); if(f.type.startsWith('image/')){ BT.anh.push(x); if(f.size<=1500000){ const r=new FileReader(); r.onload=()=>{ x.url=r.result; xong(); }; r.readAsDataURL(f); } else xong(); } else { BT.files.push(x); xong(); } }); }
function luuTin(){ docDangTin(); BT.tieuDe=BT.tieuDe.trim(); BT.noi=BT.noi.trim(); if(!BT.tieuDe&&!BT.noi){ toast('Nhập tiêu đề hoặc nội dung'); return; }
  if(BT.pham!=='PT'&&![].concat(BT.pham).length){ toast('Chọn ít nhất 1 đơn vị nhận tin'); return; }
  if(!dangTCT()&&!laQuanTri(toi())){ const dv=dvDangDuoc(); if(BT.pham==='PT'||[].concat(BT.pham).some(x=>!dv.includes(x))){ toast('Chỉ được đăng cho đơn vị mình'); return; } }
  S.tin=S.tin||[]; let p=BT.id?TIN(BT.id):null;
  if(p){ Object.assign(p,{loai:BT.loai,pham:BT.pham,tieuDe:BT.tieuDe,noi:BT.noi,anh:BT.anh,files:BT.files,ghim:BT.ghim,sua:new Date().toISOString()}); toast('Đã lưu tin'); }
  else { p={id:uid('tin'),u:S.me,tu:dangTCT()?'PT':donViCua(toi()).id,at:new Date().toISOString(),loai:BT.loai,pham:BT.pham,tieuDe:BT.tieuDe,noi:BT.noi,anh:BT.anh,files:BT.files,ghim:BT.ghim,thich:[],bl:[],xem:[S.me]}; S.tin.push(p);
    if(BT.bao){ const nguoi=S.users.filter(u=>u.trangThai!=='khoa'&&trongPham(p,u.id)).map(u=>u.id); baoTin(nguoi,'tin',`📰 ${tenNg(S.me)} đăng tin: ${p.tieuDe||p.noi.slice(0,60)}`,{k:'tin',id:p.id}); toast(`Đã đăng tin, báo cho ${nguoi.filter(x=>x!==S.me).length} người`); } else toast('Đã đăng tin'); }
  if(!luu()) return; dongHop(); UI.btLoai=''; UI.btPham=''; if(location.hash!=='#bangtin') location.hash='#bangtin'; else ve(); }

/* thẻ “Bảng tin” trên trang Hôm nay: 3 tin mới nhất */
function theBangTinHomNay(){ const ds=(S.tin||[]).filter(p=>thayBT(p)).sort((a,b)=>(b.ghim?1:0)-(a.ghim?1:0)||b.at.localeCompare(a.at)).slice(0,3); if(!ds.length) return '';
  const moi=tinChuaXem();
  return `<div class="the"><div class="dau-the"><h2>📰 Bảng tin nội bộ</h2><div class="phai">${moi?`<span class="nhan do">${moi} tin mới</span>`:''}<a href="#bangtin">Xem tất cả →</a></div></div>
    ${ds.map(p=>`<div class="dong-tin" onclick="location.hash='#bangtin'">${p.ghim?'📌 ':''}<b>${esc(p.tieuDe||p.noi.slice(0,80))}</b><div class="phu">${esc(tenNg(p.u))} · ${esc(tenPham(p.pham))} · ${gioVN(p.at)}${!(p.xem||[]).includes(S.me)&&p.u!==S.me?' · <span class="nhan do">mới</span>':''}</div></div>`).join('')}</div>`; }
