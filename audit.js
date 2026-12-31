// سجل المراجعة: كل تغيير في البيانات — مين عمله، وإمتى، وكان إيه وبقى إيه. محدش يقدر يعدّله أو يمسحه.
const AUDIT_TABLES = {
  spend_requests: 'طلبات الصرف', spend_request_lines: 'بنود الطلبات', treasury_movements: 'حركات الخزنة',
  treasury_accounts: 'حسابات الخزنة', direct_entries: 'القيود المالية', products: 'المنتجات', product_formula_lines: 'التركيبات', raw_materials: 'الخامات', deleted_formulas: 'التركيبات الممسوحة',
  batches: 'أوامر التصنيع', batch_lines: 'كميات الباتشات', batch_packages: 'عبوات الباتشات', batch_revisions: 'تعديلات الصالة',
  batch_revision_lines: 'كميات التعديلات', batch_revision_packages: 'عبوات التعديلات',
  customers: 'العملاء', sales_docs: 'عروض الأسعار والفواتير', sales_doc_lines: 'أصناف المستندات', exit_permits: 'أذون تسليم البضاعة', company_info: 'بيانات الشركة',
  packaging_items: 'مستلزمات التعبئة', stock_movements: 'حركات المخزن',
  employees: 'الموظفين', attendance: 'الحضور', payroll_adjustments: 'الحوافز والجزاءات', employee_advances: 'السلف',
  payrolls: 'كشوف المرتبات', payroll_lines: 'سطور الكشوف', advance_repayments: 'أقساط السلف', payroll_settings: 'إعدادات المرتبات', attendance_punches: 'البصمات', suppliers: 'الموردين',
  sales_reps: 'المناديب', rep_commissions: 'عمولات المناديب', rep_settlements: 'صرف العمولات', order_statuses: 'حالات الطلب', order_status_log: 'متابعة الطلبات',
  order_messages: 'رسايل الواتساب', print_backgrounds: 'خلفيات الطباعة', print_layouts: 'شكل الورق', sales_branches: 'الفروع', delivery_notes: 'أذون التسليم للفروع', delivery_note_lines: 'سطور أذون التسليم',
  price_list: 'قائمة الأسعار', rep_orders: 'طلبات المناديب', rep_order_lines: 'أصناف طلبات المناديب', rep_collections: 'بلاغات التحصيل',
  sample_requests: 'طلبات العينات', sample_request_lines: 'أصناف العينات', rep_complaints: 'الشكاوى والاستبدال', rep_complaint_lines: 'أصناف الشكاوى', sample_approvals: 'اعتماد العينات',
  stores: 'المخازن', stock_transfers: 'أذون التحويل', stock_transfer_lines: 'أصناف أذون التحويل', order_holds: 'الحجز من الجاهز', stock_orders: 'طلبات مخزن المصنع', stock_order_lines: 'أصناف طلبات مخزن المصنع', ready_counts: 'جرد المنتج التام', ready_count_lines: 'فروق جرد المنتج التام',
  product_packaging: 'تعبئة المنتجات', product_colors: 'ألوان المنتجات', color_prices: 'أسعار الألوان', leftovers: 'الرواكد', batch_leftovers: 'رواكد داخلة في باتشات', production_plans: 'خطط الإنتاج', production_plan_batches: 'باتشات الخطط', app_pins: 'باسورد فتح البرنامج', drum_lots: 'دفعات البراميل',
  debt_due_dates: 'مواعيد السداد', debt_followups: 'متابعة المديونيات', cheques: 'الشيكات', cheque_events: 'حركات الشيكات',
  purchase_receipts: 'استلام المشتريات', purchase_receipt_lines: 'أصناف استلام المشتريات',
  purchase_returns: 'مرتجعات للموردين', purchase_return_lines: 'أصناف مرتجعات الموردين',
  cash_journals: 'يومية الخزنة', cash_journal_lines: 'سطور يومية الخزنة', expense_items: 'بنود المصروفات', branch_transfers: 'تحويلات الفروع', fixed_assets: 'الأصول', partners: 'الشركاء',
  sales_doc_edits: 'تعديل الفواتير', sales_returns: 'المرتجعات', sales_return_lines: 'أصناف المرتجعات', branch_bills: 'الفواتير المجمّعة', branch_bill_invoices: 'فواتير المجمّعة',
  branch_orders: 'طلبات الفروع', branch_order_lines: 'أصناف طلبات الفروع', branch_order_adds: 'زيادات طلبات الفروع', branch_order_edits: 'تعديل طلبات الفروع', branch_returns: 'مرتجعات الفروع', branch_customer_map: 'ربط عملاء الفروع',
  rep_returns: 'مرتجعات المناديب', batch_closures: 'قفل الباتشات', batch_pack_adjustments: 'تسوية العبوات', batch_reviews: 'مراجعة ورق التصنيع',
  prod_portal_config: 'صفحة التصنيع على النت', prod_portal_log: 'دخول صفحة التصنيع', fin_portal_config: 'موبايل المالية', fin_portal_log: 'دخول موبايل المالية',
  profiles: 'المستخدمين', user_roles: 'الأدوار', auth_users: 'الباسوردات',
};
// (0.74.0) 6 مجموعات بدل زرار لكل جدول (كل جدول بيتسجل لازم يبقى في مجموعة — tests/test-supplier-returns.js بيتأكد)
const AUDIT_AREAS = [
  ['money', '💰 الخزنة والمشتريات', ['spend_requests', 'spend_request_lines', 'purchase_receipts', 'purchase_receipt_lines', 'purchase_returns', 'purchase_return_lines', 'suppliers', 'treasury_movements', 'treasury_accounts',
    'cash_journals', 'cash_journal_lines', 'direct_entries', 'expense_items', 'cheques', 'cheque_events', 'branch_transfers', 'fixed_assets', 'partners']],
  ['sales', '🧾 المبيعات والعملاء', ['sales_docs', 'sales_doc_lines', 'sales_doc_edits', 'exit_permits', 'sales_returns', 'sales_return_lines', 'customers', 'price_list', 'color_prices', 'order_status_log', 'order_messages', 'order_holds', 'debt_due_dates', 'debt_followups']],
  ['field', '🚗 المناديب والفروع', ['sales_reps', 'rep_orders', 'rep_order_lines', 'rep_collections', 'rep_returns', 'rep_commissions', 'rep_settlements', 'sample_requests', 'sample_request_lines', 'sample_approvals', 'rep_complaints', 'rep_complaint_lines',
    'sales_branches', 'branch_orders', 'branch_order_lines', 'branch_order_adds', 'branch_order_edits', 'branch_returns', 'branch_bills', 'branch_bill_invoices', 'branch_customer_map', 'delivery_notes', 'delivery_note_lines']],
  ['make', '🏭 التصنيع', ['batches', 'batch_lines', 'batch_packages', 'batch_revisions', 'batch_revision_lines', 'batch_revision_packages', 'batch_pack_adjustments', 'batch_reviews', 'batch_closures', 'batch_leftovers', 'leftovers',
    'products', 'product_formula_lines', 'deleted_formulas', 'product_packaging', 'product_colors', 'raw_materials', 'production_plans', 'production_plan_batches']],
  ['stock', '📦 المخزن', ['stock_movements', 'packaging_items', 'stock_transfers', 'stock_transfer_lines', 'stores', 'drum_lots', 'stock_orders', 'stock_order_lines', 'ready_counts', 'ready_count_lines']],
  ['admin', '👥 الموظفين والإعدادات', ['employees', 'attendance', 'attendance_punches', 'payroll_adjustments', 'employee_advances', 'advance_repayments', 'payrolls', 'payroll_lines', 'payroll_settings', 'profiles', 'user_roles', 'auth_users', 'app_pins',
    'company_info', 'print_backgrounds', 'print_layouts', 'order_statuses', 'prod_portal_config', 'prod_portal_log', 'fin_portal_config', 'fin_portal_log']],
];
// سطور العملية (أصناف الفاتورة، حركة المخزن بتاعتها…): بتتطوي تحت العملية نفسها
const auditDetail = t => /_lines$/.test(t) || ['batch_packages', 'batch_revision_packages', 'stock_movements', 'batch_leftovers', 'order_status_log', 'order_holds', 'production_plan_batches', 'drum_lots', 'cheque_events', 'branch_bill_invoices', 'exit_permits', 'attendance'].includes(t);
// المنتجات والتركيبات والتصنيع: لصاحب الشركة والمالية بس (sql/083 — السيرفر أصلًا مبيبعتهاش لمدير الحسابات)
const AUDIT_SECRET = new Set(AUDIT_AREAS.find(a => a[0] === 'make')[2]);
const AUDIT_FIELDS = {
  status: 'الحالة', amount: 'المبلغ', title: 'الوصف', supplier: 'المورد', note: 'ملاحظة', active: 'شغال', full_name: 'الاسم',
  name: 'الاسم', role: 'الدور', decision_note: 'سبب القرار', cancel_reason: 'سبب الإلغاء', wallet_number: 'رقم المحفظة',
  bank_name: 'البنك', account_name: 'اسم الحساب', account_number: 'رقم الحساب', paid_account_id: 'اتصرف من حساب رقم',
  eta_uuid: 'رقم المنظومة', transport: 'النقل', phone: 'تليفون', whatsapp: 'واتساب', address: 'العنوان', tax_reg_no: 'الرقم الضريبي', facebook: 'فيسبوك', instagram: 'إنستجرام', notes: 'ملاحظات',
  invoice_terms: 'شروط الفاتورة', quote_terms: 'شروط العرض', commercial_reg: 'السجل التجاري',
  monthly_salary: 'المرتب', job_title: 'الوظيفة', hire_date: 'تاريخ التعيين', overtime_hours: 'ساعات الإضافي', installment: 'القسط',
  reason: 'السبب', hours_per_day: 'ساعات اليوم', overtime_multiplier: 'معامل الإضافي', total_net: 'صافي الكشف', net: 'الصافي',
  opening_balance: 'الرصيد الافتتاحي', payment_method: 'طريقة الدفع', supplier_id: 'رقم المورد', opening: 'سلفة قديمة',
  device_user_id: 'رقم البصمة', shift_start: 'ميعاد الحضور', shift_end: 'ميعاد الانصراف', device_ip: 'عنوان جهاز البصمة', device_port: 'بورت الجهاز', device_comm_key: 'كلمة سر الاتصال',
  rep_id: 'رقم المندوب', rate_per_ton: 'العمولة على الطن', weight_kg: 'الوزن (كجم)', settlement_id: 'رقم الصرف', status_id: 'رقم الحالة', template: 'رسالة الواتساب',
  sort_order: 'الترتيب', body: 'نص الرسالة', branch_id: 'رقم الفرع', recipient: 'المستلم', driver_name: 'السائق', car_no: 'رقم السيارة', delivery_terms: 'شروط إذن التسليم',
  order_source: 'الطلب جه عن طريق', source_rep_id: 'رقم المندوب اللي جاب الطلب', batch_no: 'رقم التشغيلة', top_mm: 'المسافة من فوق (مم)', bottom_mm: 'المسافة من تحت (مم)', side_mm: 'المسافة من الجنب (مم)', image_kb: 'حجم الصورة (كيلو)',
  commission_pct: 'نسبة العمولة (%)', price: 'السعر', price_unit: 'السعر لـ', package_type: 'العبوة', unit_weight_kg: 'وزن العبوة', reject_reason: 'سبب الرفض',
  confirmed_amount: 'المبلغ اللي وصل', method: 'الطريقة', reference: 'رقم العملية', new_customer_name: 'عميل جديد', new_customer_phone: 'تليفون العميل الجديد', doc_id: 'رقم المستند',
  rep_cash_alert_days: 'أيام العهدة قبل التنبيه',
  customer_id: 'رقم العميل', sample_id: 'رقم طلب العينات', sample_request_id: 'من العينة رقم', sample_line_no: 'سطر العينة', prospect_name: 'عميل بيجرّب', prospect_phone: 'تليفون العميل اللي بيجرّب', status_note: 'ملاحظة الحالة', qty_text: 'الكمية', replacement: 'طلب استبدال', kind: 'النوع', item: 'الصنف',
  avg_cost: 'متوسط التكلفة', store: 'المخزن', min_qty_kg: 'حد التنبيه', min_qty: 'حد التنبيه', min_factory_kg: 'حد التنبيه في المصنع (قديم)', min_factory_qty: 'حد التنبيه في المصنع (قديم)',
  ordered_amount: 'مبلغ أمر الشراء', receipt_diff: 'فرق في الاستلام', receipt_ok_note: 'ملاحظة موافقة الفرق', receive_note: 'ملاحظة الاستلام', received_qty: 'المستلم', received_price: 'السعر الفعلي',
  received_stock: 'اللي دخل المخزن', requested_qty: 'المطلوب', issued_qty: 'اللي خرج', shortage_reason: 'سبب الناقص', issue_note: 'ملاحظة الخروج', close_reason: 'السبب', has_shortage: 'وصل ناقص',
  product_id: 'المنتج', colors_required: 'كل كود لازم يبقى متسجل', code: 'الكود', parts: 'الأكاسيد', swaps: 'البدل',
  credit_limit: 'حد الائتمان', credit_days: 'مدة السداد', alert_mode: 'نظام التنبيه', alert_day: 'يوم التنبيه', debt_alert_mode: 'نظام التنبيه العادي', debt_alert_day: 'يوم التنبيه العادي', statement_show: 'اللي بيظهر في كشف الحساب',
  due_date: 'الميعاد', next_date: 'الميعاد اللي اتفقوا عليه', cheque_no: 'رقم الشيك', bank: 'البنك', drawer: 'صاحب الشيك', bounces: 'مرات الارتداد', account_id: 'الحساب',
  // (sql/041) استلام المشتريات: تمام / مرتجع / استبدال
  request_id: 'رقم أمر الشراء', receipt_id: 'رقم الاستلام', line_no: 'سطر الصنف', ok_qty: 'وصل تمام', ret_qty: 'مرتجع', exch_qty: 'استبدال', stock_qty: 'دخل المخزن',
  // (sql/084) الأصول والشركاء والموقع
  category: 'نوع الأصل', serial: 'الموديل / المسلسل', qty: 'العدد', location: 'المكان', custodian: 'في عهدة', purchase_date: 'تاريخ الشراء', cost: 'التكلفة', salvage: 'قيمته في آخر العمر', life_months: 'العمر', start_month: 'أول شهر إهلاك',
  disposal_date: 'تاريخ الخروج', disposal_amount: 'تمن البيع', disposal_to: 'اتباع لـ', disposal_note: 'ملاحظة الخروج', void_reason: 'سبب الإلغاء', share_pct: 'نسبته في الأرباح', asset_id: 'الأصل', partner_id: 'الشريك',
  location_url: '📍 الموقع', new_customer_location: '📍 الموقع', print_prev_balance: 'المديونية السابقة على الفاتورة',
  value: 'القيمة', exchange_due: 'ميعاد الاستبدال', unit_size: 'حجم العبوة', goods_account: 'المورد عليه البضاعة لحد الاستلام', paid_offset: 'اتخصم من اللي لينا عند المورد',
};
// (الوقت ومين عمل التغيير ظاهرين في أعمدة السجل نفسه، والحساب اللي اتصرف منه ظاهر في حركة الخزنة اللي جنبه)
const AUDIT_SKIP = new Set(['updated_at', 'decided_at', 'paid_at', 'cancelled_at', 'decided_by', 'paid_by', 'cancelled_by', 'paid_account_id',
  'updated_by', 'disposal_movement_id', 'done_at', 'done_by', 'eta_by', 'eta_at', 'alerted_at', 'portal_uid',
  'formula_deleted_at', 'formula_deleted_by', 'formula_delete_reason', 'received_at', 'received_by', 'receipt_ok_at', 'receipt_ok_by', 'credit_at', 'issued_at', 'issued_by', 'closed_at', 'closed_by']);
// أسماء المنتجات والخامات (بدل أرقامها) — بتتحمل مع الصفحة لو الشخص مسموحله يشوفها
const AuditNames = { colors: new Map(), products: new Map(), materials: new Map(), batches: new Map(), revisions: new Map(), employees: new Map(), assets: new Map(), partners: new Map() };
const assetName = id => AuditNames.assets.get(Number(id)) || `أصل رقم ${id}`, partnerName = id => AuditNames.partners.get(Number(id)) || `شريك رقم ${id}`;
const employeeName = id => AuditNames.employees.get(Number(id)) || `موظف رقم ${id}`;
const ATT_AUDIT = { present: 'حاضر', absent: 'غايب', half: 'نص يوم', paid_leave: 'إجازة بأجر' };
const productName = id => AuditNames.products.get(Number(id)) || `منتج رقم ${id}`;
const materialName = id => AuditNames.materials.get(Number(id)) || `خامة رقم ${id}`;
const colorName = id => { const c = AuditNames.colors.get(Number(id)); return c ? `${productName(c.product_id)} — لون ${c.code}` : `لون رقم ${id}`; };   // (sql/091)
const batchName = id => 'باتش ' + (AuditNames.batches.get(Number(id)) || `(${id})`);
const revisionName = id => { const r = AuditNames.revisions.get(Number(id)); return r ? `${batchName(r.batch_id)} تعديل ${r.rev_no}` : `تعديل (${id})`; };

function auditValue(k, v) {
  if (k === 'colors_required') return v ? 'أيوه' : 'لأ';
  if (k === 'parts') return (v || []).map(x => `${materialName(x.material_id)} ${qtyText(x.qty_per_ton)} كجم/طن`).join(' + ') || 'من غير';
  if (k === 'swaps') return (v || []).map(x => `${materialName(x.to)} بدل ${materialName(x.from)}`).join('، ') || 'من غير';
  if (k === 'store') return storeLabel(v);          // (فاضي في التركيبة = مخزن المصنع)
  if (v == null || v === '') return '—';
  if (k === 'status' && ['active', 'sold', 'scrapped', 'void'].includes(v)) return ASSET_STATUS[v][0];
  if (k === 'asset_id') return assetName(v);
  if (k === 'partner_id') return partnerName(v);
  if (k === 'category') return ASSET_CATS[v] || v;
  if (k === 'life_months') return yearsText(Number(v));
  if (k === 'start_month') return monthLabel(v);
  if (k === 'purchase_date' || k === 'disposal_date') return fmtDate(v);
  if (k === 'share_pct') return qtyText(v) + '%';
  if (k === 'statement_show') return STATEMENT_PARTS.filter(([p]) => String(v).includes(p)).map(([, l]) => l).join('، ') || 'الأساسيات بس';
  if (k === 'print_prev_balance') return v ? 'أيوه' : 'لأ';
  if (k === 'status') return STATUS_LABELS[v] || BATCH_STATUS_LABELS[v] || TRANSFER_STATUS_LABELS[v] || (typeof SDOC_STATUS !== 'undefined' && SDOC_STATUS[v]) || ATT_AUDIT[v] || v;
  if (['monthly_salary', 'installment', 'total_net', 'net', 'opening_balance', 'ordered_amount', 'received_price', 'credit_limit', 'cost', 'salvage', 'disposal_amount'].includes(k)) return money(v);
  if (k === 'alert_mode' || k === 'debt_alert_mode') return ALERT_MODES[v] || v;
  if (k === 'credit_days') return v + ' يوم';
  if (k === 'product_id') return productName(v);
  if (k === 'receipt_diff' || k === 'has_shortage') return v ? 'أيوه' : 'لأ';
  if (k === 'payment_method') return v === 'credit' ? 'آجل' : 'كاش';
  if (k === 'eta_uuid') return v;
  if (k === 'qty_per_ton') return qtyText(v) + ' كجم/طن';
  if (k === 'formula_version') return 'إصدار ' + v;
  if (k === 'role') return ROLE_LABELS[v] || v;
  if (k === 'kind') return KIND_LABELS[v] || MOVEMENT_LABELS[v] || ACCOUNT_KIND_LABELS[v] || v;
  if (k === 'active') return v ? 'أيوه' : 'لأ';
  if (k === 'amount' || k === 'line_total' || k === 'unit_price') return money(v);
  return String(v);
}

function auditSummary(e) {
  const n = e.new_data || {}, o = e.old_data || {};
  const t = e.table_name;
  if (e.action === 'password_reset') return `اتعمل باسورد جديد لـ ${People.name(e.row_id)} (${emailToLogin(n.login)})`;
  if (e.action === 'insert') {
    if (t === 'spend_requests') return `طلب جديد ${n.number}: ${n.title} — ${money(n.amount)} (${STATUS_LABELS[n.status]})`;
    if (t === 'spend_request_lines') return `بند ${n.line_no}: ${n.item} — ${qtyText(n.qty)} ${n.unit} × ${money(n.unit_price)} = ${money(n.line_total)}`;
    if (t === 'treasury_movements') return `${MOVEMENT_LABELS[n.kind] || n.kind} ${money(n.amount)}${n.counterparty ? ' — ' + n.counterparty : ''}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'treasury_accounts') return `حساب جديد: ${n.name} (${ACCOUNT_KIND_LABELS[n.expense_item_id ? 'item' : n.kind]})`;
    if (t === 'direct_entries') return `قيد مالي ${n.number}: ${money(n.amount)} من ${n.from_name} إلى ${n.to_name}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'profiles') return `مستخدم جديد: ${n.full_name}`;
    if (t === 'user_roles') return `دور جديد لـ ${People.name(n.user_id)}: ${ROLE_LABELS[n.role] || n.role}`;
    if (t === 'products') return `منتج جديد: ${n.name}`;
    if (t === 'raw_materials') return `خامة جديدة: ${n.name}`;
    if (t === 'product_colors') return `🎨 لون جديد «${n.code}» في «${productName(n.product_id)}»: ${auditValue('parts', n.parts)}${(n.swaps || []).length ? ' — ' + auditValue('swaps', n.swaps) : ''}`;
    if (t === 'color_prices') return `سعر ${colorName(n.color_id)}: ${n.price_unit === 'ton' ? 'الطن' : n.package_type + ' ' + qtyText(n.unit_weight_kg) + ' كجم'} — ${money(n.price)}`;
    if (t === 'stores') return `مخزن جديد: ${n.name}`;
    if (t === 'deleted_formulas') return `🗑️ اتمسحت تركيبة «${productName(n.product_id)}» (إصدار ${n.formula_version} — ${(n.lines || []).length} خامة)${n.reason ? ' — السبب: ' + n.reason : ''}`;
    if (t === 'product_formula_lines') return `تركيبة «${productName(n.product_id)}» سطر ${n.line_no}: ${materialName(n.material_id)} — ${qtyText(n.qty_per_ton)} كجم/طن${n.note ? ' — ملاحظة: ' + n.note : ''}`;
    if (t === 'batches') return `أمر تصنيع جديد — باتش ${n.number}${n.code ? ' كود ' + n.code : ''}: ${n.product_name} — ${qtyText(n.quantity_kg)} كجم${n.customer ? ' — ' + n.customer : ''}${n.continues_batch_id ? ' — كمالة على ' + batchName(n.continues_batch_id) : ''}`;
    if (t === 'batch_lines') return `${batchName(n.batch_id)} سطر ${n.line_no}: ${n.material_name} — ${qtyText(n.qty_kg)} كجم`;
    if (t === 'batch_packages') return `${batchName(n.batch_id)} عبوة: ${qtyText(n.count)} ${n.package_type} × ${qtyText(n.unit_weight_kg)} كجم`;
    if (t === 'batch_revisions') return `تعديل رقم ${n.rev_no} على ${batchName(n.batch_id)} — السبب: ${n.reason}`;
    if (t === 'batch_revision_lines') return `${revisionName(n.revision_id)} سطر ${n.line_no}: ${n.material_name} — ${qtyText(n.qty_kg)} كجم${n.note ? ' — ' + n.note : ''}`;
    if (t === 'batch_revision_packages') return `${revisionName(n.revision_id)} عبوة: ${qtyText(n.count)} ${n.package_type} × ${qtyText(n.unit_weight_kg)} كجم`;
    if (t === 'customers') return `عميل جديد: ${n.name}`;
    if (t === 'sales_docs') return `${n.doc_type === 'quote' ? 'عرض سعر' : n.is_tax ? 'فاتورة ضريبية' : 'فاتورة'} جديد ${n.number}: ${money(n.total)}${Number(n.discount) ? ' — خصم ' + money(n.discount) : ''}`;
    if (t === 'sales_doc_lines') return `سطر ${n.line_no}: ${n.description}${n.code ? ' كود ' + n.code : ''} — ${lineQtyText(n)} × ${money(n.unit_price)} = ${money(n.line_total)}`;
    if (t === 'exit_permits') return `إذن تسليم بضاعة ${n.number}`;
    if (t === 'packaging_items') return `صنف تعبئة جديد: ${n.package_type}${n.unit_weight_kg ? ' ' + qtyText(n.unit_weight_kg) + ' كجم' : n.role === 'container' ? ' (كل الأوزان)' : ''}${n.role === 'inner' ? ' (مستلزم داخلي)' : ''}${n.product_id ? ' — خاصة بـ' + productName(n.product_id) : ''}`;
    if (t === 'stock_movements') return `${n.store ? (STORE_LABELS[n.store] || n.store) + ' — ' : ''}${STOCK_KIND_LABELS[n.kind] || n.kind}: ${n.material_id ? materialName(n.material_id) : 'صنف تعبئة رقم ' + n.packaging_id} ${Number(n.qty) > 0 ? '+' : ''}${qtyText(n.qty)} ${n.material_id ? 'كجم' : 'قطعة'}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'stock_transfers') return `إذن تحويل ${n.number} من ${storeLabel(n.from_store)} إلى ${storeLabel(n.to_store)}${n.status === 'received' ? '' : ' — ' + (TRANSFER_STATUS_LABELS[n.status] || n.status)}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'stock_transfer_lines') return `إذن تحويل رقم ${n.transfer_id} سطر ${n.line_no}: ${n.material_id ? materialName(n.material_id) : 'صنف تعبئة رقم ' + n.packaging_id} — ${qtyText(n.requested_qty)} ${n.material_id ? 'كجم' : 'قطعة'}`;
    if (t === 'stock_orders') return `طلب تصنيع لمخزن المصنع: ${n.number}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'ready_counts') return `جرد المنتج التام: ${(n.items || []).length} صنف${n.reason ? ' — ' + n.reason : ''}`;
    if (t === 'ready_count_lines') return `${batchName(n.batch_id)} — ${Number(n.delta_kg) > 0 ? 'زيادة' : 'عجز'} في الجرد: ${n.package_type ? `${qtyText(Math.abs(n.delta_count))} ${n.package_type} × ${qtyText(n.unit_weight_kg)} كجم` : qtyText(Math.abs(n.delta_kg)) + ' كجم'}`;
    if (t === 'stock_order_lines') return `طلب مخزن رقم ${n.order_id} سطر ${n.line_no}: ${n.product_name}${n.code ? ' كود ' + n.code : ''} — ${lineQtyText(n)}`;
    if (t === 'employees') return `موظف جديد: ${n.name} — مرتب ${money(n.monthly_salary)}`;
    if (t === 'suppliers') return `مورد جديد: ${n.name}${Number(n.opening_balance) ? ' — الرصيد الافتتاحي ' + money(n.opening_balance) : ''}`;
    if (t === 'employee_advances' && n.opening) return `سلفة قديمة لـ${employeeName(n.employee_id)}: الباقي ${money(n.amount)} — القسط ${money(n.installment)}`;
    if (t === 'attendance') return `حضور ${employeeName(n.employee_id)} يوم ${fmtDate(n.day)}: ${ATT_AUDIT[n.status] || n.status}${Number(n.overtime_hours) ? ' — إضافي ' + qtyText(n.overtime_hours) + ' ساعة' : ''}`;
    if (t === 'payroll_adjustments') return `${n.kind === 'bonus' ? 'حافز' : 'جزاء'} لـ${employeeName(n.employee_id)} ${money(n.amount)} — ${n.reason}`;
    if (t === 'employee_advances') return `سلفة لـ${employeeName(n.employee_id)} ${money(n.amount)} — القسط ${money(n.installment)}`;
    if (t === 'payrolls') return `اعتماد مرتبات ${String(n.month).slice(5, 7)}/${String(n.month).slice(0, 4)} — الصافي ${money(n.total_net)}`;
    if (t === 'payroll_lines') return `${n.employee_name}: الصافي ${money(n.net)}`;
    if (t === 'advance_repayments') return `قسط سلفة ${money(n.amount)}`;
    if (t === 'attendance_punches') return `اتسحب ${n.added} بصمة ${n.source === 'device' ? 'من الجهاز' : 'من ملف'} — من ${String(n.from).replace('T', ' ').slice(0, 16)} لـ ${String(n.to).replace('T', ' ').slice(0, 16)}`;
    if (t === 'sample_approvals') return `✅ العميل اعتمد العينة — طلب عينات رقم ${n.request_id} (العينة ${n.line_no})`;
    // (sql/038) المديونيات والشيكات
    if (t === 'cheques') return `شيك جديد رقم ${n.cheque_no} — ${n.bank} — ${money(n.amount)} — ميعاده ${fmtDate(n.due_date)} (عميل رقم ${n.customer_id})`;
    if (t === 'cheque_events') return `شيك رقم (${n.cheque_id}): ${CHEQUE_EVENTS[n.event] || n.event}${n.due_date && n.event !== 'cleared' ? ' — الميعاد ' + fmtDate(n.due_date) : ''}${n.note ? ' — ' + n.note : ''}`;
    if (t === 'debt_followups') return `متابعة مع عميل رقم ${n.customer_id}: ${n.note}${n.next_date ? ' — الميعاد ' + fmtDate(n.next_date) : ''}`;
    if (t === 'debt_due_dates') return `ميعاد سداد ${n.doc_id ? 'فاتورة رقم ' + n.doc_id : 'الرصيد القديم'} لعميل رقم ${n.customer_id}: ${n.due_date ? fmtDate(n.due_date) : 'رجع للمدة العادية'}${n.note ? ' — ' + n.note : ''}`;
    // (sql/041) استلام المشتريات: تمام / مرتجع / استبدال
    if (t === 'purchase_receipts') return `${RCPT_KIND[n.kind] || n.kind} — أمر الشراء رقم (${n.request_id})${Number(n.value) ? ' — ' + money(n.value) : ''}${n.exchange_due ? ' — ميعاد الاستبدال ' + fmtDate(n.exchange_due) : ''}${n.note ? ' — ' + n.note : ''}`;
    // (sql/083) مرتجع للمورد بعد الاستلام
    if (t === 'purchase_returns') return `↩️ مرتجع للمورد ${n.number}: ${money(n.total)} — السبب: ${n.reason}`;
    if (t === 'purchase_return_lines') return `بند ${n.line_no}: ${n.item} — ${qtyText(n.qty)} ${n.unit} × ${money(n.price)} = ${money(n.value)}`;
    if (t === 'sales_return_lines') return `سطر ${n.line_no}: ${n.description}${n.code ? ' كود ' + n.code : ''} — ${lineQtyText(n)} = ${money(n.line_total)}`;
    if (t === 'sales_returns') return `مرتجع ${n.number}: ${money(n.total)}${n.reason ? ' — ' + n.reason : ''}`;
    if (t === 'cash_journals') return `يومية ${n.number || ''}${n.day ? ' — يوم ' + fmtDate(n.day) : ''}`;
    if (t === 'cash_journal_lines') return `سطر في اليومية: ${money(n.amount)}${[n.item, n.party_text, n.note].filter(Boolean).map(x => ' — ' + x).join('')}`;
    if (t === 'fixed_assets') return `أصل جديد «${n.name}» — ${ASSET_CATS[n.category] || ''} — ${money(n.cost)} — ${yearsText(n.life_months)}`;
    if (t === 'partners') return `شريك جديد: ${n.name}${n.share_pct != null ? ` (${qtyText(n.share_pct)}%)` : ''}`;
    if (t === 'expense_items') return `بند مصروفات جديد: ${n.name}`;
    if (t === 'purchase_receipt_lines') return `أمر الشراء رقم (${n.request_id}) بند ${n.line_no}: ${[Number(n.ok_qty) ? 'وصل ' + qtyText(n.ok_qty) : '', Number(n.ret_qty) ? 'مرتجع ' + qtyText(n.ret_qty) : '',
      Number(n.exch_qty) > 0 ? 'استبدال ' + qtyText(n.exch_qty) : ''].filter(Boolean).join(' + ') || '—'} × ${money(n.price)}`;
  }
  if (e.action === 'update' && t === 'fixed_assets' && n.status !== o.status) return n.status === 'sold' ? `🏷️ اتباع الأصل «${n.name}» لـ ${n.disposal_to || ''} بـ ${money(n.disposal_amount)}` : n.status === 'scrapped' ? `🗑️ اتكهّن الأصل «${n.name}»${n.disposal_note ? ' — ' + n.disposal_note : ''}`
    : n.status === 'void' ? `🚫 اتلغى الأصل «${n.name}» — السبب: ${n.void_reason}` : `↩️ رجع الأصل «${n.name}»`;
  if (e.action === 'update' && t === 'spend_request_lines' && (n.asset_id !== o.asset_id || n.partner_id !== o.partner_id)) return `«${n.item}» ${money(n.line_total)}: ${n.asset_id ? 'اترَبط بالأصل «' + assetName(n.asset_id) + '»'
    : n.partner_id ? 'اتنقل من المصروفات لحساب الشريك «' + partnerName(n.partner_id) + '»' : `رجع مصروف (كان على «${o.asset_id ? assetName(o.asset_id) : partnerName(o.partner_id)}»)`}`;
  if (e.action === 'update' && t === 'purchase_returns' && n.voided_at && !o.voided_at) return `🚫 اتلغى مرتجع المورد ${n.number} (${money(n.total)}) — السبب: ${n.void_reason}`;
  if (e.action === 'update' && t === 'cheques' && n.status !== o.status) return `الشيك ${n.cheque_no} (${n.bank}): ${CHEQUE_STATUS[o.status] || o.status} ← ${CHEQUE_STATUS[n.status] || n.status}${n.status_note ? ' — ' + n.status_note : ''}`;
  // (sql/069) مسح الخامة / التركيبة وترجيعهم
  if (e.action === 'update' && t === 'raw_materials' && !!n.deleted_at !== !!o.deleted_at) return n.deleted_at ? `🗑️ اتمسحت الخامة «${n.name}»${n.delete_reason ? ' — السبب: ' + n.delete_reason : ''}` : `↩️ رجعت الخامة «${n.name}»`;
  if (e.action === 'update' && t === 'packaging_items' && !!n.deleted_at !== !!o.deleted_at) {   // (sql/075)
    const nm = `${n.package_type}${n.unit_weight_kg ? ' ' + qtyText(n.unit_weight_kg) + ' كجم' : ''}${n.label ? ' — ' + n.label : n.product_id ? ' — ' + productName(n.product_id) : ''}`;
    return n.deleted_at ? `🗑️ اتمسح من مستلزمات التعبئة «${nm}»${n.delete_reason ? ' — السبب: ' + n.delete_reason : ''}` : `↩️ رجع لمستلزمات التعبئة «${nm}»`;
  }
  if (e.action === 'update' && t === 'products' && !!n.deleted_at !== !!o.deleted_at) return n.deleted_at ? `🗑️ اتمسح المنتج «${n.name}»${n.delete_reason ? ' — السبب: ' + n.delete_reason : ''}` : `↩️ رجع المنتج «${n.name}»`;   // (sql/089)
  if (e.action === 'update' && t === 'products' && n.formula_version === o.formula_version && !!n.formula_deleted_at !== !!o.formula_deleted_at) return `«${n.name}»: ${n.formula_deleted_at ? '🗑️ اتمسحت التركيبة' + (n.formula_delete_reason ? ' — السبب: ' + n.formula_delete_reason : '') : '↩️ رجعت التركيبة'}`;
  if (e.action === 'update' && t === 'deleted_formulas') return `↩️ رجعت تركيبة «${productName(n.product_id)}» (إصدار ${n.formula_version})`;
  if (e.action === 'delete') {
    if (t === 'user_roles') return `اتشال دور «${ROLE_LABELS[o.role] || o.role}» من ${People.name(o.user_id)}`;
    if (t === 'product_formula_lines') return `اتشال من تركيبة «${productName(o.product_id)}» سطر ${o.line_no}: ${materialName(o.material_id)} — ${qtyText(o.qty_per_ton)} كجم/طن (قبل التعديل)`;
    return 'اتمسح سطر';
  }
  const changes = Object.keys(n).filter(k => !AUDIT_SKIP.has(k) && k !== 'parts_set' && JSON.stringify(n[k]) !== JSON.stringify(o[k]));
  const head = t === 'spend_requests' ? `الطلب ${n.number}: ` : t === 'sales_docs' ? `${n.doc_type === 'quote' ? 'عرض السعر' : 'الفاتورة'} ${n.number}: `
    : t === 'treasury_accounts' || t === 'fixed_assets' || t === 'partners' || t === 'products' || t === 'customers' || t === 'stores' ? `«${n.name}»: `
    : t === 'batches' ? `الباتش ${n.number}: ` : t === 'profiles' ? `${n.full_name}: ` : t === 'stock_transfers' ? `إذن التحويل ${n.number}: `
    : t === 'product_colors' ? `🎨 «${productName(n.product_id)}» لون ${n.code}: ` : t === 'color_prices' ? `سعر ${colorName(n.color_id)} (${n.price_unit === 'ton' ? 'الطن' : n.package_type + ' ' + qtyText(n.unit_weight_kg) + ' كجم'}): `
    : t === 'raw_materials' ? `«${n.name}»: ` : t === 'packaging_items' ? `«${n.package_type}${n.unit_weight_kg ? ' ' + qtyText(n.unit_weight_kg) + ' كجم' : ''}»: `
    : t === 'stock_transfer_lines' ? `إذن تحويل رقم ${n.transfer_id} سطر ${n.line_no}: ` : t === 'spend_request_lines' ? `بند ${n.line_no} (${n.item}): ` : '';
  return head + (changes.map(k => `${AUDIT_FIELDS[k] || k}: ${auditValue(k, o[k])} ← ${auditValue(k, n[k])}`).join('، ') || 'تحديث');
}

// اللي اتسجل في نفس العملية (نفس اللحظة ونفس الشخص) سطر واحد، والباقي مطوي تحته: «+ 5 تفاصيل»
function auditOps(rows) {
  const ops = [], at = new Map();
  for (const e of rows) {
    const k = e.at + '|' + (e.actor || '');
    if (!at.has(k)) { at.set(k, { rows: [] }); ops.push(at.get(k)); }
    at.get(k).rows.push(e);
  }
  for (const op of ops) {
    const byId = [...op.rows].sort((x, y) => Number(x.id) - Number(y.id));
    op.head = byId.find(e => e.table_name === 'product_colors') || byId.find(e => !auditDetail(e.table_name)) || byId[0];   // (اللون قبل أكاسيده الجديدة)
    op.rest = byId.filter(e => e !== op.head);
  }
  return ops;
}
const auditTableName = t => AUDIT_TABLES[t] || t;
// full: الورق و Excel — كله مفتوح
const auditRowsHtml = (rows, cls = '', full = false) => `<table${cls ? ` class="${cls}"` : ''}><thead><tr><th>الوقت</th><th>مين</th><th>القسم</th><th>اللي حصل</th></tr></thead><tbody>
  ${auditOps(rows).map((op, i) => `<tr${op.rest.length && !full ? ` class="row-click" data-op="${i}"` : ''}><td class="nowrap">${esc(fmtDateTime(op.head.at))}</td><td class="nowrap">${esc(op.head.actor ? People.name(op.head.actor) : 'النظام')}</td>
    <td class="nowrap">${esc(auditTableName(op.head.table_name))}</td><td class="diff"><b>${esc(auditSummary(op.head))}</b>${op.rest.length && !full ? ` <span class="badge" data-op-n>+ ${op.rest.length} تفاصيل</span>` : ''}</td></tr>${op.rest.map(e =>
      `<tr class="au-sub${full ? '' : ' hidden'}" data-of="${i}"><td></td><td></td><td class="nowrap">${esc(auditTableName(e.table_name))}</td><td class="diff">${esc(auditSummary(e))}</td></tr>`).join('')}`).join('')}
  </tbody></table>`;

Pages.audit = {
  label: 'سجل المراجعة',
  roles: ['owner', 'finance', 'manager'],
  // السجل كله من أول يوم، 50 في الصفحة (الأحدث الأول) — المجموعة ← القسم، والموظف، والفترة (يوم / أسبوع / من لحد)، وطباعة
  async render(el, params) {
    const table = params.table || '', actor = params.actor || '';            // (رقم الموظف، أو «system» = اللي البرنامج عمله لوحده)
    params.period = params.period || 'all';
    const areas = AUDIT_AREAS.map(([k, l, ts]) => [k, l, ts.filter(t => canSeeFormulas() || !AUDIT_SECRET.has(t))]).filter(([, , ts]) => ts.length);
    const area = (table ? areas.find(([, , ts]) => ts.includes(table)) : areas.find(([k]) => k === params.area)) || null;
    try {
      const [ps, ms] = await Promise.all([Api.select('products', { columns: 'id,name' }), Api.select('raw_materials', { columns: 'id,name' })]);
      AuditNames.products = new Map(ps.map(p => [p.id, p.name])); AuditNames.materials = new Map(ms.map(m => [m.id, m.name]));
    } catch (_) {}
    try { AuditNames.colors = new Map(((await Api.rpc('product_colors_list', { p_product_id: null })) || []).map(c => [Number(c.id), c])); } catch (_) {}   // (sql/091)
    try { AuditNames.employees = new Map((await Api.select('employees', { columns: 'id,name' })).map(x => [x.id, x.name])); } catch (_) {}
    try { const [as, pt] = await Promise.all(['fixed_assets', 'partners'].map(t => Api.select(t, { columns: 'id,name' }))); AuditNames.assets = new Map(as.map(x => [Number(x.id), x.name])); AuditNames.partners = new Map(pt.map(x => [Number(x.id), x.name])); } catch (_) {}
    const people = [...People.map.entries()].filter(([, n]) => n).sort((a, b) => arCmp(a[1], b[1]));
    const tOpt = t => `<option value="${t}"${table === t ? ' selected' : ''}>${esc(auditTableName(t))}</option>`, main = ts => ts.filter(t => !/_(lines|packages)$/.test(t) || t === table);
    el.innerHTML = `<div class="panel"><div class="panel-head"><h2>سجل المراجعة</h2><button type="button" class="secondary" id="auPrint">🖨️ طباعة</button></div>
      <div class="chips" id="auChips" data-tabs><button type="button" class="chip${area ? '' : ' active'}" data-a="">الكل</button>
        ${areas.map(([k, l]) => `<button type="button" class="chip${area && area[0] === k ? ' active' : ''}" data-a="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="tools list-filters" style="margin-top:12px">
        <select id="auTableSel" class="auto" aria-label="القسم"><option value="">كل الأقسام</option>${area ? main(area[2]).map(tOpt).join('') : areas.map(([, l, ts]) => `<optgroup label="${esc(l)}">${main(ts).map(tOpt).join('')}</optgroup>`).join('')}</select>
        <select id="auActor" class="auto" aria-label="الموظف"><option value="">كل الموظفين</option>${people.map(([id, n]) => `<option value="${esc(id)}"${actor === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}
          <option value="system"${actor === 'system' ? ' selected' : ''}>النظام (لوحده)</option></select>
        <span class="tools" id="auPeriodBox"></span></div>
      <div class="table-wrap" style="margin-top:12px" id="auTable"></div><div id="auPager"></div></div>`;
    const what = table ? auditTableName(table) : area ? area[1] : '';
    const filters = () => [...(table ? [['table_name', 'eq', table]] : area ? [['table_name', 'in', area[2]]] : []), ...(actor === 'system' ? [['actor', 'is', null]] : actor ? [['actor', 'eq', actor]] : []), ...periodFilters('at', params.period)];
    const show = p => go('audit', { area: area ? area[0] : null, table, period: params.period, actor: actor || null, ...p });
    const list = pagedList({
      body: $('#auTable', el), pager: $('#auPager', el), state: params,
      load: async page => {
        const res = await selectPage('audit_log', { columns: 'id,at,actor,action,table_name,row_id,old_data,new_data', filters: filters(), order: [['id', false]] }, page);
        await loadAuditBatchNames(res.rows);
        return res;
      },
      paint: ({ rows }) => { $('#auTable', el).innerHTML = rows.length ? auditRowsHtml(rows) : '<div class="empty">مفيش تغييرات هنا</div>'; },
      exportAs: { name: () => `سجل المراجعة${what ? ' — ' + what : ''} — ${periodLabel(params.period)}`, table: res => auditRowsHtml(res.rows, '', true) },
    });
    periodControl($('#auPeriodBox', el), 'au', params, () => list.reset(), { days: true });
    $('#auChips', el).addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) show({ area: b.dataset.a || null, table: '' }); });
    $('#auTableSel', el).addEventListener('change', e => show({ table: e.target.value }));
    $('#auActor', el).addEventListener('change', e => show({ actor: e.target.value || null }));
    $('#auTable', el).addEventListener('click', e => {
      const tr = e.target.closest('tr[data-op]'); if (!tr) return;
      const on = tr.classList.toggle('au-open');
      $$(`tr[data-of="${tr.dataset.op}"]`, $('#auTable', el)).forEach(x => x.classList.toggle('hidden', !on));
    });
    // الطباعة: كل السطور اللي بتطابق الفلاتر (الأقدم الأول)
    $('#auPrint', el).addEventListener('click', e => busy(e.currentTarget, async () => {
      try {
        const rows = [];
        for (let off = 0; ; off += 1000) {
          const page = await Api.select('audit_log', { columns: 'id,at,actor,action,table_name,row_id,old_data,new_data', filters: filters(), order: [['id', true]], limit: 1000, offset: off });
          rows.push(...page);
          if (page.length < 1000) break;
          if (rows.length === 5000 && !await confirmBox('السجل كبير', 'فيه أكتر من 5,000 سطر في الفلاتر دي. تكمّل الطباعة كلها؟ (أو اختار فترة أصغر)', { ok: 'كمّل' })) return;
        }
        if (!rows.length) { toast('مفيش سطور في الفلاتر دي', 'bad'); return; }
        await loadAuditBatchNames(rows);
        const who = actor === 'system' ? 'النظام' : actor ? People.name(actor) : 'كل الموظفين';
        await printHtml(`<div class="sheet"><div class="sheet-head"><div><div class="sheet-title">سجل المراجعة</div>
            <div class="sheet-sub">${esc(who)} — ${esc(what || 'كل الأقسام')} — ${esc(periodLabel(params.period))}</div></div>
            <div class="sheet-no"><small>عدد السطور</small><b>${rows.length}</b></div></div>
          ${auditRowsHtml(rows, 'report-table', true)}
          <div class="sheet-foot">اتطبع ${esc(fmtDateTime(new Date().toISOString()))} — ${esc(Session.profile.full_name)}</div></div>`);
      } catch (ex) { showError(null, ex); }
    }));
    await list.run();
  },
};

// أرقام الباتشات والتعديلات اللي في الصفحة دي بس (مش كل الباتشات من أول يوم)
async function loadAuditBatchNames(rows) {
  const data = rows.map(e => e.new_data || e.old_data || {});
  const revIds = [...new Set(data.map(d => Number(d.revision_id)).filter(Boolean).concat(rows.filter(e => e.table_name === 'batch_revisions').map(e => Number(e.row_id))))].filter(id => !AuditNames.revisions.has(id));
  try {
    if (revIds.length) (await Api.select('batch_revisions', { columns: 'id,batch_id,rev_no', filters: [['id', 'in', revIds]] })).forEach(r => AuditNames.revisions.set(r.id, r));
  } catch (_) {}
  const batchIds = [...new Set(data.flatMap(d => [Number(d.batch_id), Number(d.continues_batch_id)]).concat([...AuditNames.revisions.values()].map(r => Number(r.batch_id))).filter(Boolean))]
    .filter(id => !AuditNames.batches.has(id));
  try {
    if (batchIds.length) (await Api.select('batches', { columns: 'id,number', filters: [['id', 'in', batchIds]] })).forEach(b => AuditNames.batches.set(b.id, b.number));
  } catch (_) {}
}
