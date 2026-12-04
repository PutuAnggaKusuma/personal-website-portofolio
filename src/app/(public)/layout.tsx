import "./portfolio.css";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="portfolio-shell">{children}</div>;
}
