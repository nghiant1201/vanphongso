/* bản 130 (anh chốt 10/12/2026): TẢI TỆP CÓ GHI VẾT
   - ⬇ Tải về (mặc định) = bản có DẤU CHÌM: chữ chéo mờ "NỘI BỘ PHÚ TÀI · tên người tải" + dòng nhỏ ở chân trang (người tải, đơn vị, giờ, mã tải).
   - 📎 Tải bản gốc = tệp nguyên vẹn (lưu chứng từ, PDF ký số, hoá đơn XML, Word / Excel) – MỌI NGƯỜI CÓ QUYỀN XEM đều được, BẮT BUỘC ghi lý do.
   - 🔒 Tệp bảo mật cao: người tải tệp lên hoặc quản trị đặt ⇒ chỉ xem trong app (có dấu chìm trên màn hình), không ai tải được.
   Mỗi lần tải xin "mã tải" ở máy chủ trước (máy chủ kiểm quyền + ghi nhật ký) rồi mới đưa tệp. Quản trị xem ở tab 📥 Nhật ký tải tệp. */
var LY_DO_GOC = [   /* var: tab xem.html đọc qua window.opener */
  'Lưu chứng từ kế toán','Nộp cơ quan nhà nước','Gửi đối tác theo hợp đồng','Lưu hồ sơ của phòng'];
const MAU_DAU_CHIM = [11/255,110/255,153/255];
function nguoiTaiTep(){ const u=(typeof toi==='function'&&toi())||(typeof nguoiDN==='function'&&nguoiDN())||{};   /* bản 156 (anh chốt 11/12/2026 – demo “Xem với vai”): mọi thứ tính theo VAI đang xem; dùng thật thì vai = người đăng nhập */ const o=O(u.org)||{}; return {u, ten:u.name||'', tk:u.tk||u.id||'', dv:o.name||''}; }
function laPdfKySo(buf){ try{ const s=new TextDecoder('latin1').decode(new Uint8Array(buf)); return /\/ByteRange\s*\[/.test(s)||/\/Encrypt\b/.test(s); }catch(e){ return true; } }

async function ttTepTai(id){   // {chiXem, sua, ai, luc, xem:[uid], khongXem}
  if(typeof DB!=='undefined'&&DB.bat&&DB.token){ try{ const d=await apiDB('/api/taitep/tt?id='+encodeURIComponent(id)); if(d.ok) return d; if(d._ma===403) return {khongXem:true, chiXem:true, sua:false, duocTai:false}; }catch(e){} return {chiXem:false, sua:false, loi:true}; }
  const k=(S.tepChiXem||{})[id], me=nguoiTaiTep().u.id, xem=(k&&k.xem)||[];
  return {chiXem:!!k, ai:k&&k.u, luc:k&&k.at, sua:!k||k.u===me||laQuanTri(U(me)), xem, duocTai:!k||(xem.length>0&&(k.u===me||xem.includes(me))), khongXem:!!(k&&xem.length&&k.u!==me&&!xem.includes(me)&&!laLDXemTai(U(me)))}; }
/* bản 136 (anh chốt 10/12/2026): HĐQT + Ban Tổng Giám đốc (hangCD 0–4) xem được MỌI tệp bảo mật cao – vẫn không tải. Máy chủ: __vai.ld */
function laLDXemTai(u){ return !!u&&typeof hangCD==='function'&&hangCD(u)<=4; }
async function datChiXemTai(id, bat, xem, truoc){ xem=[...new Set(xem||[])]; if(bat&&!xem.length) xem=[nguoiTaiTep().u.id];   /* chưa chọn ai ⇒ chỉ mình xem (danh sách rỗng ở máy chủ = kiểu cũ: ai thấy tin đều xem) */
  if(typeof DB!=='undefined'&&DB.bat&&DB.token){ const d=await apiDB('/api/taitep/khoa',{json:{id,bat:!!bat,xem,ch:kenhCuaTepBM(id)||''}}); if(!d.ok){ toast(d.loi||'Không đổi được'); return false; } BM_VAI.clear(); if(bat) baoNgoaiBM(id,xem,truoc); return true; }
  S.tepChiXem=S.tepChiXem||{}; if(bat) S.tepChiXem[id]={u:nguoiTaiTep().u.id, at:new Date().toISOString(), xem}; else delete S.tepChiXem[id]; if(bat) baoNgoaiBM(id,xem,truoc,true); luu(); return true; }
/* bản 153→154 (anh chốt 11/12/2026 "đổi sang nhắn riêng"): gán người xem mà người đó KHÔNG ở trong cuộc trò chuyện chứa tệp
   (VD TGĐ gửi ở kênh XNTL, gán chị Lan phòng CNTT) ⇒ app TỰ NHẮN RIÊNG cho người đó 1 tin kèm ĐÚNG tệp đó (cùng mã tệp, cùng danh sách khoá –
   không tạo bản tệp mới): tìm lại được trong Chat riêng / Kho lưu trữ, trả lời được, người gửi thấy "Đã xem". Họ KHÔNG vào được kênh gốc.
   Chỉ nhắn người MỚI thêm. MỌI NƠI (chat, văn bản, hồ sơ) chỉ gán được người cùng cuộc trò chuyện hoặc người mình NHẮN RIÊNG ĐƯỢC (nhanDuoc, không xét
   lịch sử tin) – máy chủ kiểm lại bằng loiGanBM (không có kênh vẫn kiểm). Tệp ngoài chat: người mới thêm nhận thông báo di.k='tep' thay vì tin nhắn. */
function duocGanBM(a,b,ch){ if(a===b) return true; const A=U(a); if(!A||!U(b)) return false; if(typeof laQTHT==='function'&&laQTHT(A)) return true;
  if(ch&&typeof thayKenh==='function'&&thayKenh(ch,a)&&thayKenh(ch,b)) return true;
  return typeof nhanDuoc==='function'&&nhanDuoc(a,b,true); }
function loiGanBM(v,u){ const ch=v&&typeof v.ch==='string'?v.ch:'', sai=((v&&v.moi)||[]).filter(x=>!duocGanBM(u,String(x),ch));
  return sai.length?'Không gán được '+sai.slice(0,5).map(x=>(U(x)||{}).name||x).join(', ')+' – chưa kết nối nhắn riêng (gửi lời mời Liên hệ trước)':''; }
function kenhCuaTepBM(kho){ if(!kho) return null; const m=(S.msgs||[]).find(x=>!x.chiaBM&&(x.files||[]).some(f=>f.kho===kho)); if(m) return m.ch;   /* bỏ tin nhắn riêng chia sẻ (chiaBM) */
  if((UI.chatTep||[]).some(f=>f.kho===kho)&&UI.chatKenh) return UI.chatKenh; return null; }
function trongKenhBM(ch){ return new Set(ch&&typeof thanhVienKenh==='function'?thanhVienKenh(ch).map(u=>u.id):[]); }
function baoNgoaiBM(kho, xem, truoc, khongLuu){ try{ const me=S.me||nguoiTaiTep().u.id,   /* bản 155: người gửi = vai đang xem (như tin chat thường), không phải tài khoản đăng nhập */
    cu=new Set(truoc||[]);
    /* bản 159 (anh 11/12/2026: "chia sẻ file từ XNTL mà sao báo phòng CNTT"): tệp ĐANG SOẠN trong ô chat (chưa bấm Gửi) ⇒ CHƯA nhắn riêng,
       chỉ ghi nhớ; nhắn khi tin thật sự được gửi (guiChiaBMSauGui) – đúng kênh lúc gửi. Bỏ / đổi kênh mà không gửi thì không ai nhận gì. */
    if((UI.chatTep||[]).some(x=>x.kho===kho)&&!(S.msgs||[]).some(x=>!x.chiaBM&&(x.files||[]).some(f=>f.kho===kho))){
      CHIA_CHO_BM.set(kho,(xem||[]).filter(u=>u!==me&&!cu.has(u)&&U(u))); return 0; }
    const ch=kenhCuaTepBM(kho), trong=trongKenhBM(ch);
    const ds=(xem||[]).filter(u=>u!==me&&!cu.has(u)&&!trong.has(u)&&U(u)); if(!ds.length) return 0;
    const f=timMucTep(kho)||(UI.chatTep||[]).find(x=>x.kho===kho)||{}, ten=(f.ten&&!f.khoaBM?f.ten:'Tệp').slice(0,120);
    if(ch&&typeof kenhRieng==='function') nhanChiaBM(me,ds,ch,f,kho);
    else baoTin(ds,'chat',`🔒 ${U(me).name} chia sẻ tệp bảo mật “${ten}” cho anh/chị – bấm để xem`,{k:'tep',id:kho,ten,loai:f.loai||''},{nhac:1});
    if(!khongLuu) luu(); return ds.length; }catch(e){ console.warn('baoNgoaiBM',e); return 0; } }
function nhanChiaBM(me,ds,ch,f,kho){ const now=new Date().toISOString(), tep=Object.assign({},f,{kho}); delete tep.khoaBM;
  ds.forEach(u=>{ const mm={id:uid('m'),ch:kenhRieng(me,u),u:me,t:`🔒 Chia sẻ tệp bảo mật từ “${tenKenh(ch)}” – chỉ người được gán mới xem`,at:now,reply:null,pin:false,chidao:null,seen:[],tag:[],files:[tep],chiaBM:1};
    S.msgs.push(mm); if(typeof baoTinChat==='function') baoTinChat(mm); }); }
const CHIA_CHO_BM = new Map();   /* bản 159: mã tệp đang soạn → người được gán ngoài cuộc trò chuyện, chờ bấm Gửi */
function guiChiaBMSauGui(m){ try{ if(!m||!m.ch) return; const trong=trongKenhBM(m.ch);
    (m.files||[]).forEach(f=>{ const ds=CHIA_CHO_BM.get(f.kho); if(!ds) return; CHIA_CHO_BM.delete(f.kho);
      const ngoai=ds.filter(u=>u!==m.u&&!trong.has(u)); if(ngoai.length) nhanChiaBM(m.u,ngoai,m.ch,f,f.kho); }); }catch(e){ console.warn('guiChiaBMSauGui',e); } }
function moTepTB(d){ if(!d||!d.id) return; moTep(d.id); }
/* bản 134 (anh chốt 10/12/2026): tệp bảo mật cao CHỈ NGƯỜI ĐƯỢC GÁN MỚI XEM. Máy chủ không đưa tệp cho người ngoài danh sách (duocXemTep);
   máy này lỡ còn bản cũ (đã mở trước khi khoá) ⇒ xoá luôn. Trả true = được xem. */
async function boTepMayTai(id){ try{ KHO_MEM.delete(id); const db=await moKho(); db.transaction('tep','readwrite').objectStore('tep').delete(id); }catch(e){} }
async function kiemXemTai(id){ const tt=await ttTepTai(id); if(!tt.khongXem) return true; await boTepMayTai(id); return false; }
var BAO_KHONG_XEM = '🔒 Tệp bảo mật cao – chỉ những người được gán mới xem. Anh/chị không có tên trong danh sách.';
/* bản 151 (anh 11/12/2026: "bảo mật cao chỉ gán 1 người nhưng người khác vô xem vẫn được"): ẢNH THU NHỎ đi kèm tin chat / bảng tin cũng là nội dung tệp
   ⇒ tệp bảo mật cao mà mình không có tên thì KHÔNG vẽ ảnh thu nhỏ, không hiện tên tệp. Máy chủ bỏ f.url + đặt f.khoaBM=1 trước khi gửi xuống
   (không tin máy người dùng); bản mẫu không máy chủ thì xét S.tepChiXem tại chỗ. */
const BM_VAI = new Map(), BM_VAI_CHO = new Set();   /* bản 157: chế độ thử + xem với vai ⇒ máy chủ không che, app tự che theo vai (hỏi /api/taitep/tt) */
function bmVaiDB(kho){ const v=vaiThuDB(), k=v+'|'+kho; if(BM_VAI.has(k)) return BM_VAI.get(k);
  if(!BM_VAI_CHO.has(k)){ BM_VAI_CHO.add(k); ttTepTai(kho).then(tt=>{ BM_VAI.set(k,!!tt.khongXem); BM_VAI_CHO.delete(k); if(tt.khongXem||!tt.loi){ clearTimeout(bmVaiDB.h); bmVaiDB.h=setTimeout(ve,80); } }).catch(()=>BM_VAI_CHO.delete(k)); }
  return true; }   /* chưa biết ⇒ tạm che, có kết quả vẽ lại */
function anTepBM(f){ if(!f) return false; if(f.khoaBM) return true; if(typeof DB!=='undefined'&&DB.bat) return !!(f.kho&&typeof vaiThuDB==='function'&&vaiThuDB()&&bmVaiDB(f.kho));
  const k=f.kho&&(S.tepChiXem||{})[f.kho], xem=(k&&k.xem)||[]; if(!xem.length) return false; const me=nguoiTaiTep().u.id;
  return k.u!==me&&!xem.includes(me)&&!laLDXemTai(U(me)); }
/* bản 152 (anh 11/12/2026: "khi attach file thì chọn file bảo mật gán luôn"): đính kèm ở BẤT KỲ màn nào (chat, văn bản, tờ trình, đề xuất, việc…)
   đều đi qua ganTep ⇒ hiện thanh nhỏ "📎 N tệp vừa đính kèm · 🔒 Đặt bảo mật cao". Bấm ⇒ chọn người được xem ⇒ tải tệp lên máy chủ rồi khoá NGAY
   (trước khi bấm Gửi / Lưu thì chưa ai thấy tệp). Chat: nút Gửi chờ khoá xong (choKhoaBM) để tin không đi trước khoá. */
let TEP_MOI_BM = [], _henBM = 0; const KHOA_CHO_BM = new Map();
function ghiTepMoiBM(m){ TEP_MOI_BM.push(m); clearTimeout(_henBM); _henBM = setTimeout(baoTepMoiBM, 60); }
function baoTepMoiBM(){ const ds=TEP_MOI_BM; TEP_MOI_BM=[]; if(!ds.length) return; document.querySelectorAll('.bar-bm').forEach(x=>x.remove());
  const d=document.createElement('div'); d.className='toast bar-bm';
  d.innerHTML=`📎 ${ds.length>1?ds.length+' tệp':'Tệp'} vừa đính kèm <a class="bm-khoa">🔒 Đặt bảo mật cao</a> <a class="bm-dong" aria-label="Đóng">✕</a>`;
  d.querySelector('.bm-dong').onclick=()=>d.remove();
  d.querySelector('.bm-khoa').onclick=()=>{ d.remove(); hopChonXemTai(document, [], ds2=>khoaTepMoiBM(ds, ds2), null, kenhCuaTepBM(ds[0]&&ds[0].kho)); };
  document.body.appendChild(d); setTimeout(()=>d.remove(), 15000); }
async function khoaTepMoiBM(ds, xem){ const p=(async()=>{ let ok=0;
    for(const m of ds){ if(typeof DB!=='undefined'&&DB.bat&&DB.token&&typeof taiLenTepDB==='function'){ const b=await _layTepGoc(m.kho); if(!b||!(await taiLenTepDB(m.kho,b))) continue; }
      if(await datChiXemTai(m.kho, true, xem)){ m.bm=1; ok++; } }
    return ok; })();
  ds.forEach(m=>KHOA_CHO_BM.set(m.kho,p)); const ok=await p; ds.forEach(m=>KHOA_CHO_BM.delete(m.kho));
  if(ok===ds.length) toast(`🔒 Đã đặt bảo mật cao ${ok>1?ok+' tệp ':''}– `+(xem.length?(tenDsXemTai(xem)||'chỉ anh/chị')+' được xem':'chỉ anh/chị xem'));
  else toast(`Chỉ khoá được ${ok}/${ds.length} tệp – kiểm tra mạng rồi mở tệp → ⬇ Tải về để đặt lại`);
  if(typeof ve==='function') ve(); }
/* chờ các tệp đang khoá xong rồi mới gửi tin / lưu */
async function choKhoaBM(files){ const ps=[...new Set((files||[]).map(f=>KHOA_CHO_BM.get(f.kho)).filter(Boolean))]; if(ps.length) await Promise.all(ps); }
const tepBMHtml = () => `<div class="the-tep" onclick="toast(BAO_KHONG_XEM)"><span class="tt">🔒</span><div style="min-width:0"><b>Tệp bảo mật cao</b><div>Chỉ người được gán mới xem</div></div></div>`;
function tenDsXemTai(xem){ const me=nguoiTaiTep().u.id, k=(xem||[]).filter(id=>id!==me); return k.length?k.map(id=>(U(id)||{}).name||id).join(', '):(xem&&xem.length?'chỉ anh/chị':''); }
/* hộp chọn người được xem – vẽ vào tài liệu bất kỳ (app hoặc tab xem.html) */
function hopChonXemTai(doc, dsDau, xong, huy, ch){ const W=doc.defaultView, chon=new Set(dsDau||[]), me=nguoiTaiTep().u.id, trong=trongKenhBM(ch);   /* bản 153: ch = cuộc trò chuyện chứa tệp */
  const h=doc.createElement('div'); h.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:200;display:flex;align-items:center;justify-content:center;padding:10px';
  h.innerHTML=`<div style="background:#fff;color:#000;border-radius:12px;padding:14px;width:min(480px,96vw);max-height:88vh;display:flex;flex-direction:column;gap:8px;font:15px system-ui,sans-serif">
    <b style="font-size:17px">👥 Ai được xem tệp bảo mật?</b><div>Chỉ người được chọn (và anh/chị) mới <b>xem và tải</b> được tệp – mọi lần tải ghi vết. <b>Hội đồng quản trị và Ban Tổng Giám đốc luôn xem được</b> (tải được nếu có tên).</div>
    <select class="cx-dv" style="font:inherit;padding:6px"><option value="">＋ Thêm cả phòng / đơn vị…</option>${S.org.map(o=>`<option value="${esc(o.id)}">${esc(tenNgan(o))}</option>`).join('')}</select>
    <input class="cx-tim" placeholder="Tìm tên…" style="font:inherit;padding:7px;border:1px solid #c5ccd3;border-radius:6px">
    ${ch?`<div>Đầu danh sách là người <b>trong “${esc(tenKenh(ch))}”</b>. Chọn người <b>ngoài</b> cuộc trò chuyện thì app <b>nhắn riêng</b> cho họ kèm tệp (họ không đọc được tin khác). Chỉ chọn được người anh/chị nhắn riêng được.</div>`:''}
    <div class="cx-ds" style="overflow:auto;flex:1;min-height:160px;border:1px solid #d5dbe1;border-radius:8px;padding:4px 8px"></div>
    <div class="cx-so" style="font-weight:600"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="cx-huy nut" style="font:inherit;padding:7px 14px">Huỷ</button><button class="cx-ok nut chinh" style="font:inherit;padding:7px 14px;background:#0b6e99;color:#fff;border:0;border-radius:6px">Lưu</button></div></div>`;
  doc.body.appendChild(h); const $h=c=>h.querySelector(c);
  const gan=id=>duocGanBM(me,id,ch);   /* bản 154: chỉ người cùng cuộc trò chuyện hoặc mình nhắn riêng được */
  const dong=u=>{ const g=gan(u.id); return `<label style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid #eef1f4${g?'':';opacity:.55'}"><input type="checkbox" data-u="${esc(u.id)}" ${chon.has(u.id)?'checked':''} ${g||chon.has(u.id)?'':'disabled'}><span style="min-width:0"><b>${esc(u.name)}</b> – ${esc(u.title||'')}${ch&&!trong.has(u.id)?(g?(chon.has(u.id)?' · <b>💬 nhận tin nhắn riêng</b>':''):' · <b>chưa kết nối – gửi lời mời Liên hệ trước</b>'):''}</span></label>`; };
  const nhan=t=>`<div style="padding:6px 0 2px;font-weight:700">${t}</div>`;
  const ve=()=>{ const q=($h('.cx-tim').value||'').toLowerCase().trim(), ds=S.users.filter(u=>u.id!==me&&u.trangThai!=='khoa'&&(!q||(u.name+' '+(u.title||'')).toLowerCase().includes(q)))
      .sort((a,b)=>(chon.has(b.id)-chon.has(a.id))||a.name.localeCompare(b.name,'vi'));
    let html;
    if(ch){ const c=ds.filter(u=>chon.has(u.id)), a=ds.filter(u=>!chon.has(u.id)&&trong.has(u.id)).slice(0,150), b=ds.filter(u=>!chon.has(u.id)&&!trong.has(u.id)).slice(0,q?80:40);
      html=(c.length?nhan(`✅ Đã chọn (${c.length})`)+c.map(dong).join(''):'')+(a.length?nhan(`👥 Trong cuộc trò chuyện`)+a.map(dong).join(''):'')+(b.length?nhan(q?'💬 Ngoài cuộc trò chuyện – sẽ nhận tin nhắn riêng':'💬 Ngoài cuộc trò chuyện – gõ tên để tìm thêm')+b.map(dong).join(''):''); }
    else html=ds.slice(0,80).map(dong).join('');
    $h('.cx-ds').innerHTML=html||'<div style="padding:8px">Không tìm thấy</div>';
    const ngoai=ch?[...chon].filter(id=>!trong.has(id)).length:0;
    $h('.cx-so').textContent=chon.size?'Đã chọn '+chon.size+' người'+(ngoai?` – ${ngoai} người ngoài cuộc trò chuyện sẽ nhận tin nhắn riêng kèm tệp`:''):'Chưa chọn ai – chỉ anh/chị xem được'; };
  h.addEventListener('change',e=>{ const t=e.target; if(t.dataset&&t.dataset.u){ t.checked?chon.add(t.dataset.u):chon.delete(t.dataset.u); ve(); }
    else if(t.classList.contains('cx-dv')&&t.value){ let bo=0; cayDuoi(t.value).forEach(o=>thanhVien(o).forEach(u=>{ if(u.id!==me&&u.trangThai!=='khoa'){ if(gan(u.id)) chon.add(u.id); else bo++; } })); t.value=''; ve(); if(bo) $h('.cx-so').textContent+=` · bỏ qua ${bo} người chưa kết nối`; } });
  $h('.cx-tim').addEventListener('input',ve); $h('.cx-huy').onclick=()=>{ h.remove(); if(huy) huy(); }; $h('.cx-ok').onclick=()=>{ h.remove(); xong([...chon]); }; ve(); $h('.cx-tim').focus(); }
async function xinMaTai(id, kieu, lydo, ten){
  if(typeof DB!=='undefined'&&DB.bat&&DB.token){ const d=await apiDB('/api/taitep',{json:{id,kieu,lydo,ten}}); if(!d.ok) throw new Error(d.loi||'Máy chủ chưa ghi được nhật ký tải'); return d.ma; }
  if((S.tepChiXem||{})[id]&&!(await ttTepTai(id)).duocTai) throw new Error('Tệp bảo mật – chỉ người được gán mới tải được');
  const ma=Math.random().toString(16).slice(2,10).toUpperCase(), n=nguoiTaiTep();   // bản mẫu: nhật ký nằm trong dữ liệu trình duyệt
  S.nhatKyTai=[{ma,u:n.u.id,tep:id,ten,kieu,lydo:kieu==='goc'?lydo:'',luc:new Date().toISOString(),ip:'(bản mẫu)',may:navigator.userAgent.slice(0,200)}].concat(S.nhatKyTai||[]).slice(0,2000); luu(); return ma; }

/* ---- đóng dấu chìm ---- */
function chuChanTai(ma, i, n){ const x=nguoiTaiTep(), d=new Date(), p=v=>String(v).padStart(2,'0');
  return `Tải từ Văn phòng số: ${x.ten} (${x.tk})${x.dv?' – '+x.dv:''} – ${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())} – Mã tải ${ma}${n>1?` – Trang ${i}/${n}`:''}`; }
/* bản 133: pdf-lib chỉ nhận ArrayBuffer / Uint8Array CÙNG cửa sổ – anh gặp lỗi "`pdf` must be of type … but was actually of type NaN" khi tải tệp PDF
   trong chat ⇒ luôn chép byte sang Uint8Array mới của trang này (nhận cả Blob, ArrayBuffer, Uint8Array, buffer từ khung / cửa sổ khác). */
async function byteTai(x){ if(x&&typeof x.arrayBuffer==='function') x=await x.arrayBuffer();
  const v=ArrayBuffer.isView(x)?new Uint8Array(x.buffer,x.byteOffset,x.byteLength):new Uint8Array(x||0); const u=new Uint8Array(v.length); u.set(v);
  if(!u.length) throw new Error('Tệp rỗng hoặc chưa tải xong – đóng hộp rồi mở lại tệp'); return u; }
async function dauChimPdf(buf, ma){ const L=await napThuVien('pdf-lib/1.17.1/pdf-lib.min.js','PDFLib'); const doc=await L.PDFDocument.load(await byteTai(buf),{ignoreEncryption:true});
  const {f,uni}=await phongPdf(doc,L), viet=s=>uni?s:chuWinAnsi(s), x=nguoiTaiTep(), cheo=viet('NỘI BỘ PHÚ TÀI · '+x.ten), ps=doc.getPages();
  ps.forEach((pg,k)=>{ const {width:w,height:h}=pg.getSize(), co=Math.max(14,Math.min(w,h)/16), rong=f.widthOfTextAtSize(cheo,co);
    for(const t of [0.22,0.5,0.78]){ const cx=w/2, cy=h*t, a=Math.PI*35/180;
      pg.drawText(cheo,{x:cx-Math.cos(a)*rong/2, y:cy-Math.sin(a)*rong/2, size:co, font:f, rotate:L.degrees(35), color:L.rgb(...MAU_DAU_CHIM), opacity:0.16}); }
    let chu=viet(chuChanTai(ma,k+1,ps.length)), cc=6; while(cc>4.5&&f.widthOfTextAtSize(chu,cc)>w-16) cc-=0.25;
    pg.drawRectangle({x:0,y:0,width:w,height:cc+5,color:L.rgb(1,1,1),opacity:0.85});
    pg.drawText(chu,{x:8,y:3,size:cc,font:f,color:L.rgb(0,0,0),maxWidth:w-16}); });
  return new Blob([await doc.save()],{type:'application/pdf'}); }
async function dauChimAnh(blob, ma){ const bm=await createImageBitmap(blob,{imageOrientation:'from-image'});
  try{ const k=Math.min(1,4096/Math.max(bm.width,bm.height)), w=Math.round(bm.width*k), h=Math.round(bm.height*k), c=document.createElement('canvas'); c.width=w; c.height=h;
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(bm,0,0,w,h);
    const x=nguoiTaiTep(), co=Math.max(14,Math.min(w,h)/16); g.font=`600 ${co}px Arial, sans-serif`; g.fillStyle='rgba(11,110,153,.16)'; g.textAlign='center'; g.textBaseline='middle';
    for(const t of [0.22,0.5,0.78]){ g.save(); g.translate(w/2,h*t); g.rotate(-Math.PI*35/180); g.fillText('NỘI BỘ PHÚ TÀI · '+x.ten,0,0); g.restore(); }
    let cc=Math.max(9,Math.round(h*0.011)); const chu=chuChanTai(ma,1,1); g.font=`${cc}px Arial, sans-serif`; while(cc>7&&g.measureText(chu).width>w-12){ cc--; g.font=`${cc}px Arial, sans-serif`; }
    g.fillStyle='rgba(255,255,255,.85)'; g.fillRect(0,h-cc-6,w,cc+6); g.fillStyle='#000'; g.textAlign='left'; g.textBaseline='bottom'; g.fillText(chu,6,h-3);
    const png=/png$/i.test(blob.type), b=await new Promise(ok=>c.toBlob(ok,png?'image/png':'image/jpeg',0.92)); c.width=c.height=0; return b; }
  finally{ bm.close&&bm.close(); } }
function coDauChimTai(f, laPdfKy){ return (laPdf(f)&&!laPdfKy) || /^image\/(jpeg|jpg|png|webp)$/i.test(f.loai||''); }
function tenDauChim(ten){ const m=/^(.*?)(\.[^.]+)?$/.exec(ten||'tep'); return m[1]+'_noibo'+(m[2]||''); }

/* ---- hộp tải ---- */
/* bản 164: thiếu tên / loại (vd mở từ tab rời, tệp chỗ lạ) ⇒ đọc đầu tệp để biết là PDF hay ảnh – đúng loại mới có bản dấu chìm */
async function nhanLoaiTepTai(f, blob){ if(laPdf(f)||/^image\//i.test(f.loai||'')) return f;
  try{ const d=new Uint8Array(await blob.slice(0,12).arrayBuffer()), h=String.fromCharCode(...d);
    const loai=h.startsWith('%PDF')?'application/pdf':(d[0]===0xFF&&d[1]===0xD8)?'image/jpeg':(d[0]===0x89&&h.slice(1,4)==='PNG')?'image/png':(h.startsWith('RIFF')&&h.slice(8,12)==='WEBP')?'image/webp':(blob.type||'');
    if(!loai) return f; const duoi={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[loai]||'';
    const ten=f.ten||'Tệp'; return Object.assign({},f,{loai, ten: duoi&&!ten.toLowerCase().endsWith(duoi)&&!/\.[a-z0-9]{2,5}$/i.test(ten)?ten+duoi:ten}); }catch(e){ return f; } }
let TAI_TEP = null;
async function moHopTai(id, tenGoi){ let f=timMucTep(id)||{ten:tenGoi||'Tệp', loai:''}; const blob=await layTep(id); if(!blob){ toast('Không lấy được tệp'); return; }
  f=await nhanLoaiTepTai(f,blob);
  const tt=await ttTepTai(id), ky=laPdf(f)?laPdfKySo(await blob.arrayBuffer()):false, dau=coDauChimTai(f,ky), khoaTai=tt.chiXem&&tt.duocTai===false; TAI_TEP={id,f,blob,tt};   /* bản 144: tệp bảo mật – người được gán tải được (ghi vết) */
  const ai=tt.ai&&U(tt.ai);
  hopNho(`<h3 style="margin:0 0 4px">⬇ Tải tệp</h3><div class="mot-dong" style="margin-bottom:10px"><b>${esc(f.ten)}</b></div>
    ${khoaTai?`<div class="the" style="margin:0 0 10px;border:1px solid #c62828"><b>🔒 Tệp bảo mật cao – chỉ người được gán mới tải được.</b>${ai?`<div>Đặt bởi ${esc(ai.name)}${tt.luc?' · '+gioVN(tt.luc):''}</div>`:''}</div>`
    :`${tt.chiXem?`<div style="border:1px solid #c62828;border-radius:8px;padding:8px;margin:0 0 10px"><b>🔒 Tệp bảo mật cao</b> – anh/chị có quyền tải. Mọi lần tải đều ghi vết (người, giờ, lý do).</div>`:''}${dau?`<button class="nut to chinh" style="width:100%" onclick="taiDauChimTai()">⬇ Tải bản có dấu chìm</button>
        <div style="margin:4px 0 12px">Mỗi trang có dấu "Nội bộ Phú Tài – tên bạn" và dòng ghi vết nhỏ ở chân trang.</div>`
      :`<div style="margin-bottom:10px">${ky?'<b>PDF có chữ ký số</b> – đóng dấu sẽ làm mất hiệu lực chữ ký, nên chỉ tải bản gốc.':'Loại tệp này (Word, Excel, hoá đơn XML…) không đóng dấu chìm được – chỉ tải bản gốc.'}</div>`}
      <div style="border-top:1px solid #d5dbe1;padding-top:10px"><b>📎 Tải bản gốc</b> (nguyên vẹn, không dấu) – ghi lý do:
        <select id="tai-ly" style="width:100%;margin:6px 0" onchange="$('#tai-khac').hidden=this.value!=='khac'">${LY_DO_GOC.map(l=>`<option>${esc(l)}</option>`).join('')}<option value="khac">Khác – ghi rõ…</option></select>
        <input id="tai-khac" hidden maxlength="300" placeholder="Ghi rõ lý do tải bản gốc" style="width:100%;margin-bottom:6px">
        <button class="nut to${dau?'':' chinh'}" style="width:100%" onclick="taiGocTai()">📎 Tải bản gốc</button></div>`}
    ${tt.sua?`<label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" ${tt.chiXem?'checked':''} onchange="doiChiXemTai(this.checked)"><span><b>🔒 Tệp bảo mật cao</b> – chỉ người được gán mới xem và tải (có ghi vết); người khác không mở được</span></label>
      ${tt.chiXem?`<div style="margin-top:6px"><b>👥 Người được xem:</b> ${tt.xem&&tt.xem.length?esc(tenDsXemTai(tt.xem)):'<b style="color:#c62828">chưa gán – mọi người thấy tin vẫn xem được</b>'}
        <div><button class="nut" style="margin-top:6px" onclick="chonXemTai()">👥 Chọn người được xem</button></div></div>`:''}`:''}
    <div style="margin-top:10px">Mọi lần tải đều được ghi nhật ký (người tải, giờ, máy).</div>
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut to" onclick="dongHopNho()">Đóng</button></div>`);
  const m=$('#man-nho'), h=$('#hop-nho'); if(m) m.style.zIndex=60; if(h) h.style.zIndex=61; }
async function taiDauChimTai(){ const T=TAI_TEP; if(!T) return; toast('Đang đóng dấu chìm…');
  try{ const ma=await xinMaTai(T.id,'dau','',T.f.ten), b=laPdf(T.f)?await dauChimPdf(T.blob,ma):await dauChimAnh(T.blob,ma);
    taiBlob(b,tenDauChim(T.f.ten)); dongHopNho(); toast('Đã tải bản có dấu chìm – mã tải '+ma); }
  catch(e){ console.warn('dấu chìm',e); toast(/must be of type|could not be decoded|No PDF header|Failed to parse/i.test(e.message||'')?'Không đóng dấu chìm được tệp này – dùng “📎 Tải bản gốc” (ghi lý do)':(e.message||'Không tải được')); } }
async function taiGocTai(){ const T=TAI_TEP; if(!T) return; const s=$('#tai-ly').value, ly=s==='khac'?$('#tai-khac').value.trim():s;
  if(ly.length<3){ toast('Ghi rõ lý do tải bản gốc'); $('#tai-khac').focus(); return; }
  try{ const ma=await xinMaTai(T.id,'goc',ly,T.f.ten); taiBlob(T.blob,T.f.ten||'tep'); dongHopNho(); toast('Đã tải bản gốc – đã ghi nhật ký (mã '+ma+')'); }
  catch(e){ toast(e.message||'Không tải được'); } }
function chonXemTai(){ const T=TAI_TEP; if(!T) return; const cu=(T.tt&&T.tt.xem)||[]; hopChonXemTai(document,cu.filter(x=>x!==nguoiTaiTep().u.id),async ds=>{ if(await datChiXemTai(T.id,true,ds,cu)){ toast(ds.length?'Đã gán '+ds.length+' người được xem':'Chưa gán ai – chỉ anh/chị xem được'); moHopTai(T.id); } },null,kenhCuaTepBM(T.id)); }
async function doiChiXemTai(bat){ const T=TAI_TEP; if(!T) return;
  if(bat){ hopChonXemTai(document,[],async ds=>{ if(await datChiXemTai(T.id,true,ds)){ toast('🔒 Đã đặt tệp bảo mật cao – '+(ds.length?ds.length+' người được xem':'chỉ anh/chị xem')+', không ai tải được'); moHopTai(T.id); const m=$('#ky-man'); if(m&&m.dataset.tep) dauManHinhTai(T.id,m); } },()=>moHopTai(T.id),kenhCuaTepBM(T.id)); return; }
  if(await datChiXemTai(T.id,bat)){ toast(bat?'🔒 Đã đặt tệp bảo mật cao – chỉ xem, không cho tải':'Đã bỏ khoá – tệp tải được (có ghi vết)'); moHopTai(T.id); const m=$('#ky-man'); if(m&&m.dataset.tep) dauManHinhTai(T.id,m); } }

/* ---- xem tệp bảo mật: dấu chìm phủ lên màn hình xem ---- */
async function dauManHinhTai(id, m){ const tt=await ttTepTai(id); m.querySelector('.dau-mh')?.remove(); const nut=m.querySelector('.nut-tai');
  if(nut) nut.textContent=tt.chiXem?(tt.duocTai===false?'🔒 Chỉ xem':'🔒 Tải về'):'⬇ Tải về';
  if(!tt.chiXem) return; const x=nguoiTaiTep(), d=document.createElement('div'); d.className='dau-mh'; d.setAttribute('aria-hidden','true');
  d.innerHTML='<div>'+Array.from({length:60},()=>`<span>NỘI BỘ PHÚ TÀI · ${esc(x.ten)}</span>`).join('')+'</div>'; const dau=m.querySelector('.ky-dau'); if(dau) d.style.top=dau.offsetHeight+'px'; m.appendChild(d); }

/* ---- nhật ký tải tệp (quản trị) ---- */
const LOC_NKT = {tu:'', den:'', kieu:'', ten:'', u:''};
let DS_NKT = null;
async function napNhatKyTai(){ const L=LOC_NKT;
  if(typeof DB!=='undefined'&&DB.bat&&DB.token){ const q=new URLSearchParams(); if(L.tu) q.set('tu',L.tu); if(L.den){ const d=new Date(L.den); d.setDate(d.getDate()+1); q.set('den',d.toISOString().slice(0,10)); }
      if(L.kieu) q.set('kieu',L.kieu); if(L.ten) q.set('ten',L.ten); if(L.u) q.set('u',L.u);
      const d=await apiDB('/api/taitep?'+q); DS_NKT=d.ok?d.ds:[]; if(!d.ok) toast(d.loi||'Không tải được nhật ký'); }
  else DS_NKT=(S.nhatKyTai||[]).filter(r=>(!L.tu||r.luc>=L.tu)&&(!L.den||r.luc.slice(0,10)<=L.den)&&(!L.kieu||r.kieu===L.kieu)&&(!L.u||r.u===L.u)&&(!L.ten||(r.ten||'').toLowerCase().includes(L.ten.toLowerCase())));
  if(trangHienTai()==='nhatkytai') ve(); }
function trangNhatKyTai(){ const qt=laQuanTri(nguoiTaiTep().u)||coQuyen(nguoiTaiTep().u,'saoLuu');
  if(!qt) return `<div class="the">Chỉ quản trị xem được nhật ký tải tệp.</div>`;
  if(DS_NKT===null){ napNhatKyTai(); return `<div class="the">Đang tải nhật ký…</div>`; }
  const L=LOC_NKT, ds=DS_NKT;
  return `<div class="the"><div class="dau-the"><h2>📥 Nhật ký tải tệp</h2><div class="phai"><button class="nut" onclick="xuatNhatKyTai()">📊 Xuất Excel</button></div></div>
    <div style="margin-bottom:8px">Mỗi lần tải tệp về máy đều ghi ở đây: bản có dấu chìm hay <b>bản gốc</b> (kèm lý do). Mã tải in ở chân trang bản dấu chìm – thấy tệp bị phát tán thì tra mã để biết ai tải.</div>
    <div class="hang" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
      <label>Từ <input type="date" value="${esc(L.tu)}" onchange="LOC_NKT.tu=this.value;napNhatKyTai()"></label>
      <label>Đến <input type="date" value="${esc(L.den)}" onchange="LOC_NKT.den=this.value;napNhatKyTai()"></label>
      <select onchange="LOC_NKT.kieu=this.value;napNhatKyTai()"><option value="">Mọi kiểu</option><option value="goc" ${L.kieu==='goc'?'selected':''}>Chỉ bản gốc</option><option value="dau" ${L.kieu==='dau'?'selected':''}>Chỉ bản dấu chìm</option></select>
      <select onchange="LOC_NKT.u=this.value;napNhatKyTai()"><option value="">Mọi người</option>${S.users.slice().sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(u=>`<option value="${u.id}" ${L.u===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select>
      <input type="search" placeholder="Tên tệp…" value="${esc(L.ten)}" onchange="LOC_NKT.ten=this.value.trim();napNhatKyTai()" style="flex:1;min-width:140px"></div>
    <div><b>${ds.length}</b> lần tải${ds.length?` · bản gốc: <b>${ds.filter(r=>r.kieu==='goc').length}</b>`:''}</div>
    ${ds.length?`<table class="bang bang-nkt"><thead><tr><th>Lúc</th><th>Người tải</th><th>Tệp</th><th>Kiểu</th><th>Lý do</th><th>Mã tải</th><th class="cot-ip">IP</th></tr></thead><tbody>
      ${ds.slice(0,500).map(r=>`<tr><td data-l="Lúc" class="nw">${esc(gioVN(r.luc))}</td><td data-l="Người tải">${esc((U(r.u)||{}).name||r.u)}</td><td data-l="Tệp">${esc(r.ten||r.tep)}</td>
        <td data-l="Kiểu">${r.kieu==='goc'?'<b>📎 Bản gốc</b>':'⬇ Dấu chìm'}</td><td data-l="Lý do">${esc(r.lydo||'')}</td><td data-l="Mã tải" class="nw">${esc(r.ma)}</td><td data-l="IP" class="cot-ip">${esc(r.ip||'')}</td></tr>`).join('')}</tbody></table>
      ${ds.length>500?'<div>Hiện 500 dòng mới nhất – lọc hẹp lại hoặc Xuất Excel để xem đủ.</div>':''}`:'<div style="margin-top:8px">Chưa có lần tải nào khớp bộ lọc.</div>'}</div>`; }
async function xuatNhatKyTai(){ if(!DS_NKT||!DS_NKT.length){ toast('Không có dòng nào để xuất'); return; }
  const X=await napXlsx().catch(()=>null); if(!X){ toast('Không tải được bộ xuất Excel'); return; }
  const ws=X.utils.json_to_sheet(DS_NKT.map(r=>({'Lúc':gioVN(r.luc),'Người tải':(U(r.u)||{}).name||r.u,'Tài khoản':(U(r.u)||{}).tk||'','Tệp':r.ten||r.tep,'Mã tệp':r.tep,'Kiểu':r.kieu==='goc'?'Bản gốc':'Dấu chìm','Lý do':r.lydo||'','Mã tải':r.ma,'IP':r.ip||'','Thiết bị':r.may||''})));
  const wb=X.utils.book_new(); X.utils.book_append_sheet(wb,ws,'Nhat ky tai tep'); X.writeFile(wb,'NhatKyTaiTep_'+new Date().toISOString().slice(0,10)+'.xlsx'); }
/* bản 133 (anh: "kiểm soát tất cả"): chặn chuột phải / kéo thả trên ảnh và trang PDF (canvas) – tránh “Lưu hình ảnh” bỏ qua dấu chìm + nhật ký.
   Tải chỉ qua nút ⬇ Tải về. Chụp màn hình thì không chặn được – dấu chìm trên màn hình (tệp bảo mật) để truy vết. */
function chanLuuAnhTai(e){ const t=e.target; if(t&&t.closest&&t.closest('img,canvas,video,.ky-cuon')&&!t.closest('input,textarea,[contenteditable]')){ e.preventDefault(); if(e.type==='contextmenu') toast('Tải tệp bằng nút ⬇ Tải về (có ghi vết)'); } }
document.addEventListener('contextmenu',chanLuuAnhTai); document.addEventListener('dragstart',chanLuuAnhTai);
