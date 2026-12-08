import './ShopReceipt.css';
import { useTranslation } from '../hooks/useTranslation';
import { Clock, Close, Tick } from './ui/icons';

// Short note under a bought item (shortened from the old checkout sentences)
const NOTE = {
  batteries: 'batteries', flashlight: 'flashlight', power_bank: 'powerbank',
  headlamp: 'lighting', lantern: 'lighting', blanket: 'warm', medicines: 'meds',
};
const GOOD_FOOD = ['canned', 'crackers', 'nuts', 'energy_bars', 'chocolate', 'bread', 'honey_jam', 'peanut_butter'];
const COOK_FOOD = ['dried', 'instant_noodles'];

// The shop checkout as a receipt: what is in the bag, what is still missing, the time it took.
function ShopReceipt({ receipt }) {
  const { t } = useTranslation();
  if (!receipt) return null;
  const { items, waterAmount, waterLeft = 0, ownsCandles, missing, minutes, goodFood, noUsefulFood } = receipt;

  // the food notes go on the first item of their kind only
  const firstGood = items.find((id) => GOOD_FOOD.includes(id));
  const firstCook = items.find((id) => COOK_FOOD.includes(id));
  const rows = items.map((id) => {
    const name = t(`store.items.${id}`)?.name ?? id;
    let label = name;
    let note = null;
    let warn = false;
    if (id === 'water') {
      if (waterAmount > 0) {
        label = `${name} ${waterAmount}L`;
        note = waterLeft > 0 ? t('shopReceipt.notes.waterCapped').replace('{n}', waterLeft) : t('shopReceipt.notes.water');
        warn = waterLeft > 0;
      }
    } else if (id === 'matches') {
      if (ownsCandles) note = t('shopReceipt.notes.matches');
    } else if (NOTE[id]) {
      note = t(`shopReceipt.notes.${NOTE[id]}`);
    } else if (id === firstGood) {
      note = t('shopReceipt.notes.goodFood');
    } else if (id === firstCook) {
      note = t('shopReceipt.notes.cookFood'); warn = true;
    }
    return { id, label, note, warn };
  });

  const foodList = t('shopReceipt.foodList');

  return (
    <div className="sa-receipt">
      <p className="sa-receipt__time"><Clock aria-hidden="true" />+{minutes} min</p>

      {rows.length > 0 && (
        <section className="sa-receipt__part">
          <h3 className="sa-receipt__head">{t('shopReceipt.inBag')}</h3>
          <ul className="sa-receipt__list">
            {rows.map((r) => (
              <li key={r.id} className="sa-receipt__row">
                <Tick className="sa-receipt__mark" aria-hidden="true" />
                <span>
                  <span className="sa-receipt__name">{r.label}</span>
                  {r.note && <span className={`sa-receipt__note${r.warn ? ' is-warn' : ''}`}>{r.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {missing.length > 0 && (
        <section className="sa-receipt__part is-missing">
          <h3 className="sa-receipt__head">{t('shopReceipt.missing')}</h3>
          <ul className="sa-receipt__list">
            {missing.map((label) => (
              <li key={label} className="sa-receipt__row">
                <Close className="sa-receipt__mark" aria-hidden="true" />
                <span className="sa-receipt__name">{label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {noUsefulFood && <p className="sa-receipt__warn">{t('shopReceipt.noFood')}</p>}

      {!goodFood && Array.isArray(foodList) && (
        <section className="sa-receipt__part is-tip">
          <h3 className="sa-receipt__head">{t('shopReceipt.foodTitle')}</h3>
          <ul className="sa-receipt__tips">
            {foodList.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

export default ShopReceipt;
