# DATABASE_SCHEMA - Sen Tài Thu CTV/Affiliate

## 1. SETTINGS

| Cột | Ý nghĩa |
|---|---|
| Key | Tên tham số |
| Value | Giá trị |
| Notes | Ghi chú |

Tham số mặc định:

| Key | Value | Ý nghĩa |
|---|---:|---|
| BRANCH_SUPPORT_RATE | 0.03 | Ghi nhận 3% cho chi nhánh phát sinh doanh thu |
| COMMISSION_HOLD_DAYS | 7 | Giữ hoa hồng 7 ngày để đối soát |
| MAX_DISCOUNT_RATE_WITHOUT_RISK | 0.15 | Chiết khấu vượt 15% bị cảnh báo |
| LUNCH_BENEFIT_PRICE | 10000 | Cơm trưa đồng hành 10K |
| LUNCH_BENEFIT_MAX_PER_MONTH | 8 | Tối đa 8 lần/tháng |
| TTKD_MONTHLY_TARGET | 9000000000 | KPI TTKD 9 tỷ |

---

## 2. USERS

Quản lý Admin, Leader, CTV, Test.

| Cột | Ý nghĩa |
|---|---|
| UserID | Mã người dùng |
| ReferralCode | Mã giới thiệu dùng cho QR/link |
| Username | Tên đăng nhập |
| PasswordHash | Mật khẩu đã băm SHA-256 |
| Salt | Muối băm mật khẩu |
| Role | ADMIN / LEADER / CTV / TEST |
| FullName | Họ tên |
| Phone | Số điện thoại |
| Email | Email |
| ParentUserID | Leader quản lý |
| BranchID | Chi nhánh mặc định |
| Status | ACTIVE / INACTIVE |
| Level | Mới / Bạc / Vàng / Kim Cương |
| CreatedAt | Ngày tạo |
| UpdatedAt | Ngày cập nhật |

---

## 3. BRANCHES

Quản lý 13 chi nhánh Sen Tài Thu.

| Cột | Ý nghĩa |
|---|---|
| BranchID | Mã chi nhánh |
| BranchName | Tên chi nhánh |
| Region | Khu vực |
| Address | Địa chỉ |
| Phone | Hotline |
| Manager | Quản lý chi nhánh |
| Status | ACTIVE / INACTIVE |
| Notes | Ghi chú |

---

## 4. PRODUCTS

Bảng giá sản phẩm/dịch vụ.

| Cột | Ý nghĩa |
|---|---|
| ProductID | Mã sản phẩm |
| ProductName | Tên sản phẩm |
| Category | TRIAL_COMBO / DICH_VU_LE / UPSELL / THE_LIEU_TRINH / THE_NAP_TIEN |
| Duration | Thời lượng/số buổi |
| ListedPrice | Giá niêm yết |
| Active | TRUE/FALSE |
| Notes | Ghi chú tư vấn |

---

## 5. CUSTOMERS

Lead/khách hàng do CTV kéo về.

| Cột | Ý nghĩa |
|---|---|
| CustomerID | Mã khách |
| FullName | Họ tên |
| Phone | Số điện thoại |
| Email | Email |
| DOB | Ngày sinh |
| Gender | Giới tính |
| Source | Nguồn data |
| ReferrerCode | Mã giới thiệu |
| AssignedCTV | CTV phụ trách |
| BranchID | Chi nhánh quan tâm |
| Status | LEAD / CUSTOMER / LOST |
| Notes | Ghi chú nhu cầu |
| CreatedAt | Ngày tạo |
| CreatedBy | Người tạo |

---

## 6. ORDERS

Doanh thu phát sinh.

| Cột | Ý nghĩa |
|---|---|
| OrderID | Mã đơn |
| OrderDate | Ngày phát sinh |
| CustomerID | Mã khách |
| CustomerName | Tên khách |
| CustomerPhone | SĐT khách |
| BranchID | Chi nhánh phát sinh doanh thu |
| ProductID | Mã sản phẩm |
| ProductName | Tên sản phẩm |
| Category | Nhóm sản phẩm |
| GrossAmount | Giá niêm yết |
| DiscountAmount | Chiết khấu |
| NetRevenue | Doanh thu thuần |
| PaymentStatus | PAID / UNPAID |
| OrderStatus | VALID / PENDING / CANCELLED |
| CTVUserID | CTV hưởng hoa hồng |
| LeaderUserID | Leader quản lý CTV |
| CreatedBy | Người tạo đơn |
| Notes | Ghi chú |
| CreatedAt | Ngày tạo |

---

## 7. COMMISSIONS

Hoa hồng phát sinh từ đơn hàng.

| Cột | Ý nghĩa |
|---|---|
| CommissionID | Mã hoa hồng |
| OrderID | Mã đơn hàng |
| CTVUserID | CTV hưởng hoa hồng |
| LeaderUserID | Leader quản lý |
| BranchID | Chi nhánh phát sinh |
| NetRevenue | Doanh thu tính hoa hồng |
| BaseRate | Tỷ lệ mua mới |
| RepurchaseRate | Tỷ lệ tái mua |
| TotalRate | Tổng tỷ lệ |
| CommissionAmount | Số tiền hoa hồng |
| BranchSupportRate | Tỷ lệ ghi nhận chi nhánh |
| BranchSupportAmount | Số tiền ghi nhận chi nhánh |
| Status | PENDING / RISK_HOLD / APPROVED / REJECTED / PAID |
| HoldUntil | Ngày hết giữ |
| ApprovedBy | Người duyệt |
| ApprovedAt | Ngày duyệt |
| PaidAt | Ngày chi |
| PayoutID | Mã đợt chi trả |
| RiskFlag | Cờ rủi ro |
| Notes | Ghi chú |
| CreatedAt | Ngày tạo |

---

## 8. PAYOUTS

Đối soát và chi trả.

| Cột | Ý nghĩa |
|---|---|
| PayoutID | Mã chi trả |
| RequestDate | Ngày yêu cầu |
| UserID | Người nhận |
| AmountRequested | Số tiền yêu cầu |
| AmountApproved | Số tiền đã duyệt |
| Method | BANK / CASH |
| AccountInfo | Thông tin nhận tiền |
| Status | REQUESTED / PAID / PARTIAL_PAID / REJECTED |
| ApprovedBy | Người duyệt |
| ApprovedAt | Ngày duyệt |
| PaidAt | Ngày chi |
| Notes | Ghi chú |

---

## 9. COMMISSION_POLICIES

Chính sách hoa hồng theo cấp bậc.

| Cột | Ý nghĩa |
|---|---|
| PolicyID | Mã chính sách |
| Level | Cấp bậc |
| MonthlyRevenueFrom | Doanh thu từ |
| MonthlyRevenueTo | Doanh thu đến; 0 nghĩa là không giới hạn |
| DirectRate | Tỷ lệ mua mới |
| RepurchaseRate | Tỷ lệ tái mua |
| MaxTotalRate | Trần tổng hoa hồng |
| Status | ACTIVE / INACTIVE |
| Notes | Ghi chú |

---

## 10. BENEFITS

Phúc lợi CTV, ví dụ Cơm Trưa Đồng Hành 10K.

| Cột | Ý nghĩa |
|---|---|
| BenefitID | Mã phúc lợi |
| UserID | CTV sử dụng |
| BenefitType | Loại phúc lợi |
| Month | Tháng áp dụng |
| QuantityUsed | Số lượt dùng |
| MaxQuantity | Định mức tối đa |
| UnitSubsidy | Giá áp dụng |
| Status | USED / CANCELLED |
| Notes | Ghi chú |
| CreatedAt | Ngày ghi nhận |
