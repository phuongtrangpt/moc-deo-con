## Mốc Đèo Cón v0.4.0 — Kho hàng, công thức và tệp .exe

- **Kho hàng:** nguyên liệu và hàng bán lẻ, nhập hàng (kg → g, thùng → lon), kiểm kho, xuất hủy, báo cáo Xuất - Nhập - Tồn, xuất CSV.
- **Công thức món và topping:** thanh toán xong tự trừ nguyên liệu, kể cả đơn nợ lại. Món chưa có công thức vẫn bán như trước.
- Nhập hàng có thể ghi luôn vào sổ Thu Chi. Phiếu sai được đảo, không sửa hay xóa.
- Quyền mới: xem kho, nhập hàng, kiểm/hủy kho (mặc định tắt với nhân viên).

### Từ v0.3.0
- **Windows:** tải `MocDeoCon.exe`, bấm đúp là chạy và mở trang bán hàng. Không cần cài Node.js.
- Bấm mở lần nữa khi đang chạy chỉ mở lại trang bán hàng. Sửa lỗi mở hai lần làm phần mềm lùi về phiên bản cũ.
- Tự sao lưu và kiểm tra bản sao trước khi nâng cấp cấu trúc dữ liệu; có lỗi thì hoàn tác và giữ bản đang dùng.
- Hỏi xác nhận trước khi tạo quán mới, tránh nhầm khi đặt tệp sai thư mục.

**Đang dùng bản cũ:** đóng cửa sổ phần mềm, chép `MocDeoCon.exe` vào đúng thư mục đang có `data` rồi bấm đúp. Hoặc vào **Quản trị → Cập nhật** như trước và tiếp tục dùng `CHAY_WINDOWS.bat`.

`MocDeoCon.exe` chưa ký số nên Windows có thể cảnh báo: chọn *More info → Run anyway*. **Linux/Pi:** dùng tệp ZIP.
