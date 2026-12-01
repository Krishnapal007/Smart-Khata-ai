import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  LockKeyhole,
  ReceiptIndianRupee,
  Store,
  UserRound,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import shopVisual from '../../assets/landing-shop.png';

const features = [
  { icon: UsersRound, title: 'Customer Management', text: 'Add, edit, view all customers' },
  { icon: ReceiptIndianRupee, title: 'Udhaar & Payment', text: 'Track credit and payments' },
  { icon: BarChart3, title: 'Reports & Analytics', text: 'Get business insights' },
  { icon: Bell, title: 'Reminders & Alerts', text: 'Never miss a due date' },
];

const steps = [
  ['01', 'Add Customer', 'Customer ki details add karein aur login ID milegi.'],
  ['02', 'Record Udhaar / Payment', 'Udhaar ya payment ki entry karein, sab track hota rahega.'],
  ['03', 'Manage & Grow', 'Reports, reminders aur insights se apne business ko manage karein.'],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f8f5ee] text-[#17324d]">
      <header className="sticky top-0 z-30 border-b border-[#e8e0d2] bg-[#fffdf8]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-4 sm:px-5 lg:px-10">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 sm:gap-3" aria-label="Smart Khata AI home">
            <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-[#17324d] text-white shadow-sm">
              <WalletCards className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="leading-none">
              <div className="text-[19px] sm:text-[22px] font-extrabold tracking-tight">
                Smart <span className="text-[#ed6a25]">Khata</span> AI
              </div>
              <div className="mt-1 hidden text-[11px] font-medium tracking-[0.12em] text-[#5d6f80] sm:block">Digital Khata · Smart Business</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <a className="text-[#ed6a25]" href="#home">Home</a>
            <a className="hover:text-[#ed6a25]" href="#features">Features</a>
            <a className="hover:text-[#ed6a25]" href="#how-it-works">How it works</a>
            <a className="hover:text-[#ed6a25]" href="#about">About</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/login/customer"
              id="nav-customer-login"
              className="hidden items-center gap-2 rounded-lg border border-[#aeb9c3] bg-white px-3 py-2 text-xs font-bold text-[#17324d] hover:border-[#17324d] transition-colors sm:inline-flex sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <UserRound className="h-4 w-4" /> Customer Login
            </Link>
            <Link
              to="/login/admin"
              id="nav-admin-login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#17324d] px-3 py-2 text-xs font-bold text-white hover:bg-[#10273b] transition-colors sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <LockKeyhole className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Admin Login
            </Link>
            <Link
              to="/register"
              id="nav-create-shop"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ed6a25] px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#d95c1a] active:scale-[0.99] transition-all sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Store className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Create Shop
            </Link>
          </div>
        </div>
      </header>

      <main id="home">
        <section className="overflow-hidden bg-[#f7f0e5]">
          <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex items-center px-6 py-14 sm:px-10 sm:py-20 lg:px-14 xl:px-20">
              <div className="max-w-[620px]">
                <p className="mb-5 text-sm font-bold tracking-[0.04em] text-[#617184]">Digital Khata for Kirana & Local Businesses</p>
                <h1 className="text-5xl font-black leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[62px]">
                  Apne Dukaan ka<br />
                  <span className="text-[#ed6a25]">Udhaar</span> Ab Digital
                </h1>
                <p className="mt-7 max-w-[570px] text-lg leading-8 text-[#42566b]">
                  Smart Khata AI aapke kirana ya general store ke liye ek simple aur easy solution hai. Customer ka udhaar, payment, balance sab kuch ek jagah par.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    to="/login/admin"
                    id="hero-admin-login"
                    className="inline-flex items-center gap-3 rounded-xl bg-[#17324d] px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-[#10273b] transition-colors"
                  >
                    <LockKeyhole className="h-5 w-5" /> Admin Login <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login/customer"
                    id="hero-customer-login"
                    className="inline-flex items-center gap-3 rounded-xl border border-[#9eabb6] bg-white px-6 py-3.5 text-base font-bold text-[#17324d] hover:border-[#17324d] transition-colors"
                  >
                    <UserRound className="h-5 w-5" /> Customer Login <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <span className="text-sm font-medium text-[#5d6f80]">New shop owner?</span>
                  <Link
                    to="/register"
                    id="hero-create-shop"
                    className="group inline-flex items-center gap-1 text-sm font-bold text-[#ed6a25] transition-colors hover:text-[#d95c1a] hover:underline"
                  >
                    <span>Create your shop &rarr;</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="min-h-[390px] bg-[#e8d5bd] lg:min-h-[540px]">
              <img src={shopVisual} alt="Local shop with Smart Khata dashboard" className="h-full w-full object-cover object-center" />
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-[#e9e9e6] bg-white">
          <div className="mx-auto grid max-w-[1250px] divide-y divide-[#e4e6e7] px-5 py-8 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:px-8">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-center gap-4 px-5 py-5 text-center sm:justify-center lg:block lg:px-8 lg:py-4">
                <Icon className="h-10 w-10 shrink-0 text-[#ed6a25] lg:mx-auto" strokeWidth={1.8} />
                <div className="text-left lg:mt-3 lg:text-center">
                  <h2 className="font-bold text-[#17324d]">{title}</h2>
                  <p className="mt-1 text-sm text-[#607285]">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="bg-[#f3f6f9] py-14 sm:py-16">
          <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
            <div className="text-center">
              <h2 className="text-3xl font-black text-[#17324d] sm:text-4xl">How It Works</h2>
              <p className="mt-2 text-[#607285]">Bas 3 simple steps mein apka digital khata shuru ho jata hai.</p>
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {steps.map(([number, title, text], index) => (
                <div key={number} className="relative border-t border-[#d6dde3] pt-6 md:px-5">
                  <span className={`absolute -top-5 left-5 flex h-10 w-10 items-center justify-center rounded-full text-sm font-black text-white ${index === 0 ? 'bg-[#2d75d7]' : index === 1 ? 'bg-[#41a56b]' : 'bg-[#ed6a25]'}`}>
                    {index + 1}
                  </span>
                  <h3 className="pt-4 text-lg font-extrabold text-[#17324d]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#607285]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="bg-[#17324d] py-10 text-white">
          <div className="mx-auto flex max-w-[1250px] flex-col gap-5 px-5 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ed6a25]">
                <WalletCards className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xl font-extrabold">Smart <span className="text-[#ed8a4d]">Khata</span> AI</div>
                <p className="text-xs text-[#b7c5d2]">Digital Khata · Smart Business</p>
              </div>
            </div>
            <p className="text-sm text-[#d4dee7]">Made for local shops · Simple · Secure · Reliable</p>
          </div>
        </section>
      </main>
    </div>
  );
}
