import { Wrench, CheckCircle2, ShieldCheck, MessagesSquare } from 'lucide-react';

const highlights = [
  {
    icon: CheckCircle2,
    title: 'Report issues in seconds',
    description: 'Electricity, plumbing, internet, carpentry, cleaning — all in one place.',
  },
  {
    icon: MessagesSquare,
    title: 'Stay updated',
    description: 'Follow progress through status changes and comments from the maintenance team.',
  },
  {
    icon: ShieldCheck,
    title: 'Built for both sides',
    description: 'Residents track their own requests. Admins assign staff and resolve tickets.',
  },
];

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="flex w-full flex-col justify-center px-4 py-10 sm:px-8 lg:w-[46%] lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Wrench className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">CampusFix</p>
              <p className="text-xs text-slate-500">Hostel &amp; Campus Maintenance Tracker</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>

          <div className="mt-8">{children}</div>
        </div>
      </div>

      <div className="relative hidden flex-1 overflow-hidden bg-indigo-700 lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-indigo-900/50 blur-3xl" />
        <div className="relative max-w-md">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
            Campus maintenance, simplified
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-tight text-white">
            From broken fan to fixed — without the follow-up chaos.
          </h2>
          <ul className="mt-10 space-y-6">
            {highlights.map(({ icon: Icon, title: itemTitle, description }) => (
              <li key={itemTitle} className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-sm leading-6 text-indigo-100">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
