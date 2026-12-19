/* ===== TRỢ LÝ AI – BẢN TRÌNH DIỄN (bản 85, anh chốt 07/12/2026) =====
   Anh: "phần nội bộ có con chatbox tương tự AI để hỏi được không" ⇒ tư vấn xong anh chọn LÀM BẢN TRÌNH DIỄN trước, chưa đưa dữ liệu thật.
   • Chỉ chạy trong artifact claude.ai (có quyền gọi Claude – capability `sample`). GitHub Pages / VPS không có ⇒ KHÔNG hiện nút
     (bản thật sẽ gọi AI qua máy chủ Công ty, có khoá riêng + phân quyền ở máy chủ – làm khi lên VPS).
   • Phạm vi bước 1: hồ sơ của tôi (đề nghị TT, tạm ứng, tờ trình, đề xuất, công văn), việc chờ tôi, lịch, cách dùng app.
     Chưa có: quy chế / văn bản nội bộ (bước 2, cần kho văn bản + máy chủ).
   • AI KHÔNG thấy toàn bộ dữ liệu: chỉ gọi các hàm tra cứu dưới đây, mỗi hàm lọc theo quyền xem của người đang đăng nhập (thayTT, thayTTr, thayDX, thayCV).
   • Trả lời có mã [[tt:id|số]] ⇒ thành liên kết mở đúng hồ sơ. */
const TL_AI = {s:null, ds:[], dang:false, ab:null, u:null};
const TL_GOI_Y = ['Hôm nay tôi cần xử lý gì?', 'Đề nghị thanh toán của tôi đang ở đâu?', 'Tôi còn nợ tạm ứng bao nhiêu?', 'Trả lại đề nghị thanh toán thế nào?', 'Lịch họp tuần này của tôi'];
if(window.claude&&typeof claude.use==='function') claude.use('sample').then(s=>{ if(s){ TL_AI.s=s; dongBoPTB(); } }).catch(()=>{});

/* bản 307 (anh 19/12/2026: PTB chào nhầm "Lê Quang Huy", còn giữ hội thoại người trước): PTB đi theo người đăng nhập.
   dongBoPTB() gọi mỗi lần vẽ trang (veGocApp): chưa đăng nhập / chưa nhận xong dữ liệu ⇒ không có nút; đổi người ⇒ xoá hội thoại, chào lại.
   anPTB() gọi khi hiện màn đăng nhập (đăng xuất, hết phiên, đổi mật khẩu lần đầu) ⇒ đóng khung, xoá hội thoại, bỏ nút. */
const sanSangPTB = () => typeof nguoiDN==='function' && !!nguoiDN() && !document.body.classList.contains('chua-dn');
function xoaHoiThoaiTL(u){ if(TL_AI.ab) TL_AI.ab.abort(); TL_AI.ab=null; TL_AI.dang=false; TL_AI.ds=[]; TL_AI.u=u||null; if(typeof AI_PTB!=='undefined'){ AI_PTB.hoi++; Object.assign(AI_PTB,{bat:false,con:0,moiNguoi:0,traLuat:false,traNgoai:false}); } }
function anPTB(){ xoaHoiThoaiTL(null); $('#tl-hop')?.remove(); $('#tl-nut')?.remove(); }
function dongBoPTB(){ if(!sanSangPTB()){ anPTB(); return; }
  if(TL_AI.u!==S.me){ xoaHoiThoaiTL(S.me); if($('#tl-hop')){ const o=$('#tl-o'); if(o) o.value=''; dauAIPTB(); veDsTL(); if(!TL_AI.s) napAIPTB(); } }
  veNutTL(); }
function veNutTL(){ if($('#tl-nut')) return;   /* bản 145: luôn có nút – không có AI thật thì PTB cấp 1 (ptb.js) trả lời */ const b=document.createElement('button'); b.id='tl-nut'; b.className='tl-nut'; b.type='button';
  b.innerHTML='<img class="ptb-anh" src="ptb.svg" alt=""><span>Hỏi PTB</span>'; b.setAttribute('aria-label','Hỏi trợ lý PTB'); b.title='Hỏi PTB – kéo để dời chỗ';
  b.onclick=e=>{ if(b._vuaKeo) return; moTL(); }; document.body.appendChild(b); keoNutTL(b); }
/* bản 166 (anh 11/12/2026: "thu nhỏ, chiếm mất nút chỉ đạo, hoặc di chuyển được, hoặc để icon thôi"):
   nút chỉ còn biểu tượng tròn (CSS) + KÉO ĐƯỢC tới chỗ khác; vị trí nhớ trên máy (localStorage), tự kéo về trong màn hình khi đổi cỡ cửa sổ */
const KHOA_VT_TL='vanphongso_ptb_vitri';
function datViTriTL(b, r, d){ const w=b.offsetWidth||52, h=b.offsetHeight||52; r=Math.max(4,Math.min(innerWidth-w-4,r)); d=Math.max(4,Math.min(innerHeight-h-4,d));
  b.style.right=r+'px'; b.style.bottom=d+'px'; return {r,d}; }
function keoNutTL(b){ let x0=null, y0, r0, d0, keo=false;
  try{ const v=JSON.parse(localStorage.getItem(KHOA_VT_TL)||'null'); if(v) setTimeout(()=>datViTriTL(b,v.r,v.d),0); }catch(e){}
  b.addEventListener('pointerdown',e=>{ if(e.button) return; const k=b.getBoundingClientRect(); x0=e.clientX; y0=e.clientY; r0=innerWidth-k.right; d0=innerHeight-k.bottom; keo=false; try{ b.setPointerCapture(e.pointerId); }catch(x){} });
  b.addEventListener('pointermove',e=>{ if(x0===null) return; const dx=e.clientX-x0, dy=e.clientY-y0; if(!keo&&Math.hypot(dx,dy)<6) return; keo=true; b.classList.add('dang-keo'); datViTriTL(b,r0-dx,d0-dy); });
  const tha=()=>{ if(x0===null) return; x0=null; b.classList.remove('dang-keo'); if(!keo) return;
    const k=b.getBoundingClientRect(); try{ localStorage.setItem(KHOA_VT_TL, JSON.stringify({r:Math.round(innerWidth-k.right), d:Math.round(innerHeight-k.bottom)})); }catch(x){}
    b._vuaKeo=true; setTimeout(()=>{ b._vuaKeo=false; },60); };
  b.addEventListener('pointerup',tha); b.addEventListener('pointercancel',tha);
  addEventListener('resize',()=>{ if(b.style.right) datViTriTL(b,parseFloat(b.style.right),parseFloat(b.style.bottom)); }); }
function moTL(){ if(!sanSangPTB()) return; if(TL_AI.u!==S.me) xoaHoiThoaiTL(S.me); $('#tl-hop')?.remove(); const m=document.createElement('div'); m.id='tl-hop'; m.className='tl-hop';
  m.innerHTML=`<div class="tl-dau"><img class="ptb-anh to" src="ptb.svg" alt=""><div style="flex:1;min-width:0"><b>PTB – Trợ lý Phú Tài</b><div class="tl-phu" id="tl-phu">${TL_AI.s?'Có AI hỗ trợ – trả lời có thể sai, bấm vào hồ sơ để kiểm tra lại.':dongDauPTB()}</div></div>
      <button class="nut" onclick="lamMoiTL()" title="Hỏi lại từ đầu">↺ Mới</button><button class="nut" onclick="dongTL()" aria-label="Đóng">✕</button></div>
    <div class="tl-ds" id="tl-ds"></div>
    <div class="tl-mat" id="tl-mat">${nhacMatPTB()}</div>
    <div class="tl-duoi"><textarea id="tl-o" rows="1" placeholder="${moiHoiPTB()}" aria-label="Nhập câu hỏi" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();guiTL()}"></textarea><button class="nut chinh" id="tl-gui" onclick="guiTL()">${TL_AI.dang?'■ Dừng':'Gửi'}</button></div>`;
  document.body.appendChild(m); $('#tl-nut')?.classList.add('an'); veDsTL(); if(!TL_AI.s) napAIPTB(); setTimeout(()=>$('#tl-o')?.focus(),50); }
function dongTL(){ $('#tl-hop')?.remove(); $('#tl-nut')?.classList.remove('an'); }
function lamMoiTL(){ if(TL_AI.ab) TL_AI.ab.abort(); TL_AI.ds=[]; TL_AI.dang=false; moTL(); }

/* hiển thị: thoát HTML, **đậm**, xuống dòng, [[loại:id|nhãn]] thành liên kết mở hồ sơ */
function dinhDangTL(t){ return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
  .replace(/\[\[(tt|tr|dx|cv|viec|hd|tin):([A-Za-z0-9_.-]{1,60})\|([^\]]{1,80})\]\]/g,(_,k,id,nh)=>`<a class="tl-lk" onclick="moHoSoTL('${k}','${id}')">${nh}</a>`).replace(/\n/g,'<br>'); }
/* bản 184 (anh 14/12/2026: "sắp xếp câu hỏi cho gọn lại"): câu hỏi gợi ý chia nhóm, mỗi nhóm 1 dòng tiêu đề nhỏ + các nút gọn.
   Chữ câu hỏi giữ nguyên PTB_GOI_Y (ptb.js trả lời theo đúng câu); câu mới thêm vào PTB_GOI_Y mà chưa xếp nhóm thì rơi vào nhóm "Khác". */
const NHOM_GOI_Y_TL = [['✅','Công việc',['Công việc hôm nay của tôi','Tôi có việc nào quá hạn?','Việc tôi đã giao']],
  ['📄','Văn bản',['Văn bản chờ tôi xử lý','Tờ trình của tôi đang ở đâu?']],
  ['📅','Lịch & chat',['Lịch tuần này','Tin chat chưa đọc','Ai nhắc tôi hôm nay?']],
  ['❓','Hướng dẫn',['Cách trình ký văn bản']]];
const nutGoiYTL = g => `<button class="nut" onclick="guiTL(${esc(JSON.stringify(g))})">${esc(g)}</button>`;
function nhomGoiYTL(){ const co=new Set(NHOM_GOI_Y_TL.flatMap(n=>n[2])), khac=(typeof PTB_GOI_Y!=='undefined'?PTB_GOI_Y:[]).filter(g=>!co.has(g));
  const ds=NHOM_GOI_Y_TL.map(n=>[n[0],n[1],n[2].filter(g=>typeof PTB_GOI_Y==='undefined'||PTB_GOI_Y.includes(g))]).concat(khac.length?[['💡','Khác',khac]]:[]).filter(n=>n[2].length);
  /* bản 309 (anh 19/12/2026: "chọn xổ xuống được ko… hiện tại thấy nhiều quá"): mỗi nhóm 1 dòng, bấm mới xổ, mở nhóm này thì nhóm kia gập lại */
  return `<div class="tl-nhom">${nutGoiYTL(HOI_GT_PTB).replace('class="nut"','class="nut tl-gt"')}${ds.map(([ic,ten,cs])=>`<details class="tl-xo" name="tl-nhom"><summary>${ic} <b>${ten}</b></summary><div class="tl-goiy">${cs.map(nutGoiYTL).join('')}</div></details>`).join('')}</div>`; }
function veDsTL(){ const ds=$('#tl-ds'); if(!ds) return; const me=U(S.me), cuoi=(TL_AI.ds[TL_AI.ds.length-2]||{}).content, gt=!TL_AI.s&&!TL_AI.dang&&TL_AI.ds.length>1&&typeof laHoiGTPTB==='function'&&laHoiGTPTB(cuoi);   /* bản 309: vừa tự giới thiệu ⇒ 4 câu mẫu riêng, cuộn về đầu câu trả lời */
  ds.innerHTML = TL_AI.ds.length ? TL_AI.ds.map(x=>(x.role==='user'?`<div class="tl-tin toi">${esc(x.content)}</div>`:`<div class="tl-hang"><img class="ptb-anh" src="ptb.svg" alt=""><div class="tl-tin">${dinhDangTL(x.content||'…')}${nguonTL(x)}</div></div>`)).join('')
      + (!TL_AI.s&&typeof PTB_GOI_Y!=='undefined' ? `<div class="tl-goiy">${(gt?goiYGTPTB():PTB_GOI_Y.filter(g=>g!==cuoi).slice(0,4)).map(g=>`<button class="nut" onclick="guiTL(${esc(JSON.stringify(g))})">${esc(g)}</button>`).join('')}</div>` : '')   /* bản 145: câu hỏi nhanh sau mỗi trả lời */
    : `<div class="tl-chao">Chào <b>${esc(me?me.name:'')}</b>, anh/chị cần tra gì?</div>
       ${TL_AI.s?`<div class="tl-goiy">${TL_GOI_Y.map(nutGoiYTL).join('')}</div>`:nhomGoiYTL()}`;
  const hoi=gt&&[...ds.querySelectorAll('.tl-tin.toi')].pop(); ds.scrollTop=hoi?ds.scrollTop+hoi.getBoundingClientRect().top-ds.getBoundingClientRect().top-8:ds.scrollHeight; const g=$('#tl-gui'); if(g) g.textContent=TL_AI.dang?'■ Dừng':'Gửi'; }
function moHoSoTL(k,id){
  if(k==='viec'){ if(!S.tasks.some(t=>t.id===id)){ toast('Không tìm thấy việc này'); return; } if(innerWidth<768) dongTL(); moViec(id); return; }
  if(k==='hd'){ if(innerWidth<768) dongTL(); if(typeof moHD==='function') moHD(id); return; }
  if(k==='tin'){ const m=(S.msgs||[]).find(x=>x.id===id); const ks=typeof kenhCuaToi==='function'?kenhCuaToi():[];   /* bản 161: nhảy tới đúng tin chat */
    if(!m||!ks.includes(m.ch)||(typeof thayTin==='function'&&!thayTin(m))){ toast('Không tìm thấy tin này hoặc anh/chị không có quyền xem'); return; } if(innerWidth<768) dongTL(); moKenh(m.ch,m.id); return; }
  const ok=k==='tt'?DN(id)&&thayTT(DN(id)):k==='tr'?TR(id)&&thayTTr(TR(id)):k==='dx'?(S.dx||[]).find(x=>x.id===id)&&thayDX((S.dx||[]).find(x=>x.id===id)):k==='cv'?CVv(id)&&thayCV(CVv(id)):false;
  if(!ok){ toast('Không tìm thấy hồ sơ này hoặc anh/chị không có quyền xem'); return; } if(innerWidth<768) dongTL(); diToi({k,id}); }

/* ---------- các hàm AI được gọi – đều lọc theo quyền người đang đăng nhập ---------- */
const tlTen = u => (U(u)||{}).name||'';
const tlTT = d => ({ma:`tt:${d.id}`, so:d.so||'(nháp)', loai:LOAI_TT[d.loai][1], noi_dung:d.noiDung, so_tien:+d.soTien||0, nguoi_lap:tlTen(d.nguoiTao),
  trang_thai:(gdTT(d)||{}).ghi||d.status, buoc_dang_cho:buocHT(d)?tlTen(buocHT(d).u)+' – '+BUOC_TT[buocHT(d).vai]:null, tra_lai:d.traLai?d.traLai.ly:null,
  con_no_tam_ung:d.loai==='tu'&&d.status==='dachi'?conNoTU(d):undefined, han_hoan_ung:d.loai==='tu'&&d.status==='dachi'?d.hanHU:undefined});
const tlTTr = d => ({ma:`tr:${d.id}`, so:d.so||'(chưa số)', trich_yeu:d.trich, nguoi_soan:tlTen(d.nguoiTao), trang_thai:(gdTTr(d)||{}).ghi||d.status, kinh_phi:+d.kinhPhi||0});
const tlDX = d => ({ma:`dx:${d.id}`, so:d.so||'(nháp)', loai:(LDX(d.loai)||{}).ten||d.loai, tieu_de:d.tieuDe, nguoi_lap:tlTen(d.nguoiTao), trang_thai:(TT_DX[d.status]||[d.status])[0], dang_cho:buocDX(d)?tlTen(buocDX(d).u):null});
const tlCV = c => ({ma:`cv:${c.id}`, so:c.so||'(chưa số)', loai:c.loai, trich_yeu:c.trich, nhanh:{den:'Đến (bên ngoài)',di:'Đi (bên ngoài)',noibo:'Nội bộ'}[c.kind]||c.kind, trang_thai:TL_CV[c.status]||c.status, ngay:c.ngay||null});
const tlCat = (a,n=25) => a.slice(0,n);
const TL_VIEC = {chua:'Chưa làm', dang:'Đang làm', duyet:'Đã báo xong – chờ người giao duyệt', xong:'Xong'};
const TL_CV = {nhap:'Nháp', trinh:'Đang trình ký', chocapso:'Đã ký – chờ văn thư cấp số', phathanh:'Đã phát hành', dagiao:'Đã giao xử lý', xong:'Đã xong'};
const tlNgay = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;   /* ngày giờ máy (không lệch múi giờ như toISOString) */
const TL_CONG_CU = [
  {name:'viec_cho_toi', description:'Mọi việc đang chờ người dùng xử lý: công văn chờ ký / xử lý, đề nghị thanh toán chờ ký, tờ trình chờ ký, đề xuất chờ duyệt, việc được giao chưa xong (kèm hạn).', inputSchema:{type:'object',properties:{}},
   execute:()=>({cong_van:viecCV().map(x=>({viec:x.ten,...tlCV(x.c)})), de_nghi_tt:viecTT().map(x=>({viec:x.ten,...tlTT(x.d)})), to_trinh:viecTTr().map(x=>({viec:x.ten,...tlTTr(x.d)})),
     de_xuat:(typeof viecDX==='function'?viecDX():[]).map(x=>({viec:x.ten,...tlDX(x.d)})),
     viec_giao:tlCat(S.tasks.filter(t=>laNguoiLam(t)&&t.status!=='xong'&&t.status!=='huy').sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).map(t=>({ten:t.title,han:t.due||null,qua_han:!!(t.due&&t.due<homNay()),nguoi_giao:tlTen(t.creator),trang_thai:TL_VIEC[t.status]||t.status})))})},
  {name:'ho_so_cua_toi', description:'Hồ sơ do người dùng lập: đề nghị thanh toán / tạm ứng / hoàn ứng, tờ trình, đề xuất – trạng thái, đang chờ ai, lý do bị trả lại.', inputSchema:{type:'object',properties:{loai:{type:'string',enum:['tat_ca','thanh_toan','to_trinh','de_xuat'],description:'Lọc theo loại'}}},
   execute:({loai}={})=>{ const r={}, me=S.me, k=loai||'tat_ca';
     if(k==='tat_ca'||k==='thanh_toan') r.de_nghi_tt=tlCat((S.dntt||[]).filter(d=>d.nguoiTao===me&&d.status!=='huy').sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||'')).map(tlTT));
     if(k==='tat_ca'||k==='to_trinh') r.to_trinh=tlCat((S.ttr||[]).filter(d=>d.nguoiTao===me&&d.status!=='huy').map(tlTTr));
     if(k==='tat_ca'||k==='de_xuat') r.de_xuat=tlCat((S.dx||[]).filter(d=>d.nguoiTao===me&&d.status!=='huy').map(tlDX));
     return r; }},
  {name:'tam_ung_cua_toi', description:'Các khoản tạm ứng người dùng còn nợ Công ty: số đã ứng, còn nợ, hạn hoàn ứng, quá hạn chưa.', inputSchema:{type:'object',properties:{}},
   execute:()=>{ const ds=tuCuaToi(); return {tong_con_no:ds.reduce((s,d)=>s+conNoTU(d),0), khoan:ds.map(d=>({...tlTT(d),da_ung:+d.soTien||0,qua_han:quaHanHU(d)}))}; }},
  {name:'tim_ho_so', description:'Tìm hồ sơ người dùng ĐƯỢC QUYỀN XEM theo từ khoá (số hoặc nội dung): đề nghị thanh toán, tờ trình, đề xuất, công văn.', inputSchema:{type:'object',properties:{tu_khoa:{type:'string'}},required:['tu_khoa']},
   execute:({tu_khoa})=>{ const q=String(tu_khoa||'').slice(0,80); if(!q.trim()) throw new Error('Thiếu từ khoá');
     return {de_nghi_tt:tlCat((S.dntt||[]).filter(d=>thayTT(d)&&khopTim([d.so,d.noiDung,d.dienGiai,d.ncc,tlTen(d.nguoiTao)].join(' '),q)).map(tlTT),10),
       to_trinh:tlCat((S.ttr||[]).filter(d=>thayTTr(d)&&khopTim([d.so,d.trich,d.noiDung,tlTen(d.nguoiTao)].join(' '),q)).map(tlTTr),10),
       de_xuat:tlCat((S.dx||[]).filter(d=>thayDX(d)&&khopTim([d.so,d.tieuDe,tlTen(d.nguoiTao)].join(' '),q)).map(tlDX),10),
       cong_van:tlCat(S.cv.filter(c=>thayCV(c)&&khopTim([c.so,c.trich].join(' '),q)).map(tlCV),10)}; }},
  {name:'lich_cua_toi', description:'Lịch họp / lịch cá nhân của người dùng trong khoảng ngày (mặc định hôm nay đến 6 ngày sau).', inputSchema:{type:'object',properties:{tu_ngay:{type:'string',description:'YYYY-MM-DD'},so_ngay:{type:'integer',minimum:1,maximum:14}}},
   execute:({tu_ngay,so_ngay}={})=>{ if(typeof mucNgay!=='function') return {lich:[]}; const d0=/^\d{4}-\d{2}-\d{2}$/.test(tu_ngay||'')?tu_ngay:homNay(), n=Math.min(14,Math.max(1,+so_ngay||7)), r=[];
     for(let i=0;i<n;i++){ const d=new Date(d0+'T00:00:00'); d.setDate(d.getDate()+i); const ng=tlNgay(d);
       mucNgay(ng).filter(m=>m.k==='hen').forEach(m=>r.push({ngay:ng,gio:gioLich(m.e),ten:m.e.ten,noi:m.e.noi||null,truc_tuyen:!!m.e.link})); }
     return {lich:tlCat(r,40)}; }},
  {name:'huong_dan_app', description:'Tra cách dùng app Văn phòng số: huong_dan = bài trong mục 📘 Hướng dẫn (các bước, quy định), ket_qua = nhật ký cập nhật của app.', inputSchema:{type:'object',properties:{tu_khoa:{type:'string'}},required:['tu_khoa']},
   execute:async({tu_khoa})=>{ const hd=typeof timHDTL==='function'?timHDTL(tu_khoa):[]; const cn=await fetch('capnhat.json').then(r=>r.json()).catch(()=>null); if(!cn) return {huong_dan:hd, ket_qua:[]};
     const ds=(cn.ban||cn.ds||cn||[]), muc=[]; (Array.isArray(ds)?ds:[]).forEach(b=>(b.muc||[]).forEach(m=>muc.push({ban:b.ban,nd:m.nd||m.t||'',them:m.anh?Object.values(m.anh).join(' '):''})));
     const tu=String(tu_khoa||'').split(/\s+/).filter(w=>w.length>1); const diem=m=>tu.filter(w=>khopTim(m.nd+' '+m.them,w)).length;
     return {huong_dan:hd, ket_qua:muc.map(m=>({...m,d:diem(m)})).filter(m=>m.d>0).sort((a,b)=>b.d-a.d||b.ban-a.ban).slice(0,8).map(({d,...m})=>m)}; }},
];
function nhacTL(){ const me=U(S.me)||{};
  return `Bạn là "Trợ lý Văn phòng số" của Công ty Cổ phần Phú Tài, trả lời nhân viên trong app văn phòng nội bộ.
Người đang hỏi: ${me.name||''} – ${me.title||''} – ${tenNgan(O(me.org))}. Hôm nay: ${homNay()}.
Quy tắc:
- Trả lời TIẾNG VIỆT, ngắn gọn, đi thẳng vào việc; xưng "em", gọi "anh/chị".
- Chỉ dùng dữ liệu lấy từ các công cụ. Không có dữ liệu thì nói không tìm thấy – TUYỆT ĐỐI không bịa số hồ sơ, số tiền, tên người, hạn.
- Khi nhắc tới một hồ sơ, viết đúng mẫu [[ma|số hồ sơ]] lấy từ trường "ma" và "so" của công cụ, ví dụ [[tt:tt1|1/ĐNTT-XNTL]] – app sẽ biến thành liên kết mở hồ sơ.
- Số tiền viết kiểu 38.500.000 đ. Ngày viết dd/mm/yyyy. Dùng **đậm** cho ý chính; danh sách thì mỗi ý một dòng bắt đầu bằng "• ".
- Câu hỏi về quy chế, chế độ, định mức, văn bản pháp luật: nói rõ bản trình diễn CHƯA tra được kho quy chế (sẽ có khi lên máy chủ), không tự đoán.
- Không làm thay thao tác (ký, duyệt, gửi…): chỉ hướng dẫn bấm ở đâu.`; }
async function guiTL(cau){ if(TL_AI.dang){ if(TL_AI.ab) TL_AI.ab.abort(); if(!TL_AI.s){ const c=TL_AI.ds[TL_AI.ds.length-1]; if(c) c.content='(đã dừng)'; TL_AI.dang=false; TL_AI.ab=null; veDsTL(); } return; }
  const o=$('#tl-o'), q=String(cau||(o&&o.value)||'').trim().slice(0,1000); if(!q) return; if(o) o.value='';
  if(!TL_AI.s&&AI_PTB.bat&&!quenPTB(q)) return hoiAIPTB(q);   /* bản 302: câu chưa quen ⇒ AI trên máy chủ đổi thành lệnh tra cứu */
  if(!TL_AI.s){ let tra; try{ tra=typeof traLoiPTB==='function'?traLoiPTB(q):'PTB chưa sẵn sàng – tải lại trang.'; }catch(e){ tra='PTB gặp lỗi khi tra cứu – anh/chị thử lại hoặc báo Phòng CNTT.'; }
    TL_AI.ds.push({role:'user',content:q},{role:'assistant',content:tra}); if(TL_AI.ds.length>40) TL_AI.ds.splice(0,TL_AI.ds.length-40); veDsTL(); return; }
  TL_AI.ds.push({role:'user',content:q}); const tra={role:'assistant',content:''}; TL_AI.ds.push(tra); TL_AI.dang=true; TL_AI.ab=new AbortController(); veDsTL();
  const lich=TL_AI.ds.slice(0,-1).slice(-12).map(x=>({role:x.role,content:x.content||'…'})); while(lich.length&&lich[0].role!=='user') lich.shift();
  lich[0]={role:'user',content:nhacTL()+'\n\n---\nCâu hỏi: '+lich[0].content};
  try{ const r=await TL_AI.s(lich,{tools:TL_CONG_CU, cache:false, signal:TL_AI.ab.signal, modelTier:'default', onText:({text})=>{ tra.content=text; capNhatTinTL(tra); }});
    tra.content=(r&&r.text)||tra.content||'(không có trả lời)'; }
  catch(e){ tra.content = e&&e.name==='AbortError'||e&&e.code==='aborted' ? (tra.content||'')+'\n(đã dừng)' : e&&e.code==='rate_limited' ? 'Đang hỏi quá nhiều – anh/chị chờ một chút rồi hỏi lại.' : e&&e.code==='not_granted' ? 'Chưa được cho phép dùng trợ lý AI trong trang này.' : 'Không trả lời được: '+((e&&e.message)||'lỗi'); }
  TL_AI.dang=false; TL_AI.ab=null; veDsTL(); }
function capNhatTinTL(tra){ const ds=$('#tl-ds'); if(!ds) return; const el=ds.lastElementChild; if(el&&!el.classList.contains('toi')){ el.innerHTML=dinhDangTL(tra.content||'…'); ds.scrollTop=ds.scrollHeight; } }
