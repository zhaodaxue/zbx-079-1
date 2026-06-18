import { CheckCircle, AlertTriangle, AlertOctagon, XCircle } from 'lucide-react';
import type { AlertLevel } from '@/types';
import { ALERT_LABEL } from '@/types';
import { ALERT_STYLE } from '@/utils/format';

const ICON = {
  normal: CheckCircle,
  warning: AlertTriangle,
  urgent: AlertOctagon,
  expired: XCircle,
};

export default function AlertBadge({ level }: { level: AlertLevel }) {
  const Icon = ICON[level];
  return (
    <span className={ALERT_STYLE[level]}>
      <Icon className="w-3 h-3" />
      {ALERT_LABEL[level]}
    </span>
  );
}
