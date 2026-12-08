import { useState, useCallback, useMemo, useEffect } from 'react';
import './StoreOverlay.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { Arrow, Back, Cart, Clock, Tick } from './ui/icons';
import { shoppingRows } from '../lib/shoppingRows';
import { WATER_CARRY_LIMIT, SOLD_OUT_ITEMS } from '../lib/storeRules';

// Structural data only — translatable text comes from t()
const STORE_ITEMS = [
  // essentials
  { id: 'water',          emoji: '💧', category: 'essentials', quality: 'good' },
  { id: 'batteries',      emoji: '🔋', category: 'essentials', quality: 'good' },
  { id: 'candles',        emoji: '🕯️', category: 'essentials', quality: 'good' },
  { id: 'first_aid',      emoji: '🩹', category: 'essentials', quality: 'good' },
  { id: 'medicines',      emoji: '💊', category: 'essentials', quality: 'good' },
  { id: 'blanket',        emoji: '🛏️', category: 'essentials', quality: 'good' },
  { id: 'flashlight',     emoji: '🔦', category: 'essentials', quality: 'good' },
  { id: 'headlamp',       emoji: '💡', category: 'essentials', quality: 'good' },
  { id: 'lantern',        emoji: '🏮', category: 'essentials', quality: 'good' },
  { id: 'matches',        emoji: '🔥', category: 'essentials', quality: 'okay' },
  { id: 'power_bank',     emoji: '📱', category: 'essentials', quality: 'okay' },
  { id: 'hand_sanitizer', emoji: '🧴', category: 'essentials', quality: 'okay' },
  { id: 'radio_manual',   emoji: '📻', category: 'essentials', quality: 'okay' },
  { id: 'whistle',        emoji: '🔔', category: 'essentials', quality: 'okay' },
  { id: 'scented_candle', emoji: '🪔', category: 'essentials', quality: 'okay' },
  // food
  { id: 'canned',         emoji: '🥫', category: 'food', quality: 'good' },
  { id: 'crackers',       emoji: '🍪', category: 'food', quality: 'good' },
  { id: 'nuts',           emoji: '🥜', category: 'food', quality: 'good' },
  { id: 'energy_bars',    emoji: '🍫', category: 'food', quality: 'good' },
  { id: 'chocolate',      emoji: '🍫', category: 'food', quality: 'good' },
  { id: 'bread',          emoji: '🍞', category: 'food', quality: 'good' },
  { id: 'honey_jam',      emoji: '🍯', category: 'food', quality: 'good' },
  { id: 'peanut_butter',  emoji: '🥜', category: 'food', quality: 'good' },
  { id: 'dried',          emoji: '🍝', category: 'food', quality: 'okay' },
  { id: 'instant_noodles',emoji: '🍜', category: 'food', quality: 'okay' },
  { id: 'frozen',         emoji: '🧊', category: 'food', quality: 'bad' },
  { id: 'milk',           emoji: '🥛', category: 'food', quality: 'bad' },
  { id: 'fresh',          emoji: '🥬', category: 'food', quality: 'bad' },
  { id: 'yogurt',         emoji: '🥣', category: 'food', quality: 'bad' },
  { id: 'sushi',          emoji: '🍣', category: 'food', quality: 'bad' },
  { id: 'deli',           emoji: '🥩', category: 'food', quality: 'bad' },
  { id: 'birthday_cake',  emoji: '🎂', category: 'food', quality: 'bad' },
  // luxury
  { id: 'playing_cards',  emoji: '🃏', category: 'luxury', quality: 'good' },
  { id: 'board_game',     emoji: '🎲', category: 'luxury', quality: 'okay' },
  { id: 'book',           emoji: '📚', category: 'luxury', quality: 'okay' },
  { id: 'cigarettes',     emoji: '🚬', category: 'luxury', quality: 'okay' },
  { id: 'alcohol',        emoji: '🍺', category: 'luxury', quality: 'okay' },
  { id: 'energy_drink',   emoji: '🥤', category: 'luxury', quality: 'okay' },
  { id: 'video_games',    emoji: '🎮', category: 'luxury', quality: 'bad' },
  { id: 'tv',             emoji: '📺', category: 'luxury', quality: 'bad' },
  { id: 'fashion',        emoji: '👗', category: 'luxury', quality: 'bad' },
  { id: 'perfume',        emoji: '💐', category: 'luxury', quality: 'bad' },
  { id: 'espresso',       emoji: '☕', category: 'luxury', quality: 'bad' },
  { id: 'flowers',        emoji: '🌹', category: 'luxury', quality: 'bad' },
  { id: 'sunglasses',     emoji: '🕶️', category: 'luxury', quality: 'bad' },
  { id: 'gym_weights',    emoji: '🏋️', category: 'luxury', quality: 'bad' },
];

const CATEGORY_IDS = ['essentials', 'food', 'luxury'];

// Maps a pantry-derived gap to the store item ids that can fill it.
const GAP_ITEM_MAP = {
  shelf_stable_protein: ['canned', 'nuts', 'peanut_butter'],
  no_cook_food:         ['canned', 'nuts', 'peanut_butter', 'energy_bars', 'crackers', 'chocolate', 'honey_jam'],
  kid_snack:            ['energy_bars', 'chocolate', 'crackers', 'peanut_butter'],
  soft_food:            ['honey_jam', 'peanut_butter', 'bread'],
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function StoreOverlay({ shopWaterAmount, lateTrip = false, shoppingGaps = [], shopVars, onClose, onCancel, onTimeCostChange }) {
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const [basket, setBasket] = useState([]);
  const [badClicks, setBadClicks] = useState([]);
  const [expandedFeedback, setExpandedFeedback] = useState(null);
  const [shakingItem, setShakingItem] = useState(null);

  const { playSfx } = useAudioContext();

  const shuffledItems = useMemo(() => shuffle(STORE_ITEMS), []);

  // the door sound that used to play on the old "Enter the store" button
  useEffect(() => { playSfx('open'); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const getItemText = useCallback((item) => {
    const data = t(`store.items.${item.id}`);
    return {
      name: data?.name ?? item.id,
      description: data?.description ?? '',
      feedback: data?.feedback ?? null,
    };
  }, [t]);

  // Late trip: the shelves that empty first are bare (logic review E2)
  const isSoldOut = useCallback((item) => lateTrip && SOLD_OUT_ITEMS.includes(item.id), [lateTrip]);

  const handleItemClick = useCallback((item) => {
    if (isSoldOut(item)) return;
    if (expandedFeedback === item.id) {
      setExpandedFeedback(null);
      return;
    }

    const { feedback } = getItemText(item);

    if (basket.includes(item.id)) {
      if (feedback) setExpandedFeedback(item.id);
      return;
    }

    if (item.quality === 'bad') {
      setShakingItem(item.id);
      setTimeout(() => setShakingItem(null), 500);
      setBadClicks(prev => prev.includes(item.id) ? prev : [...prev, item.id]);
      setExpandedFeedback(item.id);
      playSfx('fail');
      return;
    }

    if (item.quality === 'okay') {
      setBasket(prev => [...prev, item.id]);
      setExpandedFeedback(item.id);
      playSfx('purchase');
      return;
    }

    setBasket(prev => [...prev, item.id]);
    playSfx('purchase');
  }, [basket, expandedFeedback, playSfx, getItemText, isSoldOut]);

  const BASE_VISIT_COST = 20;
  const timeCost = BASE_VISIT_COST + basket.length + badClicks.length;

  // One shopping list: what prep put on the list, then the kitchen-check gaps.
  // A row is struck through as soon as a matching item is in the basket.
  // Rows are fixed when the shop opens (checkout clears the list flags).
  const [listRows] = useState(() => [
    ...shoppingRows(shopVars, t),
    ...shoppingGaps.map(gap => ({ key: `gap_${gap}`, label: t(`storeNote.labels.${gap}`), storeItems: GAP_ITEM_MAP[gap] || [] })),
  ]);
  const listStatus = listRows.map(row => ({ ...row, covered: row.storeItems.some(id => basket.includes(id)) }));
  const rowsCovered = listStatus.filter(r => r.covered).length;

  useEffect(() => {
    onTimeCostChange?.(timeCost);
  }, [timeCost, onTimeCostChange]);

  const handleCheckout = () => { playSfx('close'); onClose(basket, timeCost, listStatus); };

  // Every item is on the shelf; the shopping list is only a reminder
  const isAvailable = () => true;

  const getDescription = (item) => {
    const { description } = getItemText(item);
    if (isSoldOut(item)) return t('store.soldOut');
    if (item.id === 'water' && shopWaterAmount > WATER_CARRY_LIMIT) return t('store.waterCarry').replace('{n}', WATER_CARRY_LIMIT);
    if (item.id === 'water') return shopWaterAmount ? `${shopWaterAmount}L` : description;
    return description;
  };

  // Text labels may still carry the old look's emoji or arrows; the design draws its own
  const plain = (text) => text.replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').replace(/\s*→\s*$/, '').trim();

  return (
    <div className="store-overlay" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('dialogs.store')}>
      <div className="store-container">

        <div className="store-header">
          {onCancel && (
            <button type="button" className="minigame-back-btn" onClick={onCancel}>
              <Back aria-hidden="true" />{t('inkStory.hub.goBack')}
            </button>
          )}
          <span className="store-title">{t('store.headerTitle')}</span>
          <span className="store-subtitle">{t('store.headerSubtitle')}</span>
          {/* Fewer taps (C5): the time rule sits here instead of on its own screen first */}
          <p className="store-rule"><Clock aria-hidden="true" />{t('store.warningRule')}</p>
          {lateTrip && <p className="store-rule store-rule-late">{t('store.soldOutRule')}</p>}
        </div>

        {listStatus.length > 0 && (
          <div className="store-note">
            <div className="store-note-header">
              <span className="store-note-title"><Cart aria-hidden="true" />{t('shoppingList.title')}</span>
              <span className="store-note-progress" aria-live="polite">
                {rowsCovered} / {listStatus.length} {t('storeNote.covered')}
              </span>
            </div>
            <ul className="store-note-chips">
              {listStatus.map(({ key, label, covered }) => (
                <li
                  key={key}
                  className={`store-note-chip ${covered ? 'store-note-chip-covered' : ''}`}
                >
                  <span className="store-note-check" aria-hidden="true">{covered && <Tick />}</span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="store-shelves">
          {CATEGORY_IDS.map(catId => {
            const items = shuffledItems.filter(i => i.category === catId && isAvailable(i));
            if (items.length === 0) return null;

            const catText = t(`store.categories.${catId}`);

            return (
              <div key={catId} className="store-category">
                <div className={`store-category-header store-category-${catId}`}>
                  <div>
                    <span className="store-category-name">{catText.label}</span>
                    <span className="store-category-desc">{catText.description}</span>
                  </div>
                </div>

                <div className="store-items-grid">
                  {items.map(item => {
                    const inBasket   = basket.includes(item.id);
                    const isShaking  = shakingItem === item.id;
                    const isExpanded = expandedFeedback === item.id;
                    const { name, feedback } = getItemText(item);

                    const selectedClass = inBasket
                      ? item.quality === 'okay' ? 'store-item-selected-okay' : 'store-item-selected'
                      : '';
                    const expandedBadClass = isExpanded && item.quality === 'bad' ? 'store-item-expanded-bad' : '';

                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={[
                          'store-item',
                          `store-item-${item.quality}`,
                          selectedClass,
                          expandedBadClass,
                          isShaking ? 'store-item-shake' : '',
                          isSoldOut(item) ? 'store-item-soldout' : '',
                        ].join(' ')}
                        onClick={() => handleItemClick(item)}
                        disabled={(inBasket && item.quality === 'good') || isSoldOut(item)}
                      >
                        <span className="store-item-emoji" aria-hidden="true">{item.emoji}</span>
                        <span className="store-item-name">{name}</span>
                        <span className="store-item-desc">{getDescription(item)}</span>
                        {inBasket && (
                          <span className={`store-item-check${item.quality === 'okay' ? ' store-item-check-okay' : ''}`}>
                            <Tick />
                          </span>
                        )}
                        {isExpanded && feedback && (
                          <span className={`store-item-feedback store-item-feedback-${item.quality}`}>
                            {feedback}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* basket and checkout stay together at the foot */}
        <div className="store-foot">
        <div className="store-basket">
          <div className="store-basket-header">
            <span className="store-basket-label"><Cart aria-hidden="true" />{plain(t('store.basketLabel'))}</span>
            <span className="store-basket-time"><Clock aria-hidden="true" /> +{timeCost} min</span>
          </div>
          <div className="store-basket-items">
            {basket.length === 0 && (
              <span className="store-basket-empty">{t('store.basketEmpty')}</span>
            )}
            {basket.map(id => {
              const item = STORE_ITEMS.find(i => i.id === id);
              const { name } = getItemText(item);
              return (
                <span
                  key={id}
                  className={`store-basket-chip${item.quality === 'okay' ? ' store-basket-chip-okay' : ''}`}
                >
                  {name}
                </span>
              );
            })}
          </div>
        </div>

        <button type="button" className="act-go store-checkout-btn" onClick={handleCheckout}>
          <span>{t('store.checkout')}</span><Arrow aria-hidden="true" />
        </button>
        </div>
      </div>

    </div>
  );
}

export default StoreOverlay;
