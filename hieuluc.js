/* HIỆU LỰC văn bản + phân loại công văn theo NĂM / THÁNG.
   c.hieuLuc = {tu, den|null, bai:{u,at,ly}|null}  (null = văn bản thường, không áp dụng hiệu lực)
   c.thayThe = [id văn bản bị thay], c.thayBoi = id văn bản thay nó */
const HL_TEN={con:'Còn hiệu lực',sap:'Sắp hết hiệu lực',chua:'Chưa có hiệu lực',het:'Hết hiệu lực',thay:'Bị thay thế',khong:'Không áp dụng'};
const HL_MAU={con:'xanh',sap:'cam',chua:'lam',het:'trang',thay:'trang',khong:''};
const LOAI_CO_HL=['QĐ','TB','KH'];               /* soạn mới: mặc định có hiệu lực */
const ngayCV = c => c.kind==='den' ? c.ngayDen : c.ngay;
function tinhHL(c){ const h=c.hieuLuc; if(!h && !c.thayBoi) return 'khong'; if(c.kind!=='den' && c.status!=='phathanh') return 'khong';
  if(c.thayBoi && CVv(c.thayBoi)) return 'thay'; if(!h) return 'khong'; if(h.bai) return 'het';
  const hn=homNay(), tu=h.tu||ngayCV(c)||c.ngayGoc;
  if(tu && tu>hn) return 'chua'; if(h.den && h.den<hn) return 'het'; if(h.den && soNgay(hn,h.den)<=30) return 'sap'; return 'con'; }
function nhanHL(c){ const k=tinhHL(c); return k==='khong'?'':`<span class="nhan ${HL_MAU[k]}">${HL_TEN[k]}</span>`; }
function moTaHL(c){ const h=c.hieuLuc, k=tinhHL(c); const p=[];
  if(h){ const tu=h.tu||ngayCV(c); p.push(`Từ ${tu?ngayVN(tu):'ngày ký'} – ${h.den?'đến '+ngayVN(h.den):'không thời hạn'}`); }
  if(h&&h.bai) p.push(`bãi bỏ ngày ${ngayVN(h.bai.at.slice(0,10))} (${esc(U(h.bai.u).name)}: ${esc(h.bai.ly)})`);
  if(c.thayBoi&&CVv(c.thayBoi)) p.push(`bị thay thế bởi <a onclick="moCV('${c.thayBoi}')">${esc(soNgan(CVv(c.thayBoi)))}</a>`);
  (c.thayThe||[]).filter(CVv).forEach(id=>p.push(`thay thế <a onclick="moCV('${id}')">${esc(soNgan(CVv(id)))}</a>`));
  return `${k!=='khong'?nhanHL(c)+' ':''}${p.join(' · ')||'Văn bản thường, không áp dụng hiệu lực'}`; }
const soNgan = c => c.kind==='den' ? c.soGoc : (c.so||'(chưa số)');
const suaDuocHL = c => (c.kind==='den'||c.status==='phathanh') && (laQuanTri(toi())||laVT(S.me)||[c.nguoiSoan,c.nguoiKy,c.chuTri].includes(S.me));

/* hộp cập nhật hiệu lực (văn thư, người soạn, người ký, quản trị) */
let HL={};
function moHL(id){ const c=CVv(id), h=c.hieuLuc; HL={id, co:!!h, tu:h?(h.tu||ngayCV(c)||''):(ngayCV(c)||''), den:h&&h.den||'', khongHan:!h||!h.den, thay:(c.thayThe||[])[0]||''}; veHL(); }
function docHL(){ const g=k=>$('#hl-'+k); if(g('tu')) HL.tu=g('tu').value; if(g('den')) HL.den=g('den').value; if(g('thay')) HL.thay=g('thay').value; }
function veHL(){ const c=CVv(HL.id); const ung=S.cv.filter(x=>x.id!==c.id&&(x.kind==='den'||x.status==='phathanh')&&(x.kind==='noibo')===(c.kind==='noibo')&&(!x.thayBoi||x.thayBoi===c.id))
    .sort((a,b)=>(ngayCV(b)||'').localeCompare(ngayCV(a)||''));
  moHop(`<div class="dau"><h2 style="margin:0">Hiệu lực văn bản</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <div class="ghi-chu" style="margin-bottom:8px"><b>${esc(soNgan(c))}</b> – ${esc(c.trich)}</div>
    <div class="hang"><button class="nut ${!HL.co?'chinh':''}" onclick="docHL();HL.co=false;veHL()">Không áp dụng</button><button class="nut ${HL.co?'chinh':''}" onclick="docHL();HL.co=true;veHL()">Có hiệu lực</button></div>
    ${HL.co?`<div class="luoi luoi-2" style="gap:10px;margin-top:8px"><div><label class="nhan-o">Hiệu lực từ ngày</label><input id="hl-tu" type="date" class="o-nhap" value="${HL.tu}"></div>
      <div><label class="nhan-o">Đến ngày</label><input id="hl-den" type="date" class="o-nhap" value="${HL.den}" ${HL.khongHan?'disabled':''}>
      <label style="display:block;margin-top:4px"><input type="checkbox" ${HL.khongHan?'checked':''} onchange="docHL();HL.khongHan=this.checked;veHL()"> Không thời hạn</label></div></div>
      <label class="nhan-o">Văn bản này thay thế văn bản</label><select id="hl-thay" class="o-nhap"><option value="">— Không thay thế văn bản nào —</option>${ung.map(x=>`<option value="${x.id}" ${HL.thay===x.id?'selected':''}>${esc(soNgan(x))} – ${esc(x.trich.slice(0,70))}</option>`).join('')}</select>
      <div class="ghi-chu">Chọn văn bản cũ thì văn bản cũ tự chuyển sang <b>Bị thay thế</b>.</div>`:''}
    ${c.hieuLuc&&!c.hieuLuc.bai?`<div style="margin-top:12px"><button class="nut" onclick="baiBoHL('${c.id}')">⛔ Bãi bỏ – hết hiệu lực từ hôm nay</button></div>`:''}
    ${c.hieuLuc&&c.hieuLuc.bai?`<div style="margin-top:12px"><button class="nut" onclick="khoiPhucHL('${c.id}')">↩ Huỷ bãi bỏ</button></div>`:''}
  </div><div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuHL()">Lưu</button></div>`,'min(620px,96vw)'); }
function datThayThe(c, id){ (c.thayThe||[]).forEach(o=>{ const x=CVv(o); if(x&&x.thayBoi===c.id) x.thayBoi=null; }); c.thayThe=[];
  if(id){ const x=CVv(id); if(x){ x.thayBoi=c.id; c.thayThe=[id]; ghiCV(x,'Bị thay thế bởi '+soNgan(c)); } } }
function luuHL(){ docHL(); const c=CVv(HL.id);
  if(HL.co){ if(!HL.khongHan&&HL.den&&HL.tu&&HL.den<HL.tu){ toast('Ngày hết hiệu lực phải sau ngày bắt đầu'); return; }
    c.hieuLuc={tu:HL.tu||null, den:HL.khongHan?null:(HL.den||null), bai:c.hieuLuc&&c.hieuLuc.bai||null}; datThayThe(c,HL.thay); }
  else { c.hieuLuc=null; datThayThe(c,''); }
  ghiCV(c,'Cập nhật hiệu lực: '+(c.hieuLuc?moTaHL(c).replace(/<[^>]+>/g,''):'không áp dụng')); dongHop(); lamMoiCV(c.id); toast('Đã cập nhật hiệu lực'); }
function baiBoHL(id){ hoiLyDo('Lý do bãi bỏ (VD: theo QĐ số…)', ly=>{ const c=CVv(id); c.hieuLuc.bai={u:S.me,at:bayGio(),ly}; ghiCV(c,'Bãi bỏ, hết hiệu lực: '+ly); dongHop(); lamMoiCV(id); toast('Đã chuyển sang Hết hiệu lực'); }); }
function khoiPhucHL(id){ const c=CVv(id); c.hieuLuc.bai=null; ghiCV(c,'Huỷ bãi bỏ'); dongHop(); lamMoiCV(id); }

/* bộ lọc NĂM / THÁNG / HIỆU LỰC cho trang công văn */
function locCV(goc){ const nam=[...new Set(goc.map(ngayCV).filter(Boolean).map(d=>d.slice(0,4)))].sort().reverse();
  const sel=(k,ds,tat)=>`<select onchange="UI.${k}=this.value;if(this.value)UI.cvLoc='tatca';ve()"><option value="">${tat}</option>${ds.map(([v,t])=>`<option value="${v}" ${UI[k]===v?'selected':''}>${t}</option>`).join('')}</select>`;
  const dem=k=>goc.filter(c=>tinhHL(c)===k).length;
  /* bản 150: lọc theo LOẠI văn bản (Công văn, Quyết định, Thông báo…) – chỉ liệt kê loại đang có trong sổ, kèm số đếm */
  if(typeof napLoaiVB==='function') napLoaiVB();
  const demLoai={}; goc.forEach(c=>{ const k=loaiLocCV(c); demLoai[k]=(demLoai[k]||0)+1; });
  if(UI.cvLoai&&!(UI.cvLoai in demLoai)) demLoai[UI.cvLoai]=0;
  const dsLoai=Object.keys(demLoai).sort((a,b)=>a==='_'?1:b==='_'?-1:tenLoaiLocCV(a).localeCompare(tenLoaiLocCV(b),'vi')).map(k=>[k,`${tenLoaiLocCV(k)} (${demLoai[k]})`]);
  return `<div class="loc-cv">${sel('cvLoai',dsLoai,'Mọi loại văn bản')}${sel('cvNam',nam.map(y=>[y,'Năm '+y]),'Mọi năm')}${sel('cvThang',[...Array(12)].map((_,i)=>[String(i+1).padStart(2,'0'),'Tháng '+(i+1)]),'Mọi tháng')}
    ${sel('cvHL',['con','sap','chua','het','thay','khong'].map(k=>[k,`${HL_TEN[k]} (${dem(k)})`]),'Mọi hiệu lực')}
    ${UI.cvNam||UI.cvThang||UI.cvHL||UI.cvLoai?`<button class="nut nho" onclick="UI.cvNam=UI.cvThang=UI.cvHL=UI.cvLoai='';ve()">✕ Bỏ lọc</button>`:''}</div>`; }
const loaiLocCV = c => c.loai || '_';
const tenLoaiLocCV = k => k==='_' ? 'Chưa ghi loại' : (LOAI_CV[k]||k);
const quaLocCV = c => { const d=ngayCV(c)||''; return (!UI.cvNam||d.slice(0,4)===UI.cvNam) && (!UI.cvThang||d.slice(5,7)===UI.cvThang) && (!UI.cvHL||tinhHL(c)===UI.cvHL) && (!UI.cvLoai||loaiLocCV(c)===UI.cvLoai); };
/* danh sách chia nhóm theo tháng */
function dsTheoThang(ds){ let h='', truoc=null;
  ds.forEach(c=>{ const d=ngayCV(c); const k=d?`Tháng ${+d.slice(5,7)}/${d.slice(0,4)}`:'Chưa phát hành'; if(k!==truoc){ const n=ds.filter(x=>{ const e=ngayCV(x); return (e?`Tháng ${+e.slice(5,7)}/${e.slice(0,4)}`:'Chưa phát hành')===k; }).length; h+=`<div class="nhom-viec">${k} <span>(${n})</span></div>`; truoc=k; } h+=dongCV(c); });
  return h; }
