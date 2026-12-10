/* bản 135 (anh 10/12/2026): "nút này ko phải là nút quản trị hệ thống… nó là nút kiểm tra tình trạng server, các cuộc tấn công ddos" ·
   "sao vào quản trị máy chủ lại vào server, vào trang quản trị xem log chứ".
   Màn 🖥️ Tình trạng máy chủ NGAY TRONG APP – chỉ người ĐĂNG NHẬP có quyền Quản trị hệ thống (máy chủ cũng kiểm), không qua Cockpit 9090.
   Nguồn: bộ hẹn giờ root trên VPS chạy `vanphongso-quantri anh` mỗi phút ⇒ dulieu/.maychu_tt.json ⇒ GET /api/maychu. CHỈ XEM:
   chặn / mở IP vẫn làm ở Cockpit (P.CNTT, đường hầm SSH). Mọi chữ từ máy chủ đều qua esc(). */
let TT_MC = null, TT_MC_LOI = '', TT_MC_HEN = null;
async function napMayChuTT(){
  if(!(typeof DB!=='undefined'&&DB.bat&&DB.token)){ TT_MC=null; TT_MC_LOI='mau'; if(trangHienTai()==='maychu') ve(); return; }
  try{ const d=await apiDB('/api/maychu'); if(d.ok&&d.anh){ TT_MC=d.anh; TT_MC_LOI=''; } else { TT_MC_LOI=d.loi||'Chưa có ảnh chụp tình trạng'; } }
  catch(e){ TT_MC_LOI='Không kết nối được máy chủ'; }
  if(trangHienTai()==='maychu') ve(); }
function henMayChuTT(){ clearTimeout(TT_MC_HEN); TT_MC_HEN=setTimeout(()=>{ if(trangHienTai()==='maychu'&&!document.hidden) napMayChuTT(); henMayChuTT(); },60000); }
const soVN = n => Number(n||0).toLocaleString('vi-VN');
const gbMC = b => (b/1073741824).toLocaleString('vi-VN',{maximumFractionDigits:1})+' GB';
const gioMC = s => s ? gioVN(new Date(s*1000).toISOString()) : '';
const thoiLuongMC = s => { s=Math.max(0,Math.round(s||0)); const d=Math.floor(s/86400), h=Math.floor(s%86400/3600), m=Math.floor(s%3600/60); return d?`${d} ngày ${h} giờ`:h?`${h} giờ ${m} phút`:`${m} phút`; };
const dauMC = md => md==='loi'?'<b style="color:#c62828">✗ LỖI</b>':md==='nen'?'<b>⚠ Nên xem</b>':'<b style="color:#1b7f3b">✓ Đạt</b>';
function oSoMC(ten, so, ghi, mau){ return `<div class="the o-so-mc"${mau?` style="border-left:4px solid ${mau}"`:''}><div>${ten}</div><b style="font-size:24px${mau==='#c62828'?';color:#c62828':''}">${so}</b><div>${ghi||''}</div></div>`; }

function trangMayChuTT(){ const dn=nguoiDN&&nguoiDN();
  if(!laQTMC()) return `<div class="the">Chỉ người đăng nhập có quyền <b>Quản trị hệ thống</b> mới xem được tình trạng máy chủ.</div>`;
  if(TT_MC===null&&!TT_MC_LOI){ napMayChuTT(); henMayChuTT(); return `<div class="the">Đang tải tình trạng máy chủ…</div>`; }
  henMayChuTT();
  if(TT_MC_LOI==='mau') return `<div class="the"><h2 style="margin-top:0">🖥️ Tình trạng máy chủ</h2>Bản mẫu (GitHub Pages) không có máy chủ – màn này chỉ có số liệu khi chạy trên VPS.</div>`;
  if(!TT_MC) return `<div class="the"><h2 style="margin-top:0">🖥️ Tình trạng máy chủ</h2><b style="color:#c62828">${esc(TT_MC_LOI)}</b><div style="margin-top:6px">Trên VPS cần bộ hẹn giờ <b>vanphongso-tinhtrang.timer</b> (cài bằng caidat.sh). <button class="nut" onclick="napMayChuTT()">↻ Thử lại</button></div></div>`;
  const A=TT_MC, tq=A.tongquan||{}, ch=A.chan||{}, ls=A.lichsu||{}, cs=A.csdl||{}, nd=cs.node||{}, may=tq.may||{}, bm=tq.bao_mat||{};
  const tuoi=Math.round(Date.now()/1000-(A.luc||0)), cu=tuoi>300;
  const muc=(cs.muc||[]), loi=muc.filter(m=>m.muc_do==='loi'), nen=muc.filter(m=>m.muc_do==='nen'), dvHong=(tq.dich_vu||[]).filter(d=>!d.ok);
  const chu=nd.chu_ky||{}, tre=nd.tre_vong_lap_ms||{}, kn=nd.ket_noi||{};
  const ramDung=may.ram_tong?(may.ram_tong-may.ram_con)/may.ram_tong*100:0, o=may.o_dia||{}, oPt=o.tong?o.dung/o.tong*100:0;
  const dangChan=(ch.dang_chan||[]), vv=(ch.chan_vv||[]);
  const ok = !loi.length && !dvHong.length && !cu;
  return `<div class="the"><div class="dau-the"><h2>🖥️ Tình trạng máy chủ</h2><div class="phai"><button class="nut" onclick="TT_MC=null;TT_MC_LOI='';napMayChuTT()">↻ Tải lại</button></div></div>
    <div>Ảnh chụp lúc <b>${esc(gioMC(A.luc))}</b> – tự cập nhật mỗi phút. ${cu?`<b style="color:#c62828">Ảnh chụp đã cũ ${thoiLuongMC(tuoi)} – bộ hẹn giờ trên VPS có thể đã dừng.</b>`:''}</div>
    <div style="margin-top:8px;font-size:17px">${ok?'<b style="color:#1b7f3b">✓ Máy chủ hoạt động bình thường</b>':`<b style="color:#c62828">✗ Có ${loi.length+dvHong.length+(cu?1:0)} vấn đề cần xử lý</b>`}${nen.length?` · <b>⚠ ${nen.length} mục nên xem</b>`:''}</div></div>
  <div class="luoi-mc">
    ${oSoMC('Đang trực tuyến', soVN(kn.nguoi_online), soVN(kn.su_kien)+' kết nối')}
    ${oSoMC('IP đang bị chặn', soVN(dangChan.length), soVN(vv.length)+' chặn vĩnh viễn', dangChan.length?'#c62828':'')}
    ${oSoMC('Yêu cầu 30 giây qua', soVN(chu.yeu_cau), `lỗi máy chủ ${soVN(chu.loi_500)} · chậm >2s ${soVN(chu.cham_2s)}`, (chu.loi_500||chu.cham_2s)?'#c62828':'')}
    ${oSoMC('Độ trễ xử lý (p99)', (tre.p99!=null?String(tre.p99).replace('.',','):'–')+' ms', 'tối đa '+(tre.max!=null?String(tre.max).replace('.',','):'–')+' ms', tre.p99>200?'#c62828':'')}
    ${oSoMC('RAM máy', Math.round(ramDung)+'%', may.ram_tong?gbMC(may.ram_tong-may.ram_con)+' / '+gbMC(may.ram_tong):'', ramDung>90?'#c62828':'')}
    ${oSoMC('Ổ đĩa', Math.round(oPt)+'%', o.tong?'còn '+gbMC(o.con):'', oPt>85?'#c62828':'')}
  </div>
  ${(loi.length||dvHong.length)?`<div class="the" style="border:1px solid #c62828"><h3 style="margin-top:0">Cần xử lý</h3>${dvHong.map(d=>`<div>✗ <b>${esc(d.ten)}</b> – ${esc(d.ghichu||'')}</div>`).join('')}${loi.map(m=>`<div>✗ <b>${esc(m.muc)}</b> – ${esc(m.chu||'')}</div>`).join('')}</div>`:''}
  <div class="luoi luoi-2"><div class="luoi">
    <div class="the"><h3 style="margin-top:0">⚙️ Dịch vụ</h3>${(tq.dich_vu||[]).map(d=>`<div class="dong-mc">${d.ok?'<b style="color:#1b7f3b">✓</b>':'<b style="color:#c62828">✗</b>'} <b>${esc(d.ten)}</b><span>${esc(d.ghichu||'')}</span></div>`).join('')}
      <div class="dong-mc">🖥️ <b>Máy</b><span>${esc(may.ten||'')} · ${soVN(may.cpu)} lõi · tải ${(may.tai||[]).map(x=>String(x).replace('.',',')).join(' / ')} · chạy ${thoiLuongMC(may.chay_giay)}</span></div>
      ${tq.https?`<div class="dong-mc">🔒 <b>Chứng chỉ HTTPS</b><span>${esc(tq.https.ten_mien||'')} · còn <b${tq.https.con_ngay<15?' style="color:#c62828"':''}>${soVN(tq.https.con_ngay)} ngày</b></span></div>`:''}
      ${nd.ban?`<div class="dong-mc">🟢 <b>Máy chủ app</b><span>bản ${esc(nd.ban)} · Node ${esc(nd.node||'')} · chạy ${thoiLuongMC(nd.chay_giay)} · RAM ${gbMC((nd.ram||{}).rss||0)}</span></div>`:''}</div>
    <div class="the"><h3 style="margin-top:0">⚡ Yêu cầu chậm / lỗi</h3>
      <div class="dong-mc"><b>Từ lúc khởi động</b><span>${soVN((nd.tu_khi_chay||{}).yc)} yêu cầu · lỗi máy chủ ${soVN((nd.tu_khi_chay||{}).loi5)} · đăng nhập sai ${soVN((nd.tu_khi_chay||{}).sai)} · bị khoá ${soVN((nd.tu_khi_chay||{}).khoa)}</span></div>
      <div class="dong-mc"><b>30 giây qua</b><span>${soVN(chu.yeu_cau)} yêu cầu · lỗi 4xx ${soVN(chu.loi_4xx)} · đăng nhập sai ${soVN(chu.dang_nhap_sai)}</span></div>
      ${(nd.loi_gan||[]).length?`<b>Lỗi gần đây</b>${nd.loi_gan.slice(0,8).map(x=>`<div class="dong-mc"><span>${esc(gioMC(x.luc))}</span><span>${esc(x.chu)}</span></div>`).join('')}`:'<div>Không có lỗi gần đây.</div>'}
      ${(cs.truy_van_lau||[]).length?`<b>Truy vấn CSDL đang chạy lâu</b>${cs.truy_van_lau.slice(0,5).map(x=>`<div class="mot-dong">${esc(typeof x==='string'?x:JSON.stringify(x))}</div>`).join('')}`:''}</div>
  </div><div class="luoi">
    <div class="the"><h3 style="margin-top:0">🛡️ Tấn công & chặn tự động</h3>
      <div>Bảo vệ tự động (Fail2ban): ${bm.f2b_chay?'<b style="color:#1b7f3b">✓ đang chạy</b>':'<b style="color:#c62828">✗ KHÔNG chạy</b>'} · SSH ${bm.ssh_mat_khau===false?'chỉ bằng khoá':'<b>còn cho đăng nhập mật khẩu</b>'}</div>
      ${(bm.f2b||[]).length?`<div class="cuon-mc"><table class="bang bang-mc"><thead><tr><th>Loại tấn công</th><th>Đang dò</th><th>Lượt dò</th><th>Đang chặn</th><th>Đã chặn</th></tr></thead><tbody>${bm.f2b.map(j=>`<tr><td data-l="Loại"><b>${esc(j.ten)}</b></td><td data-l="Đang dò">${soVN(j.dang_sai)}</td><td data-l="Lượt dò">${soVN(j.tong_sai)}</td><td data-l="Đang chặn">${soVN(j.dang_chan)}</td><td data-l="Đã chặn">${soVN(j.tong_chan)}</td></tr>`).join('')}</tbody></table></div>`:''}
      <b style="display:block;margin-top:10px">IP đang bị chặn (${dangChan.length})</b>
      ${dangChan.length?dangChan.slice(0,50).map(x=>`<div class="dong-mc"><b>${esc(x.ip)}</b><span>${esc(x.ly_do||x.jail)} · ${soVN(x.sai)} lần · từ ${esc(gioMC(x.luc))}${x.vinh_vien?' · vĩnh viễn':x.het?' → '+esc(gioMC(x.het)):''}</span></div>`).join(''):'<div>Không có IP nào đang bị chặn.</div>'}
      ${vv.length?`<b style="display:block;margin-top:10px">Chặn vĩnh viễn (${vv.length})</b>${vv.slice(0,30).map(x=>`<div class="dong-mc"><b>${esc(x.ip)}</b><span>${esc(x.ghichu||'')} · ${esc(gioMC(x.luc))}</span></div>`).join('')}`:''}
      <b style="display:block;margin-top:10px">Lịch sử chặn ${soVN(ls.ngay||7)} ngày: ${soVN((ls.ds||[]).length)} lượt</b>
      ${(ls.theo_ngay||[]).length?`<div class="cot-mc">${(()=>{ const mx=Math.max(1,...ls.theo_ngay.map(x=>x[1])); return ls.theo_ngay.map(([d,n])=>`<div title="${esc(d)}: ${n} lượt"><span style="height:${Math.round(n/mx*60)+2}px"></span><small>${esc(d.slice(8,10)+'/'+d.slice(5,7))}</small><small>${n}</small></div>`).join(''); })()}</div>`:''}
      ${(ls.hay_tai_pham||[]).length?`<div style="margin-top:6px">Hay tái phạm: ${ls.hay_tai_pham.slice(0,5).map(([ip,n])=>`<b>${esc(ip)}</b> (${n})`).join(' · ')}</div>`:''}
      <div style="margin-top:8px">Chặn / mở / tin cậy IP: P.CNTT làm ở Cockpit (đường hầm SSH <b>MoQuanTri_VPS.bat</b>) – màn này chỉ xem.</div></div>
    <div class="the"><h3 style="margin-top:0">💾 Sao lưu & lưu trữ</h3>${muc.filter(m=>m.nhom==='luu').map(m=>`<div class="dong-mc">${dauMC(m.muc_do)} <b>${esc(m.muc)}</b><span>${esc(m.chu||'')}</span></div>`).join('')||'<div>Chưa có số liệu.</div>'}</div>
  </div></div>
  <div class="the"><h3 style="margin-top:0">🔎 Kiểm tra CSDL, Node, SQL (${muc.length} mục: ${muc.length-loi.length-nen.length} đạt${nen.length?' · '+nen.length+' nên xem':''}${loi.length?' · '+loi.length+' lỗi':''})</h3>
    ${[['node','Máy chủ app (Node)'],['csdl','Cơ sở dữ liệu'],['sql','Truy vấn SQL']].map(([k,t])=>{ const ds=muc.filter(m=>m.nhom===k); return ds.length?`<b style="display:block;margin-top:8px">${t}</b>${ds.map(m=>`<div class="dong-mc">${dauMC(m.muc_do)} <b>${esc(m.muc)}</b><span>${esc(m.chu||'')}</span></div>`).join('')}`:''; }).join('')}</div>
  <div class="the"><h3 style="margin-top:0">📋 Nhật ký thao tác quản trị máy chủ</h3>
    ${((A.nhatky||{}).ds||[]).length?`<table class="bang bang-mc"><thead><tr><th>Lúc</th><th>Người</th><th>Việc</th><th>IP</th><th>Ghi chú</th></tr></thead><tbody>${A.nhatky.ds.slice(0,50).map(x=>`<tr><td data-l="Lúc" class="nw">${esc(gioMC(x.luc))}</td><td data-l="Người">${esc(x.nguoi||'')}</td><td data-l="Việc">${x.ok===false?'<b style="color:#c62828">✗ </b>':''}${esc(x.viec||'')}</td><td data-l="IP">${esc(x.ip||'')}</td><td data-l="Ghi chú">${esc(x.ghichu||'')}</td></tr>`).join('')}</tbody></table>`:'<div>Chưa có thao tác nào.</div>'}</div>`; }
