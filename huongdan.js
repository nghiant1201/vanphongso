/* ===== 📘 HƯỚNG DẪN (bản 114, anh chốt 08/12/2026) =====
   1 mục, 6 tab: Bắt đầu · Thông báo · Hướng dẫn sử dụng · Quy định · Biểu mẫu · Hỏi đáp – sự cố.
   Nội dung ở huongdan.json (đi cùng mã: đổi luồng app ⇒ sửa bài cùng commit). Vào từ chân menu trái, màn Thêm, nút ❓ trên thanh đầu
   (chỉ hiện ở trang có bài, theo trường "man" của bài). Ô tìm lọc trên mọi tab, gõ không dấu được.
   Giai đoạn 2 (chưa làm): Quy định / Biểu mẫu do quản trị soạn trong app ⇒ cần quyền + luật máy chủ. */
const HD = { d:null, loi:false };
(function napHD(){ try{ fetch('huongdan.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{
  if(!d||!Array.isArray(d.bai)){ HD.loi=true; return; } HD.d=d;
  try{ if(trangHienTai()==='huongdan') ve(); else nutHDTrang(trangHienTai()); }catch(e){} }).catch(()=>{ HD.loi=true; }); }catch(e){ HD.loi=true; } })();

/* chữ trong json: esc trước, rồi **đậm** và `mã` */
const chuHD = s => esc(String(s||'')).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`(.+?)`/g,'<code class="hd-ma">$1</code>');
const boDauHD = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
/* vai người đang xem ⇒ bài hợp vai lên đầu tab + nhãn "Dành cho bạn" */
function vaiHD(u){ u=u||S.me; const v=[]; const t=(k,f)=>{ try{ if(f()) v.push(k); }catch(e){} };
  t('vt',()=>typeof laVT==='function'&&laVT(u)); t('kt',()=>coQuyen(u,'dnttKeToan'));
  t('tk',()=>(S.thuKy||[]).some(x=>x.tk===u)); t('ld',()=>(typeof laLanhDao==='function'&&laLanhDao(U(u)))||(S.org||[]).some(o=>o.head===u));
  t('qt',()=>laQuanTri(u)); return v; }
const hopVaiHD = (b,v) => [].concat(b.vai||[]).some(k=>v.includes(k));   /* bản 172: bài có vai dạng chuỗi làm trang Hướng dẫn lỗi */
const tabHDds = () => (HD.d&&HD.d.tab)||[];

function trangHD(){
  if(!HD.d) return `<div class="the">${HD.loi?'Chưa tải được nội dung hướng dẫn – kiểm tra mạng rồi mở lại.':'Đang tải hướng dẫn…'}</div>`;
  const tabs=tabHDds(), tab=tabs.some(x=>x.k===UI.hdTab)?UI.hdTab:tabs[0].k, v=vaiHD();
  const ds=HD.d.bai.slice().sort((a,b)=>(hopVaiHD(b,v)?1:0)-(hopVaiHD(a,v)?1:0));
  return `<div class="tab tab-kpi tab-hd">${tabs.map(x=>`<a class="${x.k===tab?'on':''}" onclick="UI.hdTab='${x.k}';UI.hdMo=null;ve()">${x.ic} ${esc(x.ten)}</a>`).join('')}</div>
  <div class="hd-tim"><input type="search" data-tim id="hd-tim" placeholder="🔍 Tìm hướng dẫn…" title="Tìm trong mọi tab, gõ không dấu được" value="${esc(UI.hdTim||'')}" oninput="locHD(this.value)"></div>
  <div class="hd-them" data-tab="${tab}">${tab==='thongbao'?theMayTBHD():''}${tab==='bieumau'?theBieuMauHD():''}</div>
  <div class="hd-ds">${ds.map(b=>baiHD(b,tab,v)).join('')}<div class="the hd-trong" style="display:none">Không thấy bài nào khớp. Thử từ khoá khác, hoặc hỏi Phòng CNTT.</div></div>`; }

function baiHD(b,tab,v){ const ten=(tabHDds().find(x=>x.k===b.tab)||{}).ten||'';
  const chu=boDauHD([b.tieu,b.tom,...(b.buoc||[]),...(b.luu||[]),ten].join(' ').replace(/\*\*|`/g,''));
  const mo=UI.hdMo===b.id;
  return `<details class="the hd-bai" id="hd-${esc(b.id)}" data-tab="${esc(b.tab)}" data-chu="${esc(chu)}" ${b.tab===tab?'':'style="display:none"'} ${mo?'open':''} ontoggle="if(this.open)UI.hdMo='${esc(b.id)}'">
    <summary><span class="hd-ic">${esc(b.ic||'📘')}</span><span class="hd-tieu"><b>${esc(b.tieu)}</b>${hopVaiHD(b,v)?' <span class="nhan xanh">Dành cho bạn</span>':''}<span class="hd-tom">${chuHD(b.tom)}</span><span class="hd-thuoc">${esc(ten)}</span></span></summary>
    ${(b.buoc||[]).length?`<ol class="hd-buoc">${b.buoc.map(x=>`<li>${chuHD(x)}</li>`).join('')}</ol>`:''}
    ${(b.luu||[]).length?`<div class="hd-luu"><b>Lưu ý</b><ul>${b.luu.map(x=>`<li>${chuHD(x)}</li>`).join('')}</ul></div>`:''}
  </details>`; }

/* lọc tại chỗ (không vẽ lại ⇒ không mất chữ đang gõ): có chữ ⇒ tìm mọi tab, hiện tên tab trên từng bài */
function locHD(q){ UI.hdTim=q; const w=boDauHD(q).split(/\s+/).filter(Boolean), tab=UI.hdTab||(tabHDds()[0]||{}).k; let n=0;
  document.querySelectorAll('.hd-bai').forEach(el=>{ const ok = w.length ? w.every(x=>el.dataset.chu.includes(x)) : el.dataset.tab===tab;
    el.style.display=ok?'':'none'; if(ok) n++; });
  const ds=document.querySelector('.hd-ds'); if(ds) ds.classList.toggle('dang-tim',!!w.length);
  const th=document.querySelector('.hd-them'); if(th) th.style.display=w.length?'none':'';
  const tr=document.querySelector('.hd-trong'); if(tr) tr.style.display=n?'none':''; }

/* tab Thông báo: tình trạng máy đang dùng + nút Bật / Cách mở (dùng hàm sẵn có ở thongbao.js) */
function theMayTBHD(){ if(!('Notification' in window)||typeof trinhDuyetTB!=='function') return `<div class="the hd-may"><b>Máy này:</b> trình duyệt không hỗ trợ thông báo đẩy. Điện thoại nên dùng <b>Chrome</b> (Android) hoặc cài app ra màn hình chính (iPhone).</div>`;
  const t=trinhDuyetTB(), q=Notification.permission, dang=typeof DAY!=='undefined'&&DAY.bat;
  const tt = q==='granted' ? (dang?'<b class="chu-xanh">✅ Đang nhận thông báo đẩy</b>':'<b>Đã cho phép</b> – vào Thông báo → Cài đặt để kiểm tra') : q==='denied' ? '<b class="chu-do">Đang chặn thông báo</b>' : '<b>Chưa bật</b>';
  const nut = q==='default'&&typeof choPhepTB==='function' ? '<button class="nut chinh" onclick="choPhepTB()">🔔 Bật ngay</button>' : q==='denied'&&typeof huongDanQuyenTB==='function' ? '<button class="nut" onclick="huongDanQuyenTB(\'denied\')">🔓 Cách mở cho máy này</button>' : '';
  const ios = t.ios&&!t.cai ? '<div style="margin-top:6px"><b>iPhone / iPad:</b> phải cài app ra màn hình chính rồi mở từ biểu tượng mới bật được.</div>' : '';
  return `<div class="the hd-may"><div><b>Máy này:</b> ${esc(t.ten)}${t.ios?' · iOS':t.adr?' · Android':''} — ${tt}</div>${ios}${nut?`<div class="hang" style="margin-top:8px">${nut}</div>`:''}</div>`; }

/* tab Biểu mẫu: nút mở đúng hộp lập (mẫu Word điền sẵn nằm trong hộp đó) */
const BM_HD = [
  ['💵','Giấy đề nghị thanh toán','Mẫu 05-TT (TT 99/2025)',"moLapTT({loai:'tt'})"],
  ['💼','Giấy đề nghị tạm ứng','Mẫu 03-TT (TT 99/2025)',"moLapTT({loai:'tu'})"],
  ['↩️','Giấy thanh toán tiền tạm ứng','Mẫu 04-TT (TT 99/2025)',"moLapTT({loai:'hu'})"],
  ['📑','Tờ trình','Theo NĐ 30/2020',"moLapTTr()"],
  ['📝','Các loại đề xuất','Mỗi loại một mẫu theo trường của loại',"moTaoDX()"]];
function theBieuMauHD(){ return `<div class="the hd-bm"><b>Biểu mẫu</b><div class="hd-bm-ds">${BM_HD.map(([ic,ten,ghi,goi])=>`<div class="hd-bm-dong"><span class="hd-ic">${ic}</span><span class="hd-bm-ten"><b>${esc(ten)}</b><span>${esc(ghi)}</span></span><button class="nut" title="Mở hộp lập – có nút Tải mẫu Word" onclick="${goi}">📂<span class="chu-nut"> Mở</span></button></div>`).join('')}</div></div>`; }

/* mở 1 bài (nút ❓, trợ lý AI, liên kết) */
function moHD(id){ const b=HD.d&&HD.d.bai.find(x=>x.id===id); if(b){ UI.hdTab=b.tab; UI.hdMo=id; } UI.hdTim='';
  if(trangHienTai()==='huongdan') ve(); else location.hash='#huongdan';
  setTimeout(()=>{ const el=document.getElementById('hd-'+id); if(el){ el.open=true; el.scrollIntoView({block:'start',behavior:'smooth'}); } },80); }

/* nút ❓ trên thanh đầu: chỉ ở trang có bài (trường "man"); nhiều bài ⇒ mở bài đầu, các bài khác cùng tab ở ngay dưới */
function nutHDTrang(t){ if(t==='huongdan'){ const sk=document.querySelector('.tab-hd'), ak=sk&&sk.querySelector('a.on'); if(ak) sk.scrollLeft=ak.offsetLeft-sk.offsetLeft-(sk.clientWidth-ak.offsetWidth)/2; }
  const ph=document.querySelector('.thanhtren .phai'); if(!ph) return;
  let n=document.getElementById('nut-hd'); let dn=null; try{ dn=typeof nguoiDN==='function'?nguoiDN():S.me; }catch(e){}
  const b=dn&&HD.d&&HD.d.bai.find(x=>(x.man||[]).includes(t));
  if(!b){ if(n) n.remove(); return; }
  if(!n){ n=document.createElement('button'); n.id='nut-hd'; n.className='nut-hd'; ph.insertBefore(n, ph.firstChild); }
  n.title='Hướng dẫn: '+b.tieu; n.textContent='❓'; n.onclick=()=>moHD(b.id); }

/* trợ lý AI: tra cả bài hướng dẫn (trolyai.js gọi nếu có) */
function timHDTL(tu_khoa){ if(!HD.d) return []; const w=boDauHD(tu_khoa).split(/\s+/).filter(x=>x.length>1);
  return HD.d.bai.map(b=>{ const c=boDauHD([b.tieu,b.tom,...(b.buoc||[]),...(b.luu||[])].join(' ')); return {b,d:w.filter(x=>c.includes(x)).length}; })
    .filter(x=>x.d>0).sort((a,b)=>b.d-a.d).slice(0,4).map(({b})=>({bai:b.tieu, cac_buoc:(b.buoc||[]).map(s=>s.replace(/\*\*|`/g,'')), luu_y:(b.luu||[]).map(s=>s.replace(/\*\*|`/g,''))})); }
