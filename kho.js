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
function ganTep(f){ const id=uid('f'); catTep(id,f); return {ten:f.name, co:f.size, loai:f.type||'', url:null, kho:id}; }
const laPdf = f => /pdf$/i.test(f.loai||'')||/\.pdf$/i.test(f.ten||'');
const laAnh = f => /^image\//.test(f.loai||'');
function nhanTep(f){ return f.kho?`moTep('${f.kho}')`:(urlAnToan(f.url)?`xemTep('${urlAnToan(f.url)}')`:`toast('Tệp mẫu (giả) không có nội dung – gửi thử một tệp thật để xem và tải về')`); }

/* Bấm tệp → mở ở TAB MỚI (xem.html đọc tệp từ kho cùng máy), tab app giữ nguyên nội dung đang làm.
   Trình duyệt chặn mở tab (VD trong khung claude.ai) → xem ngay trên màn hiện tại như cũ. */
const laAppCai = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
function moTep(id){ const f=timMucTep(id)||{ten:'Tệp',loai:''};
  /* app đã cài ra màn hình chính (iPhone) mở tab mới sẽ sang Safari – không đọc được kho của app → xem tại chỗ */
  let w=null; if(!laAppCai()) try{ w=window.open('xem.html#'+new URLSearchParams({id, ten:f.ten||'Tệp', loai:f.loai||''}),'_blank'); }catch(e){}
  if(!w) moTepTai(id); }
/* xem tại chỗ: nút Quay lại của điện thoại chỉ đóng màn xem, không rời app */
function dongTep(){ if(history.state&&history.state.xemTep) history.back(); else $('#ky-man')?.remove(); }
addEventListener('popstate',()=>{ const m=$('#ky-man'); if(m&&m.dataset.tep) m.remove(); });
async function moTepTai(id){ const m=document.createElement('div'); $('#ky-man')?.remove(); m.id='ky-man'; m.className='ky-man'; m.dataset.tep='1';
  const f=timMucTep(id)||{ten:'Tệp',loai:''}; const blob=await layTep(id);
  if(!blob){ toast('Tệp chỉ có trên máy đã gửi (bản mẫu lưu trong trình duyệt). Bản thật tải từ máy chủ.'); return; }
  const url=URL.createObjectURL(blob);
  m.innerHTML=`<div class="ky-dau"><div style="flex:1;min-width:0"><b class="mot-dong">${esc(f.ten)}</b><div>${coTep(blob.size)}</div></div>
      <a class="nut chinh" href="${url}" download="${esc(f.ten)}" target="_blank" rel="noopener">⬇ Tải về</a><button class="nut" onclick="dongTep()">✕</button></div><div class="ky-cuon" id="ky-cuon"></div>`;
  document.body.appendChild(m); if(!(history.state&&history.state.xemTep)) history.pushState({xemTep:1},''); const cuon=$('#ky-cuon');
  if(laAnh(f)) cuon.innerHTML=`<img src="${url}" alt="" style="display:block;max-width:100%;margin:0 auto;box-shadow:0 2px 10px rgba(0,0,0,.15)">`;
  else if(laPdf(f)){ try{ const lib=await napPdfJs(), doc=await lib.getDocument({isEvalSupported:false, data:await blob.arrayBuffer()}).promise;
      for(let i=1;i<=doc.numPages&&i<=60;i++){ const p=await doc.getPage(i), vp1=p.getViewport({scale:1}); const d=document.createElement('div'); d.className='ky-trang pdf'; d.style.aspectRatio=vp1.width+'/'+vp1.height;
        const cv=document.createElement('canvas'); d.appendChild(cv); cuon.appendChild(d); const vp=p.getViewport({scale:(d.clientWidth||600)/vp1.width*1.5}); cv.width=vp.width; cv.height=vp.height; await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise; } }
    catch(e){ cuon.innerHTML=`<div class="the">Không hiển thị được PDF (${esc(e.message)}). Bấm <b>⬇ Tải về</b> để mở bằng phần mềm trên máy.</div>`; } }
  else cuon.innerHTML=`<div class="the" style="max-width:560px;margin:0 auto;text-align:center"><div style="font-size:48px">${bieuTuongTep(f)}</div><b>${esc(f.ten)}</b><div style="margin-top:6px">Loại tệp này không xem trước được – bấm <b>⬇ Tải về</b> để mở bằng Word / Excel trên máy.</div></div>`; }
function timMucTep(id){ const tim=ds=>(ds||[]).find(f=>f.kho===id);
  for(const m of S.msgs){ const x=tim(m.files); if(x) return x; }
  for(const c of S.cv){ const x=tim(c.files)||Object.values(c.xl||{}).map(v=>tim(v.phanHoi&&v.phanHoi.files)||tim(v.tepCho)).find(Boolean); if(x) return x; }
  if(typeof tepHoSo==='function') for(const d of [...(S.dntt||[]),...(S.ttr||[])]){ const x=tim(tepHoSo(d)); if(x) return x; }
  return null; }
