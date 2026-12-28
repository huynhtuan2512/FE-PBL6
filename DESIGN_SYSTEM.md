# FE-internal Design System — ROBO/OPS Console

Tài liệu quy chuẩn giao diện cho hệ thống nội bộ **ROBO/OPS** (`FE-internal`: Quản trị viên & Nhân viên nhà hàng). Thiết kế theo hướng **thực dụng (pragmatic), mật độ thông tin hợp lý, quét mắt nhanh, thao tác một chạm rõ ràng** — loại bỏ hoàn toàn hiệu ứng bóng bẩy, kính mờ hay gradient rườm rà.

---

## 1. Triết lý thiết kế (Design Principles)

1. **Thực dụng cho vận hành nhà hàng:** Nhân viên thu ngân, bếp và quản lý cần đọc đúng **bàn nào – món nào – trạng thái nào – tổng tiền bao nhiêu** trong tích tắc. Mọi trang trí thừa đều bị loại bỏ.
2. **Phân cấp bằng đường viền 1px và khoảng trắng, không dùng bóng đổ nặng:** Thẻ và bảng dùng nền trắng `#FFFFFF` nổi bật trên nền tổng `#F8FAFC` nhờ viền mảnh `1px solid #E2E8F0`.
3. **Màu sắc có kỷ luật (60-30-10):** Chỉ dùng màu nhấn Cam đất (`#EA580C`) cho hành động chính (Tạo mới / Lưu / Thanh toán) và trạng thái đang chọn ở thanh điều hướng; không lạm dụng màu nhấn cho các thành phần phụ.
4. **Dữ liệu số thẳng hàng (`tabular-nums`):** Mọi giá tiền, số lượng, số bàn, thời gian và mã định danh trong bảng phải căn thẳng cột để dễ đối chiếu.

---

## 2. Quy chuẩn màu sắc (60-30-10 Palette)

### 2.1. Màu nền, bề mặt & chữ (60% + 30%)

| Vai trò | Token CSS | Mã Hex | Mục đích sử dụng |
|---|---|---|---|
| **Nền chính (60%)** | `--color-bg` | `#F8FAFC` | Nền tổng thể toàn ứng dụng (`body`, `.app-shell`, `.login-page`) |
| **Bề mặt thẻ/bảng (30%)** | `--color-surface` | `#FFFFFF` | Sidebar, Header (Topbar), Card, Modal, Bảng dữ liệu |
| **Bề mặt phụ / Header bảng** | `--color-surface-muted` | `#F1F5F9` | Đầu bảng (`thead`), vùng hover nhẹ, khung thông tin phụ |
| **Viền chuẩn** | `--color-border` | `#E2E8F0` | Viền 1px của Sidebar, Topbar, Card, Table, Input |
| **Viền nhấn / ngăn cách đậm** | `--color-border-strong` | `#CBD5E1` | Viền hover của nút phụ, input đang focus/hover |
| **Chữ chính** | `--color-text` | `#0F172A` | Tiêu đề, nội dung chính, số liệu, tên món, mã đơn |
| **Chữ phụ / mô tả** | `--color-text-secondary` | `#64748B` | Nhãn phụ, chú thích, breadcrumb, thời gian cập nhật |
| **Chữ mờ / placeholder** | `--color-text-muted` | `#94A3B8` | Placeholder, mũi tên điều hướng, text vô hiệu hóa |

### 2.2. Màu nhấn chính (10%)

| Vai trò | Token CSS | Mã Hex | Mục đích sử dụng |
|---|---|---|---|
| **Primary Accent** | `--color-primary` | `#EA580C` | Nút hành động chính (`Tạo mới`, `Lưu`, `Xác nhận`), thanh chỉ báo active |
| **Primary Hover** | `--color-primary-hover` | `#C2410C` | Trạng thái hover của nút chính; màu chữ cam đậm đạt chuẩn tương phản trên nền nhạt |
| **Primary Subtle** | `--color-primary-subtle` | `#FFF7ED` | Nền mục đang chọn ở Sidebar, nền avatar/badge thương hiệu |

> **Lưu ý độ tương phản (WCAG AA):** Trên nền trắng `#FFFFFF` hoặc `#FFF7ED`, chữ cam dùng `#C2410C` (tỷ lệ tương phản > 5.4:1) để đảm bảo đọc rõ dưới ánh sáng mạnh trong khu vực bếp/quầy thu ngân; `#EA580C` dùng làm nền nút với chữ trắng đậm (`font-weight: 600`) và viền/thanh chỉ báo.

### 2.3. Màu trạng thái nghiệp vụ (Semantic Status Colors)

Không dùng màu chỉ để trang trí. Mỗi màu gắn cố định với 1 nhóm ý nghĩa nghiệp vụ:

| Trạng thái | Ngữ cảnh áp dụng | Chữ (`Text`) | Nền (`Bg`) | Viền (`Border`) |
|---|---|---|---|---|
| **Xanh lá (Success)** | Hoạt động, Đã thanh toán (`PAID`), Bàn trống (`EMPTY`), Đã giao (`DELIVERED`), Robot Online | `#15803D` | `#F0FDF4` | `#BBF7D0` |
| **Vàng hổ phách (Warning)** | Đang phục vụ (`DELIVERING` / `OCCUPIED`), Chờ xử lý (`PENDING`), Đã đặt (`RESERVED`), Đang dọn | `#B45309` | `#FFFBEB` | `#FDE68A` |
| **Đỏ (Danger)** | Hết món, Hủy đơn (`CANCELLED`), Lỗi (`FAILED`), Cảnh báo vật cản, Đăng xuất / Xóa | `#B91C1C` | `#FEF2F2` | `#FECACA` |
| **Trung tính (Neutral)** | Offline, Không áp dụng, Chưa có dữ liệu | `#475569` | `#F1F5F9` | `#E2E8F0` |

---

## 3. Kiểu chữ (Typography)

- **Font chính:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (hỗ trợ đầy đủ dấu tiếng Việt, tối ưu hiển thị bảng và số liệu).
- **Font mã / ID:** `'JetBrains Mono', 'Cascadia Code', Consolas, monospace` cho `order_id`, `detail_id`, `robot_id`, mã QR, hash OTA.
- **Thang kích thước & mật độ:**

| Cấp độ | Token | Kích thước | Line-height | Weight | Sử dụng |
|---|---|---|---|---|---|
| Page Title (`h1`) | `--font-size-2xl` | `24px` | `1.25` | `700` | Tiêu đề chính đầu trang (`PageHeader`) |
| Section Title (`h2`) | `--font-size-xl` | `18px` | `1.3` | `600` | Tiêu đề từng khối (`SectionHeader`) |
| Card / Modal Title | `--font-size-lg` | `16px` | `1.35` | `600` | Tiêu đề thẻ chi tiết, modal |
| Body / Table Cell | `--font-size-sm` | `14px` | `1.45` | `400 / 500` | Nội dung bảng, form, nút bấm |
| Caption / Label / Header bảng | `--font-size-xs` | `12px` | `1.4` | `500 / 600` | Nhãn cột bảng, nhãn nhóm Sidebar, timestamp |

- **Quy tắc số liệu:** Áp dụng `font-variant-numeric: tabular-nums` cho tất cả cột giá tiền (`VND`), số lượng, KPI thống kê và đồng hồ cập nhật.

---

## 4. Không gian, Bo góc & Bố cục (Spacing, Radius & Layout)

- **Hệ lưới khoảng cách 4px / 8px:**
  - `--space-1`: `4px` | `--space-2`: `8px` | `--space-3`: `12px` | `--space-4`: `16px`
  - `--space-5`: `20px` | `--space-6`: `24px` | `--space-7`: `32px` | `--space-8`: `40px`
- **Bo góc (Crisp & Modern, không quá tròn):**
  - `--radius-sm`: `6px` (tag trạng thái, ảnh nhỏ trong bảng)
  - `--radius-md`: `8px` (nút bấm, ô nhập liệu, mục menu Sidebar)
  - `--radius-lg`: `10px` (Card, Panel, Modal)
  - `--radius-pill`: `999px` (avatar tròn, badge đếm số lượng)
- **Bóng đổ (Flat-first):**
  - `--shadow-card`: `none` (ưu tiên viền `1px solid #E2E8F0` cho cảm giác gọn, sắc nét).
  - `--shadow-overlay`: `0 10px 25px -5px rgba(15, 23, 42, 0.12)` (chỉ dùng cho Toast / Modal / Dropdown nổi).

### Cấu trúc Layout chung (App Shell)

1. **Sidebar (`256px` cố định trên desktop, drawer trượt mượt trên màn hình `<= 1100px`):**
   - Nền trắng `#FFFFFF`, viền phải `1px solid #E2E8F0`.
   - Phần đầu: Logo tối giản nền `#EA580C` + tên hệ thống **ROBO/OPS** + mô tả ngắn `Quản lý nhà hàng`.
   - Điều hướng phân nhóm khoa học theo luồng công việc (không thay đổi route):
     - **Vận hành hằng ngày** (`ADMIN`, `STAFF`):
       - `Không gian phục vụ` (`/staff`) — *Sảnh bàn · Bếp · Thu ngân*
       - `Tổng quan` (`/dashboard`) — *Bản đồ robot · Chỉ số · Đơn*
     - **Quản trị hệ thống** (chỉ `ADMIN`):
       - `Quản trị hệ thống` (`/admin`) — *Thực đơn · Nhân sự · Báo cáo · OTA*
   - Phần chân Sidebar: Thông tin tài khoản đang đăng nhập (Avatar nền `#FFF7ED` chữ `#C2410C`, họ tên, `@username`, vai trò) và nút **Đăng xuất** rõ ràng.

2. **Topbar / Header (`56px` sticky ở đầu vùng nội dung):**
   - Nền trắng `#FFFFFF`, viền dưới `1px solid #E2E8F0`.
   - Bên trái: Nút mở menu (trên mobile/tablet `<= 1100px`) + ngữ cảnh trang hiện tại (`ROBO/OPS / Tên trang` kèm mô tả tác vụ ngắn).
   - Bên phải: Huy hiệu vai trò hiện tại (`Quản trị viên` / `Nhân viên`) + lối tắt chuyển nhanh giữa **Không gian phục vụ** (`/staff`) và **Tổng quan** (`/dashboard`) giúp thao tác chuyển màn hình 1 click.

3. **Vùng nội dung chính (`.page-content`):**
   - Nền `#F8FAFC`, chiều rộng tối đa `1600px`, padding `24px` (desktop) / `16px` (mobile).

---

## 5. Quy chuẩn Thành phần UI (Components)

- **Thẻ thống kê (Metric Card):**
  - Nền `#FFFFFF`, viền `1px solid #E2E8F0`, bo góc `10px`, padding `16px`.
  - Nhãn ngắn `#64748B` (`12px–13px`), con số lớn `#0F172A` (`24px`, `700`, `tabular-nums`), dòng phụ/badge trạng thái rõ ràng bên dưới.
- **Bảng dữ liệu (Data Table):**
  - Tiêu đề cột nền `#F8FAFC` / `#F1F5F9`, chữ `#475569` (`12px`, `600`), viền dưới `1px solid #E2E8F0`.
  - Mật độ hàng vừa phải (padding dọc `10px–12px`), viền ngang mảnh `#E2E8F0`, hover hàng `#F8FAFC`.
  - Bọc cuộn ngang trên mobile để không vỡ layout.
- **Nút bấm (Buttons):**
  - Chiều cao tiêu chuẩn `38px–40px` (`32px` cho nút nhỏ trong hàng bảng), `font-weight: 600`, không đổ bóng mặc định.
  - **Primary (`#EA580C`):** Chỉ dùng cho 1–2 hành động quan trọng nhất mỗi vùng (`Tạo mới`, `Lưu`, `Xác nhận thanh toán`).
  - **Default / Secondary:** Nền `#FFFFFF`, viền `1px solid #CBD5E1`, chữ `#0F172A`, hover nền `#F8FAFC`.
  - **Danger:** Dùng cho `Hủy món`, `Xóa`, `Đăng xuất` (`#DC2626` / `#B91C1C`).
- **Biểu tượng (Icons):**
  - Thống nhất sử dụng bộ **`@phosphor-icons/react`** (nét mảnh đều `18px` cho nav, `16px` cho nút/bảng), tuyệt đối không dùng emoji làm icon điều hướng.
- **Khả năng truy cập (Accessibility):**
  - Luôn hiển thị vòng focus `2px solid #EA580C` khi điều hướng bằng bàn phím (`:focus-visible`).
  - Hỗ trợ `prefers-reduced-motion: reduce`.
  - Các nút thao tác chạm tối thiểu `40px` (`44px` trên thao tác chính di động).

---

## 6. Quy tắc không hồi quy (Non-Regression Rules)

Redesign chỉ được thay đổi cách trình bày và cách sắp xếp giao diện; không được làm mất, vô hiệu hóa hoặc thay đổi ý nghĩa của nghiệp vụ hiện có. Khi có xung đột giữa mục tiêu thẩm mỹ và hành vi, ưu tiên bảo toàn nghiệp vụ.

- **Không xóa dữ liệu hoặc trường giao diện:** Giữ nguyên các trường dữ liệu, nhãn, giá trị, thông tin trạng thái và nội dung người dùng cần xem; không lược bỏ trường vì lý do bố cục. Chỉ thay đổi vị trí hoặc cách nhóm khi toàn bộ thông tin vẫn dùng được.
- **Không xóa hoặc làm mất chức năng:** Giữ tất cả nút, liên kết, menu, bộ lọc, thao tác hàng, xác nhận, retry, tải/xuất dữ liệu và các chức năng hiện có. Không thay hành động thật bằng nút trang trí, thao tác giả hoặc phản hồi thành công giả.
- **Không đổi hợp đồng API hoặc dữ liệu:** Giữ nguyên service, endpoint, HTTP method, payload, response handling, quy tắc unwrap, định dạng dữ liệu và ngữ nghĩa lỗi. Không tự suy diễn hoặc biến dữ liệu mô phỏng thành dữ liệu trực tiếp.
- **Không đổi state và luồng cập nhật:** Giữ state hiện có, nguồn dữ liệu, điều kiện tải, polling, refresh, xử lý dữ liệu cũ, trạng thái loading/error/empty/success và các điều kiện chuyển trạng thái nghiệp vụ.
- **Không đổi props và hợp đồng component:** Giữ tên, ý nghĩa và cách gọi props/callback; bảo toàn quan hệ cha-con, callback trả kết quả, đóng/mở modal và hành vi refresh sau thao tác.
- **Không đổi validation hoặc hành vi form:** Giữ trường, initial value, required/optional, giới hạn, validator, trim/chuẩn hóa payload, trạng thái submit, hiển thị lỗi và dữ liệu đã nhập khi request thất bại.
- **Không bỏ hoặc đổi event handler:** Bảo toàn handler của mọi thao tác, bao gồm điều hướng, submit, xác nhận/hủy, retry, polling, đóng overlay, phím Escape và quản lý focus. Có thể cập nhật cấu trúc markup nhưng phải giữ nguyên kết quả tương tác.
- **Không đổi route, authentication hoặc authorization** trong phạm vi redesign giao diện, trừ khi có yêu cầu nghiệp vụ được duyệt riêng. Không làm lộ chức năng cho role khác hoặc làm mất đường truy cập hiện có.
- **Giữ khả năng thao tác và thông tin trên mọi kích thước:** Responsive có thể đổi bố cục nhưng không được che, cắt bỏ hoặc làm không thể dùng trường dữ liệu hay chức năng. Thành phần bị thu gọn phải còn đường truy cập rõ ràng, có bàn phím và accessible name phù hợp.
- **Không giả định chức năng backend:** Nếu source hiện tại chưa có service/API cho một hành động, không tự thêm nút có vẻ hoạt động hoặc thông báo rằng hành động đã hoàn tất. Nêu giới hạn và xin duyệt nghiệp vụ riêng.

Trước khi bàn giao, đối chiếu từng màn hình đã đổi với source trước redesign: dữ liệu/trường, nút và handler, state, props/callback, validation, API/payload/response, route/quyền và các trạng thái tải/lỗi/rỗng. Mọi khác biệt chức năng phải được nêu rõ và được duyệt riêng; không được coi là hệ quả mặc định của redesign.

