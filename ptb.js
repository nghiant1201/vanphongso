/* ===== 🤖 TRỢ LÝ PTB – CẤP ĐỘ 1 (bản 145, anh chốt 10/12/2026) =====
   Anh: "tạo trước 1 AI tên PTB cho cấp độ 1 hỏi đáp về công văn tờ trình công việc", ví dụ "công việc ngày hôm nay của tôi".
   • Cấp 1 KHÔNG gửi gì ra ngoài, không cần khoá API: hiểu câu hỏi tiếng Việt theo từ khoá (gõ không dấu được), trả lời từ dữ liệu
     người hỏi ĐANG được xem trong app (bản máy chủ: máy chủ đã lọc trước khi gửi xuống) + lọc lại bằng thayCV / thayTTr / thayTT / thayDX.
   • PTB KHÔNG thao tác thay (không ký, duyệt, giao, gửi) – chỉ trả lời + liên kết mở đúng hồ sơ.
   • Trong artifact claude.ai có quyền gọi Claude ⇒ trolyai.js dùng AI thật (TL_AI.s); nơi khác ⇒ guiTL gọi traLoiPTB ở đây.
   • Có AI (bản 302): ptb_ai.js – máy chủ /api/ai đổi câu hỏi thành lệnh, tra cứu vẫn bằng các hàm ở đây. */
const PTB_GOI_Y = ['Công việc hôm nay của tôi', 'Tôi có việc nào quá hạn?', 'Văn bản chờ tôi xử lý', 'Tờ trình của tôi đang ở đâu?', 'Việc tôi đã giao', 'Lịch tuần này', 'Tin chat chưa đọc', 'Ai nhắc tôi hôm nay?', 'Cách trình ký văn bản'];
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
  const tc=tinThayPTB().filter(x=>m(chuTinPTB(x))).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,5);   /* bản 161 */
  if(!cv.length&&!tr.length&&!vi.length&&!tc.length) return null;
  const p=[`**🔍 Kết quả cho "${tu}"**`];
  if(cv.length) p.push('\n**Văn bản**\n'+dongPTB(cv.map(c=>`${lkPTB('cv',c.id,(c.so?soCV(c)+' – ':'')+c.trich)} – ${TL_CV[c.status]||c.status}`)));
  if(tr.length) p.push('\n**Tờ trình**\n'+dongPTB(tr.map(d=>`${lkPTB('tr',d.id,(d.so?d.so+' – ':'')+d.trich)} – ${(gdTTr(d)||{}).ghi||d.status}`)));
  if(vi.length) p.push('\n**Việc**\n'+dongPTB(vi.map(viecDongPTB)));
  if(tc.length) p.push('\n**Tin chat**\n'+dongPTB(tc.map(dongTinPTB)));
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
/* ---- bản 161 (anh chốt 11/12/2026 "làm bản 161"): TIN CHAT – cấp 1, không gửi ra ngoài ----
   Chỉ tìm trong cuộc trò chuyện người hỏi đang ở (kenhCuaToi + thayTin), tin ĐÃ TẢI VỀ MÁY (tin gần đây mỗi hội thoại).
   Tệp bảo mật không có tên (khoaBM) không đưa tên tệp vào kết quả. Liên kết [[tin:id|…]] ⇒ moKenh(ch,id) nhảy tới đúng tin. */
const BO_TU_TIN_PTB = new Set('tin nhan chat tim noi gi ve trong nhom kenh hoi thoai nao ai da gui nhac gan day moi nhat hom qua nay ngay'.split(' '));
function tinThayPTB(){ const ks=new Set(typeof kenhCuaToi==='function'?kenhCuaToi():[]); return (S.msgs||[]).filter(m=>ks.has(m.ch)&&(typeof thayTin!=='function'||thayTin(m))&&!m.he); }
const chuTinPTB = m => [m.t||'', ...(m.files||[]).filter(f=>!f.khoaBM).map(f=>f.ten||'')].join(' ');
const sachPTB = s => String(s||'').replace(/[\[\]|*]/g,' ').replace(/\s+/g,' ').trim();
function dongTinPTB(m){ const d=new Date(m.at), p=n=>String(n).padStart(2,'0'), t=sachPTB(m.t)||((m.files||[]).length?'📎 '+sachPTB((m.files[0].khoaBM?'Tệp bảo mật':m.files[0].ten)):'');
  return `${lkPTB('tin',m.id,`${tlTen(m.u)||'?'} · ${m.ch.startsWith('r:')?'chat riêng':tenKenh(m.ch)} · ${p(d.getDate())}/${p(d.getMonth()+1)} ${p(d.getHours())}:${p(d.getMinutes())}`)}: ${t.length>110?t.slice(0,108)+'…':t}`; }
function nguoiTrongCauPTB(q){ const ds=S.users.filter(u=>u.id!==S.me&&u.name); const du=ds.filter(u=>q.includes(bdPTB(u.name)));
  if(du.length) return du[0];
  const ten=ds.filter(u=>{ const w=bdPTB(u.name).split(' ').pop(); return w.length>1&&new RegExp('(^| )(anh|chi|ong|ba|em|co|chu|bac|sep)? ?'+w+'( |$)').test(q)&&/ (anh|chi|ong|ba|em|co|chu|bac) /.test(' '+q+' ')&&q.includes(' '+w); });
  const ks=new Set(typeof kenhCuaToi==='function'?kenhCuaToi():[]), cung=ten.filter(u=>[...ks].some(c=>typeof thayKenh==='function'&&thayKenh(c,u.id)));
  return (cung.length===1?cung[0]:ten.length===1?ten[0]:null); }
function tinPTB(q){ const me=S.me, ng=ngayPTB(q), dsAll=tinThayPTB(), theoNgay=m=>!ng||(m.at&&new Date(m.at).toLocaleDateString('sv')===ng);
  const cuoi=n=>n?'\n(Chỉ tìm trong tin gần đây đã tải về máy; tin cũ hơn dùng 🔍 Tìm tin trong từng cuộc trò chuyện.)':'';
  /* 1. chỉ đạo chưa bấm nhận */
  if(coPTB(q,'chi dao')&&coPTB(q,'chua nhan','chua bam','chua xac nhan','can nhan')){ const ds=S.tasks.filter(t=>t.tuChat&&laNguoiLam(t)&&!t.nhan&&t.status!=='xong'&&t.status!=='huy');
    return ds.length?`**📌 Chỉ đạo anh/chị chưa bấm "Đã nhận" (${ds.length})**\n**Tóm tắt:** mở từng việc để bấm Đã nhận.\n`+dongPTB(ds.map(viecDongPTB)):'Không có chỉ đạo nào chờ anh/chị bấm "Đã nhận". 👍'; }
  /* 2. tin chưa đọc */
  if(coPTB(q,'chua doc','chua xem','tin moi')){ const ks=(typeof kenhCuaToi==='function'?kenhCuaToi():[]).map(c=>({c,n:soChuaDoc(c)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    if(!ks.length) return 'Anh/chị đã đọc hết tin chat. 👍';
    const tong=ks.reduce((s,x)=>s+x.n,0);
    return `**💬 Tin chưa đọc: ${tong} tin trong ${ks.length} cuộc trò chuyện**\n`+dongPTB(ks.slice(0,10).map(x=>{ const m=tinKenh(x.c).filter(m=>m.u!==me).pop(); return `**${sachPTB(tenKenh(x.c))}** (${x.n})${m?' – mới nhất '+dongTinPTB(m):''}`; }))+(ks.length>10?`\n… và ${ks.length-10} cuộc trò chuyện nữa.`:''); }
  /* 3. ai nhắc tôi */
  if(coPTB(q,'nhac toi','nhac den toi','nhac ten toi','ai nhac','tag toi','goi ten toi')){ const tu=ng?null:new Date(Date.now()-7*864e5).toISOString();
    const ds=dsAll.filter(m=>m.u!==me&&((m.tag||[]).includes(me)||m.tatCa)&&theoNgay(m)&&(!tu||m.at>=tu)).sort((a,b)=>b.at.localeCompare(a.at));
    return ds.length?`**📣 Tin nhắc tới anh/chị ${ng?tenNgayPTB(ng):'7 ngày qua'} (${ds.length})**\n`+dongPTB(ds.slice(0,10).map(dongTinPTB))+(ds.length>10?`\n… và ${ds.length-10} tin nữa.`:'')+cuoi(1):`Không có tin nào nhắc tới anh/chị ${ng?tenNgayPTB(ng):'trong 7 ngày qua'}.`; }
  /* 4. tìm tin theo người / từ khoá */
  const ai=nguoiTrongCauPTB(q); let tu=q;
  if(ai){ tu=tu.replace(bdPTB(ai.name),' '); tu=tu.replace(new RegExp('(^| )'+bdPTB(ai.name).split(' ').pop()+'( |$)','g'),' '); }
  const w=tu.replace(/[?.,!:;"'()]/g,' ').split(' ').filter(x=>x.length>1&&!BO_TU_PTB.has(x)&&!BO_TU_TIN_PTB.has(x)&&!/^\d{1,2}\/\d{1,2}/.test(x)&&!['ong','ba','co','chu','bac','sep','gui'].includes(x));
  if(!ai&&!w.length&&!ng) return '**💬 Tìm tin chat** – anh/chị ghi thêm từ khoá hoặc tên người, ví dụ: "tìm tin số liệu tháng 11", "anh Nam nhắn gì hôm qua", "ai nhắc tôi hôm nay", "tin chưa đọc".';
  const ds=dsAll.filter(m=>(!ai||m.u===ai.id)&&theoNgay(m)&&(!w.length||w.every(x=>khopTim(chuTinPTB(m),x)))).sort((a,b)=>b.at.localeCompare(a.at));
  const tieu=[ai?'của '+ai.name:'', w.length?`có "${w.join(' ')}"`:'', ng?tenNgayPTB(ng):''].filter(Boolean).join(' ');
  if(!ds.length) return `Không thấy tin chat nào ${tieu}.`+cuoi(1);
  return `**💬 Tin chat ${tieu} (${ds.length})**\n**Tóm tắt:** bấm từng dòng để nhảy tới đúng tin.\n`+dongPTB(ds.slice(0,10).map(dongTinPTB))+(ds.length>10?`\n… và ${ds.length-10} tin nữa – thêm từ khoá để lọc gọn.`:'')+cuoi(1); }
const KHONG_HIEU_PTB = () => 'PTB chưa hiểu câu này. PTB trả lời được:\n'+dongPTB(['Công việc hôm nay / ngày mai / ngày 15/12 của tôi','Việc quá hạn, việc tôi đã giao','Văn bản / tờ trình chờ tôi xử lý, tờ trình của tôi đang ở đâu','Lịch tuần này','Tin chat: tin chưa đọc, ai nhắc tôi, chỉ đạo chưa nhận, tìm tin (vd "anh Nam nhắn gì về giá gỗ")','Tìm văn bản, tờ trình, việc theo từ khoá hoặc số (vd: "tìm lò sấy", "534/CVPT")','Cách dùng app (vd: "cách trình ký văn bản")']);

/* ---- PTB tự giới thiệu (bản 309, anh duyệt lời 19/12/2026): hỏi "bạn trả lời được những gì" ⇒ app trả lời ngay, không gọi AI, không trừ lượt.
   Chỉ nhận khi CẢ CÂU là hỏi về PTB – "em làm gì hôm nay", "ban KPI làm gì" vẫn đi tra việc. ---- */
const MAU_GT_PTB = (()=>{ const ai='(ban|ptb|tro ly|chatbot|bot|may)( ptb| oi)?( nay)?', dau='((chao|vay|the|a|ua|xin hoi|cho hoi|cho toi hoi)( ban| ptb| em)? )?', cuoi='( cho)?( toi| minh| em| anh| chi)?( duoc)?( vay| the| a| nhi| ha| ban| ptb| nua| di| nao)*',
  gi='(gi|nhung gi|cai gi|duoc gi|duoc nhung gi|viec gi|nhung viec gi|nhung viec nao|cau gi|cau nao|nhung cau gi|nhung cau nao|cau hoi nao|cau hoi gi|nhung cau hoi nao|nhung cau hoi gi|ve gi|ve nhung gi|nhung noi dung gi|nhung noi dung nao|noi dung gi)',
  lam='(tra loi|giup|ho tro|lam|biet|tra cuu|tra|tim)( duoc)?( cho)?( toi| minh| em| anh| chi)?( duoc)?( lam| tra loi)?', kha='( co the| co| thi| dang| se)?( the)?';
  return [`${dau}${ai}${kha} ${lam} ${gi}`, `${dau}em co the ${lam} ${gi}`, `${dau}(toi |minh |em )?(co the |co )?(duoc )?hoi( duoc)?( ban| ptb| em)?( duoc)? ${gi}`, `${dau}(giup|tra loi|ho tro) duoc ${gi}`,
    `${dau}(ban|ptb|tro ly( ptb)?|em) (la ai|la gi|ten gi|ten la gi)`, `${dau}(hay |ban |ptb |em )*(tu )?gioi thieu( ve)?( ban than| ban| ptb| tro ly| minh)*`, `(cac |nhung )?chuc nang( cua)? (ban|ptb|tro ly)( la gi| gom gi)?`, `(ban|ptb|tro ly) co (nhung |cac )?(chuc nang|kha nang)( gi| nao)?`,
    `(cach|huong dan|huong dan cach) (dung|su dung|hoi) (ptb|tro ly|ban)`, `(help|tro giup|menu)`].map(x=>new RegExp('^'+x+cuoi+'$')); })();
const HOI_GT_PTB = 'Bạn có thể trả lời những gì?';
const laHoiGTPTB = cau => { const q=bdPTB(cau).replace(/[?.!,:;…]+/g,' ').replace(/\s+/g,' ').trim(); return MAU_GT_PTB.some(r=>r.test(q)); };
const coAIPTB = () => typeof AI_PTB!=='undefined'&&AI_PTB.bat;
const goiYGTPTB = () => coAIPTB() ? ['Việc quá hạn của phòng tôi','Tuần sau tôi họp gì','Tờ trình của tôi đang ở đâu?',...(AI_PTB.traLuat?['Mức giảm trừ gia cảnh hiện nay']:['Tin chat chưa đọc'])] : ['Tôi có việc nào quá hạn?','Lịch tuần này','Tờ trình của tôi đang ở đâu?','Tin chat chưa đọc'];
function gioiThieuPTB(){ const ai=coAIPTB(), luat=ai&&AI_PTB.traLuat, p=[`**Chào ${sachPTB(tlTen(S.me))}, em là PTB, trợ lý của Phú Tài.** ${ai?'Anh/chị hỏi bằng câu bình thường, em hiểu và tìm giúp.':'Anh/chị hỏi câu ngắn gọn, em tìm giúp.'}`];
  p.push('**📂 Trong Văn phòng số**\n'+dongPTB([`**Việc:** việc hôm nay, việc quá hạn, việc đã giao${ai?', việc của từng phòng':''}`,'**Chờ xử lý:** hồ sơ đang đợi anh/chị ký, duyệt hoặc trả lời','**Văn bản, tờ trình:** tìm theo số, nội dung; xem đang ở bước nào',`**Lịch:** ${ai?'hôm nay, ngày mai, tuần sau có họp gì':'hôm nay, ngày mai, tuần này'}`,'**Tin chat:** tin chưa đọc, ai nhắc tới anh/chị, tìm tin cũ','**Cách dùng app:** trình ký, giao việc, xin nghỉ phép…']));
  if(luat) p.push('**⚖️ Quy định bên ngoài**\n'+dongPTB(['Luật, nghị định, thông tư, chính sách','Thuế, kế toán, hoá đơn, bảo hiểm xã hội, lao động',...(AI_PTB.traNgoai?['Thuế quan khi xuất khẩu đá, gỗ, viên nén sang Mỹ']:[])])+'\nEm chỉ tra trên trang chính thức và luôn kèm nguồn để anh/chị kiểm tra lại.');
  p.push('**🔒 Anh/chị yên tâm:** em chỉ tìm trong phần anh/chị được xem. Em không ký, duyệt, gửi thay anh/chị, và không trả lời về lương hay thông tin riêng của người khác.');
  p.push('**Thử hỏi em:**'); return p.join('\n\n'); }

/* ---- bộ hiểu câu hỏi ---- */
function traLoiPTB(cau){ const q=bdPTB(cau);
  if(!q) return KHONG_HIEU_PTB();
  if(laHoiGTPTB(cau)) return gioiThieuPTB();
  if(/^(chao|xin chao|hello|hi)\b/.test(q)) return `Chào ${tlTen(S.me)}. PTB có thể giúp xem việc hôm nay, việc quá hạn, văn bản / tờ trình chờ xử lý, lịch, hoặc tìm hồ sơ. Anh/chị hỏi nhé.`;
  if(coPTB(q,'luat','bao hiem','bhxh','bhyt','thue tncn','nghi dinh','thong tu','che do','quy che','dinh muc'))
    return 'Câu hỏi về **pháp luật, BHXH, quy chế** chỉ tra được khi **AI của PTB đang bật** và còn lượt. Hiện anh/chị hỏi phòng Nhân sự / Pháp chế, hoặc xem mục 📘 Hướng dẫn – quy định.';
  if(coPTB(q,'lam sao','cach ','the nao','huong dan','o dau de','bam dau')){ const h=hdPTB(q); if(h) return h; }
  if(coPTB(q,'tin nhan','nhan tin','tin chat','chat','nhac toi','nhac den toi','nhac ten toi','ai nhac','tag toi','chua doc','tin moi','nhan gi','noi gi','tim tin','da nhan gi')||(coPTB(q,'chi dao')&&coPTB(q,'chua nhan','chua bam','chua xac nhan'))) return tinPTB(q);   /* bản 161 */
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
if(typeof dongBoPTB==='function') setTimeout(dongBoPTB,0);   /* bản 307: chưa đăng nhập thì chưa có nút */
