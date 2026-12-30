## Mốc Đèo Cón v0.8.1 — Thư viện hình món ăn có sẵn

- **92 hình có sẵn** cho món ăn, rau củ, đồ uống và hàng tạp hóa, chia 5 nhóm, dùng được khi không có Internet.
- Trong form thêm/sửa món, bấm **Chọn từ thư viện có sẵn**, gõ tên để tìm (bò, cá, bia, rau…) rồi chạm để chọn. Ảnh đã chụp trước đây vẫn giữ nguyên.

### Từ v0.8.0

- **Quét QR bàn tức thì:** bấm **Quét QR** là camera mở ngay, đưa mã vào khung là vào bàn. Không cần chụp ảnh; nút **Chọn / chụp ảnh** vẫn có để dự phòng.
- **Quét mã vạch hàng hóa bằng điện thoại Android** ngay trong ô tìm món. iPhone hiện chỉ quét được QR bàn.
- **Chọn món có bước xác nhận trên điện thoại:** chạm vào món hiện bảng chọn cỡ, số lượng rồi mới bấm OK.
- **Món có nhiều cỡ** (đĩa to, đĩa nhỏ…) với giá riêng: đặt tại **Quản trị → Thực đơn & topping**. Cỡ hiện trên phiếu bếp và bill.
- **HTTPS nội bộ (cổng 8443), bật sẵn:** điện thoại chỉ cho mở camera trên trang bảo mật. Vào **Quản trị → Thông tin quán → Máy chủ của quán**, quét mã QR để cài chứng chỉ một lần cho mỗi máy. Chưa cài vẫn dùng được: khi thấy cảnh báo chọn Nâng cao → Tiếp tục.
- Tem QR in mới dùng địa chỉ https. Tem cũ vẫn dùng được.
- **Chữ và nút to hơn 30%**, ảnh món nhỏ gọn cạnh tên. Bill và tem in không đổi.
- Tên đăng nhập nhân viên gõ chữ hoa, có dấu hay khoảng trắng đều được, phần mềm tự chuyển về dạng chuẩn.

### Từ v0.7.0
- **Nhiều bàn chờ thanh toán cùng lúc:** in phiếu tạm tính có QR và mã vạch, rồi quét mã trên phiếu ở bất kỳ màn hình nào để chốt đơn. Khách vội thì bấm **Thanh toán luôn & In bill**.
- **Điện thoại chỉ để phục vụ:** quét QR mở bàn, gọi món, gửi bếp, báo thanh toán. Quầy nhận thông báo kèm âm báo.
- **Tiền được thu tại máy tính ở quầy** hoặc bằng tài khoản chủ quán. Máy thu ngân thứ hai cần quyền **Thu ngân trên máy khác**.
- **Màn hình bán lẻ mới:** hai cột, chữ và nút to, tiền thừa, phím F9.
- **Phiếu bếp tự động** qua máy in LAN: chỉ in món mới gọi, báo [HỦY MÓN] và [SỬA MÓN]. Máy in tắt hoặc hết giấy thì phiếu được giữ lại và tự in tiếp.
- **Ảnh món**, tự nén khi chọn. QR chuyển khoản tạo ngay trên máy, mất Internet vẫn in được.
- Có thể bắt buộc quét QR mới mở được bàn trống: **Quản trị → Bàn ăn**.

**Quan trọng: khổ giấy mặc định là 80 mm.** Quán dùng máy in 58 mm cần vào **Quản trị → Máy in** chọn lại 58 mm sau khi cập nhật.

### Từ v0.6.0
- **QR ở bàn:** in tem 58 mm tại **Quản trị → Bàn ăn → In tem QR**. Quét bàn trống là mở bàn và vào chọn món; quét bàn đang có khách là mở lại đơn.
- **Gộp bàn:** bấm **Gộp thêm bàn** trong đơn rồi quét bàn kế tiếp. Các bàn chung một bill và vẫn hiện đang phục vụ; mỗi món ghi bàn đã gọi.
- **Tách bàn / tách món:** gỡ bàn gộp nhầm kèm đúng món của bàn đó, hoặc tách vài món sang bàn khác hay bill riêng.
- Chỉ nhân viên đã đăng nhập dùng được mã QR bàn. Khách quét không mở được bàn.
- Kiểm tra cập nhật vẫn chạy khi GitHub giới hạn lượt truy cập của mạng.

### Từ v0.5.0
- **Bán nhanh:** quét mã vạch bằng máy quét USB; hàng tạp hóa và món ăn chung một đơn.
- **Mã vạch:** dùng mã trên bao bì, hoặc tạo mã nội bộ và in tem 58 mm.
- **Máy tính tại quầy bán hàng không cần mật khẩu**, chỉ trang quản trị cần. Điện thoại và máy khác trong mạng vẫn phải đăng nhập.
- Quét mã vạch khi bán hàng, nhập hàng, kiểm kho và xuất hủy.
- **Windows:** không còn cửa sổ đen. Tắt bằng **Quản trị → Tắt phần mềm**.

### Từ v0.4.0
- **Kho hàng:** nguyên liệu và hàng bán lẻ, nhập hàng (kg → g, thùng → lon), kiểm kho, xuất hủy, báo cáo Xuất - Nhập - Tồn, xuất CSV.
- **Công thức món và topping:** thanh toán xong tự trừ nguyên liệu, kể cả đơn nợ lại. Món chưa có công thức vẫn bán như trước.
- Nhập hàng có thể ghi luôn vào sổ Thu Chi. Phiếu sai được đảo, không sửa hay xóa.
- Quyền mới: xem kho, nhập hàng, kiểm/hủy kho (mặc định tắt với nhân viên).

### Từ v0.3.0
- **Windows:** tải [`MocDeoCon.exe`](https://github.com/phuongtrangpt/moc-deo-con/releases/latest/download/MocDeoCon.exe), bấm đúp là chạy và mở trang bán hàng. Không cần cài Node.js.
- Bấm mở lần nữa khi đang chạy chỉ mở lại trang bán hàng. Sửa lỗi mở hai lần làm phần mềm lùi về phiên bản cũ.
- Tự sao lưu và kiểm tra bản sao trước khi nâng cấp cấu trúc dữ liệu; có lỗi thì hoàn tác và giữ bản đang dùng.
- Hỏi xác nhận trước khi tạo quán mới, tránh nhầm khi đặt tệp sai thư mục.

**Đang dùng bản cũ:** đóng cửa sổ phần mềm, chép `MocDeoCon.exe` vào đúng thư mục đang có `data` rồi bấm đúp. Hoặc vào **Quản trị → Cập nhật** như trước và tiếp tục dùng `CHAY_WINDOWS.bat`.

`MocDeoCon.exe` chưa ký số nên Windows có thể cảnh báo: chọn *More info → Run anyway*. **Linux/Pi:** dùng tệp ZIP.
