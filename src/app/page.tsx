import { Logo } from "@/ui/Logo";
import { PayRun } from "@/ui/PayRun";

export default function HomePage() {
  return (
    <div className="hatched min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col border-line bg-white xl:border-x">
        <header className="crossed flex items-center justify-between gap-6 border-b border-line px-5 py-5 sm:px-10">
          <Logo />
          <span className="text-sm text-muted">Unofficial prototype</span>
        </header>
        <main className="flex-1">
          <PayRun />
        </main>
        <footer className="crossed-top border-t border-line px-5 py-6 text-sm text-muted sm:px-10">
          <p className="max-w-prose">
            All companies, contracts and amounts are fictional. This tool proposes, a person approves. It never pays
            anyone and sends no email.
          </p>
        </footer>
      </div>
    </div>
  );
}
