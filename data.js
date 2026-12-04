/* Văn phòng số – dữ liệu GIẢ cho bản mẫu. Tên người là tên giả. */
(function(){
const ngay = (off) => { const d = new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+off); return d.toISOString().slice(0,10); };
const luc = (off, hm) => { const d = new Date(); const [h,m]=hm.split(':'); if(off===0){ const bay=new Date(), dau=new Date(); dau.setHours(0,0,0,0); return new Date(dau.getTime()+(bay-dau)*((+h*60+ +m)/1440)).toISOString(); } d.setDate(d.getDate()+off); d.setHours(+h,+m,0,0); return d.toISOString(); };

const org = [
  {id:'PT', name:'Công ty CP Phú Tài', loai:'Công ty mẹ', parent:null, head:'u1'},
  {id:'CQ', name:'Cơ quan Công ty', loai:'Khối', parent:'PT', head:'u1'},
  {id:'CQ-CNTT', name:'Phòng Công nghệ thông tin', loai:'Phòng', parent:'CQ', head:'u3'},
  {id:'CQ-TCKT', name:'Phòng Tài chính – Kế toán', loai:'Phòng', parent:'CQ', head:'u15'},
  {id:'CQ-KH', name:'Phòng Kế hoạch – Đầu tư (Ban KPI)', loai:'Phòng', parent:'CQ', head:'u2'},
  {id:'NG', name:'Ngành Gỗ', loai:'Ngành', parent:'PT', head:'u17'},
  {id:'XNTL', name:'Xí nghiệp Thắng Lợi', loai:'Đơn vị', parent:'NG', head:'u6'},
  {id:'XNTL-KD', name:'Phòng Kế hoạch – Kinh doanh', loai:'Phòng', parent:'XNTL', head:'u7'},
  {id:'XNTL-KT', name:'Phòng Kế toán', loai:'Phòng', parent:'XNTL', head:'u9'},
  {id:'XNTL-PX', name:'Phân xưởng Tinh chế', loai:'Phòng', parent:'XNTL', head:'u10'},
  {id:'NS', name:'Công ty Nhôm sắt', loai:'Đơn vị', parent:'NG', head:'u11'},
  {id:'NS-KD', name:'Phòng Kinh doanh', loai:'Phòng', parent:'NS', head:'u12'},
  {id:'ND', name:'Ngành Đá', loai:'Ngành', parent:'PT', head:'u18'},
  {id:'DBD', name:'Nhà máy Đá Bình Định', loai:'Đơn vị', parent:'ND', head:'u13'},
  {id:'DBD-KT', name:'Phòng Kế toán', loai:'Phòng', parent:'DBD', head:'u14'},
  {id:'DBD-SX', name:'Phân xưởng Sản xuất', loai:'Phòng', parent:'DBD', head:'u19'},
];

const users = [
  {id:'u1', name:'Lê Quang Huy', title:'Tổng Giám đốc', org:'PT', role:'tgd'},
  {id:'u2', name:'Phạm Thu Hà', title:'Trưởng Ban KPI', org:'CQ-KH', role:'tp'},
  {id:'u3', name:'Võ Đức Thành', title:'Trưởng phòng CNTT', org:'CQ-CNTT', role:'tp'},
  {id:'u4', name:'Ngô Minh Khoa', title:'Chuyên viên ERP', org:'CQ-CNTT', role:'nv'},
  {id:'u5', name:'Đinh Thị Lan', title:'Chuyên viên hạ tầng', org:'CQ-CNTT', role:'nv'},
  {id:'u6', name:'Hồ Văn Nam', title:'Giám đốc XN Thắng Lợi', org:'XNTL', role:'gd'},
  {id:'u7', name:'Mai Ngọc Trâm', title:'Trưởng phòng KH-KD', org:'XNTL-KD', role:'tp'},
  {id:'u8', name:'Lý Thanh Tùng', title:'Nhân viên kinh doanh', org:'XNTL-KD', role:'nv'},
  {id:'u9', name:'Cao Thị Yến', title:'Kế toán trưởng XNTL', org:'XNTL-KT', role:'tp'},
  {id:'u10', name:'Đỗ Văn Lực', title:'Quản đốc PX Tinh chế', org:'XNTL-PX', role:'tp'},
  {id:'u11', name:'Phan Hữu Tín', title:'Giám đốc Cty Nhôm sắt', org:'NS', role:'gd'},
  {id:'u12', name:'Bùi Kim Oanh', title:'Trưởng phòng Kinh doanh', org:'NS-KD', role:'tp'},
  {id:'u13', name:'Hà Văn Sơn', title:'Giám đốc NM Đá Bình Định', org:'DBD', role:'gd'},
  {id:'u14', name:'Kiều Thị Mến', title:'Kế toán trưởng NM Đá', org:'DBD-KT', role:'tp'},
  {id:'u15', name:'Tạ Quốc Việt', title:'Kế toán trưởng Công ty', org:'CQ-TCKT', role:'tp'},
  {id:'u16', name:'Lâm Gia Hân', title:'Nhân viên kinh doanh', org:'XNTL-KD', role:'nv'},
  {id:'u17', name:'Trịnh Bá Lộc', title:'Phó TGĐ phụ trách Ngành Gỗ', org:'NG', role:'gd'},
  {id:'u18', name:'Âu Minh Châu', title:'Phó TGĐ phụ trách Ngành Đá', org:'ND', role:'gd'},
  {id:'u19', name:'Quách Văn Phúc', title:'Quản đốc PX Sản xuất', org:'DBD-SX', role:'tp'},
  {id:'u20', name:'Nguyễn Thị Thu', title:'Văn thư Công ty', org:'CQ', role:'nv'},
];

/* Tài khoản: mã NV, tên đăng nhập, điện thoại (giả), trạng thái, vai trò được gán */
const boDau = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');
const VAI_U = {u1:['bgd'], u2:['bankpi','chudl'], u3:['qtht'], u7:['qtdv'], u9:['chudl'], u12:['qtdv'], u14:['qtdv','chudl'], u15:['chudl'], u20:['vt']};
users.forEach((u,i)=>{ const p=boDau(u.name).toLowerCase().split(' ');
  Object.assign(u,{ma:'PT'+String(1001+i), tk:p[p.length-1]+'.'+p.slice(0,-1).map(x=>x[0]).join(''), dt:'0905 '+String(100+i*37).padStart(3,'0')+' '+String(200+i*53).slice(-3), email:'', trangThai:'hoatdong', vai:VAI_U[u.id]||[], taoLuc:'2026-11-01T08:00:00.000Z'}); });
/* Vai trò = gói quyền. he: vai trò hệ thống (không xoá); dv: quản trị đơn vị được phép gán */
const vaiTro = [
  {id:'bgd', ten:'Ban Giám đốc Công ty', quyen:['xemTatCa','kpiPheDuyet','nhomTatCa','saoLuu'], he:true, dv:false},
  {id:'qtht', ten:'Quản trị hệ thống (P.CNTT)', quyen:['taiKhoan','toChuc','saoLuu','nhomTatCa'], he:true, dv:false},
  {id:'qtdv', ten:'Quản trị đơn vị', quyen:['taiKhoanDV','toChuc'], he:true, dv:false},
  {id:'bankpi', ten:'Ban KPI', quyen:['xemTatCa','kpiBan'], he:true, dv:false},
  {id:'chudl', ten:'Chủ dữ liệu KPI', quyen:['kpiChuDL'], he:true, dv:true},
  {id:'vt', ten:'Văn thư', quyen:['cvVanThu'], he:true, dv:true},
];
const nkQT = [{at:'2026-11-01T08:00:00.000Z', u:'u3', t:'Khởi tạo hệ thống: 20 tài khoản, 18 đơn vị / phòng, 6 vai trò'}];

/* Từ điển KPI. kind: thuan | nghich | nhiphan | moc. tyle = KPI tỷ lệ (rã theo tử/mẫu). */
const kpi = [
  {code:'TC01', name:'Doanh thu thuần', bsc:'TC', unit:'tỷ đồng', kind:'thuan', cach:'cong', agg:'Tổng', nguon:'SAP – TK 511', chu:'P. Tài chính – Kế toán'},
  {code:'TC02', name:'Lợi nhuận trước thuế', bsc:'TC', unit:'tỷ đồng', kind:'thuan', cach:'cong', agg:'Tổng', nguon:'SAP – TK 421', chu:'P. Tài chính – Kế toán'},
  {code:'TC03', name:'Tỷ suất lợi nhuận / doanh thu', bsc:'TC', unit:'%', kind:'thuan', cach:'tyle', tyle:true, tu:'Lợi nhuận trước thuế', mau:'Doanh thu thuần', agg:'Tính lại từ tử/mẫu', nguon:'SAP – TK 421 / 511', chu:'P. Tài chính – Kế toán'},
  {code:'TC05', name:'Tồn kho bình quân không vượt', bsc:'TC', unit:'tỷ đồng', kind:'nghich', cach:'gioihan', agg:'Bình quân', nguon:'SAP – TK 152/155', chu:'P. Tài chính – Kế toán'},
  {code:'KH01', name:'Tỷ lệ giao hàng đúng hạn', bsc:'KH', unit:'%', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'SAP – Giao hàng', chu:'P. Kế hoạch – Kinh doanh'},
  {code:'KH02', name:'Số khiếu nại chất lượng không vượt', bsc:'KH', unit:'vụ', kind:'nghich', cach:'gioihan', agg:'Tổng', nguon:'Sổ khiếu nại', chu:'P. Quản lý chất lượng'},
  {code:'VH01', name:'Tỷ lệ đơn vị đóng kỳ SAP đúng hạn', bsc:'VH', unit:'%', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'SAP – Kỳ kế toán', chu:'P. Công nghệ thông tin'},
  {code:'VH02', name:'Tai nạn lao động nghiêm trọng (cổng điều kiện)', bsc:'VH', unit:'vụ', kind:'nghich', cach:'giunguyen', cong:true, agg:'Tổng', nguon:'Biên bản an toàn', chu:'P. Nhân sự'},
  {code:'VH03', name:'Hệ thống ERP sẵn sàng', bsc:'VH', unit:'%', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'Giám sát hệ thống', chu:'P. Công nghệ thông tin'},
  {code:'VH04', name:'Tỷ lệ việc hoàn thành đúng hạn', bsc:'VH', unit:'%', kind:'thuan', cach:'giunguyen', tudong:true, agg:'Tự tính', nguon:'Văn phòng số – Giao việc (tự động)', chu:'Văn phòng số'},
  {code:'VH05', name:'Nộp báo cáo thị trường đúng hạn', bsc:'VH', unit:'đạt/không', kind:'nhiphan', cach:'giunguyen', agg:'Cuối kỳ', nguon:'Văn phòng số – Giao việc', chu:'Trưởng phòng'},
  {code:'VH06', name:'Tỷ lệ lệnh sản xuất hoàn thành đúng kế hoạch', bsc:'VH', unit:'%', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'SAP – Lệnh sản xuất', chu:'P. Kế hoạch – Kinh doanh'},
  {code:'VH07', name:'Yêu cầu hỗ trợ SAP xử lý trong 24 giờ', bsc:'VH', unit:'%', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'Sổ yêu cầu hỗ trợ', chu:'P. Công nghệ thông tin'},
  {code:'VH08', name:'Thời gian ngừng hệ thống ngoài kế hoạch', bsc:'VH', unit:'giờ', kind:'nghich', cach:'gioihan', agg:'Tổng', nguon:'Giám sát hệ thống', chu:'P. Công nghệ thông tin'},
  {code:'PT01', name:'Giờ đào tạo bình quân mỗi người', bsc:'PT', unit:'giờ', kind:'thuan', cach:'giunguyen', agg:'Bình quân', nguon:'Hồ sơ đào tạo', chu:'P. Nhân sự'},
  {code:'PT02', name:'Dự án chuyển đổi số đạt mốc', bsc:'PT', unit:'% mốc', kind:'moc', cach:'giunguyen', agg:'Theo mốc', nguon:'Biên bản nghiệm thu', chu:'P. Công nghệ thông tin'},
];

/* Thẻ KPI. id = o:<đơn vị>:<kỳ> hoặc u:<người>:<kỳ>. */
const R = (id, code, w, kh, x={}) => Object.assign({id, code, w, kh, th:null, parent:null, cach:null, vaitro:null, bc:''}, x);
const P = (card,row,cach,vaitro='Chủ trì') => ({parent:{card,row}, cach, vaitro});
const cards = [
  {id:'o:PT:2027', ot:'o', oid:'PT', ky:'2027', khoa:false, rows:[
    R('r1','TC01',25,8000), R('r2','TC02',20,800), R('r3','TC03',10,10,{tu:800,mau:8000}),
    R('r4','TC05',10,1500), R('r5','KH01',10,95), R('r6','KH02',5,12), R('r7','VH01',10,95),
    R('r8','VH02',0,0), R('r9','PT01',5,24), R('r10','PT02',5,100)]},
  {id:'o:NG:2027', ot:'o', oid:'NG', ky:'2027', khoa:false, rows:[
    R('a1','TC01',30,5200,P('o:PT:2027','r1','cong')), R('a2','TC02',25,480,P('o:PT:2027','r2','cong')),
    R('a3','TC03',10,9.23,Object.assign({tu:480,mau:5200},P('o:PT:2027','r3','tyle'))),
    R('a4','TC05',10,950,P('o:PT:2027','r4','gioihan')), R('a5','KH01',10,95,P('o:PT:2027','r5','giunguyen')),
    R('a6','VH01',10,95,P('o:PT:2027','r7','giunguyen')), R('a7','VH02',0,0,P('o:PT:2027','r8','giunguyen')),
    R('a8','PT01',5,24,P('o:PT:2027','r9','giunguyen'))]},
  {id:'o:ND:2027', ot:'o', oid:'ND', ky:'2027', khoa:false, rows:[
    R('b1','TC01',30,2900,P('o:PT:2027','r1','cong')), R('b2','TC02',25,340,P('o:PT:2027','r2','cong')),
    R('b3','TC03',10,11.72,Object.assign({tu:340,mau:2900},P('o:PT:2027','r3','tyle'))),
    R('b4','TC05',15,600,P('o:PT:2027','r4','gioihan')), R('b5','KH01',10,95,P('o:PT:2027','r5','giunguyen')),
    R('b6','VH01',10,95,P('o:PT:2027','r7','giunguyen')), R('b7','VH02',0,0,P('o:PT:2027','r8','giunguyen'))]},
  {id:'o:CQ:2027', ot:'o', oid:'CQ', ky:'2027', khoa:false, rows:[
    R('c1','PT02',40,100,P('o:PT:2027','r10','giunguyen')), R('c2','VH01',30,95,P('o:PT:2027','r7','giunguyen','Hỗ trợ')),
    R('c3','PT01',30,24,P('o:PT:2027','r9','giunguyen'))]},
  {id:'o:XNTL:2027', ot:'o', oid:'XNTL', ky:'2027', khoa:false, rows:[
    R('x1','TC01',30,2600,P('o:NG:2027','a1','cong')), R('x2','TC02',25,245,P('o:NG:2027','a2','cong')),
    R('x3','TC03',10,9.42,Object.assign({tu:245,mau:2600},P('o:NG:2027','a3','tyle'))),
    R('x4','KH01',15,96,P('o:NG:2027','a5','giunguyen')), R('x5','VH01',10,95,P('o:NG:2027','a6','giunguyen')),
    R('x6','VH02',0,0,P('o:NG:2027','a7','giunguyen')), R('x7','PT01',10,24,P('o:NG:2027','a8','giunguyen'))]},
  {id:'o:NS:2027', ot:'o', oid:'NS', ky:'2027', khoa:false, rows:[
    R('n1','TC01',35,2500,P('o:NG:2027','a1','cong')), R('n2','TC02',30,235,P('o:NG:2027','a2','cong')),
    R('n3','TC05',15,400,P('o:NG:2027','a4','gioihan')), R('n4','KH01',10,95,P('o:NG:2027','a5','giunguyen')),
    R('n5','VH01',10,95,P('o:NG:2027','a6','giunguyen'))]},
  {id:'o:CQ-CNTT:2027', ot:'o', oid:'CQ-CNTT', ky:'2027', khoa:false, rows:[
    R('t1','PT02',25,100,P('o:CQ:2027','c1','giunguyen')), R('t2','VH03',30,99.5,P('o:CQ:2027','c2','chuyenhoa')),
    R('t3','VH01',20,95,P('o:CQ:2027','c2','giunguyen')), R('t4','VH04',15,90), R('t5','PT01',10,24,P('o:CQ:2027','c3','giunguyen'))]},
  {id:'o:XNTL-KD:2027', ot:'o', oid:'XNTL-KD', ky:'2027', khoa:false, rows:[
    R('k1','TC01',40,2600,P('o:XNTL:2027','x1','cong')), R('k2','KH01',30,96,P('o:XNTL:2027','x4','giunguyen')),
    R('k3','VH04',15,90), R('k4','PT01',15,24,P('o:XNTL:2027','x7','giunguyen'))]},
  {id:'o:XNTL-KT:2027', ot:'o', oid:'XNTL-KT', ky:'2027', khoa:false, rows:[
    R('m1','VH01',40,95,P('o:XNTL:2027','x5','giunguyen')), R('m2','VH04',30,90), R('m3','PT01',30,24,P('o:XNTL:2027','x7','giunguyen'))]},
  {id:'o:XNTL-PX:2027', ot:'o', oid:'XNTL-PX', ky:'2027', khoa:false, rows:[
    R('p1','VH06',40,92,P('o:XNTL:2027','x4','chuyenhoa')), R('p2','VH02',0,0,P('o:XNTL:2027','x6','giunguyen')),
    R('p3','PT01',30,24,P('o:XNTL:2027','x7','giunguyen')), R('p4','VH04',30,90)]},
  {id:'u:u8:2027', ot:'u', oid:'u8', ky:'2027', khoa:false, rows:[R('e1','TC01',50,1400,P('o:XNTL-KD:2027','k1','cong'))]},
  {id:'u:u16:2027', ot:'u', oid:'u16', ky:'2027', khoa:false, rows:[R('f1','TC01',50,1200,P('o:XNTL-KD:2027','k1','cong'))]},

  /* Kỳ chấm điểm Quý IV/2026 */
  {id:'o:CQ-CNTT:2026-Q4', ot:'o', oid:'CQ-CNTT', ky:'2026-Q4', khoa:true, stage:'tudanhgia', hanhvi:null, rows:[
    R('q1','VH03',30,99.5,{th:99.6,bc:'Báo cáo giám sát hệ thống quý IV'}), R('q2','VH01',20,95,{th:88}),
    R('q3','PT02',25,100,{th:70,bc:'Biên bản nghiệm thu mốc 1, 2'}), R('q4','VH04',15,90,{auto:true}), R('q5','PT01',10,6,{th:5})]},
  {id:'u:u3:2026-Q4', ot:'u', oid:'u3', ky:'2026-Q4', khoa:true, stage:'tudanhgia', hanhvi:null, rows:[]},
  {id:'u:u4:2026-Q4', ot:'u', oid:'u4', ky:'2026-Q4', khoa:true, stage:'tudanhgia', hanhvi:null, rows:[
    R('s1','VH03',30,99.5,{th:99.7}), R('s2','VH07',30,90,{th:86,bc:'Sổ yêu cầu hỗ trợ 10–12/2026'}),
    R('s3','VH04',20,90,{auto:true}), R('s4','PT02',20,100,{th:66.7,bc:'Đạt 2/3 mốc'})]},
  {id:'u:u5:2026-Q4', ot:'u', oid:'u5', ky:'2026-Q4', khoa:true, stage:'qldanhgia', hanhvi:null, rows:[
    R('s5','VH08',40,8,{th:5}), R('s6','VH04',30,90,{auto:true}), R('s7','PT01',30,6,{th:8})]},
  {id:'o:XNTL-KD:2026-Q4', ot:'o', oid:'XNTL-KD', ky:'2026-Q4', khoa:true, stage:'xacnhan', hanhvi:null, rows:[
    R('g1','TC01',40,650,{th:612}), R('g2','KH01',30,96,{th:93.5}), R('g3','VH04',15,90,{auto:true}), R('g4','PT01',15,6,{th:6})]},
  {id:'u:u7:2026-Q4', ot:'u', oid:'u7', ky:'2026-Q4', khoa:true, stage:'xacnhan', hanhvi:null, rows:[]},
  {id:'u:u8:2026-Q4', ot:'u', oid:'u8', ky:'2026-Q4', khoa:true, stage:'qldanhgia', hanhvi:null, rows:[
    R('h1','TC01',50,350,{th:341}), R('h2','VH05',20,100,{th:50,bc:'Trễ 2/13 tuần'}), R('h3','VH04',30,90,{auto:true})]},
  {id:'u:u16:2026-Q4', ot:'u', oid:'u16', ky:'2026-Q4', khoa:true, stage:'pheduyet', hanhvi:85, rows:[
    R('i1','TC01',50,300,{th:271}), R('i2','VH04',25,90,{auto:true}), R('i3','PT01',25,6,{th:4})]},
];

/* Việc. status: chua | dang | duyet | xong | huy */
const T = (id,title,creator,assignee,due,status,x={}) => Object.assign({id,title,desc:'',creator,assignee,assigneeOrg:null,due,status,priority:'tb',parent:null,kpi:null,repeat:null,doneAt:null,created:luc(-12,'08:00'),comments:[],log:[],tuChat:null,nhan:null},{},x);
const tasks = [
  T('w1','Rà soát phân quyền SAP gỗ đơn vị 2200','u3','u4',ngay(-3),'dang',{priority:'cao',kpi:{card:'u:u4:2026-Q4',row:'s2'},comments:[{u:'u4',t:'Đã soát xong 40/62 user, còn nhóm kho.',at:luc(-1,'16:20')}]}),
  T('w2','Chuẩn bị số liệu đóng kỳ tháng 11 cho 2100','u3','u4',ngay(1),'chua',{kpi:{card:'u:u4:2026-Q4',row:'s2'}}),
  T('w3','Gia hạn chứng chỉ SSL cổng nội bộ','u3','u5',ngay(0),'dang',{priority:'cao'}),
  T('w4','Kiểm tra bản sao lưu máy chủ tệp','u3','u5',ngay(-10),'xong',{doneAt:ngay(-11)}),
  T('w5','Nộp bảng điểm KPI tháng 11/2026','u2',null,ngay(3),'chua',{assigneeOrg:'XNTL',desc:'Chấm theo biểu mẫu ngành, có dẫn chứng.'}),
  T('w6','Nộp bảng điểm KPI tháng 11/2026','u2',null,ngay(3),'chua',{assigneeOrg:'NS',desc:'Chấm theo biểu mẫu ngành, có dẫn chứng.'}),
  T('w7','Nộp bảng điểm KPI tháng 11/2026','u2','u14',ngay(3),'dang',{assigneeOrg:null,desc:'Chấm theo biểu mẫu ngành, có dẫn chứng.'}),
  T('w8','Kế hoạch giao hàng tháng 12','u6','u7',ngay(5),'dang'),
  T('w9','Báo cáo thị trường tuần 49','u7','u8',ngay(-1),'chua',{repeat:'tuan',kpi:{card:'u:u8:2026-Q4',row:'h2'}}),
  T('w10','Đối chiếu công nợ khách hàng quý IV','u7','u16',ngay(7),'chua'),
  T('w11','Cập nhật giá bán đơn hàng mới vào SAP','u7','u8',ngay(-2),'duyet',{comments:[{u:'u8',t:'Đã nhập xong 12 đơn, nhờ chị duyệt.',at:luc(-1,'10:05')}]}),
  T('w12','Đề án Văn phòng số – trình phương án','u1','u3',ngay(10),'dang',{priority:'cao',kpi:{card:'o:CQ-CNTT:2026-Q4',row:'q3'}}),
  T('w13','Khảo sát Fastwork đang dùng','u3','u4',ngay(-4),'xong',{parent:'w12',doneAt:ngay(-4)}),
  T('w14','Bản mẫu bấm được để góp ý','u3','u4',ngay(4),'dang',{parent:'w12'}),
  T('w15','Hướng dẫn đơn vị đóng kỳ SAP tháng 10','u3','u4',ngay(-20),'xong',{doneAt:ngay(-22)}),
  T('w16','Tổng hợp vướng mắc nhập liệu SAP ngành đá','u3','u4',ngay(-15),'xong',{doneAt:ngay(-12)}),
  T('w17','Khoá sổ kho tháng 11','u9','u9',ngay(-2),'dang'),
  T('w18','Rà soát khấu hao TSCĐ tháng 11','u13','u14',ngay(-5),'chua',{priority:'cao'}),
  T('w19','Báo cáo tài chính hợp nhất 9 tháng','u1','u15',ngay(-30),'xong',{doneAt:ngay(-31)}),
  T('w20','Rà soát tiến độ đơn hàng tồn','u17','u6',ngay(2),'chua'),
  T('w21','Cập nhật tài liệu hướng dẫn MIGO','u3','u4',ngay(-8),'xong',{doneAt:ngay(-9)}),
  T('w22','Báo cáo thị trường tuần 49','u11','u12',ngay(-1),'xong',{repeat:'tuan',doneAt:ngay(-1)}),
  T('w23','Báo cáo thị trường tuần 48','u7','u8',ngay(-8),'xong',{repeat:'tuan',doneAt:ngay(-6)}),
  T('w24','Báo cáo thị trường tuần 48','u7','u16',ngay(-8),'xong',{repeat:'tuan',doneAt:ngay(-8)}),
  T('w25','Chốt sản lượng tinh chế tháng 11','u6','u10',ngay(-6),'xong',{doneAt:ngay(-6)}),
  T('w26','Kiểm kê kho đá thành phẩm cuối năm','u13','u19',ngay(20),'chua'),
  T('w31','Cập nhật danh sách khách hàng tiềm năng','u7','u8',ngay(-12),'xong',{doneAt:ngay(-13)}),
  T('w32','Gửi báo giá đơn hàng mẫu','u7','u8',ngay(-16),'xong',{doneAt:ngay(-16)}),
  /* Việc sinh từ chỉ đạo trong chat */
  T('w27','Gửi tiến độ khoá sổ kho tháng 11 trước 17h','u6','u9',ngay(0),'dang',{tuChat:'m6',nhan:luc(0,'08:40')}),
  T('w28','Báo cáo nguyên nhân chậm đóng kỳ T11','u1','u6',ngay(-1),'chua',{tuChat:'m11',assigneeOrg:null}),
  T('w29','Báo cáo nguyên nhân chậm đóng kỳ T11','u1','u13',ngay(-1),'dang',{tuChat:'m11',nhan:luc(-2,'15:10')}),
  T('w30','Báo cáo nguyên nhân chậm đóng kỳ T11','u1','u11',ngay(-1),'xong',{tuChat:'m11',nhan:luc(-2,'14:30'),doneAt:ngay(-1)}),
];

/* Chat: kênh đơn vị = 'k:<mã đơn vị>' (tự có theo sơ đồ tổ chức); chat riêng = 'r:<u>:<u>' */
const M = (id,ch,u,t,at,x={}) => Object.assign({id,ch,u,t,at,reply:null,pin:false,chidao:null,seen:[]},x);
const msgs = [
  M('m22','n:g1','u17','Trịnh Bá Lộc đã tạo nhóm “Đóng kỳ T12 – Ngành Gỗ” với 7 người',luc(-2,'08:00'),{he:true}),
  M('m23','n:g1','u17','Lập nhóm để chốt lịch đóng kỳ T12 giữa các đơn vị Ngành Gỗ với P.TCKT và P.CNTT.',luc(-2,'08:01'),{seen:['u6','u11','u1']}),
  M('m24','n:g1','u3','SAP sẽ khoá kỳ 12 lúc 17h ngày 31/12, các đơn vị chốt chứng từ trước 30/12.',luc(-1,'10:00'),{seen:['u17','u1']}),
  M('m25','n:g1','u17','@Hồ Văn Nam @Phan Hữu Tín xác nhận lịch giúp anh.',luc(0,'09:00'),{tag:['u6','u11']}),
  M('m26','n:g2','u2','Phạm Thu Hà đã tạo nhóm “Triển khai KPI 2027” với 8 người',luc(-3,'14:00'),{he:true}),
  M('m27','n:g2','u2','Ban KPI gửi lịch đăng ký thẻ KPI 2027, các đơn vị hoàn thành trước 20/12.',luc(-1,'15:00'),{seen:['u1'],files:[{ten:'LichDangKy_KPI_2027.xlsx',co:42000,loai:'',url:null}]}),
  M('m1','k:XNTL','u6','Chào cả nhà, tuần này ưu tiên chốt số liệu tháng 11 trước thứ Sáu.',luc(-2,'07:45'),{pin:true,seen:['u7','u9','u10']}),
  M('m2','k:XNTL','u7','Phòng KD đã gửi kế hoạch giao hàng tháng 12 lên mục Giao việc.',luc(-2,'08:10'),{seen:['u6','u9']}),
  M('m3','k:XNTL','u10','PX Tinh chế còn 3 lệnh chưa nhập kho, chiều nay xong ạ.',luc(-1,'09:30'),{seen:['u6']}),
  M('m4','k:XNTL','u6','@Đỗ Văn Lực xong thì báo lại nhé.',luc(-1,'09:41'),{reply:'m3',seen:['u10'],tag:['u10']}),
  M('m5','k:XNTL','u10','Đã nhập kho đủ 3 lệnh.',luc(-1,'15:02'),{reply:'m3',seen:['u6']}),
  M('m6','k:XNTL','u6','Kế toán gửi tiến độ khoá sổ kho tháng 11 trước 17h hôm nay.',luc(0,'08:30'),{chidao:{tasks:['w27'],canNhan:true},seen:['u9','u7']}),
  M('m7','k:XNTL-KT','u9','Em đang đối chiếu 152 với SAP, lệch 2 chứng từ nhập ván.',luc(0,'09:15'),{seen:['u6']}),
  M('m8','k:CQ-CNTT','u3','Mọi người xem bản mẫu Văn phòng số và góp ý trước thứ Tư.',luc(-1,'08:00'),{pin:true,seen:['u4','u5']}),
  M('m9','k:CQ-CNTT','u4','Em đã đưa phần rã KPI vào bản mẫu, anh xem giúp.',luc(0,'10:20'),{seen:['u3']}),
  M('m10','k:CQ-CNTT','u5','Chứng chỉ SSL hết hạn 06/12, em gia hạn trong hôm nay.',luc(0,'08:50'),{seen:[]}),
  M('m11','k:PT','u1','Các đơn vị chưa đóng kỳ T11 báo cáo nguyên nhân và ngày dự kiến đóng kỳ.',luc(-2,'14:00'),{chidao:{tasks:['w28','w29','w30'],canNhan:true,nhieuNoi:true},pin:true,seen:['u6','u11','u13','u17','u18']}),
  M('m12','k:PT','u17','Ngành Gỗ đã nhắc các đơn vị, chiều mai em tổng hợp.',luc(-2,'14:25'),{reply:'m11',seen:['u1']}),
  M('m13','k:DBD','u13','Phòng Kế toán rà lại khấu hao TSCĐ, có vướng thì nhắn ngay trong kênh.',luc(-3,'08:00'),{seen:['u14','u19']}),
  M('m14','k:DBD-KT','u14','Đã phát hiện 1 tài sản tách 3 mã con lệch kỳ, đang xử lý.',luc(-1,'11:00'),{seen:['u13']}),
  M('m15','k:NS','u11','Tuần sau làm việc với khách hàng mới, phòng KD chuẩn bị hồ sơ năng lực.',luc(-1,'16:00'),{seen:['u12']}),
  M('m16','r:u1:u3','u1','Đề án Văn phòng số trình anh trước ngày 15 nhé.',luc(-3,'17:30'),{seen:['u3']}),
  M('m17','r:u1:u3','u3','Dạ, em đang làm bản mẫu, sẽ gửi anh xem trước.',luc(-3,'17:42'),{seen:['u1']}),
  M('m19','k:XNTL-KT','u9','Gửi anh bảng đối chiếu TK 152 tháng 11.',luc(0,'09:20'),{seen:[],files:[{ten:'DoiChieu_TK152_T11-2026.xlsx',co:84213,loai:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',url:null}]}),
  M('m20','k:XNTL','u6','@Cao Thị Yến kiểm tra lại 2 chứng từ nhập ván, chiều báo anh.',luc(0,'09:40'),{seen:[],tag:['u9']}),
  M('m21','k:CQ-CNTT','u4','Em gửi hướng dẫn đóng kỳ để anh duyệt trước khi phát hành.',luc(0,'10:45'),{seen:[],files:[{ten:'HuongDan_DongKy_SAP_T11.pdf',co:1250000,loai:'application/pdf',url:null}]}),
  M('m18','k:XNTL-KD','u7','Báo cáo thị trường tuần 49 hạn hôm qua, Tùng gửi gấp nhé.',luc(0,'08:05'),{seen:['u16']}),
];

const lich = [
  {ngay:'2026-12-25', ten:'Hạn đăng ký KPI Quý I/2027', ai:'Mọi người'},
  {ngay:'2027-01-03', ten:'Hạn tự đánh giá KPI Quý IV/2026', ai:'Cá nhân / đơn vị'},
  {ngay:'2027-01-07', ten:'Chủ dữ liệu xác nhận số liệu Quý IV', ai:'Chủ dữ liệu'},
  {ngay:'2027-01-08', ten:'Quản lý đánh giá Quý IV', ai:'Quản lý trực tiếp'},
  {ngay:'2027-01-09', ten:'Ban kiểm soát KPI rà soát', ai:'Ban KPI'},
  {ngay:'2027-01-11', ten:'Ban TGĐ phê duyệt KPI Quý IV', ai:'Ban TGĐ'},
  {ngay:'2027-01-15', ten:'Hoàn thành thẻ KPI Công ty 2027', ai:'Ban KPI'},
  {ngay:'2027-01-31', ten:'HĐQT phê duyệt KPI Công ty 2027', ai:'HĐQT'},
  {ngay:'2027-02-15', ten:'Rã KPI xuống công ty con / đơn vị', ai:'TGĐ / Ban KPI'},
];

const thamso = {
  cap:120, wMin:5, wMax:30,
  quy:{tp:{kpiPhong:90,hanhVi:10}, nv:{mucTieu:90,hanhVi:10}},
  nam:{tp:{kpiCtyPhong:90,vanHoa:10}, nv:{kpiCtyPhong:20,caNhan:70,vanHoa:10}},
  xlQuy:[{tu:100,ten:'Xuất sắc'},{tu:90,ten:'Tốt'},{tu:80,ten:'Hoàn thành'},{tu:0,ten:'Chưa hoàn thành'}],
  xlNam:[{tu:90,ten:'Xuất sắc'},{tu:80,ten:'Tốt'},{tu:70,ten:'Hoàn thành'},{tu:0,ten:'Chưa hoàn thành'}],
  hanBuoc:{tudanhgia:'2027-01-03',xacnhan:'2027-01-07',qldanhgia:'2027-01-08',raSoat:'2027-01-09',pheduyet:'2027-01-11'},
};

/* Công văn. kind: noibo (Tổng công ty ↔ đơn vị) | den (bên ngoài gửi đến) | di (gửi ra ngoài).
   noibo: xl[đơn vị nhận] = {buoc: chuadoc|dadoc|dangxl|choduyet|daphanhoi, doc, butPhe, giao, han, task, phanHoi, lich} */
const ngayVN = s => { const [y,m,d]=s.split('-'); return `${d}/${m}/${y}`; };
const tep=(ten,co)=>({ten,co,loai:ten.endsWith('.pdf')?'application/pdf':'',url:null});
const L=(u,t,off,hm)=>({u,t,at:luc(off,hm)});
tasks.push(
  T('w40','Phản hồi CV 531/PT-CNTT: đăng ký nhu cầu đào tạo SAP quý I/2027','u6','u7',ngay(-1),'dang',{cv:'cv3',nhan:luc(-2,'09:10'),priority:'tb'}),
  T('w41','Phản hồi CV 530/TB-PT: báo cáo tồn kho và lịch đóng kỳ tháng 12','u6','u9',ngay(1),'duyet',{cv:'cv1',nhan:luc(-2,'08:40'),priority:'cao'}),
  T('w42','Xử lý CV đến 88/VCB-QN: cung cấp BCTC quý III/2026 cho ngân hàng','u1','u15',ngay(4),'dang',{cv:'cv7',nhan:luc(-1,'14:00'),priority:'cao'})
);
const cv = [
  {id:'cv1', kind:'noibo', status:'phathanh', so:'530/TB-PT', loai:'TB', ngay:ngay(-3), khan:'khan', tuOrg:'CQ-TCKT', nguoiSoan:'u15', nguoiKy:'u1',
   trich:'Thông báo lịch đóng kỳ kế toán tháng 12/2026 và yêu cầu báo cáo tồn kho cuối năm', nhan:['XNTL','NS','DBD'], canPH:true, hanPH:ngay(2), chuTri:'u15',
   files:[tep('530_TB-PT_LichDongKy_T12.pdf',412000)],
   xl:{ XNTL:{buoc:'choduyet', doc:{u:'u6',at:luc(-3,'08:30')}, butPhe:{u:'u6',y:'Chị Yến làm báo cáo tồn kho, trình tôi trước thứ Hai.',at:luc(-3,'08:35')}, giao:['u9'], han:ngay(1), task:'w41',
            phanHoi:{noi:'Xí nghiệp Thắng Lợi báo cáo: tồn kho 152 đến 30/11 là 18,4 tỷ; dự kiến khoá sổ kho ngày 28/12, đóng kỳ FI ngày 31/12.', files:[tep('XNTL_BaoCaoTonKho_T11.xlsx',96000)], u:'u9', at:luc(-1,'16:10'), duyet:null}},
        NS:{buoc:'daphanhoi', doc:{u:'u11',at:luc(-3,'09:00')}, giao:['u11'], han:ngay(2),
            phanHoi:{noi:'Công ty Nhôm sắt đã rà tồn kho, gửi kèm bảng chi tiết. Dự kiến đóng kỳ ngày 30/12.', files:[tep('NS_TonKho_T11.xlsx',54000)], u:'u11', at:luc(-1,'10:20'), duyet:{u:'u11',at:luc(-1,'10:20')}}},
        DBD:{buoc:'chuadoc'} },
   log:[L('u15','Soạn dự thảo',-4,'15:00'),L('u15','Trình ký',-4,'15:05'),L('u1','Ký & phát hành số 530/TB-PT',-3,'08:00')]},
  {id:'cv2', kind:'noibo', status:'phathanh', so:'118/QĐ-PT', loai:'QĐ', ngay:ngay(-6), khan:'thuong', tuOrg:'CQ-KH', nguoiSoan:'u2', nguoiKy:'u1',
   trich:'Quyết định ban hành Quy chế đánh giá hiệu quả công việc theo KPI năm 2027', nhan:['XNTL','NS','DBD','CQ-CNTT','CQ-TCKT'], canPH:false, chuTri:'u2',
   files:[tep('118_QD-PT_QuyCheKPI_2027.pdf',1830000)],
   xl:{ XNTL:{buoc:'dadoc',doc:{u:'u6',at:luc(-6,'10:00')}}, NS:{buoc:'dadoc',doc:{u:'u11',at:luc(-5,'08:15')}}, DBD:{buoc:'chuadoc'}, 'CQ-CNTT':{buoc:'chuadoc'}, 'CQ-TCKT':{buoc:'dadoc',doc:{u:'u15',at:luc(-6,'14:00')}} },
   log:[L('u2','Soạn dự thảo',-7,'09:00'),L('u2','Trình ký',-7,'09:10'),L('u1','Ký & phát hành số 118/QĐ-PT',-6,'08:00')]},
  {id:'cv3', kind:'noibo', status:'phathanh', so:'531/PT-CNTT', loai:'CV', ngay:ngay(-4), khan:'thuong', tuOrg:'CQ-CNTT', nguoiSoan:'u3', nguoiKy:'u1',
   trich:'V/v đăng ký nhu cầu đào tạo SAP quý I/2027', nhan:['XNTL','NS','DBD'], canPH:true, hanPH:ngay(-1), chuTri:'u3',
   files:[tep('531_PT-CNTT_DaoTaoSAP.pdf',220000),tep('MauDangKy_DaoTao.xlsx',31000)],
   xl:{ XNTL:{buoc:'dangxl', doc:{u:'u6',at:luc(-4,'09:00')}, butPhe:{u:'u6',y:'Chị Trâm tổng hợp nhu cầu các phòng.',at:luc(-4,'09:05')}, giao:['u7'], han:ngay(-1), task:'w40'},
        NS:{buoc:'daphanhoi', doc:{u:'u11',at:luc(-4,'10:00')}, giao:['u12'], han:ngay(-2), phanHoi:{noi:'Đăng ký 4 người học phân hệ bán hàng (SD).', files:[tep('NS_DangKyDaoTao.xlsx',18000)], u:'u12', at:luc(-2,'15:00'), duyet:{u:'u11',at:luc(-2,'16:30')}}},
        DBD:{buoc:'dadoc', doc:{u:'u13',at:luc(-3,'08:00')}} },
   log:[L('u3','Soạn dự thảo',-5,'10:00'),L('u3','Trình ký',-5,'10:20'),L('u1','Ký & phát hành số 531/PT-CNTT',-4,'08:30')]},
  {id:'cv4', kind:'noibo', status:'trinh', so:'', loai:'KH', ngay:null, khan:'thuong', tuOrg:'CQ-TCKT', nguoiSoan:'u15', nguoiKy:'u1',
   trich:'Kế hoạch kiểm kê tài sản, hàng tồn kho cuối năm 2026', nhan:['XNTL','NS','DBD'], canPH:true, hanPH:ngay(12), chuTri:'u15',
   files:[tep('DuThao_KH_KiemKe_2026.docx',64000)], xl:{}, log:[L('u15','Soạn dự thảo',-1,'09:00'),L('u15','Trình ký',-1,'09:30')]},
  {id:'cv5', kind:'noibo', status:'nhap', so:'', loai:'CV', ngay:null, khan:'thuong', tuOrg:'CQ-CNTT', nguoiSoan:'u3', nguoiKy:'u1',
   trich:'V/v rà soát phân quyền người dùng SAP trước khi đóng năm', nhan:['XNTL','NS'], canPH:true, hanPH:ngay(7), chuTri:'u3', files:[], xl:{}, log:[L('u3','Soạn dự thảo',0,'08:00')]},
  {id:'cv6', kind:'den', status:'trinh', soDen:412, ngayDen:ngay(0), noiGui:'Sở Tài nguyên và Môi trường tỉnh Bình Định', soGoc:'2145/STNMT-MT', ngayGoc:ngay(-4), khan:'thuong',
   trich:'V/v báo cáo công tác bảo vệ môi trường năm 2026', hanTL:ngay(10), lanhDao:'u1', nguoiSoan:'u20', files:[tep('CV_den_2145_STNMT.pdf',356000)], log:[L('u20','Vào sổ đến số 412, trình Tổng Giám đốc',0,'08:10')]},
  {id:'cv7', kind:'den', status:'dagiao', soDen:409, ngayDen:ngay(-2), noiGui:'Ngân hàng TMCP Ngoại thương – CN Quy Nhơn', soGoc:'88/VCB-QN', ngayGoc:ngay(-3), khan:'khan',
   trich:'V/v cung cấp báo cáo tài chính quý III/2026 để xét hạn mức tín dụng', hanTL:ngay(5), lanhDao:'u1', nguoiSoan:'u20',
   butPhe:{u:'u1',y:'Giao P.TCKT chuẩn bị hồ sơ, trình tôi ký công văn trả lời trước hạn.',at:luc(-1,'14:00')}, chuTri:'u15', han:ngay(4), task:'w42',
   files:[tep('CV_den_88_VCB.pdf',190000)], log:[L('u20','Vào sổ đến số 409, trình Tổng Giám đốc',-2,'08:30'),L('u1','Bút phê, giao Tạ Quốc Việt chủ trì',-1,'14:00')]},
  {id:'cv8', kind:'den', status:'xong', soDen:401, ngayDen:ngay(-9), noiGui:'Cục Thuế tỉnh Bình Định', soGoc:'5512/CT-KTr', ngayGoc:ngay(-10), khan:'thuong',
   trich:'Thông báo lịch kiểm tra quyết toán thuế năm 2025', lanhDao:'u1', nguoiSoan:'u20', butPhe:{u:'u1',y:'P.TCKT chuẩn bị hồ sơ.',at:luc(-9,'10:00')}, chuTri:'u15', han:ngay(-3),
   ketQua:{noi:'Đã chuẩn bị đủ hồ sơ, đoàn kiểm tra làm việc xong ngày '+ngayVN(ngay(-4))+'.',u:'u15',at:luc(-4,'17:00')},
   files:[tep('CV_den_5512_CucThue.pdf',240000)], log:[L('u20','Vào sổ đến số 401',-9,'08:00'),L('u1','Bút phê, giao Tạ Quốc Việt chủ trì',-9,'10:00'),L('u15','Báo đã xử lý xong',-4,'17:00')]},
  {id:'cv9', kind:'di', status:'phathanh', so:'528/PT-TCKT', loai:'CV', ngay:ngay(-5), khan:'thuong', tuOrg:'CQ-TCKT', nguoiSoan:'u15', nguoiKy:'u1',
   trich:'V/v xác nhận số dư công nợ đến ngày 30/11/2026', noiNhan:'Công ty TNHH Lâm sản Minh Phát (tên giả)', guiLuc:luc(-5,'15:00'), guiCach:'Email + bưu điện',
   files:[tep('528_PT-TCKT_XacNhanCongNo.pdf',150000)], log:[L('u15','Soạn dự thảo',-6,'10:00'),L('u1','Ký & phát hành số 528/PT-TCKT',-5,'09:00'),L('u20','Đã gửi (Email + bưu điện)',-5,'15:00')]},
  {id:'cv10', kind:'di', status:'phathanh', so:'533/PT-KH', loai:'CV', ngay:ngay(0), khan:'thuong', tuOrg:'CQ-KH', nguoiSoan:'u2', nguoiKy:'u1',
   trich:'V/v đăng ký tham gia Hội chợ đồ gỗ xuất khẩu năm 2027', noiNhan:'Hiệp hội Gỗ và Lâm sản (tên giả)', guiLuc:null,
   files:[tep('533_PT-KH_HoiCho.pdf',98000)], log:[L('u2','Soạn dự thảo',-1,'14:00'),L('u1','Ký & phát hành số 533/PT-KH',0,'07:40')]},
];

/* Văn bản lưu trữ (nhiều năm / tháng, có hiệu lực) – thêm vào dữ liệu mẫu, kể cả máy đã có dữ liệu cũ */
window.CV_LUU_TRU = () => { const dd=['XNTL','NS','DBD']; const doc=(ngay)=>Object.fromEntries(dd.map(o=>[o,{buoc:'dadoc',doc:{u:o==='XNTL'?'u6':o==='NS'?'u11':'u13',at:ngay+'T09:00:00.000Z'}}]));
  const lg=(u,t,d)=>({u,t,at:d+'T08:00:00.000Z'});
  const nb=(id,so,loai,ngay,tuOrg,soan,trich,hl,them={})=>Object.assign({id,kind:'noibo',status:'phathanh',so,loai,ngay,khan:'thuong',tuOrg,nguoiSoan:soan,nguoiKy:'u1',trich,nhan:dd.slice(),canPH:false,chuTri:soan,
    files:[tep(so.replace(/\//g,'_')+'.pdf',300000)],xl:doc(ngay),hieuLuc:hl,log:[lg(soan,'Soạn dự thảo',ngay),lg('u1','Ký & phát hành số '+so,ngay)]},them);
  return [
  nb('cvl1','12/QĐ-PT','QĐ','2025-01-15','CQ-TCKT','u15','Quyết định ban hành Quy chế chi tiêu nội bộ năm 2025',{tu:'2025-02-01',den:null,bai:null},{thayBoi:'cvl2'}),
  nb('cvl2','08/QĐ-PT','QĐ','2026-01-10','CQ-TCKT','u15','Quyết định ban hành Quy chế chi tiêu nội bộ năm 2026 (thay thế QĐ 12/QĐ-PT)',{tu:'2026-01-15',den:null,bai:null},{thayThe:['cvl1']}),
  nb('cvl3','45/TB-PT','TB','2026-01-20','CQ-TCKT','u15','Thông báo lịch nghỉ Tết Nguyên đán Bính Ngọ 2026',{tu:'2026-02-14',den:'2026-02-22',bai:null}),
  nb('cvl4','66/QĐ-PT','QĐ','2026-03-02','CQ-KH','u2','Quyết định ban hành định mức tiêu hao gỗ nguyên liệu năm 2026',{tu:'2026-03-02',den:ngay(20),bai:null}),
  nb('cvl5','210/KH-PT','KH','2026-06-05','CQ-TCKT','u15','Kế hoạch kiểm kê tài sản, hàng tồn kho giữa năm 2026',{tu:'2026-06-10',den:'2026-07-15',bai:null}),
  nb('cvl6','305/QĐ-PT','QĐ','2025-08-18','CQ-CNTT','u3','Quyết định ban hành Quy định sử dụng hệ thống SAP',{tu:'2025-09-01',den:null,bai:{u:'u1',at:'2026-10-01T08:00:00.000Z',ly:'Thay bằng quy trình mới trên Văn phòng số'}}),
  nb('cvl7','388/PT-CNTT','CV','2026-09-14','CQ-CNTT','u3','V/v cập nhật thông tin nhân sự trên hệ thống SAP',null),
  {id:'cvl8',kind:'den',status:'xong',soDen:120,ngayDen:'2025-03-12',noiGui:'Sở Tài chính tỉnh Bình Định',soGoc:'560/STC-QLG',ngayGoc:'2025-03-08',khan:'thuong',
   trich:'Thông báo bảng giá tính lệ phí trước bạ năm 2025',lanhDao:'u1',nguoiSoan:'u20',chuTri:'u15',files:[tep('CV_den_560_STC.pdf',210000)],hieuLuc:{tu:'2025-03-08',den:'2025-12-31',bai:null},
   ketQua:{noi:'Đã phổ biến cho P.TCKT áp dụng.',u:'u15',at:'2025-03-15T08:00:00.000Z'},log:[lg('u20','Vào sổ đến số 120','2025-03-12')]},
  {id:'cvl9',kind:'den',status:'xong',soDen:15,ngayDen:'2026-01-08',noiGui:'UBND tỉnh Bình Định',soGoc:'03/2026/QĐ-UBND',ngayGoc:'2026-01-05',khan:'thuong',
   trich:'Quyết định ban hành bảng giá đất giai đoạn 2026–2030 trên địa bàn tỉnh',lanhDao:'u1',nguoiSoan:'u20',chuTri:'u15',files:[tep('QD_03_2026_UBND.pdf',880000)],hieuLuc:{tu:'2026-01-15',den:'2030-12-31',bai:null},
   ketQua:{noi:'Đã lưu hồ sơ, áp dụng khi lập kế hoạch thuê đất.',u:'u15',at:'2026-01-12T08:00:00.000Z'},log:[lg('u20','Vào sổ đến số 15','2026-01-08')]},
  {id:'cvl10',kind:'di',status:'phathanh',so:'402/PT-TCKT',loai:'CV',ngay:'2025-09-22',khan:'thuong',tuOrg:'CQ-TCKT',nguoiSoan:'u15',nguoiKy:'u1',
   trich:'V/v đề nghị gia hạn hạn mức tín dụng năm 2025',noiNhan:'Ngân hàng TMCP Ngoại thương – CN Quy Nhơn',guiLuc:'2025-09-22T15:00:00.000Z',guiCach:'Email',files:[tep('402_PT-TCKT.pdf',120000)],log:[lg('u1','Ký & phát hành số 402/PT-TCKT','2025-09-22')]},
  ]; };
/* Bảng tin nội bộ – tin mẫu */
/* ảnh minh hoạ (SVG) cho tin mẫu – bản thật là ảnh chụp người đăng tải lên */
const anhMau=(ten,bieu,dong,nen)=>({ten,co:0,loai:'image/svg+xml',url:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><rect width="800" height="520" fill="${nen}"/><text x="400" y="250" font-size="170" text-anchor="middle">${bieu}</text><text x="400" y="380" font-size="44" font-family="Arial" font-weight="700" fill="#111" text-anchor="middle">${dong}</text></svg>`)});
window.TIN_MAU = () => [
  {id:'tin1',u:'u1',tu:'PT',at:luc(-1,'08:00'),loai:'tb',pham:'PT',ghim:true,tieuDe:'Lịch nghỉ Tết Dương lịch 2027',
   noi:'Toàn Công ty nghỉ Tết Dương lịch từ thứ Năm 01/01/2027 đến hết Chủ nhật 04/01/2027.\nCác đơn vị sản xuất bố trí trực bảo vệ, phòng cháy chữa cháy; báo lịch trực về Văn phòng Công ty trước ngày 26/12/2026.\nChúc toàn thể CBCNV và gia đình năm mới an khang, thịnh vượng!',
   anh:[],files:[tep('TB_NghiTetDuongLich_2027.pdf',180000)],thich:['u2','u3','u6','u11','u13','u15'],bl:[{u:'u6',t:'XN Thắng Lợi đã nhận, sẽ gửi lịch trực trước 26/12.',at:luc(-1,'09:10')},{u:'u13',t:'Nhà máy Đá đã nhận ạ.',at:luc(-1,'10:02')}],xem:['u1','u2','u3','u6','u11','u13','u15','u17']},
  {id:'tin2',u:'u3',tu:'PT',at:luc(-2,'15:30'),loai:'hd',pham:'PT',ghim:false,tieuDe:'Ra mắt bản thử Văn phòng số – mời mọi người góp ý',
   noi:'Phòng CNTT mời anh chị dùng thử Văn phòng số: chat công việc, giao việc, công văn, KPI và bảng tin nội bộ ngay trên điện thoại.\nGóp ý gửi trong kênh Phòng CNTT hoặc bình luận ngay dưới tin này. Cảm ơn mọi người!',
   anh:[anhMau('van-phong-so.svg','📱','Văn phòng số – bản thử','#e3f2f9')],files:[],thich:['u1','u2','u7','u9'],bl:[{u:'u7',t:'Giao diện trên điện thoại dễ dùng, mong sớm chạy chính thức.',at:luc(-2,'16:05')},{u:'u9',t:'Thêm phần nhắc hạn công văn nữa thì hay.',at:luc(-1,'08:20')},{u:'u3',t:'Đã ghi nhận, cảm ơn chị Yến!',at:luc(-1,'08:45')}],xem:['u1','u2','u3','u7','u9']},
  {id:'tin3',u:'u7',tu:'XNTL',at:luc(-3,'10:00'),loai:'cm',pham:['XNTL'],ghim:false,tieuDe:'Chúc mừng XN Thắng Lợi vượt kế hoạch xuất khẩu tháng 11',
   noi:'Tháng 11/2026 Xí nghiệp xuất 186 container, đạt 112% kế hoạch. Cảm ơn toàn thể anh chị em các phân xưởng và phòng ban đã nỗ lực!',
   anh:[anhMau('xuat-khau-t11.svg','🚢','186 container – 112% kế hoạch','#e3f2f9'),anhMau('tap-the-xntl.svg','🎉','Cảm ơn toàn thể anh chị em!','#e6f4ea')],files:[],thich:['u6','u8','u9'],bl:[{u:'u6',t:'Cảm ơn anh em, tháng 12 giữ vững phong độ nhé!',at:luc(-3,'11:00')}],xem:['u6','u7','u8','u9']},
  {id:'tin4',u:'u1',tu:'PT',at:luc(-4,'09:00'),loai:'td',pham:['CQ-CNTT','XNTL','DBD'],ghim:false,tieuDe:'Tuyển dụng nội bộ: 02 chuyên viên hỗ trợ SAP',
   noi:'Phòng CNTT cần 02 chuyên viên hỗ trợ người dùng SAP (ưu tiên đã dùng phân hệ kho, sản xuất). Anh chị quan tâm đăng ký với trưởng đơn vị trước 15/12/2026.',
   anh:[],files:[tep('MoTaCongViec_ChuyenVienSAP.docx',42000)],thich:[],bl:[],xem:['u1']},
  {id:'tin5',u:'u14',tu:'DBD',at:luc(-5,'14:00'),loai:'hd',pham:['DBD'],ghim:false,tieuDe:'Hội thao công nhân Nhà máy Đá Bình Định 2026',
   noi:'Hội thao gồm kéo co, bóng đá mini, chạy tiếp sức – tổ chức sáng Chủ nhật 13/12/2026 tại sân nhà máy. Các tổ đăng ký với Phòng Kế toán trước 10/12.',
   anh:[anhMau('keo-co.svg','🪢','Kéo co','#e3f2f9'),anhMau('bong-da.svg','⚽','Bóng đá mini','#e6f4ea'),anhMau('chay-tiep-suc.svg','🏃','Chạy tiếp sức','#f1f3f5')],files:[],thich:['u13'],bl:[],xem:['u13','u14']},
];
/* Kho lưu trữ chat – tệp, ảnh, liên kết mẫu đã gửi trong kênh XN Thắng Lợi (tin cũ, đã xem) */
window.KHO_MAU = () => { const all=users.map(u=>u.id); const X=(id,u,t,at,files)=>M(id,'k:XNTL',u,t,at,{seen:all,files:files||[]});
  const f=(ten,co,loai)=>({ten,co,loai:loai||(ten.endsWith('.pdf')?'application/pdf':''),url:null});
  return [
  X('mk1','u8','Biên bản giao ban tuần 48 em gửi mọi người.',luc(-5,'16:20'),[f('Bien_ban_giao_ban_Tuan_48.docx',420000)]),
  X('mk2','u9','Bảng đối chiếu TK 152 tháng 11 bản chốt.',luc(-4,'10:05'),[f('Bang_doi_chieu_TK_152_Thang_11.xlsx',850000)]),
  X('mk3','u10','Ảnh kho thành phẩm sau khi sắp xếp lại.',luc(-3,'14:40'),[anhMau('kho-thanh-pham-1.svg','📦','Kho thành phẩm – dãy A','#e3f2f9'),anhMau('kho-thanh-pham-2.svg','🪵','Kho phôi – dãy C','#e6f4ea')]),
  X('mk4','u7','Kế hoạch giao hàng tháng 12, chi tiết từng container: https://phutai.com.vn/vi',luc(-2,'08:00'),[f('Ke_hoach_giao_hang_T12_XN_Thang_Loi.pdf',1800000)]),
  X('mk5','u6','Chỉ đạo làm việc khẩn sáng nay, anh chị đọc kỹ.',luc(-2,'07:10'),[f('Chi_dao_lam_viec_khan_021226.pdf',1200000)]),
  X('mk6','u9','Mẫu biểu kiểm kê cuối năm của Công ty: https://phutai.com.vn/vi/quan-he-co-dong',luc(-1,'11:30')),
  ]; };
/* Lịch của tôi – lịch mẫu (giờ tính theo lúc mở app để có 1 lịch sắp tới được nhắc ngay) */
window.LICH_MAU = () => { const hn=ngay(0), mai=ngay(1); const t=new Date(Date.now()+20*60000); t.setMinutes(Math.ceil(t.getMinutes()/5)*5,0,0);
  const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); const t2=new Date(t.getTime()+3600000);
  const ngT=new Date(t.getTime()-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,10);
  const L=(id,u,ten,ngay,gio,den,o)=>Object.assign({id,u,ten,ngay,caNgay:!gio,gio:gio||'',den:den||'',noi:'',ghiChu:'',nhac:15,lap:'',quanTrong:false,moi:[],xong:[],daBao:[]},o||{});
  return [
  L('lh1','u1','Giao ban Ban Tổng giám đốc',hn,'07:30','08:30',{noi:'Phòng họp tầng 3',lap:'tuan',moi:['u2','u17','u18'],ghiChu:'Các Phó TGĐ báo cáo nhanh tình hình ngành trong tuần.'}),
  L('lh2','u1','Họp chuẩn bị kế hoạch SXKD 2027',ngT,hm(t),hm(t2),{noi:'Phòng họp lớn',nhac:30,quanTrong:true,moi:['u2','u3','u15'],ghiChu:'P.TCKT gửi trước dự thảo ước thực hiện 2026; Ban KPI mang bộ chỉ tiêu 2027.'}),
  L('lh3','u1','Gọi điện đối tác – đơn hàng gỗ Quý I/2027',hn,'16:30','',{ghiChu:'Chốt số container tháng 1 và giá mới.'}),
  L('lh4','u1','Ký hồ sơ thanh toán cuối tháng',hn,'','',{nhac:null}),
  L('lh5','u1','Làm việc tại Nhà máy Đá Bình Định',mai,'08:00','11:00',{noi:'NM Đá Bình Định',nhac:1440,moi:['u13','u18'],ghiChu:'Xem dây chuyền mới và kế hoạch hội thao 13/12.'}),
  L('lh6','u1','Tiếp đoàn kiểm toán năm 2026',ngay(3),'09:00','11:30',{noi:'Phòng khách tầng 2',nhac:60,moi:['u15']}),
  L('lh7','u3','Kiểm tra sao lưu SAP và máy chủ',hn,'10:00','10:30',{nhac:5,lap:'ngayLV',noi:'Phòng máy chủ'}),
  L('lh8','u7','Họp khách hàng Úc – bàn ghế ngoài trời',mai,'14:00','15:30',{noi:'Văn phòng XN Thắng Lợi',nhac:60,moi:['u8','u6'],loai:'hop',hinhThuc:'on',link:'https://teams.microsoft.com/l/meetup-join/vps-mau-khach-uc'}),
  L('lh9','u9','Nộp tờ khai thuế GTGT tháng 11',ngay(2),'','',{nhac:2880,quanTrong:true}),
  ]; };
/* thông báo cũ ĐÃ ĐỌC – để xem tab Lịch sử trong hộp thông báo (thêm 1 lần bằng cờ S.tbV, không đụng thông báo đang có) */
window.TB_MAU = () => { const T=(id,u,loai,t,di,off,hm)=>({id,u,loai,t,di,at:luc(off,hm),doc:true,bao:true});
  return [
  T('tbh1','u1','chat','Phạm Thu Hà nhắc bạn trong nhóm “Triển khai KPI 2027”',{k:'chat',ch:'n:g2'},-1,'15:20'),
  T('tbh2','u1','viec','Hồ Văn Nam báo xong việc: Báo cáo nguyên nhân chậm đóng kỳ T11',{k:'viec',id:'w28'},-2,'17:05'),
  T('tbh3','u1','tin','Bảng tin: Ban KPI đăng “Lịch chấm điểm KPI Quý IV/2026”',{k:'tin',id:'tin1'},-2,'10:40'),
  T('tbh4','u1','cv','Văn thư đã phát hành 118/QĐ-PT: Quyết định ban hành quy chế KPI 2027',{k:'cv',id:'cv2'},-3,'16:30'),
  T('tbh5','u1','chat','Võ Đức Thành gửi tin riêng: “Dạ, em đang làm bản mẫu, sẽ gửi anh xem trước.”',{k:'chat',ch:'r:u1:u3'},-3,'17:42'),
  T('tbh6','u1','lich','⏰ Giao ban Ban Tổng giám đốc · 07:30 · Phòng họp tầng 3',{k:'lich',ngay:luc(-4,'07:00').slice(0,10)},-4,'07:15'),
  T('tbh7','u1','viec','Mai Ngọc Trâm xin gia hạn: Phản hồi CV 531/PT-CNTT – đăng ký đào tạo SAP',{k:'viec',id:'w40'},-5,'14:10'),
  T('tbh8','u1','cv','Công văn đến số 401 – Cục Thuế tỉnh Bình Định đã xử lý xong',{k:'cv',id:'cv8'},-6,'09:00'),
  T('tbh9','u1','cv','Công văn mới 531/PT-CNTT: đăng ký đào tạo SAP cho kế toán đơn vị',{k:'cv',id:'cv3'},-8,'08:20'),
  T('tbh10','u1','chat','3 tin mới trong nhóm “Đóng kỳ T12 – Ngành Gỗ”',{k:'chat',ch:'n:g1'},-9,'11:00'),
  T('tbh11','u3','chat','Lê Quang Huy nhắn: Đề án Văn phòng số trình anh trước ngày 15',{k:'chat',ch:'r:u1:u3'},-3,'17:31'),
  T('tbh12','u3','cv','Công văn mới 531/PT-CNTT: đăng ký đào tạo SAP cho kế toán đơn vị',{k:'cv',id:'cv3'},-4,'08:00'),
  T('tbh13','u6','cv','Công văn mới 530/TB-PT (Khẩn): Thông báo lịch đóng kỳ kế toán tháng 12/2026',{k:'cv',id:'cv1'},-3,'08:00'),
  ]; };
/* danh bạ làm việc mẫu (thêm 1 lần bằng cờ S.lhKV): Yến (KT XNTL) ↔ Mến (KT NM Đá), Tùng (KD XNTL) ↔ Oanh (KD Nhôm sắt); Oanh đang mời Yến, Phúc (PX Đá) đang mời Lực (PX Tinh chế) */
window.KETNOI_MAU = () => ({ lienHe:{u9:['u14'],u14:['u9'],u8:['u12'],u12:['u8']},
  loiMoi:[{id:'km1',tu:'u12',den:'u9',at:luc(-1,'10:15'),loiNhan:'Chị ở KD Cty Nhôm sắt, cần đối chiếu công nợ bán hàng nội bộ với XN Thắng Lợi',tt:'cho'},
          {id:'km2',tu:'u19',den:'u10',at:luc(-1,'14:40'),loiNhan:'Trao đổi cách bố trí chuyền và định mức nhân công',tt:'cho'},
          {id:'km0',tu:'u14',den:'u9',at:luc(-6,'08:30'),loiNhan:'Mến KT NM Đá, hay cần hỏi về khấu hao trên SAP',tt:'dongy'}] });
/* thông báo cũ hơn 1 năm (đã đọc) – để thử tìm theo tháng / năm ở trang Thông báo; thêm 1 lần bằng cờ S.tbV2 */
window.TB_MAU2 = () => { const ra=[], mau=[
    ['cv','Công văn mới {so}/TB-PT: Thông báo lịch đóng kỳ kế toán tháng {t}',{k:'cv',id:'cv1'}],
    ['viec','Hồ Văn Nam báo xong việc: Báo cáo SXKD tháng {t} – XN Thắng Lợi',null],
    ['chat','Phạm Thu Hà nhắc bạn trong nhóm “Triển khai KPI 2027”: rà soát chỉ tiêu tháng {t}',{k:'chat',ch:'n:g2'}],
    ['lich','⏰ Giao ban Ban Tổng giám đốc · 07:30 · Phòng họp tầng 3',null],
    ['tin','Bảng tin: Công đoàn đăng “Hoạt động chào mừng tháng {t}”',null],
    ['cv','Công văn đến – Cục Thuế tỉnh Bình Định: quyết toán thuế tháng {t}',{k:'cv',id:'cv8'}]];
  ['u1','u3','u9'].forEach(u=>{ for(let m=1;m<=14;m++) for(let j=0;j<3;j++){ const off=-(m*30+j*9+2), d=new Date(); d.setDate(d.getDate()+off);
      const [loai,t,di]=mau[(m*3+j)%mau.length], th=`${d.getMonth()+1}/${d.getFullYear()}`;
      ra.push({id:`tbo-${u}-${m}-${j}`,u,loai,t:t.replace('{t}',th).replace('{so}',400-m*7-j),di,at:luc(off,['08:15','10:40','15:20'][j]),doc:true,bao:true}); } });
  return ra; };
window.DU_LIEU_MAU = () => JSON.parse(JSON.stringify({
  phienban:8, me:'u1', org, users, vaiTro, nkQT, kpi, cards, tasks, msgs, lich, thamso, cv, soCV:{di:533, den:412},
  nhom:[{id:'g1',ten:'Đóng kỳ T12 – Ngành Gỗ',tao:'u17',qt:['u17'],tv:['u17','u6','u11','u9','u15','u3','u1'],at:luc(-2,'08:00')},
        {id:'g2',ten:'Triển khai KPI 2027',tao:'u2',qt:['u2'],tv:['u2','u1','u17','u18','u6','u11','u13','u3'],at:luc(-3,'14:00')}],
  tb:[{id:'tb1',u:'u1',loai:'cv',t:'Tạ Quốc Việt trình bạn ký: Kế hoạch kiểm kê tài sản, hàng tồn kho cuối năm 2026',di:{k:'cv',id:'cv4'},at:luc(-1,'09:30'),doc:false,bao:false},
      {id:'tb2',u:'u1',loai:'cv',t:'Công văn đến số 412 – Sở Tài nguyên và Môi trường: báo cáo bảo vệ môi trường năm 2026',di:{k:'cv',id:'cv6'},at:luc(0,'08:10'),doc:false,bao:false},
      {id:'tb3',u:'u6',loai:'chat',t:'Trịnh Bá Lộc nhắc bạn trong nhóm “Đóng kỳ T12 – Ngành Gỗ”',di:{k:'chat',ch:'n:g1'},at:luc(0,'09:00'),doc:false,bao:false},
      {id:'tb4',u:'u6',loai:'cv',t:'Cao Thị Yến trình duyệt phản hồi CV 530/TB-PT',di:{k:'cv',id:'cv1'},at:luc(-1,'16:10'),doc:false,bao:false},
      {id:'tb5',u:'u13',loai:'cv',t:'Công văn mới 530/TB-PT (Khẩn): Thông báo lịch đóng kỳ kế toán tháng 12/2026',di:{k:'cv',id:'cv1'},at:luc(-3,'08:00'),doc:false,bao:false},
      {id:'tb6',u:'u7',loai:'viec',t:'Hồ Văn Nam giao việc: Phản hồi CV 531/PT-CNTT – đăng ký đào tạo SAP',di:{k:'viec',id:'w40'},at:luc(-4,'09:05'),doc:false,bao:false}],
  ghim:{u1:['k:XNTL','k:DBD'], u6:['k:XNTL-KT']}, daDoc:{},
  saoluu:[{ten:'vanphongso_'+ngay(-1)+'_2300.bak', co:'18 MB'},{ten:'vanphongso_'+ngay(-2)+'_2300.bak', co:'18 MB'}],
}));
})();
