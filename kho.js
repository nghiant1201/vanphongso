/* Kho tệp của bản mẫu: tệp gửi trong chat / công văn cất vào IndexedDB của trình duyệt (dung lượng lớn, còn sau khi tải lại trang).
   Bấm tệp → xem (ảnh, PDF) + ⬇ Tải về. Bản thật: tệp nằm trên máy chủ, ai có quyền đều tải được. */
const KHO_MEM = new Map();   // dự phòng khi trình duyệt chặn IndexedDB (VD trong khung claude.ai)
let _db = null;
function moKho(){ if(_db) return _db; _db = new Promise((ok,loi)=>{ try{ const r=indexedDB.open('vanphongso_tep',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('tep'); r.onsuccess=()=>ok(r.result); r.onerror=()=>loi(r.error); }catch(e){ loi(e); } }); return _db; }
async function catTep(id, blob){ KHO_MEM.set(id,blob);
  try{ const db=await moKho(); await new Promise((ok,loi)=>{ const t=db.transaction('tep','readwrite'); t.objectStore('tep').put(blob,id); t.oncomplete=ok; t.onerror=()=>loi(t.error); }); }catch(e){} }
async function layTep(id){ if(KHO_MEM.has(id)) return KHO_MEM.get(id);
  try{ const db=await moKho(); return await new Promise((ok,loi)=>{ const q=db.transaction('tep').objectStore('tep').get(id); q.onsuccess=()=>ok(q.result||null); q.onerror=()=>loi(q.error); }); }catch(e){ return null; } }
/* File chọn từ máy → mục tệp {ten, co, loai, kho} và cất nội dung vào kho */
function ganTep(f){ const id=uid('f'); catTep(id,f); const m={ten:f.name, co:f.size, loai:f.type||'', url:null, kho:id}; nenTepAnh(f,m);
  if(typeof ghiTepMoiBM==='function') ghiTepMoiBM(m);   /* bản 152: thanh 🔒 Đặt bảo mật cao ngay sau khi đính kèm */
  return m; }
/* bản 57: NÉN ẢNH TRÊN MÁY NGƯỜI DÙNG trước khi lưu / gửi — mọi luồng (chat, việc, công văn, đề nghị thanh toán, tờ trình, bảng tin) đều qua ganTep.
   Ảnh chụp điện thoại 3–5 MB ⇒ thu cạnh dài về 2048 điểm ảnh, JPEG 82% (đọc rõ chứng từ A4) ⇒ thường còn 200–500 KB.
   Không đụng: ảnh < 300 KB và đã nhỏ, GIF (ảnh động), SVG, PDF, Word, Excel (PDF đã ký số nén sẽ hỏng chữ ký), ảnh chữ ký (kyso.js đi đường riêng).
   Sau khi nén: thông báo "đã nén … → …" kèm nút "Dùng ảnh gốc" (giữ bản gốc cho ảnh hiện trường cần phóng to). */
const NEN_ANH = { canh:2048, chatLuong:0.82, boQua:300*1024, toiThieu:0.9 };
let _nenCho = 0, _nenXong = [];
async function nenAnh(f){ if(!/^image\/(jpeg|jpg|png|webp|heic|heif|bmp)$/i.test(f.type||'')||typeof createImageBitmap!=='function') return null;
  let bm; try{ bm=await createImageBitmap(f,{imageOrientation:'from-image'}); }catch(e){ return null; }
  try{ const k=Math.min(1, NEN_ANH.canh/Math.max(bm.width,bm.height)); if(k===1&&f.size<NEN_ANH.boQua) return null;
    const w=Math.max(1,Math.round(bm.width*k)), h=Math.max(1,Math.round(bm.height*k)), c=document.createElement('canvas'); c.width=w; c.height=h;
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.imageSmoothingQuality='high'; g.drawImage(bm,0,0,w,h);
    const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',NEN_ANH.chatLuong)); c.width=c.height=0;
    return b&&b.size<f.size*NEN_ANH.toiThieu ? b : null; }
  finally{ bm.close&&bm.close(); } }
function nenTepAnh(f,m){ if(!/^image\//i.test(f.type||'')) return; _nenCho++;
  nenAnh(f).then(async b=>{ if(!b) return; const ten=String(f.name||'anh').replace(/\.[^.]+$/,'')+'.jpg';
      catTep(m.kho,b); Object.assign(m,{ten, co:b.size, loai:'image/jpeg', goc:f.size});
      if(m.xemNhanh) m.url = b.size<=1500000 ? await docDataUrl(b) : null;   /* chat: ảnh xem nhanh trong tin = bản nén */
      _nenXong.push({m,f}); })
    .catch(e=>console.warn('nenAnh',e))
    .finally(()=>{ if(--_nenCho>0||!_nenXong.length) return; const ds=_nenXong; _nenXong=[]; luuNen(); baoNenAnh(ds); }); }
/* ghi lại sau khi nén: KHÔNG dùng luu() (khi bộ nhớ đầy luu() bỏ tin chat cuối) */
const luuNen = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
const docDataUrl = b => new Promise(ok=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>ok(null); r.readAsDataURL(b); });
const coTepNen = n => n>=1048576 ? (n/1048576).toFixed(1).replace('.',',')+' MB' : Math.max(1,Math.round(n/1024))+' KB';
function baoNenAnh(ds){ const truoc=ds.reduce((s,x)=>s+x.f.size,0), sau=ds.reduce((s,x)=>s+x.m.co,0);
  document.querySelectorAll('.toast-nen').forEach(x=>x.remove());
  const d=document.createElement('div'); d.className='toast toast-nen';
  d.innerHTML=`🗜️ Đã nén ${ds.length>1?ds.length+' ảnh':'ảnh'}: <b>${coTepNen(truoc)} → ${coTepNen(sau)}</b> <a>Dùng ảnh gốc</a>`;
  d.querySelector('a').onclick=async()=>{ d.remove(); for(const {m,f} of ds){ catTep(m.kho,f); Object.assign(m,{ten:f.name, co:f.size, loai:f.type||''}); delete m.goc;
      if(m.xemNhanh) m.url = f.size<=1500000 ? await docDataUrl(f) : null; }
    luuNen(); toast('Đã dùng ảnh gốc'); };
  document.body.appendChild(d); setTimeout(()=>d.remove(),7000); }
const laPdf = f => /pdf$/i.test(f.loai||'')||/\.pdf$/i.test(f.ten||'');
const laAnh = f => /^image\//.test(f.loai||'');
function nhanTep(f){ return f.kho?`moTep('${f.kho}')`:(urlAnToan(f.url)?`xemTep('${urlAnToan(f.url)}')`:`toast('Tệp mẫu (giả) không có nội dung – gửi thử một tệp thật để xem và tải về')`); }

/* Bấm tệp → mở ở TAB MỚI (xem.html đọc tệp từ kho cùng máy), tab app giữ nguyên nội dung đang làm.
   Trình duyệt chặn mở tab (VD trong khung claude.ai) → xem ngay trên màn hiện tại như cũ. */
const laMayCham = () => matchMedia('(pointer:coarse)').matches || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);   /* điện thoại, iPad (cả iPad báo là Mac) */
const laAppCai = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
function moTep(id){ const f=timMucTep(id)||{ten:'Tệp',loai:''}; if(f.khoaBM){ if(typeof boTepMayTai==='function') boTepMayTai(id); toast(BAO_KHONG_XEM); return; }   /* bản 151 */
  if(f.huy){ toast('Bản này đã huỷ (chữ ký bị huỷ do trả lại) – không mở được'); return; }
  /* app đã cài ra màn hình chính (iPhone) mở tab mới sẽ sang Safari – không đọc được kho của app → xem tại chỗ */
  /* bản 83: điện thoại / iPad (các sếp hay mở ở đây) ⇒ luôn xem tại chỗ: không mở tab mới, không bị chặn cửa sổ bật lên, nút Quay lại đóng màn xem */
  let w=null; if(!laAppCai()&&!laMayCham()) try{ w=window.open('xem.html#'+new URLSearchParams({id, ten:f.ten||'Tệp', loai:f.loai||''}),'_blank'); }catch(e){}
  if(!w) moTepTai(id); }
/* bản 229 (anh 14/12/2026 "hình ảnh không kéo tay thoát nhanh được như Zalo"): xem ảnh trên điện thoại – vuốt lên / xuống 1 ngón
   (khi chưa phóng to) thì ảnh trôi theo tay, nền mờ dần, buông quá ~90 điểm ảnh thì đóng; chưa đủ thì ảnh về chỗ cũ. */
function vuotDongAnhKho(m, cuon){ const img=cuon.querySelector('img'); if(!img) return; let y0=null, dy=0, keo=false;
  const phongTo=()=>window.visualViewport&&visualViewport.scale>1.05;
  const tha=()=>{ y0=null; keo=false; img.style.transition='transform .2s'; img.style.transform=''; m.style.opacity=''; };
  cuon.addEventListener('touchstart',e=>{ if(e.touches.length!==1||phongTo()){ y0=null; return; } y0=e.touches[0].clientY; dy=0; keo=false; img.style.transition='none'; },{passive:true});
  cuon.addEventListener('touchmove',e=>{ if(y0==null) return; if(e.touches.length!==1){ tha(); return; } const d=e.touches[0].clientY-y0;
    if(!keo){ if(Math.abs(d)<8) return; const cuonDuoc=cuon.scrollHeight>cuon.clientHeight+4;   /* ảnh dài: chỉ kéo đóng khi đã ở đầu (kéo xuống) / cuối (kéo lên) */
      if(!cuonDuoc||(d>0&&cuon.scrollTop<=0)||(d<0&&cuon.scrollTop+cuon.clientHeight>=cuon.scrollHeight-2)){ keo=true; y0=e.touches[0].clientY; } else { y0=null; return; } }
    dy=e.touches[0].clientY-y0; img.style.transform=`translateY(${dy}px)`; m.style.opacity=String(Math.max(.35,1-Math.abs(dy)/400)); if(e.cancelable) e.preventDefault(); },{passive:false});
  cuon.addEventListener('touchend',()=>{ if(y0==null||!keo){ y0=null; return; } if(Math.abs(dy)>90){ y0=null; dongTep(); return; } tha(); }); }
/* xem tại chỗ: nút Quay lại của điện thoại chỉ đóng màn xem, không rời app */
function dongTep(){ if(history.state&&history.state.xemTep) history.back(); else $('#ky-man')?.remove(); }
function boXemPdf(){ if(XEM_PDF&&XEM_PDF.obs) XEM_PDF.obs.disconnect(); XEM_PDF=null; }
addEventListener('popstate',()=>{ const m=$('#ky-man'); if(m&&m.dataset.tep){ m.remove(); boXemPdf(); } });
async function moTepTai(id){ boXemPdf(); const m=document.createElement('div'); $('#ky-man')?.remove(); m.id='ky-man'; m.className='ky-man'; m.dataset.tep='1';
  if(typeof kiemXemTai==='function'&&!(await kiemXemTai(id))){ toast(BAO_KHONG_XEM); return; }   /* bản 134: tệp bảo mật – chỉ người được gán */
  const f=timMucTep(id)||{ten:'Tệp',loai:''}; const blob=await layTep(id);
  if(!blob){ toast('Tệp chỉ có trên máy đã gửi (bản mẫu lưu trong trình duyệt). Bản thật tải từ máy chủ.'); return; }
  const url=URL.createObjectURL(blob);
  m.innerHTML=`<div class="ky-dau"><div style="flex:1;min-width:0"><b class="mot-dong">${esc(f.ten)}</b><div>${coTepNen(blob.size)}</div></div>
      <button class="nut chinh nut-tai" onclick="moHopTai('${esc(id)}')">⬇ Tải về</button><button class="nut" onclick="dongTep()">✕</button></div><div class="ky-cuon" id="ky-cuon"></div>`;
  document.body.appendChild(m); dauManHinhTai(id,m);   /* bản 130: tải có ghi vết + tệp bảo mật chỉ xem */ if(!(history.state&&history.state.xemTep)) history.pushState({xemTep:1},''); const cuon=$('#ky-cuon');
  if(laAnh(f)){ cuon.innerHTML=`<img src="${url}" alt="" style="display:block;max-width:100%;margin:0 auto;box-shadow:0 2px 10px rgba(0,0,0,.15)">`; vuotDongAnhKho(m,cuon); }
  else if(laPdf(f)){ cuon.innerHTML='<div class="the" style="max-width:560px;margin:0 auto;text-align:center">⏳ Đang mở PDF…</div>';
    /* bản 282 (anh 16/12/2026 "ký rồi chọn tờ trình ký này ko lên"): mở PDF có lúc treo im ⇒ nền xám trống. Nay: hiện "Đang mở…",
       quá 20 giây hoặc lỗi ⇒ hiện bằng trình xem PDF của máy (tệp bảo mật thì không – chỉ báo lỗi) + nút 🔄 Thử lại. */
    let task=null; const hen=new Promise((_,tu)=>setTimeout(()=>tu(new Error('quá 20 giây chưa mở được')),20000));
    try{ const lib=await Promise.race([napPdfJs(),hen]); task=lib.getDocument({isEvalSupported:false, data:await blob.arrayBuffer()});
      const doc=await Promise.race([task.promise,hen]); if(!cuon.isConnected) return; cuon.innerHTML=''; xemPdfTai(doc,cuon,m); }
    catch(e){ try{ task&&task.destroy(); }catch(x){} if(cuon.isConnected) pdfLoiXemKho(cuon,m,url,id,e); } }
  else cuon.innerHTML=`<div class="the" style="max-width:560px;margin:0 auto;text-align:center"><div style="font-size:48px">${bieuTuongTep(f)}</div><b>${esc(f.ten)}</b><div style="margin-top:6px">Loại tệp này không xem trước được – bấm <b>⬇ Tải về</b> để mở bằng Word / Excel trên máy.</div></div>`;
  cuon.oncontextmenu=e=>{ if(m.querySelector('.dau-mh')) e.preventDefault(); }; }
/* bản 284 (phiên máy chủ kiểm 16/12/2026: tệp trên máy chủ tốt, pdf.js mở 260 ms ⇒ chỗ hỏng ở trình duyệt – bản lưu trên máy / bộ đọc PDF):
   🔄 Thử lại = bỏ bản tệp lưu trên máy rồi lấy lại từ máy chủ. Chỉ bỏ khi đang chạy máy chủ VÀ tệp đã lên máy chủ (không còn trong hàng chờ gửi),
   bản mẫu (dữ liệu chỉ ở trình duyệt) không bỏ – kẻo mất tệp. */
async function thuLaiTepKho(id){ try{ if(typeof DB!=='undefined'&&DB.bat&&DB.token&&typeof hangTepDB==='function'&&!hangTepDB().includes(id)&&typeof boTepMayTai==='function') await boTepMayTai(id); }catch(e){}
  moTepTai(id); }
function pdfLoiXemKho(cuon,m,url,id,e){ console.warn('moTepTai pdf',e); const baoMat=!!m.querySelector('.dau-mh');
  /* máy chủ có CSP default-src 'self' ⇒ không nhúng iframe blob được: mở trình xem PDF của máy ở cửa sổ riêng (tệp bảo mật thì không) */
  cuon.innerHTML=`<div class="the" style="max-width:560px;margin:0 auto">Trình xem trong app chưa mở được PDF này (${esc(e&&e.message||'lỗi')}).
    <div class="hang" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="nut chinh" onclick="thuLaiTepKho('${esc(id)}')">🔄 Thử lại</button>
    ${baoMat?'':`<button class="nut" onclick="window.open('${url}','_blank')">📄 Mở bằng trình xem PDF của máy</button>`}</div>
    <div class="ghi-chu" style="margin-top:8px">Vẫn không được thì bấm <b>⬇ Tải về</b> và báo quản trị tên văn bản.</div></div>`; }
/* bản 83: xem PDF trên điện thoại / iPad – vẽ trang khi cuộn tới (nhẹ máy, không sập Safari khi PDF nhiều trang), nét theo mật độ điểm ảnh,
   nút − / ＋ phóng to (cuộn ngang được), vẫn chụm 2 ngón phóng to như thường. */
let XEM_PDF=null;
async function xemPdfTai(doc, cuon, m){ const X=XEM_PDF={doc,cuon,z:1,obs:null};
  const tl=document.createElement('div'); tl.className='xem-zoom'; tl.innerHTML=`<button class="nut" onclick="zoomXem(-1)" aria-label="Thu nhỏ">−</button><b id="xem-z">100%</b><button class="nut" onclick="zoomXem(1)" aria-label="Phóng to">＋</button>`;
  m.appendChild(tl); cuon.classList.add('xem-pdf');
  const n=Math.min(doc.numPages,300); if(doc.numPages>300) toast('PDF dài – hiện 300 trang đầu');
  for(let i=1;i<=n;i++){ const p=await doc.getPage(i), vp1=p.getViewport({scale:1}); if(XEM_PDF!==X) return;
    const d=document.createElement('div'); d.className='ky-trang pdf'; d.dataset.i=i; d.style.aspectRatio=vp1.width+'/'+vp1.height; cuon.appendChild(d); }
  X.obs=new IntersectionObserver(es=>es.forEach(e=>{ const d=e.target; if(e.isIntersecting) veTrangXem(d); else { const cv=d.querySelector('canvas'); if(cv){ cv.width=cv.height=0; cv.remove(); } d.dataset.z=''; } }),{root:cuon, rootMargin:'900px 300px'});
  cuon.querySelectorAll('.ky-trang').forEach(d=>X.obs.observe(d)); }
async function veTrangXem(d){ const X=XEM_PDF; if(!X||!d.isConnected||d.dataset.z==String(X.z)||d.dataset.dang) return; d.dataset.dang='1';
  try{ const p=await X.doc.getPage(+d.dataset.i), vp1=p.getViewport({scale:1}), rong=Math.min(2400,(d.clientWidth||600)*Math.min(3,Math.max(1.5,window.devicePixelRatio||1))), vp=p.getViewport({scale:rong/vp1.width});
    const cv=document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height; await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    if(XEM_PDF!==X) return; d.querySelector('canvas')?.remove(); d.appendChild(cv); d.dataset.z=String(X.z); }
  catch(e){ console.warn('xemPdf',e); } finally{ delete d.dataset.dang; } }
function zoomXem(b){ const X=XEM_PDF; if(!X||!X.cuon.isConnected) return; const MUC=[1,1.5,2,3], i=Math.max(0,Math.min(MUC.length-1,MUC.indexOf(X.z)+b)); if(MUC[i]===X.z) return;
  const c=X.cuon, ty=c.scrollTop/(c.scrollHeight||1); X.z=MUC[i]; c.style.setProperty('--z',X.z); $('#xem-z').textContent=Math.round(X.z*100)+'%';
  c.scrollTop=ty*c.scrollHeight; X.obs.disconnect(); c.querySelectorAll('.ky-trang').forEach(d=>X.obs.observe(d)); }
function timMucTep(id){ const tim=ds=>(ds||[]).find(f=>f.kho===id);
  for(const m of S.msgs){ const x=tim(m.files); if(x) return x; }
  for(const t of (S.tasks||[])){ const x=tim(t.files)||(t.comments||[]).map(c=>tim(c.files)).find(Boolean); if(x) return x; }   /* bản 133: tệp của việc / bình luận việc */
  for(const c of S.cv){ const x=tim(c.files)||Object.values(c.xl||{}).map(v=>tim(v.phanHoi&&v.phanHoi.files)||tim(v.tepCho)).find(Boolean); if(x) return x; }
  if(typeof tepHoSo==='function') for(const d of [...(S.dntt||[]),...(S.ttr||[]),...(S.dx||[])]){ const x=tim(tepHoSo(d)); if(x) return x; }
  for(const t of (S.tb||[])){ const d=t.di; if(d&&d.k==='tep'&&d.id===id&&t.u===S.me) return {kho:id,ten:d.ten||'Tệp',loai:d.loai||''}; }   /* bản 153: tệp bảo mật được chia sẻ qua thông báo */
  for(const e of (S.lichHen||[])) for(const v of Object.values(e.taiLieu||{})){ const x=tim(v); if(x) return x; }   /* bản 61: tài liệu đọc trước của cuộc họp */
  for(const p of (S.tin||[])){ const x=tim(p.files)||tim(p.anh); if(x) return x; }   /* bản 164 (anh 11/12/2026): tệp bảng tin – thiếu thì mở ra tên "Tệp", không biết là PDF nên không có bản dấu chìm */
  return timTepSau(S,id,0); }
function timTepSau(v,id,sau){ if(sau>7||!v||typeof v!=='object') return null;   /* dự phòng: tệp nằm ở chỗ khác chưa liệt kê */
  if(!Array.isArray(v)&&v.kho===id&&v.ten) return v;
  for(const x of Array.isArray(v)?v:Object.values(v)){ const r=timTepSau(x,id,sau+1); if(r) return r; } return null; }
