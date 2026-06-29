# Sen Tài Thu - Agent Ecosystem

Hệ thống quản lý **Đại lý / Cộng tác viên / Affiliate / Referral** cho chuỗi Sen Tài Thu.

Mục tiêu của source code này là tạo một bản chạy được trên **Google Apps Script + Google Sheet**, lưu mã nguồn trên **GitHub**, sau đó có thể mở rộng sang Firebase hoặc app riêng.

---

## 1. Bản chất hệ thống

Hệ thống này không chỉ là “App CTV”. Đúng bản chất phải là:

```text
CTV / Đại lý / Leader
→ tạo mã giới thiệu / QR / link
→ kéo khách hàng
→ ghi nhận chi nhánh phát sinh doanh thu
→ ghi nhận đơn hàng / sản phẩm / thẻ / liệu trình
→ tính hoa hồng
→ giữ hoa hồng để đối soát
→ duyệt / từ chối
→ chi trả / payout
→ báo cáo KPI cho TTKD, Leader, CTV, chi nhánh
```

---

## 2. Các module đã có trong source

| Module | Chức năng |
|---|---|
| Đăng nhập | Admin, Leader, CTV, Test |
| Phân quyền | Admin toàn quyền, Leader quản lý đội, CTV chỉ xem dữ liệu của mình |
| CTV/Đại lý | Tạo tài khoản, mã giới thiệu, cấp bậc |
| Chi nhánh | 13 chi nhánh mẫu của Sen Tài Thu |
| Sản phẩm | Trial Combo, dịch vụ lẻ, upsell, thẻ/liệu trình |
| Lead/Khách hàng | Tạo lead, gán CTV, gán chi nhánh quan tâm |
| Đơn hàng | Ghi nhận doanh thu, sản phẩm, chi nhánh, CTV hưởng hoa hồng |
| Hoa hồng | Tự tính theo chính sách, giữ, duyệt, từ chối, payout |
| Đối soát | Cảnh báo trùng SĐT, tự giới thiệu chính mình, chiết khấu vượt 15% |
| Phúc lợi CTV | Cơm Trưa Đồng Hành 10K, tối đa 8 lần/tháng |
| Dashboard | Doanh thu, lead, CTV, hoa hồng, rủi ro |
| Audit log | Ghi lại hành động quan trọng |

---

## 3. Tài khoản mặc định

Sau khi khởi tạo dữ liệu lần đầu:

| Username | Password | Quyền |
|---|---:|---|
| Admin | 123456 | Quản trị toàn hệ thống |
| Leader | 123456 | Trưởng nhóm CTV |
| CTV | 123456 | Cộng tác viên mẫu |
| Test | 123456 | Tài khoản kiểm thử |

Khuyến nghị đổi mật khẩu sau khi triển khai thật.

---

## 4. Chính sách hoa hồng mặc định

Chính sách được đặt trong sheet `COMMISSION_POLICIES`, có thể chỉnh trực tiếp mà không sửa code.

| Cấp CTV | Doanh thu tháng | Hoa hồng mua mới | Tái mua | Trần tổng |
|---|---:|---:|---:|---:|
| Mới | 0 - dưới 20 triệu | 5% | 0% | 8% |
| Bạc | 20 - dưới 50 triệu | 9% | 2% | 11% |
| Vàng | 50 - dưới 100 triệu | 10% | 3% | 13% |
| Kim Cương | từ 100 triệu | 12% | 3% | 15% |

Ngoài hoa hồng CTV, hệ thống ghi nhận thêm `BranchSupportRate = 3%` cho chi nhánh phát sinh doanh thu. Thông số nằm trong sheet `SETTINGS`.

---

## 5. Cấu trúc thư mục

```text
sen-tai-thu-ctv-affiliate/
├── README.md
├── .gitignore
├── package.json
├── src/
│   ├── appsscript.json
│   ├── Code.gs
│   ├── Index.html
│   ├── Styles.html
│   └── Client.html
└── docs/
    ├── DATABASE_SCHEMA.md
    ├── DEPLOY_GUIDE.md
    └── SEN_TAI_THU_WORKFLOW.md
```

---

## 6. Cách triển khai nhanh bằng Google Apps Script

1. Tạo một Google Sheet mới, ví dụ: `Sen Tài Thu - CTV Agent Ecosystem`.
2. Vào **Extensions → Apps Script**.
3. Tạo các file tương ứng trong thư mục `src`:
   - `Code.gs`
   - `Index.html`
   - `Styles.html`
   - `Client.html`
   - `appsscript.json`
4. Copy nội dung từng file vào Apps Script.
5. Chạy hàm `setupSystem()` lần đầu để tạo database sheet.
6. Deploy:
   - **Deploy → New deployment**
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: chọn theo nhu cầu nội bộ
7. Mở link Web App và đăng nhập bằng tài khoản mặc định.

---

## 7. Cách đưa lên GitHub

```bash
git init
git add .
git commit -m "Initial Sen Tai Thu CTV Affiliate System"
git branch -M main
git remote add origin https://github.com/<ten-tai-khoan>/<ten-repo>.git
git push -u origin main
```

Nếu dùng `clasp` để đồng bộ Apps Script:

```bash
npm install
gcloud auth application-default login
npx clasp login
npx clasp create --type sheets --title "Sen Tai Thu CTV Agent Ecosystem" --rootDir ./src
npx clasp push
```

---

## 8. Các việc cần thay trước khi vận hành thật

1. Thay 13 chi nhánh mẫu bằng tên, địa chỉ, quản lý thật.
2. Thay bảng sản phẩm mẫu bằng bảng giá thật của Sen Tài Thu.
3. Kiểm tra lại chính sách hoa hồng theo quyết định cuối cùng của TGĐ.
4. Đổi mật khẩu mặc định.
5. Chốt quyền truy cập Web App.
6. Bổ sung quy trình đối soát với TCKT trước khi payout.
7. Kết nối QR/Zalo/SMS nếu cần mở rộng.

---

## 9. Gợi ý nâng cấp giai đoạn 2

| Giai đoạn | Nâng cấp |
|---|---|
| 2.1 | Tạo QR cá nhân cho từng CTV |
| 2.2 | Form khách tự đăng ký qua link referral |
| 2.3 | Đồng bộ Zalo OA / SMS chăm sóc khách |
| 2.4 | Firebase Auth + Firestore để chịu tải tốt hơn |
| 2.5 | App mobile riêng cho CTV |
| 2.6 | Tự động cảnh báo gian lận nâng cao |
| 2.7 | Dashboard TTKD theo KPI 9 tỷ |

---

## 10. Nguyên tắc vận hành

> Đơn vị nào phát sinh doanh thu thì phải được ghi nhận.  
> Người nào kéo khách thì phải được theo dõi.  
> Hoa hồng chỉ được chi sau khi có đối soát.  
> Chính sách không nằm trong miệng người quản lý, mà nằm trong hệ thống.
