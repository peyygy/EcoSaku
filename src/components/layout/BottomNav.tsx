import { Home, PiggyBank, Smartphone, Sparkles, User, WalletCards } from 'lucide-react';

export type NavTab = 'beranda' | 'saldo' | 'target' | 'ewallet' | 'fitur' | 'akun';

const ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'saldo', label: 'Saldo', icon: WalletCards },
  { id: 'target', label: 'Target', icon: PiggyBank },
  { id: 'ewallet', label: 'E-Wallet', icon: Smartphone },
  { id: 'fitur', label: 'Fitur', icon: Sparkles },
  { id: 'akun', label: 'Akun', icon: User },
];

export function BottomNav({ active, onChange }: { active: NavTab; onChange: (tab: NavTab) => void }) {
  return (
    <nav
      style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      className="fixed inset-x-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-full bg-ink px-2 py-2 shadow-float">
      {ITEMS.map(({ id, label, icon: Icon }) => {
        const aktif = id === active;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={aktif ? 'page' : undefined}
            className={`scale-press flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-semibold transition ${
              aktif ? 'bg-white text-ink' : 'text-white/70 hover:text-white'
            }`}
          >
            <Icon className="h-5 w-5" />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
