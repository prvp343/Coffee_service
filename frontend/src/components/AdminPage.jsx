import { useEffect, useState } from 'react';
import { api } from '../api';
import Header from './Header';

export default function AdminPage({ onLogout }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [statusUpdate, setStatusUpdate] = useState({});
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState({});

  async function loadData() {
    try {
      const [productList, orderList] = await Promise.all([api.getProducts(), api.getOrders()]);
      setProducts(productList);
      setOrders(orderList);
    } catch (error) {
      setNotice({ error: error.message });
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function editProduct(product) {
    setEditing(product);
    setNotice({});
    document.getElementById('product-form')?.scrollIntoView();
  }

  async function removeProduct(product) {
    if (!window.confirm(`Видалити «${product.name}»?`)) return;

    try {
      await api.deleteProduct(product._id);
      if (editing?._id === product._id) setEditing(null);
      setNotice({ message: 'Товар видалено.' });
      loadData();
    } catch (error) {
      setNotice({ error: error.message });
    }
  }

  async function changeStatus(id, status) {
    setStatusUpdate({ saving: true });

    try {
      const updated = await api.updateOrderStatus(id, status);
      setOrders((current) => current.map((order) =>
        order._id === id ? { ...order, status: updated.status } : order
      ));
      setStatusUpdate({});
    } catch (error) {
      setStatusUpdate({ error: error.message });
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const product = Object.fromEntries(new FormData(form));
    product.price = Number(product.price);
    setNotice({});

    try {
      if (editing) await api.updateProduct(editing._id, product);
      else await api.addProduct(product);

      form.reset();
      setEditing(null);
      setNotice({ message: editing ? 'Товар змінено.' : 'Товар додано.' });
      loadData();
    } catch (error) {
      setNotice({ error: error.message });
    }
  }

  return (
    <div>
      <Header onLogout={onLogout} />
      <main className="admin container">
        <h1>Панель адміністратора</h1>
        <p className="muted">Керування меню та замовленнями</p>

        <section id="product-form">
          <h2>{editing ? 'Змінити товар' : 'Новий товар'}</h2>
          <form key={editing?._id ?? 'new'} onSubmit={submit}>
            <label>Назва
              <input name="name" defaultValue={editing?.name} autoFocus={!!editing} maxLength={120} required />
            </label>
            <label>Категорія
              <input name="category" defaultValue={editing?.category} maxLength={60} required />
            </label>
            <label>Ціна, ₴
              <input name="price" type="number" min="0" step="0.01" defaultValue={editing?.price} required />
            </label>
            <label>Посилання на фото
              <input name="imageUrl" type="url" defaultValue={editing?.imageUrl} maxLength={2048} />
            </label>
            <label>Опис
              <input name="description" defaultValue={editing?.description} maxLength={2000} />
            </label>
            <div className="product-actions">
              <button className="primary">{editing ? 'Зберегти' : 'Додати товар'}</button>
              {editing && (
                <button type="button" onClick={() => editProduct(null)}>Скасувати</button>
              )}
            </div>
          </form>
          {notice.error && <p className="error" role="alert">{notice.error}</p>}
          {notice.message && <p className="message" role="status">{notice.message}</p>}
        </section>

        <section>
          <h2>Товари ({products.length})</h2>
          <table className="products-table" aria-label="Товари">
            <thead>
              <tr><th>Назва</th><th>Категорія</th><th>Ціна</th><th>Дії</th></tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td data-label="Назва">{product.name}</td>
                  <td data-label="Категорія">{product.category}</td>
                  <td data-label="Ціна" className="amount">{Number(product.price).toFixed(2)} ₴</td>
                  <td>
                    <div className="product-actions">
                      <button aria-label={`Змінити товар ${product.name}`} onClick={() => editProduct(product)}>
                        Змінити
                      </button>
                      <button className="delete" aria-label={`Видалити товар ${product.name}`}
                        onClick={() => removeProduct(product)}>
                        Видалити
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Замовлення ({orders.length})</h2>
          {statusUpdate.error && <p className="error" role="alert">{statusUpdate.error}</p>}
          <table className="orders-table" aria-label="Замовлення">
            <thead>
              <tr><th>Клієнт</th><th>Час</th><th>Товари</th><th>Сума</th><th>Статус</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td data-label="Клієнт">{order.customerName}</td>
                  <td data-label="Час">{new Date(order.pickupTime).toLocaleString('uk-UA')}</td>
                  <td data-label="Товари">{order.items.map((item) => `${item.product?.name || 'Товар'} × ${item.quantity}`).join(', ')}</td>
                  <td data-label="Сума" className="amount">{Number(order.totalPrice).toFixed(2)} ₴</td>
                  <td data-label="Статус">
                    <select
                      className={order.status ?? 'pending'}
                      aria-label={`Статус замовлення — ${order.customerName}`}
                      value={order.status ?? 'pending'}
                      disabled={statusUpdate.saving}
                      onChange={(event) => changeStatus(order._id, event.target.value)}
                    >
                      <option value="pending">Нове</option>
                      <option value="preparing">Готується</option>
                      <option value="completed">Виконано</option>
                      <option value="cancelled">Скасовано</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && <p className="muted">Замовлень ще немає.</p>}
        </section>
      </main>
    </div>
  );
}
