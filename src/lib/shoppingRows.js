// Live shopping list shown during prep. Reads the shop_* Ink vars and lists
// each flagged item by name, so adding something gives immediate feedback.
// Order roughly matches the prep flow.
// storeItems: the shop items that tick a row off (same rules as the checkout in InkStory)
const ROWS = [
  { flag: 'shop_water',      key: 'water',      storeItems: ['water'] },
  { flag: 'shop_food',       key: 'food',       storeItems: ['canned', 'crackers', 'nuts', 'energy_bars', 'chocolate', 'bread', 'honey_jam', 'peanut_butter'] },
  { flag: 'shop_flashlight', key: 'flashlight', storeItems: ['flashlight'] },
  { flag: 'shop_batteries',  key: 'batteries',  storeItems: ['batteries'] },
  { flag: 'shop_powerbank',  key: 'powerbank',  storeItems: ['power_bank'] },
  { flag: 'shop_headlamp',   key: 'headlamp',   storeItems: ['headlamp'] },
  { flag: 'shop_lantern',    key: 'lantern',    storeItems: ['lantern'] },
  { flag: 'shop_matches',    key: 'matches',    storeItems: ['matches'] },
  { flag: 'shop_radio',      key: 'radio',      storeItems: ['radio_manual'] },
  { flag: 'shop_warm',       key: 'warm',       storeItems: ['blanket'] },
  { flag: 'shop_meds',       key: 'meds',       storeItems: ['medicines'] },
];

// The list rows for the current game state; the shop shows the same rows
export function shoppingRows(vars, t) {
  if (!vars) return [];
  return ROWS.filter(r => vars[r.flag]).map(r => {
    if (r.key === 'water') {
      const amt = vars.shop_water_amount || 0;
      const label = amt > 0
        ? t('shoppingList.items.water_amount').replace('{n}', amt)
        : t('shoppingList.items.water');
      return { key: r.key, label, storeItems: r.storeItems };
    }
    return { key: r.key, label: t(`shoppingList.items.${r.key}`), storeItems: r.storeItems };
  });
}

