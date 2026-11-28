import { CircleAlert, Info } from 'lucide-react';
import type { AppAlert } from '@/types';

const TONE_CLASS: Record<AppAlert['tone'], string> = {
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-mint-50 text-mint-700 border-mint-100',
};

export function AlertList({ alerts }: { alerts: AppAlert[] }) {
  if (alerts.length === 0) return null;
  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div key={alert.id} className={`fade-up flex items-start gap-3 rounded-2xl border px-4 py-3 ${TONE_CLASS[alert.tone]}`}>
          {alert.tone === 'info' ? <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
          <div>
            <p className="text-sm font-semibold">{alert.title}</p>
            <p className="text-xs opacity-90">{alert.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
