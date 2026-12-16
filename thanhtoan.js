/* ===== ĐỀ NGHỊ THANH TOÁN (bản 37, anh chốt 05/12/2026) =====
   Loại: Thanh toán · Tạm ứng · Hoàn ứng. Người đề nghị lập phiếu, tải file đề nghị (Word / Excel / PDF / ảnh), hoá đơn, chứng từ kèm.
   Luồng ký: Người đề nghị → Trưởng phòng → Kế toán kiểm tra chứng từ → Kế toán trưởng → Giám đốc đơn vị
             → (bản 188: chỉ khi đơn vị cài o.trinhTT) GĐ cấp 1 / Phó TGĐ phụ trách ngành / TGĐ → Kế toán đánh dấu Đã chi.
   Kế toán trưởng luôn ký trước Giám đốc. Một người giữ nhiều vai chỉ ký 1 lần (ở vai đầu tiên).
   Ký: file đề nghị là PDF ⇒ đóng chữ ký lần lượt vào PDF (mỗi người ra 1 bản mới); bản 83 (anh dặn 07/12/2026): BỎ phiếu trình duyệt tự tạo – file đề nghị BẮT BUỘC là PDF, mọi người ký thẳng lên PDF (luồng dài / ngắn bao nhiêu cũng được).
   Hoá đơn điện tử XML (NĐ123): tự đọc ký hiệu, số, ngày, MST + tên người bán, tổng tiền; báo TRÙNG với hoá đơn đã đề nghị.
   Tạm ứng đã chi phải hoàn ứng trong S.dnttHanHU ngày (mặc định 30) – quá hạn thì nhắc. Sổ đề nghị riêng từng đơn vị (S.soDV[dv].tt). */
const LOAI_TT = {tt:['💵','Thanh toán'], tu:['💼','Tạm ứng'], hu:['↩️','Hoàn ứng']};
const BUOC_TT = {nd:'Người đề nghị', goc:'Gửi hồ sơ gốc cho phòng kế toán', tp:'Trưởng phòng', kt:'Kế toán kiểm tra chứng từ', ktt:'Kế toán trưởng', gd:'Lãnh đạo duyệt', cap1:'Giám đốc đơn vị cấp 1', tct:'Ban Tổng giám đốc'};
const DN = id => (S.dntt||[]).find(d=>d.id===id);

const hanHU = () => S.dnttHanHU||30;
const tien = n => n==null||isNaN(n)||n===''?'—':so(n)+' đ';

/* ---------- dùng chung với tờ trình ---------- */
/* mọi tệp (có kho) trong 1 hồ sơ – để xem tệp tìm được tên / loại */
function tepHoSo(x, r=[]){ if(Array.isArray(x)) x.forEach(y=>tepHoSo(y,r)); else if(x&&typeof x==='object'){ if(x.kho&&x.ten) r.push(x); else Object.values(x).forEach(y=>tepHoSo(y,r)); } return r; }
const pdfDau = ds => (ds||[]).find(f=>f.kho&&laPdf(f));
/* bản 83 (anh dặn 07/12/2026): KHÔNG tự tạo phiếu ký – người lập tự làm file (theo mẫu Word), lưu thành PDF rồi tải lên;
   mọi người ký thẳng lên PDF đó. ten = 'giấy đề nghị' | 'tờ trình' */
const pdfTen = ds => (ds||[]).find(f=>laPdf(f));
function ghiChuPdf(ds, ten){ const p=pdfTen(ds);
  if(p) return `<div class="kiem">✅ Mọi người sẽ ký thẳng lên <b>${esc(p.ten)}</b>.</div>`;
  return `<div class="kiem">📄 <b>Chỉ nhận file PDF.</b> App không tự tạo phiếu ký – mọi người ký thẳng lên file PDF ${ten} anh/chị tải lên. Word / Excel: Tệp → Lưu thành → PDF.</div>`; }
/* chỉ giữ file PDF khi tải lên file đề nghị / tờ trình */
function locPdf(files){ const ok=[...files].filter(f=>laPdf({ten:f.name,loai:f.type})); if(ok.length<files.length) toast('Chỉ nhận file PDF – Word / Excel: Tệp → Lưu thành → PDF rồi tải lên'); return ok.map(ganTep); }
/* dữ liệu mẫu chỉ có TÊN file PDF (chưa có nội dung) ⇒ dựng 1 trang PDF "bản mẫu" để vẫn ký thử được trên PDF */
async function damBaoPdf(f, dong){ if(!f||f.kho) return f;
  const W=1240, H=1754, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d'), fo='"Times New Roman",serif';
  g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.fillStyle='#000'; g.textAlign='center';
  g.font='bold 34px '+fo; g.fillText('CÔNG TY CỔ PHẦN PHÚ TÀI',W/2,130); g.font='bold 50px '+fo; g.fillText(String(dong[0]||'').toUpperCase(),W/2,280);
  g.textAlign='left'; g.font='34px '+fo; let y=400;
  dong.slice(1).forEach(t=>{ let hang=''; String(t).split(' ').forEach(w=>{ const thu=hang?hang+' '+w:w; if(g.measureText(thu).width>1040&&hang){ g.fillText(hang,100,y); y+=52; hang=w; } else hang=thu; }); if(hang){ g.fillText(hang,100,y); y+=64; } });
  g.font='italic 28px '+fo; g.textAlign='center'; g.fillText('(Trang mẫu dựng từ dữ liệu thử – bản thật là file PDF người lập tải lên)',W/2,H-90);
  const png=await new Promise(r=>cv.toBlob(r,'image/png')), L=await napThuVien('pdf-lib/1.17.1/pdf-lib.min.js','PDFLib'), doc=await L.PDFDocument.create();
  const im=await doc.embedPng(await png.arrayBuffer()), pg=doc.addPage([595.28,841.89]); pg.drawImage(im,{x:0,y:0,width:595.28,height:841.89});
  const byt=await doc.save(), kho=uid('f'); await catTep(kho,new Blob([byt],{type:'application/pdf'})); f.kho=kho; f.co=byt.length; luu(); return f; }
/* bản 84 (anh dặn 07/12/2026): chữ ký bị huỷ do trả lại ⇒ các bản PDF đã ký SAU bản còn hiệu lực gắn “Đã huỷ”, vẫn hiện để biết lịch sử nhưng không mở được.
   con = bản PDF đã ký cuối cùng còn hiệu lực (null = huỷ hết) */
function huyBanKy(d, con, ly){ const ds=d.files.daKy||[], at=bayGio(), i=con?ds.findIndex(f=>f.kho===con.kho):-1;
  ds.forEach((f,k)=>{ if(k>i&&!f.huy) f.huy={at,ly:String(ly||'').slice(0,200)}; }); }
function dsBanKy(ds){ ds=ds||[]; if(!ds.length) return ''; const con=ds.filter(f=>!f.huy).length;
  return `<h3 style="margin-top:14px">Bản đã ký (${con}${con<ds.length?` · ${ds.length-con} đã huỷ`:''})</h3>${ds.map(f=>f.huy?`<div class="the-tep huy"><span class="tt">🚫</span><div style="min-width:0"><b class="mot-dong"><s>${esc(f.ten)}</s></b><div><span class="nhan do">Đã huỷ</span> ${f.huy.at?gioVN(f.huy.at)+' ':''}– ${/ký lại|thu hồi/i.test(f.huy.ly||'')?esc(f.huy.ly):'chữ ký bị huỷ do trả lại'}, không mở được</div></div></div>`:tepHtml(f)).join('')}`; }
const MAU_CHO_PDF = () => '<div class="the" style="margin:24px;text-align:center">⏳ Đang mở file PDF…</div>';

/* ---------- người trong luồng ---------- */
function ketoanTruong(dv){ const p=S.org.find(o=>o.loai==='Phòng'&&/kế toán/i.test(o.name)&&soCua(o.id)===dv&&o.head);
  if(p) return p.head; return dv==='PT'?null:ketoanTruong('PT'); }
const keToanTT = dv => S.users.find(u=>u.trangThai!=='khoa'&&coQuyen(u,'dnttKeToan')&&soCua(u.org)===dv);
/* bản 294 (anh 16/12/2026 "làm sao để khi người tạo đề xuất chọn ai ký, có thể chọn TGD hoặc Phó tổng" – "cả đề nghị thanh toán, có thể phó giám đốc
   duyệt hoặc phó tổng duyệt, nên áp dụng mọi loại đề xuất"): bước Giám đốc đơn vị (vai 'gd') do NGƯỜI LẬP CHỌN trong Ban giám đốc đơn vị
   (Công ty: TGĐ + các Phó TGĐ; đơn vị: Giám đốc + các Phó GĐ = truongPho). Quản trị đổi danh sách từng đơn vị (S.vaiDX[dv].kyChon)
   và bật / tắt cho đề xuất, đề nghị thanh toán (S.vaiDX._kyChon) ở Loại đề xuất → Người đảm nhận theo đơn vị. Máy chủ kiểm loiKyChon. */
const cfgKyChon = () => Object.assign({dx:true, tt:true}, (S.vaiDX||{})._kyChon||{});
const hdKyChon = u => !!u && !!U(u) && U(u).trangThai!=='khoa';
/* tự động: người đứng đầu + phó của đơn vị (truongPho) + người trong sổ đơn vị có chức danh Tổng GĐ / Phó TGĐ (Công ty) hoặc Giám đốc / Phó GĐ (đơn vị) */
function bgdMacDinh(dv){ const o=O(dv); if(!o) return []; const re=dv==='PT'?/^(Tổng Giám đốc|Phó Tổng|Phó TGĐ)/i:/^(Giám đốc|Phó Giám đốc|Phó GĐ)/i;
  return [o.head, ...(typeof truongPho==='function'?truongPho(dv):[]), ...S.users.filter(u=>re.test(u.title||'')&&soCua(u.org)===dv).map(u=>u.id)]; }
function dsKyChon(dv){ const g=((S.vaiDX||{})[dv]||{}).kyChon;
  return [...new Set(Array.isArray(g)&&g.length ? g : bgdMacDinh(dv))].filter(hdKyChon); }
/* người lập chọn hợp lệ ⇒ trả id; không ⇒ null (dùng Giám đốc đơn vị như cũ) */
const kyHopLe = (k,d) => cfgKyChon()[k] && d && d.kyChon && dsKyChon(d.dv).includes(d.kyChon) ? d.kyChon : null;
function kyMacDinh(k,dv,loai){ const ds=dsKyChon(dv).filter(x=>x!==S.me); if(!ds.length) return null;
  const cu=(k==='dx'?S.dx:S.dntt||[])||[], m=cu.filter(x=>x.nguoiTao===S.me&&x.kyChon&&x.dv===dv&&(k!=='dx'||x.loai===loai)&&x.status!=='nhap').slice(-1)[0];
  return m&&ds.includes(m.kyChon) ? m.kyChon : (ds.includes((O(dv)||{}).head) ? O(dv).head : ds[0]); }
function oKyChon(id,dv,val,doi){ const ds=dsKyChon(dv).filter(x=>x!==S.me); if(ds.length<2) return '';
  return `<label class="nhan-o" for="${id}">Trình ký <span class="bb">*</span> <span class="lb-ghi">– lãnh đạo duyệt hồ sơ này</span></label><select id="${id}" class="o-nhap" onchange="${doi}">${ds.map(u=>`<option value="${u}" ${u===val?'selected':''}>${esc((U(u)||{}).name||'')} – ${esc((U(u)||{}).title||'')}</option>`).join('')}</select>`; }
/* máy chủ (loiTaoMuc): người trình ký phải thuộc danh sách của đơn vị; chỉ người lập được đổi */
function loiKyChon(k,v,vc,u){ if(!v||typeof v!=='object'||!v.kyChon) return ''; if(vc&&typeof vc==='object'&&vc.kyChon===v.kyChon) return '';
  if(vc&&typeof vc==='object'&&vc.nguoiTao&&vc.nguoiTao!==u) return 'Chỉ người lập được chọn người trình ký';
  if(!dsKyChon(v.dv).includes(v.kyChon)) return 'Người trình ký không thuộc Ban giám đốc được chọn của đơn vị'; return ''; }
function banTGD(dv){ const o=O(dv), p=o&&O(o.parent); return p&&p.loai==='Ngành'&&p.head?p.head:O('PT').head; }
function luongTT(d){ const dv=d.dv, r=[]; const them=(vai,u)=>{ if(u&&U(u)&&!r.some(x=>x.u===u)) r.push({vai,u,ky:null}); };
  them('nd',d.nguoiTao); const o=O(d.org); if(o&&o.loai==='Phòng') them('tp',o.head);
  them('kt',(keToanTT(dv)||{}).id); them('ktt',ketoanTruong(dv)); const kc=kyHopLe('tt',d); them('gd',kc||O(dv).head); if(kc){ const b=r.find(x=>x.u===kc&&x.vai==='gd'); if(b) b.chon=true; }   /* bản 294 */
  /* bản 188 (anh chốt 14/12/2026): CẤP NÀO DUYỆT CẤP ĐÓ – mặc định dừng ở Giám đốc đơn vị. Đơn vị nào cần trình thêm GĐ cấp 1 / Ban TGĐ (ngành)
     thì cài riêng: o.trinhTT={cap1:số tiền từ, tct:số tiền từ} (0 = mọi đề nghị; không có = không trình) – ⚙️ Luồng duyệt theo đơn vị. Không còn hạn mức 50 triệu chung. */
  const od=O(dv), c=(od&&od.trinhTT)||{}, st=+d.soTien||0, t=capTrenCua(od);
  if(dv!=='PT'){ if(t&&c.cap1!=null&&st>=c.cap1) them('cap1',t.head); if(c.tct!=null&&st>=c.tct) them('tct',banTGD(dv)); }
  /* bản 297 (anh 16/12/2026: "người trình scan hết chứng từ… check đã gửi hồ sơ gốc hoặc trưởng phòng ký rồi thì người làm tờ trình vô check phần này,
     mới chuyển qua kế toán"): bước GỬI HỒ SƠ GỐC của người lập ngay TRƯỚC kế toán – người lập tích "đã gửi phòng kế toán" rồi mới tới kế toán.
     Bật / tắt theo đơn vị (o.guiGocTT, mặc định bật) ở ⚙️ Luồng duyệt. Áp dụng Thanh toán / Tạm ứng / Hoàn ứng. Không đặt hạn cho kế toán (anh chốt). */
  const iKT=r.findIndex(x=>x.vai==='kt'||x.vai==='ktt'); if(canGuiGoc(dv)&&iKT>0&&r[iKT].u!==d.nguoiTao) r.splice(iKT,0,{vai:'goc',u:d.nguoiTao,ky:null});
  return r; }
const canGuiGoc = dv => { const o=O(dv); return !!o&&o.guiGocTT!==false; };
function guiGocTT(id){ const d=DN(id), b=buocHT(d); if(!b||b.vai!=='goc'||b.u!==S.me){ toast('Chưa tới bước gửi hồ sơ gốc'); return; }
  const kt=d.luong[d.buoc+1];
  hoi(`Xác nhận anh/chị <b>đã gửi bộ hồ sơ gốc</b> (hoá đơn, chứng từ bản giấy) của đề nghị ${esc(d.so||'')} cho <b>phòng kế toán</b>? Đề nghị sẽ chuyển ${kt?esc(tenNg(kt.u)):'kế toán'} kiểm tra.`,()=>xongKyTT(id,{at:bayGio(),anh:null})); }
const trieuTT = n => !n?'mọi số tiền':'từ '+(n%1e6?tien(n):(n/1e6).toLocaleString('vi-VN')+' triệu');
function ghiTrinhTT(o){ const c=o.trinhTT||{}, t=capTrenCua(o), g=[];
  if(t&&c.cap1!=null) g.push(`GĐ cấp 1 (${esc(t.name)}) ${trieuTT(c.cap1)}`); if(c.tct!=null) g.push(`Ban TGĐ ${trieuTT(c.tct)}`);
  return g.length?'trình thêm '+g.join(' · '):'dừng ở Giám đốc đơn vị'; }
const nguoiChiTT = d => [...new Set([(keToanTT(d.dv)||{}).id, ketoanTruong(d.dv)].filter(Boolean))];
const laNguoiChi = (d,u=S.me) => nguoiChiTT(d).includes(u) || laQuanTri(U(u));
const buocHT = d => d.status==='trinh' ? d.luong[d.buoc] : null;
/* bản 81 (anh dặn 07/12/2026): THEO DÕI CÔNG NỢ TẠM ỨNG – “tôi tạm ứng 20tr thì còn nợ Cty 20tr, nhắc để tôi nhớ hoàn ứng”.
   Còn nợ = số đã chi tạm ứng − Σ hoàn ứng đã quyết toán − Σ tiền thừa đã nộp lại (kế toán ghi). Hoàn ứng được nhiều lần (từng phần).
   Nhắc: trước hạn 7 ngày, trước hạn 1 ngày / đúng hạn, quá hạn (lặp mỗi tuần, báo cả kế toán). Thẻ “💼 Tạm ứng tôi còn nợ” trên Hôm nay. */
const huCua = tu => (S.dntt||[]).filter(h=>h.loai==='hu'&&h.tuUng===tu.id&&h.status!=='huy');
const daQTTU = (tu,boQua) => huCua(tu).filter(h=>h.status==='dachi'&&h.id!==boQua).reduce((s,h)=>s+(+h.soTien||0),0);
const daNopTU = tu => (tu.nopLai||[]).reduce((s,x)=>s+(+x.soTien||0),0);
const conNoTU = tu => tu.loai!=='tu'||tu.status!=='dachi' ? 0 : Math.max(0,(+tu.soTien||0)-daQTTU(tu)-daNopTU(tu));
const dangHU = tu => huCua(tu).find(h=>['nhap','trinh','duyet','tralai'].includes(h.status));
const choHU = d => d.loai==='tu' && d.status==='dachi' && conNoTU(d)>0;
const quaHanHU = d => choHU(d) && d.hanHU && d.hanHU < homNay();
const conNgayHU = d => d.hanHU ? soNgay(homNay(), d.hanHU) : 99;
const tuCuaToi = (u=S.me) => (S.dntt||[]).filter(d=>d.nguoiTao===u&&choHU(d)).sort((a,b)=>(a.hanHU||'').localeCompare(b.hanHU||''));
const nhanHanHU = d => quaHanHU(d)?`<span class="nhan do">Quá hạn ${soNgay(d.hanHU,homNay())} ngày</span>`:conNgayHU(d)<=7?`<span class="nhan cam">Còn ${conNgayHU(d)} ngày – hạn ${ngayVN(d.hanHU)}</span>`:`<span class="nhan lam">Hạn ${ngayVN(d.hanHU)}</span>`;
function dongTUToi(d,D=''){ const hu=dangHU(d);
  return `<div class="dong-viec" onclick="${D}location.hash='#thanhtoan';setTimeout(()=>moTT('${d.id}'),60)"><span>💼</span><div class="ten"><div class="t">${esc(d.noiDung)}</div>
    <div class="phu"><b>${esc(d.so||'')}</b> · đã ứng ${tien(d.soTien)}${daQTTU(d)+daNopTU(d)?' · đã hoàn '+tien(daQTTU(d)+daNopTU(d)):''} · còn nợ <b>${tien(conNoTU(d))}</b> ${nhanHanHU(d)}${hu?` <span class="nhan lam">đang hoàn ứng ${esc(hu.so||'(nháp)')}</span>`:''}</div></div>
    ${hu?'':`<button class="nut chinh nho" onclick="event.stopPropagation();${D}lapHoanUng('${d.id}')">↩ Hoàn ứng</button>`}</div>`; }
/* thẻ Hôm nay / đầu trang Thanh toán – chỉ hiện khi đang nợ */
function theTamUngToi(){ const ds=tuCuaToi(); if(!ds.length) return ''; const tong=ds.reduce((s,d)=>s+conNoTU(d),0), qh=ds.filter(quaHanHU).length;
  return `<div class="the ${qh?'the-do':''}"><div class="dau-the"><h2>💼 Tạm ứng – tôi còn nợ Công ty <span class="${qh?'chu-do':''}">${tien(tong)}</span></h2></div>
    ${qh?`<div class="kiem do">⚠️ <b>${qh} khoản quá hạn hoàn ứng</b> – lập hoàn ứng kèm hoá đơn hoặc nộp lại tiền thừa cho kế toán.</div>`:''}
    ${ds.map(d=>dongTUToi(d)).join('')}<div class="ghi-chu">Hoàn ứng: lập đề nghị hoàn ứng kèm hoá đơn chi thực tế; tiền không dùng hết thì nộp lại kế toán. Hạn hoàn ứng ${hanHU()} ngày kể từ ngày nhận tiền.</div></div>`; }
/* nhắc tự động (chạy khi mở app): mỗi mốc chỉ nhắc 1 lần – lưu ở d.nhacHU */
function nhacHoanUng(){ let doi=false; const now=bayGio();
  (S.dntt||[]).filter(choHU).forEach(d=>{ const n=conNgayHU(d), qh=n<0, dang=dangHU(d), cn=tien(conNoTU(d)); d.nhacHU=d.nhacHU||{};
    const moc = qh ? 'qh'+Math.floor(-n/7) : n<=1 ? 'h1' : n<=7 ? 'h7' : null; if(!moc||d.nhacHU[moc]||(dang&&!qh)) return;
    const t = qh ? `⚠️ Quá hạn hoàn ứng ${-n} ngày: tạm ứng ${d.so} còn nợ ${cn} – lập hoàn ứng hoặc nộp lại tiền` : n<=0 ? `💼 Hôm nay là hạn hoàn ứng tạm ứng ${d.so} – còn nợ ${cn}` : n===1 ? `💼 Ngày mai hết hạn hoàn ứng tạm ứng ${d.so} – còn nợ ${cn}` : `💼 Còn ${n} ngày đến hạn hoàn ứng (${ngayVN(d.hanHU)}): tạm ứng ${d.so} – còn nợ ${cn}`;
    const nhan=[d.nguoiTao, ...(qh?nguoiChiTT(d):[])]; S.tb=S.tb||[];
    [...new Set(nhan)].forEach(u=>S.tb.push({id:uid('tb'),u,loai:'tt',t:u===d.nguoiTao?t:`${tenNg(d.nguoiTao)} – ${t.replace(/^⚠️ /,'')}`,di:{k:'tt',id:d.id},at:now,doc:false,bao:false}));
    d.nhacHU[moc]=now; doi=true; });
  return doi; }
window.addEventListener('load',()=>setTimeout(()=>{ try{ if(typeof S!=='undefined'&&S&&S.users&&nhacHoanUng()){ luu(); ve(); } }catch(e){ console.warn('nhacHoanUng',e); } },1500));
/* sổ theo dõi tạm ứng theo người (kế toán / lãnh đạo xem ở bộ lọc “Tạm ứng chưa hoàn”) */
function soTheoDoiTU(ds){ const g={}; ds.filter(choHU).forEach(d=>{ const x=g[d.nguoiTao]=g[d.nguoiTao]||{n:0,ung:0,hoan:0,no:0,qh:0}; x.n++; x.ung+=+d.soTien||0; x.hoan+=daQTTU(d)+daNopTU(d); x.no+=conNoTU(d); if(quaHanHU(d)) x.qh++; });
  const rows=Object.entries(g).sort((a,b)=>b[1].qh-a[1].qh||b[1].no-a[1].no); if(!rows.length) return '';
  return `<div class="the" style="margin-bottom:10px"><div class="dau-the"><h2>📒 Sổ theo dõi tạm ứng theo người</h2></div><table class="bang"><thead><tr><th>Người tạm ứng</th><th>Số khoản</th><th>Đã ứng</th><th>Đã hoàn</th><th>Còn nợ</th><th>Quá hạn</th></tr></thead><tbody>
    ${rows.map(([u,x])=>`<tr><td data-n="Người"><b>${esc(tenNg(u))}</b> · ${esc(tenNgan(O((U(u)||{}).org)))}</td><td data-n="Số khoản">${x.n}</td><td data-n="Đã ứng">${tien(x.ung)}</td><td data-n="Đã hoàn">${tien(x.hoan)}</td><td data-n="Còn nợ"><b>${tien(x.no)}</b></td><td data-n="Quá hạn">${x.qh?`<b class="chu-do">${x.qh} khoản</b>`:'—'}</td></tr>`).join('')}
    <tr><td><b>Cộng</b></td><td>${rows.reduce((s,[,x])=>s+x.n,0)}</td><td>${tien(rows.reduce((s,[,x])=>s+x.ung,0))}</td><td>${tien(rows.reduce((s,[,x])=>s+x.hoan,0))}</td><td><b>${tien(rows.reduce((s,[,x])=>s+x.no,0))}</b></td><td></td></tr></tbody></table></div>`; }
/* kế toán ghi nhận tiền thừa nộp lại */
function moNopLaiTU(id){ const d=DN(id); if(!d||!choHU(d)||!laNguoiChi(d)) return;
  hopNho(`<div class="hoi-noi"><b>💵 Ghi nhận nộp lại tiền tạm ứng – ${esc(d.so)}</b><div>${esc(tenNg(d.nguoiTao))} còn nợ <b>${tien(conNoTU(d))}</b></div></div>
    <label class="nhan-o">Số tiền nộp lại (đ)</label><input id="nl-tien" class="o-nhap" inputmode="decimal" value="${so(conNoTU(d))}">
    <label class="nhan-o">Hình thức</label><select id="nl-cach" class="o-nhap"><option>Tiền mặt</option><option>Chuyển khoản</option><option>Trừ lương</option></select>
    <label class="nhan-o">Ngày</label><input id="nl-ngay" type="date" class="o-nhap" value="${homNay()}">
    <label class="nhan-o">Ghi chú (số phiếu thu…)</label><input id="nl-gc" class="o-nhap">
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongNopLaiTU('${id}')">Xác nhận</button></div>`); }
function xongNopLaiTU(id){ const d=DN(id), st=docSo($('#nl-tien').value); if(!(st>0)){ toast('Nhập số tiền'); return; } if(st>conNoTU(d)){ toast('Lớn hơn số còn nợ '+tien(conNoTU(d))); return; }
  const cach=$('#nl-cach').value, ngay=$('#nl-ngay').value||homNay(), gc=$('#nl-gc').value.trim().slice(0,120); dongHopNho();
  (d.nopLai=d.nopLai||[]).push({soTien:st,cach,ngay,gc,u:S.me,at:bayGio()}); ghiTT(d,`Nộp lại ${tien(st)} – ${cach}, ngày ${ngayVN(ngay)}${gc?' · '+gc:''}`);
  const con=conNoTU(d); if(con<=0){ d.daHoan={nop:true,at:bayGio()}; ghiTT(d,'Đã hoàn ứng đủ'); }
  baoTin([d.nguoiTao],'tt',`Kế toán đã ghi nhận bạn nộp lại ${tien(st)} tạm ứng ${d.so}`+(con>0?` – còn nợ ${tien(con)}`:' – đã hoàn ứng đủ'),{k:'tt',id}); lamMoiTT(id); toast('Đã ghi nhận'); }

function thayTT(d,u=S.me){ const nd=U(u);
  if(d.status==='nhap') return d.nguoiTao===u;
  if(laQuanTri(nd)||d.nguoiTao===u) return true;
  if((d.luong||[]).some(b=>b.u===u)) return true;
  if(phamVi(u).includes(d.org)) return true;
  return nguoiChiTT(d).includes(u); }

/* việc đề nghị thanh toán đang chờ 1 người */
function viecTT(u=S.me){ const r=[];
  (S.dntt||[]).forEach(d=>{ const b=buocHT(d);
    if(b&&b.u===u) r.push({d,ten:b.vai==='kt'?'Kiểm tra chứng từ':b.vai==='goc'?'Gửi hồ sơ gốc cho phòng kế toán':'Chờ bạn ký duyệt'});
    if(d.status==='duyet'&&nguoiChiTT(d).includes(u)) r.push({d,ten:d.loai==='hu'?'Quyết toán tạm ứng':'Chờ chi tiền'});
    if(d.status==='tralai'&&d.nguoiTao===u) r.push({d,ten:d.traLai&&d.traLai.giu?'Bị trả lại – bổ sung hoá đơn / chứng từ rồi gửi lại':'Bị trả lại – sửa và trình lại'});
    if(quaHanHU(d)&&d.nguoiTao===u) r.push({d,ten:'Quá hạn hoàn ứng – còn nợ '+tien(conNoTU(d))});
    else if(choHU(d)&&d.nguoiTao===u&&conNgayHU(d)<=7&&!dangHU(d)) r.push({d,ten:'Sắp hạn hoàn ứng (còn '+conNgayHU(d)+' ngày) – còn nợ '+tien(conNoTU(d))}); });
  return r; }

/* hoá đơn */
const soHD = s => String(s||'').trim().replace(/^0+(?=\d)/,'');
function trungHD(h, boQua){ if(!h||!h.so) return null;
  return (S.dntt||[]).find(d=>d.id!==boQua&&!['huy','nhap'].includes(d.status)&&(d.hoaDon||[]).some(x=>soHD(x.so)===soHD(h.so)&&(x.kyHieu||'')===(h.kyHieu||'')&&(x.mst||'')===(h.mst||''))); }
function docHoaDonXML(txt){ try{ const x=new DOMParser().parseFromString(txt,'application/xml'); if(x.getElementsByTagName('parsererror').length) return null;
    const g=(tag,goc=x)=>{ const e=goc.getElementsByTagName(tag)[0]; return e?e.textContent.trim():''; };
    const nb=x.getElementsByTagName('NBan')[0]||x, tt=x.getElementsByTagName('TToan')[0]||x, so=g('SHDon'); if(!so) return null;
    const tienHD=Number(g('TgTTTBSo',tt)); return {kyHieu:(g('KHMSHDon')+g('KHHDon')).slice(0,20), so:soHD(so).slice(0,12), ngay:g('NLap').slice(0,10), mst:g('MST',nb).slice(0,14), ten:g('Ten',nb).slice(0,120), tien:isNaN(tienHD)?null:tienHD, xml:true}; }
  catch(e){ return null; } }
const tongHD = d => (d.hoaDon||[]).reduce((s,h)=>s+(+h.tien||0),0);
function bangHD(d, sua, xn){ const ds=d.hoaDon||[]; if(!ds.length) return '<div>Chưa có hoá đơn.</div>';
  const t=tongHD(d), lech=d.loai!=='tu'&&t&&Math.abs(t-(+d.soTien||0))>=1;
  return `<div class="bang-cuon"><table class="bang hd-bang"><thead><tr><th>Ký hiệu – Số</th><th>Ngày</th><th>Người bán</th><th style="text-align:right">Tổng tiền</th>${sua?'<th></th>':''}</tr></thead><tbody>
    ${ds.map((h,i)=>{ const tr=trungHD(h,d.id); return `<tr><td><b>${oSuaHD(h,'kyHieu',esc(h.kyHieu||''))} – ${oSuaHD(h,'so',esc(h.so||''))}</b>${nhanNguonHD(h)}${h.chuaXN&&xn?`<div><button class="nut nho chinh" onclick="${xn}(${i})">✔ Kiểm & xác nhận</button></div>`:''}${tr?`<div class="chu-do">⚠️ Trùng hoá đơn ở đề nghị ${esc(tr.so||'')} (${esc(tenNg(tr.nguoiTao))})</div>`:''}${h.tep?`<div><a onclick="moTep('${h.tep.kho}')">📎 ${esc(h.tep.ten)}</a></div>`:''}${h.tepPdf?`<div><a onclick="moTep('${h.tepPdf.kho}')">📎 ${esc(h.tepPdf.ten)}</a></div>`:''}</td>
      <td>${oSuaHD(h,'ngay',ngayVN(h.ngay))}</td><td>${oSuaHD(h,'ten',esc(h.ten||''))}${h.mst?`<div>MST ${oSuaHD(h,'mst',esc(h.mst))}</div>`:''}</td><td style="text-align:right"><b>${oSuaHD(h,'tien',tien(h.tien))}</b></td>${sua?`<td><a onclick="${sua}(${i})">✕</a></td>`:''}</tr>`; }).join('')}</tbody></table></div>
    <div style="margin-top:4px">Tổng hoá đơn: <b>${tien(t)}</b>${lech?` · <b class="chu-do">lệch ${tien(Math.abs(t-(+d.soTien||0)))} so với số đề nghị</b>`:''}</div>`; }
/* bản 295 (anh 16/12/2026 "có cách nào đọc file pdf và đưa lên các trường, sau đó người nhập kiểm tra" · "cảnh báo ntn để mọi người biết để kiểm tra lại"
   · "ghi rõ luôn nếu file xml thì đối chiếu được, nếu pdf thì phải nhập" – "Làm đi"):
   XML ⇒ tự đọc (h.nguon 'xml'). PDF có chữ ⇒ pdf.js đọc trên máy, điền sẵn, người lập KIỂM + XÁC NHẬN (h.nguon 'pdf', h.doc = giá trị đọc được,
   h.sua = ô đã sửa, h.xn = {u,at}). PDF scan / ảnh ⇒ nhập tay toàn bộ (h.nguon 'tay'). Chưa xác nhận (h.chuaXN) ⇒ không trình ký được.
   PDF + XML cùng hoá đơn ⇒ ghép 1 dòng (thông tin từ XML, h.tepPdf để xem). Cấu hình S.cfgHD {tich: bắt buộc tích "đã đối chiếu", tuDien: điền Số tiền / Người nhận} ở ⚙️. */
const cfgHD = () => Object.assign({tich:true, tuDien:true}, S.cfgHD||{});
const O_HD = [['kyHieu','Ký hiệu'],['so','Số hoá đơn'],['ngay','Ngày hoá đơn'],['mst','MST người bán'],['ten','Tên người bán'],['tien','Tổng tiền thanh toán (đ)']];
async function chuPdfHD(f){ const lib=await napPdfJs(), pdf=await lib.getDocument({isEvalSupported:false, data:await f.arrayBuffer()}).promise, dong=[];
  for(let p=1;p<=Math.min(pdf.numPages,3);p++){ const tc=await (await pdf.getPage(p)).getTextContent();
    const its=tc.items.filter(x=>x.str&&x.str.trim()).map(x=>({s:x.str,x:x.transform[4],y:x.transform[5]})).sort((a,b)=>b.y-a.y||a.x-b.x); let cur=null;
    its.forEach(x=>{ if(cur&&Math.abs(cur.y-x.y)<=3) cur.a.push(x); else { cur={y:x.y,a:[x]}; dong.push(cur); } }); }
  return dong.map(l=>l.a.sort((a,b)=>a.x-b.x).map(x=>x.s).join(' ').replace(/\s+/g,' ').trim()).join('\n').normalize('NFC'); }
const soTienHD = s => { s=String(s||'').replace(/\s/g,'').replace(/[.,]\d{1,2}$/,''); const n=+s.replace(/[.,]/g,''); return n>0?n:null; };
/* đọc chữ hoá đơn PDF theo mẫu NĐ123 – chỉ là ĐỌC THỬ, người lập luôn phải kiểm */
function docHoaDonPDF(txt){ const t=String(txt||'').replace(/：/g,':'), chu=t.replace(/\n/g,' '), r={};
  const mau=(chu.match(/Mẫu số[^:\d]{0,30}:?\s*(\d)\b/i)||[])[1]||'';
  const kh=chu.match(/(?:^|[^A-Z0-9])([126]?)([CK]\d{2}[TDLMNBGHX][A-Z0-9]{2})(?![A-Z0-9])/);
  if(kh) r.kyHieu=((kh[1]||mau||'1')+kh[2]).slice(0,20);
  const so=[...chu.matchAll(/(?:^|[\s(])Số(?:\s*hoá đơn|\s*hóa đơn)?\s*(?:\((?:Invoice\s*)?No\.?\))?\s*:\s*0*(\d{1,8})(?!\d)/gi)].find(m=>!/Mẫu\s*$/i.test(chu.slice(Math.max(0,m.index-6),m.index+1)));   /* bỏ "Mẫu số: 1" */
  if(so) r.so=soHD(so[1]);
  const ng=chu.match(/Ngày\s*(?:\(Date\))?\s*:?\s*(\d{1,2})\s*tháng\s*(?:\(Month\))?\s*(\d{1,2})\s*năm\s*(?:\(Year\))?\s*(\d{4})/i)||chu.match(/Ngày[^0-9]{0,25}(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i);
  if(ng){ const d=`${ng[3]}-${String(ng[2]).padStart(2,'0')}-${String(ng[1]).padStart(2,'0')}`; if(!isNaN(Date.parse(d))) r.ngay=d; }
  const iBan=chu.search(/Đơn vị bán|Người bán|Bên bán|Tên người bán/i), iMua=chu.search(/Đơn vị mua|Người mua|Bên mua|Tên người mua|Họ tên người mua/i);
  const ms=[...chu.matchAll(/(?:Mã số thuế|MST)[^0-9]{0,40}((?:\d\s?){10}(?:\s?-\s?(?:\d\s?){3})?)/gi)].map(m=>({i:m.index, v:m[1].replace(/\s/g,'')}));
  const ban=ms.find(m=>iBan>=0&&m.i>iBan&&(iMua<0||iMua<iBan||m.i<iMua))||ms.find(m=>iMua<0||m.i<iMua)||ms[0], mua=ms.find(m=>iMua>=0&&m.i>iMua&&m!==ban);
  if(ban) r.mst=ban.v.slice(0,14); if(mua) r.mstMua=mua.v.slice(0,14);
  const ten=t.match(/(?:Đơn vị bán(?: hàng)?|Tên người bán|Người bán(?: hàng)?|Bên bán)\s*(?:\([^)]*\))?\s*:\s*([^\n]+)/i);
  if(ten) r.ten=ten[1]; else { const c=t.split('\n').find(l=>/C[ÔO]NG TY|DOANH NGHI[ỆE]P|CHI NHÁNH|HỘ KINH DOANH/i.test(l)&&(iMua<0||chu.indexOf(l)<iMua)); if(c) r.ten=c; }
  if(r.ten){ r.ten=r.ten.replace(/\s*(Mã số thuế|MST)\b.*$/i,'').replace(/^\W+/,'').trim().slice(0,120); if(!r.ten) delete r.ten; }
  const dongs=t.split('\n'), k=[...dongs.keys()].filter(x=>/Tổng (?:cộng )?(?:tiền )?thanh toán|Tổng cộng tiền/i.test(dongs[x])).pop();
  if(k!=null){ const lay=s=>(s.replace(/.*?(Tổng (?:cộng )?(?:tiền )?thanh toán|Tổng cộng tiền[^:0-9]*)/i,'').match(/\d[\d.,]*\d|\d/g)||[]).map(soTienHD).filter(Boolean);
    let a=lay(dongs[k]); if(!a.length&&dongs[k+1]) a=lay(dongs[k+1]); if(a.length) r.tien=Math.max(...a); }
  return r; }
/* đọc tệp hoá đơn: XML tự đọc; PDF đọc thử ⇒ hộp kiểm; scan / ảnh ⇒ nhập tay. Xong mọi tệp ⇒ ghép PDF với XML cùng hoá đơn ⇒ lần lượt mở hộp xác nhận */
function themTepHD(files, d, xong){ files=[...files]; if(!files.length) return; const moi=[];
  const docMot=f=>new Promise(ok=>{ const tep=ganTep(f);
    if(/xml$/i.test(f.type)||/\.xml$/i.test(f.name)){ const r=new FileReader(); r.onload=()=>{ const h=docHoaDonXML(r.result);
        if(h){ h.tep=tep; h.nguon='xml'; moi.push(h); } else { moi.push({tep,nguon:'tay',doc:{},chuaXN:true}); toast('Không đọc được '+f.name+' – nhập tay thông tin hoá đơn'); } ok(); }; r.onerror=()=>ok(); r.readAsText(f); return; }
    const laPdf=/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name);
    (laPdf?chuPdfHD(f).catch(()=>''):Promise.resolve('')).then(txt=>{ const g=txt&&txt.replace(/\s/g,'').length>40?docHoaDonPDF(txt):{}, co=O_HD.some(([k])=>g[k]!=null);
      moi.push(Object.assign({tep,nguon:co?'pdf':'tay',doc:co?Object.assign({},g):{},chuaXN:true},co?g:{})); ok(); }); });
  if(files.some(f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name))) toast('Đang đọc hoá đơn PDF…');
  Promise.all(files.map(docMot)).then(()=>{
    const xml=moi.filter(h=>h.nguon==='xml'), con=[];
    moi.forEach(h=>{ if(h.nguon==='xml') return con.push(h); const ten=s=>String((s||{}).ten||'').replace(/\.[^.]+$/,'').toLowerCase();
      const x=xml.find(x=>!x.tepPdf&&((h.so&&soHD(h.so)===soHD(x.so)&&(!h.kyHieu||h.kyHieu===x.kyHieu))||ten(h.tep)===ten(x.tep)));
      if(x) x.tepPdf=h.tep; else con.push(h); });   /* PDF của chính hoá đơn XML ⇒ chỉ để xem */
    d.hoaDon=(d.hoaDon||[]).concat(con);
    con.filter(h=>h.nguon==='xml').forEach(h=>{ const tr=trungHD(h,d.id); if(tr) toast('⚠️ Hoá đơn '+h.so+' đã có ở đề nghị '+(tr.so||'khác')); });
    if(d===LT) dienTuHD(con.find(h=>h.nguon==='xml'));
    xong(); const can=con.filter(h=>h.chuaXN); let k=0;
    const tiep=()=>{ const h=can[k++]; if(!h) return; const i=d.hoaDon.indexOf(h); if(i>=0) moXacNhanHD(d,i,()=>{ if(d===LT){ if($('#lt-nd')) docLapTT(); veLapTT(); } else lamMoiTT(d.id); tiep(); }); else tiep(); };
    tiep(); }); }
/* hộp kiểm + xác nhận 1 hoá đơn */
let XHD=null;
function moXacNhanHD(d,i,sau){ const h=(d.hoaDon||[])[i]; if(!h){ sau&&sau(); return; } XHD={d,i,sau}; const pdf=h.nguon==='pdf', dd=h.doc||{}, c=cfgHD(), tep=h.tep||h.tepPdf;
  hopNho(`<div class="hoi-noi"><b>🧾 Kiểm thông tin hoá đơn</b>${tep?`<div>${esc(tep.ten)}</div>`:''}</div>
    <div class="hd-bao">${pdf?'📄 <b>PDF – app chỉ đọc thử.</b> Kiểm từng ô và nhập lại cho đúng theo hoá đơn trước khi xác nhận. Chỉ file <b>XML</b> mới được app đối chiếu tự động.'
      :'✍️ <b>Không đọc được chữ trong file này</b> (PDF scan / ảnh chụp) – nhập tay toàn bộ theo hoá đơn.'}</div>
    ${tep?`<button class="nut" style="margin:8px 0" onclick="moTep('${tep.kho}')">👁 Xem hoá đơn</button>`:''}
    <div class="luoi luoi-2" style="gap:8px">${O_HD.map(([k,ten])=>{ const v=h[k], co=dd[k]!=null&&dd[k]!=='';
      return `<div ${k==='ten'||k==='tien'?'style="grid-column:1/-1"':''}><label class="nhan-o" for="xhd-${k}">${ten}${k==='so'?' <span class="bb">*</span>':''}</label><input id="xhd-${k}" class="o-nhap ${co?'':'o-thieu'}" ${k==='ngay'?'type="date"':''} ${['so','mst','tien'].includes(k)?'inputmode="decimal"':''} value="${esc(k==='tien'?(v?so(v):''):(v||''))}" oninput="veCanhHD()">
        <div class="hd-ghi">${co?'đọc từ PDF – kiểm lại':pdf?'<b class="chu-do">Không đọc được – nhập theo hoá đơn</b>':''}</div></div>`; }).join('')}</div>
    <div id="xhd-canh"></div>
    ${c.tich?`<label class="hang hd-tich"><input type="checkbox" id="xhd-tich" onchange="$('#xhd-ok').disabled=!this.checked"> <b>Tôi đã đối chiếu từng ô với hoá đơn</b></label>`:''}
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho();const s=XHD&&XHD.sau;XHD=null;s&&s()">Để sau</button><button class="nut to chinh" id="xhd-ok" ${c.tich?'disabled':''} onclick="xongXacNhanHD()">✔ Xác nhận</button></div>`);
  veCanhHD(); }
function docXHD(){ const h={}; O_HD.forEach(([k])=>{ const e=$('#xhd-'+k); if(!e) return; const v=e.value.trim(); h[k]=k==='tien'?docSo(v):k==='so'?soHD(v).slice(0,12):k==='mst'?v.replace(/\s/g,'').slice(0,14):v.slice(0,k==='ten'?120:20); }); return h; }
function canhBaoHD(h,d,goc){ const a=[], hn=homNay();
  if(!h.so) a.push('Chưa có số hoá đơn');
  if(h.mst&&!/^\d{10}(-\d{3})?$/.test(h.mst)) a.push('MST người bán không đúng dạng 10 số (hoặc 10 số - 3 số chi nhánh)');
  if(h.mst&&goc&&goc.mstMua&&h.mst===goc.mstMua) a.push('MST người bán trùng MST người mua – có thể app đọc nhầm');
  if(h.ngay&&h.ngay>hn) a.push('Ngày hoá đơn ở tương lai');
  if(h.ngay&&h.ngay<congNgay(hn,-90)) a.push('Hoá đơn đã quá 90 ngày – kiểm lại');
  if(d&&d.loai!=='tu'&&+d.soTien&&h.tien&&(d.hoaDon||[]).length<=1&&Math.abs(h.tien-(+d.soTien))>=1) a.push(`Tổng tiền hoá đơn ${tien(h.tien)} khác số tiền đề nghị ${tien(d.soTien)}`);
  const tr=h.so&&trungHD(h,d&&d.id); if(tr) a.push(`Trùng hoá đơn ở đề nghị ${tr.so||''} (${tenNg(tr.nguoiTao)})`);
  return a; }
function veCanhHD(){ if(!XHD||!$('#xhd-canh')) return; const a=canhBaoHD(docXHD(),XHD.d,XHD.d.hoaDon[XHD.i]);
  $('#xhd-canh').innerHTML=a.map(x=>`<div class="chu-do">⚠️ ${esc(x)}</div>`).join(''); }
function xongXacNhanHD(){ if(!XHD) return; const {d,i,sau}=XHD, h=d.hoaDon[i], v=docXHD(), c=cfgHD();
  if(!v.so){ toast('Nhập số hoá đơn'); $('#xhd-so')?.focus(); return; } if(c.tich&&!$('#xhd-tich')?.checked){ toast('Tích “Tôi đã đối chiếu” trước khi xác nhận'); return; }
  const dd=h.doc||{}; Object.assign(h,v); h.sua=h.nguon==='pdf'?O_HD.map(([k])=>k).filter(k=>dd[k]!=null&&String(k==='tien'?+dd[k]:dd[k])!==String(k==='tien'?+v[k]:v[k])):[];
  h.xn={u:S.me,at:bayGio()}; delete h.chuaXN; if(h.nguon==='pdf') ghiTKHD(h);
  const tr=trungHD(h,d.id); if(tr) toast('⚠️ Hoá đơn '+h.so+' đã có ở đề nghị '+(tr.so||'khác'));
  if(d===LT) dienTuHD(h);
  else { ghiTT(d,`Xác nhận hoá đơn số ${h.so} (${h.nguon==='pdf'?'đọc từ PDF':'nhập tay'})`); luu(); }
  dongHopNho(); XHD=null; sau&&sau(); }
/* tự điền Số tiền / Người nhận tiền của đề nghị đang lập khi còn trống (S.cfgHD.tuDien) */
function dienTuHD(h){ if(!h||!LT) return; if($('#lt-nd')) docLapTT(); if(!cfgHD().tuDien) return;
  if(LT.loai!=='tu'&&!(+LT.soTien)&&tongHD(LT)){ LT.soTien=tongHD(LT); const e=$('#lt-tien'); if(e) e.value=so(LT.soTien); }
  if(!(LT.ncc||'').trim()&&h.ten){ LT.ncc=h.ten; const e=$('#lt-ncc'); if(e) e.value=h.ten; } }
/* bản 296 (anh 16/12/2026 "Làm hướng 1 + 3"): THỐNG KÊ ĐỌC PDF theo nhà cung cấp – mỗi lần xác nhận hoá đơn PDF ghi
   S.tkHD[MST người bán] = {ten, lan, dung (lần đọc đủ + không sửa ô nào), o:{ô: số lần thiếu / sửa}, cuoi, u}. Chỉ ghi TÊN Ô sai, KHÔNG lưu nội dung
   hoá đơn. Mỗi MST 1 dòng (id '.'+MST) ⇒ không phình, không xoá. Quản trị xem ở ⚙️ Luồng duyệt đề nghị thanh toán → 📊 Thống kê đọc hoá đơn PDF. */
function ghiTKHD(h){ try{ const mst=String(h.mst||'').replace(/[^\d-]/g,'')||'khong-mst', dd=h.doc||{};
  const sai=O_HD.map(([k])=>k).filter(k=>dd[k]==null||dd[k]===''||(h.sua||[]).includes(k));
  S.tkHD=S.tkHD||{}; const x=Object.assign({ten:'',lan:0,dung:0,o:{}},S.tkHD[mst]||{}); x.o=Object.assign({},x.o);
  x.ten=(h.ten||x.ten||'').slice(0,120); x.lan=(+x.lan||0)+1; if(!sai.length) x.dung=(+x.dung||0)+1; sai.forEach(k=>x.o[k]=(+x.o[k]||0)+1);
  x.cuoi=bayGio(); x.u=S.me; S.tkHD[mst]=x; }catch(e){} }
function moTKHD(){ const ten=Object.fromEntries(O_HD), ds=Object.entries(S.tkHD||{}).map(([mst,x])=>Object.assign({mst},x)).sort((a,b)=>(b.lan-b.dung)-(a.lan-a.dung)||b.lan-a.lan);
  const tong=ds.reduce((s,x)=>s+(+x.lan||0),0), dung=ds.reduce((s,x)=>s+(+x.dung||0),0);
  moHop(`<div class="dau"><h2 style="margin:0">📊 Thống kê đọc hoá đơn PDF</h2><button class="nut" style="margin-left:auto" onclick="moCaiTT()">← Quay lại</button></div><div class="than">
    <div class="ghi-chu">Mỗi lần người lập xác nhận hoá đơn PDF, app ghi <b>ô nào app không đọc được hoặc người lập phải sửa</b>, theo từng nhà cung cấp (MST người bán). Không lưu nội dung hoá đơn. Nhà cung cấp hay đọc sai xếp trên cùng – gửi 1 file PDF của nhà cung cấp đó cho bộ phận IT để chỉnh cách đọc.</div>
    <div style="margin:8px 0">Đã xác nhận <b>${tong}</b> hoá đơn PDF · đọc đúng đủ 6 ô: <b>${dung}</b>${tong?` (<b>${Math.round(dung*100/tong)}%</b>)`:''} · <b>${ds.length}</b> nhà cung cấp</div>
    ${ds.length?`<div class="bang-cuon"><table class="bang"><thead><tr><th>Nhà cung cấp</th><th style="text-align:right">Lần</th><th style="text-align:right">Đúng đủ</th><th>Ô phải sửa / không đọc được</th><th>Gần nhất</th></tr></thead><tbody>
      ${ds.map(x=>{ const o=Object.entries(x.o||{}).sort((a,b)=>b[1]-a[1]); return `<tr><td><b>${esc(x.ten||'—')}</b><div>MST ${esc(x.mst)}</div></td><td style="text-align:right">${+x.lan||0}</td><td style="text-align:right">${+x.dung||0}</td>
        <td>${o.length?o.map(([k,n])=>`<span class="${n*2>=(+x.lan||1)?'chu-do':''}">${esc(ten[k]||k)} ${n}</span>`).join(' · '):'✅ không ô nào'}</td><td>${x.cuoi?gioVN(x.cuoi):''}${x.u?`<div>${esc(tenNg(x.u))}</div>`:''}</td></tr>`; }).join('')}</tbody></table></div>`:'<div>Chưa có hoá đơn PDF nào được xác nhận.</div>'}</div>
    <div class="chan"><button class="nut" onclick="dongHop()">Đóng</button></div>`,'min(860px,96vw)'); }
const xnHDLap = i => { docLapTT(); moXacNhanHD(LT,i,()=>{ if($('#lt-nd')) docLapTT(); veLapTT(); }); };
const xnHDBS = (id,i) => { const d=DN(id); moXacNhanHD(d,i,()=>lamMoiTT(id)); };
/* ai được kiểm & xác nhận hoá đơn của đề nghị: người lập, người đang tới lượt ký, kế toán chi – như quyền bổ sung hoá đơn */
const duocXNHD = d => ['nhap','tralai','trinh','duyet'].includes(d.status)&&(d.nguoiTao===S.me||((buocHT(d)||{}).u===S.me)||(typeof laNguoiChi==='function'&&laNguoiChi(d)));
/* tóm nguồn hoá đơn cho kế toán / KTT: bao nhiêu XML, PDF đã kiểm, nhập tay, chưa xác nhận */
function nguonHDTT(ds){ if(!ds.length) return ''; const dem=f=>ds.filter(f).length, cx=dem(h=>h.chuaXN), x=dem(h=>h.xml), p=dem(h=>!h.xml&&!h.chuaXN&&h.nguon==='pdf'), ty=ds.length-cx-x-p;
  return `<div>• Nguồn: ${[x&&`<b>${x} XML</b> (app đối chiếu)`, p&&`<b>${p} PDF</b> người lập tự kiểm – chưa có XML gốc`, ty&&`<b>${ty} nhập tay</b>`].filter(Boolean).join(' · ')||'—'}</div>${cx?`<div class="chu-do">• ${cx} hoá đơn CHƯA xác nhận thông tin</div>`:''}`; }
/* bản 297: dòng "người lập đã gửi hồ sơ gốc lúc …" cho kế toán / KTT */
function ghiGocTT(d){ const g=(d.luong||[]).find(x=>x.vai==='goc'); if(!g) return ''; return g.ky?`<div>• 📦 <b>${esc(tenNg(g.u))}</b> đã gửi hồ sơ gốc cho phòng kế toán lúc <b>${gioVN(g.ky.at)}</b> – chưa nhận được thì Trả lại, chọn “Chưa nhận hồ sơ gốc”</div>`:'<div class="chu-do">• Người lập chưa xác nhận gửi hồ sơ gốc</div>'; }
const chuaXNHD = d => (d.hoaDon||[]).findIndex(h=>h.chuaXN);
/* nhãn nguồn hoá đơn – kế toán / người duyệt biết dòng nào cần soát */
function nhanNguonHD(h){ if(h.chuaXN) return '<div class="chu-do">⚠️ Chưa xác nhận thông tin hoá đơn</div>';
  if(h.xml) return ' <span class="nhan xanh">XML</span>';
  const ai=h.xn?` – ${esc(tenNg(h.xn.u))} đã kiểm ${gioVN(h.xn.at)}`:'';
  return h.nguon==='pdf'?`<div><span class="nhan den">PDF${ai}</span> <b>chưa có XML gốc</b></div>`:`<div><span class="nhan den">Nhập tay${ai}</span></div>`; }
const oSuaHD = (h,k,v) => (h.sua||[]).includes(k)?`<b title="Người lập đã sửa so với chữ đọc từ PDF">✏️ ${v}</b>`:v;
function hopNhapHD(xong){ hopNho(`<div class="hoi-noi"><b>Nhập thông tin hoá đơn</b><div>Dùng khi không có file hoá đơn. Có file thì bấm <b>🧾 Tải hoá đơn</b>: <b>XML</b> app tự đọc và đối chiếu; <b>PDF</b> app đọc thử, người lập kiểm lại.</div></div>
    <div class="luoi luoi-2" style="gap:8px"><div><label class="nhan-o">Ký hiệu</label><input id="hd-kh" class="o-nhap" placeholder="1C26TAA"></div><div><label class="nhan-o">Số hoá đơn</label><input id="hd-so" class="o-nhap" inputmode="numeric"></div>
    <div><label class="nhan-o">Ngày</label><input id="hd-ngay" type="date" class="o-nhap" value="${homNay()}"></div><div><label class="nhan-o">MST người bán</label><input id="hd-mst" class="o-nhap" inputmode="numeric"></div></div>
    <label class="nhan-o">Tên người bán</label><input id="hd-ten" class="o-nhap"><label class="nhan-o">Tổng tiền thanh toán (đ)</label><input id="hd-tien" class="o-nhap" inputmode="decimal">
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" id="hd-ok">Thêm</button></div>`);
  $('#hd-ok').onclick=()=>{ const h={kyHieu:$('#hd-kh').value.trim().slice(0,20), so:soHD($('#hd-so').value).slice(0,12), ngay:$('#hd-ngay').value, mst:$('#hd-mst').value.trim().slice(0,14), ten:$('#hd-ten').value.trim().slice(0,120), tien:docSo($('#hd-tien').value)};
    if(!h.so){ toast('Nhập số hoá đơn'); return; } h.nguon='tay'; h.xn={u:S.me,at:bayGio()};   /* bản 295: ghi nguồn + người nhập */
    const tr=trungHD(h,(XHD_LAP_ID()||null)); if(tr) toast('⚠️ Hoá đơn '+h.so+' đã có ở đề nghị '+(tr.so||'khác')); dongHopNho(); xong(h); }; }
const XHD_LAP_ID = () => (typeof LT!=='undefined'&&LT&&LT.id)||null;

/* ---------- nhãn, dòng ---------- */
function nhanTT(d){ const b=buocHT(d);
  if(d.status==='nhap') return '<span class="nhan den">Nháp</span>';
  if(d.status==='tralai') return '<span class="nhan do">Bị trả lại</span>';
  if(d.status==='huy') return '<span class="nhan trang">Đã huỷ</span>';
  if(b) return `<span class="nhan ${d.hanTT&&d.hanTT<homNay()?'do':'lam'}">Chờ ${esc(b.vai==='kt'?'kế toán kiểm tra':b.vai==='goc'?'gửi hồ sơ gốc':BUOC_TT[b.vai].toLowerCase())}: ${esc(tenNg(b.u))}</span>`;
  if(d.status==='duyet') return `<span class="nhan lam">Đã duyệt – chờ ${d.loai==='hu'?'quyết toán':'chi'}</span>`;
  if(choHU(d)) return `<span class="nhan ${quaHanHU(d)?'do':'lam'}">${quaHanHU(d)?'Quá hạn hoàn ứng '+soNgay(d.hanHU,homNay())+' ngày':'Chờ hoàn ứng – hạn '+ngayVN(d.hanHU)} · còn nợ ${tien(conNoTU(d))}</span>`;
  return `<span class="nhan xanh">${d.loai==='hu'?'Đã quyết toán':d.loai==='tu'?'Đã hoàn ứng':'Đã chi'}${d.chi&&d.chi.ngay?' '+ngayVN(d.chi.ngay):''}</span>`; }
function dongTT(d){ return `<div class="dong-viec" onclick="moTT('${d.id}')"><span class="cv-ic">${LOAI_TT[d.loai][0]}</span>
  <div class="ten"><div class="t">${esc(d.noiDung)}</div><div class="phu"><b>${d.so?esc(d.so):'Chưa có số'}</b> · ${LOAI_TT[d.loai][1]} · ${esc(tenNg(d.nguoiTao))} · ${esc(tenNgan(O(d.org)))} ${nhanTT(d)}</div>${thanhGD(gdTT(d))}</div>
  <div class="tt-tien">${tien(d.soTien)}</div></div>`; }

/* ---------- TRANG ---------- */
function trangThanhToan(){
  if(UI.ttSoAi!==S.me){ UI.ttSoAi=S.me; UI.ttSo=soToi(); UI.ttLoc=null; } const coChon=xemMoiSo(); if(!coChon) UI.ttSo=soToi(); const so=UI.ttSo;
  const vc=viecTT(), cho=new Set(vc.map(x=>x.d.id));
  const tat=(S.dntt||[]).filter(d=>d.dv===so&&thayTT(d));
  if(!UI.ttLoc) UI.ttLoc=vc.some(x=>x.d.dv===so)?'cho':'tatca';
  const LOC={cho:['Cần tôi xử lý',d=>cho.has(d.id)], dangtrinh:['Đang trình ký',d=>d.status==='trinh'], chochi:['Chờ chi',d=>d.status==='duyet'], dachi:['📦 Đã chi – lưu trữ',d=>d.status==='dachi'],
    tamung:['Tạm ứng chưa hoàn',choHU], tralai:['Bị trả lại',d=>d.status==='tralai'], nhap:['Nháp của tôi',d=>d.status==='nhap'], tatca:['Tất cả',d=>d.status!=='nhap']};
  if(UI.ttGDk!==so){ UI.ttGDk=so; UI.ttGD=null; }
  const ds=(UI.ttGD?tat.filter(d=>khoaTT(d)===UI.ttGD):tat.filter(LOC[UI.ttLoc][1])).filter(d=>khopTim([d.noiDung,d.dienGiai,d.so,d.ncc,tenNg(d.nguoiTao),tenNgan(O(d.org))].join(' '),UI.ttTim||''))
    .sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||''));
  const dt=tat.filter(d=>d.status==='trinh'), cc=tat.filter(d=>d.status==='duyet'), hu=tat.filter(choHU), qh=hu.filter(quaHanHU);
  const tong=a=>tien(a.reduce((s,d)=>s+(+d.soTien||0),0));
  const qt=coQuyen(toi(),'taiKhoan')||laQuanTri(toi());
  return `<div class="hang" style="margin-bottom:10px;flex-wrap:wrap;gap:10px">
      ${coChon?`<select class="o-nhap" style="max-width:420px" onchange="UI.ttSo=this.value;UI.ttLoc=null;ve()">${dsSo().map(o=>`<option value="${o.id}" ${o.id===so?'selected':''}>📒 Sổ đề nghị thanh toán – ${esc(o.name)}</option>`).join('')}</select>`:`<span>📒 Sổ đề nghị thanh toán – <b>${esc(O(so).name)}</b></span>`}
      <button class="nut chinh to" style="margin-left:auto" onclick="moLapTT()">＋ Lập đề nghị</button></div>
    ${bangNhap(tat.filter(d=>d.status==='nhap'&&d.nguoiTao===S.me),"moLapTT(null,","UI.ttLoc='nhap';UI.ttGD=null;ve()",'đề nghị')}
    <div class="luoi luoi-4" style="margin-bottom:12px">
      <div class="the o-so tim" onclick="UI.ttLoc='cho';ve()"><span class="ten">Chờ tôi xử lý</span><span class="so-lon">${vc.filter(x=>x.d.dv===so).length}</span><span class="mo-ta">Ký duyệt · kiểm tra · chi</span></div>
      <div class="the o-so xanh" onclick="UI.ttLoc='dangtrinh';ve()"><span class="ten">Đang trình ký</span><span class="so-lon">${dt.length}</span><span class="mo-ta">${tong(dt)}</span></div>
      <div class="the o-so cam" onclick="UI.ttLoc='chochi';ve()"><span class="ten">Duyệt xong – chờ chi</span><span class="so-lon">${cc.length}</span><span class="mo-ta">${tong(cc)}</span></div>
      <div class="the o-so ${qh.length?'do':'cam'}" onclick="UI.ttLoc='tamung';ve()"><span class="ten">Tạm ứng chưa hoàn ứng</span><span class="so-lon">${hu.length}</span><span class="mo-ta">${qh.length?`<b>${qh.length} quá hạn</b> · `:''}còn nợ ${tien(hu.reduce((s,d)=>s+conNoTU(d),0))}</span></div></div>
    ${theTamUngToi()}
    ${locGD(demGD(tat,khoaTT),[['lap','Lập / trả lại'],['tp','Trưởng phòng'],['kt','Kế toán kiểm tra'],['ktt','Kế toán trưởng'],['gd','Giám đốc'],['cap1','GĐ cấp 1'],['tct','Ban TGĐ'],['chi','Chờ chi'],['hu','Chờ hoàn ứng'],['xong','Hoàn tất']],'ttGD')}
    <div class="ghi-chu" style="margin-top:6px">Cấp nào duyệt cấp đó: đề nghị dừng ở <b>Giám đốc đơn vị</b>; đơn vị nào cần trình thêm GĐ cấp 1 / Ban TGĐ thì cài riêng cho đơn vị đó. Tạm ứng phải hoàn ứng trong <b>${hanHU()} ngày</b> sau khi chi.${qt?` <a onclick="moCaiTT()">⚙️ Luồng duyệt theo đơn vị</a>`:''}</div>
    <div class="hang hang-loc" style="margin:10px 0 6px">${Object.entries(LOC).filter(([k])=>k!=='nhap'||tat.some(LOC.nhap[1])).map(([k,[t,f]])=>`<button class="nut nho ${UI.ttLoc===k&&!UI.ttGD?'chinh':''}" onclick="UI.ttLoc='${k}';UI.ttGD=null;ve()">${t} (${tat.filter(f).length})</button>`).join('')}
      <input placeholder="Tìm nội dung, số, người nhận…" value="${esc(UI.ttTim||'')}" data-tim oninput="UI.ttTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" style="border:1px solid var(--vien);border-radius:6px;padding:6px 8px;margin-left:auto;min-width:0;flex:1 1 180px;max-width:320px"></div>
    ${UI.ttLoc==='tamung'&&!UI.ttGD?soTheoDoiTU(tat):''}${UI.ttLoc==='dachi'&&!UI.ttGD?veLuuTruTT(ds,so):`<div>${ds.map(dongTT).join('')||`<div class="the">${UI.ttLoc==='cho'?'Không có đề nghị nào chờ bạn. <a onclick="UI.ttLoc=\'tatca\';ve()">Xem tất cả →</a>':'Không có đề nghị nào.'}</div>`}</div>`}`; }
/* bản 48: LƯU TRỮ ĐỀ NGHỊ ĐÃ CHI — xem lại, đối chiếu: lọc năm / tháng / khoảng ngày chi + loại, nhóm theo tháng có cộng tiền,
   xuất Excel bảng kê (sheet Đề nghị + sheet Hoá đơn). Ngày tính theo ngày chi kế toán ghi (d.chi.ngay). */
const ngayChiTT = d => (d.chi&&(d.chi.ngay||String(d.chi.at||'').slice(0,10)))||'';
const quaLocChiTT = d => { const n=ngayChiTT(d); return (!UI.tcNam||n.slice(0,4)===UI.tcNam)&&(!UI.tcThang||n.slice(5,7)===UI.tcThang)&&(!UI.tcTu||n>=UI.tcTu)&&(!UI.tcDen||n<=UI.tcDen)&&(!UI.tcLoai||d.loai===UI.tcLoai); };
function veLuuTruTT(ds0,so){ const tatCa=(S.dntt||[]).filter(d=>d.dv===so&&d.status==='dachi'&&thayTT(d));
  const ds=ds0.filter(quaLocChiTT).sort((a,b)=>ngayChiTT(b).localeCompare(ngayChiTT(a))), coLoc=UI.tcNam||UI.tcThang||UI.tcTu||UI.tcDen||UI.tcLoai;
  const nam=[...new Set(tatCa.map(ngayChiTT).filter(Boolean).map(n=>n.slice(0,4)))].sort().reverse(), cong=a=>a.reduce((s,d)=>s+(+d.soTien||0),0);
  const sel=(k,opt,tat)=>`<select class="o-nhap" onchange="UI.${k}=this.value;ve()"><option value="">${tat}</option>${opt.map(([v,t])=>`<option value="${v}" ${UI[k]===v?'selected':''}>${t}</option>`).join('')}</select>`;
  let h=`<div class="loc-xong">${sel('tcNam',nam.map(y=>[y,'Năm '+y]),'Mọi năm')}${sel('tcThang',[...Array(12)].map((_,i)=>[String(i+1).padStart(2,'0'),'Tháng '+(i+1)]),'Mọi tháng')}
    ${sel('tcLoai',Object.entries(LOAI_TT).map(([k,v])=>[k,v[1]]),'Mọi loại')}
    <label>Chi từ <input type="date" class="o-nhap" value="${UI.tcTu||''}" onchange="UI.tcTu=this.value;ve()"></label><label>đến <input type="date" class="o-nhap" value="${UI.tcDen||''}" onchange="UI.tcDen=this.value;ve()"></label>
    ${coLoc?`<button class="nut nho" onclick="UI.tcNam=UI.tcThang=UI.tcTu=UI.tcDen=UI.tcLoai='';ve()">✕ Bỏ lọc</button>`:''}
    <button class="nut chinh" style="margin-left:auto" onclick="xuatLuuTruTT()" ${ds.length?'':'disabled'}>⬇ Xuất Excel bảng kê (${ds.length})</button></div>
    <div class="kiem" style="margin:6px 0 4px">📦 <b>${ds.length}</b> đề nghị đã chi · tổng <b>${tien(cong(ds))}</b>${coLoc||(UI.ttTim||'').trim()?' (theo bộ lọc)':''} — tính theo <b>ngày chi</b>. Bấm từng đề nghị để xem file đề nghị, hoá đơn, chứng từ, chữ ký và luồng duyệt.</div>`;
  if(!ds.length) return h+`<div class="the">${tatCa.length?'Không có đề nghị đã chi khớp bộ lọc.':'Sổ này chưa có đề nghị nào đã chi.'}</div>`;
  const nhom={}; ds.forEach(d=>{ const n=ngayChiTT(d), k=n?n.slice(0,7):''; (nhom[k]=nhom[k]||[]).push(d); });
  Object.keys(nhom).sort().reverse().forEach(k=>{ const a=nhom[k]; h+=`<div class="nhom-viec">${k?`Tháng ${+k.slice(5,7)}/${k.slice(0,4)}`:'Không rõ ngày chi'} <span>(${a.length} · ${tien(cong(a))})</span></div>`+a.map(dongTT).join(''); });
  return h; }
async function xuatLuuTruTT(){ const so=UI.ttSo||soToi();
  const ds=(S.dntt||[]).filter(d=>d.dv===so&&d.status==='dachi'&&thayTT(d)).filter(quaLocChiTT)
    .filter(d=>khopTim([d.noiDung,d.dienGiai,d.so,d.ncc,tenNg(d.nguoiTao),tenNgan(O(d.org))].join(' '),UI.ttTim||'')).sort((a,b)=>ngayChiTT(a).localeCompare(ngayChiTT(b)));
  if(!ds.length){ toast('Không có đề nghị để xuất'); return; }
  try{ const X=await napXlsx(), n=x=>x?ngayVN(x):'', ten=u=>(U(u)||{}).name||'';
    const r1=ds.map((d,i)=>({'STT':i+1,'Số đề nghị':d.so,'Loại':LOAI_TT[d.loai][1],'Ngày chi':n(ngayChiTT(d)),'Hình thức chi':(d.chi||{}).cach||'','Ghi chú chi (UNC, phiếu chi)':(d.chi||{}).gc||'',
      'Nội dung':d.noiDung,'Diễn giải':d.dienGiai||'','Người nhận tiền / NCC':d.ncc||'','Số tiền (đ)':+d.soTien||0,'Người đề nghị':ten(d.nguoiTao),'Phòng / bộ phận':tenNgan(O(d.org)),
      'Người ký duyệt':(d.luong||[]).filter(b=>b.vai!=='nd').map(b=>ten(b.u)).join(' → '),'Kế toán chi':ten((d.chi||{}).u),
      'Số hoá đơn':(d.hoaDon||[]).map(h=>`${h.kyHieu||''} ${h.so||''}`.trim()).join('; '),'Tạm ứng được hoàn':d.tuUng&&DN(d.tuUng)?DN(d.tuUng).so:'','Hạn hoàn ứng':d.loai==='tu'?n(d.hanHU):'',
      'Đã hoàn ứng bằng':d.daHoan&&DN(d.daHoan.id)?DN(d.daHoan.id).so:''}));
    r1.push({'STT':'','Số đề nghị':'TỔNG CỘNG','Số tiền (đ)':ds.reduce((s,d)=>s+(+d.soTien||0),0)});
    const r2=ds.flatMap(d=>(d.hoaDon||[]).map(h=>({'Số đề nghị':d.so,'Ngày chi':n(ngayChiTT(d)),'Ký hiệu HĐ':h.kyHieu||'','Số HĐ':h.so||'','Ngày HĐ':n(h.ngay),'Người bán':h.ten||'','MST người bán':h.mst||'','Tiền HĐ (đ)':+h.tien||0,'Có file XML':h.xml?'Có':''})));
    const wb=X.utils.book_new(), s1=X.utils.json_to_sheet(r1);
    s1['!cols']=[5,16,12,11,14,22,40,40,28,15,20,22,36,18,22,16,12,16].map(w=>({wch:w}));
    X.utils.book_append_sheet(wb,s1,'De nghi da chi');
    const s2=X.utils.json_to_sheet(r2.length?r2:[{'Số đề nghị':'(không có hoá đơn)'}]); s2['!cols']=[16,11,12,10,11,36,14,15,10].map(w=>({wch:w}));
    X.utils.book_append_sheet(wb,s2,'Hoa don');
    const kh=[UI.tcNam,UI.tcThang&&'T'+UI.tcThang,UI.tcTu&&'tu'+UI.tcTu,UI.tcDen&&'den'+UI.tcDen].filter(Boolean).join('_');
    X.writeFile(wb,`BangKe_DeNghiDaChi_${so}${kh?'_'+kh:''}_${homNay()}.xlsx`); toast('Đã xuất bảng kê '+ds.length+' đề nghị'); }
  catch(e){ toast('Không xuất được Excel: '+e.message); } }
const dvCaiTT = () => S.org.filter(o=>o.loai==='Đơn vị').sort((a,b)=>thuTu(a.id)-thuTu(b.id));
function moCaiTT(){ const v=x=>x==null?'':so(x), oTT=(o,k,dis)=>`<input id="tt-${k}-${o.id}" class="o-nhap" inputmode="decimal" placeholder="${dis?'— không có cấp 1 —':'Để trống = không trình'}" ${dis?'disabled':''} value="${dis?'':v((o.trinhTT||{})[k])}">`;
  moHop(`<div class="dau"><h2 style="margin:0">⚙️ Luồng duyệt đề nghị thanh toán</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div><div class="than">
    <div class="ghi-chu"><b>Cấp nào duyệt cấp đó:</b> đề nghị duyệt tới Giám đốc đơn vị là xong. Đơn vị nào cần trình thêm thì nhập số tiền <b>từ bao nhiêu</b> (nhập <b>0</b> = mọi đề nghị; để trống = không trình). Áp dụng cho đề nghị trình từ bây giờ; đề nghị đang trình giữ luồng cũ.</div>
    ${dvCaiTT().map(o=>{ const t=capTrenCua(o); return `<div class="the" style="margin-top:8px"><b>${esc(o.name)}</b>${typeof nhanLoaiDV==='function'?nhanLoaiDV(o):''}
      <div class="luoi-tk" style="margin-top:6px"><label>Trình GĐ cấp 1${t?' ('+esc(t.name)+')':''} khi từ (đ)${oTT(o,'cap1',!t)}</label>
      <label>Trình Ban TGĐ khi từ (đ)${oTT(o,'tct',false)}</label></div>
      <label class="hang" style="gap:6px;margin-top:6px"><input type="checkbox" id="tt-goc-${o.id}" ${o.guiGocTT!==false?'checked':''}> 📦 Người lập phải xác nhận <b>đã gửi hồ sơ gốc cho phòng kế toán</b> trước bước kế toán</label></div>`; }).join('')}
    <label class="nhan-o" style="margin-top:12px">Hạn hoàn ứng sau khi chi tạm ứng (ngày)</label><input id="tt-hu" class="o-nhap" inputmode="numeric" value="${hanHU()}">
    <label class="nhan-o" style="margin-top:12px">Hoá đơn PDF (app đọc thử, người lập kiểm)</label>
    <label class="hang" style="gap:6px"><input type="checkbox" id="tt-hdtich" ${cfgHD().tich?'checked':''}> Bắt buộc tích “Tôi đã đối chiếu từng ô với hoá đơn” mới xác nhận được</label>
    <label class="hang" style="gap:6px"><input type="checkbox" id="tt-hddien" ${cfgHD().tuDien?'checked':''}> Tự điền Số tiền / Người nhận tiền của đề nghị từ hoá đơn (khi còn trống)</label>
    <button class="nut" style="margin-top:8px" onclick="moTKHD()">📊 Thống kê đọc hoá đơn PDF (${Object.keys(S.tkHD||{}).length} nhà cung cấp)</button></div>
    <div class="chan"><button class="nut" onclick="dongHop()">Huỷ</button><button class="nut chinh" onclick="luuCaiTT()">Lưu</button></div>`,'min(640px,96vw)'); }
function luuCaiTT(){ const n=parseInt($('#tt-hu').value,10); if(!(n>0)){ toast('Nhập hạn hoàn ứng hợp lệ'); return; } const doc=id=>{ const e=$(id); if(!e||e.disabled) return null; const s=e.value.trim(); if(!s) return null; const x=docSo(s); return x>=0?x:NaN; }, ghi=[];
  for(const o of dvCaiTT()){ const c1=doc('#tt-cap1-'+o.id), tc=doc('#tt-tct-'+o.id); if(Number.isNaN(c1)||Number.isNaN(tc)){ toast('Số tiền không hợp lệ ở '+o.name); return; }
    const cu=JSON.stringify(o.trinhTT||{}), moi={}; if(c1!=null) moi.cap1=c1; if(tc!=null) moi.tct=tc;
    if(Object.keys(moi).length) o.trinhTT=moi; else delete o.trinhTT; if(JSON.stringify(o.trinhTT||{})!==cu) ghi.push(o.name+': '+ghiTrinhTT(o));
    const eg=$('#tt-goc-'+o.id); if(eg){ const bat=eg.checked; if(bat!==(o.guiGocTT!==false)){ if(bat) delete o.guiGocTT; else o.guiGocTT=false; ghi.push(o.name+': '+(bat?'bật':'tắt')+' bước gửi hồ sơ gốc'); } } }
  if(S.dnttHanHU!==n) ghi.push('hạn hoàn ứng '+n+' ngày'); S.dnttHanHU=n;
  const hd={tich:!!$('#tt-hdtich')?.checked, tuDien:!!$('#tt-hddien')?.checked}; if(JSON.stringify(hd)!==JSON.stringify(cfgHD())){ S.cfgHD=hd; ghi.push(`hoá đơn PDF: ${hd.tich?'bắt buộc':'không bắt buộc'} tích đã đối chiếu, ${hd.tuDien?'có':'không'} tự điền số tiền`); }
  if(ghi.length) (S.nkQT=S.nkQT||[]).push({at:bayGio(),u:S.me,t:'Luồng duyệt đề nghị thanh toán – '+ghi.join('; ')}); dongHop(); luu(); ve(); toast(ghi.length?'Đã lưu':'Không có thay đổi'); }

/* ---------- CHI TIẾT ---------- */
function ghiTT(d,t){ d.log.push({u:S.me,t,at:bayGio()}); d.capNhat=bayGio(); }
function lamMoiTT(id){ luu(); ve(); if(DN(id)) moTT(id); }
function moTT(id){ const d=DN(id); if(!d) return; nhoNgan(()=>moTT(id)); docTBTheo(x=>x.k==='tt'&&x.id===id);
  const f=d.files||{}, tu=d.tuUng&&DN(d.tuUng), hoan=d.daHoan&&DN(d.daHoan.id);
  const r=(k,v)=>v?`<div>${k}</div><div><b>${v}</b></div>`:'';
  moNgan(`<div class="dau"><div style="flex:1;min-width:0"><div class="hang" style="gap:6px"><b>${LOAI_TT[d.loai][0]} Đề nghị ${LOAI_TT[d.loai][1].toLowerCase()} · ${d.so?esc(d.so):'chưa có số'}</b>${nhanTT(d)}</div>
      <h2 style="margin:6px 0 0;font-size:17px">${esc(d.noiDung)}</h2><div class="tt-tien lon">${tien(d.soTien)}</div></div><button class="nut" onclick="dongNgan()">✕</button></div>
    <div class="than">${d.status!=='huy'?`<div class="lt-luong ct">${chuoiLuongTT(d.status==='nhap'||!d.luong||!d.luong.length?luongTT(d):d.luong,d,true)}<a class="lb-xem" onclick="document.getElementById('tt-luong-ct')?.scrollIntoView({block:'start',behavior:'smooth'})">Xem ý kiến, chữ ký ▾</a></div>`:''}${hanhDongTT(d)}${hopDG(d,'tt')}
      <div class="cv-tt">${r('Người đề nghị',esc(tenNg(d.nguoiTao))+' – '+esc(tenNgan(O(d.org))))}${r('Đơn vị',esc(O(d.dv).name))}${r('Người nhận tiền',esc(d.ncc))}${r('Cần thanh toán trước',d.hanTT?ngayVN(d.hanTT):'')}
        ${tu?r('Hoàn ứng cho',`<a onclick="moTT('${tu.id}')">Tạm ứng ${esc(tu.so)} – ${tien(tu.soTien)}</a>`):''}${hoan?r('Đã hoàn ứng bằng',`<a onclick="moTT('${hoan.id}')">${esc(hoan.so)}</a>`):''}
        ${d.chi?r(d.loai==='hu'?'Quyết toán':'Đã chi',`${ngayVN(d.chi.ngay)} – ${esc(d.chi.cach)} – ${esc(tenNg(d.chi.u))}${d.chi.gc?' · '+esc(d.chi.gc):''}`):''}${choHU(d)?r('Hạn hoàn ứng',ngayVN(d.hanHU)):''}</div>
      ${d.loai==='hu'&&tu?chenhHU(d,tu):''}
      ${d.loai==='tu'&&d.status==='dachi'?`<div class="kiem ${quaHanHU(d)?'do':''}" style="margin-top:8px"><b>💼 Theo dõi hoàn ứng</b><br>Đã tạm ứng <b>${tien(d.soTien)}</b>${huCua(d).map(h=>`<br>· Hoàn ứng <a onclick="moTT('${h.id}')">${esc(h.so||'(nháp)')}</a>: ${tien(h.soTien)} – ${h.status==='dachi'?'đã quyết toán':'đang '+(h.status==='nhap'?'soạn':h.status==='duyet'?'chờ quyết toán':'trình ký')}`).join('')}${(d.nopLai||[]).map(x=>`<br>· Nộp lại ${tien(x.soTien)} – ${esc(x.cach)}, ${ngayVN(x.ngay)}`).join('')}
        <br>${conNoTU(d)>0?`<b>Còn nợ Công ty: ${tien(conNoTU(d))}</b> · ${nhanHanHU(d)}`:'<b>✅ Đã hoàn ứng đủ</b>'}</div>`:''}
      <h3 id="tt-luong-ct" style="margin-top:14px">Luồng ký duyệt</h3>${luongHtml(d)}
      ${d.tepKy?`<div class="hang" style="margin-top:6px"><button class="nut" onclick="moTep('${d.tepKy.kho}')">📄 Bản PDF đã ký mới nhất</button></div>`:['trinh','tralai'].includes(d.status)&&!pdfTen(f.deNghi)?'<div class="kiem cam" style="margin-top:6px">⚠️ Đề nghị này <b>chưa có file PDF</b> nên không có chỗ ký – trả lại người lập để tải file PDF lên.</div>':''}
      <h3 style="margin-top:14px">Hoá đơn</h3>${bangHD(d,null,duocXNHD(d)?`xnHDBS.bind(null,'${d.id}')`:null)}${(f.hoaDon||[]).length?`<div style="margin-top:6px"><b>Tệp hoá đơn (PDF / ảnh):</b></div>${f.hoaDon.map(tepHtml).join('')}`:''}
      <h3 style="margin-top:14px">File đề nghị</h3>${(f.deNghi||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      ${dsBanKy(f.daKy)}
      <h3 style="margin-top:14px">Chứng từ kèm</h3>${(f.chungTu||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      ${typeof htmlTDVB==='function'?htmlTDVB('dntt',d):''}<h3 style="margin-top:14px">Nhật ký</h3><div class="nhat-ky-cv">${d.log.map(l=>`<div>${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')}</div></div>`); setTimeout(cuonLuongTT,60); }
/* bản 118: điện thoại – hàng luồng vuốt ngang, tự cuộn tới người đang giữ hồ sơ */
function cuonLuongTT(){ document.querySelectorAll('.lb-ds').forEach(ds=>{ const a=ds.querySelector('.lb.dang')||ds.querySelector('.lb.thieu'); if(a&&ds.scrollWidth>ds.clientWidth) ds.scrollLeft=a.offsetLeft-ds.offsetLeft-(ds.clientWidth-a.offsetWidth)/2; }); }
function chenhHU(d,tu){ const truoc=Math.max(0,(+tu.soTien||0)-daQTTU(tu,d.id)-daNopTU(tu)), c=(+d.soTien||0)-truoc; if(!c) return `<div class="ghi-chu">Số hoàn ứng bằng số còn nợ tạm ứng (${tien(truoc)}).</div>`;
  return `<div class="ghi-chu">Còn nợ tạm ứng <b>${tien(truoc)}</b>${truoc!==(+tu.soTien||0)?` (đã ứng ${tien(tu.soTien)})`:''}, chi thực tế <b>${tien(d.soTien)}</b> ⇒ ${c>0?`Công ty <b>chi thêm ${tien(c)}</b>`:`người tạm ứng <b>nộp lại ${tien(-c)}</b> (hoặc hoàn ứng tiếp bằng hoá đơn khác)`}.</div>`; }
function luongHtml(d){ const ds=d.status==='nhap'||!d.luong||!d.luong.length?luongTT(d):d.luong;
  return `<div class="luong-ky">${ds.map((b,i)=>{ const ht=d.status==='trinh'&&i===d.buoc, xong=!!b.ky;
    return `<div class="lk ${xong?'xong':ht?'dang':''}"><span class="lk-ic">${xong?'✓':ht?'⏳':i+1}</span><div style="min-width:0;flex:1"><b>${esc(tenNg(b.u))}</b> – ${esc(BUOC_TT[b.vai])}
      <div>${xong?`${b.vai==='goc'?'📦 Đã gửi':'Đã ký'} ${gioVN(b.ky.at)}${b.ky.yk?` · “${esc(b.ky.yk)}”`:''}`:ht?(b.vai==='goc'?'Chờ người lập gửi hồ sơ gốc':'Đang chờ ký'):'Chưa tới lượt'}</div></div>${xong&&urlAnToan(b.ky.anh)?`<img src="${urlAnToan(b.ky.anh)}" alt="">`:''}</div>`; }).join('')}
    ${d.status==='dachi'||d.status==='duyet'?`<div class="lk ${d.status==='dachi'?'xong':'dang'}"><span class="lk-ic">${d.status==='dachi'?'✓':'⏳'}</span><div style="flex:1"><b>Kế toán</b> – ${d.loai==='hu'?'quyết toán tạm ứng':'chi tiền'}<div>${d.chi?ngayVN(d.chi.ngay)+' – '+esc(d.chi.cach):'Đang chờ'}</div></div></div>`:''}</div>`; }

/* hộp "Việc của bạn" */
function hanhDongTT(d){ const h=[], me=S.me, b=buocHT(d), laND=d.nguoiTao===me;
  if(d.status==='nhap'&&laND) h.push(`<div>Bản nháp – chưa trình.</div><div class="hang"><button class="nut to" onclick="dongNgan();moLapTT(null,'${d.id}')">✏️ Sửa</button><button class="nut chinh to" onclick="trinhTT('${d.id}')">✍️ Ký & trình</button><button class="nut to" onclick="xoaTT('${d.id}')">Xoá nháp</button></div>`);
  if(buocKyLaiTT(d)>=0) h.push(`<div>Bạn đã ký – <b>${esc(tenNg(buocHT(d).u))}</b> chưa ký. Thấy sai thì huỷ chữ ký để ký lại.</div><div class="hang"><button class="nut to" onclick="kyLaiTT('${d.id}')">✍️ Huỷ chữ ký để ký lại</button></div>`);
  if(duocThuHoiTT(d)) h.push(`<div>Đang chờ <b>${esc(tenNg(buocHT(d).u))}</b>. Chọn nhầm người / cần sửa nội dung, tệp: thu hồi về nháp, sửa xong ký & trình lại.</div><div class="hang"><button class="nut to" onclick="thuHoiTT('${d.id}')">↩ Thu hồi để sửa</button></div>`);
  if(d.status==='tralai'&&laND&&d.traLai&&d.traLai.giu) h.push(hopBoSungTT(d));
  else if(d.status==='tralai'&&laND) h.push(`<div class="kiem do">↩ <b>${esc(tenNg(d.traLai.u))}</b> trả lại: ${esc(d.traLai.ly)}</div><div class="hang"><button class="nut chinh to" onclick="dongNgan();moLapTT(null,'${d.id}')">✏️ Sửa & trình lại</button><button class="nut to" onclick="huyTT('${d.id}')">Huỷ đề nghị</button></div>`);
  if(b&&b.u===me&&b.vai==='goc') h.push(`<div class="kiem cam">📦 <b>Gửi bộ hồ sơ gốc</b> (hoá đơn, chứng từ bản giấy) cho <b>phòng kế toán</b>, rồi bấm nút dưới đây. Chưa bấm thì đề nghị chưa chuyển sang kế toán.</div>
      <div class="hang"><button class="nut chinh to" onclick="guiGocTT('${d.id}')">📦 Đã gửi hồ sơ gốc cho phòng kế toán</button></div>`);
  else if(b&&b.u===me){ const kt=b.vai==='kt', ds=d.hoaDon||[], trung=ds.filter(x=>trungHD(x,d.id)).length, t=tongHD(d), lech=d.loai!=='tu'&&t&&Math.abs(t-(+d.soTien||0))>=1;
    h.push(`<div><b>${esc(tenNg(d.nguoiTao))}</b> trình bạn ${kt?'kiểm tra chứng từ':'ký duyệt'} (${esc(BUOC_TT[b.vai])}).</div>
      ${d.daBoSung?`<div class="kiem xanh">✅ Người lập đã bổ sung theo yêu cầu trả lại (${gioVN(d.daBoSung.at)}): “${esc(d.daBoSung.ly)}”</div>`:''}${d.traLai&&d.status==='trinh'?`<div class="kiem do">↩ <b>${esc(tenNg(d.traLai.u))}</b> trả lại để anh/chị xem và ký lại: ${esc(d.traLai.ly)}</div>`:''}
      ${kt||b.vai==='ktt'?`<div class="kiem-tt">${d.loai==='tu'?'<div>• Tạm ứng: chưa cần hoá đơn.</div>':`<div>• Hoá đơn: <b>${ds.length+(d.files.hoaDon||[]).length}</b>${ds.length?' · tổng '+tien(t):''}</div>`}
        ${lech?`<div class="chu-do">• Tổng hoá đơn lệch ${tien(Math.abs(t-(+d.soTien||0)))} so với số đề nghị</div>`:''}${trung?`<div class="chu-do">• ${trung} hoá đơn TRÙNG với đề nghị khác</div>`:ds.length?'<div>• Không trùng hoá đơn đã đề nghị</div>':''}
        ${d.loai!=='tu'&&!ds.length&&!(d.files.hoaDon||[]).length?'<div class="chu-do">• Chưa có hoá đơn</div>':''}${nguonHDTT(ds)}${ghiGocTT(d)}</div>`:''}
      <textarea id="tt-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc) – ví dụ: Đồng ý, thanh toán trong tuần"></textarea>
      <div class="hang"><button class="nut chinh to" onclick="kyTT('${d.id}')">✍️ ${kt?'Đã kiểm tra – ký':'Ký duyệt'}</button><button class="nut to" onclick="traLaiTT('${d.id}')">↩ ${kt?'Trả lại / yêu cầu bổ sung':'Trả lại'}</button></div>`); }
  else if(b&&laND) h.push(`<div>Đang chờ <b>${esc(tenNg(b.u))}</b> (${esc(BUOC_TT[b.vai])}).</div><button class="nut to" onclick="nhacTT('${d.id}')">🔔 Nhắc</button>`);
  if(d.status==='duyet'&&laNguoiChi(d)) h.push(`<div>Đã duyệt đủ. ${d.loai==='hu'?'Quyết toán tạm ứng':'Chi tiền'} cho <b>${esc(d.ncc||tenNg(d.nguoiTao))}</b>: <b>${tien(d.soTien)}</b>.</div><button class="nut chinh to" onclick="moChiTT('${d.id}')">✅ ${d.loai==='hu'?'Quyết toán':'Đánh dấu đã chi'}</button>`);
  else if(d.status==='duyet'&&laND) h.push('<div>Đã duyệt đủ, chờ kế toán chi.</div>');
  if(choHU(d)&&laND){ const hu=dangHU(d); h.push(`<div>Bạn còn nợ Công ty <b>${tien(conNoTU(d))}</b>. ${quaHanHU(d)?`<b class="chu-do">Quá hạn hoàn ứng ${soNgay(d.hanHU,homNay())} ngày.</b>`:`Hạn hoàn ứng <b>${ngayVN(d.hanHU)}</b>.`} ${hu?`Đang có đề nghị hoàn ứng <a onclick="moTT('${hu.id}')">${esc(hu.so||'(nháp)')}</a>.`:'Lập hoàn ứng kèm hoá đơn chi thực tế; tiền không dùng hết thì nộp lại kế toán.'}</div>${hu?'':`<button class="nut chinh to" onclick="lapHoanUng('${d.id}')">↩ Lập hoàn ứng</button>`}`); }
  if(choHU(d)&&laNguoiChi(d)&&!laND) h.push(`<div>${esc(tenNg(d.nguoiTao))} còn nợ <b>${tien(conNoTU(d))}</b> tạm ứng.</div><button class="nut to" onclick="moNopLaiTU('${d.id}')">💵 Ghi nhận nộp lại tiền</button>`);
  if(['trinh','duyet'].includes(d.status)&&(laND||(b&&b.u===me)||laNguoiChi(d))) h.push(`<div class="hang"><label class="nut to">🧾 Bổ sung hoá đơn<input type="file" multiple accept=".xml,.pdf,image/*" class="an" onchange="boSungTT('${d.id}','hoaDon',this.files)"></label><button class="nut to" onclick="boSungHDTay('${d.id}')">⌨️ Nhập tay hoá đơn</button><label class="nut to">📎 Bổ sung chứng từ<input type="file" multiple class="an" onchange="boSungTT('${d.id}','chungTu',this.files)"></label></div>`);
  return h.length?`<div class="cv-viec"><h3>Việc của bạn</h3>${h.join('<div class="cach"></div>')}</div>`:''; }

/* ---------- THAO TÁC ---------- */
/* bản 258 (anh 15/12/2026: "tất cả từ công văn, tờ trình, đề nghị nếu luồng phải ký thì phải up file pdf"): MÁY CHỦ cũng chặn – chuyển sang
   'trinh' (trình ký) mà chưa có PDF giấy đề nghị / PDF tờ trình ⇒ từ chối (công văn đã chặn từ bản 143 ở loiGhiCV). Gọi từ loiTaoMuc. */
function loiPdfTrinhVB(k,v,vc){ if(!v||typeof v!=='object'||v.status!=='trinh') return ''; if(vc&&typeof vc==='object'&&vc.status==='trinh') return '';
  const f=v.files||{};
  if(k==='dntt'&&!(f.deNghi||[]).some(laPdf)) return 'Cần đính kèm file PDF giấy đề nghị trước khi trình ký';
  if(k==='ttr'&&!(f.toTrinh||[]).some(laPdf)) return 'Cần đính kèm file PDF tờ trình trước khi trình ký';
  return ''; }
function trinhTT(id){ const d=DN(id); if(!pdfTen(d.files.deNghi)){ toast('Cần tải file PDF giấy đề nghị'); return; }
  if(chuaXNHD(d)>=0){ toast('Còn hoá đơn chưa kiểm & xác nhận – xác nhận xong mới trình được'); xnHDBS(id,chuaXNHD(d)); return; }   /* bản 295 */
  if(!d.so) d.so=`${soMoi(d.dv,'tt')}/ĐNTT-${d.dv}`; d.luong=luongTT(d); d.buoc=0; d.tepKy=null; kyTT(id); }
async function kyTT(id){ const d=DN(id), b=d.luong[d.buoc]; if(!b||b.u!==S.me){ toast('Chưa tới lượt bạn ký'); return; }
  UI.ttYK=($('#tt-yk')?.value||'').trim().slice(0,300); let p=d.tepKy||pdfDau(d.files.deNghi)||pdfTen(d.files.deNghi);
  if(!p){ if(d.buoc===0){ toast('Tải file PDF giấy đề nghị rồi mới ký & trình'); return; }
    hoi('Đề nghị này chưa có file PDF nên không có chỗ ký (app không tự tạo phiếu ký). Trả lại người lập để tải file PDF lên?',()=>xongTraLaiTT(id,'Bổ sung file PDF giấy đề nghị để ký')); return; }
  try{ p=await damBaoPdf(p,['Giấy đề nghị '+LOAI_TT[d.loai][1].toLowerCase(), 'Số: '+(d.so||'……'), 'Người đề nghị: '+tenNg(d.nguoiTao)+' – '+tenNgan(O(d.org)), 'Nội dung: '+(d.noiDung||''), 'Số tiền: '+tien(d.soTien), d.ncc?'Người nhận tiền: '+d.ncc:'']); }
  catch(e){ toast('Không mở được file PDF: '+e.message); return; }
  moKyChung({key:'tt:'+id, vb:{trich:d.noiDung,dienGiai:d.dienGiai}, canPdf:true, mau:MAU_CHO_PDF, nut:d.buoc===0?'Ký & trình':'Ký duyệt', pdfKho:p.kho, pdfTen:p.ten, xong:dat=>xongKyTT(id,dat)}); }
function xongKyTT(id,dat){ const d=DN(id), b=d.luong[d.buoc], yk=d.buoc===0?'':UI.ttYK; UI.ttYK='';
  b.ky={at:dat.at, anh:dat.anh, yk, pdf:!!dat.tep, tep:dat.tep||null}; d.daBoSung=null; if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); }
  ghiTT(d,(d.buoc===0?'Ký & trình':b.vai==='goc'?'📦 Đã gửi hồ sơ gốc cho phòng kế toán':'Ký duyệt – '+BUOC_TT[b.vai])+(yk?': '+yk:'')+(dat.tep?' (trên '+dat.tep.ten+')'+chuTrangKy(dat):''));
  d.buoc++; d.traLai=null;
  if(d.buoc>=d.luong.length){ d.status='duyet'; baoTin([...nguoiChiTT(d),d.nguoiTao],'tt',`Đề nghị ${d.so} đã duyệt đủ – chờ ${d.loai==='hu'?'quyết toán':'chi'} ${tien(d.soTien)}: ${d.noiDung}`,{k:'tt',id}); toast('Đã duyệt đủ – chuyển kế toán chi'); }
  else { d.status='trinh'; const t=d.luong[d.buoc];
    if(t.vai==='goc'){ if(t.u!==S.me) baoTin([t.u],'tt',`${tenNg(S.me)} đã duyệt đề nghị ${d.so} – gửi hồ sơ gốc cho phòng kế toán rồi bấm “📦 Đã gửi hồ sơ gốc”`,{k:'tt',id}); toast(t.u===S.me?'Đã ký – gửi hồ sơ gốc cho phòng kế toán rồi bấm “📦 Đã gửi hồ sơ gốc”':'Đã ký – chờ người lập gửi hồ sơ gốc'); }
    else { baoTin([t.u],'tt',`${tenNg(b.vai==='goc'?d.nguoiTao:S.me)} ${b.vai==='goc'?'đã gửi hồ sơ gốc và trình':'trình'} bạn ${t.vai==='kt'?'kiểm tra chứng từ':'ký duyệt'} đề nghị ${LOAI_TT[d.loai][1].toLowerCase()} ${tien(d.soTien)}: ${d.noiDung}`,{k:'tt',id}); toast((b.vai==='goc'?'Đã ghi nhận gửi hồ sơ gốc':'Đã ký')+' – chuyển '+tenNg(t.u)); } }
  UI.ttLoc='tatca'; UI.ttSo=d.dv; luu(); if(location.hash!=='#thanhtoan'){ location.hash='#thanhtoan'; setTimeout(()=>moTT(id),60); } else lamMoiTT(id); }
/* ---------- TRẢ LẠI (bản 84, anh chốt 07/12/2026) ----------
   Chọn LÝ DO ⇒ quyết định phải làm lại tới đâu: chỉ sai / thiếu hoá đơn, chứng từ ⇒ người lập chỉ bổ sung rồi gửi lại, GIỮ chữ ký,
   đề nghị về thẳng người đã trả lại; sai số tiền / giấy đề nghị / khác ⇒ sửa đề nghị (PDF mới), ký lại từ đầu.
   Trả về: người lập (mặc định) hoặc 1 cấp đã ký trước (cấp đó ký lại, các cấp trước giữ nguyên). Ô Ý kiến điền sẵn vào lý do. */
const LY_TL = {goc:['📦','Chưa nhận hồ sơ gốc',1], hd:['🧾','Hoá đơn sai / thiếu',1], ct:['📎','Thiếu chứng từ kèm',1], tien:['💵','Sai số tiền / người nhận',0], dn:['📄','Giấy đề nghị sai mẫu / thiếu thông tin',0], khac:['✏️','Lý do khác',0]};
let TL={};
const giuKyTL = () => TL.ly.length>0 && TL.ly.every(k=>LY_TL[k][2]);
function traLaiTT(id){ TL={id, ly:[], gc:($('#tt-yk')?.value||'').trim(), ve:'nd'}; veTraLaiTT(); }
function docTraLaiTT(){ if($('#tl-gc')) TL.gc=$('#tl-gc').value; if($('#tl-ve')) TL.ve=$('#tl-ve').value; }
function veTraLaiTT(){ const d=DN(TL.id), ten=tenNg(d.nguoiTao), daKy=(d.luong||[]).map((b,i)=>({b,i})).filter(x=>x.i<d.buoc&&x.b.vai!=='nd'&&x.b.ky), giu=giuKyTL(), tra=d.luong[d.buoc];
  const kyGiu=(d.luong||[]).filter((b,i)=>i<d.buoc&&b.ky).map(b=>esc(tenNg(b.u))).join(', ');
  const hq = TL.ve!=='nd' ? `Chuyển lại <b>${esc(tenNg(d.luong[+TL.ve].u))}</b> xem và ký lại. Chữ ký từ bước đó trở đi bị huỷ, các bước trước giữ nguyên.`
    : giu ? `${esc(ten)} chỉ cần <b>${TL.ly.map(k=>({goc:'gửi lại hồ sơ gốc',hd:'bổ sung / thay hoá đơn',ct:'bổ sung chứng từ'})[k]).filter(Boolean).join(', ')}</b> rồi bấm Gửi lại – <b>giữ nguyên chữ ký</b>${kyGiu?' của '+kyGiu:''}, đề nghị về thẳng ${tra&&tra.u===S.me?'anh/chị':esc(tenNg(tra.u))}, không phải làm lại đề nghị.`
    : TL.ly.length ? `${esc(ten)} phải <b>sửa giấy đề nghị (tải file PDF mới)</b> và trình lại – <b>các chữ ký đã có bị huỷ</b>, ký lại từ đầu.` : 'Chọn lý do để app biết người lập phải sửa tới đâu.';
  hopNho(`<div class="hoi-noi"><b>↩ Trả lại đề nghị ${esc(d.so||'')}</b><div>${esc(d.noiDung||'')} – ${tien(d.soTien)}</div></div>
    <label class="nhan-o">Lý do (chọn 1 hoặc nhiều)</label><div class="hang tl-ly">${Object.entries(LY_TL).map(([k,[ic,t]])=>`<button class="nut ${TL.ly.includes(k)?'chinh':''}" onclick="docTraLaiTT();TL.ly=TL.ly.includes('${k}')?TL.ly.filter(x=>x!=='${k}'):TL.ly.concat(['${k}']);veTraLaiTT()">${ic} ${t}</button>`).join('')}</div>
    <label class="nhan-o">Ghi rõ cần sửa gì</label><textarea id="tl-gc" class="o-lon" rows="2" placeholder="Ví dụ: Hoá đơn số 318 sai MST người mua – xin hoá đơn điều chỉnh">${esc(TL.gc)}</textarea>
    ${daKy.length?`<label class="nhan-o">Trả về</label><select id="tl-ve" class="o-nhap" onchange="docTraLaiTT();veTraLaiTT()"><option value="nd">${esc(ten)} – người đề nghị</option>${daKy.map(x=>`<option value="${x.i}" ${TL.ve==String(x.i)?'selected':''}>${esc(tenNg(x.b.u))} – ${esc(BUOC_TT[x.b.vai])} (ký lại)</option>`).join('')}</select>`:''}
    <div class="kiem ${TL.ly.length||TL.ve!=='nd'?'':'cam'}" style="margin-top:8px">${hq}</div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongTLTT()">↩ Trả lại</button></div>`); }
function xongTLTT(){ docTraLaiTT(); const gc=(TL.gc||'').trim().slice(0,500); if(!TL.ly.length&&!gc){ toast('Chọn lý do hoặc ghi rõ cần sửa gì'); return; }
  if(TL.ly.includes('khac')&&!gc){ toast('Ghi rõ lý do khác'); return; }
  const ly=[...TL.ly.filter(k=>k!=='khac').map(k=>LY_TL[k][1]), gc].filter(Boolean).join(' – ');
  dongHopNho(); xongTraLaiTT(TL.id, ly, {ve:TL.ve, giu:TL.ve==='nd'&&giuKyTL(), lyDo:TL.ly.slice()}); }
function xongTraLaiTT(id,ly,o){ o=o||{}; const d=DN(id), at=bayGio(), tu=d.buoc; d.daBoSung=null;
  if(o.ve!=null&&o.ve!=='nd'){ const j=+o.ve, t=d.luong[j]; for(let k=j;k<d.luong.length;k++) d.luong[k].ky=null;
    const truoc=d.luong.slice(0,j).reverse().find(b=>b.ky&&b.ky.tep); d.tepKy=truoc?truoc.ky.tep:null; huyBanKy(d,d.tepKy,ly); d.buoc=j; d.status='trinh'; d.traLai={u:S.me,ly,at,lyDo:o.lyDo||[],ve:j};
    baoTin([t.u],'tt',`${tenNg(S.me)} trả lại đề nghị ${d.so} để anh/chị xem và ký lại: ${ly}`,{k:'tt',id}); if(d.nguoiTao!==t.u) baoTin([d.nguoiTao],'tt',`${tenNg(S.me)} trả lại đề nghị ${d.so} cho ${tenNg(t.u)}: ${ly}`,{k:'tt',id});
    ghiTT(d,`Trả lại ${tenNg(t.u)} (${BUOC_TT[t.vai]}): ${ly}`); lamMoiTT(id); toast('Đã trả lại '+tenNg(t.u)); return; }
  d.status='tralai'; d.traLai={u:S.me,ly,at,lyDo:o.lyDo||[],giu:!!o.giu,buocTra:tu};
  if(!o.giu){ d.buoc=0; d.tepKy=null; (d.luong||[]).forEach(b=>b.ky=null); huyBanKy(d,null,ly); }
  baoTin([d.nguoiTao],'tt',o.giu?`${tenNg(S.me)} trả lại đề nghị ${d.so} – chỉ cần bổ sung hoá đơn / chứng từ rồi gửi lại: ${ly}`:`${tenNg(S.me)} trả lại đề nghị ${d.so}: ${ly}`,{k:'tt',id});
  ghiTT(d,'Trả lại'+(o.giu?' – chỉ bổ sung, giữ chữ ký':'')+': '+ly); lamMoiTT(id); toast('Đã trả lại người đề nghị'); }
/* người lập: trả lại vì hoá đơn / chứng từ ⇒ chỉ bổ sung, giữ chữ ký, gửi lại thẳng người đã trả */
function hopBoSungTT(d){ const tl=d.traLai, t=d.luong[Math.min(tl.buocTra,d.luong.length-1)], f=d.files||{}, bo=(k,ds)=>ds.map((x,i)=>`<span class="nhan den">📎 ${esc(x.ten)} <a onclick="xoaTepBS('${d.id}','${k}',${i})" aria-label="Bỏ tệp">✕</a></span>`).join('');
  return `<div class="kiem do">↩ <b>${esc(tenNg(tl.u))}</b> trả lại: ${esc(tl.ly)}</div>
    <div>Chỉ cần <b>bổ sung / thay hoá đơn, chứng từ</b> – không phải làm lại đề nghị, chữ ký đã có được giữ nguyên. Xong bấm <b>Gửi lại</b>, đề nghị về thẳng <b>${esc(tenNg(t.u))}</b>.</div>
    ${d.loai!=='tu'?`<div style="margin-top:6px"><b>Hoá đơn</b> (bấm ✕ để bỏ hoá đơn sai)</div>${bangHD(d,`xoaHDBS.bind(null,'${d.id}')`,`xnHDBS.bind(null,'${d.id}')`)}${(f.hoaDon||[]).length?`<div class="hang" style="margin-top:4px">${bo('hoaDon',f.hoaDon)}</div>`:''}`:''}
    ${(f.chungTu||[]).length?`<div style="margin-top:6px"><b>Chứng từ kèm</b></div><div class="hang">${bo('chungTu',f.chungTu)}</div>`:''}
    <div class="hang" style="margin-top:6px">${d.loai!=='tu'?`<label class="nut to">🧾 Thêm hoá đơn<input type="file" multiple accept=".xml,.pdf,image/*" class="an" onchange="boSungTT('${d.id}','hoaDon',this.files)"></label><button class="nut to" onclick="boSungHDTay('${d.id}')">⌨️ Nhập tay hoá đơn</button>`:''}<label class="nut to">📎 Thêm chứng từ<input type="file" multiple class="an" onchange="boSungTT('${d.id}','chungTu',this.files)"></label></div>
    <div class="hang" style="margin-top:6px"><button class="nut chinh to" onclick="guiLaiBSTT('${d.id}')">📤 Gửi lại ${esc(tenNg(t.u))}</button><button class="nut to" onclick="suaCaTT('${d.id}')">✏️ Sửa cả đề nghị (ký lại từ đầu)</button><button class="nut to" onclick="huyTT('${d.id}')">Huỷ đề nghị</button></div>`; }
function xoaHDBS(id,i){ const d=DN(id), h=(d.hoaDon||[])[i]; if(!h) return; hoi(`Bỏ hoá đơn ${h.kyHieu?h.kyHieu+' – ':''}${h.so} (${tien(h.tien)})?`,()=>{ d.hoaDon.splice(i,1); ghiTT(d,'Bỏ hoá đơn số '+h.so); lamMoiTT(id); }); }
function xoaTepBS(id,k,i){ const d=DN(id), x=(d.files[k]||[])[i]; if(!x) return; hoi(`Bỏ tệp “${x.ten}”?`,()=>{ d.files[k].splice(i,1); ghiTT(d,'Bỏ tệp '+x.ten); lamMoiTT(id); }); }
function guiLaiBSTT(id){ const d=DN(id), tl=d.traLai; if(!tl||!tl.giu||d.status!=='tralai') return; const j=Math.min(tl.buocTra,d.luong.length-1), t=d.luong[j];
  if(d.loai!=='tu'&&tl.lyDo.includes('hd')&&!(d.hoaDon||[]).length&&!(d.files.hoaDon||[]).length){ toast('Chưa có hoá đơn nào – thêm hoá đơn rồi gửi lại'); return; }
  for(let k=j;k<d.luong.length;k++) d.luong[k].ky=null; d.status='trinh'; d.buoc=j; d.daBoSung={ly:tl.ly,at:bayGio()}; d.traLai=null;
  if((tl.lyDo||[]).includes('goc')){ d.daBoSung.goc=bayGio(); ghiTT(d,'📦 Đã gửi lại hồ sơ gốc cho phòng kế toán'); }   /* bản 297 */
  baoTin([t.u],'tt',`${tenNg(S.me)} đã bổ sung đề nghị ${d.so} theo yêu cầu – mời anh/chị ${t.vai==='kt'?'kiểm tra':'ký'} tiếp`,{k:'tt',id});
  ghiTT(d,'Đã bổ sung theo yêu cầu – gửi lại '+tenNg(t.u)); lamMoiTT(id); toast('Đã gửi lại '+tenNg(t.u)); }
function suaCaTT(id){ hoi('Sửa cả đề nghị thì các chữ ký đã có bị huỷ, phải ký lại từ đầu. Tiếp tục?',()=>{ const d=DN(id); d.traLai.giu=false; d.buoc=0; d.tepKy=null; (d.luong||[]).forEach(b=>b.ky=null); huyBanKy(d,null,'Sửa cả đề nghị');
  ghiTT(d,'Chọn sửa cả đề nghị – ký lại từ đầu'); luu(); dongNgan(); moLapTT(null,id); }); }
function nhacTT(id){ const d=DN(id), b=buocHT(d); if(!b) return; baoTin([b.u],'tt',`${tenNg(S.me)} nhắc ký duyệt đề nghị ${d.so} – ${tien(d.soTien)}`,{k:'tt',id}); ghiTT(d,'Nhắc '+tenNg(b.u)); lamMoiTT(id); toast('Đã nhắc '+tenNg(b.u)); }
function xoaTT(id){ hoi('Xoá bản nháp này?',()=>{ const tr=boThungRac('dntt',DN(id)); S.dntt=S.dntt.filter(d=>d.id!==id); luu(); dongNgan(); ve(); toastHoanTac('Đã xoá bản nháp',tr); }); }
/* bản 249 (anh 15/12/2026 "thêm cả ba" – sau thu hồi công văn bản 247): người lập THU HỒI về nháp khi chưa ai khác ký / duyệt ⇒ sửa (người ký, nội dung, tệp) rồi trình lại.
   Chữ ký của chính người lập bị bỏ (bản đã ký đánh dấu Đã huỷ), báo người đang được chờ. Máy chủ: chỉ kiểm chữ ký MỚI (kiemKy) – bỏ chữ ký không cần quyền thêm. */
/* bản 260 (anh 15/12/2026: "kiểm tra xem mọi văn bản đều có thể thu hồi nếu chưa được duyệt"): thu hồi được tới khi DUYỆT CUỐI – chữ ký / ý kiến
   của người đã duyệt giữa chừng bị huỷ (hỏi xác nhận, báo cả họ lẫn người đang được chờ). */
/* bản 266 (anh 15/12/2026: "mặc định ai ký rồi xem lại nếu sai có thể huỷ để ký lại"): người vừa ký / đồng ý ở bước trước, khi người kế tiếp
   CHƯA xử lý, tự huỷ chữ ký của mình để ký lại – luồng lùi về đúng bước đó, báo người kế tiếp. */
const buocKyLaiTT = d => { if(!d||d.status!=='trinh'||d.buoc<2||d.traLai) return -1; const i=d.buoc-1, b=d.luong[i], sau=d.luong[d.buoc]; return b&&b.ky&&b.u===S.me&&sau&&!sau.ky ? i : -1; };
function kyLaiTT(id){ hoi('Huỷ chữ ký của bạn để ký lại? Người kế tiếp chưa ký nên chưa ảnh hưởng ai.',()=>{ const d=DN(id), i=buocKyLaiTT(d); if(i<0) return; const sau=d.luong[d.buoc];
  d.luong[i].ky=null; d.buoc=i; const truoc=d.luong.slice(0,i).reverse().find(b=>b.ky&&b.ky.tep); d.tepKy=truoc?truoc.ky.tep:null; huyBanKy(d,d.tepKy,'Người ký huỷ để ký lại');
  if(sau.u!==S.me) baoTin([sau.u],'tt',`${tenNg(S.me)} huỷ chữ ký để ký lại – tạm chưa tới lượt bạn: ${d.noiDung}`,{k:'tt',id}); ghiTT(d,'Huỷ chữ ký để ký lại'); lamMoiTT(id); toast('Đã huỷ chữ ký – bấm ký lại'); }); }
const duocThuHoiTT = d => !!d && d.status==='trinh' && d.nguoiTao===S.me && !!buocHT(d) && buocHT(d).u!==S.me;
function thuHoiTT(id){ const d0=DN(id); if(!duocThuHoiTT(d0)) return; const da=(d0.luong||[]).filter(b=>b.ky&&b.u!==S.me).map(b=>b.u);
  hoi(`Thu hồi đề nghị về nháp để sửa?${da.length?` Chữ ký đã có của ${da.map(tenNg).join(', ')} sẽ bị huỷ, trình lại phải ký lại từ đầu.`:' Chữ ký của bạn trên bản đã trình sẽ bị huỷ, sửa xong ký & trình lại.'}`, ()=>{ const d=DN(id); if(!duocThuHoiTT(d)) return;
  const bao=[...new Set([buocHT(d).u, ...(d.luong||[]).filter(b=>b.ky).map(b=>b.u)])].filter(u=>u&&u!==S.me);
  (d.luong||[]).forEach(b=>b.ky=null); d.buoc=0; d.tepKy=null; d.traLai=null; d.daBoSung=null; huyBanKy(d,null,'Người lập thu hồi để sửa'); d.status='nhap';
  baoTin(bao,'tt',`${tenNg(S.me)} đã thu hồi đề nghị ${d.so||''} để sửa – không cần xử lý: ${d.noiDung}`,{k:'tt',id}); ghiTT(d,'Thu hồi về nháp để sửa'+(da.length?' – huỷ chữ ký của '+da.map(tenNg).join(', '):'')); lamMoiTT(id); toast('Đã thu hồi về nháp – bấm ✏️ Sửa, xong ký & trình lại'); }); }
function huyTT(id){ hoiLyDo('Lý do huỷ đề nghị?', ly=>{ const d=DN(id); d.status='huy'; ghiTT(d,'Huỷ: '+ly); lamMoiTT(id); }); }
function moChiTT(id){ const d=DN(id); hopNho(`<div class="hoi-noi"><b>${d.loai==='hu'?'Quyết toán tạm ứng':'Đánh dấu đã chi'} – ${esc(d.so)}</b><div>${esc(d.noiDung)} · <b>${tien(d.soTien)}</b></div></div>
    <label class="nhan-o">Hình thức</label><div class="hang" id="chi-cach">${['Chuyển khoản','Tiền mặt','Bù trừ tạm ứng'].map((k,i)=>`<button class="nut ${i===0?'chinh':''}" onclick="[...this.parentNode.children].forEach(b=>b.classList.remove('chinh'));this.classList.add('chinh')">${k}</button>`).join('')}</div>
    <label class="nhan-o">Ngày</label><input id="chi-ngay" type="date" class="o-nhap" value="${homNay()}">
    <label class="nhan-o">Ghi chú (số UNC, phiếu chi…)</label><input id="chi-gc" class="o-nhap">
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongChiTT('${id}')">Xác nhận</button></div>`); }
function xongChiTT(id){ const d=DN(id), cach=$('#chi-cach .chinh').textContent, ngay=$('#chi-ngay').value||homNay(), gc=$('#chi-gc').value.trim().slice(0,120); dongHopNho();
  d.status='dachi'; d.chi={u:S.me,at:bayGio(),cach,ngay,gc}; if(d.loai==='tu') d.hanHU=ngayCong(ngay,hanHU());
  const tu=d.loai==='hu'&&DN(d.tuUng); if(tu){ const con=conNoTU(tu); if(con<=0){ tu.daHoan={id:d.id,at:bayGio()}; ghiTT(tu,'Đã hoàn ứng đủ bằng đề nghị '+d.so); } else { ghiTT(tu,`Hoàn ứng một phần bằng ${d.so} (${tien(d.soTien)}) – còn nợ ${tien(con)}`); baoTin([tu.nguoiTao],'tt',`Tạm ứng ${tu.so} còn nợ ${tien(con)} sau hoàn ứng ${d.so} – nộp lại tiền thừa hoặc hoàn ứng tiếp`,{k:'tt',id:tu.id}); } }
  baoTin([d.nguoiTao],'tt',`Đề nghị ${d.so} đã ${d.loai==='hu'?'quyết toán':'chi'} ${tien(d.soTien)} (${cach})`+(d.loai==='tu'?` – hạn hoàn ứng ${ngayVN(d.hanHU)}`:''),{k:'tt',id});
  ghiTT(d,(d.loai==='hu'?'Quyết toán':'Đã chi')+` – ${cach}, ngày ${ngayVN(ngay)}${gc?' · '+gc:''}`); lamMoiTT(id); toast('Đã ghi nhận'); }
function boSungTT(id,loai,files){ const d=DN(id), n=files.length; if(!n) return;
  if(loai==='hoaDon') themTepHD(files,d,()=>{ ghiTT(d,`Bổ sung ${n} tệp hoá đơn`); lamMoiTT(id); });
  else { d.files.chungTu=(d.files.chungTu||[]).concat([...files].map(ganTep)); ghiTT(d,`Bổ sung ${n} chứng từ`); lamMoiTT(id); } }
function boSungHDTay(id){ hopNhapHD(h=>{ const d=DN(id); d.hoaDon=(d.hoaDon||[]).concat([h]); const tr=trungHD(h,id); if(tr) toast('⚠️ Hoá đơn '+h.so+' đã có ở đề nghị '+tr.so); ghiTT(d,'Nhập tay hoá đơn số '+h.so); lamMoiTT(id); }); }
function lapHoanUng(id){ const tu=DN(id); dongNgan(); moLapTT({loai:'hu', tuUng:id, noiDung:'Hoàn ứng: '+tu.noiDung.replace(/^Tạm ứng[:\s]*/i,''), soTien:conNoTU(tu)||tu.soTien, ncc:tu.ncc}); }

/* ---------- LẬP / SỬA ĐỀ NGHỊ ---------- */
let LT={};
function moLapTT(pre,id){ const cu=id?DN(id):null, me=toi();
  LT=cu?JSON.parse(JSON.stringify(cu)):Object.assign({id:null,loai:'tt',noiDung:'',soTien:null,ncc:'',hanTT:'',tuUng:null,org:me.org,dv:soToi(),nguoiTao:S.me,files:{deNghi:[],hoaDon:[],chungTu:[]},hoaDon:[]},pre||{});
  if(cfgKyChon().tt&&!(LT.kyChon&&dsKyChon(LT.dv).includes(LT.kyChon))) LT.kyChon=kyMacDinh('tt',LT.dv);   /* bản 294 */
  veLapTT(); }
function docLapTT(){ const g=k=>$('#lt-'+k); if(g('nd')) LT.noiDung=g('nd').value; if(g('dg')) LT.dienGiai=g('dg').value; if(g('tien')) LT.soTien=docSo(g('tien').value); if(g('ncc')) LT.ncc=g('ncc').value; if(g('han')) LT.hanTT=g('han').value; if(g('tu')) LT.tuUng=g('tu').value||null; if(g('ky')) LT.kyChon=g('ky').value||null; }
/* bản 118 (anh góp ý 08/12/2026: "chữ nhiều quá rối, thấy được luôn luồng duyệt"): hộp Lập gom 2 khối, luồng duyệt lên ĐẦU hộp (tự đổi khi gõ số tiền),
   chuỗi luồng dùng chung cho ngăn chi tiết (có ✓ đã ký / ⏳ đang chờ). Lời dặn rút còn 1 dòng ngắn. */
const VAI_NGAN_TT = {nd:'Người đề nghị', goc:'Gửi hồ sơ gốc', tp:'Trưởng phòng', kt:'Kế toán', ktt:'KT trưởng', gd:'Lãnh đạo', cap1:'GĐ cấp 1', tct:'Ban TGĐ'};
const tenLB = u => { const n=(U(u)||{}).name||''; return n.split(' ').slice(-2).join(' '); };
/* bản 119: chuỗi luồng dùng chung (tờ trình, đề xuất) – ds=[{c:'xong|dang|thieu|do',so,ten,vai,title}] */
function chuoiLB(ds,ghi){ return `<div class="lb-dau"><b>🔀 Luồng duyệt</b>${ghi?` <span class="lb-ghi">· ${ghi}</span>`:''}</div><div class="lb-ds">${ds.map(x=>`<span class="lb ${x.c||''}" title="${esc(x.title||'')}"><span class="lb-so">${x.so}</span><span class="lb-chu"><b>${esc(x.ten)}</b><span>${esc(x.vai)}</span></span></span>`).join('<span class="lb-mui">›</span>')}</div>`; }
function chuoiLuongTT(l,d,xem){ const st=d.status;
  const o=(cls,so,ten,vai,title)=>`<span class="lb ${cls}" title="${esc(title)}"><span class="lb-so">${so}</span><span class="lb-chu"><b>${esc(ten)}</b><span>${esc(vai)}</span></span></span>`;
  const ds=l.map((b,i)=>{ const xong=xem&&!!b.ky, dang=xem&&st==='trinh'&&i===d.buoc;
    return o(xong?'xong':dang?'dang':'', xong?'✓':dang?'⏳':i+1, tenLB(b.u), VAI_NGAN_TT[b.vai]||b.vai, ((U(b.u)||{}).name||'')+' – '+(BUOC_TT[b.vai]||'')+(xong?' · đã ký '+gioVN(b.ky.at):dang?' · đang chờ ký':'')); });
  const chi = xem&&st==='dachi' ? 'xong' : xem&&st==='duyet' ? 'dang' : '';
  ds.push(o(chi, chi==='xong'?'✓':chi==='dang'?'⏳':'💵', 'Kế toán', d.loai==='hu'?'quyết toán':'chi tiền', 'Kế toán '+(d.loai==='hu'?'quyết toán tạm ứng':'chi tiền')));
  const od=O(d.dv), c=(od&&od.trinhTT)||{}, g=[]; if(!xem&&od&&d.dv!=='PT'){ if(capTrenCua(od)&&c.cap1>0&&!l.some(b=>b.vai==='cap1')) g.push(trieuTT(c.cap1)+' thêm GĐ cấp 1'); if(c.tct>0&&!l.some(b=>b.vai==='tct')) g.push(trieuTT(c.tct)+' thêm Ban TGĐ'); }
  const them = g.length ? ` <span class="lb-ghi">· ${g.join(' · ')}</span>` : '';
  return `<div class="lb-dau"><b>🔀 Luồng duyệt</b>${them}</div><div class="lb-ds">${ds.join('<span class="lb-mui">›</span>')}</div>`; }
function doiTienLapTT(el){ const n=docSo(el.value); $('#lt-tien-chu').textContent=n?tien(n):''; LT.soTien=n; const b=$('#lt-luong'); if(b) b.innerHTML=chuoiLuongTT(luongTT(LT),LT); }
function veLapTT(){ const tuDS=(S.dntt||[]).filter(d=>d.nguoiTao===S.me&&choHU(d)), l=luongTT(LT);
  const chip=(k,i,f)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="docLapTT();LT.files.${k}.splice(${i},1);veLapTT()" title="Bỏ tệp">✕</a></span>`;
  const pdf=pdfTen(LT.files.deNghi), hd=(LT.hoaDon||[]).length;
  moHop(`<div class="dau"><h2 style="margin:0">${LT.id?'Sửa':'Lập'} đề nghị thanh toán</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than lt-gon">
    <div class="lt-luong" id="lt-luong">${chuoiLuongTT(l,LT)}</div>
    <div class="lt-khoi"><div class="lt-dau">Thông tin đề nghị</div>
    <div class="hang">${Object.entries(LOAI_TT).map(([k,[ic,t]])=>`<button class="nut ${LT.loai===k?'chinh':''}" onclick="docLapTT();LT.loai='${k}';veLapTT()">${ic} ${t}</button>`).join('')}</div>
    ${cfgKyChon().tt?oKyChon('lt-ky',LT.dv,LT.kyChon,'docLapTT();veLapTT()'):''}
    ${LT.loai==='tu'&&tuDS.length?`<div class="kiem ${tuDS.some(quaHanHU)?'do':'cam'}">💼 Anh/chị đang còn nợ <b>${tien(tuDS.reduce((s,d)=>s+conNoTU(d),0))}</b> tạm ứng (${tuDS.length} khoản${tuDS.some(quaHanHU)?`, <b>${tuDS.filter(quaHanHU).length} quá hạn</b>`:''}) – nên hoàn ứng khoản cũ trước khi tạm ứng mới.</div>`:''}
    ${LT.loai==='hu'?`<label class="nhan-o">Hoàn ứng cho khoản tạm ứng</label>${tuDS.length||LT.tuUng?`<select id="lt-tu" class="o-nhap"><option value="">— chọn khoản tạm ứng —</option>${[...new Set([...tuDS.map(d=>d.id),LT.tuUng].filter(Boolean))].map(DN).filter(Boolean).map(d=>`<option value="${d.id}" ${LT.tuUng===d.id?'selected':''}>${esc(d.so)} – ${esc(d.noiDung.slice(0,60))} – còn nợ ${tien(conNoTU(d)||d.soTien)}</option>`).join('')}</select>`:'<div class="chu-do">Bạn không có khoản tạm ứng nào chờ hoàn ứng.</div>'}`:''}
    <label class="nhan-o">Nội dung <span class="bb">*</span></label><textarea id="lt-nd" class="o-nhap" rows="2" placeholder="VD: Thanh toán phí vận chuyển container T11/2026">${esc(LT.noiDung)}</textarea>
    <div class="luoi luoi-2 lt-2"><div><label class="nhan-o">Số tiền (đ) <span class="bb">*</span></label><input id="lt-tien" class="o-nhap" inputmode="decimal" value="${LT.soTien?so(LT.soTien):''}" oninput="doiTienLapTT(this)" placeholder="38.500.000"><div id="lt-tien-chu" class="tt-tien"></div></div>
      <div><label class="nhan-o">Thanh toán trước ngày</label><input id="lt-han" type="date" class="o-nhap" value="${LT.hanTT||''}"></div></div>
    <label class="nhan-o">Người nhận tiền / nhà cung cấp</label><input id="lt-ncc" class="o-nhap" value="${esc(LT.ncc)}" placeholder="VD: Cty TNHH Vận tải …">
    <details class="lt-them" ${(LT.dienGiai||'').trim()?'open':''}><summary>＋ Diễn giải cho người duyệt <span class="lb-ghi">(không bắt buộc)</span></summary><textarea id="lt-dg" class="o-nhap" rows="3" placeholder="Mục đích chi, căn cứ (hợp đồng, nghiệm thu…), ghi chú">${esc(LT.dienGiai||'')}</textarea></details>
    </div>
    <div class="lt-khoi"><div class="lt-dau">Hồ sơ đính kèm</div>
    <div class="lt-dong"><div class="lt-ten"><b>File đề nghị (PDF) <span class="bb">*</span></b><span>${pdf?`✅ Mọi người ký thẳng lên file này`:`Tải mẫu → hoàn chỉnh trong Word → Lưu thành PDF → tải lên`}</span></div>
      <div class="hang">${(LT.files.deNghi||[]).map((f,i)=>chip('deNghi',i,f)).join('')}<button class="nut" onclick="docLapTT();taiMauTT()" title="Tải ${esc(TEN_MAU_TT[LT.loai])} (Word, đã điền sẵn)">⬇ ${esc((TEN_MAU_TT[LT.loai].match(/Mẫu [\w-]+/)||['Mẫu Word'])[0])}</button><label class="nut ${pdf?'':'chinh'}">📎 Chọn PDF<input type="file" multiple accept="application/pdf,.pdf" class="an" onchange="docLapTT();LT.files.deNghi=LT.files.deNghi.concat(locPdf(this.files));veLapTT()"></label></div></div>
    <div class="lt-dong"><div class="lt-ten"><b>Hoá đơn</b><span>${LT.loai==='tu'?'Tạm ứng: chưa cần.':''}<span class="lt-y">• <b>File XML</b> (hoá đơn gốc): app tự đọc, đối chiếu số, MST, tiền, báo trùng – <b>nên dùng</b>.</span><span class="lt-y">• <b>File PDF</b>: app chỉ đọc thử để điền sẵn – <b>người lập phải kiểm và nhập cho đúng</b>.</span><span class="lt-y">• PDF scan / ảnh: nhập tay toàn bộ.</span></span></div>
      ${hd?`<div style="margin-bottom:6px">${bangHD(LT,'xoaHDLap','xnHDLap')}</div>`:''}
      <div class="hang">${(LT.files.hoaDon||[]).map((f,i)=>chip('hoaDon',i,f)).join('')}<label class="nut">🧾 Tải hoá đơn<input type="file" multiple accept=".xml,.pdf,image/*" class="an" onchange="docLapTT();themTepHD(this.files,LT,veLapTT)"></label><button class="nut" onclick="docLapTT();hopNhapHD(h=>{LT.hoaDon.push(h);veLapTT()})">⌨️ Nhập tay</button></div></div>
    <div class="lt-dong"><div class="lt-ten"><b>Chứng từ kèm</b><span>Hợp đồng, biên bản nghiệm thu, báo giá…</span></div>
      <div class="hang">${(LT.files.chungTu||[]).map((f,i)=>chip('chungTu',i,f)).join('')}<label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="docLapTT();LT.files.chungTu=LT.files.chungTu.concat([...this.files].map(ganTep));veLapTT()"></label></div></div>
    </div></div>
    <div class="chan"><button class="nut to" onclick="luuLapTT(false)">Lưu nháp</button><button class="nut chinh to" onclick="luuLapTT(true)">✍️ Ký & trình</button></div>`);
  if(LT.soTien) $('#lt-tien-chu').textContent=tien(LT.soTien); UI.tuLuu=tuLuuTT; }
/* bản 82: tự lưu nháp đề nghị đang lập */
function tuLuuTT(){ if(!$('#lt-nd')||!LT) return false; docLapTT(); const f=LT.files||{};
  if(!((LT.noiDung||'').trim()||(LT.dienGiai||'').trim()||LT.soTien||(f.deNghi||[]).length||(f.hoaDon||[]).length||(f.chungTu||[]).length||(LT.hoaDon||[]).length)) return false;
  let d=LT.id?DN(LT.id):null; if(d&&!['nhap','tralai'].includes(d.status)) return false;
  const ban=JSON.parse(JSON.stringify(LT));
  if(!d){ d=Object.assign(ban,{id:uid('tt'),so:'',status:'nhap',luong:[],buoc:0,log:[],taoLuc:bayGio()}); S.dntt=S.dntt||[]; S.dntt.push(d); LT.id=d.id; ghiTT(d,'Tự lưu nháp'); }
  else { const log=d.log, st=d.status, so=d.so; Object.assign(d,ban,{log,status:st,so}); d.capNhat=bayGio(); }
  d.tuLuu=bayGio(); luu(); return true; }
function bangNhap(ds,mo,xem,ten){ if(!ds.length) return ''; const m=ds.slice().sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||''))[0];
  return `<div class="kiem" style="margin-bottom:10px">📝 Anh/chị có <b>${ds.length} ${ten} đang làm dở</b> (nháp, tự lưu)${m.tuLuu?' – gần nhất lúc '+gioVN(m.tuLuu):''}. <a onclick="${mo}('${m.id}')">✏️ Làm tiếp bản gần nhất</a> · <a onclick="${xem}">Xem tất cả nháp</a></div>`; }
function xoaHDLap(i){ docLapTT(); LT.hoaDon.splice(i,1); veLapTT(); }
function luuLapTT(trinh){ docLapTT(); LT.noiDung=(LT.noiDung||'').trim().slice(0,300); LT.dienGiai=(LT.dienGiai||'').trim().slice(0,2000); LT.ncc=(LT.ncc||'').trim().slice(0,150);
  if(!LT.noiDung){ toast('Nhập nội dung'); return; }
  if(trinh&&chuaXNHD(LT)>=0){ toast('Còn hoá đơn chưa kiểm & xác nhận – xác nhận xong mới trình được'); xnHDLap(chuaXNHD(LT)); return; }   /* bản 295 */
  if(trinh){ if(!(LT.soTien>0)){ toast('Nhập số tiền'); return; } if(!pdfTen(LT.files.deNghi)){ toast('Tải file PDF giấy đề nghị (Word / Excel: Lưu thành PDF)'); return; } if(LT.loai==='hu'&&!LT.tuUng){ toast('Chọn khoản tạm ứng được hoàn'); return; } }
  UI.tuLuu=null; let d=LT.id?DN(LT.id):null;
  if(!d){ d=Object.assign({},LT,{id:uid('tt'),so:'',status:'nhap',luong:[],buoc:0,log:[],taoLuc:bayGio()}); S.dntt=S.dntt||[]; S.dntt.push(d); ghiTT(d,'Lập đề nghị'); }
  else { Object.assign(d,LT,{log:d.log}); if(d.status==='tralai') d.status='nhap'; ghiTT(d,'Sửa đề nghị'); }
  dongHop(); UI.ttSo=d.dv; luu();
  if(trinh){ if(location.hash!=='#thanhtoan') location.hash='#thanhtoan'; else ve(); trinhTT(d.id); return; }
  UI.ttLoc='nhap'; toast('Đã lưu nháp'); if(location.hash!=='#thanhtoan'){ location.hash='#thanhtoan'; setTimeout(()=>moTT(d.id),60); } else lamMoiTT(d.id); }

/* ---------- di trú (cờ S.ttV): vai Kế toán thanh toán, 1 kế toán mẫu, đề nghị + tờ trình mẫu ---------- */
function diTruTT(){ S.dntt=S.dntt||[]; S.ttr=S.ttr||[];
  if(!S.vaiTro.some(v=>v.id==='ketoan')) S.vaiTro.push({id:'ketoan',ten:'Kế toán thanh toán',quyen:['dnttKeToan'],he:true,dv:true});
  if(!U('u21')&&O('XNTL-KT')) S.users.push({id:'u21',name:'Trần Thị Mai',title:'Kế toán thanh toán',org:'XNTL-KT',role:'nv',ma:'PT1021',tk:'mai.tt',dt:'0905 877 421',email:'mai.tt@mau.vanphongso.test',trangThai:'hoatdong',vai:['ketoan'],taoLuc:bayGio(),mkMacDinh:true});
  const at=n=>new Date(Date.now()-n*3600e3).toISOString(), ng=n=>ngayCong(homNay(),n);
  const tao=(x,ky)=>{ if(DN(x.id)||!x.luong.every(b=>U(b.u))) return; x.files=Object.assign({deNghi:[],hoaDon:[],chungTu:[],daKy:[]},x.files||{}); x.hoaDon=x.hoaDon||[];
    x.luong.forEach((b,i)=>{ if(i<ky) b.ky={at:at(30-i*5),anh:null,yk:i?'Đồng ý':''}; }); x.capNhat=at(30-ky*5); S.dntt.push(x); };
  const mau=(ten)=>({ten,co:48211,loai:'application/pdf',url:null});
  if(O('XNTL')&&U('u8')){
    tao({id:'tt1',loai:'tt',so:`${soMoi('XNTL','tt')}/ĐNTT-XNTL`,dv:'XNTL',org:'XNTL-KD',nguoiTao:'u8',noiDung:'Thanh toán phí vận chuyển container hàng xuất tháng 11/2026',soTien:38500000,ncc:'Cty TNHH Vận tải Quy Nhơn (mẫu)',hanTT:ng(3),status:'trinh',buoc:1,
      luong:[{vai:'nd',u:'u8'},{vai:'tp',u:'u7'},{vai:'kt',u:'u21'},{vai:'ktt',u:'u9'},{vai:'gd',u:'u6'}],files:{deNghi:[mau('De_nghi_thanh_toan_van_chuyen_T11.pdf')]},
      hoaDon:[{kyHieu:'1C26TVQ',so:'1234',ngay:ng(-6),mst:'4101234567',ten:'Cty TNHH Vận tải Quy Nhơn (mẫu)',tien:38500000,xml:true}],
      log:[{u:'u8',t:'Lập đề nghị',at:at(31)},{u:'u8',t:'Ký & trình (trên phiếu trình duyệt)',at:at(30)}]},1);
    tao({id:'tt2',loai:'tt',so:`${soMoi('XNTL','tt')}/ĐNTT-XNTL`,dv:'XNTL',org:'XNTL-PX',nguoiTao:'u10',noiDung:'Thanh toán mua dao cụ CNC và lưỡi cưa thay thế quý IV',soTien:126400000,ncc:'Cty CP Thiết bị Công nghiệp Miền Trung (mẫu)',hanTT:ng(5),status:'trinh',buoc:4,
      luong:[{vai:'nd',u:'u10'},{vai:'kt',u:'u21'},{vai:'ktt',u:'u9'},{vai:'gd',u:'u6'},{vai:'tct',u:'u17'}],files:{deNghi:[mau('DNTT_dao_cu_CNC_Q4.pdf')],chungTu:[mau('Hop_dong_mua_dao_cu.pdf'),mau('Bien_ban_nghiem_thu.pdf')]},
      hoaDon:[{kyHieu:'1C26TMT',so:'5821',ngay:ng(-9),mst:'0401987654',ten:'Cty CP Thiết bị Công nghiệp Miền Trung (mẫu)',tien:126400000,xml:true}],
      log:[{u:'u10',t:'Lập đề nghị',at:at(31)},{u:'u10',t:'Ký & trình',at:at(30)},{u:'u21',t:'Ký duyệt – Kế toán kiểm tra chứng từ: Đủ hoá đơn, hợp đồng, nghiệm thu',at:at(25)},{u:'u9',t:'Ký duyệt – Kế toán trưởng: Đồng ý',at:at(20)},{u:'u6',t:'Ký duyệt – Giám đốc đơn vị: Đồng ý, trình Phó TGĐ',at:at(15)}]},4);
    tao({id:'tt3',loai:'tu',so:`${soMoi('XNTL','tt')}/ĐNTT-XNTL`,dv:'XNTL',org:'XNTL-KD',nguoiTao:'u16',noiDung:'Tạm ứng công tác phí đi hội chợ đồ gỗ TP.HCM',soTien:15000000,ncc:'Lâm Gia Hân',hanTT:ng(-40),status:'dachi',buoc:5,daHoan:null,
      luong:[{vai:'nd',u:'u16'},{vai:'tp',u:'u7'},{vai:'kt',u:'u21'},{vai:'ktt',u:'u9'},{vai:'gd',u:'u6'}],files:{deNghi:[mau('Giay_de_nghi_tam_ung.pdf')]},
      chi:{u:'u21',at:at(40*24),cach:'Chuyển khoản',ngay:ng(-40),gc:'UNC mẫu'},hanHU:ng(-10),log:[{u:'u16',t:'Lập đề nghị tạm ứng',at:at(42*24)},{u:'u21',t:'Đã chi – Chuyển khoản',at:at(40*24)}]},5);
  }
  if(O('DBD')&&U('u19')) tao({id:'tt4',loai:'tt',so:`${soMoi('DBD','tt')}/ĐNTT-DBD`,dv:'DBD',org:'DBD-SX',nguoiTao:'u19',noiDung:'Thanh toán sửa chữa hộp số máy cưa đá số 2',soTien:18200000,ncc:'Xưởng cơ khí Phước Lộc (mẫu)',hanTT:ng(2),status:'trinh',buoc:1,
      luong:[{vai:'nd',u:'u19'},{vai:'ktt',u:'u14'},{vai:'gd',u:'u13'}],files:{deNghi:[{ten:'De_nghi_sua_may_cua_2.xlsx',co:22301,loai:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',url:null}]},
      hoaDon:[{kyHieu:'1C26TPL',so:'318',ngay:ng(-3),mst:'4100555666',ten:'Xưởng cơ khí Phước Lộc (mẫu)',tien:18200000}],log:[{u:'u19',t:'Lập đề nghị',at:at(31)},{u:'u19',t:'Ký & trình (trên phiếu trình duyệt)',at:at(30)}]},1);
  [['tt1','u7'],['tt2','u17'],['tt4','u14']].forEach(([id,u])=>{ const d=DN(id); if(d&&!S.tb.some(x=>x.id==='tb-'+id)) S.tb.push({id:'tb-'+id,u,loai:'tt',t:`${tenNg(d.nguoiTao)} trình bạn ký duyệt đề nghị thanh toán ${tien(d.soTien)}: ${d.noiDung}`,di:{k:'tt',id},at:d.capNhat,doc:false,bao:true}); });
  if(typeof diTruTTr==='function') diTruTTr(); }

/* bản 41: đề nghị thanh toán đang ở bước nào */
const NHAN_GD_TT = {goc:'Gửi hồ sơ gốc', tp:'Trưởng phòng', kt:'Kế toán kiểm tra', ktt:'Kế toán trưởng', gd:'Lãnh đạo', cap1:'GĐ cấp 1', tct:'Ban TGĐ'};
function gdTT(d){ if(d.status==='huy') return null; const L=(d.luong&&d.luong.length?d.luong:luongTT(d)).filter(b=>b.vai!=='nd');
  const chi=d.loai==='hu'?'Quyết toán':'Chi tiền', buoc=['Lập đề nghị',...L.map(b=>NHAN_GD_TT[b.vai]||b.vai),chi].concat(d.loai==='tu'?['Hoàn ứng']:[]), iChi=1+L.length;
  if(d.status==='nhap'||d.status==='tralai') return {buoc,i:0,ghi:d.status==='tralai'?(d.traLai&&d.traLai.giu?'bị trả lại – bổ sung hoá đơn / chứng từ':'bị trả lại – người đề nghị sửa'):'bản nháp',do:d.status==='tralai'};
  if(d.status==='trinh'){ const b=d.luong[d.buoc]; if(!b||b.vai==='nd') return {buoc,i:0,ghi:'chờ người đề nghị ký'};
    return {buoc,i:1+L.indexOf(b),ghi:b.vai==='goc'?'chờ người lập gửi hồ sơ gốc':'chờ '+((U(b.u)||{}).name||''),do:!!(d.hanTT&&d.hanTT<homNay())}; }
  if(d.status==='duyet') return {buoc,i:iChi,ghi:'đã duyệt – chờ '+chi.toLowerCase()};
  if(choHU(d)) return {buoc,i:iChi+1,ghi:quaHanHU(d)?`quá hạn hoàn ứng ${soNgay(d.hanHU,homNay())} ngày`:'hạn hoàn ứng '+ngayVN(d.hanHU),do:quaHanHU(d)};
  return {buoc,i:buoc.length}; }
function khoaTT(d){ if(d.status==='huy') return null; if(d.status==='nhap'||d.status==='tralai') return 'lap';
  if(d.status==='trinh'){ const v=(d.luong[d.buoc]||{}).vai; return v==='nd'?'lap':v; }
  if(d.status==='duyet') return 'chi'; return choHU(d)?'hu':'xong'; }
