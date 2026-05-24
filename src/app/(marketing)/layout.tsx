export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-full h-full">
      <div className="flex-1 flex flex-col justify-center">
        {children}
      </div>
      <footer className="border-t border-[var(--border)] py-4 bg-transparent mt-auto z-10 w-full shrink-0">
        <div className="max-w-[1400px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
          <div className="flex items-center gap-2 font-bold text-sm text-[var(--text)]">
            <img src="/logo.png" alt="Crew Logo" className="w-5 h-5 object-contain" />
            crew
          </div>
          <div className="text-[var(--muted)] text-xs flex items-center gap-6">
            <span>© {new Date().getFullYear()} Crew</span>
            <a href="mailto:contact@crew.tinobritty.me" className="hover:text-[var(--text)] transition-colors underline decoration-[var(--muted-2)] underline-offset-4">Contact us for Pricing</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
