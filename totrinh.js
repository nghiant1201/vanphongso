/* ===== TỜ TRÌNH TỪ ĐƠN VỊ THÀNH VIÊN (bản 37, anh chốt 05/12/2026) =====
   Đơn vị soạn → lãnh đạo đơn vị ký (cấp số n/TTr-<đơn vị>) → tự vào sổ đến Tổng công ty
   → văn thư Công ty chuyển: chọn lãnh đạo phê duyệt (mặc định Phó TGĐ phụ trách ngành) + phòng tham mưu cho ý kiến (có hạn)
   → trưởng phòng tham mưu cho ý kiến (Đồng ý / Có điều kiện / Không đồng ý + tệp)
   → lãnh đạo: Duyệt (ký) · Không duyệt · Yêu cầu bổ sung (đơn vị bổ sung rồi quay lại chờ phê duyệt)
   → duyệt xong: Soạn quyết định (công văn nội bộ loại QĐ, gắn ttrId) gửi lại đơn vị. */
const TT_TR = {nhap:'Nháp', choky:'Chờ lãnh đạo đơn vị ký', tralai:'Bị trả lại', dagui:'Chờ văn thư Công ty chuyển', thamdinh:'Đang lấy ý kiến tham mưu',
  chopheduyet:'Chờ phê duyệt', bosung:'Yêu cầu bổ sung', duyet:'Đã phê duyệt', khongduyet:'Không phê duyệt'};
const KQ_YK = {dy:['✅','Đồng ý','xanh'], dk:['⚠️','Đồng ý có điều kiện','lam'], kdy:['⛔','Không đồng ý','do']};
const TR = id => (S.ttr||[]).find(d=>d.id===id);
const laVTCty = (u=S.me) => laVTSo(u,'PT');
const phongThamMuu = () => con('CQ').filter(o=>o.head&&U(o.head));
const thieuYK = d => (d.yKien||[]).filter(y=>!y.y);
/* phòng thuộc Cơ quan Công ty cũng trình được (bản 37.1): trưởng phòng ký, số n/TTr-<phòng> */
const tenTr = d => d.dv==='PT'?tenNgan(O(d.org)):O(d.dv).name;
const kyTTrDS = (dv,org) => dv==='PT' ? [...new Set([O(org)&&O(org).head].filter(Boolean))].map(U).filter(Boolean) : lanhDaoSo(dv);

function thayTTr(d,u=S.me){ const nd=U(u);
  if(d.status==='nhap') return d.nguoiTao===u;
  if(laQuanTri(nd)||[d.nguoiTao,d.nguoiKy,d.nguoiDuyet].includes(u)) return true;
  if(phamVi(u).includes(d.org)) return true;
  if(d.status!=='choky'&&d.status!=='tralai'&&(laVTCty(u)||laBGDCty(u))) return true;
  return (d.yKien||[]).some(y=>O(y.org)&&O(y.org).head===u); }

function viecTTr(u=S.me){ const r=[];
  (S.ttr||[]).forEach(d=>{
    if(d.status==='choky'&&d.nguoiKy===u) r.push({d,ten:'Chờ bạn ký tờ trình'});
    if(d.status==='tralai'&&d.nguoiTao===u) r.push({d,ten:'Bị trả lại – sửa và trình lại'});
    if(d.status==='dagui'&&laVTCty(u)) r.push({d,ten:'Chờ chuyển xử lý'});
    if(d.status==='thamdinh') (d.yKien||[]).forEach(y=>{ if(!y.y&&O(y.org).head===u) r.push({d,ten:'Cho ý kiến tham mưu'}); });
    if(d.status==='chopheduyet'&&d.nguoiDuyet===u) r.push({d,ten:'Chờ bạn phê duyệt'});
    if(d.status==='bosung'&&(d.nguoiTao===u||d.nguoiKy===u)) r.push({d,ten:'Bổ sung hồ sơ'}); });
  return r; }

function nhanTTr(d){ const c={nhap:'den',tralai:'do',khongduyet:'do',bosung:'do',duyet:'xanh'}[d.status]||'lam';
  let t=TT_TR[d.status];
  if(d.status==='choky') t='Chờ ký: '+U(d.nguoiKy).name;
  if(d.status==='thamdinh'){ const n=d.yKien.length, x=n-thieuYK(d).length; t=`Lấy ý kiến ${x}/${n}`+(d.hanYK?` – hạn ${ngayVN(d.hanYK)}`:''); if(d.hanYK&&d.hanYK<homNay()) return `<span class="nhan do">${esc(t)} (quá hạn)</span>`; }
  if(d.status==='chopheduyet') t='Chờ phê duyệt: '+U(d.nguoiDuyet).name;
  return `<span class="nhan ${c}">${esc(t)}</span>`; }
function dongTTr(d){ return `<div class="dong-viec" onclick="moTTr('${d.id}')"><span class="cv-ic">📑</span>
  <div class="ten"><div class="t">${esc(d.trich)}</div><div class="phu"><b>${d.so?esc(d.so):'Chưa có số'}</b>${d.soDen?` · Đến số ${d.soDen}`:''} · ${esc(tenTr(d))} ${nhanTTr(d)}</div></div>
  ${d.kinhPhi?`<div class="tt-tien">${tien(d.kinhPhi)}</div>`:''}</div>`; }

/* ---------- TRANG ---------- */
function trangToTrinh(){
  if(UI.trSoAi!==S.me){ UI.trSoAi=S.me; UI.trSo=soToi(); UI.trLoc=null; } const coChon=xemMoiSo(); if(!coChon) UI.trSo=soToi(); const so=UI.trSo, laCty=so==='PT';
  const vc=viecTTr(), cho=new Set(vc.map(x=>x.d.id));
  const tat=(S.ttr||[]).filter(d=>(laCty?d.status!=='nhap'&&!['choky','tralai'].includes(d.status)||d.dv==='PT':d.dv===so)&&thayTTr(d));
  if(!UI.trLoc) UI.trLoc=tat.some(d=>cho.has(d.id))?'cho':'tatca';
  const LOC={cho:['Cần tôi xử lý',d=>cho.has(d.id)], dangxl:['Đang xử lý',d=>['choky','dagui','thamdinh','chopheduyet','bosung'].includes(d.status)],
    chopd:['Chờ phê duyệt',d=>d.status==='chopheduyet'], duyet:['Đã duyệt',d=>d.status==='duyet'], khong:['Không duyệt',d=>d.status==='khongduyet'],
    nhap:['Nháp / trả lại',d=>['nhap','tralai'].includes(d.status)], tatca:['Tất cả',d=>d.status!=='nhap']};
  const ds=tat.filter(LOC[UI.trLoc][1]).filter(d=>khopTim([d.trich,d.so,d.soDen,tenTr(d),U(d.nguoiTao).name].join(' '),UI.trTim||'')).sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||''));
  const n=f=>tat.filter(f).length;
  return `<div class="hang" style="margin-bottom:10px;flex-wrap:wrap;gap:10px">
      ${coChon?`<select class="o-nhap" style="max-width:420px" onchange="UI.trSo=this.value;UI.trLoc=null;ve()">${dsSo().map(o=>`<option value="${o.id}" ${o.id===so?'selected':''}>📒 ${o.id==='PT'?'Tờ trình đến Tổng công ty':'Tờ trình của '+esc(o.name)}</option>`).join('')}</select>`
        :`<span>📒 ${laCty?'Tờ trình đến <b>Tổng công ty</b>':'Tờ trình của <b>'+esc(O(so).name)+'</b>'}</span>`}
      <button class="nut chinh to" style="margin-left:auto" onclick="moLapTTr()">＋ Soạn tờ trình</button></div>
    <div class="luoi luoi-4" style="margin-bottom:12px">
      <div class="the o-so tim" onclick="UI.trLoc='cho';ve()"><span class="ten">Chờ tôi xử lý</span><span class="so-lon">${n(d=>cho.has(d.id))}</span><span class="mo-ta">Ký · chuyển · ý kiến · duyệt</span></div>
      <div class="the o-so xanh" onclick="UI.trLoc='dangxl';ve()"><span class="ten">Đang xử lý</span><span class="so-lon">${n(LOC.dangxl[1])}</span><span class="mo-ta">${n(d=>d.status==='thamdinh')} đang lấy ý kiến</span></div>
      <div class="the o-so cam" onclick="UI.trLoc='chopd';ve()"><span class="ten">Chờ phê duyệt</span><span class="so-lon">${n(LOC.chopd[1])}</span><span class="mo-ta">Đủ ý kiến tham mưu</span></div>
      <div class="the o-so xanh" onclick="UI.trLoc='duyet';ve()"><span class="ten">Đã phê duyệt</span><span class="so-lon">${n(LOC.duyet[1])}</span><span class="mo-ta">${n(LOC.khong[1])} không duyệt</span></div></div>
    <div class="luong-cv">${['Đơn vị soạn','Lãnh đạo đơn vị ký','Văn thư Công ty vào sổ, chuyển','Phòng tham mưu cho ý kiến','Lãnh đạo Công ty phê duyệt','Quyết định gửi đơn vị'].map(t=>`<span>${t}</span>`).join('<b>›</b>')}</div>
    <div class="hang hang-loc" style="margin:10px 0 6px">${Object.entries(LOC).filter(([k])=>k!=='nhap'||n(LOC.nhap[1])).map(([k,[t,f]])=>`<button class="nut nho ${UI.trLoc===k?'chinh':''}" onclick="UI.trLoc='${k}';ve()">${t} (${n(f)})</button>`).join('')}
      <input placeholder="Tìm trích yếu, số, đơn vị…" value="${esc(UI.trTim||'')}" data-tim oninput="UI.trTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" style="border:1px solid var(--vien);border-radius:6px;padding:6px 8px;margin-left:auto;min-width:0;flex:1 1 180px;max-width:320px"></div>
    <div>${ds.map(dongTTr).join('')||`<div class="the">${UI.trLoc==='cho'?'Không có tờ trình nào chờ bạn. <a onclick="UI.trLoc=\'tatca\';ve()">Xem tất cả →</a>':'Không có tờ trình nào. Bấm <b>＋ Soạn tờ trình</b> để lập tờ trình mới.'}</div>`}</div>`; }

/* ---------- CHI TIẾT ---------- */
function ghiTTr(d,t){ d.log.push({u:S.me,t,at:bayGio()}); d.capNhat=bayGio(); }
function lamMoiTTr(id){ luu(); ve(); if(TR(id)) moTTr(id); }
function moTTr(id){ const d=TR(id); if(!d) return; docTBTheo(x=>x.k==='tr'&&x.id===id);
  const f=d.files||{}, r=(k,v)=>v?`<div>${k}</div><div><b>${v}</b></div>`:'', qd=(S.cv||[]).filter(c=>c.ttrId===id&&c.status!=='nhap');
  moNgan(`<div class="dau"><div style="flex:1;min-width:0"><div class="hang" style="gap:6px"><b>📑 Tờ trình · ${d.so?esc(d.so):'chưa có số'}</b>${nhanTTr(d)}</div>
      <h2 style="margin:6px 0 0;font-size:17px">${esc(d.trich)}</h2>${d.kinhPhi?`<div class="tt-tien lon">${tien(d.kinhPhi)}</div>`:''}</div><button class="nut" onclick="dongNgan()">✕</button></div>
    <div class="than">${hanhDongTTr(d)}
      <div class="cv-tt">${r('Đơn vị trình',esc(tenTr(d)))}${r('Người soạn',esc(U(d.nguoiTao).name)+' – '+esc(tenNgan(O(d.org))))}${r('Lãnh đạo ký',d.kyDV?esc(U(d.nguoiKy).name)+' – '+gioVN(d.kyDV.at):esc(U(d.nguoiKy).name))}
        ${r('Số đến Công ty',d.soDen?d.soDen+' – '+gioVN(d.denLuc):'')}${r('Mức độ',d.khan==='khan'?'<span class="chu-do">KHẨN</span>':'')}${r('Lãnh đạo phê duyệt',d.nguoiDuyet?esc(U(d.nguoiDuyet).name+' – '+U(d.nguoiDuyet).title):'')}
        ${r('Hạn ý kiến tham mưu',d.hanYK?ngayVN(d.hanYK):'')}${qd.length?r('Quyết định',qd.map(c=>`<a onclick="dongNgan();location.hash='#congvan';setTimeout(()=>moCV('${c.id}'),60)">${c.so?esc(c.so):'đang ký'}</a>`).join(', ')):''}</div>
      ${d.noiDung?`<h3 style="margin-top:12px">Tóm tắt nội dung</h3><div class="tr-nd">${esc(d.noiDung)}</div>`:''}
      ${d.pheDuyet?`<div class="kiem ${d.pheDuyet.kq==='duyet'?'xanh':'do'}">${d.pheDuyet.kq==='duyet'?'✅ Đã phê duyệt':'⛔ Không phê duyệt'} – ${esc(U(d.pheDuyet.u).name)}, ${gioVN(d.pheDuyet.at)}${d.pheDuyet.nd?`<div style="font-weight:400">“${esc(d.pheDuyet.nd)}”</div>`:''}</div>`:''}
      ${d.boSung&&d.status==='bosung'?`<div class="kiem do">Yêu cầu bổ sung (${esc(U(d.boSung.u).name)}): ${esc(d.boSung.ly)}</div>`:''}
      ${(d.yKien||[]).length?`<h3 style="margin-top:14px">Ý kiến tham mưu</h3>${d.yKien.map(yKienHtml).join('')}`:''}
      <div class="hang" style="margin-top:10px"><button class="nut" onclick="xemPhieu(phieuTTr(TR('${d.id}')))">👁 Xem tờ trình</button>${d.tepKy?`<button class="nut" onclick="moTep('${d.tepKy.kho}')">📄 Bản PDF đã ký mới nhất</button>`:''}</div>
      <h3 style="margin-top:14px">File tờ trình</h3>${(f.toTrinh||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      ${(f.daKy||[]).length?`<h3 style="margin-top:14px">Bản đã ký (${f.daKy.length})</h3>${f.daKy.map(tepHtml).join('')}`:''}
      <h3 style="margin-top:14px">Hồ sơ kèm</h3>${(f.kem||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      <h3 style="margin-top:14px">Nhật ký</h3><div class="nhat-ky-cv">${d.log.map(l=>`<div>${gioVN(l.at)} · <b>${esc(U(l.u).name)}</b>: ${esc(l.t)}</div>`).join('')}</div></div>`); }
function yKienHtml(y){ const o=O(y.org), k=y.y&&KQ_YK[y.y.kq];
  return `<div class="tr-yk ${y.y?'':'cho'}"><div class="hang" style="gap:6px"><b>${esc(o.name)}</b> – ${esc(U(o.head).name)} ${k?`<span class="nhan ${k[2]}">${k[0]} ${k[1]}</span>`:'<span class="nhan lam">Chưa cho ý kiến</span>'}</div>
    ${y.y?`<div>${esc(y.y.nd||'')}</div><div style="font-size:13px">${gioVN(y.y.at)}${y.y.u!==o.head?' · '+esc(U(y.y.u).name):''}</div>${(y.y.files||[]).map(tepHtml).join('')}`:''}</div>`; }
function phieuTTr(d, kyO){ const dv=O(d.dv), ng=d.kyDV?new Date(d.kyDV.at):new Date(), ld=U(d.nguoiKy), pd=d.pheDuyet, f=d.files||{};
  const nd=String(d.noiDung||'').split(/\n+/).filter(Boolean).slice(0,8);
  return `<div class="vb"><div class="vb-dau"><div class="vb-trai"><div>CÔNG TY CỔ PHẦN PHÚ TÀI</div><b>${esc(tenTr(d))}</b><div class="vb-so">Số: ${d.so?esc(d.so):'…… (cấp khi ký)'}</div></div>
    <div class="vb-phai"><b>CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><div><u>Độc lập – Tự do – Hạnh phúc</u></div><i>Bình Định, ngày ${ng.getDate()} tháng ${ng.getMonth()+1} năm ${ng.getFullYear()}</i></div></div>
    <div class="vb-ten"><b>TỜ TRÌNH</b><div>${esc(d.trich)}</div></div>
    <div class="vb-tt"><div style="text-align:center">Kính gửi: <b>Tổng giám đốc Công ty Cổ phần Phú Tài</b></div>
      ${nd.map(x=>`<div>${esc(x)}</div>`).join('')}${d.kinhPhi?`<div>Kinh phí đề xuất: <b>${tien(d.kinhPhi)}</b></div>`:''}
      <div>Hồ sơ kèm: ${(f.toTrinh||[]).length} file tờ trình · ${(f.kem||[]).length} tài liệu.</div>
      <div>Kính trình Tổng giám đốc xem xét, phê duyệt.</div></div>
    <div class="vb-ky-luoi hai">${oKyHtml(ld.title||'Lãnh đạo đơn vị', d.nguoiKy, d.kyDV, kyO==='dv')}
      ${d.nguoiDuyet||kyO==='duyet'?oKyHtml('Ý kiến phê duyệt – '+(U(d.nguoiDuyet).title||''), d.nguoiDuyet, pd&&pd.kq==='duyet'?{at:pd.at,anh:pd.anh,yk:pd.nd}:null, kyO==='duyet'):''}</div></div>`; }

/* hộp "Việc của bạn" */
function hanhDongTTr(d){ const h=[], me=S.me;
  if(d.status==='nhap'&&d.nguoiTao===me) h.push(`<div>Bản nháp – chưa trình.</div><div class="hang"><button class="nut to" onclick="dongNgan();moLapTTr('${d.id}')">✏️ Sửa</button><button class="nut chinh to" onclick="trinhTTr('${d.id}')">${d.nguoiKy===me?'✍️ Ký & gửi Tổng công ty':'📨 Trình '+esc(U(d.nguoiKy).name)+' ký'}</button><button class="nut to" onclick="xoaTTr('${d.id}')">Xoá nháp</button></div>`);
  if(d.status==='tralai'&&d.nguoiTao===me) h.push(`<div class="kiem do">↩ <b>${esc(U(d.traLai.u).name)}</b> trả lại: ${esc(d.traLai.ly)}</div><button class="nut chinh to" onclick="dongNgan();moLapTTr('${d.id}')">✏️ Sửa & trình lại</button>`);
  if(d.status==='choky'&&d.nguoiKy===me) h.push(`<div><b>${esc(U(d.nguoiTao).name)}</b> trình bạn ký tờ trình gửi Tổng công ty.</div><div class="hang"><button class="nut chinh to" onclick="kyTTr('${d.id}')">✍️ Ký & gửi Tổng công ty</button><button class="nut to" onclick="traLaiTTr('${d.id}')">↩ Trả lại</button></div>`);
  if(d.status==='dagui'&&(laVTCty()||laQuanTri(toi()))) h.push(`<div>Tờ trình đã vào sổ đến số <b>${d.soDen}</b>. Chuyển lãnh đạo phê duyệt và phòng tham mưu cho ý kiến.</div><button class="nut chinh to" onclick="moChuyenTTr('${d.id}')">📨 Chuyển xử lý</button>`);
  if(d.status==='thamdinh'){ const y=d.yKien.find(x=>!x.y&&O(x.org).head===me);
    if(y) h.push(`<div>Văn thư chuyển <b>${esc(O(y.org).name)}</b> cho ý kiến tham mưu${d.hanYK?`, hạn <b>${ngayVN(d.hanYK)}</b>`:''}.</div><button class="nut chinh to" onclick="moYKien('${d.id}','${y.org}')">💬 Cho ý kiến</button>`);
    if(laVTCty()||d.nguoiDuyet===me) h.push(`<div>Còn chờ ý kiến: <b>${thieuYK(d).map(x=>esc(O(x.org).name)).join(', ')}</b>.</div><div class="hang"><button class="nut to" onclick="nhacYK('${d.id}')">🔔 Nhắc</button>${d.nguoiDuyet===me?`<button class="nut to" onclick="boQuaYK('${d.id}')">⏭ Không chờ, phê duyệt luôn</button>`:''}</div>`); }
  if(d.status==='chopheduyet'&&d.nguoiDuyet===me){ const kdy=(d.yKien||[]).filter(y=>y.y&&y.y.kq==='kdy').length;
    h.push(`<div>Tờ trình chờ bạn phê duyệt.${kdy?` <b class="chu-do">${kdy} phòng tham mưu không đồng ý.</b>`:''}</div>
      <textarea id="tr-yk" class="o-lon" rows="2" placeholder="Ý kiến phê duyệt / lý do (bắt buộc khi không duyệt hoặc yêu cầu bổ sung)"></textarea>
      <div class="hang"><button class="nut chinh to" onclick="duyetTTr('${d.id}')">✍️ Duyệt & ký</button><button class="nut to" onclick="boSungTTr('${d.id}')">📎 Yêu cầu bổ sung</button><button class="nut to" onclick="khongDuyetTTr('${d.id}')">⛔ Không duyệt</button></div>`); }
  if(d.status==='bosung'&&(d.nguoiTao===me||d.nguoiKy===me)) h.push(`<div class="kiem do">${esc(U(d.boSung.u).name)} yêu cầu bổ sung: ${esc(d.boSung.ly)}</div>
    <textarea id="tr-gt" class="o-lon" rows="2" placeholder="Giải trình / nội dung bổ sung"></textarea><div class="hang"><label class="nut to">📎 Tải tài liệu bổ sung<input type="file" multiple class="an" onchange="themTepTTr('${d.id}',this.files)"></label><button class="nut chinh to" onclick="guiBoSungTTr('${d.id}')">📤 Gửi bổ sung</button></div>`);
  if(d.status==='duyet'&&soToi()==='PT'&&(d.nguoiDuyet===me||laVTCty()||laBGDCty(me))&&!(S.cv||[]).some(c=>c.ttrId===d.id)) h.push(`<div>Tờ trình đã phê duyệt. Ban hành quyết định gửi <b>${esc(tenTr(d))}</b>.</div><button class="nut chinh to" onclick="soanQDTTr('${d.id}')">📝 Soạn quyết định</button>`);
  if(['dagui','thamdinh','chopheduyet'].includes(d.status)&&(d.nguoiTao===me||d.nguoiKy===me)) h.push(`<div>Đang ở bước: <b>${esc(TT_TR[d.status])}</b>.</div><label class="nut to">📎 Bổ sung tài liệu<input type="file" multiple class="an" onchange="themTepTTr('${d.id}',this.files)"></label>`);
  return h.length?`<div class="cv-viec"><h3>Việc của bạn</h3>${h.join('<div class="cach"></div>')}</div>`:''; }

/* ---------- THAO TÁC ---------- */
function trinhTTr(id){ const d=TR(id); if(!(d.files.toTrinh||[]).length){ toast('Cần tải file tờ trình'); return; }
  if(d.nguoiKy===S.me){ kyTTr(id); return; }
  d.status='choky'; d.traLai=null; ghiTTr(d,'Trình '+U(d.nguoiKy).name+' ký'); baoTin([d.nguoiKy],'tr',`${U(S.me).name} trình bạn ký tờ trình: ${d.trich}`,{k:'tr',id}); lamMoiTTr(id); toast('Đã trình ký'); }
function kyTTr(id){ const d=TR(id), p=d.tepKy||pdfDau(d.files.toTrinh);
  moKyChung({key:'tr:'+id, vb:{trich:d.trich}, mau:()=>phieuTTr(d,'dv'), nut:'Ký & gửi Tổng công ty', pdfKho:p&&p.kho, pdfTen:p&&p.ten, xong:dat=>{
    d.kyDV={u:S.me,at:dat.at,anh:dat.anh}; if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); }
    if(!d.so) d.so=`${soMoi(d.dv,'ttr')}/TTr-${d.dv==='PT'?String(d.org||'PT').replace(/^CQ-/,''):d.dv}`; d.soDen=soMoi('PT','den'); d.denLuc=bayGio(); d.status='dagui';
    ghiTTr(d,`Ký tờ trình số ${d.so}`+(dat.tep?' (trên '+dat.tep.ten+')':'')+` – tự vào sổ đến Tổng công ty số ${d.soDen}`);
    const vt=S.users.filter(u=>u.trangThai!=='khoa'&&laVTCty(u.id)).map(u=>u.id); baoTin(vt.length?vt:['u1'],'tr',`Tờ trình đến số ${d.soDen} từ ${tenTr(d)}: ${d.trich}`,{k:'tr',id});
    if(d.nguoiTao!==S.me) baoTin([d.nguoiTao],'tr',`${U(S.me).name} đã ký, gửi tờ trình ${d.so} lên Tổng công ty`,{k:'tr',id});
    UI.trSo=d.dv; UI.trLoc='tatca'; luu(); if(location.hash!=='#totrinh'){ location.hash='#totrinh'; setTimeout(()=>moTTr(id),60); } else lamMoiTTr(id); toast('Đã gửi Tổng công ty – đến số '+d.soDen); }}); }
function traLaiTTr(id){ hoiLyDo('Lý do trả lại tờ trình?', ly=>{ const d=TR(id); d.status='tralai'; d.traLai={u:S.me,ly,at:bayGio()};
  baoTin([d.nguoiTao],'tr',`${U(S.me).name} trả lại tờ trình: ${ly}`,{k:'tr',id}); ghiTTr(d,'Trả lại: '+ly); lamMoiTTr(id); }); }
function xoaTTr(id){ hoi('Xoá bản nháp này?',()=>{ S.ttr=S.ttr.filter(d=>d.id!==id); luu(); dongNgan(); ve(); }); }

/* văn thư Công ty chuyển xử lý */
let CT={};
function moChuyenTTr(id){ const d=TR(id), ld=lanhDaoSo('PT'), mac=banTGD(d.dv);
  CT={id, duyet:ld.some(u=>u.id===mac)?mac:(ld[0]||{}).id, phong:[], han:ngayCong(homNay(),3)}; veChuyenTTr(); }
function veChuyenTTr(){ const d=TR(CT.id), chip=(n,l)=>{ const v=ngayCong(homNay(),n); return `<button class="nut ${CT.han===v?'chinh':''}" onclick="CT.han='${v}';veChuyenTTr()">${l}</button>`; };
  hopNho(`<div class="hoi-noi"><b>Chuyển xử lý tờ trình đến số ${d.soDen}</b><div>${esc(tenTr(d))} – ${esc(d.trich)}</div></div>
    <label class="nhan-o">Lãnh đạo phê duyệt</label><select class="o-nhap" onchange="CT.duyet=this.value">${lanhDaoSo('PT').map(u=>`<option value="${u.id}" ${CT.duyet===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
    <label class="nhan-o">Phòng tham mưu cho ý kiến (bỏ trống = trình thẳng lãnh đạo)</label>
    <div class="tk-vai-chon">${phongThamMuu().filter(o=>o.id!==d.org).map(o=>`<label><input type="checkbox" ${CT.phong.includes(o.id)?'checked':''} onchange="CT.phong=this.checked?CT.phong.concat(['${o.id}']):CT.phong.filter(x=>x!=='${o.id}')"> <b>${esc(o.name)}</b> – ${esc(U(o.head).name)}</label>`).join('')}</div>
    <label class="nhan-o">Hạn cho ý kiến</label><div class="hang">${chip(1,'1 ngày')}${chip(3,'3 ngày')}${chip(5,'5 ngày')}<input type="date" class="o-nhap" style="max-width:170px" value="${CT.han}" onchange="CT.han=this.value"></div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongChuyenTTr()">📨 Chuyển</button></div>`); }
function xongChuyenTTr(){ const d=TR(CT.id); if(!CT.duyet){ toast('Chọn lãnh đạo phê duyệt'); return; } dongHopNho();
  d.nguoiDuyet=CT.duyet; d.vt=S.me; d.yKien=CT.phong.map(org=>({org,y:null})); d.hanYK=d.yKien.length?CT.han:null;
  if(d.yKien.length){ d.status='thamdinh'; baoTin(d.yKien.map(y=>O(y.org).head),'tr',`Cho ý kiến tham mưu tờ trình ${d.so} của ${tenTr(d)} trước ${ngayVN(d.hanYK)}: ${d.trich}`,{k:'tr',id:d.id});
    baoTin([d.nguoiDuyet],'tr',`Tờ trình ${d.so} (${tenTr(d)}) đang lấy ý kiến ${d.yKien.length} phòng, sau đó trình bạn phê duyệt`,{k:'tr',id:d.id}); }
  else { d.status='chopheduyet'; baoTin([d.nguoiDuyet],'tr',`Tờ trình ${d.so} của ${tenTr(d)} chờ bạn phê duyệt: ${d.trich}`,{k:'tr',id:d.id}); }
  ghiTTr(d,`Chuyển ${U(d.nguoiDuyet).name} phê duyệt`+(d.yKien.length?`; lấy ý kiến ${d.yKien.map(y=>O(y.org).name).join(', ')} – hạn ${ngayVN(d.hanYK)}`:'')); lamMoiTTr(d.id); toast('Đã chuyển'); }

/* ý kiến tham mưu */
let YK={};
function moYKien(id,org){ YK={id,org,kq:'dy',files:[]}; veYKien(); }
function veYKien(){ const nd=$('#yk-nd')?.value||'';
  hopNho(`<div class="hoi-noi"><b>Ý kiến tham mưu – ${esc(O(YK.org).name)}</b><div>${esc(TR(YK.id).trich)}</div></div>
    <div class="hang">${Object.entries(KQ_YK).map(([k,[ic,t]])=>`<button class="nut ${YK.kq===k?'chinh':''}" onclick="YK.nd=$('#yk-nd').value;YK.kq='${k}';veYKien()">${ic} ${t}</button>`).join('')}</div>
    <label class="nhan-o">Nội dung ý kiến ${YK.kq==='dy'?'(không bắt buộc)':'(bắt buộc)'}</label><textarea id="yk-nd" class="o-lon" rows="3">${esc(YK.nd||nd)}</textarea>
    <div class="hang">${YK.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="YK.nd=$('#yk-nd').value;YK.files.splice(${i},1);veYKien()">✕</a></span>`).join('')}<label class="nut">📎 Đính kèm<input type="file" multiple class="an" onchange="YK.nd=$('#yk-nd').value;YK.files=YK.files.concat([...this.files].map(ganTep));veYKien()"></label></div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="guiYKien()">📤 Gửi ý kiến</button></div>`); }
function guiYKien(){ const nd=$('#yk-nd').value.trim().slice(0,1000); if(YK.kq!=='dy'&&!nd){ toast('Nhập nội dung ý kiến'); return; }
  const d=TR(YK.id), y=d.yKien.find(x=>x.org===YK.org); dongHopNho(); y.y={kq:YK.kq,nd,files:YK.files,u:S.me,at:bayGio()};
  ghiTTr(d,`${O(YK.org).name}: ${KQ_YK[YK.kq][1]}${nd?' – '+nd:''}`);
  if(!thieuYK(d).length){ d.status='chopheduyet'; baoTin([d.nguoiDuyet],'tr',`Tờ trình ${d.so} của ${tenTr(d)} đã đủ ý kiến tham mưu – chờ bạn phê duyệt`,{k:'tr',id:d.id}); }
  lamMoiTTr(d.id); toast('Đã gửi ý kiến'); }
function nhacYK(id){ const d=TR(id); baoTin(thieuYK(d).map(y=>O(y.org).head),'tr',`${U(S.me).name} nhắc cho ý kiến tờ trình ${d.so}${d.hanYK?' – hạn '+ngayVN(d.hanYK):''}`,{k:'tr',id}); ghiTTr(d,'Nhắc cho ý kiến'); lamMoiTTr(id); toast('Đã nhắc'); }
function boQuaYK(id){ hoi('Phê duyệt luôn, không chờ các phòng còn lại?',()=>{ const d=TR(id); d.status='chopheduyet'; ghiTTr(d,'Không chờ ý kiến: '+thieuYK(d).map(y=>O(y.org).name).join(', ')); lamMoiTTr(id); }); }

/* phê duyệt */
function duyetTTr(id){ const d=TR(id), nd=($('#tr-yk')?.value||'').trim().slice(0,300), p=d.tepKy||pdfDau(d.files.toTrinh);
  moKyChung({key:'tr:'+id, vb:{trich:d.trich}, mau:()=>phieuTTr(d,'duyet'), nut:'Duyệt & ký', pdfKho:p&&p.kho, pdfTen:p&&p.ten, xong:dat=>{
    d.pheDuyet={kq:'duyet',u:S.me,at:dat.at,anh:dat.anh,nd}; if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); } d.status='duyet';
    ghiTTr(d,'Phê duyệt'+(nd?': '+nd:'')+(dat.tep?' (trên '+dat.tep.ten+')':''));
    baoTin([...new Set([d.nguoiTao,d.nguoiKy,d.vt].filter(Boolean))],'tr',`✅ ${U(S.me).name} đã phê duyệt tờ trình ${d.so}: ${d.trich}`,{k:'tr',id});
    luu(); if(location.hash!=='#totrinh'){ location.hash='#totrinh'; setTimeout(()=>moTTr(id),60); } else lamMoiTTr(id); toast('Đã phê duyệt'); }}); }
function ketLuanTTr(id,kq){ const nd=($('#tr-yk')?.value||'').trim().slice(0,300); if(!nd){ toast(kq==='bosung'?'Ghi rõ cần bổ sung gì':'Ghi lý do không duyệt'); $('#tr-yk')?.focus(); return; }
  const d=TR(id);
  if(kq==='bosung'){ d.status='bosung'; d.boSung={u:S.me,ly:nd,at:bayGio()}; ghiTTr(d,'Yêu cầu bổ sung: '+nd); baoTin([d.nguoiTao,d.nguoiKy],'tr',`${U(S.me).name} yêu cầu bổ sung tờ trình ${d.so}: ${nd}`,{k:'tr',id}); }
  else { d.status='khongduyet'; d.pheDuyet={kq:'khong',u:S.me,at:bayGio(),nd}; ghiTTr(d,'Không phê duyệt: '+nd); baoTin([...new Set([d.nguoiTao,d.nguoiKy,d.vt].filter(Boolean))],'tr',`⛔ ${U(S.me).name} không phê duyệt tờ trình ${d.so}: ${nd}`,{k:'tr',id}); }
  lamMoiTTr(id); }
const boSungTTr = id => ketLuanTTr(id,'bosung');
const khongDuyetTTr = id => hoi('Không phê duyệt tờ trình này?',()=>ketLuanTTr(id,'khong'));
function themTepTTr(id,files){ const d=TR(id); if(!files.length) return; d.files.kem=(d.files.kem||[]).concat([...files].map(ganTep)); ghiTTr(d,`Bổ sung ${files.length} tài liệu`);
  if(d.status!=='bosung'&&d.nguoiDuyet) baoTin([d.nguoiDuyet],'tr',`${tenTr(d)} bổ sung tài liệu cho tờ trình ${d.so}`,{k:'tr',id});
  const gt=$('#tr-gt')?.value; lamMoiTTr(id); if(gt&&$('#tr-gt')) $('#tr-gt').value=gt; }
function guiBoSungTTr(id){ const d=TR(id), gt=($('#tr-gt')?.value||'').trim().slice(0,500); if(!gt){ toast('Nhập nội dung giải trình / bổ sung'); return; }
  d.status='chopheduyet'; d.boSung.xong={u:S.me,at:bayGio(),gt}; ghiTTr(d,'Gửi bổ sung: '+gt);
  baoTin([d.nguoiDuyet],'tr',`${tenTr(d)} đã bổ sung tờ trình ${d.so} – chờ bạn phê duyệt`,{k:'tr',id}); lamMoiTTr(id); toast('Đã gửi bổ sung'); }
function soanQDTTr(id){ const d=TR(id); dongNgan(); if(location.hash!=='#congvan') location.hash='#congvan';
  setTimeout(()=>moSoanCV('noibo',null,{loai:'QĐ',nhan:[d.dv],canPH:false,ttrId:id,nguoiKy:d.nguoiDuyet,trich:`V/v phê duyệt ${d.trich.replace(/^V\/v\s*/i,'')}`.slice(0,220)}),80); }

/* ---------- SOẠN ---------- */
let LR={};
function moLapTTr(id){ const cu=id?TR(id):null, me=toi(), dv=soToi();
  LR=cu?JSON.parse(JSON.stringify(cu)):{id:null,trich:'V/v ',noiDung:'',kinhPhi:null,khan:'thuong',org:me.org,dv,nguoiTao:S.me,nguoiKy:(kyTTrDS(dv,me.org)[0]||{}).id||O(dv).head,files:{toTrinh:[],kem:[]}};
  veLapTTr(); }
function docLapTTr(){ const g=k=>$('#lr-'+k); if(g('trich')) LR.trich=g('trich').value; if(g('nd')) LR.noiDung=g('nd').value; if(g('kp')) LR.kinhPhi=docSo(g('kp').value); if(g('ky')) LR.nguoiKy=g('ky').value; }
function veLapTTr(){ const tep=(k,ten)=>`<label class="nhan-o">${ten}</label><div class="hang">${(LR.files[k]||[]).map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="docLapTTr();LR.files.${k}.splice(${i},1);veLapTTr()">✕</a></span>`).join('')}
    <label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="docLapTTr();LR.files.${k}=LR.files.${k}.concat([...this.files].map(ganTep));veLapTTr()"></label></div>`;
  moHop(`<div class="dau"><h2 style="margin:0">${LR.id?'Sửa':'Soạn'} tờ trình – ${esc(tenTr(LR))}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <div class="ghi-chu">Gửi: <b>Tổng giám đốc Công ty CP Phú Tài</b>. Ký xong tự vào sổ đến Tổng công ty, văn thư Công ty chuyển lãnh đạo phê duyệt và phòng tham mưu.</div>
    <label class="nhan-o">1. Trích yếu</label><input id="lr-trich" class="o-nhap" value="${esc(LR.trich)}" placeholder="V/v đầu tư máy CNC 5 trục cho phân xưởng tinh chế">
    <label class="nhan-o">2. Tóm tắt nội dung trình (lý do, phương án, đề xuất)</label><textarea id="lr-nd" class="o-nhap" rows="4">${esc(LR.noiDung)}</textarea>
    <div class="luoi luoi-2" style="gap:10px"><div><label class="nhan-o">3. Kinh phí đề xuất (đ, nếu có)</label><input id="lr-kp" class="o-nhap" inputmode="decimal" value="${LR.kinhPhi?so(LR.kinhPhi):''}"></div>
      <div><label class="nhan-o">4. Mức độ</label><div class="hang">${[['thuong','Thường'],['khan','Khẩn']].map(([k,t])=>`<button class="nut ${LR.khan===k?'chinh':''}" onclick="docLapTTr();LR.khan='${k}';veLapTTr()">${t}</button>`).join('')}</div></div></div>
    <label class="nhan-o">5. ${LR.dv==='PT'?'Trưởng phòng ký':'Lãnh đạo đơn vị ký'}</label><select id="lr-ky" class="o-nhap">${kyTTrDS(LR.dv,LR.org).map(u=>`<option value="${u.id}" ${LR.nguoiKy===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
    ${tep('toTrinh','6. File tờ trình (bắt buộc) – PDF thì chữ ký đóng thẳng vào file')}
    ${tep('kem','7. Hồ sơ kèm (phương án, báo giá, biên bản…)')}</div>
    <div class="chan"><button class="nut to" onclick="luuLapTTr(false)">Lưu nháp</button><button class="nut chinh to" onclick="luuLapTTr(true)">${LR.nguoiKy===S.me?'✍️ Ký & gửi':'📨 Trình ký'}</button></div>`); }
function luuLapTTr(trinh){ docLapTTr(); LR.trich=(LR.trich||'').trim().slice(0,220); LR.noiDung=(LR.noiDung||'').trim().slice(0,2000);
  if(LR.trich.replace(/^V\/v\s*/i,'').length<3){ toast('Nhập trích yếu'); return; } if(trinh&&!LR.files.toTrinh.length){ toast('Tải file tờ trình'); return; }
  let d=LR.id?TR(LR.id):null;
  if(!d){ d=Object.assign({},LR,{id:uid('tr'),so:'',status:'nhap',log:[],taoLuc:bayGio()}); d.files.daKy=[]; S.ttr=S.ttr||[]; S.ttr.push(d); ghiTTr(d,'Soạn tờ trình'); }
  else { Object.assign(d,LR,{log:d.log}); if(d.status==='tralai') d.status='nhap'; ghiTTr(d,'Sửa tờ trình'); }
  dongHop(); UI.trSo=d.dv; luu(); if(location.hash!=='#totrinh') location.hash='#totrinh'; else ve();
  if(trinh){ setTimeout(()=>trinhTTr(d.id),60); return; } UI.trLoc='nhap'; toast('Đã lưu nháp'); setTimeout(()=>moTTr(d.id),60); }

/* ---------- di trú mẫu (gọi từ diTruTT) ---------- */
function diTruTTr(){ S.ttr=S.ttr||[]; const at=n=>new Date(Date.now()-n*3600e3).toISOString(), ng=n=>ngayCong(homNay(),n);
  const mau=ten=>({ten,co:61240,loai:'application/pdf',url:null});
  const tao=x=>{ if(TR(x.id)||![x.nguoiTao,x.nguoiKy,x.nguoiDuyet].filter(Boolean).every(U)) return; x.files=Object.assign({toTrinh:[],kem:[],daKy:[]},x.files); S.ttr.push(x); };
  if(O('XNTL')&&U('u7')) tao({id:'tr1',dv:'XNTL',org:'XNTL-KD',nguoiTao:'u7',nguoiKy:'u6',so:`${soMoi('XNTL','ttr')}/TTr-XNTL`,soDen:soMoi('PT','den'),denLuc:at(50),
    trich:'V/v đầu tư máy CNC 5 trục cho phân xưởng tinh chế',noiDung:'Năng lực máy CNC hiện có đáp ứng 70% đơn hàng ghế xuất khẩu 2027.\nĐề xuất đầu tư 01 máy CNC 5 trục, hoàn vốn dự kiến 3,2 năm.\nNguồn vốn: vay trung hạn 70%, vốn tự có 30%.',kinhPhi:4200000000,khan:'thuong',
    status:'thamdinh',nguoiDuyet:'u17',vt:'u20',hanYK:ng(1),kyDV:{u:'u6',at:at(52),anh:null},
    yKien:[{org:'CQ-KH',y:{kq:'dk',nd:'Đồng ý về chủ trương. Đề nghị bổ sung so sánh 2 nhà cung cấp và phương án công suất khi đơn hàng giảm 20%.',files:[],u:'u2',at:at(20)}},{org:'CQ-TCKT',y:null}],
    files:{toTrinh:[mau('ToTrinh_DauTu_CNC5truc.pdf')],kem:[mau('PhuongAn_HieuQua_CNC.pdf'),mau('BaoGia_NCC_A.pdf')]},capNhat:at(20),
    log:[{u:'u7',t:'Soạn tờ trình',at:at(60)},{u:'u6',t:'Ký tờ trình – tự vào sổ đến Tổng công ty',at:at(50)},{u:'u20',t:'Chuyển Trịnh Bá Lộc phê duyệt; lấy ý kiến Phòng Kế hoạch – Đầu tư, Phòng Tài chính – Kế toán',at:at(40)},{u:'u2',t:'Phòng Kế hoạch – Đầu tư (Ban KPI): Đồng ý có điều kiện',at:at(20)}]});
  if(O('DBD')&&U('u14')) tao({id:'tr2',dv:'DBD',org:'DBD-KT',nguoiTao:'u14',nguoiKy:'u13',so:`${soMoi('DBD','ttr')}/TTr-DBD`,soDen:soMoi('PT','den'),denLuc:at(5),
    trich:'V/v sửa chữa lớn lò sấy đá số 1',noiDung:'Lò sấy số 1 xuống cấp, tiêu hao điện tăng 18%.\nĐề xuất sửa chữa lớn trong tháng 01/2027.',kinhPhi:860000000,khan:'khan',status:'dagui',kyDV:{u:'u13',at:at(5),anh:null},
    files:{toTrinh:[mau('ToTrinh_SuaLoSay1.pdf')],kem:[mau('BienBan_KiemTra_LoSay.pdf')]},capNhat:at(5),log:[{u:'u14',t:'Soạn tờ trình',at:at(8)},{u:'u13',t:'Ký tờ trình – tự vào sổ đến Tổng công ty',at:at(5)}]});
  if(O('NS')&&U('u12')) tao({id:'tr3',dv:'NS',org:'NS-KD',nguoiTao:'u12',nguoiKy:'u11',so:`${soMoi('NS','ttr')}/TTr-NS`,soDen:soMoi('PT','den'),denLuc:at(200),
    trich:'V/v điều chỉnh giá bán khung nhôm theo giá nguyên liệu quý I/2027',noiDung:'Giá nhôm thỏi tăng 9% so với quý IV.\nĐề xuất tăng giá bán bình quân 5,5% từ 01/01/2027.',status:'duyet',nguoiDuyet:'u17',vt:'u20',kyDV:{u:'u11',at:at(200),anh:null},
    yKien:[{org:'CQ-TCKT',y:{kq:'dy',nd:'Đồng ý, biên lợi nhuận gộp giữ 14%.',files:[],u:'u15',at:at(150)}}],pheDuyet:{kq:'duyet',u:'u17',at:at(120),anh:null,nd:'Đồng ý. Thông báo khách hàng trước 15 ngày.'},
    files:{toTrinh:[mau('ToTrinh_DieuChinhGia_Q1.pdf')]},capNhat:at(120),log:[{u:'u11',t:'Ký tờ trình',at:at(200)},{u:'u15',t:'Phòng Tài chính – Kế toán: Đồng ý',at:at(150)},{u:'u17',t:'Phê duyệt',at:at(120)}]});
  [['tr1','u15','Cho ý kiến tham mưu tờ trình đầu tư máy CNC 5 trục (XNTL)'],['tr2','u20','Tờ trình đến từ NM Đá Bình Định: sửa chữa lớn lò sấy đá số 1']].forEach(([id,u,t])=>{ if(TR(id)&&U(u)&&!S.tb.some(x=>x.id==='tb-'+id)) S.tb.push({id:'tb-'+id,u,loai:'tr',t,di:{k:'tr',id},at:TR(id).capNhat,doc:false,bao:true}); }); }
