import Link from "next/link";

export default function PortfolioHeader() {
  return (
    <header>
      <nav className="navbar">
        <Link href="/#hero">
          <img src="/logo-example.png" alt="Logo" className="logo" />
        </Link>
        <ul className="feature-list">
          <li>
            <Link href="/#hero">Home</Link>
          </li>
          <li>
            <Link href="/#about">About</Link>
          </li>
          <li>
            <Link href="/#project">Project</Link>
          </li>
          <li>
            <Link href="/#contact">Contact</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
