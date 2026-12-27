import { useEffect, useState } from 'react';
import { api } from '../api';
import CartModal from './CartModal';
import Header from './Header';

export default function MenuPage() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState('Усі');
  const [cartOpen, setCartOpen] = useState(false);
  const [menuState, setMenuState] = useState('loading');

  async function loadMenu() {
    setMenuState('loading');
    try {
      const data = await api.getProducts();
      setProducts(data);
      setMenuState(data.length ? 'ready' : 'empty');
    } catch {
      setMenuState('error');
    }
  }

  useEffect(() => {
    loadMenu();
  }, []);

  function changeQuantity(product, amount) {
    setMenuState('ready');
    setCart((current) => {
      if (!current.some((item) => item.product._id === product._id)) {
        return amount > 0 ? [...current, { product, quantity: amount }] : current;
      }

      return current.map((item) => item.product._id === product._id
        ? { ...item, quantity: item.quantity + amount }
        : item
      ).filter((item) => item.quantity > 0);
    });
  }

  const categories = ['Усі', ...new Set(products.map((product) => product.category))];
  const visibleProducts = category === 'Усі'
    ? products
    : products.filter((product) => product.category === category);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div>
      <Header cartCount={count} cartTotal={total} onCart={() => setCartOpen(true)} />

      <section className="hero">
        <p>Coffee Spot</p>
        <h1>Наше меню</h1>
        <span>Кава та свіжі десерти</span>
      </section>

      <main className="container">
        {products.length > 0 && (
          <div className="categories">
            {categories.map((item) => (
              <button key={item} aria-pressed={item === category} onClick={() => setCategory(item)}>
                {item}
              </button>
            ))}
          </div>
        )}

        {menuState === 'loading' && <p className="message" role="status">Завантаження меню...</p>}
        {menuState === 'empty' && <p className="message" role="status">Меню поки порожнє.</p>}
        {menuState === 'error' && <p className="error" role="alert">Не вдалося завантажити меню.</p>}
        {menuState === 'success' && <p className="message" role="status">Замовлення успішно оформлено!</p>}
        {(menuState === 'error' || menuState === 'empty') && (
          <button className="primary retry" onClick={loadMenu}>Оновити меню</button>
        )}
        <div className="product-grid">
          {visibleProducts.map((product) => (
            <article className="product" key={product._id}>
              <img src={product.imageUrl || '/noma-logo.jpg'} alt="" loading="lazy" />
              <div>
                <h2>{product.name}</h2>
                {product.description && <p>{product.description}</p>}
                <strong>{Number(product.price).toFixed(2)} ₴</strong>
              </div>
              <button className="add" aria-label={`Додати до кошика: ${product.name}`}
                onClick={() => changeQuantity(product, 1)}>+</button>
            </article>
          ))}
        </div>
      </main>

      {cartOpen && (
        <CartModal
          items={cart}
          total={total}
          onChange={changeQuantity}
          onClose={() => setCartOpen(false)}
          onSuccess={() => {
            setCart([]);
            setCartOpen(false);
            setMenuState('success');
          }}
        />
      )}
    </div>
  );
}
