# FYFA - Fire Young Football Academy

Trang chủ và hệ thống quản lý trung tâm bóng đá cộng đồng FYFA.

- **Backend:** Java 17, Spring Boot 3, MongoDB (database `fyfa_academy`), cổng 8081
- **Frontend:** React 18, Vite, Tailwind CSS, cổng 5174

## Chạy lần đầu

1. Mở `backend/.env`, dán dòng `MONGODB_URI=...` vào. Dùng chung chuỗi kết nối với Fireball được, dữ liệu vẫn nằm ở database riêng.
   Nếu không có file `.env` (VD vừa tải từ Git về), chép `backend/.env.example` thành `backend/.env` rồi điền.
2. Chạy backend:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
3. Mở thêm một Terminal, chạy frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Mở http://localhost:5174. Đăng nhập bằng tài khoản `admin`, mật khẩu là `ADMIN_PASSWORD` trong `backend/.env`. Đổi mật khẩu ở trang **Tài khoản**.

## Dữ liệu có sẵn ở lần chạy đầu

6 cơ sở với địa chỉ, 12 buổi tập thứ 7 và chủ nhật (lấy từ poster tuyển sinh, file `backend/src/main/resources/seed/lich-tap-fyfa.json`) và danh mục 14 loại đồ tập với số lượng 0. Không có học viên, HLV hay học phí giả.

## Cần nhập thêm

- HLV của từng buổi (Lịch làm việc). Có HLV thì trang chủ mới hiện phần đánh giá HLV.
- Quản lý và số điện thoại của từng sân (Cơ sở tập luyện).
- Chính sách học phí của từng sân (Học phí).

## Vai trò

| Vai trò | Quyền |
| --- | --- |
| Admin | Toàn quyền, sửa trực tiếp trên trang chủ, quản lý cửa hàng (sản phẩm, đơn hàng) |
| Quản lý | Học viên, điểm danh, học phí, đồ tập của cơ sở mình phụ trách |
| HLV | Lịch dạy của mình, học viên ở sân mình dạy, xin nghỉ |
| Phụ huynh | Không có trang riêng: dùng trang chủ (đánh giá HLV, cửa hàng) và trang **Tài khoản** `/tai-khoan` (thông tin nhận hàng, đơn hàng, gửi phản ánh) |

## Cửa hàng (bán hàng trên trang chủ)

- Admin vào **Cửa hàng → Sản phẩm**: thêm sản phẩm (ảnh, giá, giá khuyến mãi, size và số lượng), rồi bấm **Cài đặt bán hàng** để bật **Mở bán**, nhập tài khoản ngân hàng (để khách chuyển khoản bằng mã QR) và phí giao hàng.
- Trang **Cửa hàng** riêng ở `/cua-hang` (mục Cửa hàng trên menu): lọc theo danh mục, độ tuổi, khoảng giá, tìm kiếm, sắp xếp, xem dạng lưới / danh sách, đánh dấu yêu thích. Trang chủ chỉ hiện 4 sản phẩm nổi bật và nút sang trang này.
- Ai cũng xem được mục **Cửa hàng** trên trang chủ, kể cả chưa đăng nhập. Bấm mua thì phải **đăng nhập**; món đã chọn được giữ lại và tự vào giỏ sau khi đăng nhập.
- Muốn đặt hàng, người dùng phải khai **họ tên, số điện thoại, địa chỉ** trong **Tài khoản** (trang `/tai-khoan`, hoặc khai ngay trong giỏ hàng, thông tin được lưu vào Tài khoản).
- Đặt xong nhận mã đơn (VD `FY261210-7K3Q`); xem lại mọi đơn, trạng thái và mã QR chuyển khoản ở **Tài khoản → Đơn hàng của tôi**.
- Phụ huynh tự đăng ký vẫn cần trung tâm duyệt rồi mới đăng nhập và mua được.
- Hàng được trừ kho ngay khi khách đặt; hủy đơn thì trả lại kho. Đơn đã thu tiền tự ghi vào **Thu chi**, mục "Bán hàng".
- Admin xử lý đơn ở **Cửa hàng → Đơn hàng**: Xác nhận → Đã gửi / chờ khách nhận → Khách đã nhận hàng, đánh dấu đã thu tiền, ghi chú nội bộ, in phiếu.
- Lần chạy đầu, nếu cửa hàng chưa có sản phẩm, backend tự nạp 12 sản phẩm mẫu (áo đấu, đồng phục, quần, áo khoác, tất, giày, bóng) từ `backend/src/main/resources/seed/cua-hang/` và bật Mở bán. Giá và số lượng là ví dụ: sửa, ẩn hoặc xóa ở trang Sản phẩm.
- Mã QR chuyển khoản lấy từ dịch vụ VietQR (img.vietqr.io) nên máy khách cần có mạng.

## Khi đưa lên mạng

Đặt các biến `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, `WEB_ORIGINS` (địa chỉ trang web) cho backend và `VITE_API_BASE_URL` cho frontend. Nhớ sao lưu thư mục `backend/uploads` vì video trang chủ nằm ở đó.
