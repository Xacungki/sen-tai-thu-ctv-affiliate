# DEPLOY_GUIDE

## A. Triển khai thủ công trên Google Apps Script

### Bước 1: Tạo Google Sheet database

Tạo Google Sheet mới, đặt tên:

```text
Sen Tài Thu - CTV Agent Ecosystem
```

### Bước 2: Mở Apps Script

Trong Google Sheet:

```text
Extensions → Apps Script
```

### Bước 3: Tạo file

Trong Apps Script tạo các file:

| File | Loại |
|---|---|
| Code.gs | Script |
| Index.html | HTML |
| Styles.html | HTML |
| Client.html | HTML |
| appsscript.json | Manifest |

Copy nội dung từ thư mục `src/` vào từng file tương ứng.

### Bước 4: Khởi tạo database

Chạy hàm:

```javascript
setupSystem()
```

Cấp quyền Google khi được hỏi.

Sau khi chạy, Google Sheet sẽ có các sheet:

```text
SETTINGS
USERS
BRANCHES
PRODUCTS
CUSTOMERS
ORDERS
COMMISSIONS
PAYOUTS
COMMISSION_POLICIES
BENEFITS
TASKS
AUDIT_LOGS
```

### Bước 5: Deploy Web App

```text
Deploy → New deployment → Web app
```

Thiết lập:

| Mục | Giá trị gợi ý |
|---|---|
| Execute as | Me |
| Who has access | Anyone with the link hoặc nội bộ Google Workspace |

Sau đó lấy link Web App để sử dụng.

---

## B. Đưa source lên GitHub

```bash
git init
git add .
git commit -m "Initial Sen Tai Thu CTV Affiliate System"
git branch -M main
git remote add origin https://github.com/<account>/<repo>.git
git push -u origin main
```

---

## C. Đồng bộ bằng clasp

### Cài đặt

```bash
npm install
npx clasp login
```

### Tạo Apps Script project mới

```bash
npx clasp create --type sheets --title "Sen Tai Thu CTV Agent Ecosystem" --rootDir ./src
```

### Đẩy mã nguồn

```bash
npx clasp push
```

### Mở project

```bash
npx clasp open
```

---

## D. Việc phải làm trước khi chạy thật

1. Đổi mật khẩu Admin/Leader/CTV/Test.
2. Thay tên 13 chi nhánh thật trong sheet `BRANCHES`.
3. Thay bảng giá thật trong sheet `PRODUCTS`.
4. Chốt chính sách hoa hồng trong sheet `COMMISSION_POLICIES`.
5. Chốt quy trình TCKT duyệt payout.
6. Phân quyền truy cập Web App.
7. Không công khai link Web App nếu chưa có kiểm soát user.
8. Sao lưu Google Sheet định kỳ.

---

## E. Kiểm thử mẫu

1. Đăng nhập `Admin / 123456`.
2. Tạo một CTV mới.
3. Tạo một lead gán cho CTV đó.
4. Tạo một đơn hàng cho lead.
5. Kiểm tra sheet `ORDERS` và `COMMISSIONS`.
6. Duyệt hoa hồng.
7. Tạo yêu cầu payout.
8. Duyệt payout.
9. Kiểm tra trạng thái hoa hồng chuyển sang `PAID`.
