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
  stores: 'المخازن', stock_transfers: 'أذون التحويل', stock_transfer_lines: 'أصناف أذون التحويل', order_holds: 'الحجز من الجاهز', stock_orders: 'طلبات مخزن المصنع', stock_order_lines: 'أصناف طلبات مخزن المصنع',
  product_packaging: 'تعبئة المنتجات', leftovers: 'الرواكد', batch_leftovers: 'رواكد داخلة في باتشات', production_plans: 'خطط الإنتاج', production_plan_batches: 'باتشات الخطط', app_pins: 'باسورد فتح البرنامج', drum_lots: 'دفعات البراميل',
  debt_due_dates: 'مواعيد السداد', debt_followups: 'متابعة المديونيات', cheques: 'الشيكات', cheque_events: 'حركات الشيكات',
  purchase_receipts: 'استلام المشتريات', purchase_receipt_lines: 'أصناف استلام المشتريات',
  profiles: 'المستخدمين', user_roles: 'الأدوار', auth_users: 'الباسوردات',
};
// أقسام سرية (التركيبات وكميات التصنيع): لصاحب الشركة والمالية ومدير الحسابات بس (السيرفر أصلًا مبيبعتهاش لغيرهم)
const AUDIT_SECRET = new Set(['product_formula_lines', 'deleted_formulas', 'raw_materials', 'batch_lines', 'batch_revisions', 'batch_revision_lines']);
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
  product_id: 'المنتج',
  credit_limit: 'حد الائتمان', credit_days: 'مدة السداد', alert_mode: 'نظام التنبيه', alert_day: 'يوم التنبيه', debt_alert_mode: 'نظام التنبيه العادي', debt_alert_day: 'يوم التنبيه العادي',
  due_date: 'الميعاد', next_date: 'الميعاد اللي اتفقوا عليه', cheque_no: 'رقم الشيك', bank: 'البنك', drawer: 'صاحب الشيك', bounces: 'مرات الارتداد', account_id: 'الحساب',
  // (sql/041) استلام المشتريات: تمام / مرتجع / استبدال
  request_id: 'رقم أمر الشراء', receipt_id: 'رقم الاستلام', line_no: 'سطر الصنف', ok_qty: 'وصل تمام', ret_qty: 'مرتجع', exch_qty: 'استبدال', stock_qty: 'دخل المخزن',
  value: 'القيمة', exchange_due: 'ميعاد الاستبدال', unit_size: 'حجم العبوة', goods_account: 'المورد عليه البضاعة لحد الاستلام', paid_offset: 'اتخصم من اللي لينا عند المورد',
};
// (الوقت ومين عمل التغيير ظاهرين في أعمدة السجل نفسه، والحساب اللي اتصرف منه ظاهر في حركة الخزنة اللي جنبه)
const AUDIT_SKIP = new Set(['updated_at', 'decided_at', 'paid_at', 'cancelled_at', 'decided_by', 'paid_by', 'cancelled_by', 'paid_account_id',
  'updated_by', 'done_at', 'done_by', 'eta_by', 'eta_at', 'alerted_at', 'portal_uid',
  'formula_deleted_at', 'formula_deleted_by', 'formula_delete_reason', 'received_at', 'received_by', 'receipt_ok_at', 'receipt_ok_by', 'credit_at', 'issued_at', 'issued_by', 'closed_at', 'closed_by']);
// أسماء المنتجات والخامات (بدل أرقامها) — بتتحمل مع الصفحة لو الشخص مسموحله يشوفها
const AuditNames = { products: new Map(), materials: new Map(), batches: new Map(), revisions: new Map(), employees: new Map() };
const employeeName = id => AuditNames.employees.get(Number(id)) || `موظف رقم ${id}`;
const ATT_AUDIT = { present: 'حاضر', absent: 'غايب', half: 'نص يوم', paid_leave: 'إجازة بأجر' };
const productName = id => AuditNames.products.get(Number(id)) || `منتج رقم ${id}`;
const materialName = id => AuditNames.materials.get(Number(id)) || `خامة رقم ${id}`;
const batchName = id => 'باتش ' + (AuditNames.batches.get(Number(id)) || `(${id})`);
const revisionName = id => { const r = AuditNames.revisions.get(Number(id)); return r ? `${batchName(r.batch_id)} تعديل ${r.rev_no}` : `تعديل (${id})`; };

function auditValue(k, v) {
  if (k === 'store') return storeLabel(v);          // (فاضي في التركيبة = مخزن المصنع)
  if (v == null || v === '') return '—';
  if (k === 'status') return STATUS_LABELS[v] || BATCH_STATUS_LABELS[v] || TRANSFER_STATUS_LABELS[v] || (typeof SDOC_STATUS !== 'undefined' && SDOC_STATUS[v]) || ATT_AUDIT[v] || v;
  if (['monthly_salary', 'installment', 'total_net', 'net', 'opening_balance', 'ordered_amount', 'received_price', 'credit_limit'].includes(k)) return money(v);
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
    if (t === 'purchase_receipt_lines') return `أمر الشراء رقم (${n.request_id}) بند ${n.line_no}: ${[Number(n.ok_qty) ? 'وصل ' + qtyText(n.ok_qty) : '', Number(n.ret_qty) ? 'مرتجع ' + qtyText(n.ret_qty) : '',
      Number(n.exch_qty) > 0 ? 'استبدال ' + qtyText(n.exch_qty) : ''].filter(Boolean).join(' + ') || '—'} × ${money(n.price)}`;
  }
  if (e.action === 'update' && t === 'cheques' && n.status !== o.status) return `الشيك ${n.cheque_no} (${n.bank}): ${CHEQUE_STATUS[o.status] || o.status} ← ${CHEQUE_STATUS[n.status] || n.status}${n.status_note ? ' — ' + n.status_note : ''}`;
  // (sql/069) مسح الخامة / التركيبة وترجيعهم
  if (e.action === 'update' && t === 'raw_materials' && !!n.deleted_at !== !!o.deleted_at) return n.deleted_at ? `🗑️ اتمسحت الخامة «${n.name}»${n.delete_reason ? ' — السبب: ' + n.delete_reason : ''}` : `↩️ رجعت الخامة «${n.name}»`;
  if (e.action === 'update' && t === 'packaging_items' && !!n.deleted_at !== !!o.deleted_at) {   // (sql/075)
    const nm = `${n.package_type}${n.unit_weight_kg ? ' ' + qtyText(n.unit_weight_kg) + ' كجم' : ''}${n.label ? ' — ' + n.label : n.product_id ? ' — ' + productName(n.product_id) : ''}`;
    return n.deleted_at ? `🗑️ اتمسح من مستلزمات التعبئة «${nm}»${n.delete_reason ? ' — السبب: ' + n.delete_reason : ''}` : `↩️ رجع لمستلزمات التعبئة «${nm}»`;
  }
  if (e.action === 'update' && t === 'products' && n.formula_version === o.formula_version && !!n.formula_deleted_at !== !!o.formula_deleted_at) return `«${n.name}»: ${n.formula_deleted_at ? '🗑️ اتمسحت التركيبة' + (n.formula_delete_reason ? ' — السبب: ' + n.formula_delete_reason : '') : '↩️ رجعت التركيبة'}`;
  if (e.action === 'update' && t === 'deleted_formulas') return `↩️ رجعت تركيبة «${productName(n.product_id)}» (إصدار ${n.formula_version})`;
  if (e.action === 'delete') {
    if (t === 'user_roles') return `اتشال دور «${ROLE_LABELS[o.role] || o.role}» من ${People.name(o.user_id)}`;
    if (t === 'product_formula_lines') return `اتشال من تركيبة «${productName(o.product_id)}» سطر ${o.line_no}: ${materialName(o.material_id)} — ${qtyText(o.qty_per_ton)} كجم/طن (قبل التعديل)`;
    return 'اتمسح سطر';
  }
  const changes = Object.keys(n).filter(k => !AUDIT_SKIP.has(k) && JSON.stringify(n[k]) !== JSON.stringify(o[k]));
  const head = t === 'spend_requests' ? `الطلب ${n.number}: ` : t === 'sales_docs' ? `${n.doc_type === 'quote' ? 'عرض السعر' : 'الفاتورة'} ${n.number}: `
    : t === 'treasury_accounts' || t === 'products' || t === 'customers' || t === 'stores' ? `«${n.name}»: `
    : t === 'batches' ? `الباتش ${n.number}: ` : t === 'profiles' ? `${n.full_name}: ` : t === 'stock_transfers' ? `إذن التحويل ${n.number}: `
    : t === 'raw_materials' ? `«${n.name}»: ` : t === 'packaging_items' ? `«${n.package_type}${n.unit_weight_kg ? ' ' + qtyText(n.unit_weight_kg) + ' كجم' : ''}»: `
    : t === 'stock_transfer_lines' ? `إذن تحويل رقم ${n.transfer_id} سطر ${n.line_no}: ` : t === 'spend_request_lines' ? `بند ${n.line_no} (${n.item}): ` : '';
  return head + (changes.map(k => `${AUDIT_FIELDS[k] || k}: ${auditValue(k, o[k])} ← ${auditValue(k, n[k])}`).join('، ') || 'تحديث');
}

const auditRowsHtml = (rows, cls = '') => `<table${cls ? ` class="${cls}"` : ''}><thead><tr><th>الوقت</th><th>مين</th><th>القسم</th><th>اللي حصل</th></tr></thead><tbody>
  ${rows.map(e => `<tr><td class="nowrap">${esc(fmtDateTime(e.at))}</td><td class="nowrap">${esc(e.actor ? People.name(e.actor) : 'النظام')}</td>
    <td class="nowrap">${esc(AUDIT_TABLES[e.table_name] || e.table_name)}</td><td class="diff"><b>${esc(auditSummary(e))}</b></td></tr>`).join('')}
  </tbody></table>`;

Pages.audit = {
  label: 'سجل المراجعة',
  roles: ['owner', 'finance', 'manager'],
  // السجل كله من أول يوم، 50 في الصفحة (الأحدث الأول) — وفلتر بالقسم والموظف والفترة (يوم / أسبوع / من لحد)، وطباعة
  async render(el, params) {
    const table = params.table || '';
    params.period = params.period || 'all';
    const actor = params.actor || '';            // (رقم الموظف، أو «system» = اللي البرنامج عمله لوحده)
    try {
      const [ps, ms] = await Promise.all([Api.select('products', { columns: 'id,name' }), Api.select('raw_materials', { columns: 'id,name' })]);
      AuditNames.products = new Map(ps.map(p => [p.id, p.name])); AuditNames.materials = new Map(ms.map(m => [m.id, m.name]));
    } catch (_) {}
    try { AuditNames.employees = new Map((await Api.select('employees', { columns: 'id,name' })).map(x => [x.id, x.name])); } catch (_) {}
    const people = [...People.map.entries()].filter(([, n]) => n).sort((a, b) => arCmp(a[1], b[1]));
    el.innerHTML = `<div class="panel"><div class="panel-head"><h2>سجل المراجعة</h2><span class="muted">كل تغيير من أول يوم: مين عمل إيه وإمتى — محدش يقدر يعدّل أو يمسح من السجل ده</span></div>
      <div class="chips" id="auChips"><button type="button" class="chip${table ? '' : ' active'}" data-t="">الكل</button>
        ${Object.entries(AUDIT_TABLES).filter(([k]) => canSeeFormulas() || !AUDIT_SECRET.has(k)).map(([k, l]) => `<button type="button" class="chip${table === k ? ' active' : ''}" data-t="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="tools list-filters" style="margin-top:12px">
        <select id="auActor" class="auto" aria-label="الموظف"><option value="">كل الموظفين</option>${people.map(([id, n]) => `<option value="${esc(id)}"${actor === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}
          <option value="system"${actor === 'system' ? ' selected' : ''}>النظام (لوحده)</option></select>
        <span class="tools" id="auPeriodBox"></span>
        <button type="button" class="secondary" id="auPrint">🖨️ طباعة</button></div>
      <div class="table-wrap" style="margin-top:12px" id="auTable"></div><div id="auPager"></div></div>`;
    const filters = () => [...(table ? [['table_name', 'eq', table]] : []), ...(actor === 'system' ? [['actor', 'is', null]] : actor ? [['actor', 'eq', actor]] : []), ...periodFilters('at', params.period)];
    const list = pagedList({
      body: $('#auTable', el), pager: $('#auPager', el), state: params,
      load: async page => {
        const res = await selectPage('audit_log', { columns: 'id,at,actor,action,table_name,row_id,old_data,new_data', filters: filters(), order: [['id', false]] }, page);
        await loadAuditBatchNames(res.rows);
        return res;
      },
      paint: ({ rows }) => { $('#auTable', el).innerHTML = rows.length ? auditRowsHtml(rows) : '<div class="empty">مفيش تغييرات هنا</div>'; },
      exportAs: { name: () => `سجل المراجعة${table ? ' — ' + (AUDIT_TABLES[table] || table) : ''} — ${periodLabel(params.period)}`, table: res => auditRowsHtml(res.rows) },
    });
    periodControl($('#auPeriodBox', el), 'au', params, () => list.reset(), { days: true });
    $('#auChips', el).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) go('audit', { table: b.dataset.t, period: params.period, actor: actor || null }); });
    $('#auActor', el).addEventListener('change', e => go('audit', { table, period: params.period, actor: e.target.value || null }));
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
            <div class="sheet-sub">${esc(who)} — ${esc(table ? AUDIT_TABLES[table] || table : 'كل الأقسام')} — ${esc(periodLabel(params.period))}</div></div>
            <div class="sheet-no"><small>عدد السطور</small><b>${rows.length}</b></div></div>
          ${auditRowsHtml(rows, 'report-table')}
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
