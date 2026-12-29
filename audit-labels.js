// اتعمل لوحده من app/js (scripts/build-portal.js)
const ROLE_LABELS = {
  owner: 'صاحب الشركة',
  finance: 'مسؤول المالية',
  manager: 'مدير الحسابات',
  purchasing: 'المشتريات والمخزن (اتلغى)',
  treasury: 'الخزنة',
  production: 'التصنيع',
  sales: 'المبيعات',
};
const STORE_LABELS = { admin: 'مخزن الإدارة (قديم)', factory: 'مخزن المصنع' };
const TRANSFER_STATUS_LABELS = { requested: 'مستني المبيعات تصرفه', issued: '🚚 في الطريق', received: '✅ اتحوّل', rejected: 'مرفوض', cancelled: 'ملغي' };
const KIND_LABELS = { purchase: 'مشتريات', expense: 'مصروف', salary: 'مرتبات', advance: 'سُلفة عاملين', other: 'أخرى', supplier_payment: 'سداد لمورد', commission: 'عمولة مندوب', customer_refund: 'رد مبلغ لعميل', partner_drawing: 'مسحوبات شركاء' };
const STATUS_LABELS = { pending: 'قيد الموافقة', approved: 'معتمد — قيد الصرف', paid: 'تم الصرف', credit: 'آجل — على حساب المورد', rejected: 'مرفوض', cancelled: 'ملغي' };
const ACCOUNT_KIND_LABELS = { cash: 'خزنة نقدي', wallet: 'محفظة', bank: 'حساب بنكي', item: 'بند له رصيد' };
const BATCH_STATUS_LABELS = { in_progress: 'جاري التنفيذ', done: 'تم التنفيذ', cancelled: 'ملغي' };
const MOVEMENT_LABELS = { opening: 'رصيد افتتاحي', receipt: 'توريد', payment: 'صرف', transfer: 'تحويل', reversal: 'تصحيح' };
const RCPT_KIND = { receipt: '📦 الاستلام', replacement: '📦 وصل البديل', drop: '↩️ مش هيستبدل (بقى مرتجع)', extend: '📅 تمديد ميعاد الاستبدال' };
const SDOC_STATUS = { pending: 'قيد موافقة', approved: 'معتمد', rejected: 'مرفوض', cancelled: 'ملغي' };
const STOCK_KIND_LABELS = { opening: 'الرصيد الافتتاحي', receipt: 'استلام مشتريات', batch_use: 'سحب لباتش', batch_pack: 'تعبئة باتش', adjustment: 'تسوية جرد', purchase_return: '↩️ مرتجع للمورد',
  transfer_out: 'تحويل (خروج)', transfer_in: 'تحويل (دخول)', sale: 'بيع (خروج)', return_in: 'مرتجع سليم', batch_output: 'رواكد من باتش',
  empty_in: 'برميل فاضي (خامته خلصت)' };
const ALERT_MODES = { due: 'بميعاد سداد الفواتير', weekly: 'أسبوعي', monthly: 'شهري', none: 'من غير تنبيه' };
const CHEQUE_STATUS = { pending: 'تحت التحصيل', cleared: 'اتصرف', bounced: 'ارتد', returned: 'اترجع للعميل' };
const CHEQUE_EVENTS = { received: '🧾 اتسلّم', cleared: '✅ اتصرف', bounced: '⚠️ ارتد', represented: '🔁 اتقدّم تاني', returned: '↩️ اترجع للعميل' };
function lineQtyText(l) {
  return l.price_unit === 'ton' ? `${qtyText(Number(l.quantity_kg) / 1000)} طن` : `${qtyText(l.package_count)} ${l.package_type} × ${qtyText(l.unit_weight_kg)} كجم`;
}
const storeLabel = k => STORE_LABELS[k || 'factory'] || k;
const emailToLogin = e => String(e || '').split('@')[0];
const People = { map: new Map(), name(id) { return id ? (this.map.get(id) || '—') : ''; } };
const Pages = {};
