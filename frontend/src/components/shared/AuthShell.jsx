import { Link } from 'react-router-dom';
import { BookOpen, ShieldCheck, TrendingUp, Users2 } from 'lucide-react';

const FEATURES = [
  { icon: TrendingUp, text: 'Balances and payments stay organized' },
  { icon: Users2, text: 'A separate, simple login for customers' },
  { icon: ShieldCheck, text: 'Secure sign-in for your shop records' },
];

export function AuthShell({ tone = 'brand', children }) {
  const accent = tone === 'brand' ? 'bg-brand-500' : 'bg-accent-500';
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.02fr_.98fr]">
      <div className="relative hidden overflow-hidden bg-[#17324D] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-28 top-20 h-80 w-80 rounded-full border-[34px] border-white/5" />
        <div className="absolute right-20 bottom-24 h-3 w-3 rounded-full bg-accent-400" />
        <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[28px] border-accent-500/20" />
        <Link to="/" className="relative flex items-center gap-2.5">
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}><BookOpen className="h-5 w-5" /></span>
          <span className="text-lg font-extrabold tracking-tight">Smart <span className="text-[#ffb18a]">Khata</span> AI</span>
        </Link>
        <div className="relative max-w-lg">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#c8d5df]">Digital Khata · Smart Business</p>
          <h2 className="max-w-md font-display text-4xl font-semibold leading-[1.12]">Apne dukaan ka udhaar, ek simple jagah par.</h2>
          <p className="mt-5 max-w-md text-sm leading-6 text-[#d5e0e8]">Customer balance, payments, reminders aur reports ko paper register ke bina manage karein.</p>
          <div className="mt-8 space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-[#e6edf2]">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10"><Icon className="h-4 w-4" /></span>
                {text}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-[#aebfcd]">© {new Date().getFullYear()} Smart Khata AI · Built for local businesses.</p>
      </div>
      <div className="flex items-center justify-center bg-[#F8F3EA] px-6 py-12">
        <div className="w-full max-w-[410px] rounded-xl border border-[#E5DCCF] bg-white p-7 shadow-[0_12px_35px_rgba(23,50,77,.10)] sm:p-9">{children}</div>
      </div>
    </div>
  );
}
