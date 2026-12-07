/* ===== ẢNH ĐẠI DIỆN (bản 86, anh chốt 07/12/2026) =====
   Anh: "cho add hình đại diện và BẮT BUỘC là hình chụp khuôn mặt, để chat còn thấy mặt".
   • Mỗi người tự thêm ảnh ở “📷 Ảnh & chữ ký của tôi” (trang #chuky) – chụp bằng camera trước hoặc chọn ảnh có sẵn.
   • App KIỂM TRA KHUÔN MẶT ngay trên máy (thư viện face-api tự phục vụ ở thuvien/face-api, mô hình nhỏ ~260 KB dạng .js, chỉ tải khi thêm ảnh):
     phải có ĐÚNG 1 khuôn mặt, đủ rõ, đủ to ⇒ tự cắt vuông quanh khuôn mặt (đầu + vai), thu về 256×256 JPEG (~15 KB) lưu u.anhDD.
     Không có mặt / nhiều mặt / mặt quá nhỏ / không tải được bộ kiểm tra ⇒ KHÔNG nhận (không có đường bỏ qua).
   • Chưa có ảnh ⇒ băng nhắc ở Hôm nay và Chat. Quản trị gỡ được ảnh không phù hợp (Tài khoản → sửa người dùng).
   • anh(u,size) ở app.js hiện ảnh nếu có, không thì chữ cái đầu như cũ ⇒ chat, danh bạ, việc… đều thấy mặt. */
const FACE = {lib:null, dang:null};
const ANH_DD = {canh:256, chatLuong:.82, toiDa:1024, mat:.12};   /* cạnh ảnh lưu · JPEG · cạnh ảnh đem dò · mặt tối thiểu 12% cạnh ngắn */
let ADD = null;   /* {u, buoc:'chon'|'kiem'|'xem'|'loi', loi, url} */

function napFace(){ if(FACE.lib) return Promise.resolve(FACE.lib); if(FACE.dang) return FACE.dang;
  FACE.dang=(async()=>{ const fa=await napThuVien('face-api/1.7.15/face-api.js','faceapi');
    try{ await fa.tf.setBackend('webgl'); await fa.tf.ready(); }catch(e){ await fa.tf.setBackend('cpu'); await fa.tf.ready(); }
    const mo=await napThuVien('face-api/1.7.15/model/tiny_face_detector_model.js','FACE_MO');   /* trọng số nhúng base64 trong .js (artifact không phục vụ .bin) */
    const nhi=Uint8Array.from(atob(mo.b64),ch=>ch.charCodeAt(0)); await fa.nets.tinyFaceDetector.loadFromWeightMap(fa.tf.io.decodeWeights(nhi.buffer,mo.specs));
    try{ const c=document.createElement('canvas'); c.width=c.height=128; await fa.detectAllFaces(c,new fa.TinyFaceDetectorOptions({inputSize:128})); }catch(e){}   /* khởi động: lần dò đầu tiên sau khi nạp hay trả rỗng */
    FACE.lib=fa; return fa; })();
  FACE.dang.catch(()=>{ FACE.dang=null; }); return FACE.dang; }

function moAnhDD(u){ ADD={u:u||S.me, buoc:'chon'}; veAnhDD(); napFace().catch(()=>{}); }   /* tải sẵn bộ kiểm tra khi mở hộp */
function veAnhDD(){ const x=U(ADD.u), toiLa=ADD.u===S.me, b=ADD.buoc;
  const nutChon = `<div class="hang add-nut"><label class="nut chinh to">📷 Chụp bằng camera<input type="file" accept="image/*" capture="user" class="an" onchange="docAnhDD(this.files[0])"></label>
      <label class="nut to">🖼 Chọn ảnh có sẵn<input type="file" accept="image/*" class="an" onchange="docAnhDD(this.files[0])"></label></div>`;
  const than = b==='kiem' ? `<div class="add-cho">⏳ Đang kiểm tra khuôn mặt…<div>Lần đầu cần tải bộ kiểm tra (~1,5 MB), các lần sau nhanh hơn.</div></div>`
    : b==='xem' ? `<div class="add-xem"><img src="${urlAnToan(ADD.url)}" alt="Ảnh đại diện mới"><div class="kiem xanh">✅ Đã thấy rõ khuôn mặt. Ảnh được cắt vuông quanh khuôn mặt.</div></div>
        <div class="hang phai-hang"><button class="nut to" onclick="ADD.buoc='chon';veAnhDD()">Chọn ảnh khác</button><button class="nut chinh to" onclick="luuAnhDD()">✅ Dùng ảnh này</button></div>`
    : `${b==='loi'?`<div class="kiem do">⚠️ ${esc(ADD.loi)}</div>`:''}
       <div class="add-hien">${anh(x,96)}<div><b>${esc(x.name)}</b><div>${x.anhDD?'Đang dùng ảnh khuôn mặt.':'<b>Chưa có ảnh đại diện.</b>'}</div></div></div>
       <div class="kiem"><b>Bắt buộc ảnh chụp khuôn mặt</b> để đồng nghiệp nhận ra khi chat:<br>• Một mình anh/chị, nhìn thẳng, thấy rõ mặt, đủ sáng.<br>• Không dùng ảnh phong cảnh, logo, ảnh nhóm, ảnh đeo khẩu trang / kính đen.<br>App tự kiểm tra trên máy – ảnh không có khuôn mặt rõ sẽ không nhận.</div>
       ${nutChon}`;
  moHop(`<div class="dau"><h2 style="margin:0">📷 Ảnh đại diện${toiLa?'':' – '+esc(x.name)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">${than}</div>`,'520px'); }

async function docAnhDD(f){ if(!f) return; if(!/^image\//.test(f.type||'')&&!/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name||'')){ loiAnhDD('Chọn tệp ảnh (JPG, PNG).'); return; }
  ADD.buoc='kiem'; veAnhDD();
  let bm; try{ bm = await (window.createImageBitmap ? createImageBitmap(f,{imageOrientation:'from-image'}) : anhTuTep(f)); }
  catch(e){ try{ bm=await anhTuTep(f); }catch(e2){ loiAnhDD('Không đọc được ảnh này (ảnh HEIC của iPhone: vào Cài đặt → Camera → Định dạng → “Tương thích nhất”, hoặc chụp bằng nút 📷).'); return; } }
  const W=bm.width, H=bm.height, k=Math.min(1,ANH_DD.toiDa/Math.max(W,H)), cv=document.createElement('canvas'); cv.width=Math.round(W*k); cv.height=Math.round(H*k); cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height);
  let fa; try{ fa=await napFace(); }catch(e){ loiAnhDD('Không tải được bộ kiểm tra khuôn mặt (cần mạng). Thử lại sau.'); return; }
  const do1=()=>fa.detectAllFaces(cv,new fa.TinyFaceDetectorOptions({inputSize:608,scoreThreshold:.45}));
  let ds; try{ ds=await do1(); if(!(ds||[]).length) ds=await do1(); }catch(e){ loiAnhDD('Kiểm tra khuôn mặt bị lỗi: '+e.message); return; }
  if(!ADD||ADD.buoc!=='kiem') return;   /* đã đóng hộp */
  ds=(ds||[]).filter(d=>d.score>=.45);
  if(!ds.length){ loiAnhDD('Không thấy khuôn mặt trong ảnh. Chụp lại: nhìn thẳng vào camera, đủ sáng, không che mặt.'); return; }
  if(ds.length>1){ loiAnhDD(`Ảnh có ${ds.length} khuôn mặt. Chọn ảnh chỉ có một mình anh/chị.`); return; }
  const bx=ds[0].box, ngan=Math.min(cv.width,cv.height);
  if(Math.max(bx.width,bx.height)<ngan*ANH_DD.mat){ loiAnhDD('Khuôn mặt quá nhỏ trong ảnh. Chụp gần hơn (khuôn mặt chiếm phần lớn khung hình).'); return; }
  /* cắt vuông quanh khuôn mặt: cạnh = 2,2 lần mặt (đầu + vai), tâm lệch lên trên một chút */
  const c=Math.min(ngan, Math.max(bx.width,bx.height)*2.2), cx=bx.x+bx.width/2, cy=bx.y+bx.height*.45;
  const x0=Math.max(0,Math.min(cv.width-c,cx-c/2)), y0=Math.max(0,Math.min(cv.height-c,cy-c/2));
  const out=document.createElement('canvas'); out.width=out.height=ANH_DD.canh; const g=out.getContext('2d'); g.imageSmoothingQuality='high';
  g.drawImage(cv,x0,y0,c,c,0,0,ANH_DD.canh,ANH_DD.canh);
  ADD.url=out.toDataURL('image/jpeg',ANH_DD.chatLuong); ADD.buoc='xem'; veAnhDD(); }
function anhTuTep(f){ return new Promise((ok,loi)=>{ const u=URL.createObjectURL(f), i=new Image(); i.onload=()=>{ URL.revokeObjectURL(u); ok(i); }; i.onerror=()=>{ URL.revokeObjectURL(u); loi(new Error('Không đọc được ảnh')); }; i.src=u; }); }
function loiAnhDD(m){ if(!ADD) return; ADD.buoc='loi'; ADD.loi=m; veAnhDD(); }
function luuAnhDD(){ const x=U(ADD.u); if(!x||!urlAnToan(ADD.url)) return; x.anhDD=ADD.url; x.anhDDLuc=bayGio(); ADD=null; luu(); dongHop(); ve(); toast('Đã cập nhật ảnh đại diện'); }
/* quản trị gỡ ảnh không phù hợp */
function goAnhDD(uid){ const x=U(uid); if(!x||!x.anhDD) return; hoi(`Gỡ ảnh đại diện của ${x.name}? Người đó sẽ được nhắc thêm lại ảnh khuôn mặt.`,()=>{ x.anhDD=null; x.anhDDLuc=null; if(typeof TK!=='undefined'&&TK&&TK.id===uid) TK.anhDD=null; luu(); if($('#hop')&&typeof veTK==='function'&&TK&&TK.id===uid) veTK(); else ve(); toast('Đã gỡ ảnh đại diện'); }); }
/* băng nhắc người chưa có ảnh (Hôm nay, Chat) */
function bangAnhDD(){ const u=toi(); if(!u||u.anhDD) return ''; return `<div class="kiem cam bang-add"><span>📷 <b>Anh/chị chưa có ảnh đại diện.</b> Bắt buộc ảnh chụp khuôn mặt để đồng nghiệp nhận ra khi chat.</span><button class="nut chinh" onclick="moAnhDD()">Thêm ảnh</button></div>`; }
