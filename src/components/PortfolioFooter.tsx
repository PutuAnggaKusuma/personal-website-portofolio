import Link from "next/link";

export default function PortfolioFooter() {
  return (
    <footer id="contact">
      <div className="personal-contact">
        <h1 className="name">Wikan Personal Contact</h1>
      </div>

      <div className="personal-contact-detail">
        <div className="row-contact">
          <p>PHONE</p>
          <p>+6283115392387</p>
        </div>
        <div className="row-contact">
          <p>EMAIL</p>
          <p>Wikans@gmail.com</p>
        </div>
        <div className="row-contact">
          <p>INSTAGRAM</p>
          <p>@at.maha</p>
        </div>
      </div>

      <div className="all-right-reserved">
        <p>@wikans, 2024. All Right Reserved</p>
        <Link href="/admin" className="admin-footer-link">
          Admin Dashboard
        </Link>
      </div>
    </footer>
  );
}
