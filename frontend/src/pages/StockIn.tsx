import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PackagePlus, CheckCircle, AlertCircle } from 'lucide-react';
import { api } from '@/utils/api';
import AlertBadge from '@/components/AlertBadge';
import type { FoodItem, AlertLevel } from '@/types';
import { computeAlertForItem } from '@/utils/alertCalc';
import { formatDate } from '@/utils/format';

function todayStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export default function StockIn() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    quantity: 1,
    expiryDate: '',
    shelfNumber: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<FoodItem | null>(null);

  const preview = form.expiryDate ? computeAlertForItem(form.expiryDate) : null;

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = '请输入品名';
    if (!form.quantity || form.quantity < 1) e.quantity = '数量必须大于 0';
    if (!form.expiryDate) e.expiryDate = '请选择保质期截止日期';
    if (!form.shelfNumber.trim()) e.shelfNumber = '请输入货架号';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setErrors({});
    try {
      const item = await api.createInventory({
        name: form.name.trim(),
        quantity: Number(form.quantity),
        expiryDate: form.expiryDate,
        shelfNumber: form.shelfNumber.trim(),
      });
      setSuccess(item);
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setForm({ name: '', quantity: 1, expiryDate: '', shelfNumber: '' });
    setSuccess(null);
    setErrors({});
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">入库登记</h1>
        <p className="text-sm text-gray-500 mt-0.5">录入新的捐赠食品信息</p>
      </div>

      {success ? (
        <div className="card p-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">入库成功！</h3>
              <div className="mt-3 p-3 bg-gray-50 rounded-lg space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">品名</span>
                  <span className="font-medium text-gray-900">{success.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">数量</span>
                  <span className="font-medium text-gray-900">{success.quantity}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">保质期至</span>
                  <span className="font-medium text-gray-900">{formatDate(success.expiryDate)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">货架号</span>
                  <span className="font-mono text-sm bg-gray-100 px-2 py-0.5 rounded">{success.shelfNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">预警状态</span>
                  <AlertBadge level={success.alertLevel as AlertLevel} />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 mt-5">
                <button onClick={resetForm} className="btn-primary flex-1">
                  <PackagePlus className="w-4 h-4 mr-1.5" />
                  继续录入
                </button>
                <button onClick={() => navigate('/inventory')} className="btn-secondary flex-1">
                  查看库存列表
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card p-6 space-y-5">
          {errors.submit && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errors.submit}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              品名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="例：牛奶 1L装"
              className={`input ${errors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              数量 <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              className={`input w-40 ${errors.quantity ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              保质期截止日期 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              min={todayStr()}
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className={`input max-w-xs ${errors.expiryDate ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.expiryDate && <p className="mt-1 text-xs text-red-600">{errors.expiryDate}</p>}
            {preview && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-gray-500">预计预警：</span>
                <AlertBadge level={preview.alertLevel} />
                <span className="text-xs text-gray-500">
                  剩余 {preview.daysRemaining > 0 ? `${preview.daysRemaining} 天` : `过期 ${Math.abs(preview.daysRemaining)} 天`}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              货架号 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.shelfNumber}
              onChange={(e) => setForm({ ...form, shelfNumber: e.target.value })}
              placeholder="例：A-01"
              className={`input w-40 ${errors.shelfNumber ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.shelfNumber && <p className="mt-1 text-xs text-red-600">{errors.shelfNumber}</p>}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              <PackagePlus className="w-4 h-4 mr-1.5" />
              {submitting ? '提交中...' : '确认入库'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">
              取消
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
