# SEN_TAI_THU_WORKFLOW

## 1. Luồng tổng thể

```text
1. Admin tạo Leader
2. Admin/Leader tạo CTV/Đại lý
3. Hệ thống sinh ReferralCode
4. CTV giới thiệu khách bằng mã/link/QR
5. Nhân sự hoặc CTV tạo lead
6. Khi khách mua dịch vụ/thẻ/liệu trình, tạo đơn hàng
7. Hệ thống ghi nhận chi nhánh phát sinh doanh thu
8. Hệ thống tính hoa hồng CTV theo chính sách
9. Hoa hồng vào trạng thái PENDING hoặc RISK_HOLD
10. Leader/Admin đối soát
11. Admin duyệt hoa hồng
12. CTV tạo yêu cầu payout
13. Admin duyệt chi trả
14. Hệ thống khóa hoa hồng đã chi
```

---

## 2. Quyền theo vai trò

| Vai trò | Quyền |
|---|---|
| Admin | Toàn quyền: tạo user, xem toàn bộ dữ liệu, duyệt hoa hồng, duyệt payout |
| Leader | Tạo CTV thuộc đội, xem lead/đơn/hoa hồng của đội, duyệt sơ bộ hoa hồng |
| CTV | Tạo lead, xem khách/đơn/hoa hồng của mình, tạo yêu cầu payout |
| Test | Dùng để kiểm thử như CTV |

---

## 3. Nguyên tắc ghi nhận doanh thu

Một đơn hàng hợp lệ cần đủ 4 trục:

| Trục | Ý nghĩa |
|---|---|
| Khách hàng | Ai mua |
| Sản phẩm | Mua gì |
| Chi nhánh | Doanh thu phát sinh tại đâu |
| CTV | Ai kéo khách |

Thiếu một trong bốn trục trên thì không nên payout tự động.

---

## 4. Nguyên tắc hoa hồng

Hoa hồng chỉ nên chi khi đủ điều kiện:

1. Khách có thật.
2. Đơn đã thanh toán.
3. Đơn không bị hủy/hoàn.
4. SĐT không trùng bất thường.
5. CTV không tự giới thiệu chính mình.
6. Chiết khấu không vượt ngưỡng rủi ro.
7. Đã qua thời gian giữ hoa hồng.
8. Được Leader/Admin duyệt.

---

## 5. Cảnh báo rủi ro đã có

| Cảnh báo | Ý nghĩa |
|---|---|
| TRÙNG SĐT NHIỀU CTV | Một số điện thoại xuất hiện ở nhiều CTV |
| CTV TỰ GIỚI THIỆU CHÍNH MÌNH | SĐT khách trùng SĐT CTV |
| CHIẾT KHẤU VƯỢT 15% | Có thể làm sai lợi nhuận hoặc phá chính sách |
| DOANH THU KHÔNG HỢP LỆ | Doanh thu thuần <= 0 |

---

## 6. Cơ chế phù hợp với Sen Tài Thu

### 6.1. Tách rõ 3 loại lợi ích

| Đối tượng | Lợi ích cần ghi nhận |
|---|---|
| CTV/Đại lý | Hoa hồng kéo khách |
| Chi nhánh | 3% ghi nhận phát sinh doanh thu |
| TTKD | KPI doanh thu tổng, tăng trưởng mạng lưới, chất lượng data |

### 6.2. Không để chi nhánh và CTV xung đột

Một đơn hàng có thể đồng thời ghi nhận:

```text
CTV kéo khách → hưởng hoa hồng theo cấp
Chi nhánh phục vụ → ghi nhận BranchSupportRate 3%
TTKD → ghi nhận vào KPI hệ thống
```

Như vậy không xảy ra tình trạng “ai cướp doanh thu của ai”.

---

## 7. Giai đoạn triển khai thực tế

### Giai đoạn 1: Nội bộ TTKD

- Admin tạo Leader.
- Leader tạo 10-30 CTV mẫu.
- Chạy thử với 1-2 chi nhánh.
- Kiểm tra công thức hoa hồng.
- Kiểm tra quy trình payout.

### Giai đoạn 2: Mở cho chi nhánh

- Mỗi chi nhánh có danh sách CTV riêng.
- Quản lý chi nhánh xác nhận đơn.
- TCKT đối soát cuối tuần.

### Giai đoạn 3: Scale toàn hệ thống

- QR riêng cho từng CTV.
- Form khách tự nhập.
- Zalo/SMS chăm sóc tự động.
- Dashboard KPI TTKD 9 tỷ.
- Firebase/App mobile nếu lượng CTV lớn.
