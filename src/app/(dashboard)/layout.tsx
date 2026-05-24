export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="page-root max-w-6xl mx-auto py-8">{children}</div>;
}
