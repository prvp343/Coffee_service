import { useLayoutEffect, useRef, useState } from 'react';
import { api } from '../api';

function getPickupDate(time) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  if (date <= new Date()) {
    throw new Error('Виберіть майбутній час отримання на сьогодні.');
  }
  return date.toISOString();
}

export default function CartModal({ items, total, onChange, onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const dialog = useRef(null);

  useLayoutEffect(() => {
    const cart = dialog.current;
    cart.showModal();
    return () => cart.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setError('');

    try {
      await api.createOrder({
        customerName: name.trim(),
        pickupTime: getPickupDate(time),
        items: items.map(({ product, quantity }) => ({
          product: product._id,
          quantity,
        })),
      });
      onSuccess();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog ref={dialog} className="cart" aria-labelledby="cart-title" onCancel={onClose}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <div>
        <div className="cart-title">
          <h2 id="cart-title">Ваш кошик</h2>
          <button aria-label="Закрити кошик" onClick={onClose}>×</button>
        </div>

        {!items.length && <p className="muted">Кошик порожній.</p>}
        {items.map(({ product, quantity }) => (
          <div className="cart-item" key={product._id}>
            <span>
              <b>{product.name}</b>
              <small>{Number(product.price).toFixed(2)} ₴ за шт.</small>
            </span>
            <div className="quantity">
              <button aria-label={`${quantity === 1 ? 'Видалити з кошика' : 'Зменшити кількість'}: ${product.name}`}
                onClick={() => onChange(product, -1)}>−</button>
              <b>{quantity}</b>
              <button aria-label={`Збільшити кількість: ${product.name}`}
                onClick={() => onChange(product, 1)}>+</button>
            </div>
          </div>
        ))}

        <form onSubmit={submit}>
          <strong aria-live="polite">Разом: {total.toFixed(2)} ₴</strong>
          <label>Ім’я<input maxLength={100} value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Час отримання<input type="time" value={time} onChange={(event) => setTime(event.target.value)} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={!items.length || sending}>
            {sending ? 'Надсилання...' : 'Оформити замовлення'}
          </button>
        </form>
      </div>
    </dialog>
  );
}
