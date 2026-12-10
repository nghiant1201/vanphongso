/* ===== 🤖 TRỢ LÝ PTB – CẤP ĐỘ 1 (bản 145, anh chốt 10/12/2026) =====
   Anh: "tạo trước 1 AI tên PTB cho cấp độ 1 hỏi đáp về công văn tờ trình công việc", ví dụ "công việc ngày hôm nay của tôi".
   • Cấp 1 KHÔNG gửi gì ra ngoài, không cần khoá API: hiểu câu hỏi tiếng Việt theo từ khoá (gõ không dấu được), trả lời từ dữ liệu
     người hỏi ĐANG được xem trong app (bản máy chủ: máy chủ đã lọc trước khi gửi xuống) + lọc lại bằng thayCV / thayTTr / thayTT / thayDX.
   • PTB KHÔNG thao tác thay (không ký, duyệt, giao, gửi) – chỉ trả lời + liên kết mở đúng hồ sơ.
   • Trong artifact claude.ai có quyền gọi Claude ⇒ trolyai.js dùng AI thật (TL_AI.s); nơi khác ⇒ guiTL gọi traLoiPTB ở đây.
   • Cấp 2 (chưa làm): nối dịch vụ AI qua máy chủ /api/ai theo 6 lớp bảo mật – xem skill van-phong-so mục 8. */
const PTB_GOI_Y = ['Công việc hôm nay của tôi', 'Tôi có việc nào quá hạn?', 'Văn bản chờ tôi xử lý', 'Tờ trình của tôi đang ở đâu?', 'Việc tôi đã giao', 'Lịch tuần này', 'Cách trình ký văn bản'];
const bdPTB = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/\s+/g,' ').trim();
const coPTB = (q, ...ds) => ds.some(x=>q.includes(x));
const lkPTB = (k,id,nh) => `[[${k}:${id}|${String(nh||'').replace(/[\[\]|]/g,' ').slice(0,78)}]]`;
const dongPTB = a => a.map(x=>'• '+x).join('\n');
const THU_PTB = ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
function ngayPTB(q){   /* hôm nay / mai / hôm qua / dd/mm ⇒ YYYY-MM-DD; không có ⇒ null */
  const d=new Date(); d.setHours(12,0,0,0); const iso=x=>tlNgay(x);
  if(coPTB(q,'ngay mai','mai ')||/\bmai$/.test(q)){ d.setDate(d.getDate()+1); return iso(d); }
  if(coPTB(q,'hom qua')){ d.setDate(d.getDate()-1); return iso(d); }
  const m=q.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/); if(m){ const x=new Date(+(m[3]||d.getFullYear()), +m[2]-1, +m[1], 12); if(!isNaN(x)) return iso(x); }
  if(coPTB(q,'hom nay','ngay nay','bay gio')) return iso(d);
  return null; }
const tenNgayPTB = ng => { const d=new Date(ng+'T12:00:00'); return (ng===homNay()?'hôm nay, ':'')+THU_PTB[d.getDay()]+' '+ngayVN(ng); };

/* ---- các phần trả lời ---- */
const viecToiPTB = () => S.tasks.filter(t=>laNguoiLam(t)&&!['xong','huy'].includes(t.status));
const viecDongPTB = t => `${lkPTB('viec',t.id,t.title)}${t.priority==='cao'?' – **gấp**':''}${t.due?` – hạn ${ngayVN(t.due)}${quaHan(t)?' (**quá hạn**)':''}`:''} – ${TL_VIEC[t.status]||t.status}${t.creator!==S.me?` · giao bởi ${tlTen(t.creator)}`:''}`;
function choToiPTB(){ const cv=viecCV(), tr=viecTTr(), tt=typeof viecTT==='function'?viecTT():[], dx=typeof viecDX==='function'?viecDX():[];
  const chuaNhan=S.tasks.filter(t=>t.tuChat&&laNguoiLam(t)&&!t.nhan&&t.status!=='xong'), duyet=S.tasks.filter(t=>t.status==='duyet'&&t.creator===S.me);
  const r=[...cv.map(x=>`📄 ${x.ten}: ${lkPTB('cv',x.c.id,(x.c.so?soCV(x.c)+' – ':'')+x.c.trich)}`),
    ...tr.map(x=>`📑 ${x.ten}: ${lkPTB('tr',x.d.id,(x.d.so?x.d.so+' – ':'')+x.d.trich)}`),
    ...tt.map(x=>`💰 ${x.ten}: ${lkPTB('tt',x.d.id,(x.d.so||'')+' – '+x.d.noiDung)}`),
    ...dx.map(x=>`📝 ${x.ten}: ${lkPTB('dx',x.d.id,(x.d.so?x.d.so+' – ':'')+(x.d.tieuDe||''))}`),
    ...chuaNhan.map(t=>`📌 Chỉ đạo chưa bấm nhận: ${lkPTB('viec',t.id,t.title)}`),
    ...duyet.map(t=>`✔️ Chờ anh/chị duyệt hoàn thành: ${lkPTB('viec',t.id,t.title)}`)];
  return r; }
function ngayCuaToiPTB(ng){ const homnay=ng===homNay(), lich=typeof mucNgay==='function'?mucNgay(ng).filter(m=>m.k==='hen'):[], nghi=typeof mucNgay==='function'?mucNgay(ng).filter(m=>m.k==='nghi'):[];
  const hanNgay=viecToiPTB().filter(t=>t.due===ng), qua=homnay?viecToiPTB().filter(quaHan):[], cho=homnay?choToiPTB():[];
  const tom=[`${lich.length} lịch`,`${hanNgay.length} việc đến hạn`,...(homnay?[`${qua.length} quá hạn`,`${cho.length} chờ xử lý`]:[])].join(' · ');
  const p=[`**Công việc ${tenNgayPTB(ng)}**`, `Tóm tắt: ${tom}`];
  if(nghi.length) p.push('🌴 Anh/chị có **đơn nghỉ** trong ngày này.');
  p.push(`\n**📅 Lịch (${lich.length})**`+(lich.length?'\n'+dongPTB(lich.map(m=>`${gioLich(m.e)} – ${m.e.ten}${m.e.noi?' · '+m.e.noi:''}${m.e.link?' · trực tuyến':''}`)):'\nKhông có lịch.'));
  p.push(`\n**✅ Việc hạn ${homnay?'hôm nay':'ngày này'} (${hanNgay.length})**`+(hanNgay.length?'\n'+dongPTB(hanNgay.map(viecDongPTB)):'\nKhông có.'));
  if(homnay){ if(qua.length) p.push(`\n**⏰ Việc quá hạn (${qua.length})**\n`+dongPTB(qua.slice(0,10).map(viecDongPTB))+(qua.length>10?`\n… và ${qua.length-10} việc nữa – xem trang Giao việc.`:''));
    p.push(`\n**📥 Chờ anh/chị xử lý (${cho.length})**`+(cho.length?'\n'+dongPTB(cho.slice(0,12))+(cho.length>12?`\n… và ${cho.length-12} mục nữa – bấm ô "Chờ tôi xử lý" ở Hôm nay.`:''):'\nKhông có gì chờ. 👍')); }
  return p.join('\n'); }
function lichTuanPTB(){ const r=[]; const d0=new Date(); d0.setHours(12,0,0,0);
  for(let i=0;i<7;i++){ const d=new Date(d0); d.setDate(d0.getDate()+i); const ng=tlNgay(d), ds=mucNgay(ng).filter(m=>m.k==='hen');
    if(ds.length) r.push(`**${tenNgayPTB(ng)}**\n`+dongPTB(ds.map(m=>`${gioLich(m.e)} – ${m.e.ten}${m.e.noi?' · '+m.e.noi:''}`))); }
  return r.length?'**📅 Lịch 7 ngày tới**\n\n'+r.join('\n\n'):'7 ngày tới anh/chị chưa có lịch nào.'; }
function cvPTB(q){ const cho=viecCV(), me=S.me;
  const cuaToi=S.cv.filter(c=>thayCV(c)&&(c.nguoiSoan===me||c.nguoiKy===me)&&!['phathanh','xong'].includes(c.status)).slice(0,10);
  const p=[`**📄 Văn bản chờ anh/chị xử lý (${cho.length})**`+(cho.length?'\n'+dongPTB(cho.slice(0,12).map(x=>`${x.ten}: ${lkPTB('cv',x.c.id,(x.c.so?soCV(x.c)+' – ':'')+x.c.trich)}`)):'\nKhông có.')];
  if(cuaToi.length) p.push(`\n**Văn bản anh/chị soạn / ký đang xử lý (${cuaToi.length})**\n`+dongPTB(cuaToi.map(c=>`${lkPTB('cv',c.id,c.trich)} – ${(gdCV(c)||{}).ghi||TL_CV[c.status]||c.status}`)));
  return p.join('\n'); }
function trPTB(){ const cho=viecTTr(), cuaToi=(S.ttr||[]).filter(d=>d.nguoiTao===S.me&&d.status!=='huy').slice(-10).reverse();
  const p=[`**📑 Tờ trình chờ anh/chị xử lý (${cho.length})**`+(cho.length?'\n'+dongPTB(cho.map(x=>`${x.ten}: ${lkPTB('tr',x.d.id,(x.d.so?x.d.so+' – ':'')+x.d.trich)}`)):'\nKhông có.')];
  p.push(`\n**Tờ trình anh/chị soạn (${cuaToi.length})**`+(cuaToi.length?'\n'+dongPTB(cuaToi.map(d=>`${lkPTB('tr',d.id,(d.so?d.so+' – ':'')+d.trich)} – ${(gdTTr(d)||{}).ghi||d.status}${d.status==='tralai'&&d.traLai&&d.traLai.ly?' (lý do: '+d.traLai.ly+')':''}`)):'\nChưa có tờ trình nào.'));
  return p.join('\n'); }
function daGiaoPTB(){ const ds=S.tasks.filter(t=>t.creator===S.me&&!laNguoiLam(t)&&!['xong','huy'].includes(t.status)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const qua=ds.filter(quaHan).length;
  return ds.length?`**📤 Việc anh/chị đã giao còn mở (${ds.length}${qua?`, ${qua} quá hạn`:''})**\n`+dongPTB(ds.slice(0,15).map(t=>`${lkPTB('viec',t.id,t.title)} – ${nguoiLam(t).map(tlTen).join(', ')||tenNgan(O(t.assigneeOrg))}${t.due?` – hạn ${ngayVN(t.due)}${quaHan(t)?' (**quá hạn**)':''}`:''} – ${TL_VIEC[t.status]||t.status}`))+(ds.length>15?`\n… và ${ds.length-15} việc nữa.`:''):'Anh/chị không có việc đã giao nào đang mở.'; }
const BO_TU_PTB = new Set('toi cua cho cac nhung la co khong nao gi o dau dang va voi ve tim kiem xem hay giup minh em anh chi ban mot nhung duoc the'.split(' '));
function timPTB(q){ const tu=q.replace(/[?.,!:;"'()]/g,' ').split(' ').filter(w=>w.length>1&&!BO_TU_PTB.has(w)&&!['cong','van','ban','to','trinh','viec','so'].includes(w)).join(' ');
  if(!tu) return null; const m=w=>tu.split(' ').every(x=>khopTim(w,x));
  const cv=S.cv.filter(c=>thayCV(c)&&m([c.so,soCV(c),c.trich].join(' '))).slice(0,8), tr=(S.ttr||[]).filter(d=>thayTTr(d)&&m([d.so,d.trich,tlTen(d.nguoiTao)].join(' '))).slice(0,8);
  const vi=S.tasks.filter(t=>(laNguoiLam(t)||t.creator===S.me||(t.theoDoi||[]).includes(S.me))&&m([t.title,t.desc||''].join(' '))).slice(0,8);
  if(!cv.length&&!tr.length&&!vi.length) return null;
  const p=[`**🔍 Kết quả cho "${tu}"**`];
  if(cv.length) p.push('\n**Văn bản**\n'+dongPTB(cv.map(c=>`${lkPTB('cv',c.id,(c.so?soCV(c)+' – ':'')+c.trich)} – ${TL_CV[c.status]||c.status}`)));
  if(tr.length) p.push('\n**Tờ trình**\n'+dongPTB(tr.map(d=>`${lkPTB('tr',d.id,(d.so?d.so+' – ':'')+d.trich)} – ${(gdTTr(d)||{}).ghi||d.status}`)));
  if(vi.length) p.push('\n**Việc**\n'+dongPTB(vi.map(viecDongPTB)));
  return p.join('\n'); }
function hdPTB(q){ if(typeof HD==='undefined'||!HD.d) return null;
  q=q.replace(/van ban/g,'cong van').replace(/de nghi thanh toan/g,'thanh toan');
  const w=q.split(' ').filter(x=>x.length>1&&!BO_TU_PTB.has(x)&&!['lam','sao','cach','the','nao','huong','dan','muon','can'].includes(x)); if(!w.length) return null;
  const cap=[]; for(let i=0;i<w.length-1;i++) cap.push(w[i]+' '+w[i+1]);
  const diem=b=>{ const t=bdPTB(b.tieu), m=bdPTB(b.tom), n=bdPTB([...(b.buoc||[]),...(b.luu||[])].join(' '));
    return w.reduce((s,x)=>s+(t.includes(x)?4:0)+(m.includes(x)?2:0)+(n.includes(x)?1:0),0)+cap.reduce((s,x)=>s+(t.includes(x)?6:0)+(m.includes(x)||n.includes(x)?2:0),0); };
  const ds=HD.d.bai.map(b=>({b,d:diem(b)})).filter(x=>x.d>=3).sort((a,b)=>b.d-a.d).slice(0,3);
  if(!ds.length) return null; const b=ds[0].b;
  return `**📘 ${lkPTB('hd',b.id,b.tieu)}**\n${b.tom||''}\n`+dongPTB((b.buoc||[]).slice(0,6).map(s=>s.replace(/`/g,'')))+((b.buoc||[]).length>6?'\n… bấm tên bài để xem đủ các bước.':'')+(ds.length>1?`\n\nBài liên quan: ${ds.slice(1).map(x=>lkPTB('hd',x.b.id,x.b.tieu)).join(' · ')}`:''); }
const KHONG_HIEU_PTB = () => 'PTB chưa hiểu câu này. Ở **cấp độ 1**, PTB trả lời được:\n'+dongPTB(['Công việc hôm nay / ngày mai / ngày 15/12 của tôi','Việc quá hạn, việc tôi đã giao','Văn bản / tờ trình chờ tôi xử lý, tờ trình của tôi đang ở đâu','Lịch tuần này','Tìm văn bản, tờ trình, việc theo từ khoá hoặc số (vd: "tìm lò sấy", "534/CVPT")','Cách dùng app (vd: "cách trình ký văn bản")']);

/* ---- bộ hiểu câu hỏi ---- */
function traLoiPTB(cau){ const q=bdPTB(cau);
  if(!q) return KHONG_HIEU_PTB();
  if(/^(chao|xin chao|hello|hi)\b/.test(q)) return `Chào ${tlTen(S.me)}. PTB có thể giúp xem việc hôm nay, việc quá hạn, văn bản / tờ trình chờ xử lý, lịch, hoặc tìm hồ sơ. Anh/chị hỏi nhé.`;
  if(coPTB(q,'luat','bao hiem','bhxh','bhyt','thue tncn','nghi dinh','thong tu','che do','quy che','dinh muc'))
    return 'Câu hỏi về **pháp luật, BHXH, quy chế** thuộc **cấp độ 2** của PTB (tra kho văn bản chính thống) – chưa mở. Hiện anh/chị hỏi phòng Nhân sự / Pháp chế, hoặc xem mục 📘 Hướng dẫn – quy định.';
  if(coPTB(q,'lam sao','cach ','the nao','huong dan','o dau de','bam dau')){ const h=hdPTB(q); if(h) return h; }
  const ng=ngayPTB(q);
  if(coPTB(q,'qua han','tre han','tre hen')&&!coPTB(q,'da giao','toi giao')){ const ds=viecToiPTB().filter(quaHan); return ds.length?`**⏰ Việc quá hạn của anh/chị (${ds.length})**\n`+dongPTB(ds.map(viecDongPTB)):'Anh/chị không có việc nào quá hạn. 👍'; }
  if(coPTB(q,'da giao','toi giao','minh giao','giao cho nguoi','giao di')) return daGiaoPTB();
  if(coPTB(q,'lich')&&coPTB(q,'tuan')) return lichTuanPTB();
  if(coPTB(q,'to trinh')&&!/\d+\/ttr/.test(q)&&!coPTB(q,'tim ')) return trPTB();
  if(coPTB(q,'cong van','van ban','cv ')&&!/\d+\/[a-z]/.test(q)&&!coPTB(q,'tim ')) return cvPTB(q);
  if(coPTB(q,'cho toi','can xu ly','cho xu ly','cho ky','cho duyet','phai lam gi','can lam gi','viec gi')&&!ng){ const c=choToiPTB(); return c.length?`**📥 Chờ anh/chị xử lý (${c.length})**\n`+dongPTB(c):'Không có gì chờ anh/chị xử lý. 👍'; }
  if(ng&&coPTB(q,'lich')&&!coPTB(q,'viec')) { const l=mucNgay(ng).filter(m=>m.k==='hen'); return `**📅 Lịch ${tenNgayPTB(ng)} (${l.length})**\n`+(l.length?dongPTB(l.map(m=>`${gioLich(m.e)} – ${m.e.ten}${m.e.noi?' · '+m.e.noi:''}`)):'Không có lịch.'); }
  if(ng||coPTB(q,'viec cua toi','cong viec','viec toi','toi lam gi','hom nay')) return ngayCuaToiPTB(ng||homNay());
  if(coPTB(q,'lich')) return lichTuanPTB();
  const t=timPTB(q); if(t) return t;
  const h=hdPTB(q); if(h) return h;
  return KHONG_HIEU_PTB(); }

/* hiện nút 🤖 Hỏi PTB ở mọi nơi (màn đăng nhập z-index 100 che nút) */
if(typeof veNutTL==='function') setTimeout(veNutTL,0);
