/* ===== 🤖 PTB CÓ AI (bản 302, anh chốt 19/12/2026) =====
   • Máy chủ (/api/ai/hoi, maychu/ai_ptb.js) nhờ Claude Haiku đổi câu hỏi thành 1 LỆNH; app tự tra dữ liệu trên máy người hỏi (máy chủ đã lọc theo quyền).
     Danh sách việc, văn bản, tin chat KHÔNG gửi ra ngoài. Câu quen (nút gợi ý) PTB tự trả lời, không gọi AI, không tính lượt.
   • Không phải hỏi gì cũng trả lời: ngoài phạm vi ⇒ câu từ chối viết sẵn ở máy chủ.
   • Tra thông tư, chính sách, thuế: chỉ tìm trên trang Nhà nước, luôn kèm nguồn.
   • AI tắt / hết lượt / lỗi ⇒ PTB trả lời như cấp độ 1 (ptb.js). */
const AI_PTB = {bat:false, con:0, moiNguoi:0, traLuat:false, traNgoai:false, hoi:0};
async function napAIPTB(){ if(typeof DB==='undefined'||!DB.bat||!DB.token) return; const lan=++AI_PTB.hoi;
  try{ const r=await apiDB('/api/ai/toi'); if(lan===AI_PTB.hoi&&r&&r.ok){ Object.assign(AI_PTB,{bat:!!r.bat,con:r.con||0,moiNguoi:r.moiNguoi||0,traLuat:!!r.traLuat,traNgoai:!!r.traNgoai}); dauAIPTB(); if(!TL_AI.ds.length) veDsTL(); } }catch(e){} }
/* bản 306 (anh 19/12/2026: "2 màn hình thông báo… kỳ vậy"): lời chào 1 câu, bỏ số câu "50/50" (người dùng hiểu sai) – còn 5 câu trở xuống mới báo, nhắc không nhập thông tin mật nằm sát ô nhập */
const dongDauPTB = () => AI_PTB.bat ? (AI_PTB.con>5 ? '' : AI_PTB.con>0 ? `Hôm nay còn hỏi AI được <b>${AI_PTB.con} câu</b>` : 'Hôm nay đã hết lượt hỏi AI') : 'Chỉ đọc dữ liệu anh/chị được xem';
const nhacMatPTB = () => AI_PTB.bat&&!TL_AI.s ? '🔒 Câu hỏi gửi tới AI Claude – <b>không nhập thông tin mật</b>' : '';
const moiHoiPTB = () => 'Hỏi việc, văn bản, lịch'+(AI_PTB.bat&&AI_PTB.traLuat?', thuế…':', chat…');
function dauAIPTB(){ if(TL_AI.s) return; const e=$('#tl-phu'), n=$('#tl-mat'), o=$('#tl-o'); if(e) e.innerHTML=dongDauPTB(); if(n) n.innerHTML=nhacMatPTB(); if(o) o.placeholder=moiHoiPTB(); }
/* câu quen: đúng nút gợi ý hoặc lời chào ⇒ không cần AI */
const quenPTB = cau => { const q=bdPTB(cau).replace(/[?.!]+$/,'').trim(); return !q||laHoiGTPTB(cau)||/^(chao|xin chao|hello|hi)( ptb| em| ban)?$/.test(q)||PTB_GOI_Y.some(g=>bdPTB(g).replace(/[?.!]+$/,'')===q); };

/* ---- tìm người, đơn vị được nhắc trong câu ---- */
function nguoiAIPTB(ten){ const w=bdPTB(ten).split(' ').filter(x=>x&&!['anh','chi','ong','ba','em','co','chu','bac','sep'].includes(x)); if(!w.length) return [];
  const ds=S.users.filter(u=>u.name&&u.trangThai!=='khoa'&&(' '+bdPTB(u.name)).endsWith(' '+w.join(' '))); if(ds.length<2) return ds;
  const me=U(S.me), phong=ds.filter(u=>u.org===me.org); if(phong.length===1) return phong;
  const dv=new Set(cayDuoi(donViCua(S.me).id)), cung=ds.filter(u=>dv.has(u.org)); return cung.length===1?cung:ds; }
function donViAIPTB(ten){ const q=bdPTB(ten).replace(/^(phong|ban|don vi|xi nghiep|xn|cong ty|cty) /,''); if(!q) return [];
  const tat=o=>bdPTB(o.name).split(/[^a-z0-9]+/).filter(x=>x&&!['phong','ban','va'].includes(x)).map(x=>x[0]).join('');
  const ds=S.org.filter(o=>[o.name,viTat(o),o.id].some(x=>(' '+bdPTB(x).replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+q+' '))||(q.length>1&&tat(o)===q)); if(ds.length<2) return ds;
  const dv=new Set(cayDuoi(donViCua(S.me).id)), cung=ds.filter(o=>dv.has(o.id)); if(cung.length===1) return cung;
  const id=new Set(ds.map(o=>o.id)), goc=ds.filter(o=>!id.has(o.parent)); return goc.length===1?goc:ds; }

/* ---- chạy lệnh trên dữ liệu người hỏi được xem ---- */
const TT_AIPTB = {dang_mo:'đang mở', qua_han:'quá hạn', cho_duyet:'chờ duyệt', xong:'đã xong', tat_ca:'mọi trạng thái'};
const dauTimPTB = ds => `🔎 **Đang tìm:** ${ds.filter(Boolean).join(' · ')}\n\n`;
const khoangPTB = (a,b) => a&&b?(a===b?tenNgayPTB(a):`từ ${ngayVN(a)} đến ${ngayVN(b)}`):a?`từ ${ngayVN(a)}`:b?`đến ${ngayVN(b)}`:'';
function viecAIPTB(l){ const tu=l.tu_ngay, den=l.den_ngay; let ten='việc của tôi', loc=t=>laNguoiLam(t), nguoi=false;
  if(l.pham_vi==='toi_giao'){ ten='việc tôi đã giao'; loc=t=>t.creator===S.me&&!laNguoiLam(t); nguoi=true; }
  if(l.nguoi){ const ds=nguoiAIPTB(l.nguoi); if(!ds.length) return `Không tìm thấy người tên **${sachPTB(l.nguoi)}** trong danh bạ.`;
    if(ds.length>1) return `Có **${ds.length}** người tên **${sachPTB(l.nguoi)}**, anh/chị hỏi lại kèm họ tên đầy đủ:\n`+dongPTB(ds.slice(0,8).map(u=>`${u.name} – ${tenNgan(O(u.org))}`));
    const u=ds[0], g=loc, giao=l.pham_vi==='toi_giao'; ten=(giao?'việc tôi giao ':'việc của ')+u.name; loc=t=>laNguoiLam(t,u.id)&&(!giao||g(t)); nguoi=false; }
  else if(l.pham_vi==='don_vi'||l.don_vi){ let o=O((U(S.me)||{}).org); if(l.don_vi){ const ds=donViAIPTB(l.don_vi); if(!ds.length) return `Không tìm thấy phòng / đơn vị **${sachPTB(l.don_vi)}**.`;
      if(ds.length>1) return `Có **${ds.length}** phòng / đơn vị khớp **${sachPTB(l.don_vi)}**, anh/chị ghi rõ hơn:\n`+dongPTB(ds.slice(0,8).map(x=>tenNgan(x)+(O(x.parent)?` (${tenNgan(O(x.parent))})`:''))); o=ds[0]; }
    const cay=new Set(cayDuoi(o.id)), giao=l.pham_vi==='toi_giao'; ten=(giao?'việc tôi giao ':'việc của ')+tenNgan(o); loc=t=>(cay.has(t.assigneeOrg)||nguoiLam(t).some(x=>cay.has((U(x)||{}).org)))&&(!giao||t.creator===S.me); nguoi=true; }
  const tt={dang_mo:t=>!['xong','huy'].includes(t.status), qua_han:quaHan, cho_duyet:t=>t.status==='duyet', xong:t=>t.status==='xong', tat_ca:t=>t.status!=='huy'}[l.trang_thai];
  const ds=S.tasks.filter(t=>thayViec(t)&&loc(t)&&tt(t)&&(!tu||(t.due&&t.due>=tu))&&(!den||(t.due&&t.due<=den))&&(!l.tu_khoa||khopTim(t.title+' '+(t.desc||''),l.tu_khoa))).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const kh=khoangPTB(tu,den), dau=dauTimPTB([ten,TT_AIPTB[l.trang_thai],kh?'hạn '+kh:'',l.tu_khoa?`có "${sachPTB(l.tu_khoa)}"`:'']);
  const dong=t=>nguoi?`${lkPTB('viec',t.id,t.title)} – ${sachPTB(nguoiLam(t).map(tlTen).filter(Boolean).join(', '))||tenNgan(O(t.assigneeOrg))}${t.due?` – hạn ${ngayVN(t.due)}${quaHan(t)?' (**quá hạn**)':''}`:''} – ${TL_VIEC[t.status]||t.status}`:viecDongPTB(t);
  return dau+(ds.length?`**✅ Có ${ds.length} việc**\n`+dongPTB(ds.slice(0,15).map(dong))+(ds.length>15?`\n… và ${ds.length-15} việc nữa – xem trang Giao việc.`:''):'Không có việc nào khớp.')+(nguoi||l.nguoi?'\n(Chỉ gồm việc anh/chị được quyền xem.)':''); }
function lichAIPTB(l){ const a=l.tu_ngay||l.den_ngay||homNay(); let b=l.den_ngay||(l.tu_ngay?l.tu_ngay:congNgay(a,6)); if(b>congNgay(a,30)) b=congNgay(a,30); const r=[];
  for(let d=a;d<=b;d=congNgay(d,1)){ const ds=mucNgay(d).filter(m=>m.k==='hen'&&(!l.tu_khoa||khopTim(m.e.ten+' '+(m.e.noi||''),l.tu_khoa))); if(ds.length) r.push(`**${tenNgayPTB(d)}**\n`+dongPTB(ds.map(m=>`${gioLich(m.e)} – ${sachPTB(m.e.ten)}${m.e.noi?' · '+sachPTB(m.e.noi):''}`))); }
  return dauTimPTB(['lịch của tôi',khoangPTB(a,b),l.tu_khoa?`có "${sachPTB(l.tu_khoa)}"`:''])+(r.length?r.join('\n\n'):'Không có lịch nào.'); }
function chayLenhPTB(l, cau){ const tu=sachPTB(l.tu_khoa), k=khoangPTB(l.tu_ngay,l.den_ngay), tim=ten=>dauTimPTB([ten,`"${tu}"`])+(timPTB(bdPTB(tu))||'Không thấy hồ sơ nào khớp trong phần anh/chị được xem.');
  if(l.lenh==='viec') return viecAIPTB(l);
  if(l.lenh==='lich') return lichAIPTB(l);
  if(l.lenh==='ngay'){ const ng=l.tu_ngay||homNay(); return dauTimPTB(['công việc của tôi',tenNgayPTB(ng)])+ngayCuaToiPTB(ng); }
  if(l.lenh==='cho_xu_ly'){ const c=choToiPTB(); return dauTimPTB(['mục đang chờ tôi xử lý'])+(c.length?`**📥 Có ${c.length} mục**\n`+dongPTB(c.slice(0,20))+(c.length>20?`\n… và ${c.length-20} mục nữa.`:''):'Không có gì chờ anh/chị xử lý. 👍'); }
  if(l.lenh==='van_ban') return tu?tim('văn bản, hồ sơ'):dauTimPTB(['văn bản của tôi'])+cvPTB('');
  if(l.lenh==='to_trinh') return tu?tim('tờ trình, hồ sơ'):dauTimPTB(['tờ trình của tôi'])+trPTB();
  if(l.lenh==='tim') return tu?tim('hồ sơ'):KHONG_HIEU_PTB();
  if(l.lenh==='tin_chat'){ const ng=l.tu_ngay?' '+ngayVN(l.tu_ngay):'', ten=sachPTB(l.nguoi).replace(/^(anh|chị|ông|bà|em|cô|chú|bác)\s+/i,'');
    if(l.kieu_tin==='chua_doc') return dauTimPTB(['tin chat chưa đọc'])+tinPTB('tin chua doc');
    if(l.kieu_tin==='nhac_toi') return dauTimPTB(['tin chat nhắc tới tôi',k])+tinPTB('ai nhac toi'+ng);
    return dauTimPTB(['tin chat',ten?'của '+ten:'',tu?`có "${tu}"`:'',l.tu_ngay?tenNgayPTB(l.tu_ngay):''])+tinPTB(bdPTB(`tin ${ten?'anh '+ten:''} ${tu}${ng}`)); }
  if(l.lenh==='huong_dan') return dauTimPTB(['cách dùng app',tu?`"${tu}"`:''])+(hdPTB(bdPTB(tu))||hdPTB(bdPTB(cau))||'Chưa có bài hướng dẫn khớp. Anh/chị mở mục 📘 Hướng dẫn hoặc hỏi Phòng CNTT.');
  return 'PTB chưa rõ ý câu hỏi. Anh/chị ghi rõ hơn: việc, lịch, văn bản hay tờ trình **của ai**, **ngày nào**.'; }

async function hoiAIPTB(q){ const tra={role:'assistant',content:'Đang tìm…'}, ab=new AbortController(); TL_AI.ds.push({role:'user',content:q},tra); TL_AI.dang=true; TL_AI.ab=ab; veDsTL();
  const cap1=ly=>{ let t; try{ t=traLoiPTB(q); }catch(e){ t=KHONG_HIEU_PTB(); } return (ly?`⚠️ ${ly} PTB trả lời theo cách cũ (không dùng AI).\n\n`:'')+t; };
  let r=null; try{ r=await apiDB('/api/ai/hoi',{json:{cau:q}, han:100000}); }catch(e){}
  if(ab.signal.aborted) return; if(r&&r.con!==undefined) AI_PTB.con=r.con;
  try{
    if(!r||!r.ok) tra.content=cap1('Không gọi được phần AI.');
    else if(r.kq==='tat'){ AI_PTB.bat=false; tra.content=cap1(''); }
    else if(r.kq==='het'||r.kq==='loi') tra.content=cap1(r.chu||'');
    else if(r.kq==='lenh') tra.content=chayLenhPTB(r.lenh,q);
    else if(r.kq==='luat'){ tra.content=`${r.ngoai?'🌐 **Tra cứu thuế quan nước ngoài** · trang chính thức, dịch sang tiếng Việt':'🔎 **Tra cứu quy định** · chỉ tìm trên trang của Nhà nước'}\n\n${r.chu}`; tra.nguon=r.nguon||[]; tra.chuaDoi=r.chuaDoi||[]; tra.ngoai=!!r.ngoai; tra.mucChuaDoi=r.mucChuaDoi||[]; }
    else tra.content='🚫 '+(r.chu||'PTB không trả lời câu này.'); }
  catch(e){ tra.content='PTB gặp lỗi khi tra cứu – anh/chị thử lại hoặc báo Phòng CNTT.'; if(typeof console!=='undefined') console.error('PTB AI',e); }
  TL_AI.dang=false; TL_AI.ab=null; if(TL_AI.ds.length>40) TL_AI.ds.splice(0,TL_AI.ds.length-40); dauAIPTB(); veDsTL(); }
/* nguồn tra cứu: luôn hiện, mở trang gốc ở tab mới */
function nguonTL(x){ if(!x.nguon||!x.nguon.length) return ''; return `<div class="tl-nguon"><b>Nguồn:</b>${x.nguon.map(n=>`<div>• <a href="${esc(linkAnToan(n.url))}" target="_blank" rel="noopener noreferrer">${esc(n.ten)}</a>${n.ngay?` (${esc(n.ngay)})`:''}${x.ngoai&&(n.trich||[]).length?`<div class="tl-goc"><b>Câu gốc:</b> “${esc(n.trich[0])}”</div>`:''}</div>`).join('')}
  ${x.chuaDoi&&x.chuaDoi.length?`<div class="tl-canh">⚠️ Số hiệu <b>${esc(x.chuaDoi.join(', '))}</b> không thấy trong đoạn trích của nguồn – mở trang gốc để kiểm tra.</div>`:''}
  ${x.mucChuaDoi&&x.mucChuaDoi.length?`<div><b>Cần đối chiếu ở trang gốc:</b> mức <b>${esc(x.mucChuaDoi.join(' · '))}</b> (câu gốc trích ở trên quá ngắn, chưa thấy các số này).</div>`:''}
  <div><b>AI tóm tắt, có thể sai.</b> Mở văn bản gốc kiểm tra trước khi áp dụng.${x.ngoai?' Mức thuế cho từng lô hàng phải tra theo <b>mã HS</b>.':''}</div></div>`; }

/* ---------- Quản trị hệ thống → thẻ 🤖 AI cho trợ lý PTB ---------- */
const QT_AI = {d:null, dang:false, loi:''};
function theAIPTB(){ if(typeof DB==='undefined'||!DB.bat||!laQTHT(toi())) return ''; if(!QT_AI.d&&!QT_AI.dang) setTimeout(napQTAI,0); return `<div class="the" id="the-ai">${ruotAIPTB()}</div>`; }
async function napQTAI(){ QT_AI.dang=true; try{ const r=await apiDB('/api/ai/quantri'); if(r&&r.ok){ QT_AI.d=r; QT_AI.loi=''; } else QT_AI.loi=(r&&r.loi)||'Máy chủ chưa có phần AI'; }catch(e){ QT_AI.loi='Không gọi được máy chủ'; } QT_AI.dang=false; veQTAI(); }
function veQTAI(){ const e=$('#the-ai'); if(e) e.innerHTML=ruotAIPTB(); }
const usdAI = n => (+n||0).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:(+n||0)<0.1?4:2});
const LENH_AIPTB = {ngay:'Việc trong ngày',viec:'Việc',lich:'Lịch',cho_xu_ly:'Chờ xử lý',van_ban:'Văn bản',to_trinh:'Tờ trình',tin_chat:'Tin chat',tim:'Tìm hồ sơ',huong_dan:'Hướng dẫn',phap_luat:'Quy định (không tra)',thue_nuoc_ngoai:'Thuế nước ngoài (không tra)',co_nguon_ngoai:'Tra thuế nước ngoài',khong_nguon_ngoai:'Tra thuế nước ngoài – không có căn cứ',chua_ro:'Chưa rõ ý',co_nguon:'Tra quy định',khong_nguon:'Tra quy định – không có căn cứ',
  ngoai_pham_vi:'Từ chối: ngoài phạm vi',thong_tin_mat:'Chặn: hỏi thông tin mật',khong_phu_hop:'Chặn: không phù hợp',thao_tac:'Từ chối: nhờ làm thay',lach_luat:'Chặn: lách quy định'};
/* bản 303 (anh chốt 19/12/2026): 3 mức Tắt / Chỉ tôi / Mọi người. "Chỉ tôi" = tắt riêng mọi tài khoản khác; máy chủ kiểm danh sách này */
const idToiAI = () => ((typeof nguoiDN==='function'&&nguoiDN())||toi()).id;
const khacToiAI = () => S.users.filter(u=>u.id!==idToiAI()).map(u=>u.id);
function cheDoAI(c){ if(!c.bat) return 'tat'; const t=new Set(c.tat), kh=S.users.filter(u=>u.id!==idToiAI()&&u.trangThai!=='khoa'); return kh.length&&!t.has(idToiAI())&&kh.every(u=>t.has(u.id))?'toi':'het'; }
function datCheDoAI(k){ const c=QT_AI.d.cfg; if(cheDoAI(c)===k) return;
  if(k==='tat') return luuQTAI({bat:false});
  if(k==='toi') return luuQTAI({bat:true, tat:khacToiAI()});
  const n=S.users.filter(u=>u.trangThai!=='khoa').length, cu=cheDoAI({...c,bat:true})==='toi'; if(!hoi(`Bật AI cho mọi người (${n} tài khoản)? Trần chi ${c.tranThang} USD mỗi tháng.`,()=>datCheDoAI('het'))) return;
  luuQTAI(cu?{bat:true, tat:[]}:{bat:true}); }
function ruotAIPTB(){ const d=QT_AI.d; if(!d) return `<h2>🤖 AI cho trợ lý PTB</h2><div>${QT_AI.loi?esc(QT_AI.loi)+' <button class="nut nho" onclick="napQTAI()">Thử lại</button>':'Đang tải…'}</div>`;
  const c=d.cfg, cd=cheDoAI(c), pt=c.tranThang>0?Math.min(100,Math.round(d.tien/c.tranThang*100)):100, so=(id,ten,v,sau,max)=>`<label class="ai-so"><b>${ten}</b><span><input type="number" id="ai-${id}" min="0" max="${max}" value="${v}"> ${sau}</span></label>`;
  const dl=new Map(d.nguoi.map(x=>[x.uid,x])), q=bdPTB(QT_AI.tim||''), ds=S.users.filter(u=>u.trangThai!=='khoa'&&(!q||bdPTB(u.name+' '+(u.tk||'')).includes(q))).sort((a,b)=>((dl.get(b.id)||{}).thang||0)-((dl.get(a.id)||{}).thang||0)||a.name.localeCompare(b.name,'vi'));
  return `<div class="dau-the"><h2>🤖 AI cho trợ lý PTB</h2><div class="phai"><button class="nut" onclick="napQTAI()">↻ Tải lại</button></div></div>
  <div><b>Ai được dùng AI:</b> ${{tat:'đang <b>TẮT</b>, PTB trả lời như cũ',toi:'<b>chỉ mình anh/chị</b>',het:'<b>mọi người</b>'+(c.tat.length?`, trừ ${c.tat.length} người bị tắt riêng`:'')}[cd]}${c.bat&&!d.coKhoa?' – nhưng <b>chưa có khoá API trên máy chủ</b>, PTB vẫn trả lời như cũ':''}</div>
  <div class="hang" style="gap:8px;margin-top:6px;flex-wrap:wrap">${[['tat','⏸ Tắt'],['toi','👤 Chỉ bật cho tôi'],['het','👥 Bật cho mọi người']].map(([k,t])=>`<button class="nut ${cd===k?'chinh':''}" aria-pressed="${cd===k}" onclick="datCheDoAI('${k}')">${t}</button>`).join('')}</div>
  <label class="hang" style="flex-wrap:nowrap;align-items:flex-start;gap:8px;margin-top:6px"><input type="checkbox" ${c.traLuat?'checked':''} onchange="luuQTAI({traLuat:this.checked})" style="margin-top:4px"><span><b>Cho tra cứu thông tư, chính sách, thuế</b> – chỉ tìm trên các trang Nhà nước ghi bên dưới</span></label>
  <label class="hang" style="flex-wrap:nowrap;align-items:flex-start;gap:8px;margin-top:6px"><input type="checkbox" ${c.traNgoai?'checked':''} onchange="luuQTAI({traNgoai:this.checked})" style="margin-top:4px"><span><b>Cho tra cứu thuế quan nước ngoài</b> (Mỹ) – trả lời tiếng Việt kèm câu gốc, tính chung số câu tra quy định</span></label>
  <div style="margin-top:10px"><b>Chi phí tháng này: ${usdAI(d.tien)} / ${usdAI(c.tranThang)} USD</b> (${pt}%)<div class="ai-thanh"><i class="${pt>=c.canh?'do':''}" style="width:${pt}%"></i></div></div>
  ${d.loiCuoi?`<div style="color:#c62828;margin-top:6px"><b>Lỗi gần nhất:</b> ${esc(d.loiCuoi)}</div>`:''}
  <div class="ai-luoi">${so('moiNguoi','Mỗi người mỗi ngày',c.moiNguoi,'câu',1000)}${so('luatMoiNguoi','Trong đó tra quy định',c.luatMoiNguoi,'câu',1000)}${so('tranThang','Trần chi mỗi tháng',c.tranThang,'USD',1000)}${so('canh','Báo quản trị khi đạt',c.canh,'% trần',100)}${so('chanToiDa','Khoá AI tới hết ngày khi có',c.chanToiDa,'câu bị chặn (0 = không khoá)',100)}</div>
  <label class="ai-o"><b>Từ cấm thêm</b> (cách nhau bằng dấu phẩy; từ tục đã chặn sẵn)<textarea id="ai-tuCam" rows="2">${esc(c.tuCam.join(', '))}</textarea></label>
  <label class="ai-o"><b>Trang được tra quy định</b> (mỗi dòng 1 trang hoặc cách nhau bằng dấu phẩy; chỉ nhận trang Nhà nước)<textarea id="ai-nguonLuat" rows="4">${esc(c.nguonLuat.join('\n'))}</textarea></label>
  ${Array.isArray(c.nguonNgoai)?`<label class="ai-o"><b>Trang nước ngoài được tra thuế quan</b> (nhận trang chính phủ Mỹ đuôi .gov và trungtamwto.vn)<textarea id="ai-nguonNgoai" rows="4">${esc(c.nguonNgoai.join('\n'))}</textarea></label>`:''}
  <button class="nut chinh" onclick="luuHetQTAI()">💾 Lưu</button>
  <details ${QT_AI.moNguoi?'open':''} ontoggle="QT_AI.moNguoi=this.open"><summary><b>Từng người</b> – bật / tắt, số câu, chi phí (${c.tat.length?c.tat.length+' người đang tắt':'ai cũng dùng được'})</summary>
    <input placeholder="Tìm tên…" value="${esc(QT_AI.tim||'')}" onchange="QT_AI.tim=this.value;veQTAI()" style="margin:8px 0;width:min(320px,100%)">
    <div class="ai-ds">${ds.slice(0,100).map(u=>{ const x=dl.get(u.id)||{}; return `<label class="ai-ng"><input type="checkbox" ${c.tat.includes(u.id)?'':'checked'} onchange="tatNguoiAI('${esc(u.id)}',!this.checked)"><span><b>${esc(u.name)}</b><br>Hôm nay ${x.nay||0} · tháng ${x.thang||0} câu · ${usdAI(x.gia)} USD${x.chan?` · <b style="color:#c62828">${x.chan} câu bị chặn</b>`:''}</span></label>`; }).join('')}</div>${ds.length>100?`<div>Còn ${ds.length-100} người – gõ tên để tìm.</div>`:''}</details>
  <details ${QT_AI.moGan?'open':''} ontoggle="QT_AI.moGan=this.open"><summary><b>50 câu hỏi gần nhất</b></summary><div class="ai-ds">${d.gan.length?d.gan.map(x=>`<div class="ai-ng"><span><b>${esc((U(x.uid)||{}).name||x.uid)}</b> · ${esc(new Date(x.at).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))} · ${esc(LENH_AIPTB[x.lenh]||x.lenh||'')}${x.loi?` · <b style="color:#c62828">${esc(x.loi)}</b>`:''}<br>${esc(x.cau||'(đã xoá nội dung)')}</span></div>`).join(''):'Chưa có câu nào.'}</div><div>Nội dung câu hỏi giữ 90 ngày; số cá nhân đã che.</div></details>`; }
async function luuQTAI(d){ if(!laQTHT(toi())){ toast('Chỉ Quản trị hệ thống chỉnh được'); return; } let r; try{ r=await apiDB('/api/ai/quantri',{json:d}); }catch(e){ r={ok:false,loi:'Không gọi được máy chủ'}; }
  if(r&&r.ok){ ghiNK('AI trợ lý PTB: đổi '+Object.keys(d).map(k=>({bat:d.bat?'bật AI':'tắt AI',traLuat:d.traLuat?'bật tra quy định':'tắt tra quy định',traNgoai:d.traNgoai?'bật tra thuế nước ngoài':'tắt tra thuế nước ngoài',tat:'danh sách người được dùng'})[k]||'hạn mức, nguồn, từ cấm').filter((x,i,a)=>a.indexOf(x)===i).join(', ')); luu(); toast('Đã lưu'); await napQTAI(); napAIPTB(); } else { toast((r&&r.loi)||'Chưa lưu được'); veQTAI(); } }
function luuHetQTAI(){ const d={}; for(const k of ['moiNguoi','luatMoiNguoi','tranThang','canh','chanToiDa']){ const v=$('#ai-'+k).value; if(v===''||!(+v>=0)){ toast('Nhập đủ các ô số'); return; } d[k]=+v; }
  d.tuCam=$('#ai-tuCam').value.split(/[,\n]/); d.nguonLuat=$('#ai-nguonLuat').value.split(/[\s,]+/); const ng=$('#ai-nguonNgoai'); if(ng) d.nguonNgoai=ng.value.split(/[\s,]+/); luuQTAI(d); }
function tatNguoiAI(id,tat){ const s=new Set(QT_AI.d.cfg.tat); if(tat) s.add(id); else s.delete(id); luuQTAI({tat:[...s]}); }
