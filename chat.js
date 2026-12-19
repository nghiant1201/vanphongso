/* Văn phòng số – bản mẫu: Chat công việc + Chỉ đạo + Theo dõi chỉ đạo.
   Kênh tự có theo sơ đồ tổ chức: mỗi công ty / ngành / đơn vị / phòng là một kênh, không cần ai thêm vào nhóm. */
const kenhRieng = (a,b) => 'r:'+[a,b].sort((x,y)=>+x.slice(1)-+y.slice(1)).join(':');
const icKenh = ch => ch.startsWith('k:')?'🏢':ch.startsWith('n:')?'👥':'👤';
function tenKenh(ch){ if(ch.startsWith('n:')){ const g=NH(ch.slice(2))||{}; return (g.ten||'Nhóm')+(g.giaiTan?' (đã giải tán)':''); } if(ch.startsWith('k:')) return tenNgan(O(ch.slice(2))); const [,a,b]=ch.split(':'); const kia=a===S.me?b:a; return U(kia)?tenNg(kia):ch; }
function thayKenh(ch, uidv){ uidv=uidv||S.me; if(ch.startsWith('n:')){ const g=NH(ch.slice(2)); return !!g&&g.tv.includes(uidv); } if(ch.startsWith('r:')) return ch.split(':').includes(uidv);
  const id=ch.slice(2); if(kenhKhoa(ch)) return laQuanTri(U(uidv)); if(cheKenh(O(id)).den==='tk') return thanhVienDV(id).includes(uidv); /* bản 178: kênh HĐQT kín – cả người “Xem tất cả” cũng không vào */
  /* bản 227 (anh 14/12/2026): vai trò "Thư ký – vào mọi kênh chat đơn vị" (quyền kenhTatCa) – xem / nhắn mọi kênh đơn vị, phòng
     (trừ kênh đã khoá và kênh HĐQT kín ở trên); KHÔNG mở việc, công văn, KPI như "Xem tất cả". Gán ở Tài khoản → Vai trò. */
  if(coQuyen(U(uidv),'kenhTatCa')) return true;
  return phamVi(uidv).includes(id) || thanhVienDV(id).includes(uidv); }
/* bản 51: AI THẤY KÊNH ĐƠN VỊ — chỉnh trên màn hình (Quản trị hệ thống → Tài khoản & phân quyền → 💬 Kênh chat), lưu ở o.kenh / o.kenhDen.
   che: 'khoa' = khoá, không ai nhắn (chỉ người có quyền "Xem tất cả" xem lại tin cũ)
        'dh'   = kênh điều hành: người thuộc thẳng cấp đó + trưởng/phó cấp trực thuộc (Khối tính xuyên qua), thêm theo kenhDen:
                 'truc' chỉ cấp trực thuộc · 'dv' + trưởng/phó mọi Ngành/Đơn vị bên dưới · 'phong' + trưởng/phó mọi phòng bên dưới
        'tatca'= mọi người trong cấp đó và các cấp dưới.
   Chưa chỉnh thì theo mặc định anh chốt 07/12/2026 (bản 178, 12/12/2026: Công ty mẹ hết khoá ⇒ điều hành, chỉ Ban TGĐ + trưởng/phó Cơ quan Công ty và giám đốc/phó mọi Ngành, Đơn vị thấy; Hội đồng quản trị chỉ thành viên HĐQT + thư ký của họ – den 'tk') · Ngành điều hành tới trưởng/phó phòng · Khối, Đơn vị điều hành cấp trực thuộc · Phòng mọi người.
   Người đứng đầu cấp trên vẫn xem được kênh cấp dưới (phamVi). Thông báo toàn thể → Bảng tin. */
const CHE_KENH = { khoa:['🔒','Khoá – không chat'], dh:['🔐','Điều hành – chỉ lãnh đạo'], tatca:['👥','Mọi người trong đơn vị'] };
const DEN_KENH = { truc:'Trưởng/phó các cấp trực thuộc', dv:'+ Giám đốc/phó các Ngành, Đơn vị bên dưới', phong:'+ Trưởng/phó mọi phòng bên dưới', tk:'Chỉ người thuộc cấp này + thư ký của họ' };
function cheMacDinh(o){ if(!con(o.id).length) return {che:'tatca'}; if(o.loai==='Công ty mẹ') return {che:'dh',den:'dv'}; if(o.loai==='Hội đồng quản trị') return {che:'dh',den:'tk'}; if(o.loai==='Ngành') return {che:'dh',den:'phong'}; return {che:'dh',den:'truc'}; }
function cheKenh(o){ if(!o) return {che:'khoa'}; const m=cheMacDinh(o); if(!o.kenh) return m; return {che:o.kenh, den:o.kenh==='dh'?(o.kenhDen||'truc'):undefined, rieng:true}; }
const kenhKhoa = ch => !!(ch&&ch.startsWith('k:')&&cheKenh(O(ch.slice(2))).che==='khoa');
const laKenhDH = id => cheKenh(O(id)).che==='dh';
function conDH(id){ return con(id).flatMap(c=>c.loai==='Khối'?[c,...conDH(c.id)]:[c]); }
function thanhVienDV(id){ const o=O(id), m=cheKenh(o); if(!o||m.che==='khoa') return [];
  if(m.che==='tatca') return [...new Set(cayDuoi(id).flatMap(x=>thanhVien(x).map(u=>u.id).concat(truongPho(x))))].filter(x=>U(x));
  const s=new Set(thanhVien(id).map(u=>u.id).concat(truongPho(id)));
  if(m.den==='tk'){ if(typeof thuKyCua==='function') [...s].forEach(u=>thuKyCua(u).forEach(t=>s.add(t))); return [...s].filter(x=>U(x)); }
  conDH(id).forEach(c=>truongPho(c.id).forEach(x=>s.add(x)));
  if(m.den!=='truc') cayDuoi(id).filter(x=>x!==id&&(m.den==='phong'||['Ngành','Đơn vị','Công ty mẹ'].includes(O(x).loai))).forEach(x=>truongPho(x).forEach(u=>s.add(u)));
  return [...s].filter(x=>U(x)); }
function moTaKenh(o){ const m=cheKenh(o);
  return m.che==='khoa'?'Khoá: không ai nhắn tin trong kênh này':m.che==='tatca'?'Mọi người trong đơn vị và các cấp dưới':
    m.den==='tk'?'Chỉ người thuộc '+o.name+' và thư ký của họ':'Lãnh đạo '+o.name+' + '+({truc:'trưởng/phó các cấp trực thuộc',dv:'trưởng/phó các cấp trực thuộc và giám đốc/phó các ngành, đơn vị bên dưới',phong:'trưởng/phó các cấp trực thuộc và trưởng/phó mọi phòng bên dưới'})[m.den]; }
/* tin chỉ đạo trong NHÓM chat: chỉ người giao + người được giao thấy (m.chiThay) */
const thayTin = m => !m.chiThay || m.chiThay.includes(S.me);
/* bản 207 (anh 14/12/2026: "chat riêng nếu nhắn 1 người ko muốn nhắn nữa thì có thể ẩn hoặc xoá ko, khi nào muốn nhắn thì tìm người và nhắn"):
   ẩn / xoá CHỈ PHÍA MÌNH – lưu ở cài đặt riêng của người đó (S.caiTB[uid].anChat = {ch:{t,xoa}}, máy chủ chỉ gửi cho chính chủ),
   không xoá tin của người kia. Có tin mới sau lúc ẩn ⇒ tự hiện lại. "Xoá phía tôi" ⇒ không hiện các tin trước lúc xoá. */
const anChatCT = () => { const c=(typeof caiDatTB==='function')?caiDatTB():{}; return c.anChat=c.anChat||{}; };
const daAnCT = ch => { const x=((typeof caiDatTB==='function')?(caiDatTB().anChat||{}):{})[ch]; return x||null; };
/* bản 298 (anh 16/12/2026 "ẩn đi … và ko cho hiển thị lại"): nhóm ĐÃ GIẢI TÁN mà mình đã bỏ khỏi danh sách ⇒ ẩn VĨNH VIỄN phía mình
   (không hiện lại kể cả có tin mới, không ra trong tìm kiếm, không tính số chưa đọc). Nhóm còn hoạt động không dùng cơ chế này. */
const boNhomTanCT = ch => nhomDaTan(ch) && !!daAnCT(ch);
const laAnCT = ch => { const x=daAnCT(ch); return !!x && !(tinCuoiCT(ch)>x.t); };
function moAnChatCT(ch){ const u=U(ch.split(':').slice(1).find(x=>x!==S.me))||{};
  hopNho(`<div class="hoi-noi"><b>Ẩn cuộc trò chuyện với ${esc(u.name||'')}</b><div style="margin-top:6px">Chỉ ẩn phía anh/chị – ${esc(u.name||'người kia')} vẫn giữ nguyên tin. Có tin mới thì tự hiện lại; muốn nhắn tiếp thì bấm “🔍 Tìm người” và gõ tên.</div></div>
  <div style="display:flex;flex-direction:column;gap:6px"><button class="nut to" onclick="anChatCTXong('${ch}',false)">🙈 Ẩn khỏi danh sách</button>
  <button class="nut to" onclick="anChatCTXong('${ch}',true)">🗑 Ẩn và xoá lịch sử phía tôi</button><button class="nut to" onclick="dongHopNho()">Huỷ</button></div>`); }
function anChatCTXong(ch,xoa){ anChatCT()[ch]={t:new Date().toISOString(),xoa:!!xoa}; dongHopNho(); if(UI.chatKenh===ch) UI.chatKenh=null; luu(); ve(); toast(xoa?'Đã ẩn và xoá lịch sử phía bạn':'Đã ẩn cuộc trò chuyện'); }
const tinKenh = ch => { const x=daAnCT(ch), sau=x&&x.xoa?x.t:''; return S.msgs.filter(m=>m.ch===ch&&thayTin(m)&&(!sau||m.at>sau)).sort((a,b)=>a.at.localeCompare(b.at)); };
function docLuc(ch){ return ((S.daDoc[S.me]||{})[ch]) || '1970'; }
function soChuaDoc(ch){ if(kenhKhoa(ch)||boNhomTanCT(ch)) return 0; const t=docLuc(ch); return S.msgs.filter(m=>m.ch===ch&&m.u!==S.me&&m.at>t&&!m.seen.includes(S.me)&&thayTin(m)).length; }
function chiDaoQuaHan(ch){ return S.msgs.filter(m=>m.ch===ch&&m.chidao&&thayTin(m)).reduce((s,m)=>s+m.chidao.tasks.map(id=>S.tasks.find(t=>t.id===id)).filter(t=>t&&quaHan(t)).length,0); }
function kenhCuaToi(){ const ks=S.org.map(o=>'k:'+o.id).filter(ch=>thayKenh(ch)); const rs=[...new Set(S.msgs.filter(m=>m.ch.startsWith('r:')&&m.ch.split(':').includes(S.me)).map(m=>m.ch))]; const ns=(S.nhom||[]).filter(g=>g.tv.includes(S.me)).map(g=>'n:'+g.id); return ks.concat(ns,rs); }
function soChuaDocTong(){ return kenhCuaToi().reduce((s,ch)=>s+soChuaDoc(ch),0); }
function tomTatChat(){ const ds=kenhCuaToi().map(ch=>({ch,n:soChuaDoc(ch),q:chiDaoQuaHan(ch)})).filter(x=>x.n||x.q).sort((a,b)=>b.q-a.q||b.n-a.n).slice(0,6);
  if(!ds.length) return '<div>Không có tin chưa đọc.</div>';
  return ds.map(x=>{ const cuoi=tinKenh(x.ch).slice(-1)[0]; return `<div class="dong-viec dv-chat" onclick="moKenh('${x.ch}')"><span>${icKenh(x.ch)}</span><div class="ten"><div class="t">${esc(tenKenh(x.ch))}</div><div class="phu tt-chat">${cuoi?esc(tenNg(cuoi.u))+': '+esc(cuoi.t.slice(0,60)):''}</div></div><span class="dv-nhan">${x.q?`<span class="nhan do">${x.q} chỉ đạo quá hạn</span>`:''}${x.n?`<span class="nhan lam">${x.n} mới</span>`:''}</span></div>`; }).join(''); }

function moKenh(ch, msgId){ UI.chatXem='tin'; UI.chatKenh=ch; UI.chatNhay=msgId||null; UI.chatTraLoi=null; dongHop(); if(location.hash!=='#chat') location.hash='#chat'; else ve(); }
function moChatRieng(u){ if(u===S.me){ toast('Đây là chính anh/chị'); return; } if(!nhanDuoc(S.me,u)){ moKetNoi(u); return; } moKenh(kenhRieng(S.me,u)); }
/* bản 229 (anh 14/12/2026 "trong nhóm chat mình có thể nắm kéo để di chuyển lên xuống trong nhóm hoặc nút này"): mỗi người tự xếp
   mục ⭐ Hay vào (thứ tự S.ghim) và 👥 Nhóm (S.xepCT[uid].nhom – dữ liệu riêng, máy chủ RIENG_UID). Bấm "↕ Xếp" ⇒ hiện ⠿ kéo thả + ↑↓;
   chưa tự xếp thì Nhóm theo tin mới như cũ; "↺ Theo tin mới" bỏ thứ tự tự xếp. */
const xepCTCua = k => ((S.xepCT||{})[S.me]||{})[k] || null;
function dsXepCT(k, ds){ const x=k==='ghim'?null:xepCTCua(k); if(!x) return null; const vt=c=>{ const i=x.indexOf(c); return i<0?-1:i; }; return ds.map((c,i)=>[c,i]).sort((a,b)=>vt(a[0])-vt(b[0])||a[1]-b[1]).map(x=>x[0]); }
function luuXepCT(k, ds){ if(k==='ghim'){ const g=S.ghim[S.me]||[]; S.ghim[S.me]=ds.concat(g.filter(c=>!ds.includes(c))); }
  else { S.xepCT=S.xepCT||{}; S.xepCT[S.me]={...(S.xepCT[S.me]||{}),[k]:ds}; } luu(); ve(); }
function dichCT(k, i, h){ const ds=((UI.dsCT||{})[k]||[]).slice(), j=i+h; if(j<0||j>=ds.length) return; [ds[i],ds[j]]=[ds[j],ds[i]]; luuXepCT(k,ds); }
function thaCT(k, j){ const ds=((UI.dsCT||{})[k]||[]).slice(), i=UI.keoCT; UI.keoCT=null; if(i==null||i===j||!ds[i]) return; const [c]=ds.splice(i,1); ds.splice(j,0,c); luuXepCT(k,ds); }
function boXepCT(k){ if(S.xepCT&&S.xepCT[S.me]){ const x={...S.xepCT[S.me]}; delete x[k]; S.xepCT[S.me]=x; } UI.xepCTMo=null; luu(); ve(); toast('Nhóm xếp lại theo tin mới'); }
function nutXepCT(k, n){ if(n<2) return ''; const mo=UI.xepCTMo===k;
  return `<button class="nut nho${mo?' chinh':''}" title="${mo?'Xong sắp xếp':'Sắp xếp: nắm ⠿ kéo hoặc bấm ↑↓'}" onclick="event.stopPropagation();UI.xepCTMo=${mo?'null':`'${k}'`};ve()">${mo?'✓ Xong':'↕ Xếp'}</button>${mo&&k!=='ghim'&&xepCTCua(k)?`<button class="nut nho" title="Bỏ thứ tự tự xếp – xếp theo tin mới" onclick="event.stopPropagation();boXepCT('${k}')">↺</button>`:''}`; }
function hangXepCT(k, ds, ve1){ UI.dsCT=UI.dsCT||{}; UI.dsCT[k]=ds; if(UI.xepCTMo!==k) return ds.map(ve1).join('');
  return ds.map((c,i)=>`<div class="hang-xep" draggable="true" ondragstart="UI.keoCT=${i};event.dataTransfer.effectAllowed='move'" ondragover="event.preventDefault()" ondrop="event.preventDefault();thaCT('${k}',${i})"><span class="keo-xep" title="Nắm kéo để đổi chỗ">⠿</span>${ve1(c)}<button class="nut nho" title="Lên" ${i?'':'disabled'} onclick="dichCT('${k}',${i},-1)">↑</button><button class="nut nho" title="Xuống" ${i<ds.length-1?'':'disabled'} onclick="dichCT('${k}',${i},1)">↓</button></div>`).join(''); }
function ghimKenh(ch){ const g=S.ghim[S.me]=S.ghim[S.me]||[]; const i=g.indexOf(ch); if(i>=0) g.splice(i,1); else g.push(ch); luu(); ve(); }

/* ---------- Trang chat ---------- */
function trangChat(){
  const ks=kenhCuaToi(); if(UI.chatKenh&&boNhomTanCT(UI.chatKenh)) UI.chatKenh=null;   /* bản 298: nhóm đã giải tán đã bỏ – không mở lại (kể cả từ thông báo cũ) */
  if(!UI.chatKenh || !thayKenh(UI.chatKenh)) UI.chatKenh = (S.ghim[S.me]||[]).find(c=>thayKenh(c)) || 'k:'+toi().org;
  docKenhCT(UI.chatKenh);   /* bản 288: trước khi vẽ danh sách ⇒ số chưa đọc của kênh đang mở = 0 */
  const ch=UI.chatKenh, ghim=(S.ghim[S.me]||[]).filter(c=>thayKenh(c));
  const badge=c=>{ const n=soChuaDoc(c), q=chiDaoQuaHan(c); return `${nhacToi(c)?'<span class="nhan do" title="Có người nhắc tới bạn">@</span>':''}${q?`<span class="nhan do" title="Chỉ đạo quá hạn">${q}</span>`:''}${n?`<span class="nhan so-moi" title="Tin chưa đọc">${n}</span>`:''}`; };
  const muc=(c,ic,ten)=>`<div class="nut-cay ${c===ch?'on':''} ${soChuaDoc(c)?'co-moi':''}" onclick="moKenh('${c}')"><span class="mui">${ic}</span><span class="ten-cay">${esc(ten)}</span>${badge(c)}</div>`;
  /* bản 183: chat riêng có ảnh người kia; nhóm / chat riêng xếp: có tin chưa đọc lên đầu, rồi theo tin mới nhất */
  const mucRieng=c=>{ const u=U(c.split(':').slice(1).find(x=>x!==S.me))||{}; return `<div class="nut-cay ${c===ch?'on':''} ${soChuaDoc(c)?'co-moi':''}" onclick="moKenh('${c}')"><span class="mui mui-anh">${anh(u,26)}</span><span class="ten-cay">${esc(u.name||tenKenh(c))}</span>${badge(c)}</div>`; };
  const xepMoi=a=>a.slice().sort((x,y)=>(soChuaDoc(y)>0)-(soChuaDoc(x)>0)||tinCuoiCT(y).localeCompare(tinCuoiCT(x)));
  /* bản 163 (anh 11/12/2026: "mở đơn vị phòng ban thì thấy các cấp lớn, đừng list hết các phòng con"): mặc định chỉ mở 2 cấp đầu
     (HĐQT → Công ty) + đường dẫn tới kênh đang mở; cấp dưới thu gọn ▸, bấm mới mở. Đã bấm mở / đóng thì giữ theo người dùng. */
  const toTienCh=new Set(); if(ch.startsWith('k:')){ let x=O(ch.slice(2)); while(x&&x.parent){ toTienCh.add(x.parent); x=O(x.parent); } }
  const chuaDocConCay=id=>{ let n=0; const di=x=>con(x).forEach(c=>{ if(thayKenh('k:'+c.id)) n+=soChuaDoc('k:'+c.id); di(c.id); }); di(id);   /* nhánh thu gọn: tổng tin chưa đọc bên trong */
    return n?`<span class="nhan so-moi" title="Tin chưa đọc trong các phòng bên trong">${n}</span>`:''; };
  const cay=(id,sau=0)=>{ const vis=thayKenh('k:'+id); const cs=con(id).map(c=>cay(c.id,sau+1)).filter(Boolean).join(''); if(!vis&&!cs) return '';
    const mo=UI.chatMo[id]!==undefined?UI.chatMo[id]!==false:(sau<2||toTienCh.has(id)); const o=O(id);
    return `<div class="nut-cay ${'k:'+id===ch?'on':''}" onclick="${vis?`moKenh('k:${id}')`:''}"><span class="mui" onclick="event.stopPropagation();UI.chatMo['${id}']=${!mo};ve()">${con(id).length?(mo?'▾':'▸'):'·'}</span><span style="flex:1">${esc(o.name)}${kenhKhoa('k:'+id)?' 🔒':''}</span>${vis?badge('k:'+id):''}${!mo&&cs?chuaDocConCay(id):''}</div>${mo&&cs?`<div class="con">${cs}</div>`:''}`; };
  const laRieng=c=>c.startsWith('r:')&&!laLienHe(S.me,c.split(':').slice(1).find(x=>x!==S.me));
  const rieng=ks.filter(c=>laRieng(c)&&(c===ch||!laAnCT(c))).concat(laRieng(ch)&&!ks.includes(ch)?[ch]:[]), nhoms=ks.filter(c=>c.startsWith('n:')&&!boNhomTanCT(c)).sort((a,b)=>(!!(NH(a.slice(2))||{}).giaiTan)-(!!(NH(b.slice(2))||{}).giaiTan));
  const gTan=ch.startsWith('n:')?(NH(ch.slice(2))||{}).giaiTan:null;
  const ds=tinKenh(ch);
  const ghimTin=ds.filter(m=>m.pin);
  const laDH=ch.startsWith('k:')&&laKenhDH(ch.slice(2)), khoaK=kenhKhoa(ch), oK=ch.startsWith('k:')?O(ch.slice(2)):null;
  const nutCD=oK&&coQuyen(toi(),'toChuc')?` <a onclick="UI.tkTab='kenh';location.hash='#taikhoan'">⚙️ Đổi ai thấy kênh</a>`:'';
  const thanh=ch.startsWith('k:')?thanhVienDV(ch.slice(2)).length:ch.startsWith('n:')?NH(ch.slice(2)).tv.length:2;
  const phuDe=ch.startsWith('k:')?(khoaK?['🔒 Kênh đã khoá – không nhắn tin','🔒 Đã khoá']:laDH?[`🔐 Kênh điều hành · ${thanh} người`,`🔐 Điều hành · ${thanh} người`]:[`${thanh} người · kênh của phòng, tự có theo sơ đồ tổ chức`,thanh+' người']):ch.startsWith('n:')?[`${thanh} người · nhóm do ${U(NH(ch.slice(2)).tao).name} lập`,thanh+' người']:['Chat riêng','Chat riêng'];
  return `<div class="chat-khung ${UI.chatXem==='tin'?'xem-tin':'xem-ds'}">
  <div class="chat-ben the">${bangAnhDD()}${typeof bangDayTB==='function'?bangDayTB():''}
    <button class="nut chinh to" style="width:100%" onclick="moNhanToi()">🔍 Tìm người, đơn vị để nhắn</button>
    ${ghim.length?mucCT('ghim','⭐','Hay vào',ghim,`<div class="cay">${hangXepCT('ghim',ghim,c=>muc(c,icKenh(c),tenKenh(c)))}</div>`,nutXepCT('ghim',ghim.length),true):''}
    ${''/* bản 211 (anh 14/12/2026: "đưa nhóm và chat riêng lên trên cùng"): Nhóm + Chat riêng ngay dưới nút Tìm, rồi Đơn vị & phòng ban, Liên hệ */}
    ${mucCT('nhom','👥','Nhóm',nhoms,nhoms.length?`<div class="cay">${hangXepCT('nhom',dsXepCT('nhom',nhoms)||xepMoi(nhoms),c=>muc(c,'👥',tenKenh(c)))}</div>`:'<div class="ghi-chu">Chưa có nhóm. Tạo nhóm để mời người ở nhiều đơn vị.</div>',`${nutXepCT('nhom',nhoms.length)}<button class="nut nho" onclick="event.stopPropagation();moNhom()">＋ Tạo nhóm</button>`,true)}
    ${mucCT('rieng','👤','Chat riêng',rieng,rieng.length?`<div class="cay">${xepMoi(rieng).map(mucRieng).join('')}</div>`:'<div class="ghi-chu">Bấm “🔍 Tìm người, đơn vị để nhắn” và gõ tên người.</div>','',true)}
    ${(()=>{ /* bản 187: đưa lên TRÊN Liên hệ (anh 14/12/2026) · bản 154: "Đơn vị & phòng ban" MẶC ĐỊNH THU GỌN mỗi lần vào – bấm tiêu đề để mở (UI.chatCayMo, không nhớ qua lần mở app) */
      const kd=ks.filter(c=>c.startsWith('k:')); return mucCT('cay','🏢','Đơn vị & phòng ban',kd,`<div class="cay">${cay(GOC_TC())}</div>`,'',!!UI.chatCayMo,'UI.chatCayMo='+!UI.chatCayMo+';ve()'); })()}
    ${veLienHeBen()}
  </div>
  <div class="chat-giua the">
    <div class="chat-dau"><button class="nut-lui chi-dt" onclick="UI.chatXem='ds';ve()">‹</button><div style="min-width:0"><div class="chat-ten">${icKenh(ch)} ${esc(tenKenh(ch))}</div><a class="an-dt so-tv" onclick="moKhoChat(UI.chatKho==='tv'?null:'tv')" title="Xem danh sách người trong ${ch.startsWith('n:')?'nhóm':'kênh'}">${phuDe[0]}</a><a class="chi-dt so-tv" onclick="moKhoChat(UI.chatKho==='tv'?null:'tv')">${phuDe[1]}</a></div>
      <div class="phai">${ch.startsWith('n:')?`<button class="nut" title="Thành viên nhóm" onclick="moNhom('${ch.slice(2)}')">👥<span class="an-dt"> Thành viên</span></button><button class="nut" onclick="moRoiNhom('${ch.slice(2)}')" title="Rời nhóm hoặc giải tán nhóm">🚪<span class="an-dt"> Rời / giải tán</span></button>`:''}${ch.startsWith('r:')?`<button class="nut" onclick="moAnChatCT('${ch}')" title="Ẩn / xoá cuộc trò chuyện này phía tôi">🙈<span class="an-dt"> Ẩn</span></button>`:''}<button class="nut nk-ghim" onclick="ghimKenh('${ch}')" title="Ghim lên đầu danh sách">${(S.ghim[S.me]||[]).includes(ch)?'★':'☆'}<span class="an-dt"> ${(S.ghim[S.me]||[]).includes(ch)?'Bỏ ghim':'Ghim kênh'}</span></button>${typeof tatKenhTB==='function'?`<button class="nut nk-tat" onclick="tatKenhTB('${ch}')" title="${kenhTatTB(ch)?'Đang tắt thông báo hội thoại này – bấm để bật lại':'Tắt thông báo hội thoại này (vẫn báo khi được @nhắc tên)'}">${kenhTatTB(ch)?'🔕':'🔔'}<span class="an-dt"> ${kenhTatTB(ch)?'Bật thông báo':'Tắt thông báo'}</span></button>`:''}
      <button class="nut nk-tim ${UI.chatKho==='tim'?'chinh':''}" onclick="moKhoChat('tim')" title="Tìm tin nhắn trong hội thoại">🔍<span class="an-dt"> Tìm tin</span></button><button class="nut nk-kho ${UI.chatKho&&!['tim','tv'].includes(UI.chatKho)?'chinh':''}" onclick="moKhoChat(UI.chatKho&&!['tim','tv'].includes(UI.chatKho)?null:'file')" title="Ảnh, tệp, liên kết đã gửi">🗂️<span class="an-dt"> Kho lưu trữ</span></button>
      ${ch.startsWith('k:')&&duocChiDao()?`<button class="nut nk-cd" title="Theo dõi chỉ đạo" onclick="location.hash='#chidao'">📌<span class="an-dt"> Theo dõi chỉ đạo</span></button>`:''}</div><button class="nut nk-them" title="Thêm thao tác" onclick="event.stopPropagation();this.previousElementSibling.classList.toggle('mo-them')">⋯</button></div>
    <div class="chat-than"><div class="chat-chinh">
    ${laDH?`<div class="chat-ghim dh-ghim gon ${UI.ghimMo?'mo':''}" onclick="if(!event.target.closest('a')){UI.ghimMo=!UI.ghimMo;this.classList.toggle('mo',!!UI.ghimMo)}"><span class="an-dt">🔐 <b>Kênh điều hành</b> — ${esc(moTaKenh(oK))}. Nhân viên không thấy. Thông báo cho toàn thể nhân viên: đăng ở <a href="#bangtin">📰 Bảng tin nội bộ</a>.</span><span class="chi-dt">🔐 <b>Kênh điều hành</b> · nhân viên không thấy · thông báo toàn thể: <a href="#bangtin">📰 Bảng tin</a></span>${nutCD}</div>`:''}
    ${ghimTin.length?(()=>{ const n=ghimTin.length, cuoi=ghimTin[n-1], mo=ghimMoCT(), ngan=m=>esc((m.t||'(tệp đính kèm)').slice(0,120)); /* bản 233 (anh 14/12/2026: "phần này làm sao gọn hoặc làm nhỏ ghim lại để màn hình chat nhiều"): 1 dòng = tin ghim mới nhất; ▾ xổ cả danh sách, nhớ theo máy */
      return `<div class="chat-ghim ghim-gon ${mo&&n>1?'mo':''}"><div class="ghim-dau" ${n>1?`onclick="if(!event.target.closest('a'))doiGhimMoCT(this)" title="Bấm để ${mo?'thu gọn':'xem cả '+n+' tin ghim'}"`:''}>📍 <b>${n>1?n+' tin ghim':'Tin ghim'}:</b> <a onclick="nhayTin('${cuoi.id}')" title="Đi tới tin này">${ngan(cuoi)}</a><a class="ghim-bo" onclick="event.stopPropagation();boGhimCT('${cuoi.id}')" title="Bỏ ghim tin này">✕</a>${n>1?`<span class="ghim-xo">${mo?'▴':'▾'}</span>`:''}</div>
        ${n>1?`<div class="ghim-ds">${ghimTin.slice(0,-1).reverse().map(m=>`<div class="ghim-dong"><a onclick="nhayTin('${m.id}')" title="Đi tới tin này">📍 ${ngan(m)}</a><a class="ghim-bo" onclick="boGhimCT('${m.id}')" title="Bỏ ghim tin này">✕</a></div>`).join('')}</div>`:''}</div>`; })():''}
    <div class="chat-tin" id="chat-tin">${ds.length?(()=>{ const v=dsVeCT(ch,ds); return (v.tu?`<div class="tin-he">⬆ Còn ${v.tu} tin cũ hơn – cuộn lên để xem</div>`:'')+v.ds.map((m,i)=>tinHtml(m,i?v.ds[i-1]:ds[v.tu-1])).join(''); })():'<div class="ghi-chu" style="padding:20px">Chưa có tin nhắn. Hãy gửi tin đầu tiên.</div>'}</div>
    ${khoaK?`<div class="chat-soan"><div class="kiem">🔒 <b>Kênh ${esc((oK||{}).name)} đã khoá</b> — không nhắn tin ở đây. Chỉ đạo xuống đơn vị: dùng kênh Ngành / Đơn vị hoặc nhóm chat; thông báo toàn thể: <a href="#bangtin">📰 Bảng tin nội bộ</a>.${nutCD}</div></div>`:''}
    ${gTan?`<div class="chat-soan"><div class="kiem">⛔ <b>Nhóm đã giải tán</b> ngày ${ngayVN(gTan.at.slice(0,10))} (${esc(tenNg(gTan.u))}). Tin nhắn, tệp vẫn xem lại được nhưng không ai nhắn tiếp. <a onclick="moRoiNhom('${ch.slice(2)}')">Bỏ khỏi danh sách của tôi</a></div></div>`:''}
    <div class="chat-soan" ${gTan||khoaK?'style="display:none"':''}>
      ${UI.chatTraLoi?`<div class="chat-dang-tl">↪ Trả lời <b>${esc(U((S.msgs.find(m=>m.id===UI.chatTraLoi)||{}).u)?.name||'')}</b>: ${esc((S.msgs.find(m=>m.id===UI.chatTraLoi)||{}).t?.slice(0,70)||'')} <a onclick="UI.chatTraLoi=null;ve()">✕</a></div>`:''}
      ${(UI.chatTep||[]).length?`<div class="tep-cho">${UI.chatTep.map((f,i)=>`<span class="nhan lam">${f.bm?'🔒 ':''}${bieuTuongTep(f)} ${esc(f.ten)} <a onclick="UI.chatTep.splice(${i},1);ve()">✕</a></span>`).join('')}</div>`:''}
      <div id="goi-y-tag" class="goi-y-tag an"></div>
      <div class="soan-hang">
        <label class="nut-tron" title="Gửi tệp, ảnh">📎<input type="file" multiple class="an" onchange="chonTep(this.files)"></label><button class="nut-tron" onclick="moHenCT()" title="Nhắc hẹn: hẹn giờ, mọi người trong cuộc trò chuyện được nhắc">⏰</button>
        ${duocChiDao()?`<button class="nut-tron cd-tron" onclick="moChiDao()" title="Gửi thành chỉ đạo (có người nhận + hạn, tự thành việc)">📌</button>`:''}
        <textarea id="chat-o" rows="1" enterkeyhint="${enterXuongHangCT()?'enter':'send'}" placeholder="${matchMedia('(max-width:700px)').matches?'Nhắn tin…':'Nhập tin nhắn, gõ @ để nhắc tên…'}" oninput="goiYTag(this)" onkeydown="phimSoan(event)" onpaste="danTep(event)"></textarea>
        <button class="nut-tron gui" onclick="guiTin()" title="Gửi">➤</button>
      </div>
      ${duocChiDao()?`<div class="hang cd-hang" style="margin-top:8px"><button class="nut cam-nut" onclick="moChiDao()">📌 Gửi thành chỉ đạo</button><span class="ghi-chu an-dt">Chỉ đạo = có người nhận + hạn, tự thành việc, người nhận phải bấm “Đã nhận”.</span></div>`:''}
    </div></div>${UI.chatKho?veKho(ch):''}</div>
  </div></div>`; }
/* ---------- bản 209 (anh 14/12/2026: "có làm, thêm phần thả tim và like trong chat, hiển thị người xem có thể biết ai đã đọc tin") ----------
   Thả cảm xúc: m.cx = {uid:'tim'|'like'} – mỗi người 1 cảm xúc / tin, bấm lại để bỏ; máy chủ chỉ cho người khác đổi đúng ô của mình.
   Ai đã đọc: bấm "Đã xem N" ⇒ danh sách đã xem / chưa xem (theo thành viên cuộc trò chuyện).
   Nhắc hẹn (như Zalo): ⏰ trong khung soạn ⇒ tạo lịch hẹn (S.lichHen, e.tuChat = cuộc trò chuyện) mời mọi thành viên, tin thẻ hẹn trong chat;
   mọi người bấm Tham gia / Không; đến giờ nhắc như lịch (thông báo + đẩy), hiện trong Lịch của tôi. */
/* bản 305 (anh chốt 19/12/2026, mẫu B): tim đỏ, like vàng vẽ riêng (hình trong style.css .cx-h) – mọi máy hiện giống nhau, 2 nút tròn ở góc dưới tin */
const CX_CT = {tim:'<i class="cx-h cx-tim"></i>', like:'<i class="cx-h cx-like"></i>'};
/* vẽ lại giữa chừng (máy chủ trả lời) vẫn chạy tiếp hiệu ứng nảy, không chạy lại từ đầu */
const nayCxCT = k => UI.cxNay&&UI.cxNay.k===k&&Date.now()-UI.cxNay.at<350;
const nutCxCT = m => `<div class="cx-noi">${[['tim','Thả tim'],['like','Thích']].map(([k,t])=>`<button class="${cxCua(m)===k?'on':''} ${nayCxCT(m.id+k)?'nay':''}" style="--tre:${nayCxCT(m.id+k)?UI.cxNay.at-Date.now():0}ms" title="${t}" aria-label="${t}" aria-pressed="${cxCua(m)===k}" onclick="event.stopPropagation();thaCxCT('${m.id}','${k}')">${CX_CT[k]}</button>`).join('')}</div>`;
const cxCua = (m,u=S.me) => (m.cx||{})[u]||'';
function thaCxCT(id,loai){ const m=S.msgs.find(x=>x.id===id); if(!m||!thayKenh(m.ch)) return; m.cx=Object.assign({},m.cx||{});
  if(m.cx[S.me]===loai) delete m.cx[S.me]; else { m.cx[S.me]=loai; UI.cxNay={k:id+loai,at:Date.now()}; } if(!Object.keys(m.cx).length) delete m.cx; luu(); ve(); }
function dongCxCT(m){ const ds=Object.entries(m.cx||{}); if(!ds.length) return '';
  return `<div class="tin-cx" onclick="moCxCT('${m.id}')" title="Xem ai đã thả">${Object.entries(CX_CT).map(([k,ic])=>{ const n=ds.filter(x=>x[1]===k).length; return n?`<span>${ic} ${n}</span>`:''; }).join('')}</div>`; }
if(typeof document!=='undefined'&&document.addEventListener) document.addEventListener('click',e=>{ if(!e.target.closest('.nk-them')) document.querySelectorAll('.chat-dau .phai.mo-them').forEach(x=>x.classList.remove('mo-them')); });
function ghimMoCT(){ try{ return localStorage.getItem('vps_ghimMo')==='1'; }catch(e){ return false; } }
function doiGhimMoCT(el){ const mo=!ghimMoCT(); try{ localStorage.setItem('vps_ghimMo', mo?'1':'0'); }catch(e){}
  const k=el&&el.closest('.chat-ghim'); if(k){ k.classList.toggle('mo',mo); const x=k.querySelector('.ghim-xo'); if(x) x.textContent=mo?'▴':'▾'; } }
function moCxCT(id){ const m=S.msgs.find(x=>x.id===id); if(!m) return; const ds=Object.entries(m.cx||{});
  hopNho(`<div class="hoi-noi"><b>Cảm xúc với tin này</b></div>${Object.entries(CX_CT).map(([k,ic])=>{ const ng=ds.filter(x=>x[1]===k).map(x=>U(x[0])).filter(u=>u&&u.id); return ng.length?`<div style="margin:6px 0"><b>${ic} ${ng.length}</b><div>${ng.map(u=>`<div class="dong-viec">${anh(u,24)}<div class="ten"><div class="t">${esc(u.name)}</div></div></div>`).join('')}</div></div>`:''; }).join('')}<div class="chan"><button class="nut" onclick="dongHopNho()">Đóng</button></div>`); }
const tvKenhCT = ch => ch.startsWith('n:') ? ((NH(ch.slice(2))||{}).tv||[]) : ch.startsWith('r:') ? ch.split(':').slice(1) : (typeof thanhVienDV==='function' ? thanhVienDV(ch.slice(2)) : []);
function moDaXemCT(id){ const m=S.msgs.find(x=>x.id===id); if(!m) return; const da=(m.seen||[]).map(U).filter(u=>u&&u.id);
  const chua=tvKenhCT(m.ch).filter(u=>u!==m.u&&!(m.seen||[]).includes(u)).map(U).filter(u=>u&&u.id&&!laTKHT(u)&&u.trangThai!=='khoa');
  const dong=u=>`<div class="dong-viec">${anh(u,24)}<div class="ten"><div class="t">${esc(u.name)}</div><div class="phu">${esc(u.title||'')}</div></div></div>`;
  hopNho(`<div class="hoi-noi"><b>👁 Đã xem ${da.length}</b>${chua.length?` · <b>Chưa xem ${chua.length}</b>`:''}</div>
    <div style="max-height:60vh;overflow:auto">${da.map(dong).join('')||'<div>Chưa ai xem.</div>'}${chua.length?`<div style="margin-top:8px"><b>Chưa xem</b></div>${chua.map(dong).join('')}`:''}</div>
    <div class="chan"><button class="nut" onclick="dongHopNho()">Đóng</button></div>`); }
/* nhắc hẹn */
function moHenCT(){ const ch=UI.chatKenh; if(!ch||nhomDaTan(ch)||kenhKhoa(ch)){ toast('Cuộc trò chuyện này không tạo nhắc hẹn được'); return; }
  const noi=($('#chat-o')?.value||'').trim(), hn=homNay();
  hopNho(`<div class="hoi-noi"><b>⏰ Nhắc hẹn</b><div>Mọi người trong cuộc trò chuyện được mời, đến giờ app nhắc người tham gia.</div></div>
    <div class="cot" style="gap:8px;display:flex;flex-direction:column">
      <input id="hen-ten" class="o-nhap" maxlength="200" placeholder="Hẹn gì? VD: Họp giao ban tuần" value="${esc(noi)}">
      <div class="hang" style="gap:8px;flex-wrap:wrap"><input id="hen-ngay" type="date" class="o-nhap" style="flex:1;min-width:140px" value="${hn}"><input id="hen-gio" type="time" class="o-nhap" style="flex:1;min-width:110px" value="${typeof goiYGio==='function'?goiYGio(hn):'08:00'}"></div>
      <select id="hen-nhac" class="o-nhap">${NHAC_LICH.filter(x=>x[0]!==null).map(([v,t])=>`<option value="${v}" ${v===15?'selected':''}>⏰ ${t}</option>`).join('')}</select>
      <select id="hen-lap" class="o-nhap">${Object.entries(LAP_LICH).map(([v,t])=>`<option value="${v}">🔁 ${t}</option>`).join('')}</select></div>
    <div class="chan"><button class="nut" onclick="dongHopNho()">Huỷ</button><button class="nut chinh" onclick="taoHenCT()">⏰ Tạo nhắc hẹn</button></div>`);
  setTimeout(()=>$('#hen-ten')?.focus(),50); }
function taoHenCT(){ const ch=UI.chatKenh, ten=($('#hen-ten')?.value||'').trim(), ngay=$('#hen-ngay')?.value, gio=$('#hen-gio')?.value, nhac=parseInt($('#hen-nhac')?.value,10), lap=$('#hen-lap')?.value||'';
  if(!ten){ toast('Nhập nội dung hẹn'); $('#hen-ten')?.focus(); return; } if(!ngay||!gio){ toast('Chọn ngày, giờ'); return; }
  if(!lap&&new Date(ngay+'T'+gio+':00')<new Date()){ toast('Giờ hẹn đã qua'); return; }
  const moi=[...new Set(tvKenhCT(ch))].filter(u=>u!==S.me&&U(u)&&U(u).id&&!laTKHT(U(u))&&U(u).trangThai!=='khoa');
  S.lichHen=S.lichHen||[]; const e={id:uid('lh'),u:S.me,ten,ngay,caNgay:false,gio,den:'',noi:'',ghiChu:'Nhắc hẹn từ chat: '+tenKenh(ch),nhac:isNaN(nhac)?15:nhac,lap,quanTrong:false,batBuoc:false,moi,loai:'hop',hinhThuc:'off',link:'',riengTu:false,chan:false,tuChat:ch,xong:[],daBao:[]};
  S.lichHen.push(e);
  const m={id:uid('m'),ch,u:S.me,t:`⏰ Nhắc hẹn: ${ten}`,at:new Date().toISOString(),reply:null,pin:false,chidao:null,seen:[],tag:[],files:[],hen:e.id};
  S.msgs.push(m); if(typeof baoTinChat==='function') baoTinChat(m); const o=$('#chat-o'); if(o&&o.value.trim()===ten) o.value='';
  dongHopNho(); UI.chatXaDay=false; luu(); ve(); toast(`Đã tạo nhắc hẹn – mời ${moi.length} người`); }
function theHenCT(m){ const e=typeof LH==='function'?LH(m.hen):null;
  if(!e) return `<div class="the-hen huy">⏰ Nhắc hẹn đã huỷ</div>`;
  const ph=e.phanHoi||{}, co=(e.moi||[]).filter(u=>(ph[u]||{}).tl==='co').length, khong=(e.moi||[]).filter(u=>(ph[u]||{}).tl==='khong').length, chua=(e.moi||[]).length-co-khong;
  const toi=(e.moi||[]).includes(S.me), p=ph[S.me];
  return `<div class="the-hen" onclick="xemLich(LH('${e.id}'),'${e.ngay}')"><div><b>⏰ ${esc(e.ten)}</b></div>
    <div>📅 ${esc(khiNao(e,e.ngay))}${e.lap?' · 🔁 '+esc(LAP_LICH[e.lap]):''}${e.nhac!=null?' · nhắc '+esc(nhacNgan(e.nhac))+(e.nhac?' trước':''):''}</div>
    <div>✓ ${co} tham gia · ✗ ${khong} không · ${chua} chưa trả lời</div>
    ${toi?`<div class="hang" style="gap:6px;margin-top:6px" onclick="event.stopPropagation()"><button class="nut nho ${p&&p.tl==='co'?'chinh':''}" onclick="traLoiLich('${e.id}','co','${e.ngay}',true)">✓ Tham gia</button><button class="nut nho ${p&&p.tl==='khong'?'chinh':''}" onclick="UI.lhTuChoi='${e.id}';xemLich(LH('${e.id}'),'${e.ngay}')">✗ Không</button></div>`:''}
    ${e.u===S.me?`<div style="margin-top:4px" onclick="event.stopPropagation()"><a onclick="xoaLich('${e.id}')">🗑 Huỷ nhắc hẹn</a></div>`:''}</div>`; }
function tinHtml(m, truoc){ if(m.thuHoiKho&&m.thuHoiKho.some(id=>!DA_DON_TH.has(id))) setTimeout(donTepThuHoiCT,0); if(m.he) return `<div class="tin-he">${esc(m.t)} · ${gioVN(m.at)}</div>`; const u=U(m.u)||{id:m.u,name:'(người đã xoá)',title:''}, laToi=m.u===S.me; const lienTiep=truoc&&truoc.u===m.u&&!m.chidao&&!truoc.he&&!truoc.chidao&&(new Date(m.at)-new Date(truoc.at))<5*60000;   /* bản 291 (anh 16/12/2026): tin ngay sau dòng "… đã thu hồi một tin nhắn" / thẻ chỉ đạo của cùng người vẫn hiện ảnh + tên */
  const goc=m.reply?S.msgs.find(x=>x.id===m.reply):null;
  return `<div class="tin ${laToi?'cua-toi':''} ${lienTiep?'lien':''} ${UI.chatNhay===m.id?'nhay':''} ${UI.tinMo===m.id?'mo':''}" id="tin-${m.id}">${laToi?'':(lienTiep?'<span class="cho-anh"></span>':anh(u,34))}<div class="tin-than">
    ${lienTiep||laToi?'':`<div class="tin-dau"><b>${esc(u.name)}</b> <span class="an-dt">· ${esc(u.title)}</span></div>`}
    <div class="bong-ngoai ${Object.keys(m.cx||{}).length?'co-cx':''}"><div class="bong" onclick="chamTin('${m.id}',event)">${goc?`<div class="trich" onclick="nhayTin('${goc.id}')"><b>${esc(tenNg(goc.u))}</b><div>${esc(goc.t.slice(0,90))}${goc.t.length>90?'…':''}</div></div>`:''}
      ${m.t?`<div class="tin-noi">${noiDungTin(m)}</div>`:''}${(m.files||[]).map(f=>tepHtml(f)).join('')}
      <div class="tin-gio">${gioVN(m.at)}${m.pin?' · 📍':''}${laToi?` · ${choMayChuCT(m)?'<b>⏳ Đang gửi…</b>':m.seen.length?`<a class="da-xem" onclick="event.stopPropagation();moDaXemCT('${m.id}')" title="Xem ai đã đọc">Đã xem ${m.seen.length}</a>`:'Đã gửi'}`:''}</div></div>${dongCxCT(m)}${nutCxCT(m)}</div>
    ${m.hen?theHenCT(m):''}
    ${m.chidao?theChiDao(m):''}
    <div class="tin-nut"><a onclick="UI.chatTraLoi='${m.id}';ve();setTimeout(()=>$('#chat-o').focus(),30)">↪ Trả lời</a><a onclick="ghimTin('${m.id}')">${m.pin?'Bỏ ghim':'📍 Ghim'}</a>${m.chidao||!duocChiDao()?'':`<a onclick="moChiDao('${m.id}')">📌 Chỉ đạo</a>`}${thuHoiDuocTin(m)?`<a class="cd-bo" onclick="thuHoiTin('${m.id}')">↩ Thu hồi</a>`:''}</div>
  </div></div>`; }
/* điện thoại / iPad: nút Trả lời · Ghim · Chỉ đạo ẩn, chạm vào tin mới hiện (bản 101) */
function chamTin(id,e){ if(e&&e.target.closest('a,button,img,video,audio,input,textarea,.trich,.tep')) return;
  UI.tinMo = UI.tinMo===id ? null : id; document.querySelectorAll('.tin.mo').forEach(x=>x.classList.remove('mo'));
  if(UI.tinMo){ const t=document.getElementById('tin-'+id); if(t) t.classList.add('mo'); } }
function noiDungTin(m){ let h=esc(m.t).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${u}</a>`); (m.tag||[]).forEach(id=>{ const n=U(id)?.name; if(n) h=h.split('@'+esc(n)).join(`<b class="nhac ${id===S.me?'toi':''}">@${esc(n)}</b>`); }); if(m.tatCa) h=h.split('@'+TEN_TAT_CA).join(`<b class="nhac ${m.u!==S.me?'toi':''}">@${TEN_TAT_CA}</b>`); return h; }
const coTep = n => n<1024 ? n+' B' : n<1048576 ? Math.round(n/1024)+' KB' : (n/1048576).toFixed(1).replace('.',',')+' MB';
function bieuTuongTep(f){ const e=(f.ten.split('.').pop()||'').toLowerCase(); if(f.loai&&f.loai.startsWith('image/')) return '🖼️'; return {pdf:'📕',xlsx:'📊',xls:'📊',csv:'📊',docx:'📝',doc:'📝',pptx:'📽️',zip:'🗜️',rar:'🗜️'}[e]||'📄'; }
function tepHtml(f){ if(typeof anTepBM==='function'&&anTepBM(f)) return tepBMHtml(f);   /* bản 151: tệp bảo mật cao – không vẽ ảnh thu nhỏ */
  if(f.loai&&f.loai.startsWith('image/')&&f.url) return `<img class="anh-tin" src="${anhNhe(f.url)}" alt="${esc(f.ten)}" onclick="${f.kho?`moTep('${f.kho}')`:'xemTep(this.src)'}">`;
  return `<div class="the-tep" onclick="${nhanTep(f)}"><span class="tt">${bieuTuongTep(f)}</span><div style="min-width:0"><b>${esc(f.ten)}</b><div>${coTep(f.co||0)} · bấm để mở</div></div></div>`; }
function xemTep(url){ hopNho(`<img src="${urlAnToan(url)}" style="display:block;max-width:100%;max-height:calc(75vh / var(--cz,1));margin:0 auto;border-radius:8px"><div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Đóng</button></div>`); }
/* gửi tệp: nội dung cất vào kho tệp (kho.js); ảnh nhỏ giữ thêm bản xem nhanh */
/* bản 94: ẢNH NHỎ CHO BONG BÓNG CHAT — tin chỉ mang ảnh thu nhỏ (cạnh dài 480 điểm ảnh, JPEG 72% ≈ 20–40 KB),
   ảnh đầy đủ (đã nén 2048 điểm ảnh ở kho.js, hoặc ảnh gốc nếu bấm "Dùng ảnh gốc") nằm trong kho tệp, bấm ảnh mới tải.
   Trước đây tin mang cả ảnh tới 1,5 MB dạng chữ ⇒ chat nhiều ảnh làm phình dữ liệu, đầy bộ nhớ máy, đăng nhập chậm. */
const ANH_NHO_CT = { canh:480, chatLuong:0.72 };
async function anhNhoCT(f){ if(!/^image\/(jpeg|jpg|png|webp|heic|heif|bmp)$/i.test(f.type||'')||typeof createImageBitmap!=='function') return null;
  let bm; try{ bm=await createImageBitmap(f,{imageOrientation:'from-image'}); }catch(e){ return null; }
  try{ const k=Math.min(1, ANH_NHO_CT.canh/Math.max(bm.width,bm.height)), w=Math.max(1,Math.round(bm.width*k)), h=Math.max(1,Math.round(bm.height*k));
    const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.imageSmoothingQuality='high'; g.drawImage(bm,0,0,w,h);
    const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',ANH_NHO_CT.chatLuong)); c.width=c.height=0; return b ? await docDataUrl(b) : null; }
  catch(e){ return null; } finally{ bm.close&&bm.close(); } }
function chonTep(files){ UI.chatTep=UI.chatTep||[]; const giuNoiDung=$('#chat-o').value; let cho=files.length;
  [...files].forEach(f=>{ const x=ganTep(f);   /* không đặt xemNhanh: kho.js không ghi đè ảnh nhỏ bằng ảnh nén lớn */
    if(f.type.startsWith('image/')) anhNhoCT(f).then(u=>{ if(u){ x.url=u; x.nho=1; xong(); }
        else if(f.size<=300*1024){ const r=new FileReader(); r.onload=()=>{ x.url=r.result; xong(); }; r.onerror=xong; r.readAsDataURL(f); }   /* GIF động / SVG nhỏ: giữ nguyên */
        else xong(); });
    else xong();
    function xong(){ UI.chatTep.push(x); if(--cho===0){ ve(); $('#chat-o').value=giuNoiDung; $('#chat-o').focus(); } } }); }
function danTep(e){ const fs=[...(e.clipboardData?.files||[])]; if(fs.length){ e.preventDefault(); chonTep(fs); } }
/* @ nhắc tên */
function thanhVienKenh(ch){ return S.users.filter(u=>thayKenh(ch,u.id)); }
/* bản 117 (anh yêu cầu 08/12/2026): @Tất cả – báo MỌI thành viên hội thoại, KỂ CẢ người đã 🔕 tắt báo hội thoại đó (như @All của Zalo).
   Ai được dùng (chống dội): nhóm = trưởng nhóm / quản trị nhóm; kênh đơn vị = trưởng / phó đơn vị đó, người quản lý nhánh trên (phamVi); luôn có Quản trị hệ thống.
   Chat riêng không có. Máy chủ kiểm lại bằng chính hàm này (loiTaoMuc ở dexuat.js).
   bản 196 (anh 14/12/2026: "@tất cả chỉ TP thấy, NV không nhắn tất cả được, chỉnh ntn"): CHỈNH ĐƯỢC – đơn vị o.tatCa='tv' (Quản trị → 💬 Kênh chat)
   hoặc nhóm g.tatCa='tv' (trưởng / quản trị nhóm, hộp Thành viên nhóm) ⇒ MỌI thành viên hội thoại dùng được @Tất cả. Mặc định vẫn chỉ lãnh đạo. */
const TAT_CA_AI = {'':'chỉ lãnh đạo', tv:'mọi thành viên'};
const TEN_TAT_CA = 'Tất cả';
function duocTatCaCT(ch,uidv=S.me){ const u=U(uidv); if(!ch||!u||u.trangThai==='khoa') return false;
  if(ch.startsWith('r:')) return false;
  if(ch.startsWith('n:')){ const g=NH(ch.slice(2)); if(!g||g.giaiTan) return false; if(g.tatCa==='tv'&&g.tv.includes(uidv)) return true; return g.tao===uidv||(g.qt||[]).includes(uidv)||laQuanTri(u); }
  if(ch.startsWith('k:')){ const oid=ch.slice(2); if(typeof kenhKhoa==='function'&&kenhKhoa(ch)) return false; if(!thayKenh(ch,uidv)) return false; if((O(oid)||{}).tatCa==='tv') return true; return laQuanTri(u)||truongPho(oid).includes(uidv)||phamVi(uidv).includes(oid); }
  return false; }
/* người nhận @Tất cả = đúng những người nhận báo của hội thoại (kênh: thanhVienDV – không gồm cấp trên chỉ xem) */
function nguoiTatCaCT(ch){ const tru=a=>[...new Set(a)].filter(u=>u&&u!==S.me&&U(u)&&U(u).trangThai!=='khoa');
  if(ch.startsWith('n:')) return tru((NH(ch.slice(2))||{}).tv||[]);
  if(ch.startsWith('k:')&&typeof thanhVienDV==='function') return tru(thanhVienDV(ch.slice(2)));
  return []; }
const coTatCaCT = t => /@Tất cả(?![\p{L}\p{N}])/u.test(t||'');
function chenTatCaCT(){ const o=$('#chat-o'); const vt=o.selectionStart; const truoc=o.value.slice(0,vt).replace(/@([^@\n]{0,25})$/,'@'+TEN_TAT_CA+' ');
  o.value=truoc+o.value.slice(vt); $('#goi-y-tag').classList.add('an'); o.focus(); o.setSelectionRange(truoc.length,truoc.length); }
/* bản 245 (anh 15/12/2026: "đang chat nhưng bật xem 1 gì đó khác thì chữ trong ô chat bị mất"): bản nháp ô chat nhớ theo từng kênh, trên máy này
   (localStorage riêng từng người, không lên máy chủ) – đổi kênh / sang trang khác / tải lại rồi quay về vẫn còn; gửi xong thì xoá. */
const khoaNhapCT = () => 'vps_nhap_' + (S.me || '');
function dsNhapCT(){ try{ return JSON.parse(localStorage.getItem(khoaNhapCT()) || '{}') || {}; }catch(e){ return {}; } }
function luuNhapCT(ch, t){ if(!ch) return; const d = dsNhapCT(); if(t && t.trim()) d[ch] = t; else delete d[ch]; try{ localStorage.setItem(khoaNhapCT(), JSON.stringify(d)); }catch(e){} }
function traNhapCT(){ const o = $('#chat-o'); if(!o || o.value) return; const t = dsNhapCT()[UI.chatKenh]; if(t){ o.value = t; o.style.height='auto'; o.style.height=Math.min(140,o.scrollHeight)+'px'; } }
function goiYTag(o){ luuNhapCT(UI.chatKenh, o.value); o.style.height='auto'; o.style.height=Math.min(140,o.scrollHeight)+'px';
  const truoc=o.value.slice(0,o.selectionStart); const m=truoc.match(/@([^@\n]{0,25})$/); const hop=$('#goi-y-tag');
  if(!m){ hop.classList.add('an'); return; }
  const ds=thanhVienKenh(UI.chatKenh).filter(u=>u.id!==S.me&&khopTim(u.name+' '+u.title,m[1])).slice(0,7);
  const q=m[1].trim(), ca=duocTatCaCT(UI.chatKenh)&&(!q||khopTim('Tất cả',q)||/^al{0,2}$/i.test(q));
  if(!ds.length&&!ca){ hop.classList.add('an'); return; }
  hop.innerHTML=(ca?`<div class="muc-tag muc-tatca on" onmousedown="event.preventDefault();chenTatCaCT()"><span class="tatca-ic">📢</span><div><b>@${TEN_TAT_CA}</b><div>Báo cả ${nguoiTatCaCT(UI.chatKenh).length} người – kể cả người đã tắt báo</div></div></div>`:'')+ds.map((u,i)=>`<div class="muc-tag ${i===0&&!ca?'on':''}" onmousedown="event.preventDefault();chenTag('${u.id}')">${anh(u,30)}<div><b>${esc(u.name)}</b><div>${esc(u.title)}</div></div></div>`).join(''); hop.classList.remove('an'); }
function chenTag(id){ const o=$('#chat-o'); const vt=o.selectionStart; const truoc=o.value.slice(0,vt).replace(/@([^@\n]{0,25})$/,'@'+tenNg(id)+' ');
  o.value=truoc+o.value.slice(vt); UI.chatTag=UI.chatTag||[]; if(!UI.chatTag.includes(id)) UI.chatTag.push(id);
  $('#goi-y-tag').classList.add('an'); o.focus(); o.setSelectionRange(truoc.length,truoc.length); }
function phimSoan(e){ const hop=$('#goi-y-tag'); if(!hop.classList.contains('an') && (e.key==='Enter'||e.key==='Tab')){ e.preventDefault(); const a=hop.querySelector('.muc-tag'); a&&a.dispatchEvent(new MouseEvent('mousedown')); return; }
  if(e.key==='Escape'){ hop.classList.add('an'); return; }
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!enterXuongHangCT()){ e.preventDefault(); guiTin(); } }
/* bản 243 (anh 15/12/2026 "trên máy tính shift enter xuống hàng, trên dt thì ntn"): điện thoại / máy tính bảng không gắn bàn phím
   (chỉ có cảm ứng) ⇒ phím Enter / ↵ trên bàn phím ảo XUỐNG HÀNG, gửi bằng nút ➤ (như Zalo, Messenger). Máy tính: Enter gửi, Shift + Enter xuống hàng. */
/* bản 244 (anh: "phím enter chưa được"): nhận diện thêm máy có cảm ứng màn hình hẹp (≤ 900px) – một số điện thoại / trình duyệt báo có con trỏ "fine"
   (bút cảm ứng, chế độ máy tính) nên bản 243 nhầm thành máy tính. Máy tính cảm ứng màn rộng có chuột vẫn giữ Enter gửi. */
const enterXuongHangCT = () => (navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches)
  && (matchMedia('(max-width:900px)').matches || !matchMedia('(any-pointer:fine)').matches);
/* bản 177 (anh 12/12/2026: thẻ Theo dõi chỉ đạo trống tiêu đề – "cần mô tả rõ trong công việc"): nội dung chỉ đạo lấy theo thứ tự
   chidao.noi → chữ của tin → mô tả / tên việc; tệp lấy từ tin hoặc việc đầu tiên */
const viecCD = m => (m.chidao.tasks||[]).map(id=>S.tasks.find(t=>t.id===id)).filter(Boolean);
function noiCD(m){ const t=viecCD(m)[0]||{}; return String(m.chidao.noi||m.t||t.desc||t.title||'').trim() || '(Chỉ đạo không ghi nội dung)'; }
function tepCD(m){ const f=(m.files||[]).length?m.files:(viecCD(m)[0]||{}).files||[]; return f; }
function theChiDao(m, khongNoi){ const ts=m.chidao.tasks.map(id=>S.tasks.find(t=>t.id===id)).filter(t=>t&&t.status!=='huy');   /* bản 167: việc đã huỷ không còn tính trong thẻ */
  const giao=duocThuHoiCD(m);
  if(!ts.length) return `<div class="the-chidao"><div class="cd-dau"><b>📌 Chỉ đạo</b><span>Đã huỷ</span>${giao?`<a class="cd-thuhoi" onclick="thuHoiCD('${m.id}')">🗑 Gỡ khỏi chat</a>`:''}</div></div>`;
  const nhan=ts.filter(t=>t.nhan).length, xong=ts.filter(t=>t.status==='xong').length, qh=ts.filter(quaHan).length;
  const trangThai=t=> t.status==='xong'?'<span class="nhan xanh">Xong</span>'
    : quaHan(t)?`<span class="nhan do">Quá hạn ${soNgay(t.due,homNay())} ngày</span>`
    : !t.nhan?(laNguoiLam(t)?`<button class="nut chinh nho" onclick="nhanChiDao('${t.id}')">✓ Tôi đã nhận</button>`:'<span class="nhan den">Chưa nhận</span>')
    : `<span class="nhan lam">${TT[t.status]}</span>`;
  const ten=t=> t.assignee?`${anh(U(t.assignee),22)}<span class="t">${esc(tenNg(t.assignee))}${(t.phoiHop||[]).length?` <small>+${t.phoiHop.length} phối hợp</small>`:''}</span>`:`🏢 <span class="t">${esc(tenNgan(O(t.assigneeOrg)))} <small>(việc chung – ${O(t.assigneeOrg).head?esc(tenDauDV(O(t.assigneeOrg).head).split(' ').slice(-1)[0])+' nhận':'trưởng đơn vị nhận'})</small></span>`;
  const noiThe=!khongNoi&&!String(m.t||'').trim()?`<div class="cd-noi">${esc(noiCD(m))}</div>`:'';
  return `<div class="the-chidao ${qh?'qh':''}">${noiThe}<div class="cd-dau"><b>${m.chidao.tk?'↘ Triển khai':'📌 Chỉ đạo'}</b><span>Đã nhận ${nhan}/${ts.length} · Xong ${xong}/${ts.length}${m.chidao.nhieuNoi?' · gửi nhiều nơi':''}</span>${qh?`<span class="nhan do">${qh} quá hạn</span>`:''}${giao?`<a class="cd-thuhoi" onclick="thuHoiCD('${m.id}')" title="Gửi nhầm / chọn sai người: thu hồi cả chỉ đạo">🗑 Thu hồi</a>`:''}</div>
    ${ts.map(t=>`<div class="cd-dong"><div class="cd-ten" title="${esc(t.assignee?tenNg(t.assignee):'')}">${ten(t)}</div><span class="cd-han">${t.due?'Hạn '+ngayVN(t.due).slice(0,5):''}</span>${trangThai(t)}<a onclick="moViec('${t.id}')">Mở</a>${giao&&ts.length>1?`<a class="cd-bo" onclick="thuHoiCD('${m.id}','${t.id}')" title="Chọn nhầm người này – bỏ khỏi chỉ đạo">✕ Bỏ</a>`:''}</div>${m.chidao.tomTat?'':nutTK(t)+cayTK(t)}`).join('')}</div>`; }
/* bản 167 (anh 11/12/2026: "chỉ đạo trong chat nhưng chọn sai người, huỷ thì không xoá… người giao có thể xoá chỉ đạo"):
   người giao (hoặc quản trị) THU HỒI cả chỉ đạo, hoặc ✕ BỎ một người chọn nhầm ⇒ xoá các việc đó (cả việc con), báo người nhận.
   Tin chat không xoá được khi đồng bộ ⇒ hết việc thì tin chỉ đạo đổi thành dòng "… đã thu hồi một chỉ đạo" (cả các kênh nhận khi gửi nhiều nơi). */
/* bản 236: sửa / gỡ / xoá mục của NGƯỜI KHÁC chỉ Quản trị hệ thống (laQTHT) – xemTatCa (BGĐ) chỉ để xem, điều hành; máy chủ cũng chặn */ 
const duocThuHoiCD = m => !!m&&!!m.chidao&&(m.u===S.me||laQTHT(toi()));
function thuHoiCD(mid, tid){ const m=S.msgs.find(x=>x.id===mid); if(!duocThuHoiCD(m)){ toast('Chỉ người giao được thu hồi chỉ đạo'); return; }
  const ids=tid?[tid]:m.chidao.tasks.slice(), ts=ids.map(id=>S.tasks.find(t=>t.id===id)).filter(Boolean);
  const nguoi=[...new Set(ts.flatMap(t=>[t.assignee,...(t.phoiHop||[]),...(t.theoDoi||[]),t.assigneeOrg&&(O(t.assigneeOrg)||{}).head]).filter(u=>u&&u!==S.me&&U(u)))];
  const noi=(m.t||'').slice(0,80), xong=ts.filter(t=>t.status==='xong').length;
  const cau=tid?`Bỏ ${nguoi.map(u=>tenNg(u)).join(', ')||'nơi nhận này'} khỏi chỉ đạo “${noi}”? Việc đã giao cho người này bị xoá.`
    :`Thu hồi chỉ đạo “${noi}”? ${ts.length} việc đã giao bị xoá${xong?` (có ${xong} việc đã xong)`:''}, tin chỉ đạo được gỡ khỏi chat.`;
  hoi(cau,()=>{ const xoa=new Set(); const them=id=>{ xoa.add(id); S.tasks.filter(x=>x.parent===id).forEach(c=>them(c.id)); }; ids.forEach(them);
    S.tasks=S.tasks.filter(t=>!xoa.has(t.id));
    S.msgs.forEach(x=>{ if(!x.chidao) return; x.chidao.tasks=x.chidao.tasks.filter(id=>!xoa.has(id));
      if(!x.chidao.tasks.length){ x.chidao=null; x.he=true; x.t=`${toi().name} đã thu hồi một chỉ đạo`; x.files=[]; x.pin=false; } });
    if(nguoi.length) baoTin(nguoi,'viec',`${toi().name} đã ${tid?'bỏ anh/chị khỏi':'thu hồi'} chỉ đạo: “${noi}”`,{k:'chat',ch:m.ch});
    luu(); toast(tid?'Đã bỏ khỏi chỉ đạo':'Đã thu hồi chỉ đạo'); ve(); }); }
/* giữ vị trí cuộn của danh sách kênh khi chọn nhóm / quay lại danh sách (không nhảy về đầu) */
function nhoViTriDS(){ const b=$('.chat-ben'); if(!b||!b.offsetParent) return; const n=$('#noidung');
  UI.dsTop={ben:b.scrollTop, trang:(document.scrollingElement||document.documentElement).scrollTop, than:document.body.scrollTop, nd:n?n.scrollTop:0}; }
function traViTriDS(){ const b=$('.chat-ben'); if(!b||!b.offsetParent||!UI.dsTop) return; const v=UI.dsTop, n=$('#noidung');
  b.scrollTop=v.ben; (document.scrollingElement||document.documentElement).scrollTop=v.trang; document.body.scrollTop=v.than||0; if(n) n.scrollTop=v.nd; }
/* bản 288 (anh 16/12/2026 "khi chọn vào thì ko mất thông báo 2 tin này, nên làm giống zalo"): đánh dấu đã đọc TRƯỚC khi vẽ danh sách kênh
   (trangChat gọi đầu tiên) ⇒ bấm vào nhóm là số đỏ ở dòng nhóm + tiêu đề nhóm mất ngay; tin mới tới khi đang mở cũng không hiện số. */
function docKenhCT(ch){ if(!ch||(innerWidth<=700 && UI.chatXem!=='tin')||!thayKenh(ch)) return; docTBTheo(x=>x.k==='chat'&&x.ch===ch); (S.daDoc[S.me]=S.daDoc[S.me]||{})[ch]=new Date().toISOString();
  S.msgs.forEach(m=>{ if(m.ch===ch&&m.u!==S.me&&thayTin(m)&&!m.seen.includes(S.me)) m.seen.push(S.me); }); luu(); }
function sauKhiVeChat(){ const ch=UI.chatKenh; traNhapCT(); if(innerWidth<=700 && UI.chatXem!=='tin') return; docKenhCT(ch);
  $('#menu').innerHTML=veMenu('chat');
  const box=$('#chat-tin'); if(!box) return; ganCuonCT(box,ch);
  if(UI.chatNhay){ const el=$('#tin-'+UI.chatNhay); if(el){ el.scrollIntoView({block:'center'}); setTimeout(()=>{ UI.chatNhay=null; el.classList.remove('nhay'); },2500); return; } }
  if(UI.chatGiuDay!=null){ box.scrollTop=box.scrollHeight-UI.chatGiuDay; UI.chatTop=box.scrollTop; return; }   /* vừa nạp tin cũ: giữ đúng tin đang đọc */
  if(UI.chatCuonKenh===ch && UI.chatXaDay){ box.scrollTop=UI.chatTop; return; }      /* đang đọc tin cũ: tin mới tới không kéo tuột xuống đáy */
  box.scrollTop=box.scrollHeight; UI.chatCuonKenh=ch; UI.chatXaDay=false;
  let dat=box.scrollTop; box.querySelectorAll('img').forEach(i=>{ if(!i.complete) i.addEventListener('load',()=>{ if(UI.chatGiuDay==null&&UI.chatCuonKenh===ch&&Math.abs(box.scrollTop-dat)<2){ box.scrollTop=box.scrollHeight; dat=box.scrollTop; UI.chatXaDay=false; } },{once:true}); }); }   /* ảnh nạp xong làm khung cao lên: bám lại đáy */
/* bản 94: cuộn khung tin — nhớ vị trí; cuộn tới đầu thì nạp tin cũ từ máy chủ (taiTinCuDB của dongbo.js, chỉ chế độ máy chủ) */
function ganCuonCT(box,ch){ box.onscroll=()=>{ if(!box.isConnected||UI.chatKenh!==ch) return;   /* khung cũ đã vẽ lại: bỏ sự kiện cuộn còn treo */
    UI.chatCuonKenh=ch; UI.chatTop=box.scrollTop; UI.chatXaDay=box.scrollHeight-box.scrollTop-box.clientHeight>150;
    if(box.scrollTop<80){ if((UI.chatAnCu||{})[ch]) veThemCT(box,ch); else taiTinCuCT(box,ch); } }; }
/* bản 96: CỬA SỔ VẼ — khung tin chỉ vẽ TIN_VE_CT tin cuối (kênh dài hàng nghìn tin không làm nặng máy); cuộn lên vẽ thêm từng đợt, hết tin trên máy mới hỏi máy chủ */
const TIN_VE_CT = 60;
function dsVeCT(ch,ds){ UI.chatSoVe=UI.chatSoVe||{}; UI.chatAnCu=UI.chatAnCu||{};
  if(UI.chatVeKenh!==ch){ UI.chatSoVe[ch]=TIN_VE_CT; UI.chatVeKenh=ch; }
  let n=UI.chatSoVe[ch]||TIN_VE_CT;
  if(UI.chatNhay){ const i=ds.findIndex(m=>m.id===UI.chatNhay); if(i>=0&&i<ds.length-n) n=ds.length-i+10; }   /* nhảy tới tin cũ (ghim, tìm, trích dẫn) ⇒ mở rộng cửa sổ */
  UI.chatVeDau=UI.chatVeDau||{}; if(UI.chatXaDay&&UI.chatCuonKenh===ch&&UI.chatVeDau[ch]){ const j=ds.findIndex(m=>m.id===UI.chatVeDau[ch]); if(j>=0&&j<ds.length-n) n=ds.length-j; }   /* đang đọc tin cũ mà có tin mới ⇒ giữ tin đầu khung, không xô nội dung */
  UI.chatSoVe[ch]=n; const tu=Math.max(0,ds.length-n); UI.chatAnCu[ch]=tu; UI.chatVeDau[ch]=ds[tu]&&ds[tu].id; return {ds:ds.slice(tu), tu}; }
function veThemCT(box,ch){ UI.chatGiuDay=box.scrollHeight-box.scrollTop; UI.chatSoVe[ch]=(UI.chatSoVe[ch]||TIN_VE_CT)+TIN_VE_CT; ve(); UI.chatGiuDay=null; }
function taiTinCuCT(box,ch){ if(typeof taiTinCuDB!=='function'||typeof DB==='undefined'||!DB.bat) return;
  UI.chatHetCu=UI.chatHetCu||{}; if(UI.chatDangCu||UI.chatHetCu[ch]) return; UI.chatDangCu=true;
  const bao=document.createElement('div'); bao.className='tin-he'; bao.id='tai-tin-cu'; bao.textContent='Đang tải tin cũ hơn…'; box.prepend(bao);
  UI.chatGiuDay=box.scrollHeight-box.scrollTop;
  Promise.resolve().then(()=>taiTinCuDB(ch)).then(n=>{ if(!n) UI.chatHetCu[ch]=1; if(n){ UI.chatSoVe=UI.chatSoVe||{}; UI.chatSoVe[ch]=(UI.chatSoVe[ch]||TIN_VE_CT)+n; } if(n&&UI.chatKenh===ch) ve(); })
    .catch(e=>{ console.warn('taiTinCuDB',e); toast('Chưa tải được tin cũ – thử lại sau'); })
    .finally(()=>{ $('#tai-tin-cu')?.remove(); UI.chatGiuDay=null; UI.chatDangCu=false; }); }
function nhayTin(id){ UI.chatNhay=id; ve(); }
/* bản 169 (anh 11/12/2026: "trong tin nhắn có thể thu hồi tin đã nhắn không"): người gửi thu hồi tin của mình trong 24 giờ.
   Tin đổi thành dòng "… đã thu hồi một tin nhắn" ở mọi máy (bỏ chữ, tệp, @nhắc, ghim). Tin chỉ đạo dùng 🗑 Thu hồi trong thẻ chỉ đạo (thuHoiCD). */
/* bản 268 (anh 16/12/2026 "Đồng ý"): số giờ được thu hồi chỉnh ở Quản trị → Hệ thống → ⚙️ Quy tắc chat (S.cauHinhQT.gioThuHoiTin, mặc định 24;
   0 = không cho thu hồi). Máy chủ chặn đúng mốc này (ẩn nút ≠ bảo mật). */
const GIO_THU_HOI_MD=24;
const gioThuHoiTin = () => { const g=Number((S.cauHinhQT||{}).gioThuHoiTin); return Number.isFinite(g)&&g>=0?g:GIO_THU_HOI_MD; };
const thuHoiDuocTin = m => !!m&&!m.he&&!m.chidao&&m.u===S.me&&(Date.now()-new Date(m.at))<gioThuHoiTin()*3600000;
function thuHoiTin(id){ const m=S.msgs.find(x=>x.id===id); if(!thuHoiDuocTin(m)){ toast(gioThuHoiTin()?`Chỉ thu hồi được tin của mình trong ${gioThuHoiTin()} giờ`:'Hệ thống đang tắt thu hồi tin nhắn'); return; }
  hoi('Thu hồi tin nhắn này? Mọi người trong cuộc trò chuyện sẽ không còn thấy nội dung và tệp đính kèm.',()=>{
    const kho=(m.files||[]).map(f=>f.kho).filter(Boolean); if(kho.length) m.thuHoiKho=kho;   /* bản 170: máy khác biết tệp nào phải xoá bản lưu tạm */
    Object.assign(m,{he:true, t:`${toi().name} đã thu hồi một tin nhắn`, files:[], tag:[], pin:false, reply:null, thuHoi:new Date().toISOString()});
    if(UI.chatTraLoi===id) UI.chatTraLoi=null; luu(); donTepThuHoiCT(); toast('Đã thu hồi tin nhắn'); ve(); }); }
/* bản 170: tệp của tin đã thu hồi ⇒ mọi máy xoá bản đã cất (IndexedDB + bộ nhớ), trừ khi tệp còn nằm ở bản ghi khác (đã chuyển tiếp…).
   Máy chủ đã chặn tải (hết tham chiếu); lấy tệp luôn hỏi lại máy chủ (cache no-cache) nên bản đệm HTTP cũ không dùng lại được. */
const DA_DON_TH=new Set();
function donTepThuHoiCT(){ if(typeof boTepMayTai!=='function') return;
  (S.msgs||[]).forEach(m=>(m.thuHoiKho||[]).forEach(id=>{ if(DA_DON_TH.has(id)) return; DA_DON_TH.add(id);
    if(typeof timMucTep==='function'&&timMucTep(id)) return; boTepMayTai(id); })); }
setTimeout(()=>{ try{ donTepThuHoiCT(); }catch(e){} },1500);
/* bản 234 (anh 14/12/2026: "cho người khác có thể bỏ ghim tin"): mọi người trong hội thoại bỏ ghim được ngay trên băng 📍 (✕), không phải tìm tin gốc */
function boGhimCT(id){ const m=S.msgs.find(x=>x.id===id); if(!m||!m.pin) return;
  hoi('Bỏ ghim tin này? Mọi người trong hội thoại sẽ không còn thấy tin này ở băng 📍.',()=>{ m.pin=false; luu(); ve(); toast('Đã bỏ ghim'); }); }
function ghimTin(id){ const m=S.msgs.find(x=>x.id===id); m.pin=!m.pin; luu(); ve(); }
const nhomDaTan = ch => !!(ch&&ch.startsWith('n:')&&(NH(ch.slice(2))||{}).giaiTan);
/* bản 197 (anh 14/12/2026: "sao nhắn mọi người lại thấy nhiều vậy" – 16 tin chỉ đạo giống nhau): lúc máy chủ khởi động lại tin nằm chờ trên máy,
   người dùng tưởng chưa gửi nên bấm lại nhiều lần ⇒ khi có mạng lại máy gửi lên cùng lúc cả loạt. Nay: tin chưa lên máy chủ ghi "⏳ Đang gửi…",
   bấm gửi trùng nội dung trong 60 giây (tin trước còn chờ hoặc vừa gửi) thì hỏi lại; nút gửi chỉ đạo chặn bấm 2 lần. */
const choMayChuCT = m => typeof DB!=='undefined' && DB.bat && !DB.sm['msgs'+DB_SEP+m.id];
function trungVuaGuiCT(ch,t){ if(!t) return null; const bay=Date.now();
  return S.msgs.find(m=>m.ch===ch&&m.u===S.me&&!m.he&&(m.t||'')===t&&(choMayChuCT(m)||bay-new Date(m.at)<60000)) || null; }
function hoiTrungCT(m,tiep){ hoi(`Tin “${(m.t||'').slice(0,60)}” bạn vừa gửi lúc ${gioVN(m.at)}${choMayChuCT(m)?' và đang chờ gửi lên máy chủ (mạng chập chờn – máy sẽ tự gửi, không cần bấm lại)':''}. Vẫn gửi thêm một tin giống hệt?`, tiep); }
async function guiTin(boQuaTrung){ UI.chatXaDay=false;
  if(typeof choKhoaBM==='function') await choKhoaBM(UI.chatTep);   /* bản 152: tệp đang đặt bảo mật ⇒ chờ khoá xong mới gửi */   /* tự gửi tin ⇒ luôn xuống đáy */
  if(nhomDaTan(UI.chatKenh)){ toast('Nhóm đã giải tán, không nhắn tiếp được'); return; } if(kenhKhoa(UI.chatKenh)){ toast('Kênh đã khoá, không nhắn được'); return; } const o=$('#chat-o'); const t=o.value.trim(); const tep=UI.chatTep||[]; if(!t&&!tep.length) return;
  if(boQuaTrung!==true&&!tep.length){ const tr=trungVuaGuiCT(UI.chatKenh,t); if(tr){ hoiTrungCT(tr,()=>guiTin(true)); return; } }
  const tag=S.users.filter(u=>u.id!==S.me&&t.includes('@'+u.name)).map(u=>u.id);
  const mm={id:uid('m'),ch:UI.chatKenh,u:S.me,t,at:new Date().toISOString(),reply:UI.chatTraLoi,pin:false,chidao:null,seen:[],tag,files:tep};
  if(coTatCaCT(t)&&duocTatCaCT(UI.chatKenh)) mm.tatCa=1; S.msgs.push(mm); baoTinChat(mm); if(typeof guiChiaBMSauGui==='function') guiChiaBMSauGui(mm);   /* bản 159 */
  luuNhapCT(mm.ch,''); UI.chatTraLoi=null; UI.chatTep=[]; UI.chatTag=[]; if(!luu()) return; ve(); setTimeout(()=>$('#chat-o')?.focus(),30); }
function nhacToi(ch){ const t=docLuc(ch); return S.msgs.some(m=>m.ch===ch&&m.u!==S.me&&m.at>t&&((m.tag||[]).includes(S.me)||m.tatCa)&&!m.seen.includes(S.me)); }
/* ---------- gửi chỉ đạo ---------- */
let CD=null;
/* bản 168 (anh 11/12/2026: "chỉ đạo tin @Ngô Minh Khoa mà Giao cho lại để ông Thành"): tin có @nhắc tên ⇒ chọn sẵn đúng những người được nhắc
   (chỉ người mình được chỉ đạo); không có @ mới lấy mặc định của kênh (trưởng đơn vị / người bên kia chat riêng) */
function nhanTagCD(m, txt){ const ids=[...new Set([...(m&&m.tag||[]), ...S.users.filter(u=>u.name&&String(txt||'').includes('@'+u.name)).map(u=>u.id)])]
    .filter(id=>id!==S.me&&U(id)&&nhanCDDuoc(id));
  return ids.length?ids.map(id=>({t:'u',id})):null; }
function nhanMacDinh(ch){ if(ch.startsWith('n:')) return []; if(ch.startsWith('r:')){ const kia=ch.split(':').slice(1).find(x=>x!==S.me); return [{t:'u',id:kia}]; }
  const o=O(ch.slice(2)); return o.head&&o.head!==S.me&&nhanCDDuoc(o.head)?[{t:'u',id:o.head}]:[]; }  /* kênh phòng mình làm trưởng (hoặc phó – trưởng là cấp trên) → chưa chọn sẵn, tự chọn người */
/* bản 131 (BUG-01, anh chốt 10/12/2026): CẤP DƯỚI KHÔNG CHỈ ĐẠO CẤP TRÊN, không chỉ đạo người ngang cấp.
   Người nhận chỉ đạo phải thuộc phạm vi cấp dưới của người gửi:
   • trưởng / phụ trách đơn vị ⇒ mọi người trong cây đơn vị đó (trừ chính mình);
   • phó đơn vị ⇒ người trong cây đơn vị đó, TRỪ trưởng và các phó khác (ngang cấp);
   • quản trị không giữ chức (tài khoản admin) ⇒ mọi người;
   luôn trừ chuỗi cấp trên của người gửi (quanLyCua lần lên). Máy chủ kiểm lại qua loiTaoMuc (dexuat.js). */
function chuoiCapTrenCD(uidv){ const r=new Set(); let x=uidv, n=0; while(n++<20){ const q=quanLyCua(x); if(!q||q===uidv||r.has(q)) break; r.add(q); x=q; } return r; }
function capDuoiCD(uidv=S.me){ const s=new Set();
  donViDungDau(uidv).concat(phuTrachCua(uidv)).forEach(o=>cayDuoi(o.id).forEach(id=>thanhVien(id).forEach(u=>s.add(u.id))));
  S.org.filter(o=>o.head!==uidv&&truongPho(o.id).includes(uidv)).forEach(o=>{ const ngang=new Set(truongPho(o.id));
    cayDuoi(o.id).forEach(id=>thanhVien(id).forEach(u=>{ if(id!==o.id||!ngang.has(u.id)) s.add(u.id); })); });
  /* bản 286: tài khoản quản trị không giữ chức KHÔNG chỉ đạo BGĐ / HĐQT (Chủ tịch, TGĐ, Phó TGĐ) – trừ khi bật cfgCD().qtLD (Quản trị → 💬 Kênh chat) */
  if(!s.size&&(laQuanTri(U(uidv))||(typeof laLanhDao==='function'&&laLanhDao(U(uidv))))) S.users.forEach(u=>{ if(!(typeof laLanhDao==='function'&&laLanhDao(u))||(laQuanTri(U(uidv))&&cfgCD().qtLD===true)) s.add(u.id); });
  chuoiCapTrenCD(uidv).forEach(id=>s.delete(id)); s.delete(uidv); return s; }
function nhanCDDuoc(id,uidv=S.me){ return capDuoiCD(uidv).has(id); }
const chanChiDaoCD = n => n.t==='u' ? (n.id===S.me ? 'chính mình' : nhanCDDuoc(n.id) ? '' : (typeof laLanhDao==='function'&&laLanhDao(U(n.id)) ? 'BGĐ / HĐQT – nhắn tin hoặc trình tờ trình' : chuoiCapTrenCD(S.me).has(n.id) ? 'cấp trên – nhắn tin hoặc trình tờ trình' : 'ngoài phạm vi chỉ đạo của bạn – nhắn tin'))
  : (nhanCDOrgDuoc(n.id) ? '' : (O(n.id)||{}).head===S.me ? 'đơn vị bạn đứng đầu – chọn người cụ thể' : 'ngoài phạm vi chỉ đạo của bạn');
function nhanCDOrgDuoc(oid,uidv=S.me){ const o=O(oid); if(!o) return false; return o.head?nhanCDDuoc(o.head,uidv):thanhVien(oid).some(u=>nhanCDDuoc(u.id,uidv)); }
/* '' = được; chuỗi = lý do (dùng chung giao diện + máy chủ) */
function loiCapChiDao(ds,uidv=S.me){ const sai=ds.filter(n=>n.t==='u'?!nhanCDDuoc(n.id,uidv):!nhanCDOrgDuoc(n.id,uidv));
  return sai.length?'Chỉ đạo chỉ gửi cho cấp dưới – không gửi cấp trên / ngang cấp: '+sai.map(n=>n.t==='u'?(tenNg(n.id)||''):tenNgan(O(n.id))).join(', ')+'. Cần nhờ thì dùng tin nhắn hoặc “＋ Giao việc”.':''; }
function moChiDao(tuTin){ if(!duocChiDao()){ toast('Chỉ đạo dành cho trưởng / phó đơn vị và lãnh đạo – dùng “＋ Giao việc” để nhờ đồng nghiệp'); return; } if(nhomDaTan(UI.chatKenh)){ toast('Nhóm đã giải tán, không gửi chỉ đạo được'); return; } if(kenhKhoa(UI.chatKenh)){ toast('Kênh đã khoá, không gửi chỉ đạo được'); return; } const m=tuTin?S.msgs.find(x=>x.id===tuTin):null; const tep=m?(m.files||[]):(UI.chatTep||[]);
  const txt=(m?m.t:($('#chat-o')?.value.trim()||'')) || (tep.length?'Xử lý theo tệp đính kèm: '+tep.map(f=>f.ten).join(', '):'');
  const d=new Date(); d.setDate(d.getDate()+1);
  CD={tuTin:tuTin||null, noi:txt, ds:nhanTagCD(m,txt)||nhanMacDinh(UI.chatKenh), han:d.toISOString().slice(0,10), gap:false, canNhan:true, files:tep.map(f=>({...f})), tuSoan:!m&&tep.length>0}; veChiDao(); }
function veChiDao(){ moHop(`<div class="dau"><h2 style="margin:0">📌 Gửi chỉ đạo</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div>
  <div class="than chu-to-hop">
    <label class="nhan-o">1. Nội dung chỉ đạo</label><textarea id="cd-noi" rows="3" style="width:100%" oninput="CD.noi=this.value">${esc(CD.noi)}</textarea>
    <label class="nhan-o">2. Giao cho</label><div class="hang"><button class="nut to ${CD.ds.length?'':'chinh'}" onclick="chonNguoiNhan(CD.ds,ds=>{CD.ds=ds;veChiDao()},'Chỉ đạo cho ai?',chanChiDaoCD)">👤 ${CD.ds.length?esc(tenDsNhan(CD.ds))+' — bấm để đổi':'Chưa chọn — bấm để chọn người nhận'}</button>
      ${CD.ds.length>1?`<span class="nhan tim">Mỗi nơi nhận một việc riêng, theo dõi được từng nơi</span>`:''}</div>
    ${htmlCachGiao('CD')}
    ${UI.chatKenh.startsWith('n:')?'<div class="ghi-chu">👥 Đây là nhóm chat: <b>chỉ người giao và người được giao</b> thấy chỉ đạo này, người khác trong nhóm không thấy.</div>'
      :UI.chatKenh.startsWith('k:')?(()=>{ const nn=CD.ds.flatMap(n=>n.t==='u'?[n.id]:[O(n.id).head]); const td=truongPho(UI.chatKenh.slice(2)).filter(u=>u!==S.me&&!nn.includes(u));
        return `<div class="ghi-chu">Cả kênh thấy tin chỉ đạo này, nhưng việc và thông báo chỉ gửi người được giao.${td.length?` Gán <b>theo dõi</b>: ${td.map(u=>esc(tenNg(u))).join(', ')} (trưởng / phó ${esc(tenNgan(O(UI.chatKenh.slice(2))))}).`:''}</div>`; })():''}
    ${CD.ds.some(n=>n.t==='o')?'<div class="ghi-chu">🏢 Chọn cả phòng / đơn vị = <b>việc chung</b>: trưởng phòng / đơn vị đó nhận rồi phân công lại cho người trong phòng.</div>':''}
    ${loiCapChiDao(CD.ds)?`<div class="ghi-chu"><b style="color:#c62828">⚠ ${esc(loiCapChiDao(CD.ds))}</b></div>`:''}${loiNoiNhan(CD.ds)?`<div class="ghi-chu"><b>⚠ ${esc(loiNoiNhan(CD.ds))}</b></div>`:nhacTrung(CD.ds)?`<div class="ghi-chu"><b>⚠ ${esc(nhacTrung(CD.ds))}</b></div>`:''}
    <label class="nhan-o">3. Hạn hoàn thành</label><div class="hang">${[[0,'Hôm nay'],[1,'Ngày mai'],[3,'3 ngày'],[7,'1 tuần']].map(([n,l])=>{ const d=new Date(); d.setDate(d.getDate()+n); const v=d.toISOString().slice(0,10); return `<button class="nut to ${CD.han===v?'chinh':''}" onclick="CD.han='${v}';veChiDao()">${l}</button>`; }).join('')}
      <input type="date" value="${CD.han}" onchange="CD.han=this.value" style="border:1px solid var(--vien);border-radius:6px;padding:8px"></div>
    <label class="nhan-o">4. Tệp gắn vào việc</label><div class="hang" style="flex-wrap:wrap">${CD.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="CD.files.splice(${i},1);veChiDao()">✕</a></span>`).join('')||'<span>Chưa có tệp.</span>'}<label class="nut">📎 Thêm tệp<input type="file" multiple class="an" onchange="CD.files=CD.files.concat([...this.files].map(ganTep));veChiDao()"></label></div>
    ${CD.files.length?'<div class="ghi-chu">Người nhận mở việc là thấy tệp, bấm để xem / tải về.</div>':''}
    <label class="nhan-o">5. Tuỳ chọn</label><div class="hang"><label><input type="checkbox" ${CD.gap?'checked':''} onchange="CD.gap=this.checked"> Gấp</label><label><input type="checkbox" ${CD.canNhan?'checked':''} onchange="CD.canNhan=this.checked"> Bắt buộc bấm “Đã nhận”</label></div>
  </div><div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="guiChiDao()">📌 Gửi chỉ đạo</button></div>`,'min(720px,96vw)'); }
function guiChiDao(boQuaTrung){ if(CD&&CD._dangGui) return; if(!duocChiDao()){ toast('Bạn không có quyền chỉ đạo'); return; } UI.chatXaDay=false; const noi=(CD.noi||'').trim(); if(!noi){ toast('Nhập nội dung chỉ đạo'); return; } if(!CD.ds.length){ toast('Chọn người hoặc đơn vị nhận'); return; } const loi=loiNoiNhan(CD.ds)||loiCapChiDao(CD.ds); if(loi){ toast(loi); return; }
  if(boQuaTrung!==true){ const tr=trungVuaGuiCT(UI.chatKenh,noi); if(tr&&tr.chidao){ hoiTrungCT(tr,()=>guiChiDao(true)); return; } }   /* bản 197 */
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi(uidsNhan(CD.ds),CD.han,()=>guiChiDao(true))) return;   /* bản 74: ngày nghỉ phép không giao việc */
  CD._dangGui=1;
  const ch=UI.chatKenh, now=new Date().toISOString(); let goc=CD.tuTin?S.msgs.find(m=>m.id===CD.tuTin):null;
  const nhom=ch.startsWith('n:'), nguoiNhan=[...new Set(CD.ds.flatMap(n=>n.t==='u'?[n.id]:[O(n.id).head]).filter(Boolean))];
  const theoDoi=ch.startsWith('k:')?truongPho(ch.slice(2)).filter(u=>u!==S.me&&!nguoiNhan.includes(u)):[];
  if(nhom || !goc || goc.u!==S.me || goc.chidao){ goc={id:uid('m'),ch,u:S.me,t:noi,at:now,reply:CD.tuTin&&goc?goc.id:null,pin:false,chidao:null,seen:[],files:CD.tuTin?[]:CD.files.map(f=>({...f}))}; if(nhom) goc.chiThay=[S.me,...nguoiNhan]; S.msgs.push(goc); if(typeof guiChiaBMSauGui==='function') guiChiaBMSauGui(goc); }
  const ids=taoViec(noi.length>90?noi.slice(0,88)+'…':noi, CD.ds, CD.han, CD.gap?'cao':'tb', {desc:noi, tuChat:goc.id, files:CD.files, chung:CD.chung, theoDoi});
  goc.chidao={tasks:ids, canNhan:CD.canNhan, nhieuNoi:ids.length>1, noi};   /* bản 177: giữ nội dung chỉ đạo (tin gốc có thể chỉ có tệp, không chữ) */
  /* giao cả phòng / đơn vị khác: báo vào kênh của đơn vị đó. Giao từng người: KHÔNG gửi cho cả phòng của họ */
  if(ids.length>1){ CD.ds.forEach((n,i)=>{ if(n.t!=='o') return; const kenhNoi='k:'+n.id; if(kenhNoi===ch||kenhKhoa(kenhNoi)) return;
      S.msgs.push({id:uid('m'),ch:kenhNoi,u:S.me,t:noi,at:now,reply:null,pin:false,chidao:{tasks:[ids[i]],canNhan:CD.canNhan,nhieuNoi:true,noi},seen:[]}); }); }
  const cb=$('#chat-o'); if(cb) cb.value=''; if(CD.tuSoan) UI.chatTep=[]; luu(); dongHop(); toast(ids.length>1?`Đã gửi chỉ đạo tới ${ids.length} nơi`:CD.ds.length>1?`Đã giao 1 việc chung cho ${CD.ds.length} người`:'Đã gửi chỉ đạo'); ve(); }

/* ---------- bản 179: TRIỂN KHAI THEO CHỈ ĐẠO (anh duyệt 12/12/2026) ----------
   Ví dụ: TGĐ chỉ đạo TP HCNS "triển khai cho các đơn vị". TP bấm ↘ Triển khai trên thẻ chỉ đạo ⇒ mỗi nơi nhận 1 VIỆC CON của việc TP
   (tkTu = việc TP, cdGoc = người chỉ đạo gốc), tin "↘ Triển khai theo chỉ đạo của …" gửi vào kênh đơn vị (nếu TP thấy kênh đó) hoặc chat riêng
   với trưởng đơn vị; kênh nhận chỉ đạo có 1 tin tóm tắt cho người chỉ đạo thấy. Phạm vi = cấp dưới của NGƯỜI CHỈ ĐẠO GỐC (TP được vượt cấp
   vì mang chỉ đạo), trừ chính TP và cấp trên của TP; hạn không sau hạn chỉ đạo. Người chỉ đạo gốc thấy cả cây (thayViec: cdGoc).
   Báo cáo ngược: các nơi báo xong ⇒ TP duyệt; TP bấm 📤 Báo cáo kết quả ⇒ bản tổng hợp tự gom từng nơi, gửi vào luồng chỉ đạo + việc TP chờ duyệt.
   Máy chủ kiểm lại qua loiTaoTK (dexuat.js loiTaoMuc). */
function viecGocTK(t){ let x=t, n=0; while(x&&x.tkTu&&n++<10) x=S.tasks.find(y=>y.id===x.tkTu); return x&&x.tuChat?x:null; }
const giaoGocTK = t => { const g=viecGocTK(t); return g?g.creator:null; };
const nhanTK = (t,uidv=S.me) => !!t&&(laNguoiLam(t,uidv)||(!!t.assigneeOrg&&O(t.assigneeOrg).head===uidv));
/* bản 199 (anh 14/12/2026: "triển khai có thể hiểu là thay giao việc… người đó triển khai để các bạn khác làm"): người nhận chỉ đạo – kể cả
   nhân viên – được ↘ Triển khai cho đồng nghiệp / cấp dưới trong phạm vi của người chỉ đạo gốc. Chỉnh theo đơn vị của người nhận:
   o.tk==='ld' ⇒ chỉ trưởng / phó (Quản trị → 💬 Kênh chat). */
const TK_AI = {'':'người nhận', ld:'chỉ trưởng / phó'};
const tkMoiNguoi = uidv => (O((U(uidv)||{}).org)||{}).tk!=='ld';
function duocTrienKhai(t,uidv=S.me){ return !!t&&!khoaViec(t)&&t.status!=='duyet'&&nhanTK(t,uidv)&&!!viecGocTK(t)&&(duocChiDao(uidv)||tkMoiNguoi(uidv))&&giaoGocTK(t)!==uidv; }
/* bản 225 (anh 14/12/2026: "giờ cho các trưởng phó phòng ban tại văn phòng công ty có thể được triển khai cho các đơn vị khi bgd hoặc chủ tịch yêu cầu"):
   trưởng / phó các phòng thuộc đơn vị cấu hình (mặc định Cơ quan Công ty 'CQ') đang TRIỂN KHAI chỉ đạo mà người chỉ đạo gốc là BGĐ / Chủ tịch
   (laLanhDao: Chủ tịch HĐQT, TGĐ, Phó TGĐ) ⇒ được giao cho người ở mọi đơn vị, trừ BGĐ / HĐQT, cấp trên của mình.
   Không có chỉ đạo gốc của BGĐ / CT ⇒ luật cũ. Chỉnh ở Quản trị → Tài khoản & phân quyền → 💬 Kênh chat (S.cauHinhCD, chỉ quản trị hệ thống). */
const cfgCD = () => Object.assign({bat:true, dv:'CQ', qtLD:false}, S.cauHinhCD||{});
function moRongTK(uidv,G){ const c=cfgCD(); if(!c.bat||!c.dv||!O(c.dv)) return false; const g=U(G); if(!g||!(typeof laLanhDao==='function'&&laLanhDao(g))) return false;
  const cay=new Set(cayDuoi(c.dv)); return S.org.some(o=>cay.has(o.id)&&(o.head===uidv||truongPho(o.id).includes(uidv))); }
function capTK(uidv,G){ const s=capDuoiCD(G);
  if(moRongTK(uidv,G)) S.users.forEach(u=>{ if(u.trangThai!=='khoa'&&!(typeof laLanhDao==='function'&&laLanhDao(u))&&!(typeof hangCD==='function'&&hangCD(u)<=2)) s.add(u.id); }); chuoiCapTrenCD(uidv).forEach(x=>s.delete(x)); s.delete(uidv); s.delete(G); return s; }
function loiCapTK(ds,uidv,G){ const s=capTK(uidv,G);
  const sai=ds.filter(n=>{ if(n.t==='u') return !s.has(n.id)||(n.ph||[]).some(x=>!s.has(x)); const o=O(n.id); if(!o||!o.id) return true; return o.head?!s.has(o.head):!thanhVien(n.id).some(x=>s.has(x.id)); });
  return sai.length?`Chỉ triển khai trong phạm vi chỉ đạo của ${(U(G)||{}).name||''} (không giao cho chính mình, cấp trên của mình): `+sai.map(n=>n.t==='u'?((U(n.id)||{}).name||''):tenNgan(O(n.id))).join(', '):''; }
/* '' = được (dùng chung máy chủ): v = việc con mới, u = người tạo */
function loiTaoTK(v,u){ const p=S.tasks.find(t=>t.id===v.tkTu); if(!p) return 'Không thấy việc nhận chỉ đạo để triển khai';
  if(v.parent!==p.id) return 'Việc triển khai phải là việc con của việc nhận chỉ đạo';
  if(!duocTrienKhai(p,u)) return 'Chỉ người nhận chỉ đạo (chưa xong) mới triển khai được';
  const G=giaoGocTK(p); if(v.cdGoc!==G) return 'Sai người chỉ đạo gốc';
  const l=loiCapTK([v.assignee?{t:'u',id:v.assignee,ph:v.phoiHop||[]}:{t:'o',id:v.assigneeOrg}].filter(n=>n.id),u,G); if(l) return l;
  if(p.due&&v.due&&v.due>p.due) return 'Hạn triển khai không được sau hạn chỉ đạo ('+ngayVN(p.due)+')';
  return ''; }
let TKCD=null;
function moTrienKhai(tid){ const t=S.tasks.find(x=>x.id===tid); if(!duocTrienKhai(t)){ toast('Chỉ người nhận chỉ đạo (chưa xong) mới triển khai được'); return; }
  const d=new Date(); d.setDate(d.getDate()+3); let han=d.toISOString().slice(0,10); if(t.due&&han>t.due) han=t.due;
  TKCD={tid, noi:'', ds:[], han, files:[], canNhan:true}; veTrienKhai(); }
function veTrienKhai(){ const t=S.tasks.find(x=>x.id===TKCD.tid), g=viecGocTK(t), G=giaoGocTK(t), mg=S.msgs.find(m=>m.id===g.tuChat);
  const noiGoc=mg&&mg.chidao?noiCD(mg):(g.desc||g.title), loi=TKCD.ds.length?(loiNoiNhan(TKCD.ds)||loiCapTK(TKCD.ds,S.me,G)):'';
  const nut=[[1,'Ngày mai'],[3,'3 ngày'],[7,'1 tuần']].map(([n,l])=>{ const d=new Date(); d.setDate(d.getDate()+n); const v=d.toISOString().slice(0,10); return t.due&&v>t.due?'':`<button class="nut to ${TKCD.han===v?'chinh':''}" onclick="TKCD.han='${v}';veTrienKhai()">${l}</button>`; }).join('');
  moHop(`<div class="dau"><h2 style="margin:0">↘ Triển khai chỉ đạo</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div>
  <div class="than chu-to-hop">
    <div class="cd-noi"><span class="cd-nhan">📌 Chỉ đạo của ${esc(tenNg(G))}</span>${esc(noiGoc)}${t.due?`<div style="margin-top:4px">Hạn chỉ đạo: <b>${ngayVN(t.due)}</b></div>`:''}</div>
    <label class="nhan-o">1. Hướng dẫn triển khai (ghi thêm cho nơi nhận)</label><textarea id="tk-noi" rows="3" style="width:100%" placeholder="Ví dụ: Các đơn vị rà soát và gửi danh sách về Phòng HCNS trước ngày …" oninput="TKCD.noi=this.value">${esc(TKCD.noi)}</textarea>
    <label class="nhan-o">2. Triển khai cho</label><div class="hang"><button class="nut to ${TKCD.ds.length?'':'chinh'}" onclick="chonNguoiNhan(TKCD.ds,ds=>{TKCD.ds=ds;veTrienKhai()},'Triển khai cho ai?')">👤 ${TKCD.ds.length?esc(tenDsNhan(TKCD.ds))+' — bấm để đổi':'Chưa chọn — bấm để chọn đơn vị / người'}</button></div>
    <div class="ghi-chu">Mỗi nơi nhận <b>một việc riêng</b> nằm dưới việc của bạn. Chọn cả đơn vị = trưởng đơn vị nhận rồi phân công tiếp. Được giao <b>trong phạm vi chỉ đạo của ${esc(tenNg(G))}</b>, tin ghi rõ "Triển khai theo chỉ đạo của ${esc(tenNg(G))}".</div>
    ${loi?`<div class="ghi-chu"><b style="color:#c62828">⚠ ${esc(loi)}</b></div>`:''}
    <label class="nhan-o">3. Hạn cho nơi nhận</label><div class="hang">${nut}<input type="date" value="${TKCD.han}" ${t.due?`max="${t.due}"`:''} onchange="TKCD.han=this.value;if(ngayDuHN(this.value))veTrienKhai()" style="border:1px solid var(--vien);border-radius:6px;padding:8px"></div>
    ${t.due&&TKCD.han>t.due?`<div class="ghi-chu"><b style="color:#c62828">⚠ Hạn không được sau hạn chỉ đạo ${ngayVN(t.due)}</b></div>`:''}
    <label class="nhan-o">4. Tệp gửi kèm</label><div class="hang" style="flex-wrap:wrap">${TKCD.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="TKCD.files.splice(${i},1);veTrienKhai()">✕</a></span>`).join('')||'<span>Chưa có tệp.</span>'}<label class="nut">📎 Thêm tệp<input type="file" multiple class="an" onchange="TKCD.files=TKCD.files.concat([...this.files].map(ganTep));veTrienKhai()"></label></div>
    <label class="nhan-o">5. Tuỳ chọn</label><div class="hang"><label><input type="checkbox" ${TKCD.canNhan?'checked':''} onchange="TKCD.canNhan=this.checked"> Bắt buộc bấm “Đã nhận”</label></div>
  </div><div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="guiTrienKhai()">↘ Gửi triển khai</button></div>`,'min(720px,96vw)'); }
function guiTrienKhai(){ if(TKCD.han&&!ngayDuHN(TKCD.han)){ toast('Ngày hạn chưa đúng – chọn lại ngày'); return; } const p=S.tasks.find(x=>x.id===TKCD.tid); if(!duocTrienKhai(p)){ toast('Bạn không triển khai được việc này'); return; }
  const G=giaoGocTK(p), g=viecGocTK(p), mg=S.msgs.find(m=>m.id===g.tuChat);
  if(!TKCD.ds.length){ toast('Chọn đơn vị / người nhận'); return; }
  const loi=loiNoiNhan(TKCD.ds)||loiCapTK(TKCD.ds,S.me,G); if(loi){ toast(loi); return; }
  if(!TKCD.han){ toast('Chọn hạn'); return; } if(p.due&&TKCD.han>p.due){ toast('Hạn không được sau hạn chỉ đạo '+ngayVN(p.due)); return; }
  if(TKCD.ds.some(n=>n.t==='o'&&!O(n.id).head)){ toast('Đơn vị chưa có trưởng – chọn người nhận cụ thể'); return; }
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi(uidsNhan(TKCD.ds),TKCD.han,guiTrienKhai)) return;
  const now=new Date().toISOString(), dot=uid('d'), them=(TKCD.noi||'').trim(), noiGoc=mg&&mg.chidao?noiCD(mg):(g.desc||g.title);
  const noi=`↘ Triển khai theo chỉ đạo của ${tenNg(G)}: “${noiGoc}”`+(them?'\n'+them:'');
  const tieuDe=(them||noiGoc), title=tieuDe.length>90?tieuDe.slice(0,88)+'…':tieuDe, ids=[];
  TKCD.ds.forEach(n=>{ const nhan=n.t==='u'?n.id:O(n.id).head, kenhDV='k:'+n.id;
    const ch=n.t==='o'&&thayKenh(kenhDV)&&!kenhKhoa(kenhDV)?kenhDV:kenhRieng(S.me,nhan);
    const m={id:uid('m'),ch,u:S.me,t:noi,at:now,reply:null,pin:false,chidao:null,seen:[],files:TKCD.files.map(f=>({...f}))}; S.msgs.push(m);
    const [id]=taoViec(title,[n],TKCD.han,p.priority||'tb',{desc:noi,tuChat:m.id,files:TKCD.files,parent:p.id,them:{tkTu:p.id,cdGoc:G}});
    m.chidao={tasks:[id],canNhan:TKCD.canNhan,nhieuNoi:TKCD.ds.length>1,noi,tk:p.id,dot}; ids.push(id); });
  if(mg&&thayKenh(mg.ch)&&!kenhKhoa(mg.ch)&&!(mg.ch.startsWith('n:')&&nhomDaTan(mg.ch))){   /* tin tóm tắt trong luồng chỉ đạo – người chỉ đạo thấy ngay */
    const s={id:uid('m'),ch:mg.ch,u:S.me,t:`↘ Đã triển khai cho ${tenDsNhan(TKCD.ds)} – hạn ${ngayVN(TKCD.han)}`+(them?'\n'+them:''),at:now,reply:mg.id,pin:false,seen:[],chidao:{tasks:ids.slice(),canNhan:TKCD.canNhan,nhieuNoi:ids.length>1,noi,tk:p.id,dot,tomTat:1}};
    if(mg.chiThay) s.chiThay=[...new Set([...mg.chiThay,S.me])]; S.msgs.push(s); }
  if(!p.nhan) p.nhan=now; if(p.status==='chua') p.status='dang';
  ghiNhatKy(p,'Triển khai cho '+tenDsNhan(TKCD.ds)+' – hạn '+ngayVN(TKCD.han));
  luu(); dongHop(); toast(`Đã triển khai tới ${ids.length} nơi`); ve(); }
/* cây triển khai dưới 1 việc (đệ quy, tối đa 3 tầng) */
const conTK = t => S.tasks.filter(x=>x.tkTu===t.id&&x.status!=='huy'&&thayViec(x));
function cayTK(t, tang=0){ const con=conTK(t); if(!con.length||tang>2) return '';
  const xong=con.filter(x=>x.status==='xong').length, qh=con.filter(quaHan).length, mo=UI.cdMo&&UI.cdMo[t.id];
  return `<div class="cd-tk"><div class="cd-tk-dau"><span>↘ Đã triển khai <b>${con.length}</b> nơi · Xong <b>${xong}/${con.length}</b>${qh?` · <b style="color:#c62828">${qh} quá hạn</b>`:''}</span><a onclick="(UI.cdMo=UI.cdMo||{})['${t.id}']=!${mo?1:0};ve()">${mo?'Thu gọn':'Xem từng nơi'}</a></div>
    ${mo?con.map(x=>`<div class="cd-dong cd-dong-tk"><div class="cd-ten">${x.assignee?`${anh(U(x.assignee),20)}<span class="t">${esc(tenNg(x.assignee))}</span>`:`🏢 <span class="t">${esc(tenNgan(O(x.assigneeOrg)))}</span>`}</div><span class="cd-han">${x.due?'Hạn '+ngayVN(x.due).slice(0,5):''}</span>${x.status==='xong'?'<span class="nhan xanh">Xong</span>':quaHan(x)?`<span class="nhan do">Quá hạn ${soNgay(x.due,homNay())} ngày</span>`:!x.nhan?'<span class="nhan den">Chưa nhận</span>':`<span class="nhan lam">${TT[x.status]}</span>`}<a onclick="moViec('${x.id}')">Mở</a></div>${cayTK(x,tang+1)}`).join(''):''}</div>`; }
/* nút của người nhận chỉ đạo dưới dòng của mình */
function nutTK(t){ if(!nhanTK(t)||khoaViec(t)) return ''; const tk=duocTrienKhai(t), bc=conTK(t).length&&t.status!=='duyet';
  return tk||bc?`<div class="cd-tk-nut">${tk?`<button class="nut nho" onclick="moTrienKhai('${t.id}')">↘ Triển khai</button>`:''}${bc?`<button class="nut nho chinh" onclick="moBaoCaoTK('${t.id}')">📤 Báo cáo kết quả</button>`:''}</div>`:''; }
function tongHopTK(t){ const g=viecGocTK(t)||t, con=conTK(t);
  const dong=x=>{ const ai=x.assignee?tenNg(x.assignee):tenNgan(O(x.assigneeOrg)), ck=[...(x.comments||[])].reverse().find(c=>nguoiLam(x).includes(c.u)||c.u===O(x.assigneeOrg||'').head);
    return `- ${ai}: ${x.status==='xong'?'Xong'+(x.doneAt?' '+ngayVN(x.doneAt):''):quaHan(x)?'Quá hạn '+soNgay(x.due,homNay())+' ngày':TT[x.status]}${ck?' – '+String(ck.t).replace(/\s+/g,' ').slice(0,200):''}`; };
  return `Kết quả triển khai “${g.desc&&g.desc.length<=160?g.desc:g.title}”: ${con.filter(x=>x.status==='xong').length}/${con.length} nơi xong.\n`+con.map(dong).join('\n'); }
let BCTK=null;
function moBaoCaoTK(tid){ const t=S.tasks.find(x=>x.id===tid); if(!t||!nhanTK(t)||khoaViec(t)){ toast('Không báo cáo được việc này'); return; }
  BCTK={tid, noi:tongHopTK(t)}; const con=conTK(t), chua=con.filter(x=>x.status!=='xong').length;
  moHop(`<div class="dau"><h2 style="margin:0">📤 Báo cáo kết quả cho ${esc(tenNg(t.creator))}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div>
  <div class="than chu-to-hop">${chua?`<div class="ghi-chu"><b style="color:#c62828">⚠ Còn ${chua}/${con.length} nơi chưa xong.</b> Vẫn báo cáo được (ghi rõ lý do).</div>`:''}
    <label class="nhan-o">Nội dung báo cáo (đã tự gom từng nơi – sửa thêm nếu cần)</label><textarea id="bctk-noi" rows="9" style="width:100%" oninput="BCTK.noi=this.value">${esc(BCTK.noi)}</textarea>
    <div class="ghi-chu">Gửi vào luồng chỉ đạo trong chat + ghi vào việc; việc chuyển <b>chờ ${esc(tenNg(t.creator))} duyệt</b>.</div></div>
  <div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="guiBaoCaoTK()">📤 Gửi báo cáo</button></div>`,'min(720px,96vw)'); }
function guiBaoCaoTK(){ const t=S.tasks.find(x=>x.id===BCTK.tid), noi=(BCTK.noi||'').trim(); if(!t||!noi){ toast('Nhập nội dung báo cáo'); return; }
  const now=new Date().toISOString(); t.comments.push({u:S.me,t:'📤 Báo cáo kết quả:\n'+noi,at:now}); ghiNhatKy(t,'Báo cáo kết quả triển khai');
  const mg=S.msgs.find(m=>m.id===t.tuChat);
  if(mg&&thayKenh(mg.ch)&&!kenhKhoa(mg.ch)&&!(mg.ch.startsWith('n:')&&nhomDaTan(mg.ch))){ const r={id:uid('m'),ch:mg.ch,u:S.me,t:'📤 Báo cáo kết quả: '+noi,at:now,reply:mg.id,pin:false,chidao:null,seen:[]}; if(mg.chiThay) r.chiThay=mg.chiThay.slice(); S.msgs.push(r); }
  baoTin([t.creator],'viec',`${tenNg(S.me)} báo cáo kết quả: ${t.title}`,{k:'viec',id:t.id});
  dongHop(); datTrangThai.boQua=1; try{ datTrangThai(t.id,'xong'); } finally{ datTrangThai.boQua=0; } luu(); ve(); toast('Đã gửi báo cáo'); }

/* ---------- Nhắn tới… (Ctrl+K) ---------- */
function moNhanToi(){ moHop(`<div class="dau"><h2 style="margin:0">💬 Nhắn tới…</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕ Đóng</button></div><div class="than"><input id="nt-o" class="o-lon" placeholder="Gõ tên đơn vị, phòng hoặc người — ví dụ: thắng lợi kế toán" oninput="veNhanToi()" onkeydown="if(event.key==='Enter'){const a=$('#nt-ds .muc-nt');a&&a.click()}">
  <div id="nt-ds" style="margin-top:10px"></div></div>`,'min(640px,96vw)'); veNhanToi(); setTimeout(()=>$('#nt-o')?.focus(),30); }
function veNhanToi(){ const q=$('#nt-o').value; const kq=[];
  S.org.forEach(o=>{ if(!thayKenh('k:'+o.id)) return; const cha=O(o.parent); const ten=o.name+' '+(cha?cha.name+' '+viTat(cha):''); if(khopTim(ten,q)) kq.push({ic:'🏢',ten:o.name,phu:(cha?cha.name+' · ':'')+o.loai, go:`moKenh('k:${o.id}')`, n:soChuaDoc('k:'+o.id)}); });
  (S.nhom||[]).forEach(g=>{ if(g.tv.includes(S.me)&&!boNhomTanCT('n:'+g.id)&&khopTim(g.ten,q)) kq.push({ic:'👥',ten:g.ten,phu:'Nhóm · '+g.tv.length+' người',go:`moKenh('n:${g.id}')`,n:soChuaDoc('n:'+g.id)}); });
  S.users.forEach(u=>{ if(u.id===S.me) return; if(khopTim(u.name+' '+u.title+' '+O(u.org).name,q)){ const dc=nhanDuoc(S.me,u.id), gui=loiMoiGiua(S.me,u.id);
    kq.push({ic:'👤',ten:u.name,phu:u.title+' · '+tenNgan(O(u.org)), go:dc?`moChatRieng('${u.id}')`:`moKetNoi('${u.id}')`, nut:dc?'Nhắn ➤':gui&&gui.tu===S.me?'⏳ Đã mời':gui?'🤝 Trả lời':'🤝 Kết nối'}); } });
  $('#nt-ds').innerHTML = kq.slice(0,12).map(x=>`<div class="muc-nt" onclick="${x.go}"><span style="font-size:22px">${x.ic}</span><div style="flex:1"><b>${esc(x.ten)}</b><div>${esc(x.phu)}</div></div>${x.n?`<span class="nhan lam">${x.n} mới</span>`:''}<span class="nut nho ${x.nut&&x.nut!=='Nhắn ➤'?'':'chinh'}">${x.nut||'Nhắn ➤'}</span></div>`).join('') || '<div>Không tìm thấy.</div>'; }

/* ---------- Theo dõi chỉ đạo ---------- */
function trangChiDao(){ const cdd=duocChiDao(); const loc=cdd?(UI.cdLoc||'toigiao'):'toinhan';   /* bản 131: nhân viên chỉ xem chỉ đạo mình nhận */ const pv=phamVi(S.me);
  let ds=S.msgs.filter(m=>m.chidao && thayTin(m) && !(m.chidao.nhieuNoi && S.msgs.some(g=>g!==m&&g.chidao&&g.t===m.t&&g.u===m.u&&g.at===m.at&&g.chidao.tasks.length>m.chidao.tasks.length)) && !(m.chidao.dot&&!m.chidao.tomTat&&S.msgs.some(g=>g.chidao&&g.chidao.tomTat&&g.chidao.dot===m.chidao.dot&&thayTin(g))));   /* bản 179 */
  const tasksOf=m=>m.chidao.tasks.map(id=>S.tasks.find(t=>t.id===id)).filter(t=>t&&t.status!=='huy');   /* bản 167: việc huỷ / thu hồi không tính */
  ds=ds.filter(m=>tasksOf(m).length);
  if(loc==='toigiao') ds=ds.filter(m=>m.u===S.me);
  else if(loc==='toinhan') ds=ds.filter(m=>tasksOf(m).some(t=>laNguoiLam(t)||(t.assigneeOrg&&O(t.assigneeOrg).head===S.me)));
  else ds=ds.filter(m=>laQuanTri(toi())||m.u===S.me||tasksOf(m).some(t=>thayViec(t)));
  ds.sort((a,b)=>b.at.localeCompare(a.at));
  const ds0=ds.length, tong=ds.reduce((a,m)=>{ const ts=tasksOf(m); a.n+=ts.length; a.qh+=ts.filter(quaHan).length; a.cn+=ts.filter(t=>!t.nhan&&t.status!=='xong').length; a.x+=ts.filter(t=>t.status==='xong').length; return a; },{n:0,qh:0,cn:0,x:0});
  /* bản 182 (anh 12/12/2026: "các ô này không chọn được à, làm sao cho giống trang chính"): bấm ô số = lọc chỉ đạo có việc quá hạn / chưa nhận / đã xong; bấm lại hoặc ô Chỉ đạo = bỏ lọc */
  const LOC_SO_CD={qh:['Quá hạn',quaHan],cn:['Chưa bấm nhận',t=>!t.nhan&&t.status!=='xong'],x:['Đã xong',t=>t.status==='xong']};
  const so=LOC_SO_CD[UI.cdSo]?UI.cdSo:''; if(so) ds=ds.filter(m=>tasksOf(m).some(LOC_SO_CD[so][1]));
  const oSo=(k,mau,ten,n,mt)=>`<div class="the o-so ${mau}${k&&so===k?' o-so-chon':''}" role="button" tabindex="0" onclick="UI.cdSo='${k&&so!==k?k:''}';ve()" onkeydown="if(event.key==='Enter')this.click()"><span class="ten">${ten}</span><span class="so-lon">${n}</span><span class="mo-ta">${mt}</span></div>`;
  return `<div class="luoi luoi-4">${oSo('','xanh','Chỉ đạo',ds0,tong.n+' việc sinh ra'+(so?' · bấm để xem tất cả':''))}
    ${oSo('qh','do','Quá hạn',tong.qh,tong.qh?'Bấm để xem':'Không có')}${oSo('cn','cam','Chưa bấm nhận',tong.cn,tong.cn?'Bấm để xem':'Không có')}
    ${oSo('x','tim','Đã xong',tong.x+'/'+tong.n,tong.x?'Bấm để xem':'Chưa có')}</div>
  ${so?`<div class="kiem" style="margin-bottom:8px">Đang lọc: <b>${LOC_SO_CD[so][0]}</b> – ${ds.length} chỉ đạo · <a onclick="UI.cdSo='';ve()">✕ Bỏ lọc</a></div>`:''}
  <div class="tab">${[['toigiao','Tôi chỉ đạo'],['toinhan','Tôi nhận'],['tatca','Tất cả trong phạm vi']].filter(x=>cdd||x[0]==='toinhan').map(([k,t])=>`<a class="${loc===k?'on':''}" onclick="UI.cdLoc='${k}';ve()">${t}</a>`).join('')}</div>
  ${ds.map(m=>{ const ts=tasksOf(m), han=[...new Set(ts.map(t=>t.due).filter(Boolean))].sort(), f=tepCD(m);
    return `<div class="the" style="margin-bottom:10px"><div class="hang" style="align-items:flex-start"><div class="cd-noi" style="flex:1;min-width:0"><span class="cd-nhan">📌 Nội dung chỉ đạo</span>${esc(noiCD(m))}</div><a style="white-space:nowrap" onclick="moKenh('${m.ch}','${m.id}')">Xem trong chat →</a></div>
    ${f.length?`<div class="cd-tep"><b>Tệp kèm:</b> ${f.map(x=>tepHtml(x)).join('')}</div>`:''}
    <div class="cd-tt">Người giao: <b>${esc(tenNg(m.u))}</b> · ${gioVN(m.at)} · kênh <b>${esc(tenKenh(m.ch))}</b>${han.length?` · Hạn: <b>${han.map(h=>ngayVN(h)).join(', ')}</b>`:''}${m.chidao.canNhan?' · Bắt buộc bấm “Đã nhận”':''}</div>${theChiDao(m,1)}</div>`; }).join('')||'<div class="the">Chưa có chỉ đạo nào trong mục này.</div>'}`; }

/* ---------- NHÓM CHAT: mời người nhiều đơn vị, quyền thêm người theo cấp ----------
   Ban Giám đốc Công ty (TGĐ, Phó TGĐ): thêm mọi người · Văn phòng Công ty (Cơ quan Công ty): thêm người mọi đơn vị
   Lãnh đạo đơn vị / trưởng phòng: người trong phạm vi mình phụ trách · Nhân viên: người cùng phòng */
const NH = id => (S.nhom||[]).find(g=>g.id===id);
function laBGDCty(u){ u=U(u); if(!u) return false; return u.role==='tgd' || (u.role==='gd' && ['Ngành','Công ty mẹ','Hội đồng quản trị'].includes((O(u.org)||{}).loai)); }
const laVPCty = u => cayDuoi('CQ').includes((U(u)||{}).org);
function phamViThem(u=S.me){ if(laBGDCty(u)||laVPCty(u)||coQuyen(u,'nhomTatCa')) return S.org.map(o=>o.id);
  const dd=donViDungDau(u); return dd.length?[...new Set(dd.flatMap(o=>cayDuoi(o.id)))]:[(U(u)||{}).org]; }
function moTaQuyen(u=S.me){ if(laBGDCty(u)) return 'Ban Giám đốc Công ty – thêm được mọi người';
  if(laVPCty(u)) return 'Văn phòng Công ty – thêm được người ở mọi đơn vị';
  if(coQuyen(u,'nhomTatCa')) return 'Được gán quyền mời mọi người vào nhóm chat';
  const dd=donViDungDau(u); if(dd.length) return 'Lãnh đạo '+dd.map(o=>tenNgan(o)).join(', ')+' – thêm được người trong phạm vi này';
  return 'Thêm được người cùng '+tenNgan(O((U(u)||{}).org)); }
const coTheThem = (u,ai) => phamViThem(u).includes((U(ai)||{}).org) || laLienHe(u,ai);
let NM={};
function moNhom(id){ const g=id?NH(id):null; NM=g?{id,ten:g.ten,tv:g.tv.slice(),goc:g.tv.slice(),tim:'',tatCa:g.tatCa||''}:{id:null,ten:'',tv:[S.me],goc:[],tim:'',tatCa:''}; veNhom(); }
function veNhom(){ const g=NM.id?NH(NM.id):null, laQT=(!g||g.qt.includes(S.me)||laQuanTri(toi()))&&!(g&&g.giaiTan);
  moHop(`<div class="dau"><h2 style="margin:0">👥 ${g?'Thành viên nhóm':'Tạo nhóm mới'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">Tên nhóm</label><input id="nm-ten" class="o-nhap" value="${esc(NM.ten)}" ${laQT?'':'disabled'} placeholder="Ví dụ: Đóng kỳ T12 – Ngành Gỗ">
    <label class="nhan-o">📢 Ai được dùng @Tất cả (báo cả nhóm)</label><select id="nm-tatca" class="o-nhap" ${laQT?'':'disabled'} onchange="NM.tatCa=this.value">${Object.entries(TAT_CA_AI).map(([k,t])=>`<option value="${k}" ${(NM.tatCa||'')===k?'selected':''}>${k?'Mọi thành viên nhóm':'Chỉ trưởng nhóm / quản trị nhóm'}</option>`).join('')}</select>
    <div class="kiem" style="background:var(--chinh-nhat);margin-top:10px">Quyền của bạn: <b>${esc(moTaQuyen())}</b></div>
    <label class="nhan-o">Thành viên (${NM.tv.length})</label><div class="ds-tv">${NM.tv.map(u=>`<span class="tv">${anh(U(u),22)} ${esc(tenNg(u))}${g&&g.tao===u?' <b>· trưởng nhóm</b>':''}${u!==S.me&&(laQT||!NM.goc.includes(u))?`<a title="Bỏ khỏi nhóm" onclick="NM.ten=$('#nm-ten').value;NM.tv=NM.tv.filter(x=>x!=='${u}');veNhom()">✕</a>`:''}</span>`).join('')}</div>
    <label class="nhan-o">Thêm người</label><input id="nm-tim" class="o-nhap" placeholder="Gõ tên, chức vụ hoặc đơn vị…" value="${esc(NM.tim)}" oninput="NM.tim=this.value;veDsThem()">
    <div id="nm-ds" class="ds-nhan" style="margin-top:6px;max-height:300px"></div></div>
    <div class="chan">${g?`<button class="nut to" style="margin-right:auto" onclick="moRoiNhom('${g.id}')">🚪 Rời / giải tán nhóm</button>`:''}${g&&g.giaiTan?`<button class="nut to" onclick="dongHop()">Đóng</button>`:`<button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuNhom()">${g?'Lưu':'Tạo nhóm'}</button>`}</div>`,'min(640px,96vw)');
  veDsThem(); }
function veDsThem(){ const pv=phamViThem(), q=NM.tim||'';
  const h=thuTuCay(GOC_TC()).filter(o=>pv.includes(o)).map(o=>{ const ds=xepCD(thanhVien(o),o).filter(u=>!NM.tv.includes(u.id)&&khopTim(u.name+' '+u.title+' '+O(o).name,q)); if(!ds.length) return '';
    return `<div class="nhom-them"><div class="hang"><b style="flex:1">🏢 ${esc(tenNgan(O(o)))}</b>${ds.length>1?`<button class="nut nho" onclick="themTV([${ds.map(u=>`'${u.id}'`).join(',')}])">＋ Cả ${ds.length} người</button>`:''}</div>
      ${ds.map(u=>`<div class="muc-tag" onclick="themTV(['${u.id}'])">${anh(u,26)}<div style="flex:1;min-width:0"><b>${esc(u.name)}</b><div>${esc(u.title)}</div></div><span class="nut nho">＋ Thêm</span></div>`).join('')}</div>`; }).join('');
  $('#nm-ds').innerHTML=h||'<div>Không còn ai trong phạm vi bạn được thêm.</div>'; }
function themTV(ds){ NM.ten=$('#nm-ten').value; ds.forEach(u=>{ if(coTheThem(S.me,u)&&!NM.tv.includes(u)) NM.tv.push(u); }); veNhom(); }
function luuNhom(){ if(NM.id&&(NH(NM.id)||{}).giaiTan){ dongHop(); return; } NM.ten=$('#nm-ten').value.trim(); if(!NM.ten){ toast('Đặt tên nhóm'); return; } if(NM.tv.length<2){ toast('Thêm ít nhất 1 người'); return; }
  let g=NM.id?NH(NM.id):null; const now=new Date().toISOString(), he=t=>S.msgs.push({id:uid('m'),ch:'n:'+g.id,u:S.me,t,at:now,he:true,seen:[]}); let moi=[];
  S.nhom=S.nhom||[];
  if(!g){ g={id:uid('g'),ten:NM.ten,tao:S.me,qt:[S.me],tv:NM.tv.slice(),at:now}; if(NM.tatCa) g.tatCa=NM.tatCa; S.nhom.push(g); he(`${tenNg(S.me)} đã tạo nhóm “${g.ten}” với ${g.tv.length} người`); moi=g.tv; }
  else { const them=NM.tv.filter(u=>!g.tv.includes(u)), bo=g.tv.filter(u=>!NM.tv.includes(u));
    if(g.ten!==NM.ten){ he(`${tenNg(S.me)} đổi tên nhóm thành “${NM.ten}”`); g.ten=NM.ten; }
    if((g.tatCa||'')!==(NM.tatCa||'')&&(g.qt.includes(S.me)||laQuanTri(toi()))){ if(NM.tatCa) g.tatCa=NM.tatCa; else delete g.tatCa; he(`${tenNg(S.me)} đặt @Tất cả: ${NM.tatCa?'mọi thành viên dùng được':'chỉ trưởng / quản trị nhóm'}`); }
    if(them.length) he(`${tenNg(S.me)} đã thêm ${them.map(u=>tenNg(u)).join(', ')}`);
    if(bo.length) he(`${tenNg(S.me)} đã bỏ ${bo.map(u=>tenNg(u)).join(', ')} khỏi nhóm`);
    g.tv=NM.tv.slice(); moi=them; }
  baoTin(moi,'chat',`${tenNg(S.me)} đã thêm bạn vào nhóm “${g.ten}”`,{k:'chat',ch:'n:'+g.id});
  const laMoi=!NM.id; dongHop(); luu(); moKenh('n:'+g.id); toast(laMoi?'Đã tạo nhóm':'Đã cập nhật nhóm'); }
/* bản 44: rời / giải tán nhóm — nút 🚪 ở đầu kênh nhóm.
   Rời: trưởng nhóm rời thì quyền trưởng nhóm chuyển cho quản trị nhóm khác (không có thì người đầu danh sách); người cuối rời = giải tán.
   Giải tán (trưởng nhóm, quản trị nhóm, quản trị hệ thống): KHÔNG xoá — giữ tin + tệp để thành viên xem lại, khoá nhắn tiếp (g.giaiTan). */
const coGiaiTan = g => !!g && !g.giaiTan && (g.tao===S.me || (g.qt||[]).includes(S.me) || laQuanTri(toi()));
function moRoiNhom(id){ const g=NH(id); if(!g) return; const laTV=g.tv.includes(S.me);
  hopNho(`<div class="hoi-noi"><b>🚪 Nhóm “${esc(g.ten)}”</b>${g.giaiTan?'<div style="margin-top:6px">Nhóm đã giải tán. Bỏ khỏi danh sách thì bạn không thấy nhóm này nữa.</div>':''}</div>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${laTV?`<button class="nut to" style="justify-content:flex-start" onclick="roiNhom('${g.id}')">🚪 ${g.giaiTan?'Bỏ khỏi danh sách của tôi':'Rời nhóm'}<span style="margin-left:6px;font-weight:400">${g.giaiTan?'':'– không nhận tin của nhóm nữa'}</span></button>`:''}
      ${coGiaiTan(g)?`<button class="nut to" style="justify-content:flex-start;color:#c62828;border-color:#c62828" onclick="giaiTanNhom('${g.id}')">⛔ Giải tán nhóm<span style="margin-left:6px;font-weight:400;color:#000">– cả nhóm thôi nhắn, tin vẫn lưu</span></button>`:''}
      ${!g.giaiTan&&!coGiaiTan(g)?'<div>Chỉ trưởng nhóm / quản trị nhóm mới giải tán được nhóm.</div>':''}
    </div><div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Đóng</button></div>`); }
function roiNhom(id){ id=id||NM.id; const g=NH(id); if(!g) return; dongHopNho();
  const con=g.tv.filter(u=>u!==S.me), tan=!!g.giaiTan;
  const ke=!tan&&g.tao===S.me&&con.length ? ((g.qt||[]).find(u=>u!==S.me&&con.includes(u))||con[0]) : null;
  const hoiT=tan?`Bỏ nhóm “${g.ten}” khỏi danh sách của bạn?`
    : con.length?`Rời khỏi nhóm “${g.ten}”? Bạn sẽ không nhận tin của nhóm nữa${ke?`; quyền trưởng nhóm chuyển cho ${tenNg(ke)}`:''}.`
    : `Bạn là người cuối cùng trong nhóm “${g.ten}” — rời nhóm thì nhóm giải tán. Tiếp tục?`;
  /* bản 298 (anh 16/12/2026 "bỏ khỏi danh sách … báo ko có quyền chỉnh" ⇒ "ẩn đi"): nhóm ĐÃ GIẢI TÁN – thành viên thường sửa g.tv bị máy chủ từ chối
     ("Sau khi sửa bạn không còn quyền") nên nhóm hiện lại. Nay chỉ ẨN phía mình (S.caiTB[me].anChat, như ẩn chat riêng), không sửa nhóm. */
  if(tan){ hoi(hoiT,()=>{ anChatCT()['n:'+g.id]={t:new Date().toISOString(),xoa:false}; if(UI.chatKenh==='n:'+g.id) UI.chatKenh=null; dongHop(); luu(); ve(); toast('Đã bỏ nhóm khỏi danh sách'); }); return; }
  hoi(hoiT,()=>{ const now=new Date().toISOString();
    g.tv=con; g.qt=(g.qt||[]).filter(u=>u!==S.me);
    if(ke){ g.tao=ke; if(!g.qt.includes(ke)) g.qt.push(ke); }
    if(!con.length&&!tan) g.giaiTan={at:now,u:S.me};
    if(!tan) S.msgs.push({id:uid('m'),ch:'n:'+g.id,u:S.me,t:`${tenNg(S.me)} đã rời nhóm${ke?` · ${tenNg(ke)} làm trưởng nhóm`:''}`,at:now,he:true,seen:[]});
    if(ke) baoTin([ke],'chat',`Bạn là trưởng nhóm “${g.ten}” (${tenNg(S.me)} đã rời nhóm)`,{k:'chat',ch:'n:'+g.id});
    if(UI.chatKenh==='n:'+g.id) UI.chatKenh=null; dongHop(); luu(); ve(); toast(tan?'Đã bỏ nhóm khỏi danh sách':'Đã rời nhóm'); }); }
function giaiTanNhom(id){ id=id||NM.id; const g=NH(id); if(!coGiaiTan(g)){ toast('Chỉ trưởng nhóm / quản trị nhóm mới giải tán được'); return; } dongHopNho();
  hoi(`Giải tán nhóm “${g.ten}”? Tin nhắn và tệp vẫn được lưu để thành viên xem lại, nhưng không ai nhắn tiếp được.`,()=>{ const now=new Date().toISOString();
    g.giaiTan={at:now,u:S.me};
    S.msgs.push({id:uid('m'),ch:'n:'+g.id,u:S.me,t:`${tenNg(S.me)} đã giải tán nhóm`,at:now,he:true,seen:[]});
    baoTin(g.tv.filter(u=>u!==S.me),'chat',`${tenNg(S.me)} đã giải tán nhóm “${g.ten}”`,{k:'chat',ch:'n:'+g.id});
    dongHop(); luu(); ve(); toast('Đã giải tán nhóm – tin nhắn vẫn được lưu'); }); }

/* ---------- KHO LƯU TRỮ + TÌM TIN của 1 hội thoại (khung bên phải; điện thoại / iPad phủ lên khung tin) ----------
   Lấy từ chính tin nhắn mình được xem (thayTin): ảnh, tệp đính kèm, liên kết trong nội dung. Bản thật: máy chủ lập chỉ mục. */
const KHO_TAB = {tim:'🔍 Tìm tin', anh:'🖼️ Ảnh', file:'📄 File', link:'🔗 Link'};
function moKhoChat(tab){ UI.chatKho=tab; if(!tab){ UI.khoTim=''; UI.tvTim=''; } ve(); if(tab) setTimeout(()=>$('#kho-tim')?.focus(),40); }
function duLieuKho(ch){ const ds=tinKenh(ch), anh=[], file=[], link=[];
  ds.forEach(m=>{ (m.files||[]).forEach(f=>{ const x={f,m}; if(f.loai&&f.loai.startsWith('image/')) anh.push(x); else file.push(x); });
    (m.t||'').replace(/https?:\/\/[^\s<]+/g,u=>{ link.push({u,m}); return u; }); });
  const moi=a=>a.sort((x,y)=>y.m.at.localeCompare(x.m.at)); return {ds,anh:moi(anh),file:moi(file),link:moi(link)}; }
/* bản 53: DANH SÁCH THÀNH VIÊN ở khung bên (bấm "N người" ở đầu kênh / nhóm) */
function dsThanhVien(ch){ if(ch.startsWith('n:')){ const g=NH(ch.slice(2))||{tv:[]}; return {tv:g.tv.filter(U), xem:[], tao:g.tao}; }
  if(ch.startsWith('r:')) return {tv:ch.split(':').slice(1).filter(U), xem:[]};
  const tv=thanhVienDV(ch.slice(2)); return {tv, xem:thanhVienKenh(ch).map(u=>u.id).filter(x=>!tv.includes(x))}; }
function dongTV(id,tao){ const u=U(id), o=O(u.org), vai=o&&o.head===id?'Trưởng':/^Phó/i.test(u.title||'')?'Phó':'';
  return `<div class="tv-dong" ${id===S.me?'':`onclick="UI.chatKho=null;UI.tvTim='';moChatRieng('${id}')" title="Nhắn riêng ${esc(u.name)}"`}>${anh(u,32)}<div class="tv-ten"><div class="mot-dong"><b>${esc(u.name)}</b>${id===S.me?' (bạn)':''}${vai?` <span class="nhan">${vai}</span>`:''}${tao===id?' <span class="nhan lam">Lập nhóm</span>':''}</div><div class="mot-dong">${esc(u.title||'')}</div></div>${id===S.me?'':'<span class="tv-nhan">💬</span>'}</div>`; }
function thanTV(ch){ const {tv,xem,tao}=dsThanhVien(ch), q=(UI.tvTim||'').trim(), khop=id=>{ const u=U(id); return khopTim([u.name,u.title,tenNgan(O(u.org))].join(' '),q); };
  const theoPhong=ds=>{ const nh={}; ds.filter(khop).forEach(id=>{ (nh[(U(id)||{}).org]=nh[(U(id)||{}).org]||[]).push(id); });
    return Object.keys(nh).sort((a,b)=>thuTu(a)-thuTu(b)).map(org=>`<div class="tv-nhom">${esc(tenNgan(O(org)))} <span>(${nh[org].length})</span></div>`
      +nh[org].sort((a,b)=>(O(org).head===b)-(O(org).head===a)||/^Phó/i.test((U(b)||{}).title||'')-/^Phó/i.test((U(a)||{}).title||'')||tenNg(a).localeCompare(tenNg(b),'vi')).map(id=>dongTV(id,tao)).join('')).join(''); };
  const a=theoPhong(tv), b=xem.length?theoPhong(xem):'';
  return (a||'<div class="ghi-chu" style="padding:12px">Không có ai khớp.</div>')
    +(b?`<div class="tv-phan">👁 Xem được từ cấp trên / quản trị (${xem.filter(khop).length})</div><div class="ghi-chu" style="padding:0 12px 6px">Không thuộc kênh nhưng xem được vì đứng đầu cấp trên hoặc có quyền “Xem tất cả”.</div>${b}`:''); }
function veThanhVien(ch){ const {tv}=dsThanhVien(ch), ten=ch.startsWith('n:')?'NHÓM':ch.startsWith('r:')?'CUỘC TRÒ CHUYỆN':'KÊNH';
  const o=ch.startsWith('k:')?O(ch.slice(2)):null, sua=o&&coQuyen(toi(),'toChuc');
  return `<aside class="chat-kho"><div class="kho-dau"><b>👥 THÀNH VIÊN ${ten} (${tv.length})</b><button class="nut nho" onclick="moKhoChat(null)" title="Đóng">✕</button></div>
    <div class="kho-o-tim"><input id="kho-tim" placeholder="Tìm tên, chức danh, phòng…" value="${esc(UI.tvTim||'')}" oninput="UI.tvTim=this.value;const b=$('#kho-than');if(b)b.innerHTML=thanTV(UI.chatKenh)"></div>
    ${o?`<div class="ghi-chu" style="padding:0 12px 6px">${esc(moTaKenh(o))}.${sua?` <a onclick="UI.tkTab='kenh';location.hash='#taikhoan'">⚙️ Đổi ai thấy kênh</a>`:''}</div>`:''}
    ${ch.startsWith('n:')&&!(NH(ch.slice(2))||{}).giaiTan?`<div style="padding:0 12px 8px"><button class="nut nho" onclick="moNhom('${ch.slice(2)}')">＋ Thêm / bớt người</button></div>`:''}
    <div class="kho-than" id="kho-than">${thanTV(ch)}</div></aside>`; }
function veKho(ch){ if(UI.chatKho==='tv') return veThanhVien(ch); const d=duLieuKho(ch), t=UI.chatKho, so={tim:'',anh:d.anh.length,file:d.file.length,link:d.link.length};
  const ten=ch.startsWith('n:')?'nhóm':ch.startsWith('r:')?'cuộc trò chuyện':'kênh';
  return `<aside class="chat-kho"><div class="kho-dau"><b>${t==='tim'?'TÌM TRONG '+ten.toUpperCase():'KHO LƯU TRỮ CỦA '+ten.toUpperCase()}</b><button class="nut nho" onclick="moKhoChat(null)" title="Đóng">✕</button></div>
    <div class="kho-o-tim"><input id="kho-tim" placeholder="${t==='tim'?'Gõ từ cần tìm trong tin nhắn…':t==='link'?'Tìm liên kết…':'Tìm kiếm file…'}" value="${esc(UI.khoTim||'')}" oninput="UI.khoTim=this.value;capNhatKho()">
      ${t==='tim'?`<select id="kho-ai" onchange="UI.khoAi=this.value;capNhatKho()"><option value="">Mọi người</option>${[...new Set(d.ds.map(m=>m.u))].map(u=>`<option value="${u}" ${UI.khoAi===u?'selected':''}>${esc(tenNg(u))}</option>`).join('')}</select>`:''}</div>
    <div class="kho-tab">${Object.entries(KHO_TAB).map(([k,v])=>`<a class="${t===k?'on':''}" onclick="UI.chatKho='${k}';ve();setTimeout(()=>$('#kho-tim')?.focus(),40)">${v}${so[k]!==''?` <span>${so[k]}</span>`:''}</a>`).join('')}</div>
    <div class="kho-than" id="kho-than">${thanKho(ch,d)}</div></aside>`; }
function capNhatKho(){ const b=$('#kho-than'); if(b) b.innerHTML=thanKho(UI.chatKenh,duLieuKho(UI.chatKenh)); }
/* tô vàng từ khớp – không phân biệt dấu (mỗi ký tự gốc ứng 1 ký tự bỏ dấu nên vị trí khớp nhau). Nhận chữ THÔ, trả HTML đã thoát */
const boDauKy = c => c.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().charAt(0)||c;
function toDam(raw,q){ raw=String(raw||''); q=(q||'').trim(); if(!q) return esc(raw); const nq=[...q].map(boDauKy).join(''), nr=[...raw].map(boDauKy).join(''); const ch=[...raw];
  const i=nr.indexOf(nq); if(i<0) return esc(raw); return esc(ch.slice(0,i).join(''))+'<mark>'+esc(ch.slice(i,i+nq.length).join(''))+'</mark>'+esc(ch.slice(i+nq.length).join('')); }
function denTin(id){ if(innerWidth<=1100) UI.chatKho=null; nhayTin(id); }
function thanKho(ch,d){ const q=(UI.khoTim||'').trim(), t=UI.chatKho, nguoi=m=>`${esc(tenNg(m.u))}`, ngay=m=>ngayVN(m.at.slice(0,10));
  if(t==='tim'){ if(!q&&!UI.khoAi) return '<div class="kho-trong">Gõ từ khoá để tìm trong toàn bộ tin nhắn của hội thoại này (không cần gõ dấu). Có thể lọc theo người gửi.</div>';
    const kq=d.ds.filter(m=>!m.he&&(!UI.khoAi||m.u===UI.khoAi)&&khopTim((m.t||'')+' '+(m.files||[]).map(f=>f.ten).join(' '),q)).reverse();
    return `<div class="kho-dem">${kq.length} tin khớp</div>`+(kq.map(m=>`<div class="kho-tin" onclick="denTin('${m.id}')">${anh(U(m.u),28)}<div class="ten"><div class="phu"><b>${nguoi(m)}</b> · ${gioVN(m.at)}</div><div>${m.t?toDam(m.t.slice(0,160),q):(m.files||[]).map(f=>'📎 '+toDam(f.ten,q)).join(' ')}</div></div></div>`).join('')||'<div class="kho-trong">Không tìm thấy tin nào.</div>'); }
  if(t==='anh'){ const ds=d.anh.filter(x=>khopTim(x.f.ten,q)); if(!ds.length) return '<div class="kho-trong">Chưa có ảnh nào trong hội thoại này.</div>';
    return `<div class="kho-luoi">${ds.map(x=>`<div class="kho-anh" title="${esc(x.f.ten)} – ${nguoi(x.m)}, ${ngay(x.m)}" onclick="${nhanTep(x.f)}">${x.f.url?`<img src="${anhNhe(x.f.url)}" alt="">`:'<span>🖼️</span>'}</div>`).join('')}</div>`; }
  if(t==='link'){ const ds=d.link.filter(x=>khopTim(x.u+' '+(x.m.t||''),q)); if(!ds.length) return '<div class="kho-trong">Chưa có liên kết nào.</div>';
    return ds.map(x=>{ let mien=''; try{ mien=new URL(x.u).hostname; }catch(e){} return `<a class="kho-link" href="${esc(linkAnToan(x.u))}" target="_blank" rel="noopener"><span class="ic-tep">🔗</span><div class="ten"><b>${esc(mien)}</b><div class="mot-dong">${esc(x.u)}</div><div class="phu">gửi bởi ${nguoi(x.m)} · ${ngay(x.m)}</div></div></a>`; }).join(''); }
  const ds=d.file.filter(x=>khopTim(x.f.ten+' '+tenNg(x.m.u),q)); if(!ds.length) return '<div class="kho-trong">'+(q?'Không có tệp khớp.':'Chưa có tệp nào trong hội thoại này.')+'</div>';
  return ds.map(x=>`<div class="kho-tep" onclick="${nhanTep(x.f)}"><span class="ic-tep">${bieuTuongTep(x.f)}</span><div class="ten"><b>${toDam(x.f.ten,q)}</b><div class="phu">${coTep(x.f.co||0)}</div><div class="phu">gửi bởi ${nguoi(x.m)} · ${ngay(x.m)}</div></div><a class="den-tin" title="Xem tin đã gửi" onclick="event.stopPropagation();denTin('${x.m.id}')">↗</a></div>`).join(''); }

/* ---------- Danh bạ làm việc (như kết bạn): người cùng đơn vị có sẵn; người đơn vị khác gửi lời mời → đồng ý mới nhắn riêng, mời vào nhóm được ----------
   S.lienHe = {uid:[uid…]} (luôn 2 chiều) · S.loiMoi = [{id,tu,den,at,loiNhan,tt:'cho'|'dongy'|'tuchoi'|'huy'}] */
const dsLienHe = (u=S.me) => ((S.lienHe||{})[u]||[]).filter(x=>U(x));
const laLienHe = (a,b) => dsLienHe(a).includes(b);
const dvsCua = uid => [...new Set([(U(uid)||{}).org,...kiemNhiem(uid).map(k=>k.o.id)].map(oid=>donViCua({org:oid}).id))];   /* bản 55: tính cả đơn vị kiêm nhiệm */
const cungDonVi = (a,b) => { const x=dvsCua(a); return dvsCua(b).some(d=>x.includes(d)); };
function nhanDuoc(a,b,khongLS){ if(a===b) return true; if(cungDonVi(a,b)||laLienHe(a,b)) return true;
  if(phamViThem(a).includes((U(b)||{}).org)) return true;                      /* lãnh đạo nhắn được người trong phạm vi mình, BGĐ / VP Công ty nhắn được mọi người */
  if(laBGDCty(b)||laVPCty(b)||donViDungDau(b).some(o=>cayDuoi(o.id).includes((U(a)||{}).org))) return true; /* ai cũng nhắn được cấp trên của mình, BGĐ, Văn phòng Cty */
  return !khongLS&&S.msgs.some(m=>m.ch===kenhRieng(a,b)&&!m.he); }                          /* đã từng nhắn thì giữ nguyên (khongLS: bản 154 – máy chủ xét không cần lịch sử tin) */
const loiMoiGiua = (a,b) => (S.loiMoi||[]).find(x=>x.tt==='cho'&&((x.tu===a&&x.den===b)||(x.tu===b&&x.den===a)));
const loiMoiDen = (u=S.me) => (S.loiMoi||[]).filter(x=>x.tt==='cho'&&x.den===u&&U(x.tu));
const loiMoiDi = (u=S.me) => (S.loiMoi||[]).filter(x=>x.tt==='cho'&&x.tu===u&&U(x.den));
/* bản 183 (anh 12/12/2026: "sắp xếp cho dễ dùng, đẹp mắt, nhóm cũng bật mở được, thông báo cũng hiển thị"):
   mọi mục cột trái chat có tiêu đề bấm để THU GỌN / MỞ (nhớ trên máy – localStorage, không đồng bộ), tiêu đề luôn hiện tổng tin chưa đọc
   (+ @ khi có người nhắc mình) của cả mục, kể cả lúc đang mở. Đơn vị & phòng ban vẫn mặc định thu gọn mỗi lần vào (bản 154). */
const MUC_CT_KHOA='vanphongso_chat_muc';
function mucMoCT(k,mac){ try{ const o=JSON.parse(localStorage.getItem(MUC_CT_KHOA)||'{}'); return o[k]===undefined?mac:!!o[k]; }catch(e){ return mac; } }
function doiMucCT(k,mac){ try{ const o=JSON.parse(localStorage.getItem(MUC_CT_KHOA)||'{}'); o[k]=!mucMoCT(k,mac); localStorage.setItem(MUC_CT_KHOA,JSON.stringify(o)); }catch(e){} ve(); }
function tinCuoiCT(ch){ let t=''; for(const m of S.msgs) if(m.ch===ch&&m.at>t) t=m.at; return t; }
function mucCT(k,ic,ten,kenh,than,nut,mac,bam){ const mo=bam?mac:mucMoCT(k,mac), n=kenh.reduce((t,c)=>t+soChuaDoc(c),0), at=kenh.some(c=>nhacToi(c));
  const go=bam||`doiMucCT('${k}',${mac})`;
  return `<div class="muc-ct ${mo?'mo':''}"><div class="dau-ct" role="button" tabindex="0" aria-expanded="${mo}" onclick="${go}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}">
    <span class="mui-ct">${mo?'▾':'▸'}</span><span class="ic-ct">${ic}</span><span class="ten-ct">${ten}</span>
    ${at?'<span class="nhan do" title="Có người nhắc tới bạn">@</span>':''}${n?`<span class="nhan so-moi" title="Tin chưa đọc">${n}</span>`:''}<span class="nut-ct">${nut||''}</span></div>
    ${mo?`<div class="than-ct">${than}</div>`:''}</div>`; }
function veLienHeBen(){ const den=loiMoiDen(), ds=dsLienHe().map(U).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  return `${den.length?`<div class="chat-nhom">🤝 Lời mời kết nối <span class="nhan do">${den.length}</span></div>${den.map(x=>{ const u=U(x.tu); return `<div class="the-moi">${anh(u,30)}<div class="ten"><b>${esc(u.name)}</b><div class="phu">${esc(u.title)} · ${esc(tenNgan(O(u.org)))}</div>${x.loiNhan?`<div class="loi-nhan">“${esc(x.loiNhan)}”</div>`:''}<div class="hang" style="margin-top:6px"><button class="nut nho chinh" onclick="dongYKetNoi('${x.id}')">✓ Đồng ý</button><button class="nut nho" onclick="tuChoiKetNoi('${x.id}')">Để sau</button></div></div></div>`; }).join('')}`:''}
    ${mucCT('lh','📇','Liên hệ',ds.map(u=>kenhRieng(S.me,u.id)),ds.length?`<div class="cay ds-lh">${ds.map(u=>{ const c=kenhRieng(S.me,u.id), n=soChuaDoc(c); return `<div class="nut-cay ${c===UI.chatKenh?'on':''} ${n?'co-moi':''}" onclick="moChatRieng('${u.id}')"><span class="mui mui-anh">${anh(u,26)}</span><span style="flex:1;min-width:0"><span class="ten-cay" style="display:block">${esc(u.name)}</span><span class="phu-lh">${esc(tenNgan(O(u.org)))}</span></span>${n?`<span class="nhan so-moi">${n}</span>`:''}</div>`; }).join('')}</div>`
      :'<div class="ghi-chu">Người cùng đơn vị nhắn được ngay. Muốn trao đổi với người <b>đơn vị khác</b> thường xuyên thì bấm <b>＋ Thêm</b> để gửi lời mời kết nối.</div>',`<button class="nut nho" onclick="event.stopPropagation();moLienHe()">＋ Thêm</button>`,ds.length>0)}`; }
/* hộp quản lý: tìm & mời · lời mời đến · đã gửi · danh sách */
function moLienHe(tab){ UI.lhTab=tab||(loiMoiDen().length?'den':'tim'); UI.lhTim=''; veHopLienHe(); setTimeout(()=>$('#lh-tim')?.focus(),40); }
function veHopLienHe(){ const t=UI.lhTab, den=loiMoiDen(), di=loiMoiDi(), ds=dsLienHe();
  moHop(`<div class="dau"><h2 style="margin:0">📇 Liên hệ làm việc</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <div class="tab tab-tb"><a class="${t==='tim'?'on':''}" onclick="UI.lhTab='tim';veHopLienHe()">🔍 Tìm</a><a class="${t==='den'?'on':''}" onclick="UI.lhTab='den';veHopLienHe()">Mời đến${den.length?` <span class="so-tab">${den.length}</span>`:''}</a><a class="${t==='di'?'on':''}" onclick="UI.lhTab='di';veHopLienHe()">Đã gửi${di.length?` <span class="so-tab xam">${di.length}</span>`:''}</a><a class="${t==='ds'?'on':''}" onclick="UI.lhTab='ds';veHopLienHe()">Danh sách <span class="so-tab xam">${ds.length}</span></a></div>
    ${t==='tim'?`<input id="lh-tim" class="o-nhap" placeholder="Gõ tên, chức danh hoặc đơn vị — ví dụ: kế toán đá" value="${esc(UI.lhTim||'')}" oninput="UI.lhTim=this.value;$('#lh-kq').innerHTML=veKqLienHe()"><div id="lh-kq" style="margin-top:8px">${veKqLienHe()}</div>`
    :t==='den'?(den.map(x=>dongLH(U(x.tu),`<button class="nut nho chinh" onclick="dongYKetNoi('${x.id}',1)">✓ Đồng ý</button><button class="nut nho" onclick="tuChoiKetNoi('${x.id}',1)">Để sau</button>`,x.loiNhan,x.at)).join('')||'<div class="tb-trong">Không có lời mời nào đang chờ.</div>')
    :t==='di'?(di.map(x=>dongLH(U(x.den),`<span class="nhan trang">⏳ Chờ đồng ý</span><button class="nut nho" onclick="huyLoiMoi('${x.id}')">Huỷ</button>`,x.loiNhan,x.at)).join('')||'<div class="tb-trong">Chưa gửi lời mời nào.</div>')
    :(ds.map(U).map(u=>dongLH(u,`<button class="nut nho chinh" onclick="moChatRieng('${u.id}')">💬 Nhắn</button><button class="nut nho" onclick="boLienHe('${u.id}')">Bỏ</button>`)).join('')||'<div class="tb-trong">Chưa có liên hệ nào ngoài đơn vị.</div>')}
    <div class="ghi-chu" style="margin-top:10px">Người <b>cùng đơn vị</b>, <b>cấp trên</b> của mình, <b>Ban Giám đốc</b> và <b>Văn phòng Công ty</b> luôn nhắn được, không cần kết nối. Đã kết nối thì hai bên nhắn riêng và mời nhau vào nhóm chat được.</div></div>`,'min(600px,96vw)'); }
function dongLH(u,nut,loiNhan,at){ return `<div class="dong-lh">${anh(u,32)}<div class="ten"><b>${esc(u.name)}</b><div class="phu">${esc(u.title)} · ${esc(tenNgan(O(u.org)))}${at?' · '+gioVN(at):''}</div>${loiNhan?`<div class="loi-nhan">“${esc(loiNhan)}”</div>`:''}</div><div class="nut-lh">${nut}</div></div>`; }
function veKqLienHe(){ const q=(UI.lhTim||'').trim(); if(!q) return '<div class="tb-trong">Gõ tên người cần kết nối.</div>';
  const kq=S.users.filter(u=>u.id!==S.me&&u.trangThai!=='khoa'&&!laTKHT(u)&&khopTim(u.name+' '+u.title+' '+O(u.org).name+' '+tenNgan(O(u.org)),q)).slice(0,15);
  return kq.map(u=>{ const g=loiMoiGiua(S.me,u.id); let nut;
    if(laLienHe(S.me,u.id)) nut=`<span class="nhan xanh">✓ Đã kết nối</span><button class="nut nho" onclick="moChatRieng('${u.id}')">💬 Nhắn</button>`;
    else if(cungDonVi(S.me,u.id)) nut=`<span class="nhan trang">Cùng đơn vị</span><button class="nut nho" onclick="moChatRieng('${u.id}')">💬 Nhắn</button>`;
    else if(nhanDuoc(S.me,u.id)) nut=`<span class="nhan trang">Nhắn được ngay</span><button class="nut nho" onclick="moChatRieng('${u.id}')">💬 Nhắn</button>`;
    else if(g&&g.tu===S.me) nut='<span class="nhan trang">⏳ Đã mời</span>';
    else if(g) nut=`<button class="nut nho chinh" onclick="dongYKetNoi('${g.id}',1)">✓ Đồng ý lời mời</button>`;
    else nut=`<button class="nut nho chinh" onclick="moKetNoi('${u.id}')">🤝 Kết nối</button>`;
    return dongLH(u,nut); }).join('')||'<div class="tb-trong">Không tìm thấy.</div>'; }
function moKetNoi(id){ const u=U(id), g=loiMoiGiua(S.me,id);
  if(g&&g.den===S.me){ moLienHe('den'); return; }
  if(g){ toast(`Đã gửi lời mời cho ${u.name}, đang chờ đồng ý`); return; }
  moHop(`<div class="dau"><h2 style="margin:0">🤝 Kết nối làm việc</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    ${dongLH(u,'')}
    <p>${esc(u.name)} ở đơn vị khác. Gửi lời mời để hai bên thêm nhau vào <b>Liên hệ làm việc</b> – sau đó nhắn riêng và mời vào nhóm chat được.</p>
    <label class="nhan-o">Lời nhắn (không bắt buộc)</label><input id="km-loi" class="o-nhap" maxlength="150" placeholder="Ví dụ: Em ở P.CNTT, cần trao đổi về đối chiếu kho SAP">
    <div class="chan" style="margin-top:12px"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="guiKetNoi('${id}')">Gửi lời mời</button></div></div>`,'min(480px,96vw)'); setTimeout(()=>$('#km-loi')?.focus(),40); }
function guiKetNoi(id){ const loi=($('#km-loi')?.value||'').trim(); S.loiMoi=S.loiMoi||[];
  S.loiMoi.push({id:uid('km'),tu:S.me,den:id,at:new Date().toISOString(),loiNhan:loi,tt:'cho'});
  baoTin([id],'chat',`🤝 ${toi().name} (${tenNgan(O(toi().org))}) muốn kết nối làm việc${loi?': “'+loi+'”':''}`,{k:'ketnoi'});
  if(!luu()) return; dongHop(); toast(`Đã gửi lời mời cho ${tenNg(id)}`); ve(); }
function dongYKetNoi(mid,trongHop){ const x=(S.loiMoi||[]).find(y=>y.id===mid); if(!x) return; x.tt='dongy'; x.luc=new Date().toISOString();
  S.lienHe=S.lienHe||{}; [[x.tu,x.den],[x.den,x.tu]].forEach(([a,b])=>{ const l=S.lienHe[a]=S.lienHe[a]||[]; if(!l.includes(b)) l.push(b); });
  const ch=kenhRieng(x.tu,x.den); S.msgs.push({id:uid('m'),ch,u:S.me,he:true,t:`${tenNg(x.tu)} và ${tenNg(x.den)} đã kết nối làm việc`,at:new Date().toISOString(),seen:[x.tu,x.den]});
  baoTin([x.tu],'chat',`🤝 ${tenNg(x.den)} đã đồng ý kết nối – bấm để nhắn`,{k:'chat',ch});
  if(!luu()) return; toast(`Đã kết nối với ${tenNg(x.tu)}`); if(trongHop) veHopLienHe(); else moKenh(ch); ve(); }
function tuChoiKetNoi(mid,trongHop){ const x=(S.loiMoi||[]).find(y=>y.id===mid); if(!x) return; x.tt='tuchoi'; luu(); toast('Đã ẩn lời mời (người gửi không bị báo)'); if(trongHop) veHopLienHe(); ve(); }
function huyLoiMoi(mid){ const x=(S.loiMoi||[]).find(y=>y.id===mid); if(!x) return; x.tt='huy'; luu(); veHopLienHe(); ve(); }
function boLienHe(id){ if(!hoi(`Bỏ ${tenNg(id)} khỏi Liên hệ làm việc? Tin nhắn cũ vẫn giữ.`,()=>boLienHe(id))) return;
  [[S.me,id],[id,S.me]].forEach(([a,b])=>{ if(S.lienHe&&S.lienHe[a]) S.lienHe[a]=S.lienHe[a].filter(x=>x!==b); }); luu(); toast('Đã bỏ khỏi Liên hệ làm việc'); if($('.tab-tb')) veHopLienHe(); ve(); }
