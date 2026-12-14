const EMAIL = 'f.alexandru577@gmail.com';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <a href={`mailto:${EMAIL}`} className="footer-email">
          {EMAIL}
        </a>
        <p>&copy; {year} fîntînariu alexandru - All rights reserved.</p>
      </div>
    </footer>
  );
}
