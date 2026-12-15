/* bản 61: THƯ KÝ LÃNH ĐẠO – kiểm soát lịch của sếp (anh chốt làm trọn 9 phần 07/12/2026)
   1 Uỷ quyền   S.thuKy=[{id,sep,tk,muc:'xem'|'dat'|'toan',tu,den,at,boi}] (Tài khoản → 🗂️ Thư ký lãnh đạo; sếp tự gán ở Lịch lãnh đạo)
   2 Xem lịch sếp: trang Lịch có “Lịch của: Tôi / Ông A / Gộp các sếp”; lịch e.riengTu chỉ hiện “🔒 Bận” với thư ký
   3 Đăng ký làm việc  S.dkGap=[{id,nguoi,sep,nd,phut,duKien[],ngayMM,gioMM,taiLieu,tt,ngay,gio,den,noi,ly,xuLy,lhId,at,ls[]}]
     tt: cho (chờ xếp) · trinh (trình sếp) · doi (đề nghị giờ khác) · xep (đã xếp) · tuchoi · huy
   4 Chống trùng: trungLich / khoangTrong (07:30–17:30, bước 30 phút); giờ chặn e.chan (lịch cá nhân, không xếp lịch khác)
   5 Trả lời thay: e.phanHoi[sep].thay = thư ký (cần mức toàn quyền; họp bắt buộc sếp tự xác nhận)
   6 Chuẩn bị họp: e.chuanBi['sep|ngày']=[{t,xong,u,at}], e.taiLieu['ngày']=[tệp]; nhắc thư ký còn việc chưa xong (hôm nay / ngày mai)
   7 Lịch công tác tuần BGĐ: S.lichTuanLD=[{id,tuan,seps,dong[],ghi,at,u,lan,tin}] – đăng bảng tin, báo người liên quan, in / lưu PDF
   8 Kết luận họp: e.ketLuan['ngày']={nd,u,at}; mỗi dòng kết luận có nút ＋ Giao việc
   9 Phía sếp: Hôm nay “Thư ký đã xếp N lịch mới, M đăng ký chờ duyệt” (e.datBoi, e.sepXem, e.sepKhong); nhật ký S.nkThuKy */
const MUC_TK = {xem:['👁 Chỉ xem lịch',1], dat:['✏️ Xem + đặt / sửa lịch',2], toan:['🗝 Toàn quyền (cả trả lời mời họp thay)',3]};
const tkConHan = x => { const hn=homNay(); return (!x.tu||x.tu<=hn)&&(!x.den||x.den>=hn); };
function quyenLich(sep,muc='xem',u=S.me){ if(!sep||sep===u) return true; const x=(S.thuKy||[]).find(x=>x.sep===sep&&x.tk===u&&tkConHan(x)&&U(x.sep)); return !!x&&MUC_TK[x.muc][1]>=MUC_TK[muc][1]; }
const mucTKCua = (sep,u=S.me) => ((S.thuKy||[]).find(x=>x.sep===sep&&x.tk===u&&tkConHan(x))||{}).muc||'xem';
const sepCua = (u=S.me) => [...new Set((S.thuKy||[]).filter(x=>x.tk===u&&tkConHan(x)&&U(x.sep)).map(x=>x.sep))];
const thuKyCua = sep => [...new Set((S.thuKy||[]).filter(x=>x.sep===sep&&tkConHan(x)&&U(x.tk)).map(x=>x.tk))];
const coThuKy = sep => thuKyCua(sep).length>0;
const tenNganU = id => { const u=U(id); return u?xungHo(u)+u.name.split(' ').slice(-1)[0]:''; };
const tenDayDu = id => { const u=U(id); return u?xungHo(u)+u.name:''; };
const tenU = id => (U(id)||{}).name||'';
/* chủ lịch đang thao tác: chỉ trên trang Lịch, thư ký chọn xem lịch sếp (UI.lichCua) hoặc vừa bấm 1 lịch của sếp (UI.lichCuaMo) */
function chuLich0(){ const c=UI.lichCua; return c&&c!=='*'&&U(c)&&quyenLich(c)?c:S.me; }
function chuLich(){ if(trangHienTai()!=='lich') return S.me; const c=UI.lichCuaMo; return c&&U(c)&&quyenLich(c)?c:chuLich0(); }
const laThay = () => chuLich()!==S.me;
const tenDat = () => laThay()?`${tenU(chuLich())} (thư ký ${tenU(S.me)})`:tenU(S.me);
function ghiNKTK(sep,t,tk=S.me){ if(!sep||sep===tk) return; S.nkThuKy=S.nkThuKy||[]; S.nkThuKy.unshift({at:new Date().toISOString(),tk,sep,t}); S.nkThuKy.length=Math.min(S.nkThuKy.length,500); }
function quaChu(m,f){ if(!m||!m.chu) return f(); const c=UI.lichCuaMo; UI.lichCuaMo=m.chu; try{ return f(); } finally{ UI.lichCuaMo=c; } }
function mucLich(d){ const ss=sepCua();
  if(UI.lichCua==='*'&&ss.length) return ss.flatMap(s=>mucNgay(d,s).filter(m=>m.k==='hen'||m.k==='nghi').map(m=>({...m,chu:s}))).sort((a,b)=>(a.gio||'').localeCompare(b.gio||''));
  const u=chuLich0(); return u===S.me?mucNgay(d):mucNgay(d,u).filter(m=>m.k==='hen'||m.k==='nghi').map(m=>({...m,chu:u})); }
const laAn = e => !!e.riengTu && e.u!==S.me && chuLich()!==S.me;
const dongAn = m => `<div class="dong-lich ml-chan"><span class="ic-l">🔒</span><div class="gio-l">${gioLich(m.e)}</div><div class="ten"><div class="t">Bận</div><div class="phu">Lịch riêng tư của ${esc(tenDayDu(m.e.u))}</div></div></div>`;
function nhanThuKy(e,m){ let h=''; if(m&&m.chu&&UI.lichCua==='*'&&trangHienTai()==='lich') h+=`<span class="nhan den">👤 ${esc(tenNganU(m.chu))}</span> `;
  if(e.datBoi&&e.datBoi!==S.me) h+=`<span class="nhan trang">✍️ thư ký ${esc(tenU(e.datBoi))} xếp</span> `;
  else if(e.datBoi===S.me&&e.u!==S.me) h+='<span class="nhan trang">✍️ bạn xếp hộ</span> ';
  if(e.datBoi&&e.sepKhong) h+=`<span class="nhan do">✗ ${esc(e.u===S.me?'Bạn':tenNganU(e.u))} không đồng ý: ${esc(e.sepKhong)}</span> `;
  else if(e.datBoi&&!e.sepXem) h+=`<span class="nhan cam">chờ ${esc(e.u===S.me?'bạn':tenNganU(e.u))} xem</span> `;
  const cb=m&&(e.chuanBi||{})[chuLich()+'|'+m.d]; if(cb&&cb.length) h+=`<span class="nhan ${cb.every(x=>x.xong)?'xanh':'cam'}">🧰 ${cb.filter(x=>x.xong).length}/${cb.length}</span> `;
  if(m&&(e.ketLuan||{})[m.d]) h+='<span class="nhan xanh">📝 có kết luận</span> ';
  return h; }
/* thanh “Lịch của:” trên trang Lịch (chỉ hiện với người đang là thư ký) */
function thanhLichCua(){ const ss=sepCua(); if(!ss.length) return ''; const c=UI.lichCua&&(UI.lichCua==='*'||ss.includes(UI.lichCua))?UI.lichCua:'', sep=c&&c!=='*'?c:null;
  const b=(v,t)=>`<button class="${c===v?'on':''}" onclick="UI.lichCua='${v}';UI.lichCuaMo='';ve()">${t}</button>`;
  return `<div class="lich-cua"><span class="nhan-lc">Lịch của:</span>${b('','🙋 Tôi')}${ss.map(s=>b(s,'👤 '+esc(tenNganU(s)))).join('')}${ss.length>1?b('*','👥 Gộp các sếp'):''}</div>
    ${sep?`<div class="lc-bao">Đang xem lịch của <b>${esc(tenDayDu(sep))}</b> · quyền của bạn: <b>${MUC_TK[mucTKCua(sep)][0]}</b>${mucTKCua(sep)==='xem'?' – không đặt / sửa được':''}</div>`
      :c==='*'?'<div class="lc-bao">Đang xem <b>gộp lịch các sếp</b> – mỗi lịch ghi tên sếp. Bấm <b>＋ Đặt lịch cho…</b> để chọn sếp.</div>':''}`; }
function chonSepDat(ngay){ const ss=sepCua().filter(s=>quyenLich(s,'dat')); if(!ss.length){ toast('Bạn chỉ có quyền xem lịch các sếp'); return; }
  hopNho(`<div class="hoi-noi"><b>Đặt lịch cho ai?</b></div><div class="ds-chon">${ss.map(s=>`<button class="nut to" onclick="dongHopNho();UI.lichCuaMo='${s}';moLich(null,'${ngay}')">👤 ${esc(tenDayDu(s))}</button>`).join('')}</div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button></div>`); }

/* ---------- 4. chống trùng lịch, gợi ý giờ trống ---------- */
function trungLich(u,ngay,gio,den,boQua){ if(!u||!ngay||!gio) return []; const a=new Date(ngay+'T'+gio+':00').getTime(), b=den?new Date(ngay+'T'+den+':00').getTime():a+3600000;
  return (S.lichHen||[]).filter(e=>e.id!==boQua&&!e.caNgay&&e.gio&&cuaToiLich(e,u)&&coNgay(e,ngay)&&!xongNgay(e,ngay)&&(phCua(e,u)||{}).tl!=='khong')
    .concat(typeof nghiTrung==='function'?nghiTrung(u,ngay):[])   /* bản 73: ngày nghỉ (đơn chờ / đã duyệt) cũng tính là bận */
    .filter(e=>batDau(e,ngay).getTime()<b&&ketThuc(e,ngay).getTime()>a); }
const hhmm = p => String(Math.floor(p/60)).padStart(2,'0')+':'+String(p%60).padStart(2,'0');
const congPhut = (g,p) => { if(!g) return ''; const [h,m]=g.split(':').map(Number); return hhmm(Math.min(23*60+59,h*60+m+(+p||60))); };
function khoangTrong(us,ngay,phut,boQua,n=4){ const r=[], now=new Date(); phut=+phut||60;
  for(let p=7*60+30;p+phut<=17*60+30&&r.length<n;p+=30){ const g=hhmm(p), den=hhmm(p+phut);
    if(ngay===homNay()&&new Date(ngay+'T'+g+':00')<now) continue; if(us.every(u=>!trungLich(u,ngay,g,den,boQua).length)) r.push(g); } return r; }
const moTaTrung = (u,ds) => `${u===S.me?'Bạn':tenDayDu(u)}: ${ds.map(e=>(e.chan?'⛔ giờ chặn ':'')+(e.riengTu&&e.u!==S.me?'bận (riêng tư)':'“'+e.ten+'”')+' '+gioLich(e)).join('; ')}`;
function kiemTrungKhiLuu(){ const L=LD; if(L.caNgay||L.chan||!L.gio) return true; const us=[chuLich(),...(L.loai==='hop'?L.moi:[])];
  const ds=us.map(u=>({u,t:trungLich(u,L.ngay,L.gio,L.den,L.id)})).filter(x=>x.t.length); if(!ds.length) return true;
  const phut=L.den?Math.max(30,(new Date(L.ngay+'T'+L.den)-new Date(L.ngay+'T'+L.gio))/60000):60, goi=khoangTrong(us,L.ngay,phut,L.id);
  const msg=`⚠️ Trùng giờ ${L.gio}${L.den?'–'+L.den:''} ngày ${ngayVN(L.ngay)}:\n`+ds.slice(0,6).map(x=>'• '+moTaTrung(x.u,x.t)).join('\n')+(ds.length>6?`\n• … và ${ds.length-6} người khác`:'')
    +`\n${goi.length?'🕘 Giờ trống cùng ngày: '+goi.join(', '):'Ngày này không còn khoảng trống phù hợp.'}\nVẫn lưu lịch?`;
  return hoi(msg,()=>luuLich()); }

/* ---------- 5. trả lời thay: khi không được phép thì hiện trạng thái + lý do ---------- */
function khongTraThay(e,me){ const p=phCua(e,me), tt=p?`<span class="nhan ${TL_LICH[p.tl][1]}">${e.batBuoc&&p.tl==='co'?'✓ Đã nhận':TL_LICH[p.tl][0]}</span>${p.thay?' (thư ký trả lời thay)':''}`:'<span class="nhan cam">Chưa trả lời</span>';
  if(e.batBuoc) return `<div class="ph-hop bb"><b>📌 Họp BẮT BUỘC</b> – ${esc(tenDayDu(me))} tự xác nhận. Trạng thái: ${tt}</div>`;
  if(!quyenLich(me,'toan')) return `<div class="ph-hop"><b>${esc(tenDayDu(me))}</b>: ${tt}<div>Quyền của bạn: <b>${MUC_TK[mucTKCua(me)][0]}</b> – cần mức <b>toàn quyền</b> để trả lời thay.</div></div>`;
  return ''; }

/* ---------- 6. chuẩn bị họp + tài liệu đọc trước ---------- */
const CB_MAC = ['Phòng họp, máy chiếu','Xe đưa đón','Tài liệu cho sếp đọc trước','Đón tiếp khách','Nước uống / ăn trưa'];
const dsCB = (e,sep,d) => (e.chuanBi||{})[sep+'|'+d] || CB_MAC.map(t=>({t,xong:false}));
function layCB(e,sep,d){ e.chuanBi=e.chuanBi||{}; const k=sep+'|'+d; if(!e.chuanBi[k]) e.chuanBi[k]=CB_MAC.map(t=>({t,xong:false})); return e.chuanBi[k]; }
function hopChuanBi(e,d,sep=chuLich()){ if(!e||loaiLich(e)!=='hop'||!cuaToiLich(e,sep)) return ''; const sua=quyenLich(sep,'dat'), tl=(e.taiLieu||{})[d]||[];
  const xemCB=quyenLich(sep)&&(sep!==S.me||coThuKy(sep)); if(!xemCB&&!tl.length) return '';
  const ds=dsCB(e,sep,d), xong=ds.filter(x=>x.xong).length;
  return `<div class="cb-hop"><div class="hang" style="flex-wrap:wrap"><b>🧰 Chuẩn bị cho ${esc(sep===S.me?'bạn':tenNganU(sep))}</b>${xemCB?`<span class="nhan ${xong===ds.length?'xanh':'cam'}">${xong}/${ds.length} xong</span>`:''}</div>
    ${xemCB?ds.map((x,i)=>`<label class="cb-dong ${x.xong?'xong':''}"><input type="checkbox" ${x.xong?'checked':''} ${sua?'':'disabled'} onchange="doiCB('${e.id}','${d}','${sep}',${i})"><span>${esc(x.t)}</span>${x.xong&&x.u?`<small>✓ ${esc(tenU(x.u).split(' ').slice(-1)[0])} ${gioVN(x.at)}</small>`:''}${sua?`<a class="cb-xoa" title="Bỏ mục này" onclick="event.preventDefault();xoaCB('${e.id}','${d}','${sep}',${i})">✕</a>`:''}</label>`).join(''):''}
    ${xemCB&&sua?`<div class="hang" style="margin-top:6px"><input id="cb-moi" class="o-nhap" style="flex:1;min-width:0" placeholder="Thêm việc cần chuẩn bị…" onkeydown="if(event.key==='Enter')themCB('${e.id}','${d}','${sep}')"><button class="nut nho" onclick="themCB('${e.id}','${d}','${sep}')">＋ Thêm</button></div>`:''}
    <div class="cb-tl"><b>📎 Tài liệu đọc trước:</b> ${tl.map((f,i)=>`<span class="nhan trang"><a onclick="${nhanTep(f)}">${esc(f.ten)}</a>${sua?` <a title="Gỡ" onclick="xoaTaiLieu('${e.id}','${d}','${sep}',${i})">✕</a>`:''}</span>`).join(' ')||'<span>chưa có</span>'}
      ${sua?`<label class="nut nho">📎 Đính kèm<input type="file" multiple class="an" onchange="themTaiLieu('${e.id}','${d}','${sep}',this.files)"></label>`:''}</div></div>`; }
function doiCB(id,d,sep,i){ const e=LH(id); if(!e||!quyenLich(sep,'dat')) return; const x=layCB(e,sep,d)[i]; if(!x) return; x.xong=!x.xong; x.u=S.me; x.at=new Date().toISOString();
  ghiNKTK(sep,`Chuẩn bị “${e.ten}” (${ngayVN(d)}): ${x.xong?'✓':'bỏ ✓'} ${x.t}`); luu(); veLaiHopLich(id,d,sep); }
function themCB(id,d,sep){ const e=LH(id), t=($('#cb-moi')?.value||'').trim().slice(0,120); if(!e||!t||!quyenLich(sep,'dat')) return; layCB(e,sep,d).push({t,xong:false}); luu(); veLaiHopLich(id,d,sep); setTimeout(()=>$('#cb-moi')?.focus(),40); }
function xoaCB(id,d,sep,i){ const e=LH(id); if(!e||!quyenLich(sep,'dat')) return; layCB(e,sep,d).splice(i,1); luu(); veLaiHopLich(id,d,sep); }
function themTaiLieu(id,d,sep,files){ const e=LH(id); if(!e||!files||!files.length) return; const n=files.length; e.taiLieu=e.taiLieu||{}; e.taiLieu[d]=(e.taiLieu[d]||[]).concat([...files].map(ganTep));
  ghiNKTK(sep,`Đính kèm ${n} tài liệu cho “${e.ten}”`); baoTin([e.u,...(e.moi||[])],'lich',`📎 Có tài liệu đọc trước cho cuộc họp: ${e.ten} · ${khiNao(e,d)}`,{k:'lich',ngay:d,id:e.id});
  luu(); veLaiHopLich(id,d,sep); toast('Đã đính kèm tài liệu, đã báo người dự'); }
function xoaTaiLieu(id,d,sep,i){ const e=LH(id); if(!e||!(e.taiLieu||{})[d]) return; e.taiLieu[d].splice(i,1); luu(); veLaiHopLich(id,d,sep); }
function veLaiHopLich(id,d,sep){ if($('#ld-ten')){ docLich(); veLich(); } else if($('#cb-hop-rieng')) moChuanBi(id,d,sep); else if($('#hop')) xemLich(LH(id),d); else ve(); }
function moChuanBi(id,d,sep){ const e=LH(id); if(!e) return;
  moHop(`<div class="dau"><h2 style="margin:0">🧰 ${esc(e.ten)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than" id="cb-hop-rieng">
    <p><b>${thuCua(d)}, ${ngayVN(d)}</b> · ${gioLich(e)}${e.noi?' · 📍 '+esc(e.noi):''}</p><p>${nhanLoai(e)} · Chủ trì: <b>${esc(tenU(e.u))}</b>${(e.moi||[]).length?` · ${e.moi.length+1} người dự`:''}</p>
    ${hopChuanBi(e,d,sep)}${hopKetLuan(e,d)}</div>
    <div class="chan"><button class="nut to" onclick="dongHop();UI.lichCua='${sep===S.me?'':sep}';UI.lichCuaMo='';UI.lichNgay='${d}';UI.lichThang='${d.slice(0,7)}';location.hash='#lich'">📅 Mở trên lịch</button><button class="nut chinh to" onclick="dongHop()">Xong</button></div>`,'min(560px,96vw)'); }

/* ---------- 8. kết luận cuộc họp → giao việc ---------- */
const dongKL = nd => nd.split('\n').map(s=>s.replace(/^\s*([-–•*+]|\d+[.)])\s*/,'').trim()).filter(Boolean);
function hopKetLuan(e,d){ if(!e||loaiLich(e)!=='hop'||!d||d>homNay()) return ''; const kl=(e.ketLuan||{})[d], sua=quyenLich(e.u,'dat'); if(!kl&&!sua) return '';
  if(UI.klSua===e.id+'|'+d) return `<div class="kl-hop"><b>📝 Kết luận cuộc họp ${ngayVN(d)}</b><textarea id="kl-nd" class="o-nhap" rows="5" placeholder="Mỗi kết luận 1 dòng, ví dụ:&#10;- Phòng KH-KD gửi báo giá trước 15/12&#10;- Kế toán đối chiếu công nợ">${esc(kl?kl.nd:'')}</textarea>
    <div class="hang" style="margin-top:6px"><button class="nut" onclick="UI.klSua=null;veLaiHopLich('${e.id}','${d}',chuLich())">Huỷ</button><button class="nut chinh" onclick="luuKetLuan('${e.id}','${d}')">💾 Lưu & báo người dự</button></div></div>`;
  return `<div class="kl-hop"><div class="hang"><b>📝 Kết luận cuộc họp ${ngayVN(d)}</b>${sua?`<a style="margin-left:auto" onclick="UI.klSua='${e.id}|${d}';veLaiHopLich('${e.id}','${d}',chuLich())">✏️ ${kl?'Sửa':'Ghi kết luận'}</a>`:''}</div>
    ${kl?dongKL(kl.nd).map((t,i)=>`<div class="kl-dong"><span>${i+1}. ${esc(t)}</span>${sua?`<button class="nut nho" onclick="giaoTuKL('${e.id}','${d}',${i})">＋ Giao việc</button>`:''}</div>`).join('')+`<div class="phu">Ghi bởi ${esc(tenU(kl.u))} · ${gioVN(kl.at)}</div>`
      :'<div>Chưa có kết luận. Ghi xong, mỗi dòng có nút giao việc.</div>'}</div>`; }
function luuKetLuan(id,d){ const e=LH(id), nd=($('#kl-nd')?.value||'').trim().slice(0,4000); if(!e||!quyenLich(e.u,'dat')) return; e.ketLuan=e.ketLuan||{};
  if(!nd) delete e.ketLuan[d]; else { e.ketLuan[d]={nd,u:S.me,at:new Date().toISOString()}; baoTin([e.u,...(e.moi||[])],'lich',`📝 Đã có kết luận cuộc họp: ${e.ten} · ${khiNao(e,d)}`,{k:'lich',ngay:d,id:e.id}); }
  ghiNKTK(e.u,`Ghi kết luận “${e.ten}” (${ngayVN(d)})`); UI.klSua=null; luu(); veLaiHopLich(id,d,chuLich()); toast(nd?'Đã lưu kết luận, đã báo người dự':'Đã xoá kết luận'); }
function giaoTuKL(id,d,i){ const e=LH(id), kl=e&&(e.ketLuan||{})[d]; if(!kl) return; const t=dongKL(kl.nd)[i]; if(!t) return;
  dongHop(); moGiaoViec(`${t} (theo kết luận họp “${e.ten}” ${ngayVN(d)})`); }

/* ---------- 9. phía sếp + thư ký trên Hôm nay ---------- */
function theSepHomNay(){ const hn=homNay(), me=S.me;
  const moi=(S.lichHen||[]).filter(e=>e.u===me&&e.datBoi&&e.datBoi!==me&&!e.sepXem&&!e.sepKhong&&(e.lap||e.ngay>=hn));
  const dk=(S.dkGap||[]).filter(x=>x.sep===me&&(x.tt==='trinh'||(x.tt==='cho'&&!coThuKy(me))));
  if(!moi.length&&!dk.length) return '';
  return `<div class="the the-sep"><div class="dau-the"><h2>🗂️ ${moi.length?`Thư ký đã xếp ${moi.length} lịch mới`:''}${moi.length&&dk.length?', ':''}${dk.length?`${dk.length} đăng ký chờ duyệt`:''}</h2><div class="phai"><a onclick="UI.ldTab='dk';location.hash='#lichld'">Lịch lãnh đạo →</a></div></div>
    ${moi.map(e=>`<div class="moi-hop-dong" onclick="moLich('${e.id}','${e.ngay}')"><div class="ten"><div class="t"><b>${esc(e.ten)}</b></div><div class="phu">${khiNao(e,e.ngay)}${e.noi?' · 📍 '+esc(e.noi):''} · ✍️ ${esc(tenU(e.datBoi))} xếp</div></div>
      <div class="ph-nhanh" onclick="event.stopPropagation()"><button class="nut nho chinh" onclick="sepDuyetLich('${e.id}',1)">✓ Đồng ý</button><button class="nut nho" onclick="sepDuyetLich('${e.id}',0)">✗ Không đồng ý</button></div></div>`).join('')}
    ${dk.map(x=>`<div class="moi-hop-dong" onclick="moDK('${x.id}')"><div class="ten"><div class="t">📥 <b>${esc(tenU(x.nguoi))}</b> xin làm việc: ${esc(x.nd)}</div><div class="phu">${x.phut} phút · mong muốn ${ngayVN(x.ngayMM)}${x.gioMM?' lúc '+x.gioMM:''}${x.tt==='trinh'?' · thư ký đã trình':''}</div></div>
      <div class="ph-nhanh" onclick="event.stopPropagation()">${coThuKy(me)?`<button class="nut nho chinh" onclick="sepDongYDK('${x.id}')">✓ Đồng ý</button><button class="nut nho" onclick="tuChoiDK('${x.id}')">✗ Không đồng ý</button>`:`<button class="nut nho chinh" onclick="moXepDK('${x.id}','xep')">✓ Đồng ý – xếp lịch</button><button class="nut nho" onclick="tuChoiDK('${x.id}')">✗ Từ chối</button>`}</div></div>`).join('')}</div>`; }
function sepDuyetLich(id,ok){ const e=LH(id); if(!e||e.u!==S.me) return;
  if(ok){ e.sepXem=true; delete e.sepKhong; baoTin([e.datBoi],'lich',`✓ ${tenU(S.me)} đồng ý lịch bạn xếp: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay,id:e.id}); luu(); ve(); toast('Đã đồng ý'); return; }
  hoiLyDo('Lý do không đồng ý – thư ký sẽ đổi giờ hoặc huỷ lịch', ly=>{ e.sepXem=true; e.sepKhong=ly.slice(0,200);
    baoTin([e.datBoi],'lich',`✗ ${tenU(S.me)} không đồng ý lịch: ${e.ten} · ${khiNao(e,e.ngay)} – ${ly}`,{k:'lich',ngay:e.ngay,id:e.id}); luu(); ve(); toast('Đã báo thư ký'); }); }
function theThuKyHomNay(){ const ss=sepCua(); if(!ss.length) return ''; const hn=homNay(), mai=congNgay(hn,1);
  const dong=ss.map(s=>({s, hom:mucNgay(hn,s).filter(m=>m.k==='hen').length, dk:(S.dkGap||[]).filter(x=>x.sep===s&&(x.tt==='cho'||x.tt==='dongy')).length,
    cho:(S.lichHen||[]).filter(e=>choTraLoi(e,s)).length, khong:(S.lichHen||[]).filter(e=>e.u===s&&e.datBoi&&e.sepKhong).length,
    cb:quyenLich(s,'dat')?[hn,mai].flatMap(d=>mucNgay(d,s).filter(m=>m.k==='hen'&&loaiLich(m.e)==='hop'&&!xongNgay(m.e,d)&&!(d===hn&&ketThuc(m.e,d)<new Date())&&dsCB(m.e,s,d).some(x=>!x.xong))).length:0}));
  const moL=s=>`UI.lichCua='${s}';UI.lichCuaMo='';UI.lichNgay='${hn}';UI.lichThang='${hn.slice(0,7)}';location.hash='#lich'`;
  return `<div class="the the-tk"><div class="dau-the"><h2>🗂️ Việc thư ký hôm nay</h2><div class="phai"><a onclick="location.hash='#lichld'">Lịch lãnh đạo →</a></div></div>
    ${dong.map(x=>`<div class="tk-dong"><div><b>${esc(tenDayDu(x.s))}</b> <span class="nhan trang">${MUC_TK[mucTKCua(x.s)][0]}</span></div>
      <div class="phu"><a onclick="${moL(x.s)}">📅 ${x.hom} lịch hôm nay</a>
      ${x.dk?`<a onclick="UI.ldTab='dk';location.hash='#lichld'"><span class="nhan cam">📥 ${x.dk} đăng ký chờ xếp</span></a>`:''}
      ${x.cho?`<a onclick="${moL(x.s)}"><span class="nhan cam">📩 ${x.cho} lời mời chưa trả lời</span></a>`:''}
      ${x.cb?`<a onclick="UI.ldTab='cb';location.hash='#lichld'"><span class="nhan cam">🧰 ${x.cb} cuộc họp chưa chuẩn bị xong</span></a>`:''}
      ${x.khong?`<a onclick="${moL(x.s)}"><span class="nhan do">✗ ${x.khong} lịch sếp không đồng ý</span></a>`:''}${typeof nhanNghiSep==='function'?nhanNghiSep(x.s):''}</div></div>`).join('')}</div>`; }

/* ---------- trang LỊCH LÃNH ĐẠO (#lichld) ---------- */
const LD_TAB = [['dk','📥','Đăng ký làm việc'],['tuan','📋','Lịch công tác tuần'],['cb','🧰','Chuẩn bị họp'],['tk','🗂️','Thư ký & uỷ quyền']];
const xuLyDKDuoc = x => quyenLich(x.sep,'dat');
const soDKCho = () => (S.dkGap||[]).filter(x=>(xuLyDKDuoc(x)&&(x.tt==='cho'||x.tt==='dongy')&&(x.sep!==S.me||!coThuKy(S.me)))||(x.sep===S.me&&x.tt==='trinh')||(x.nguoi===S.me&&x.tt==='doi')).length;
/* bản 75 (anh chốt 07/12/2026): “LÃNH ĐẠO” trong Lịch lãnh đạo = CHỦ TỊCH HĐQT + BAN TỔNG GIÁM ĐỐC (TGĐ, Phó TGĐ) — theo hangCD 0 / 3 / 4.
   Mục menu Lịch lãnh đạo chỉ hiện cho lãnh đạo đó và thư ký được họ uỷ quyền; người khác đăng ký làm việc từ Lịch của tôi
   (vào #lichld chỉ thấy phần đăng ký của mình). */
const laLanhDao = u => !!u && [0,3,4].includes(hangCD(u));
const xemLichLD = (u=toi()) => laLanhDao(u) || sepCua(u.id).some(s=>laLanhDao(U(s)));
const dsLanhDao = (caToi) => S.users.filter(u=>u.trangThai!=='khoa'&&!laTKHT(u)&&laLanhDao(u)&&(caToi||u.id!==S.me));
function trangLichLD(){ if(!xemLichLD()) return tabDKCuaToi(); const tab=LD_TAB.some(t=>t[0]===UI.ldTab)?UI.ldTab:'dk', n=soDKCho();
  return `<div class="tab-lon" style="margin-bottom:10px">${LD_TAB.map(([k,ic,t])=>`<button class="${tab===k?'on':''}" onclick="UI.ldTab='${k}';ve()">${ic} ${t}${k==='dk'&&n?`<span class="dem">${n}</span>`:''}</button>`).join('')}</div>`
    +({dk:tabDK,tuan:tabLichTuan,cb:tabChuanBi,tk:()=>tabThuKy(false)}[tab])(); }

/* ---------- 3. đăng ký làm việc với lãnh đạo ---------- */
const TT_DK = {cho:['Chờ xếp lịch','cam'], dongy:['Lãnh đạo đồng ý – chờ thư ký xếp lịch','cam'], trinh:['Đã trình lãnh đạo','cam'], doi:['Đề nghị giờ khác','cam'], xep:['Đã xếp lịch','xanh'], tuchoi:['Không bố trí được','do'], huy:['Đã huỷ','trang']};
const timDK = id => (S.dkGap||[]).find(v=>v.id===id);
const ghiDK = (x,t) => { x.ls=x.ls||[]; x.ls.push({u:S.me,t,at:new Date().toISOString()}); };
function tabDK(){ const ds=S.dkGap||[], xl=ds.filter(x=>xuLyDKDuoc(x)&&x.nguoi!==S.me), cua=ds.filter(x=>x.nguoi===S.me);
  const dang=xl.filter(x=>['cho','trinh','dongy','doi'].includes(x.tt)), xong=xl.filter(x=>!['cho','trinh','dongy','doi'].includes(x.tt)).slice(-15).reverse();
  return `<div class="kiem" style="margin-bottom:10px">📥 Muốn làm việc với lãnh đạo: bấm <b>＋ Đăng ký làm việc</b>, ghi nội dung, thời lượng, người cùng dự, tài liệu, giờ mong muốn. Thư ký (hoặc lãnh đạo) xếp giờ, đề nghị giờ khác hoặc trình lãnh đạo quyết – bạn nhận thông báo từng bước.</div>
    <div class="hang" style="margin-bottom:10px"><button class="nut chinh to" onclick="moDangKy()">＋ Đăng ký làm việc với lãnh đạo</button></div>
    ${xl.length?`<div class="the"><div class="dau-the"><h2>Chờ bạn xử lý <span class="nhan ${dang.length?'do':'trang'}">${dang.length}</span></h2></div>${dang.map(dongDK).join('')||'<div>Không có đăng ký chờ xử lý.</div>'}${xong.length?`<div class="nhom-viec">Đã xử lý gần đây</div>${xong.map(dongDK).join('')}`:''}</div>`:''}
    <div class="the"><div class="dau-the"><h2>Đăng ký của tôi</h2></div>${cua.slice().reverse().map(dongDK).join('')||'<div>Bạn chưa đăng ký làm việc với lãnh đạo nào.</div>'}</div>`; }
/* người không phải lãnh đạo / thư ký: chỉ đăng ký và theo dõi đăng ký của mình */
function tabDKCuaToi(){ const cua=(S.dkGap||[]).filter(x=>x.nguoi===S.me);
  return `<div class="kiem" style="margin-bottom:10px">📥 Muốn làm việc với Chủ tịch / Ban Tổng Giám đốc: bấm <b>＋ Đăng ký làm việc</b>, ghi nội dung, thời lượng, người cùng dự, tài liệu, giờ mong muốn. Thư ký (hoặc lãnh đạo) xếp giờ – bạn nhận thông báo từng bước.</div>
    <div class="hang" style="margin-bottom:10px"><button class="nut chinh to" onclick="moDangKy()">＋ Đăng ký làm việc với lãnh đạo</button><a class="nut to" href="#lich">📅 Về Lịch của tôi</a></div>
    <div class="the"><div class="dau-the"><h2>Đăng ký của tôi</h2></div>${cua.slice().reverse().map(dongDK).join('')||'<div>Bạn chưa đăng ký làm việc với lãnh đạo nào.</div>'}</div>`; }
/* thẻ nhỏ trong Lịch của tôi cho người không vào Lịch lãnh đạo */
function theDKLich(){ if(xemLichLD()) return ''; const cua=(S.dkGap||[]).filter(x=>x.nguoi===S.me), dang=cua.filter(x=>['cho','trinh','dongy','doi','xep'].includes(x.tt)&&(x.tt!=='xep'||(x.ngay||'')>=homNay()));
  return `<div class="the"><div class="dau-the"><h2>📥 Làm việc với Ban TGĐ</h2><div class="phai"><button class="nut nho" onclick="moDangKy()">＋ Đăng ký</button></div></div>
    ${dang.length?dang.slice(-3).reverse().map(dongDK).join(''):'<div>Cần gặp Chủ tịch / Ban Tổng Giám đốc thì bấm <b>＋ Đăng ký</b>.</div>'}
    ${cua.length?`<div style="padding-top:6px"><a onclick="UI.ldTab='dk';location.hash='#lichld'">Tất cả đăng ký của tôi (${cua.length}) →</a></div>`:''}</div>`; }
function dongDK(x){ const t=TT_DK[x.tt]||['','trang'], gio=x.tt==='xep'||x.tt==='doi'?`${x.tt==='doi'?'đề nghị ':''}${thuCua(x.ngay)} ${ngayVN(x.ngay)} ${x.gio}${x.den?'–'+x.den:''}`:`mong muốn ${ngayVN(x.ngayMM)}${x.gioMM?' '+x.gioMM:''}`;
  return `<div class="dong-lich ml-${x.tt==='xep'?'kpi':x.tt==='tuchoi'?'qt':x.tt==='huy'?'chan':'cho'}" onclick="moDK('${x.id}')"><span class="ic-l">📥</span><div class="ten"><div class="t">${esc(x.nd)}</div>
    <div class="phu"><span class="nhan ${t[1]}">${t[0]}</span> ${esc(tenU(x.nguoi))} → <b>${esc(tenDayDu(x.sep))}</b> · ${x.phut} phút · ${gio}</div></div><span class="mui-phai">›</span></div>`; }
function moDK(id){ const x=timDK(id); if(!x) return; const t=TT_DK[x.tt], xl=xuLyDKDuoc(x), dang=['cho','trinh','dongy','doi'].includes(x.tt), nut=[];
  /* bản 76 (anh chốt 07/12/2026): lãnh đạo CÓ thư ký chỉ quyết Đồng ý / Không đồng ý; thư ký xếp lịch (hoặc đề nghị giờ khác).
     Lãnh đạo không có thư ký thì tự xếp như cũ. Đang chờ lãnh đạo quyết (trinh) thì thư ký không xếp trước. */
  const sepQuyet=x.sep===S.me&&coThuKy(x.sep);
  if(sepQuyet&&['cho','trinh'].includes(x.tt)) nut.push(`<button class="nut chinh to" onclick="sepDongYDK('${id}')">✓ Đồng ý – thư ký xếp lịch</button>`,`<button class="nut to" onclick="tuChoiDK('${id}')">✗ Không đồng ý</button>`);
  else if(xl&&(['cho','dongy'].includes(x.tt)||(x.tt==='trinh'&&x.sep===S.me))){ nut.push(`<button class="nut chinh to" onclick="moXepDK('${id}','xep')">📅 Xếp lịch</button>`,`<button class="nut to" onclick="moXepDK('${id}','doi')">🔁 Đề nghị giờ khác</button>`);
    if(x.sep!==S.me&&x.tt==='cho') nut.push(`<button class="nut to" onclick="trinhDK('${id}')">📤 Trình ${esc(tenNganU(x.sep))} quyết</button>`); if(x.tt!=='dongy') nut.push(`<button class="nut to" onclick="tuChoiDK('${id}')">✗ Không bố trí được</button>`); }
  const choSep=x.tt==='trinh'&&xl&&x.sep!==S.me?`<div class="kiem cam">⏳ Đã trình – chờ ${esc(tenDayDu(x.sep))} đồng ý rồi mới xếp lịch.</div>`:'';
  if(x.nguoi===S.me&&x.tt==='doi') nut.push(`<button class="nut chinh to" onclick="dongYDoiDK('${id}')">✓ Đồng ý giờ đề nghị</button>`);
  if(x.nguoi===S.me&&dang) nut.push(`<button class="nut to" onclick="huyDK('${id}')">Huỷ đăng ký</button>`);
  if(x.tt==='xep'&&x.lhId&&LH(x.lhId)&&cuaToiLich(LH(x.lhId))) nut.push(`<button class="nut to" onclick="dongHop();UI.lichCua='';UI.lichNgay='${x.ngay}';UI.lichThang='${x.ngay.slice(0,7)}';location.hash='#lich'">📅 Xem trên lịch</button>`);
  moHop(`<div class="dau"><h2 style="margin:0">📥 Đăng ký làm việc</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <p><span class="nhan ${t[1]}">${t[0]}</span></p>${choSep}<p><b>${esc(x.nd)}</b></p>
    <p>Người đăng ký: <b>${esc(tenU(x.nguoi))}</b> · ${esc((U(x.nguoi)||{}).title||'')}<br>Làm việc với: <b>${esc(tenDayDu(x.sep))}</b><br>Thời lượng: ${x.phut} phút · Mong muốn: ${thuCua(x.ngayMM)} ${ngayVN(x.ngayMM)}${x.gioMM?' lúc '+x.gioMM:''}</p>
    ${(x.duKien||[]).length?`<p>Cùng dự: ${x.duKien.map(u=>esc(tenU(u))).join(', ')}</p>`:''}${x.taiLieu?`<p>📎 Tài liệu: ${esc(x.taiLieu)}</p>`:''}
    ${x.tt==='doi'||x.tt==='xep'?`<p>${x.tt==='doi'?'🔁 Đề nghị giờ':'📅 Đã xếp'}: <b>${thuCua(x.ngay)} ${ngayVN(x.ngay)} ${x.gio}${x.den?'–'+x.den:''}</b>${x.noi?' · 📍 '+esc(x.noi):''}</p>`:''}
    ${x.ly?`<p>Ghi chú: ${esc(x.ly)}</p>`:''}
    <div class="ls-dk"><b>Quá trình</b>${(x.ls||[]).map(l=>`<div>${gioVN(l.at)} · <b>${esc(tenU(l.u))}</b>: ${esc(l.t)}</div>`).join('')}</div></div>
    <div class="chan">${nut.join('')}<button class="nut to" onclick="dongHop()">Đóng</button></div>`,'min(560px,96vw)'); }
let DKF=null;
function moDangKy(sep){ const ld=dsLanhDao(); if(!ld.length){ toast('Chưa có lãnh đạo nào để đăng ký'); return; }
  DKF={sep:sep&&ld.some(u=>u.id===sep)?sep:ld[0].id, nd:'', phut:30, ngayMM:congNgay(homNay(),1), gioMM:'', duKien:[], taiLieu:''}; veDangKy(); }
function docDK(){ const v=s=>$(s)?.value; if(!$('#dk-nd')) return; Object.assign(DKF,{sep:v('#dk-sep'),nd:v('#dk-nd'),phut:+v('#dk-phut'),ngayMM:v('#dk-ngay'),gioMM:v('#dk-gio'),taiLieu:v('#dk-tl')}); }
function veDangKy(){ const F=DKF, ld=dsLanhDao();
  moHop(`<div class="dau"><h2 style="margin:0">📥 Đăng ký làm việc với lãnh đạo</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">Làm việc với</label><select id="dk-sep" class="o-nhap">${ld.map(u=>`<option value="${u.id}" ${F.sep===u.id?'selected':''}>${esc(tenDayDu(u.id))} — ${esc(u.title)}</option>`).join('')}</select>
    <label class="nhan-o">Nội dung cần làm việc</label><textarea id="dk-nd" class="o-nhap" rows="3" placeholder="Ví dụ: Báo cáo kế hoạch sản xuất kinh doanh 2027, xin ý kiến chỉ đạo">${esc(F.nd)}</textarea>
    <div class="luoi-lich"><div><label class="nhan-o">Thời lượng</label><select id="dk-phut" class="o-nhap">${[15,30,45,60,90,120].map(p=>`<option value="${p}" ${F.phut===p?'selected':''}>${p} phút</option>`).join('')}</select></div>
      <div><label class="nhan-o">Ngày mong muốn</label><input id="dk-ngay" type="date" class="o-nhap" value="${F.ngayMM}" min="${homNay()}"></div>
      <div><label class="nhan-o">Giờ mong muốn</label><input id="dk-gio" type="time" class="o-nhap" value="${F.gioMM}"></div></div>
    <div id="dk-trong" class="ghi-chu" style="margin-top:6px">${goiYDK()}</div>
    <label class="nhan-o">Người cùng dự</label><div class="moi-o">${F.duKien.map(u=>`<span class="nhan den">${esc(tenU(u))} <a onclick="docDK();DKF.duKien=DKF.duKien.filter(x=>x!=='${u}');veDangKy()">✕</a></span>`).join('')||'<span>Chưa có</span>'}</div>
    <select class="o-nhap" style="margin-top:6px" onchange="if(this.value){docDK();DKF.duKien.push(this.value);veDangKy()}"><option value="">＋ Thêm người cùng dự…</option>${S.users.filter(u=>u.trangThai!=='khoa'&&!laTKHT(u)&&u.id!==S.me&&u.id!==F.sep&&!F.duKien.includes(u.id)).map(u=>`<option value="${u.id}">${esc(u.name)} — ${esc(tenNgan(O(u.org)))}</option>`).join('')}</select>
    <label class="nhan-o">📎 Tài liệu kèm theo</label><input id="dk-tl" class="o-nhap" value="${esc(F.taiLieu)}" placeholder="Tên tài liệu / số công văn / tờ trình liên quan">
  </div><div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="guiDangKy()">📤 Gửi đăng ký</button></div>`,'min(600px,96vw)');
  ['#dk-sep','#dk-ngay','#dk-phut'].forEach(s=>$(s)?.addEventListener('change',()=>{ docDK(); $('#dk-trong').innerHTML=goiYDK(); })); }
function goiYDK(){ const F=DKF; if(!F||!F.ngayMM||!F.sep) return ''; const g=khoangTrong([F.sep],F.ngayMM,F.phut||30,null,6);
  return `🕘 Giờ trống của ${esc(tenNganU(F.sep))} ngày ${ngayVN(F.ngayMM)}: ${g.length?g.map(x=>`<a onclick="$('#dk-gio').value='${x}';docDK()">${x}</a>`).join(' · '):'<b>không còn khoảng trống</b> – chọn ngày khác'}`; }
function guiDangKy(){ docDK(); const F=DKF; F.nd=(F.nd||'').trim().slice(0,500); if(!F.nd){ toast('Ghi nội dung cần làm việc'); $('#dk-nd')?.focus(); return; } if(!F.ngayMM){ toast('Chọn ngày mong muốn'); return; }
  const at=new Date().toISOString(); S.dkGap=S.dkGap||[];
  const x={id:uid('dk'),nguoi:S.me,sep:F.sep,nd:F.nd,phut:F.phut||30,duKien:F.duKien,ngayMM:F.ngayMM,gioMM:F.gioMM||'',taiLieu:(F.taiLieu||'').trim().slice(0,300),tt:'cho',at,ls:[{u:S.me,t:'Gửi đăng ký',at}]};
  /* bản 125 (anh báo 09/12/2026 "thư ký gửi đăng ký lịch họp với lãnh đạo, lãnh đạo chưa nhận thông báo"): người gửi CHÍNH LÀ thư ký của lãnh đạo
     ⇒ trước đây chỉ báo cho thư ký (= chính mình, baoTin bỏ người gửi) nên không ai nhận. Nay thư ký gửi ⇒ trình thẳng lãnh đạo (tt 'trinh'), báo lãnh đạo + thư ký khác. */
  const laTK=thuKyCua(F.sep).includes(S.me);
  if(laTK){ x.tt='trinh'; x.ls.push({u:S.me,t:'Thư ký trình lãnh đạo quyết',at}); }
  S.dkGap.push(x); let nhan=laTK?[F.sep,...thuKyCua(F.sep).filter(t=>t!==S.me&&quyenLich(F.sep,'dat',t))]:thuKyCua(F.sep).filter(t=>quyenLich(F.sep,'dat',t)); if(!nhan.length) nhan=[F.sep];
  baoTin(nhan,'lich',`📥 ${tenU(S.me)} đăng ký làm việc với ${tenDayDu(F.sep)}: ${x.nd} · ${x.phut} phút · mong muốn ${ngayVN(x.ngayMM)}${x.gioMM?' '+x.gioMM:''}`,{k:'lichld',tab:'dk',id:x.id});
  if(!luu()) return; dongHop(); UI.ldTab='dk'; if(location.hash!=='#lichld') location.hash='#lichld'; else ve(); toast(laTK?`Đã trình ${tenDayDu(F.sep)} – chờ lãnh đạo quyết`:`Đã gửi đăng ký tới ${nhan[0]!==F.sep?'thư ký của ':''}${tenDayDu(F.sep)}`); }
function moXepDK(id,kieu){ const x=timDK(id); if(!x||!xuLyDKDuoc(x)) return; const ngay=x.ngayMM>=homNay()?x.ngayMM:homNay(), gio=x.gioMM||khoangTrong([x.sep],ngay,x.phut)[0]||'08:00';
  moHop(`<div class="dau"><h2 style="margin:0">${kieu==='xep'?'📅 Xếp lịch làm việc':'🔁 Đề nghị giờ khác'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <p><b>${esc(tenU(x.nguoi))}</b> → ${esc(tenDayDu(x.sep))}: ${esc(x.nd)} · ${x.phut} phút</p>
    <div class="luoi-lich"><div><label class="nhan-o">Ngày</label><input id="xp-ngay" type="date" class="o-nhap" value="${ngay}" min="${homNay()}"></div>
      <div><label class="nhan-o">Bắt đầu</label><input id="xp-gio" type="time" class="o-nhap" value="${gio}"></div>
      <div><label class="nhan-o">Kết thúc</label><input id="xp-den" type="time" class="o-nhap" value="${congPhut(gio,x.phut)}"></div></div>
    <div id="xp-trung" class="ghi-chu" style="margin-top:8px"></div>
    <label class="nhan-o">📍 Địa điểm</label><input id="xp-noi" class="o-nhap" value="${esc(x.noi||'')}" placeholder="Phòng làm việc của lãnh đạo, phòng họp…">
    <label class="nhan-o">Ghi chú gửi người đăng ký</label><input id="xp-ly" class="o-nhap" placeholder="${kieu==='xep'?'Ví dụ: mang theo bản in báo cáo':'Ví dụ: sáng thứ Năm lãnh đạo đi công tác'}"></div>
    <div class="chan"><button class="nut to" onclick="moDK('${id}')">‹ Quay lại</button><button class="nut chinh to" onclick="luuXepDK('${id}','${kieu}')">${kieu==='xep'?'📅 Xếp lịch & báo người đăng ký':'📤 Gửi đề nghị giờ khác'}</button></div>`,'min(560px,96vw)');
  const cap=()=>{ $('#xp-trung').innerHTML=moTaTrungDK(x,$('#xp-ngay').value,$('#xp-gio').value,$('#xp-den').value); };
  $('#xp-gio').addEventListener('change',()=>{ $('#xp-den').value=congPhut($('#xp-gio').value,x.phut); cap(); }); ['#xp-ngay','#xp-den'].forEach(s=>$(s).addEventListener('change',cap)); cap(); }
function moTaTrungDK(x,ngay,gio,den){ if(!ngay||!gio) return ''; const us=[...new Set([x.sep,x.nguoi,...(x.duKien||[])])];
  const ds=us.map(u=>({u,t:trungLich(u,ngay,gio,den,null)})).filter(v=>v.t.length), g=khoangTrong(us,ngay,x.phut,null,6);
  return (ds.length?`<div class="trung-bao">⚠️ <b>Trùng giờ:</b><br>${ds.map(v=>'• '+esc(moTaTrung(v.u,v.t))).join('<br>')}</div>`:'<div>✅ Không trùng lịch của lãnh đạo và người dự.</div>')
    +`<div style="margin-top:4px">🕘 Giờ trống cho cả nhóm: ${g.length?g.map(t=>`<a onclick="$('#xp-gio').value='${t}';$('#xp-gio').dispatchEvent(new Event('change'))">${t}</a>`).join(' · '):'không còn – chọn ngày khác'}</div>`; }
function luuXepDK(id,kieu){ const x=timDK(id); if(!x||!xuLyDKDuoc(x)) return; const ngay=$('#xp-ngay').value, gio=$('#xp-gio').value, den=$('#xp-den').value, noi=$('#xp-noi').value.trim().slice(0,150), ly=$('#xp-ly').value.trim().slice(0,300);
  if(!ngay||!gio){ toast('Chọn ngày, giờ'); return; } if(den&&den<=gio){ toast('Giờ kết thúc phải sau giờ bắt đầu'); return; }
  Object.assign(x,{ngay,gio,den,noi,ly,xuLy:S.me});
  if(kieu==='doi'){ x.tt='doi'; ghiDK(x,`Đề nghị giờ khác: ${thuCua(ngay)} ${ngayVN(ngay)} ${gio}${ly?' – '+ly:''}`);
    baoTin([x.nguoi],'lich',`🔁 ${tenDayDu(x.sep)} đề nghị làm việc vào ${thuCua(ngay)} ${ngayVN(ngay)} lúc ${gio} – bấm để đồng ý hoặc huỷ: ${x.nd}`,{k:'lichld',tab:'dk',id:x.id});
    ghiNKTK(x.sep,`Đề nghị giờ khác cho đăng ký của ${tenU(x.nguoi)}`); luu(); dongHop(); ve(); toast('Đã gửi đề nghị giờ khác'); return; }
  taoLichDK(x); luu(); dongHop(); ve(); toast('Đã xếp lịch, đã báo người đăng ký'); }
function taoLichDK(x){ S.lichHen=S.lichHen||[]; const boi=x.xuLy&&x.xuLy!==x.sep?x.xuLy:null;
  const e={id:uid('lh'),u:x.sep,ten:`Làm việc với ${tenU(x.nguoi)}: ${x.nd}`.slice(0,200),ngay:x.ngay,caNgay:false,gio:x.gio,den:x.den||congPhut(x.gio,x.phut),noi:x.noi||'',
    ghiChu:[x.taiLieu?'Tài liệu: '+x.taiLieu:'',x.ly||''].filter(Boolean).join('\n'),nhac:15,lap:'',quanTrong:false,batBuoc:false,moi:[x.nguoi,...(x.duKien||[])],loai:'hop',hinhThuc:'off',link:'',xong:[],daBao:[],dkId:x.id};
  if(boi){ e.datBoi=boi; e.sepXem=false; } S.lichHen.push(e); x.tt='xep'; x.lhId=e.id; ghiDK(x,`Xếp lịch ${thuCua(x.ngay)} ${ngayVN(x.ngay)} ${x.gio}`);
  baoTin([x.nguoi,...(x.duKien||[])],'lich',`📅 Đã xếp lịch làm việc với ${tenDayDu(x.sep)}: ${thuCua(x.ngay)} ${ngayVN(x.ngay)} lúc ${x.gio}${x.noi?' · '+x.noi:''} – ${x.nd}`,{k:'lich',ngay:x.ngay,id:e.id});
  if(boi){ baoTin([x.sep],'lich',`🗂️ Thư ký ${tenU(boi)} đã xếp lịch cho bạn: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay,id:e.id}); ghiNKTK(x.sep,`Xếp lịch làm việc với ${tenU(x.nguoi)} · ${ngayVN(x.ngay)} ${x.gio}`,boi); } }
function dongYDoiDK(id){ const x=timDK(id); if(!x||x.nguoi!==S.me||x.tt!=='doi') return; ghiDK(x,'Đồng ý giờ đề nghị'); taoLichDK(x);
  baoTin([x.xuLy],'lich',`✓ ${tenU(S.me)} đồng ý làm việc ${thuCua(x.ngay)} ${ngayVN(x.ngay)} lúc ${x.gio} – đã vào lịch`,{k:'lichld',tab:'dk',id:x.id}); luu(); dongHop(); ve(); toast('Đã đồng ý, lịch đã vào lịch của bạn'); }
function huyDK(id){ const x=timDK(id); if(!x||x.nguoi!==S.me) return;
  hoi('Huỷ đăng ký làm việc này?',()=>{ x.tt='huy'; ghiDK(x,'Huỷ đăng ký'); baoTin([x.xuLy||x.sep,...thuKyCua(x.sep)],'lich',`${tenU(S.me)} đã huỷ đăng ký làm việc: ${x.nd}`,{k:'lichld',tab:'dk',id:x.id}); luu(); dongHop(); ve(); toast('Đã huỷ đăng ký'); }); }
function sepDongYDK(id){ const x=timDK(id); if(!x||x.sep!==S.me||!['cho','trinh'].includes(x.tt)) return;
  x.tt='dongy'; x.xuLy=S.me; ghiDK(x,'Lãnh đạo đồng ý làm việc – chờ thư ký xếp lịch');
  baoTin(thuKyCua(x.sep),'lich',`✓ ${tenU(S.me)} đồng ý làm việc với ${tenU(x.nguoi)}: ${x.nd} · ${x.phut} phút – mời thư ký xếp lịch`,{k:'lichld',tab:'dk',id:x.id});
  baoTin([x.nguoi],'lich',`✓ ${tenDayDu(x.sep)} đồng ý làm việc: ${x.nd} – thư ký sẽ báo giờ cụ thể`,{k:'lichld',tab:'dk',id:x.id});
  luu(); dongHop(); ve(); toast('Đã đồng ý – thư ký sẽ xếp lịch'); }
function trinhDK(id){ const x=timDK(id); if(!x||!xuLyDKDuoc(x)) return; x.tt='trinh'; ghiDK(x,'Trình lãnh đạo quyết');
  baoTin([x.sep],'lich',`📤 Thư ký ${tenU(S.me)} trình: ${tenU(x.nguoi)} xin làm việc – ${x.nd} · ${x.phut} phút`,{k:'lichld',tab:'dk',id:x.id}); ghiNKTK(x.sep,`Trình đăng ký làm việc của ${tenU(x.nguoi)}`); luu(); dongHop(); ve(); toast('Đã trình lãnh đạo'); }
function tuChoiDK(id){ const x=timDK(id); if(!x||!xuLyDKDuoc(x)) return;
  hoiLyDo('Lý do không bố trí được (người đăng ký sẽ thấy)', ly=>{ x.tt='tuchoi'; x.ly=ly.slice(0,300); x.xuLy=S.me; ghiDK(x,'Không bố trí được: '+x.ly);
    baoTin([x.nguoi],'lich',`✗ ${tenDayDu(x.sep)} chưa bố trí được lịch làm việc: ${x.nd} – ${x.ly}`,{k:'lichld',tab:'dk',id:x.id});
    if(S.me===x.sep) baoTin(thuKyCua(x.sep),'lich',`${tenU(S.me)} không bố trí lịch cho ${tenU(x.nguoi)}: ${x.nd}`,{k:'lichld',tab:'dk',id:x.id}); else ghiNKTK(x.sep,`Không bố trí lịch cho ${tenU(x.nguoi)}`);
    luu(); dongHop(); ve(); toast('Đã báo người đăng ký'); }); }

/* ---------- tab chuẩn bị họp ---------- */
function tabChuanBi(){ const ss=[...new Set([...sepCua().filter(s=>quyenLich(s,'dat')),...(coThuKy(S.me)?[S.me]:[])])];
  if(!ss.length) return '<div class="the">Mục này dành cho thư ký (mức đặt lịch trở lên) và lãnh đạo có thư ký.</div>';
  const hn=homNay(), rows=[]; for(let i=0;i<14;i++){ const d=congNgay(hn,i); ss.forEach(s=>mucNgay(d,s).filter(m=>m.k==='hen'&&loaiLich(m.e)==='hop'&&!xongNgay(m.e,d)).forEach(m=>rows.push({e:m.e,d,s}))); }
  rows.sort((a,b)=>(a.d+(a.e.gio||'')).localeCompare(b.d+(b.e.gio||'')));
  return `<div class="kiem" style="margin-bottom:10px">🧰 Cuộc họp 14 ngày tới của ${ss.map(s=>'<b>'+esc(s===S.me?'bạn':tenDayDu(s))+'</b>').join(', ')}. Bấm từng cuộc họp để đánh dấu việc đã chuẩn bị, đính kèm tài liệu cho sếp đọc trước, ghi kết luận sau họp. Việc chưa xong được nhắc thư ký từ hôm trước.</div>
   <div class="the">${rows.map((r,i)=>{ const ds=dsCB(r.e,r.s,r.d), lap=!!(r.e.chuanBi||{})[r.s+'|'+r.d], x=ds.filter(v=>v.xong).length, du=lap&&x===ds.length, tl=((r.e.taiLieu||{})[r.d]||[]).length;
     return `${i===0||rows[i-1].d!==r.d?`<div class="nhom-viec">${thuCua(r.d)}, ${ngayVN(r.d)}${r.d===hn?' · hôm nay':''}</div>`:''}<div class="dong-lich ml-${du?'kpi':'cho'}" onclick="moChuanBi('${r.e.id}','${r.d}','${r.s}')"><div class="gio-l">${gioLich(r.e)}</div><div class="ten"><div class="t">${esc(r.e.ten)}</div>
       <div class="phu">${ss.length>1?`<span class="nhan den">👤 ${esc(tenNganU(r.s))}</span> `:''}<span class="nhan ${du?'xanh':'cam'}">🧰 ${lap?x+'/'+ds.length+' việc':'chưa chuẩn bị'}</span> ${tl?`<span class="nhan trang">📎 ${tl} tài liệu</span> `:''}${r.e.noi?'📍 '+esc(r.e.noi):''}</div></div><span class="mui-phai">›</span></div>`; }).join('')||'<div>Không có cuộc họp nào trong 14 ngày tới.</div>'}</div>`; }

/* ---------- 7. lịch công tác tuần của Ban Giám đốc ---------- */
const duocSoanLT = () => sepCua().length>0 || laQuanTri(toi()) || laLanhDao(toi());
const thuNgan = d => ['CN','T2','T3','T4','T5','T6','T7'][dNgay(d).getDay()];
function tabLichTuan(){ const hn=homNay(), tuan=UI.ltTuan||dauTuan(hn), cuoi=congNgay(tuan,6), soan=duocSoanLT();
  const ban=(S.lichTuanLD||[]).filter(b=>b.tuan===tuan).sort((a,b)=>b.at.localeCompare(a.at))[0];
  const h=`<div class="hang lt-thanh"><button class="nut" title="Tuần trước" onclick="UI.ltTuan='${congNgay(tuan,-7)}';UI.ltSoan=0;ve()">‹</button><b>Tuần ${ngayVN(tuan).slice(0,5)} – ${ngayVN(cuoi)}</b><button class="nut" title="Tuần sau" onclick="UI.ltTuan='${congNgay(tuan,7)}';UI.ltSoan=0;ve()">›</button>
    ${tuan!==dauTuan(hn)?`<button class="nut" onclick="UI.ltTuan=null;UI.ltSoan=0;ve()">Tuần này</button>`:''}<span class="lt-gian"></span>
    ${ban&&!UI.ltSoan?`<button class="nut" onclick="inLichTuan('${ban.id}')">🖨 In / Lưu PDF</button>`:''}${soan&&!UI.ltSoan?`<button class="nut chinh" onclick="UI.ltSoan=1;UI.ltBo={};UI.ltSeps=null;UI.ltGhi='';ve()">📝 ${ban?'Soạn lại':'Soạn lịch tuần'}</button>`:''}</div>`;
  if(UI.ltSoan&&soan) return h+veSoanLT(tuan);
  if(!ban) return h+`<div class="the">Tuần này chưa phát hành lịch công tác của Ban Giám đốc.${soan?' Bấm <b>📝 Soạn lịch tuần</b>: app tự gom lịch các lãnh đạo, bạn chọn dòng rồi phát hành.':''}</div>`;
  return h+`<div class="the">${bangLT(ban)}<div class="phu" style="margin-top:6px">Phát hành ${ban.lan>1?'lần '+ban.lan+' ':''}lúc ${gioVN(ban.at)} bởi <b>${esc(tenU(ban.u))}</b></div></div>`; }
function bangLT(b){ const theoNgay={}; b.dong.forEach(r=>(theoNgay[r.ngay]=theoNgay[r.ngay]||[]).push(r));
  const than=[...Array(7)].map((_,i)=>congNgay(b.tuan,i)).map(d=>(theoNgay[d]||[]).map((r,j)=>`<tr>${j===0?`<td rowspan="${theoNgay[d].length}" class="lt-ngay"><b>${thuCua(d)}</b><br>${ngayVN(d)}</td>`:''}<td>${esc(r.gio)}</td><td>${esc(r.ten)}</td><td>${esc(r.ld)}</td><td>${esc(r.noi||'')}</td><td>${esc(r.tp||'')}</td></tr>`).join('')).join('');
  return `<h2 class="lt-tieu">LỊCH CÔNG TÁC TUẦN CỦA BAN GIÁM ĐỐC</h2><div class="lt-phu">Từ ${ngayVN(b.tuan)} đến ${ngayVN(congNgay(b.tuan,6))}</div>
   <div class="lt-cuon"><table class="lt-bang"><thead><tr><th>Ngày</th><th>Thời gian</th><th>Nội dung</th><th>Lãnh đạo</th><th>Địa điểm</th><th>Thành phần</th></tr></thead><tbody>${than||'<tr><td colspan="6">Không có lịch.</td></tr>'}</tbody></table></div>
   ${b.ghi?`<div class="lt-ghi"><b>Ghi chú:</b> ${esc(b.ghi)}</div>`:''}`; }
function gomLichTuan(tuan,seps){ const rows={};
  for(let i=0;i<7;i++){ const d=congNgay(tuan,i); seps.forEach(s=>mucNgay(d,s).filter(m=>m.k==='hen'&&!m.e.chan&&!m.e.riengTu&&(phCua(m.e,s)||{}).tl!=='khong').forEach(m=>{ const k=m.e.id+'|'+d;
      if(!rows[k]) rows[k]={k,ngay:d,gioS:m.e.caNgay||!m.e.gio?'':m.e.gio,gio:gioLich(m.e),ten:m.e.ten,noi:m.e.noi||(m.e.hinhThuc==='on'?'Trực tuyến':''),ldIds:[],nguoi:[m.e.u,...(m.e.moi||[])]};
      if(!rows[k].ldIds.includes(s)) rows[k].ldIds.push(s); })); }
  return Object.values(rows).sort((a,b)=>(a.ngay+a.gioS).localeCompare(b.ngay+b.gioS)).map(r=>{ const tp=r.nguoi.filter(u=>!r.ldIds.includes(u)&&U(u));
    return {...r,ld:r.ldIds.map(tenDayDu).join(', '),tp:tp.slice(0,6).map(tenU).join(', ')+(tp.length>6?` và ${tp.length-6} người khác`:'')}; }); }
function veSoanLT(tuan){ const ld=dsLanhDao(true); if(!UI.ltSeps){ const ss=sepCua(); UI.ltSeps=(ss.length?ss:ld.map(u=>u.id)).filter(id=>ld.some(u=>u.id===id)); } UI.ltBo=UI.ltBo||{};
  const rows=gomLichTuan(tuan,UI.ltSeps), chon=rows.filter(r=>!UI.ltBo[r.k]).length;
  return `<div class="the"><div class="dau-the"><h2>📝 Soạn lịch công tác tuần</h2></div>
    <label class="nhan-o">Lãnh đạo đưa vào lịch</label><div class="hang" style="flex-wrap:wrap;gap:6px">${ld.map(u=>`<label class="lt-chon"><input type="checkbox" ${UI.ltSeps.includes(u.id)?'checked':''} onchange="UI.ltSeps=this.checked?[...UI.ltSeps,'${u.id}']:UI.ltSeps.filter(x=>x!=='${u.id}');ve()"> ${esc(tenDayDu(u.id))}</label>`).join('')}</div>
    <div class="kiem" style="margin:8px 0">App gom lịch họp / công tác của các lãnh đạo đã chọn (bỏ lịch riêng tư, giờ chặn, lịch đã báo vắng). Bỏ dấu ✓ dòng không muốn công bố.</div>
    <div class="lt-cuon"><table class="lt-bang"><thead><tr><th>✓</th><th>Ngày</th><th>Thời gian</th><th>Nội dung</th><th>Lãnh đạo</th><th>Địa điểm</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="${UI.ltBo[r.k]?'lt-bo':''}"><td><input type="checkbox" ${UI.ltBo[r.k]?'':'checked'} onchange="UI.ltBo['${r.k}']=!this.checked;ve()"></td><td class="lt-ngay">${thuNgan(r.ngay)} ${ngayVN(r.ngay).slice(0,5)}</td><td>${esc(r.gio)}</td><td>${esc(r.ten)}</td><td>${esc(r.ld)}</td><td>${esc(r.noi)}</td></tr>`).join('')||'<tr><td colspan="6">Tuần này các lãnh đạo đã chọn chưa có lịch.</td></tr>'}</tbody></table></div>
    <label class="nhan-o">Ghi chú cuối lịch</label><textarea id="lt-ghi" class="o-nhap" rows="2" oninput="UI.ltGhi=this.value" placeholder="Ví dụ: Lịch có thể thay đổi, các đơn vị theo dõi thông báo.">${esc(UI.ltGhi||'')}</textarea>
    <div class="hang phai-hang" style="margin-top:8px"><button class="nut to" onclick="UI.ltSoan=0;ve()">Huỷ</button><button class="nut chinh to" onclick="phatHanhLT('${tuan}')" ${chon?'':'disabled'}>📢 Phát hành (${chon} dòng)</button></div></div>`; }
function phatHanhLT(tuan){ UI.ltGhi=($('#lt-ghi')?.value||'').trim().slice(0,500); const rows=gomLichTuan(tuan,UI.ltSeps||[]).filter(r=>!(UI.ltBo||{})[r.k]); if(!rows.length) return;
  S.lichTuanLD=S.lichTuanLD||[]; const lan=S.lichTuanLD.filter(b=>b.tuan===tuan).length+1, at=new Date().toISOString(), khoang=`${ngayVN(tuan).slice(0,5)} – ${ngayVN(congNgay(tuan,6))}`;
  const b={id:uid('lt'),tuan,seps:UI.ltSeps.slice(),dong:rows.map(r=>({ngay:r.ngay,gio:r.gio,ten:r.ten,ld:r.ld,noi:r.noi,tp:r.tp})),ghi:UI.ltGhi,at,u:S.me,lan};
  const noi=[...Array(7)].map((_,i)=>congNgay(tuan,i)).map(d=>{ const a=b.dong.filter(r=>r.ngay===d); return a.length?`${thuCua(d)} ${ngayVN(d)}:\n`+a.map(r=>`• ${r.gio} – ${r.ten} (${r.ld})${r.noi?' – '+r.noi:''}`).join('\n'):''; }).filter(Boolean).join('\n\n')+(b.ghi?`\n\nGhi chú: ${b.ghi}`:'');
  S.tin=S.tin||[]; const tin={id:uid('tin'),u:S.me,tu:'PT',at,loai:'tb',pham:'PT',tieuDe:`📋 Lịch công tác tuần ${khoang} của Ban Giám đốc${lan>1?' (cập nhật lần '+lan+')':''}`,noi,anh:[],files:[],ghim:false,thich:[],bl:[],xem:[S.me]};
  S.tin.push(tin); b.tin=tin.id; S.lichTuanLD.push(b);
  const nhan=[...new Set(rows.flatMap(r=>r.nguoi))]; baoTin(nhan,'tin',`📋 Đã phát hành lịch công tác tuần ${khoang} của Ban Giám đốc`,{k:'tin',id:tin.id});
  b.seps.forEach(s=>ghiNKTK(s,`Phát hành lịch công tác tuần ${khoang}`)); UI.ltSoan=0; UI.ltGhi=''; if(!luu()) return; ve(); toast(`Đã phát hành, đăng bảng tin, báo ${nhan.filter(u=>u!==S.me).length} người`); }
function inLichTuan(id){ const b=(S.lichTuanLD||[]).find(x=>x.id===id); if(!b) return; $('#vung-in')?.remove();
  const v=document.createElement('div'); v.id='vung-in'; v.innerHTML=`<div class="in-dau">CÔNG TY CỔ PHẦN PHÚ TÀI</div>${bangLT(b)}`; document.body.appendChild(v); document.body.classList.add('dang-in');
  const xong=()=>{ document.body.classList.remove('dang-in'); v.remove(); window.removeEventListener('afterprint',xong); }; window.addEventListener('afterprint',xong);
  setTimeout(()=>{ try{ window.print(); }catch(e){ xong(); toast('Trình duyệt chặn in – mở app ở tab riêng để in'); } },60); }

/* ---------- 1. uỷ quyền thư ký (tab ở Lịch lãnh đạo + Tài khoản & phân quyền) ---------- */
function tabThuKy(qt){ const me=S.me, laQT=laQuanTri(toi()); S.thuKy=S.thuKy||[];
  const cuaToi=S.thuKy.filter(x=>x.sep===me), toiLa=S.thuKy.filter(x=>x.tk===me);
  const dong=(x,sua)=>`<tr><td><b>${esc(tenDayDu(x.sep))}</b><div class="phu">${esc((U(x.sep)||{}).title||'')}</div></td><td><b>${esc(tenU(x.tk))}</b><div class="phu">${esc((U(x.tk)||{}).title||'')}</div></td>
    <td>${sua?`<select class="o-nhap" onchange="doiMucTK('${x.id}',this.value)">${Object.entries(MUC_TK).map(([k,v])=>`<option value="${k}" ${x.muc===k?'selected':''}>${v[0]}</option>`).join('')}</select>`:MUC_TK[x.muc][0]}</td>
    <td>${x.tu?ngayVN(x.tu):'—'} → ${x.den?ngayVN(x.den):'không hạn'}${tkConHan(x)?'':' <span class="nhan do">hết hạn</span>'}</td>
    <td>${sua?`<button class="nut nho" onclick="thuHoiTK('${x.id}')">Thu hồi</button>`:x.tk===me&&tkConHan(x)?`<button class="nut nho" onclick="UI.lichCua='${x.sep}';UI.lichCuaMo='';location.hash='#lich'">📅 Xem lịch</button>`:''}</td></tr>`;
  const bang=(ds,sua)=>`<table class="bang tk-bang"><thead><tr><th>Lãnh đạo</th><th>Thư ký</th><th>Quyền</th><th>Thời hạn</th><th></th></tr></thead><tbody>${ds.map(x=>dong(x,sua)).join('')}</tbody></table>`;
  const form=chonSep=>`<div class="tk-form">${chonSep?`<select id="tk-sep" class="o-nhap"><option value="">— Lãnh đạo —</option>${S.users.filter(u=>u.trangThai!=='khoa'&&!laTKHT(u)).map(u=>`<option value="${u.id}">${esc(u.name)} — ${esc(u.title)}</option>`).join('')}</select>`:''}
    <select id="tk-tk" class="o-nhap"><option value="">— Chọn thư ký —</option>${S.users.filter(u=>u.trangThai!=='khoa'&&!laTKHT(u)&&(chonSep||u.id!==me)).map(u=>`<option value="${u.id}">${esc(u.name)} — ${esc(u.title)}</option>`).join('')}</select>
    <select id="tk-muc" class="o-nhap">${Object.entries(MUC_TK).map(([k,v])=>`<option value="${k}" ${k==='dat'?'selected':''}>${v[0]}</option>`).join('')}</select>
    <label>Từ <input id="tk-tu" type="date" class="o-nhap" value="${homNay()}"></label><label>đến <input id="tk-den" type="date" class="o-nhap"></label>
    <button class="nut chinh" onclick="ganThuKy(${chonSep?1:0})">＋ Gán thư ký</button></div>`;
  const nk=(S.nkThuKy||[]).filter(n=>(qt&&laQT)||n.sep===me||n.tk===me).slice(0,60);
  return `<div class="kiem" style="margin-bottom:10px">🗂️ <b>Thư ký lãnh đạo</b> – lãnh đạo (hoặc quản trị) uỷ quyền theo 3 mức: <b>Chỉ xem</b> lịch · <b>Xem + đặt / sửa</b> lịch · <b>Toàn quyền</b> (thêm trả lời mời họp thay; họp bắt buộc lãnh đạo vẫn tự xác nhận). Có thời hạn từ – đến (dùng khi thư ký nghỉ, người khác làm thay). Lịch đánh dấu 🔒 riêng tư thì thư ký chỉ thấy “Bận”. Mọi việc thư ký làm thay đều ghi nhật ký; lãnh đạo thu hồi quyền bất kỳ lúc nào.</div>
   ${qt?(laQT?`<div class="the"><div class="dau-the"><h2>Tất cả uỷ quyền <span class="nhan trang">${S.thuKy.length}</span></h2></div>${form(true)}${S.thuKy.length?bang(S.thuKy,true):'<div>Chưa có uỷ quyền nào.</div>'}</div>`:'<div class="the">Chỉ quản trị hệ thống xem được toàn bộ uỷ quyền. Lãnh đạo tự gán thư ký ở <a href="#lichld" onclick="UI.ldTab=\'tk\'">Lịch lãnh đạo → Thư ký & uỷ quyền</a>.</div>')
     :`${laLanhDao(toi())||cuaToi.length?`<div class="the"><div class="dau-the"><h2>Thư ký của tôi</h2></div>${form(false)}${cuaToi.length?bang(cuaToi,true):'<div>Bạn chưa có thư ký.</div>'}</div>`:''}
       ${toiLa.length?`<div class="the"><div class="dau-the"><h2>Tôi là thư ký của</h2></div>${bang(toiLa,false)}</div>`:''}`}
   <div class="the"><div class="dau-the"><h2>📜 Nhật ký thư ký làm thay</h2></div>${nk.map(n=>`<div class="nk-dong">${gioVN(n.at)} · <b>${esc(tenU(n.tk))}</b> → ${esc(tenNganU(n.sep))}: ${esc(n.t)}</div>`).join('')||'<div>Chưa có thao tác nào.</div>'}</div>`; }
function ganThuKy(chonSep){ const sep=chonSep?$('#tk-sep').value:S.me, tk=$('#tk-tk').value, muc=$('#tk-muc').value, tu=$('#tk-tu').value, den=$('#tk-den').value;
  if(!sep||!tk){ toast('Chọn lãnh đạo và thư ký'); return; } if(sep===tk){ toast('Lãnh đạo và thư ký phải là 2 người khác nhau'); return; } if(den&&tu&&den<tu){ toast('Ngày kết thúc trước ngày bắt đầu'); return; }
  if(chonSep&&!laQuanTri(toi())){ toast('Chỉ quản trị mới gán thư ký cho lãnh đạo khác'); return; }
  S.thuKy=S.thuKy||[]; const cu=S.thuKy.find(x=>x.sep===sep&&x.tk===tk); if(cu) Object.assign(cu,{muc,tu,den}); else S.thuKy.push({id:uid('tky'),sep,tk,muc,tu,den,at:new Date().toISOString(),boi:S.me});
  baoTin([tk,sep],'lich',`🗂️ ${tenU(tk)} được uỷ quyền thư ký cho ${tenDayDu(sep)} – ${MUC_TK[muc][0]}${den?' đến '+ngayVN(den):''}`,{k:'lichld',tab:'tk'});
  if(typeof ghiNK==='function') ghiNK(`Uỷ quyền thư ký: ${tenU(tk)} → ${tenU(sep)} (${MUC_TK[muc][0]})`); luu(); ve(); toast(cu?'Đã cập nhật uỷ quyền':'Đã gán thư ký'); }
function doiMucTK(id,muc){ const x=(S.thuKy||[]).find(v=>v.id===id); if(!x||!(x.sep===S.me||laQuanTri(toi()))||!MUC_TK[muc]) return; x.muc=muc;
  if(typeof ghiNK==='function') ghiNK(`Đổi quyền thư ký ${tenU(x.tk)} → ${tenU(x.sep)}: ${MUC_TK[muc][0]}`); baoTin([x.tk],'lich',`🗂️ Quyền thư ký của bạn cho ${tenDayDu(x.sep)} đổi thành: ${MUC_TK[muc][0]}`,{k:'lichld',tab:'tk'}); luu(); ve(); toast('Đã đổi quyền'); }
function thuHoiTK(id){ const x=(S.thuKy||[]).find(v=>v.id===id); if(!x||!(x.sep===S.me||laQuanTri(toi()))) return;
  hoi(`Thu hồi quyền thư ký của ${tenU(x.tk)} đối với lịch ${tenDayDu(x.sep)}?`,()=>{ if(typeof xoaChuDong==='function') xoaChuDong('thuKy',id); S.thuKy=S.thuKy.filter(v=>v.id!==id); if(typeof ghiNK==='function') ghiNK(`Thu hồi thư ký ${tenU(x.tk)} → ${tenU(x.sep)}`);
    baoTin([x.tk],'lich',`🗂️ Đã thu hồi quyền thư ký của bạn đối với lịch ${tenDayDu(x.sep)}`,{k:'lichld',tab:'tk'}); luu(); ve(); toast('Đã thu hồi'); }); }

/* ---------- 6. nhắc thư ký việc chuẩn bị chưa xong (hôm nay / ngày mai) ---------- */
function kiemNhacTK(){ if(!S||!S.thuKy||!S.lichHen) return; const hn=homNay(), mai=congNgay(hn,1), now=new Date(); let doi=false, toiMoi=0;
  /* bản 111: chạy với máy chủ ⇒ CHỈ máy của chính thư ký tạo lời nhắc (trước đây máy mọi người đều chạy, máy người khác chỉ thấy lịch rút gọn "Bận" không có daBaoCB
     ⇒ tưởng chưa nhắc, tự sửa lịch của sếp, máy chủ từ chối, lặp mãi). Bản mẫu 1 trình duyệt giữ nguyên. Bỏ qua lịch rút gọn (e.an). */
  const dbTK = typeof DB!=='undefined' && DB.bat;
  S.thuKy.filter(x=>tkConHan(x)&&MUC_TK[x.muc][1]>=2&&U(x.sep)&&U(x.tk)&&(!dbTK||x.tk===S.me)).forEach(x=>[hn,mai].forEach(d=>mucNgay(d,x.sep).filter(m=>m.k==='hen'&&!m.e.an&&loaiLich(m.e)==='hop'&&!xongNgay(m.e,d)).forEach(m=>{ const e=m.e;
    if(d===hn&&ketThuc(e,d)<now) return; const chua=dsCB(e,x.sep,d).filter(v=>!v.xong).length; if(!chua) return;
    e.daBaoCB=e.daBaoCB||[]; const k=x.tk+'|'+x.sep+'|'+d; if(e.daBaoCB.includes(k)) return; e.daBaoCB.push(k);
    /* bản 125: chống nhắc lặp – daBaoCB nằm trên lịch của sếp, máy thư ký không ghi được lịch đó (hoặc lịch rút gọn) thì mất dấu ⇒ mỗi phút nhắc lại (VPS từng có hàng chục tin trùng).
       Dấu đã nhắc lưu luôn trong chính thông báo của thư ký (kcb) – thư ký luôn ghi được. */
    const kk=k+'|'+e.id; S.tb=S.tb||[]; if(S.tb.some(t=>t.kcb===kk)) return; doi=true; if(x.tk===S.me) toiMoi++;
    S.tb.push({id:uid('tb'),kcb:kk,u:x.tk,loai:'lich',t:`🧰 Còn ${chua} việc chưa chuẩn bị: ${e.ten} · ${khiNao(e,d)} (${tenDayDu(x.sep)})`,di:{k:'lichld',tab:'cb'},at:now.toISOString(),doc:false,bao:false}); })));
  if(!doi) return; luu(); if(toiMoi){ const n=soTB(), c=$('#nut-tb'); if(c) c.innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); } }
setInterval(()=>{ try{ kiemNhacTK(); }catch(e){} },60000); setTimeout(()=>{ try{ kiemNhacTK(); }catch(e){} },3000);

/* ---------- di trú (cờ S.tkyV): 1 thư ký mẫu + uỷ quyền + lịch / đăng ký mẫu ---------- */
function diTruThuKy(){ S.thuKy=S.thuKy||[]; S.dkGap=S.dkGap||[]; S.lichTuanLD=S.lichTuanLD||[]; S.nkThuKy=S.nkThuKy||[]; S.lichHen=S.lichHen||[];
  const at=new Date().toISOString(), hn=homNay(), ng=n=>congNgay(hn,n);
  if(!U('u28')&&O('CQ')) S.users.push({id:'u28',name:'Trương Ngọc Anh',title:'Thư ký Ban Tổng Giám đốc',org:O('CQ-HCNS')?'CQ-HCNS':'CQ',role:'nv',ma:'PT1028',tk:'anh.tn',dt:'0905 877 428',email:'anh.tn@mau.vanphongso.test',trangThai:'hoatdong',vai:[],taoLuc:at,mkMacDinh:true,gt:'nu'});
  if(!U('u28')) return;
  const gan=(sep,muc)=>{ if(U(sep)&&!S.thuKy.some(x=>x.sep===sep&&x.tk==='u28')) S.thuKy.push({id:uid('tky'),sep,tk:'u28',muc,tu:hn,den:'',at,boi:'u3'}); };
  gan('u1','toan'); gan('u24','dat'); gan('u17','xem');
  const lh=o=>S.lichHen.push(Object.assign({id:uid('lh'),caNgay:false,den:'',noi:'',ghiChu:'',nhac:15,lap:'',quanTrong:false,batBuoc:false,moi:[],loai:'hop',hinhThuc:'off',link:'',xong:[],daBao:[]},o));
  if(U('u1')){ lh({u:'u1',ten:'Nghỉ trưa',ngay:hn,gio:'11:30',den:'13:30',lap:'ngayLV',loai:'canhan',chan:true,nhac:null});
    lh({u:'u1',ten:'Khám sức khoẻ định kỳ',ngay:ng(2),gio:'07:30',den:'09:00',loai:'canhan',riengTu:true});
    lh({u:'u1',ten:'Tiếp đoàn khách hàng IKEA thăm nhà máy',ngay:ng(1),gio:'09:00',den:'10:30',noi:'Phòng khách Tổng công ty',moi:['u17','u15'].filter(U),datBoi:'u28',sepXem:false,
      chuanBi:{['u1|'+ng(1)]:[{t:'Phòng họp, máy chiếu',xong:true,u:'u28',at},{t:'Xe đưa đón',xong:true,u:'u28',at},{t:'Tài liệu cho sếp đọc trước',xong:false},{t:'Đón tiếp khách',xong:false},{t:'Nước uống / ăn trưa',xong:false}]}}); }
  if(U('u24')) lh({u:'u24',ten:'Họp Hội đồng quản trị quý IV',ngay:ng(3),gio:'08:00',den:'11:00',noi:'Phòng họp HĐQT',moi:['u1','u17','u18'].filter(U),quanTrong:true,datBoi:'u28',sepXem:true});
  if(U('u7')&&U('u1')) S.dkGap.push({id:uid('dk'),nguoi:'u7',sep:'u1',nd:'Báo cáo kế hoạch sản xuất kinh doanh 2027 của XN Thắng Lợi, xin ý kiến chỉ đạo',phut:60,duKien:['u6'].filter(U),ngayMM:ng(2),gioMM:'09:30',taiLieu:'Kế hoạch SXKD 2027 (bản dự thảo)',tt:'cho',at,ls:[{u:'u7',t:'Gửi đăng ký',at}]});
  if(U('u13')&&U('u1')) S.dkGap.push({id:uid('dk'),nguoi:'u13',sep:'u1',nd:'Xin chủ trương đầu tư dây chuyền cưa đá mới',phut:30,duKien:[],ngayMM:ng(3),gioMM:'14:00',taiLieu:'Tờ trình đầu tư',tt:'trinh',at,ls:[{u:'u13',t:'Gửi đăng ký',at},{u:'u28',t:'Trình lãnh đạo quyết',at}]}); }
