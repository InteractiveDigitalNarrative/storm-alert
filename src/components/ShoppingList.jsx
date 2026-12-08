import { useState } from 'react';
import './ShoppingList.css';
import { useTranslation } from '../hooks/useTranslation';
import { useAudioContext } from '../context/AudioContext';
import { Cart, Tick } from './ui/icons';
import { shoppingRows } from '../lib/shoppingRows';


// A list button in the story's top bar with the count; opens the original list card.
// In the shop the same rows show inside the shop screen instead (StoreOverlay).
function ShoppingList({ vars }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  // Manual "bought it" ticks — independent of any game state, purely so the
  // player can cross off items as they physically grab them in the store.
  const [checked, setChecked] = useState({});
  const [open, setOpen] = useState(false);

  const items = shoppingRows(vars, t);

  if (items.length === 0) return null;

  const toggleChecked = (key) => {
    if (!checked[key]) playSfx('tick');
    setChecked(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const remaining = items.filter(item => !checked[item.key]).length;

  const list = (
    <div className="sa-slist__card">
      <div className="sa-slist__head">
        <h3 id="slist-title"><Cart aria-hidden="true" />{t('shoppingList.title')}</h3>
        <span className="sa-slist__left">{remaining}</span>
      </div>
      <ul className="sa-slist__items" aria-labelledby="slist-title">
        {items.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              className={`sa-slist__item${checked[item.key] ? ' is-done' : ''}`}
              aria-pressed={!!checked[item.key]}
              onClick={() => toggleChecked(item.key)}
            >
              <span className="sa-slist__box" aria-hidden="true">{checked[item.key] && <Tick />}</span>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      <p className="sa-slist__hint">{t('shoppingList.hint')}</p>
    </div>
  );

  return (
    <div className="sa-slist">
      <button
        type="button"
        className={`bar-tool sa-gamebar__tool sa-slist__btn${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-label={`${t('shoppingList.title')}: ${items.length}`}
        title={t('shoppingList.title')}
        onClick={() => setOpen(v => !v)}
      >
        <Cart />
        <span className="sa-slist__count" aria-hidden="true" key={items.length}>{items.length}</span>
      </button>
      {open && (
        <div className="sa-slist__pop" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } }}>
          {list}
        </div>
      )}
    </div>
  );
}

export default ShoppingList;
