# Mốc Đèo Cón · Sổ quán

Phần mềm bán hàng cho quán ăn gia đình, chạy trên một máy Windows hoặc Linux/Pi, điện thoại và tablet cùng truy cập bằng trình duyệt.

## Mới trong v0.8.1

- **Thư viện 92 hình món ăn, đồ uống, tạp hóa** có sẵn, không cần Internet: form thêm/sửa món → Chọn từ thư viện có sẵn.

## Từ v0.8.0

- **Quét mã bằng camera trực tiếp** trên điện thoại: QR bàn và mã vạch hàng (mã vạch: chỉ Android).
- **HTTPS nội bộ** cổng 8443, bật sẵn. Cài chứng chỉ cho điện thoại tại Quản trị → Thông tin quán → Máy chủ của quán.
- Món có nhiều cỡ, giá riêng từng cỡ. Điện thoại xác nhận cỡ và số lượng trước khi thêm món.
- Chữ và nút to hơn 30%; bill và tem in không đổi.

## Từ v0.7.0

- **Quầy thu ngân:** nhiều bàn chờ cùng lúc, phiếu tạm tính có mã vạch, quét phiếu để chốt đơn.
- **Điện thoại phục vụ:** quét QR mở bàn, gọi món, gửi bếp, báo thanh toán.
- **Bán lẻ** kiểu siêu thị, **phiếu bếp** qua máy in LAN, **ảnh món**, khổ giấy 80 mm hoặc 58 mm.

## Mới trong v0.6.0

- **QR ở bàn:** nhân viên quét để mở bàn, gọi món, gộp bàn. In tem 58 mm tại Quản trị → Bàn ăn.
- **Tách bàn / tách món:** gỡ bàn gộp nhầm, hoặc tách vài món ra bill khác.

## Mới trong v0.5.0

- **Bán nhanh:** quét mã vạch bằng máy quét USB hoặc gõ tên; hàng tạp hóa và món ăn chung một đơn, quét lại thì tăng số lượng.
- **Mã vạch:** dùng mã có sẵn trên bao bì; hàng không có mã thì tạo mã nội bộ và in tem 58 mm. Quét mã lạ sẽ hỏi thêm hàng mới.
- **Máy tính chạy phần mềm bán hàng không cần mật khẩu;** Quản trị, doanh thu, công nợ và kho cần đăng nhập. Điện thoại và máy khác trong mạng luôn phải đăng nhập. Đổi tại Quản trị → Mật khẩu.
- Quét mã vạch dùng được ở Bán hàng, Bán nhanh, Nhập hàng, Kiểm kho và Xuất hủy.
- `MocDeoCon.exe` không còn cửa sổ đen. Tắt bằng **Quản trị → Tắt phần mềm**; nhật ký nằm ở `data/nhat-ky.txt`.

## Mới trong v0.4.0

- **Kho hàng:** nguyên liệu (g, ml, quả…), hàng bán lẻ (lon, gói…), nhập hàng quy đổi kg → g và thùng → lon, kiểm kho, xuất hủy, phiếu kho và báo cáo Xuất - Nhập - Tồn.
- **Công thức:** mỗi món và topping trừ nguyên liệu theo định lượng khi thanh toán, kể cả đơn nợ lại. Hết tồn vẫn bán được kèm cảnh báo.
- Nhập hàng có thể ghi luôn vào sổ Thu Chi. Ba quyền mới cho nhân viên: xem kho, nhập hàng, kiểm/hủy kho.

## Mới trong v0.3.0

- Windows chỉ cần một tệp `MocDeoCon.exe`: bấm đúp để mở máy chủ và trình duyệt, không cần cài Node.js.
- Bấm mở lần nữa khi phần mềm đang chạy chỉ mở lại trang bán hàng, không chạy máy chủ thứ hai và không lùi phiên bản.
- Tự sao lưu dữ liệu trước khi nâng cấp cấu trúc; nâng cấp lỗi thì hoàn tác toàn bộ.

## Mới trong v0.2.1

- Đổi mật khẩu có xác nhận mật khẩu hiện tại; vô hiệu hóa phiên cũ trên các thiết bị khác.
- Phân quyền theo từng nhân viên và kiểm tra ở máy chủ, lọc dữ liệu theo quyền.
- Lưu đơn lớn cạnh Thanh toán trên điện thoại; cập nhật có phần trăm và số KB tải.

## Chức năng

- Bàn ăn: trạng thái trống/đang phục vụ, gọi thêm món, chuyển/gộp/tách bàn, quét QR bàn, đổi tên/thêm/ẩn bàn.
- Tại quầy và mang đi, món chính/topping, giá riêng theo khách quen.
- Thanh toán tiền mặt/chuyển khoản/kết hợp, bàn phím số, trả một phần và nợ lại.
- Sổ công nợ, thu nợ theo bill, ghi thu chi và chốt tiền mặt.
- Báo cáo ngày/tuần/tháng/khoảng ngày; CSV cho Excel.
- Bill 58 mm cho Xprinter XP-58IIH, QR MB có số tiền và mã bill.
- Tài khoản nhân viên, phân quyền chủ quán, nhật ký và kiểm tra xung đột nhiều thiết bị.
- Cập nhật online từ GitHub Releases, SHA-256 từng tệp, sao lưu và quay lui khi khởi động lỗi.

## Cài đặt nhanh

1. Windows: **[tải MocDeoCon.exe bản mới nhất](https://github.com/phuongtrangpt/moc-deo-con/releases/latest/download/MocDeoCon.exe)**. Linux/Pi: tải tệp ZIP ở [Releases](https://github.com/phuongtrangpt/moc-deo-con/releases/latest).
2. **Windows:** đặt `MocDeoCon.exe` vào thư mục cố định (ví dụ `D:\MocDeoCon`) rồi bấm đúp. Lần đầu chọn **Yes** để tạo quán mới. Tệp chưa ký số nên SmartScreen có thể hỏi: chọn *More info → Run anyway*.
3. **Linux/Pi:** cài [Node.js 24](https://nodejs.org), giải nén ZIP và chạy `node bootstrap.mjs`.
4. Mở `http://localhost:8099`, tự đặt mật khẩu cho `admin`.
5. Điện thoại/tablet cùng mạng mở địa chỉ ghi trong **Quản trị → Máy chủ của quán**: cổng 8443 (https, quét được bằng camera) hoặc 8099 (http).
6. Quản trị: nhập món, bàn, tài khoản MB, tên chủ tài khoản và thêm nhân viên.

Không có mật khẩu mặc định. Máy chủ phải luôn bật trong giờ bán hàng. Dữ liệu SQLite nằm trong `data`; không xóa hoặc ghi đè thư mục này.

## Nâng cấp

**Chuyển sang `MocDeoCon.exe`:** đóng cửa sổ phần mềm cũ, chép `MocDeoCon.exe` vào đúng thư mục đang có `data`, rồi bấm đúp. Các lần sau vẫn cập nhật trong phần mềm.

Trước khi nâng cấp cấu trúc dữ liệu, phần mềm tự lưu bản sao `data/backups/moc-deo-con-truoc-migrate-*.sqlite`.

Từ v0.1 cần tải gói v0.2.0 một lần: dừng chương trình, sao lưu `data`, chép tệp chương trình mới và giữ nguyên `data`.

Từ v0.2.0 vào **Quản trị → Cập nhật → Kiểm tra bản mới → Cập nhật**. Xử lý hết đơn đang mở trước khi cài. Bản mới đặt trong `.versions`; `active.json` chọn phiên bản chạy. Không cần tải gói thủ công các lần sau. Các điện thoại tải lại giao diện khi máy chủ đổi phiên bản.

Sao lưu đầy đủ: dừng phần mềm rồi chép toàn bộ `data` ra ổ khác. Xem `local/HUONG_DAN.txt` về khôi phục và Docker.

## Phát triển / phát hành

```sh
npm ci
npm run build
npm test
npm run release:bundle
npm run build:exe      # chỉ trên Windows, Node.js 24
npm run db:generate    # sinh migration sau khi sửa db/schema.ts
```

Đổi `lib/version.ts` và phiên bản `package.json` khi phát hành. Push tag `vX.Y.Z` trùng phiên bản đó để GitHub Actions kiểm tra và tạo Release với `MocDeoCon.exe`, ZIP cho Linux/Pi và `moc-deo-con-update.json` dùng cho cập nhật online. Không đưa `data`, `.versions`, phiên đăng nhập hoặc mật khẩu lên kho mã.

Kho mã này chứa bộ chạy local; cấu hình triển khai cloud riêng không được đưa vào đây.

## Phạm vi

Chưa có giá vốn, tự đối soát ngân hàng, hoàn tiền hoặc ảnh hóa đơn. Chênh lệch thu chi không phải lợi nhuận theo giá vốn. QR ảnh cần Internet. In qua trình duyệt trên Windows cắm USB; chưa có agent in thẳng từ điện thoại ra USB. Chưa thử trên máy in và Pi 3 thật. HTTP và HTTPS nội bộ chỉ dùng trong LAN tin cậy; truy cập từ xa cần VPN. Giữ kín thư mục `data/certs`.
