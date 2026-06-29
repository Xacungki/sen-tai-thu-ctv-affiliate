/**
 * SEN TÀI THU - HỆ THỐNG QUẢN LÝ ĐẠI LÝ / CTV
 * Nền tảng: Google Apps Script + Google Sheet
 * Mục tiêu: quản lý CTV/Đại lý, mã giới thiệu, khách hàng, đơn hàng, hoa hồng, đối soát, payout.
 * Lưu ý: Không hard-code chính sách hoa hồng trong code; chỉnh tại sheet COMMISSION_POLICIES và SETTINGS.
 */

const APP = {
  NAME: 'Sen Tài Thu - Agent Ecosystem',
  VERSION: '1.0.0',
  TZ: 'Asia/Ho_Chi_Minh'
};

const SHEETS = {
  SETTINGS: 'SETTINGS',
  USERS: 'USERS',
  BRANCHES: 'BRANCHES',
  PRODUCTS: 'PRODUCTS',
  CUSTOMERS: 'CUSTOMERS',
  ORDERS: 'ORDERS',
  COMMISSIONS: 'COMMISSIONS',
  PAYOUTS: 'PAYOUTS',
  COMMISSION_POLICIES: 'COMMISSION_POLICIES',
  BENEFITS: 'BENEFITS',
  TASKS: 'TASKS',
  AUDIT_LOGS: 'AUDIT_LOGS'
};

const HEADERS = {
  [SHEETS.SETTINGS]: ['Key', 'Value', 'Notes'],
  [SHEETS.USERS]: [
    'UserID', 'ReferralCode', 'Username', 'PasswordHash', 'Salt', 'Role', 'FullName', 'Phone', 'Email',
    'ParentUserID', 'BranchID', 'Status', 'Level', 'CreatedAt', 'UpdatedAt'
  ],
  [SHEETS.BRANCHES]: [
    'BranchID', 'BranchName', 'Region', 'Address', 'Phone', 'Manager', 'Status', 'Notes'
  ],
  [SHEETS.PRODUCTS]: [
    'ProductID', 'ProductName', 'Category', 'Duration', 'ListedPrice', 'Active', 'Notes'
  ],
  [SHEETS.CUSTOMERS]: [
    'CustomerID', 'FullName', 'Phone', 'Email', 'DOB', 'Gender', 'Source', 'ReferrerCode',
    'AssignedCTV', 'BranchID', 'Status', 'Notes', 'CreatedAt', 'CreatedBy'
  ],
  [SHEETS.ORDERS]: [
    'OrderID', 'OrderDate', 'CustomerID', 'CustomerName', 'CustomerPhone', 'BranchID',
    'ProductID', 'ProductName', 'Category', 'GrossAmount', 'DiscountAmount', 'NetRevenue',
    'PaymentStatus', 'OrderStatus', 'CTVUserID', 'LeaderUserID', 'CreatedBy', 'Notes', 'CreatedAt'
  ],
  [SHEETS.COMMISSIONS]: [
    'CommissionID', 'OrderID', 'CTVUserID', 'LeaderUserID', 'BranchID', 'NetRevenue',
    'BaseRate', 'RepurchaseRate', 'TotalRate', 'CommissionAmount', 'BranchSupportRate', 'BranchSupportAmount',
    'Status', 'HoldUntil', 'ApprovedBy', 'ApprovedAt', 'PaidAt', 'PayoutID', 'RiskFlag', 'Notes', 'CreatedAt'
  ],
  [SHEETS.PAYOUTS]: [
    'PayoutID', 'RequestDate', 'UserID', 'AmountRequested', 'AmountApproved', 'Method', 'AccountInfo',
    'Status', 'ApprovedBy', 'ApprovedAt', 'PaidAt', 'Notes'
  ],
  [SHEETS.COMMISSION_POLICIES]: [
    'PolicyID', 'Level', 'MonthlyRevenueFrom', 'MonthlyRevenueTo', 'DirectRate', 'RepurchaseRate', 'MaxTotalRate', 'Status', 'Notes'
  ],
  [SHEETS.BENEFITS]: [
    'BenefitID', 'UserID', 'BenefitType', 'Month', 'QuantityUsed', 'MaxQuantity', 'UnitSubsidy', 'Status', 'Notes', 'CreatedAt'
  ],
  [SHEETS.TASKS]: [
    'TaskID', 'TaskDate', 'Title', 'TaskType', 'AssigneeUserID', 'BranchID', 'DueDate', 'Status', 'Priority', 'Notes', 'CreatedBy', 'CreatedAt'
  ],
  [SHEETS.AUDIT_LOGS]: [
    'LogID', 'Time', 'UserID', 'Action', 'Entity', 'EntityID', 'Before', 'After'
  ]
};

const ROLE = {
  ADMIN: 'ADMIN',
  LEADER: 'LEADER',
  CTV: 'CTV',
  TEST: 'TEST'
};

function doGet() {
  return HtmlService
    .createTemplateFromFile('Index')
    .evaluate()
    .setTitle(APP.NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function setupSystem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(key => ensureSheet_(ss, SHEETS[key], HEADERS[SHEETS[key]]));
  seedSettings_();
  seedBranches_();
  seedProducts_();
  seedCommissionPolicies_();
  seedDefaultUsers_();
  autoResizeAll_();
  return ok_('Đã khởi tạo hệ thống Sen Tài Thu CTV/Đại lý.');
}

function authenticate(username, password) {
  setupIfEmpty_();
  username = String(username || '').trim();
  password = String(password || '');
  if (!username || !password) return fail_('Thiếu tên đăng nhập hoặc mật khẩu.');

  const users = readObjects_(SHEETS.USERS);
  const user = users.find(u => norm_(u.Username) === norm_(username));
  if (!user) return fail_('Sai tài khoản hoặc mật khẩu.');
  if (String(user.Status).toUpperCase() !== 'ACTIVE') return fail_('Tài khoản chưa hoạt động hoặc đã bị khóa.');

  const inputHash = hashPassword_(password, user.Salt);
  if (inputHash !== user.PasswordHash) return fail_('Sai tài khoản hoặc mật khẩu.');

  const safeUser = publicUser_(user);
  audit_(safeUser.UserID, 'LOGIN', 'USERS', safeUser.UserID, '', JSON.stringify({ Username: safeUser.Username }));
  return { ok: true, user: safeUser, app: APP };
}

function getAppData(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!user) return fail_('Phiên đăng nhập không hợp lệ.');
  const dashboard = getDashboard(user);
  return {
    ok: true,
    app: APP,
    user,
    settings: getSettings_(),
    branches: readObjects_(SHEETS.BRANCHES).filter(r => r.Status !== 'INACTIVE'),
    products: readObjects_(SHEETS.PRODUCTS).filter(r => String(r.Active).toUpperCase() === 'TRUE'),
    policies: readObjects_(SHEETS.COMMISSION_POLICIES).filter(r => String(r.Status).toUpperCase() === 'ACTIVE'),
    customers: listCustomers(user).items,
    orders: listOrders(user).items,
    commissions: listCommissions(user).items,
    payouts: listPayouts(user).items,
    users: listUsers(user).items,
    benefits: listBenefits(user).items,
    dashboard: dashboard.data
  };
}

function listUsers(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.USERS).map(publicUser_);
  if (!isAdmin_(user)) {
    if (isLeader_(user)) items = items.filter(u => u.ParentUserID === user.UserID || u.UserID === user.UserID);
    else items = items.filter(u => u.UserID === user.UserID);
  }
  return { ok: true, items };
}

function createUser(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!isAdmin_(user) && !isLeader_(user)) return fail_('Chỉ Admin hoặc Leader được tạo CTV/Đại lý.');

  payload = payload || {};
  const username = String(payload.Username || payload.username || '').trim();
  const role = String(payload.Role || payload.role || ROLE.CTV).toUpperCase();
  const fullName = String(payload.FullName || payload.fullName || username).trim();
  const phone = cleanPhone_(payload.Phone || payload.phone || '');
  const email = String(payload.Email || payload.email || '').trim();
  const branchId = String(payload.BranchID || payload.branchId || '').trim();
  const parentUserId = isLeader_(user) ? user.UserID : String(payload.ParentUserID || payload.parentUserId || '').trim();
  const level = String(payload.Level || payload.level || 'Mới').trim();
  const password = String(payload.Password || payload.password || '123456');

  if (!username) return fail_('Thiếu username.');
  if (![ROLE.ADMIN, ROLE.LEADER, ROLE.CTV, ROLE.TEST].includes(role)) return fail_('Role không hợp lệ.');
  if (isLeader_(user) && role !== ROLE.CTV) return fail_('Leader chỉ được tạo tài khoản CTV.');

  const users = readObjects_(SHEETS.USERS);
  if (users.some(u => norm_(u.Username) === norm_(username))) return fail_('Username đã tồn tại.');
  if (phone && users.some(u => cleanPhone_(u.Phone) === phone)) return fail_('Số điện thoại đã tồn tại.');

  const salt = Utilities.getUuid().slice(0, 8);
  const now = now_();
  const userId = makeId_('U');
  const referralCode = makeReferralCode_(username, userId);
  appendObject_(SHEETS.USERS, {
    UserID: userId,
    ReferralCode: referralCode,
    Username: username,
    PasswordHash: hashPassword_(password, salt),
    Salt: salt,
    Role: role,
    FullName: fullName,
    Phone: phone,
    Email: email,
    ParentUserID: parentUserId,
    BranchID: branchId,
    Status: 'ACTIVE',
    Level: level,
    CreatedAt: now,
    UpdatedAt: now
  });

  audit_(user.UserID, 'CREATE_USER', 'USERS', userId, '', JSON.stringify({ Username: username, Role: role }));
  return ok_('Đã tạo tài khoản.', publicUser_(getById_(SHEETS.USERS, 'UserID', userId)));
}

function changePassword(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  payload = payload || {};
  const targetUserId = String(payload.UserID || user.UserID);
  if (targetUserId !== user.UserID && !isAdmin_(user)) return fail_('Chỉ Admin được đổi mật khẩu cho người khác.');
  const newPassword = String(payload.NewPassword || '').trim();
  if (newPassword.length < 6) return fail_('Mật khẩu mới tối thiểu 6 ký tự.');

  const target = getById_(SHEETS.USERS, 'UserID', targetUserId);
  if (!target) return fail_('Không tìm thấy tài khoản.');
  const salt = Utilities.getUuid().slice(0, 8);
  updateById_(SHEETS.USERS, 'UserID', targetUserId, {
    PasswordHash: hashPassword_(newPassword, salt),
    Salt: salt,
    UpdatedAt: now_()
  });
  audit_(user.UserID, 'CHANGE_PASSWORD', 'USERS', targetUserId, '', '');
  return ok_('Đã đổi mật khẩu.');
}

function createCustomer(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!user) return fail_('Phiên đăng nhập không hợp lệ.');
  payload = payload || {};
  const phone = cleanPhone_(payload.Phone || payload.phone || '');
  const fullName = String(payload.FullName || payload.fullName || '').trim();
  if (!phone) return fail_('Thiếu số điện thoại khách hàng.');
  if (!fullName) return fail_('Thiếu họ tên khách hàng.');

  const customers = readObjects_(SHEETS.CUSTOMERS);
  const duplicate = customers.find(c => cleanPhone_(c.Phone) === phone);
  if (duplicate) return ok_('Khách hàng đã tồn tại. Đã trả về hồ sơ hiện có.', duplicate);

  const ctvId = resolveCtvId_(payload.AssignedCTV || payload.assignedCTV || user.UserID, user);
  const ctv = getById_(SHEETS.USERS, 'UserID', ctvId);
  const branchId = String(payload.BranchID || payload.branchId || user.BranchID || '').trim();
  const row = {
    CustomerID: makeId_('KH'),
    FullName: fullName,
    Phone: phone,
    Email: String(payload.Email || payload.email || '').trim(),
    DOB: String(payload.DOB || payload.dob || '').trim(),
    Gender: String(payload.Gender || payload.gender || '').trim(),
    Source: String(payload.Source || payload.source || 'CTV/Đại lý').trim(),
    ReferrerCode: ctv ? ctv.ReferralCode : '',
    AssignedCTV: ctvId,
    BranchID: branchId,
    Status: String(payload.Status || payload.status || 'LEAD').toUpperCase(),
    Notes: String(payload.Notes || payload.notes || '').trim(),
    CreatedAt: now_(),
    CreatedBy: user.UserID
  };
  appendObject_(SHEETS.CUSTOMERS, row);
  audit_(user.UserID, 'CREATE_CUSTOMER', 'CUSTOMERS', row.CustomerID, '', JSON.stringify(row));
  return ok_('Đã tạo lead/khách hàng.', row);
}

function createOrder(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!user) return fail_('Phiên đăng nhập không hợp lệ.');
  payload = payload || {};

  const customerId = String(payload.CustomerID || payload.customerId || '').trim();
  const productId = String(payload.ProductID || payload.productId || '').trim();
  const branchId = String(payload.BranchID || payload.branchId || user.BranchID || '').trim();
  if (!customerId) return fail_('Thiếu khách hàng.');
  if (!productId) return fail_('Thiếu sản phẩm/dịch vụ.');
  if (!branchId) return fail_('Thiếu chi nhánh phát sinh doanh thu.');

  const customer = getById_(SHEETS.CUSTOMERS, 'CustomerID', customerId);
  const product = getById_(SHEETS.PRODUCTS, 'ProductID', productId);
  if (!customer) return fail_('Không tìm thấy khách hàng.');
  if (!product) return fail_('Không tìm thấy sản phẩm/dịch vụ.');

  const ctvId = resolveCtvId_(payload.CTVUserID || payload.ctvUserId || customer.AssignedCTV || user.UserID, user);
  const ctv = getById_(SHEETS.USERS, 'UserID', ctvId);
  if (!ctv) return fail_('Không tìm thấy CTV/Đại lý hưởng hoa hồng.');
  const leaderUserId = ctv.ParentUserID || '';

  const grossAmount = toNumber_(payload.GrossAmount || payload.grossAmount || product.ListedPrice);
  const discountAmount = toNumber_(payload.DiscountAmount || payload.discountAmount || 0);
  const netRevenue = Math.max(0, grossAmount - discountAmount);
  if (netRevenue <= 0) return fail_('Doanh thu thuần phải lớn hơn 0.');

  const orderDate = payload.OrderDate || payload.orderDate || today_();
  const orderId = makeId_('DH');
  const isRepurchase = isRepurchase_(customerId);
  const policy = getPolicyForMonthlyRevenue_(ctvId, orderDate, netRevenue);
  const commissionCalc = calculateCommission_(netRevenue, policy, isRepurchase);
  const branchSupportRate = toNumber_(getSetting_('BRANCH_SUPPORT_RATE', 0.03));
  const holdDays = parseInt(getSetting_('COMMISSION_HOLD_DAYS', 7), 10);
  const risk = detectRisk_(customer, ctv, grossAmount, discountAmount, netRevenue);

  const order = {
    OrderID: orderId,
    OrderDate: orderDate,
    CustomerID: customer.CustomerID,
    CustomerName: customer.FullName,
    CustomerPhone: customer.Phone,
    BranchID: branchId,
    ProductID: product.ProductID,
    ProductName: product.ProductName,
    Category: product.Category,
    GrossAmount: grossAmount,
    DiscountAmount: discountAmount,
    NetRevenue: netRevenue,
    PaymentStatus: String(payload.PaymentStatus || payload.paymentStatus || 'PAID').toUpperCase(),
    OrderStatus: String(payload.OrderStatus || payload.orderStatus || 'VALID').toUpperCase(),
    CTVUserID: ctvId,
    LeaderUserID: leaderUserId,
    CreatedBy: user.UserID,
    Notes: String(payload.Notes || payload.notes || '').trim(),
    CreatedAt: now_()
  };
  appendObject_(SHEETS.ORDERS, order);

  const commission = {
    CommissionID: makeId_('HH'),
    OrderID: orderId,
    CTVUserID: ctvId,
    LeaderUserID: leaderUserId,
    BranchID: branchId,
    NetRevenue: netRevenue,
    BaseRate: commissionCalc.baseRate,
    RepurchaseRate: commissionCalc.repurchaseRate,
    TotalRate: commissionCalc.totalRate,
    CommissionAmount: commissionCalc.amount,
    BranchSupportRate: branchSupportRate,
    BranchSupportAmount: Math.round(netRevenue * branchSupportRate),
    Status: risk ? 'RISK_HOLD' : 'PENDING',
    HoldUntil: addDays_(new Date(), holdDays),
    ApprovedBy: '',
    ApprovedAt: '',
    PaidAt: '',
    PayoutID: '',
    RiskFlag: risk,
    Notes: policy.Level + (isRepurchase ? ' | tái mua' : ' | mua mới'),
    CreatedAt: now_()
  };
  appendObject_(SHEETS.COMMISSIONS, commission);

  updateById_(SHEETS.CUSTOMERS, 'CustomerID', customerId, { Status: 'CUSTOMER' });
  audit_(user.UserID, 'CREATE_ORDER', 'ORDERS', orderId, '', JSON.stringify({ order, commission }));
  return ok_('Đã tạo đơn hàng và ghi nhận hoa hồng.', { order, commission });
}

function approveCommission(commissionId, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!isAdmin_(user) && !isLeader_(user)) return fail_('Chỉ Admin/Leader được duyệt hoa hồng.');
  const c = getById_(SHEETS.COMMISSIONS, 'CommissionID', commissionId);
  if (!c) return fail_('Không tìm thấy hoa hồng.');
  if (isLeader_(user) && c.LeaderUserID !== user.UserID) return fail_('Leader chỉ được duyệt CTV thuộc đội mình.');
  if (String(c.Status).toUpperCase() === 'PAID') return fail_('Hoa hồng đã chi trả.');
  updateById_(SHEETS.COMMISSIONS, 'CommissionID', commissionId, {
    Status: 'APPROVED', ApprovedBy: user.UserID, ApprovedAt: now_()
  });
  audit_(user.UserID, 'APPROVE_COMMISSION', 'COMMISSIONS', commissionId, JSON.stringify(c), 'APPROVED');
  return ok_('Đã duyệt hoa hồng.');
}

function rejectCommission(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!isAdmin_(user) && !isLeader_(user)) return fail_('Chỉ Admin/Leader được từ chối hoa hồng.');
  payload = payload || {};
  const commissionId = String(payload.CommissionID || payload.commissionId || '').trim();
  const note = String(payload.Notes || payload.notes || 'Không hợp lệ').trim();
  const c = getById_(SHEETS.COMMISSIONS, 'CommissionID', commissionId);
  if (!c) return fail_('Không tìm thấy hoa hồng.');
  if (String(c.Status).toUpperCase() === 'PAID') return fail_('Không thể từ chối hoa hồng đã chi trả.');
  updateById_(SHEETS.COMMISSIONS, 'CommissionID', commissionId, {
    Status: 'REJECTED', ApprovedBy: user.UserID, ApprovedAt: now_(), Notes: c.Notes + ' | Từ chối: ' + note
  });
  audit_(user.UserID, 'REJECT_COMMISSION', 'COMMISSIONS', commissionId, JSON.stringify(c), note);
  return ok_('Đã từ chối hoa hồng.');
}

function createPayoutRequest(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!user) return fail_('Phiên đăng nhập không hợp lệ.');
  payload = payload || {};
  const targetUserId = isAdmin_(user) ? String(payload.UserID || user.UserID) : user.UserID;
  const amount = toNumber_(payload.AmountRequested || payload.amount || 0);
  if (amount <= 0) return fail_('Số tiền yêu cầu chi trả phải lớn hơn 0.');
  const wallet = getWallet_(targetUserId);
  if (amount > wallet.available) return fail_('Số tiền yêu cầu vượt quá số dư hoa hồng đã duyệt.');

  const row = {
    PayoutID: makeId_('CT'),
    RequestDate: now_(),
    UserID: targetUserId,
    AmountRequested: amount,
    AmountApproved: '',
    Method: String(payload.Method || payload.method || 'BANK').toUpperCase(),
    AccountInfo: String(payload.AccountInfo || payload.accountInfo || '').trim(),
    Status: 'REQUESTED',
    ApprovedBy: '',
    ApprovedAt: '',
    PaidAt: '',
    Notes: String(payload.Notes || payload.notes || '').trim()
  };
  appendObject_(SHEETS.PAYOUTS, row);
  audit_(user.UserID, 'CREATE_PAYOUT_REQUEST', 'PAYOUTS', row.PayoutID, '', JSON.stringify(row));
  return ok_('Đã tạo yêu cầu chi trả.', row);
}

function approvePayout(payoutId, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!isAdmin_(user)) return fail_('Chỉ Admin được duyệt chi trả.');
  const p = getById_(SHEETS.PAYOUTS, 'PayoutID', payoutId);
  if (!p) return fail_('Không tìm thấy yêu cầu chi trả.');
  if (String(p.Status).toUpperCase() !== 'REQUESTED') return fail_('Yêu cầu không ở trạng thái chờ duyệt.');
  const amount = toNumber_(p.AmountRequested);
  const wallet = getWallet_(p.UserID);
  if (amount > wallet.available) return fail_('Số dư hiện tại không đủ để duyệt chi trả.');

  let remaining = amount;
  const commissions = readObjects_(SHEETS.COMMISSIONS)
    .filter(c => c.CTVUserID === p.UserID && String(c.Status).toUpperCase() === 'APPROVED' && !c.PayoutID)
    .sort((a, b) => new Date(a.CreatedAt) - new Date(b.CreatedAt));

  commissions.forEach(c => {
    if (remaining <= 0) return;
    const value = toNumber_(c.CommissionAmount);
    if (value <= remaining) {
      updateById_(SHEETS.COMMISSIONS, 'CommissionID', c.CommissionID, {
        Status: 'PAID', PaidAt: now_(), PayoutID: payoutId
      });
      remaining -= value;
    }
  });

  updateById_(SHEETS.PAYOUTS, 'PayoutID', payoutId, {
    AmountApproved: amount - remaining,
    Status: remaining > 0 ? 'PARTIAL_PAID' : 'PAID',
    ApprovedBy: user.UserID,
    ApprovedAt: now_(),
    PaidAt: now_()
  });
  audit_(user.UserID, 'APPROVE_PAYOUT', 'PAYOUTS', payoutId, JSON.stringify(p), JSON.stringify({ paid: amount - remaining }));
  return ok_('Đã duyệt chi trả.');
}

function recordBenefitUsage(payload, currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  if (!user) return fail_('Phiên đăng nhập không hợp lệ.');
  payload = payload || {};
  const targetUserId = isAdmin_(user) || isLeader_(user) ? String(payload.UserID || user.UserID) : user.UserID;
  const month = String(payload.Month || monthKey_(new Date())).trim();
  const benefitType = String(payload.BenefitType || 'COM_TRUA_DONG_HANH_10K').trim();
  const maxQty = parseInt(getSetting_('LUNCH_BENEFIT_MAX_PER_MONTH', 8), 10);
  const unitSubsidy = toNumber_(getSetting_('LUNCH_BENEFIT_PRICE', 10000));
  const list = readObjects_(SHEETS.BENEFITS).filter(b => b.UserID === targetUserId && b.Month === month && b.BenefitType === benefitType);
  const used = list.reduce((s, b) => s + toNumber_(b.QuantityUsed), 0);
  if (used >= maxQty) return fail_('CTV đã dùng hết định mức phúc lợi tháng này.');

  const row = {
    BenefitID: makeId_('PL'),
    UserID: targetUserId,
    BenefitType: benefitType,
    Month: month,
    QuantityUsed: 1,
    MaxQuantity: maxQty,
    UnitSubsidy: unitSubsidy,
    Status: 'USED',
    Notes: String(payload.Notes || '').trim(),
    CreatedAt: now_()
  };
  appendObject_(SHEETS.BENEFITS, row);
  audit_(user.UserID, 'RECORD_BENEFIT', 'BENEFITS', row.BenefitID, '', JSON.stringify(row));
  return ok_('Đã ghi nhận phúc lợi CTV.', row);
}

function listCustomers(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.CUSTOMERS);
  if (isCtv_(user)) items = items.filter(x => x.AssignedCTV === user.UserID);
  if (isLeader_(user)) {
    const ids = teamIds_(user.UserID);
    items = items.filter(x => ids.includes(x.AssignedCTV));
  }
  return { ok: true, items: withBranchAndCtv_(items) };
}

function listOrders(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.ORDERS);
  if (isCtv_(user)) items = items.filter(x => x.CTVUserID === user.UserID);
  if (isLeader_(user)) {
    const ids = teamIds_(user.UserID);
    items = items.filter(x => ids.includes(x.CTVUserID));
  }
  return { ok: true, items: withBranchAndCtv_(items) };
}

function listCommissions(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.COMMISSIONS);
  if (isCtv_(user)) items = items.filter(x => x.CTVUserID === user.UserID);
  if (isLeader_(user)) {
    const ids = teamIds_(user.UserID);
    items = items.filter(x => ids.includes(x.CTVUserID));
  }
  return { ok: true, items: withBranchAndCtv_(items) };
}

function listPayouts(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.PAYOUTS);
  if (isCtv_(user)) items = items.filter(x => x.UserID === user.UserID);
  if (isLeader_(user)) {
    const ids = teamIds_(user.UserID);
    items = items.filter(x => ids.includes(x.UserID));
  }
  return { ok: true, items };
}

function listBenefits(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  let items = readObjects_(SHEETS.BENEFITS);
  if (isCtv_(user)) items = items.filter(x => x.UserID === user.UserID);
  if (isLeader_(user)) {
    const ids = teamIds_(user.UserID);
    items = items.filter(x => ids.includes(x.UserID));
  }
  return { ok: true, items };
}

function getDashboard(currentUser) {
  const user = normalizeCurrentUser_(currentUser);
  const orders = listOrders(user).items;
  const commissions = listCommissions(user).items;
  const customers = listCustomers(user).items;
  const users = listUsers(user).items;
  const today = today_();
  const month = monthKey_(new Date());

  const monthOrders = orders.filter(o => String(o.OrderDate).slice(0, 7) === month);
  const todayOrders = orders.filter(o => String(o.OrderDate).slice(0, 10) === today);
  const paidOrders = orders.filter(o => String(o.PaymentStatus).toUpperCase() === 'PAID' && String(o.OrderStatus).toUpperCase() === 'VALID');

  const data = {
    totalCustomers: customers.length,
    totalCtv: users.filter(u => u.Role === ROLE.CTV).length,
    todayRevenue: sum_(todayOrders, 'NetRevenue'),
    monthRevenue: sum_(monthOrders, 'NetRevenue'),
    totalRevenue: sum_(paidOrders, 'NetRevenue'),
    pendingCommission: sum_(commissions.filter(c => ['PENDING', 'RISK_HOLD'].includes(String(c.Status).toUpperCase())), 'CommissionAmount'),
    approvedCommission: sum_(commissions.filter(c => String(c.Status).toUpperCase() === 'APPROVED'), 'CommissionAmount'),
    paidCommission: sum_(commissions.filter(c => String(c.Status).toUpperCase() === 'PAID'), 'CommissionAmount'),
    riskCount: commissions.filter(c => c.RiskFlag).length,
    branchRevenue: groupSum_(orders, 'BranchID', 'NetRevenue'),
    ctvRevenue: groupSum_(orders, 'CTVUserID', 'NetRevenue'),
    wallet: user ? getWallet_(user.UserID) : { available: 0, pending: 0, paid: 0 }
  };
  return { ok: true, data };
}

function getWallet_(userId) {
  const rows = readObjects_(SHEETS.COMMISSIONS).filter(c => c.CTVUserID === userId);
  return {
    pending: sum_(rows.filter(c => ['PENDING', 'RISK_HOLD'].includes(String(c.Status).toUpperCase())), 'CommissionAmount'),
    available: sum_(rows.filter(c => String(c.Status).toUpperCase() === 'APPROVED' && !c.PayoutID), 'CommissionAmount'),
    paid: sum_(rows.filter(c => String(c.Status).toUpperCase() === 'PAID'), 'CommissionAmount')
  };
}

function getPolicyForMonthlyRevenue_(ctvId, orderDate, plusRevenue) {
  const month = String(orderDate).slice(0, 7);
  const monthlyRevenue = getMonthlyRevenue_(ctvId, month) + toNumber_(plusRevenue || 0);
  const policies = readObjects_(SHEETS.COMMISSION_POLICIES)
    .filter(p => String(p.Status).toUpperCase() === 'ACTIVE')
    .sort((a, b) => toNumber_(b.MonthlyRevenueFrom) - toNumber_(a.MonthlyRevenueFrom));
  return policies.find(p => monthlyRevenue >= toNumber_(p.MonthlyRevenueFrom) && (toNumber_(p.MonthlyRevenueTo) <= 0 || monthlyRevenue < toNumber_(p.MonthlyRevenueTo))) || policies[policies.length - 1];
}

function getMonthlyRevenue_(ctvId, month) {
  return sum_(readObjects_(SHEETS.ORDERS).filter(o => {
    return o.CTVUserID === ctvId &&
      String(o.OrderDate).slice(0, 7) === month &&
      String(o.PaymentStatus).toUpperCase() === 'PAID' &&
      String(o.OrderStatus).toUpperCase() === 'VALID';
  }), 'NetRevenue');
}

function calculateCommission_(netRevenue, policy, isRepurchase) {
  const baseRate = toNumber_(policy.DirectRate);
  const repurchaseRate = isRepurchase ? toNumber_(policy.RepurchaseRate) : 0;
  const maxRate = toNumber_(policy.MaxTotalRate) || baseRate + repurchaseRate;
  const totalRate = Math.min(baseRate + repurchaseRate, maxRate);
  return {
    baseRate,
    repurchaseRate,
    totalRate,
    amount: Math.round(toNumber_(netRevenue) * totalRate)
  };
}

function isRepurchase_(customerId) {
  return readObjects_(SHEETS.ORDERS).some(o => o.CustomerID === customerId && String(o.PaymentStatus).toUpperCase() === 'PAID');
}

function detectRisk_(customer, ctv, grossAmount, discountAmount, netRevenue) {
  const flags = [];
  const allCustomers = readObjects_(SHEETS.CUSTOMERS);
  const samePhone = allCustomers.filter(c => cleanPhone_(c.Phone) === cleanPhone_(customer.Phone));
  const assignedCtvSet = Array.from(new Set(samePhone.map(c => c.AssignedCTV).filter(Boolean)));
  if (assignedCtvSet.length > 1) flags.push('TRÙNG SĐT NHIỀU CTV');
  if (cleanPhone_(customer.Phone) && cleanPhone_(customer.Phone) === cleanPhone_(ctv.Phone)) flags.push('CTV TỰ GIỚI THIỆU CHÍNH MÌNH');
  if (toNumber_(grossAmount) > 0 && toNumber_(discountAmount) / toNumber_(grossAmount) > 0.15) flags.push('CHIẾT KHẤU VƯỢT 15%');
  if (toNumber_(netRevenue) <= 0) flags.push('DOANH THU KHÔNG HỢP LỆ');
  return flags.join('; ');
}

function resolveCtvId_(input, currentUser) {
  if (!input) return currentUser.UserID;
  const val = String(input).trim();
  const users = readObjects_(SHEETS.USERS);
  const found = users.find(u => u.UserID === val || u.ReferralCode === val || norm_(u.Username) === norm_(val));
  const targetId = found ? found.UserID : val;
  if (isCtv_(currentUser)) return currentUser.UserID;
  if (isLeader_(currentUser)) {
    const ids = teamIds_(currentUser.UserID);
    return ids.includes(targetId) ? targetId : currentUser.UserID;
  }
  return targetId;
}

function withBranchAndCtv_(items) {
  const branches = indexBy_(readObjects_(SHEETS.BRANCHES), 'BranchID');
  const users = indexBy_(readObjects_(SHEETS.USERS).map(publicUser_), 'UserID');
  return items.map(x => Object.assign({}, x, {
    BranchName: branches[x.BranchID] ? branches[x.BranchID].BranchName : x.BranchID,
    CTVName: users[x.CTVUserID || x.AssignedCTV] ? users[x.CTVUserID || x.AssignedCTV].FullName : (x.CTVUserID || x.AssignedCTV || ''),
    UserName: users[x.UserID] ? users[x.UserID].FullName : (x.UserID || '')
  }));
}

function normalizeCurrentUser_(currentUser) {
  if (!currentUser || !currentUser.UserID) return null;
  const u = getById_(SHEETS.USERS, 'UserID', currentUser.UserID);
  return u ? publicUser_(u) : null;
}

function publicUser_(u) {
  if (!u) return null;
  return {
    UserID: u.UserID,
    ReferralCode: u.ReferralCode,
    Username: u.Username,
    Role: u.Role,
    FullName: u.FullName,
    Phone: u.Phone,
    Email: u.Email,
    ParentUserID: u.ParentUserID,
    BranchID: u.BranchID,
    Status: u.Status,
    Level: u.Level,
    CreatedAt: u.CreatedAt,
    UpdatedAt: u.UpdatedAt
  };
}

function isAdmin_(u) { return u && String(u.Role).toUpperCase() === ROLE.ADMIN; }
function isLeader_(u) { return u && String(u.Role).toUpperCase() === ROLE.LEADER; }
function isCtv_(u) { return u && [ROLE.CTV, ROLE.TEST].includes(String(u.Role).toUpperCase()); }

function teamIds_(leaderUserId) {
  return readObjects_(SHEETS.USERS).filter(u => u.ParentUserID === leaderUserId || u.UserID === leaderUserId).map(u => u.UserID);
}

function seedSettings_() {
  const rows = readObjects_(SHEETS.SETTINGS);
  if (rows.length) return;
  [
    ['BRANCH_SUPPORT_RATE', '0.03', 'Mức ghi nhận hỗ trợ/động lực cho chi nhánh phát sinh doanh thu.'],
    ['COMMISSION_HOLD_DAYS', '7', 'Số ngày giữ hoa hồng trước khi duyệt.'],
    ['MAX_DISCOUNT_RATE_WITHOUT_RISK', '0.15', 'Vượt mức này sẽ đưa hoa hồng vào RISK_HOLD.'],
    ['LUNCH_BENEFIT_PRICE', '10000', 'Cơm Trưa Đồng Hành 10K.'],
    ['LUNCH_BENEFIT_MAX_PER_MONTH', '8', 'Tối đa 8 lần/tháng/CTV.'],
    ['TTKD_MONTHLY_TARGET', '9000000000', 'KPI tháng của Trung tâm Kinh doanh.']
  ].forEach(r => appendRow_(SHEETS.SETTINGS, r));
}

function seedBranches_() {
  if (readObjects_(SHEETS.BRANCHES).length) return;
  const branches = [
    ['CN01', 'Sen Tài Thu - Chi nhánh 01', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN02', 'Sen Tài Thu - Chi nhánh 02', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN03', 'Sen Tài Thu - Chi nhánh 03', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN04', 'Sen Tài Thu - Chi nhánh 04', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN05', 'Sen Tài Thu - Chi nhánh 05', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN06', 'Sen Tài Thu - Chi nhánh 06', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN07', 'Sen Tài Thu - Chi nhánh 07', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN08', 'Sen Tài Thu - Chi nhánh 08', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN09', 'Sen Tài Thu - Chi nhánh 09', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN10', 'Sen Tài Thu - Chi nhánh 10', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN11', 'Sen Tài Thu - Chi nhánh 11', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN12', 'Sen Tài Thu - Chi nhánh 12', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.'],
    ['CN13', 'Sen Tài Thu - Chi nhánh 13', 'Hà Nội', 'Cập nhật địa chỉ thực tế', '', '', 'ACTIVE', 'Thay bằng tên chi nhánh thật.']
  ];
  branches.forEach(r => appendRow_(SHEETS.BRANCHES, r));
}

function seedProducts_() {
  if (readObjects_(SHEETS.PRODUCTS).length) return;
  const products = [
    ['SP001', 'Trial Combo - Trải nghiệm trị liệu', 'TRIAL_COMBO', '60 phút', 299000, true, 'Gói trải nghiệm để CTV dễ kéo khách mới.'],
    ['SP002', 'Massage trị liệu cổ vai gáy', 'DICH_VU_LE', '60 phút', 450000, true, 'Dịch vụ lẻ.'],
    ['SP003', 'Massage trị liệu toàn thân', 'DICH_VU_LE', '90 phút', 650000, true, 'Dịch vụ lẻ.'],
    ['SP004', 'Gói đá nóng thảo dược', 'UPSELL', '30 phút', 250000, true, 'Bán thêm tại chi nhánh.'],
    ['SP005', 'Thẻ chăm sóc sức khỏe 5 buổi', 'THE_LIEU_TRINH', '5 buổi', 3000000, true, 'Sản phẩm thẻ/liệu trình.'],
    ['SP006', 'Thẻ chăm sóc sức khỏe 10 buổi', 'THE_LIEU_TRINH', '10 buổi', 5500000, true, 'Sản phẩm thẻ/liệu trình.'],
    ['SP007', 'Liệu trình phục hồi cổ vai gáy', 'THE_LIEU_TRINH', '10 buổi', 7500000, true, 'Phù hợp nhóm văn phòng/đau mỏi mãn tính.'],
    ['SP008', 'Thẻ tôn vinh sức khỏe', 'THE_NAP_TIEN', 'Theo mốc nạp', 10000000, true, 'Dùng cho chương trình nạp thẻ/ưu đãi sâu.']
  ];
  products.forEach(r => appendRow_(SHEETS.PRODUCTS, r));
}

function seedCommissionPolicies_() {
  if (readObjects_(SHEETS.COMMISSION_POLICIES).length) return;
  const policies = [
    ['POL_NEW', 'Mới', 0, 20000000, 0.05, 0.00, 0.08, 'ACTIVE', 'CTV mới/đang kích hoạt: 5%-8%, dùng cho nhóm phúc lợi cộng đồng.'],
    ['POL_SILVER', 'Bạc', 20000000, 50000000, 0.09, 0.02, 0.11, 'ACTIVE', '20 đến dưới 50 triệu/tháng: 9% + 2% tái mua.'],
    ['POL_GOLD', 'Vàng', 50000000, 100000000, 0.10, 0.03, 0.13, 'ACTIVE', '50 đến dưới 100 triệu/tháng: 10% + 3% tái mua.'],
    ['POL_DIAMOND', 'Kim Cương', 100000000, 0, 0.12, 0.03, 0.15, 'ACTIVE', 'Từ 100 triệu/tháng: 12% + 3% tái mua, tối đa 15%.']
  ];
  policies.forEach(r => appendRow_(SHEETS.COMMISSION_POLICIES, r));
}

function seedDefaultUsers_() {
  const existing = readObjects_(SHEETS.USERS);
  if (existing.length) return;
  const now = now_();
  const defaults = [
    { id: 'U_ADMIN', username: 'Admin', role: ROLE.ADMIN, name: 'Quản trị hệ thống', level: 'Kim Cương', branch: '' },
    { id: 'U_LEADER', username: 'Leader', role: ROLE.LEADER, name: 'Trưởng nhóm CTV', level: 'Vàng', branch: 'CN01' },
    { id: 'U_CTV', username: 'CTV', role: ROLE.CTV, name: 'Cộng tác viên mẫu', level: 'Mới', branch: 'CN01', parent: 'U_LEADER' },
    { id: 'U_TEST', username: 'Test', role: ROLE.TEST, name: 'Tài khoản kiểm thử', level: 'Mới', branch: 'CN01', parent: 'U_LEADER' }
  ];
  defaults.forEach(d => {
    const salt = 'stt' + d.username.toLowerCase();
    appendObject_(SHEETS.USERS, {
      UserID: d.id,
      ReferralCode: makeReferralCode_(d.username, d.id),
      Username: d.username,
      PasswordHash: hashPassword_('123456', salt),
      Salt: salt,
      Role: d.role,
      FullName: d.name,
      Phone: '',
      Email: '',
      ParentUserID: d.parent || '',
      BranchID: d.branch,
      Status: 'ACTIVE',
      Level: d.level,
      CreatedAt: now,
      UpdatedAt: now
    });
  });
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  const currentHeaders = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), headers.length)).getValues()[0].slice(0, headers.length);
  const mismatch = headers.some((h, i) => currentHeaders[i] !== h);
  if (mismatch) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0f5132').setFontColor('#ffffff');
}

function setupIfEmpty_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(SHEETS.USERS) || readObjects_(SHEETS.USERS).length === 0) setupSystem();
}

function readObjects_(sheetName) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const headers = values.shift();
  return values.filter(r => r.some(v => v !== '')).map(r => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = r[i]);
    return obj;
  });
}

function appendObject_(sheetName, obj) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const headers = HEADERS[sheetName] || sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(headers.map(h => obj[h] !== undefined ? obj[h] : ''));
}

function appendRow_(sheetName, row) {
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName).appendRow(row);
}

function getById_(sheetName, idColumn, idValue) {
  return readObjects_(sheetName).find(o => String(o[idColumn]) === String(idValue));
}

function updateById_(sheetName, idColumn, idValue, patch) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const data = sh.getDataRange().getValues();
  const headers = data[0];
  const idIndex = headers.indexOf(idColumn);
  if (idIndex < 0) throw new Error('Missing id column ' + idColumn);
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][idIndex]) === String(idValue)) {
      Object.keys(patch).forEach(k => {
        const c = headers.indexOf(k);
        if (c >= 0) sh.getRange(r + 1, c + 1).setValue(patch[k]);
      });
      return true;
    }
  }
  return false;
}

function getSettings_() {
  const obj = {};
  readObjects_(SHEETS.SETTINGS).forEach(r => obj[r.Key] = r.Value);
  return obj;
}

function getSetting_(key, fallback) {
  const s = getSettings_();
  return s[key] !== undefined && s[key] !== '' ? s[key] : fallback;
}

function audit_(userId, action, entity, entityId, before, after) {
  try {
    appendObject_(SHEETS.AUDIT_LOGS, {
      LogID: makeId_('LOG'),
      Time: now_(),
      UserID: userId || '',
      Action: action,
      Entity: entity,
      EntityID: entityId,
      Before: before || '',
      After: after || ''
    });
  } catch (err) {
    console.warn('Audit failed', err);
  }
}

function autoResizeAll_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.values(SHEETS).forEach(name => {
    const sh = ss.getSheetByName(name);
    if (sh) sh.autoResizeColumns(1, Math.max(1, sh.getLastColumn()));
  });
}

function hashPassword_(password, salt) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password) + '|' + String(salt));
  return raw.map(b => ('0' + (b & 0xFF).toString(16)).slice(-2)).join('');
}

function makeId_(prefix) {
  const ts = Utilities.formatDate(new Date(), APP.TZ, 'yyyyMMddHHmmss');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return prefix + '-' + ts + '-' + rand;
}

function makeReferralCode_(username, userId) {
  return String(username || 'CTV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) + '-' + String(userId).replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase();
}

function cleanPhone_(v) { return String(v || '').replace(/[^0-9]/g, ''); }
function norm_(v) { return String(v || '').trim().toLowerCase(); }
function toNumber_(v) { const n = Number(String(v || 0).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
function sum_(items, field) { return items.reduce((s, x) => s + toNumber_(x[field]), 0); }
function today_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd'); }
function now_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd HH:mm:ss'); }
function monthKey_(date) { return Utilities.formatDate(date, APP.TZ, 'yyyy-MM'); }
function addDays_(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return Utilities.formatDate(d, APP.TZ, 'yyyy-MM-dd'); }
function ok_(message, data) { return { ok: true, message: message || 'OK', data: data || null }; }
function fail_(message) { return { ok: false, message: message || 'Không thực hiện được.' }; }

function indexBy_(items, key) {
  return items.reduce((m, x) => { m[x[key]] = x; return m; }, {});
}

function groupSum_(items, groupField, sumField) {
  return items.reduce((m, x) => {
    const k = x[groupField] || 'CHƯA XÁC ĐỊNH';
    m[k] = (m[k] || 0) + toNumber_(x[sumField]);
    return m;
  }, {});
}
