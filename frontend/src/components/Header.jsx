import { Link } from 'react-router-dom';

export default function Header({ cartCount = 0, cartTotal = 0, onCart, onLogout }) {
  return (
    <header className="header-wrap">
      <div className="header">
        <Link className="logo" to="/">
          <img src="/noma-logo.jpg" alt="" />
          NOMA COFFEE
        </Link>

        <nav aria-label="Основна навігація">
          {onCart ? (
            <button className="cart-button" aria-haspopup="dialog" onClick={onCart}>
              Кошик ({cartCount}) · <span>{cartTotal.toFixed(2)} ₴</span>
            </button>
          ) : <Link to="/">Меню</Link>}
          {onLogout
            ? <button onClick={onLogout}>Вийти</button>
            : <Link to="/admin">Адміністратор</Link>}
        </nav>
      </div>
    </header>
  );
}
