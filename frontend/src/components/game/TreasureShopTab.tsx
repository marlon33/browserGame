import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tItemDesc, tItemName } from '@/utils/translateDb';
import type { BagItemFilter } from '@/components/game/InventoryBagTab';
import type { Item } from '@/types/game';

interface TreasureShopTabProps {
  shopItems: Item[];
  spiritStones: number;
  isLoading: boolean;
  isBuying: boolean;
  rarityColors: Record<Item['rarity'], string>;
  formatItemStats: (item: Item) => string;
  onBuyItem: (itemId: number, quantity: number) => void;
}

export function TreasureShopTab({
  shopItems,
  spiritStones,
  isLoading,
  isBuying,
  rarityColors,
  formatItemStats,
  onBuyItem,
}: TreasureShopTabProps) {
  const { t } = useTranslation();
  const [shopFilter, setShopFilter] = useState<BagItemFilter>('all');

  const filteredShop = useMemo(
    () => (shopFilter === 'all' ? shopItems : shopItems.filter((i) => i.type === shopFilter)),
    [shopItems, shopFilter]
  );

  const filterOptions: { key: BagItemFilter; label: string }[] = [
    { key: 'all', label: t('bag.filterAll') },
    { key: 'weapon', label: t('bag.filterWeapon') },
    { key: 'armor', label: t('bag.filterArmor') },
    { key: 'accessory', label: t('bag.filterAccessory') },
    { key: 'consumable', label: t('bag.filterConsumable') },
  ];

  return (
    <div className="form-stack">
      <h3 className="rpg-display" style={{ fontSize: '1.12rem', color: '#fde68a' }}>
        {t('shop.title')}
      </h3>

      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
        {filterOptions.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setShopFilter(f.key)}
            style={{
              padding: '0.35rem 0.7rem',
              borderRadius: '999px',
              border: shopFilter === f.key ? '1px solid rgba(255,236,179,0.35)' : '1px solid rgba(255,255,255,0.08)',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: shopFilter === f.key ? 'var(--gold-primary)' : 'var(--bg-slot)',
              color: shopFilter === f.key ? '#090b10' : 'var(--text-muted)',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{t('shop.loading')}</p>
      ) : (
        <div className="form-stack">
          {filteredShop.map((item) => {
            const canBuy1 = spiritStones >= item.buy_price;
            const canBuy5 = spiritStones >= item.buy_price * 5;
            const rColor = rarityColors[item.rarity];

            return (
              <div
                key={item.id}
                className="relic-slot"
                style={{
                  padding: '0.9rem',
                  borderRadius: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: rColor, fontSize: '0.94rem' }}>
                    {tItemName(t, item)}
                  </strong>
                  <span className="rpg-nums" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {t(`bag.types.${item.type}`)} •{' '}
                    {t('common.levelShort', { level: item.required_level })}
                  </span>
                </div>

                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.22rem' }}>
                  {tItemDesc(t, item)}
                </p>

                <div className="rpg-nums" style={{ fontSize: '0.76rem', color: 'var(--jade-accent)', marginTop: '0.25rem' }}>
                  {formatItemStats(item)}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '0.7rem',
                    gap: '0.4rem',
                  }}
                >
                  <strong className="rpg-nums" style={{ fontSize: '0.84rem', color: 'var(--gold-primary)' }}>
                    {item.buy_price} {t('common.stonesShort')}
                  </strong>

                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      disabled={isBuying || !canBuy1}
                      onClick={() => onBuyItem(item.id, 1)}
                      style={{
                        minHeight: '36px',
                        padding: '0 0.85rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: canBuy1 ? 'var(--gold-primary)' : '#374151',
                        color: canBuy1 ? '#090b10' : '#9ca3af',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: canBuy1 ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {t('shop.buyOne')}
                    </button>

                    {item.type === 'consumable' && (
                      <button
                        type="button"
                        disabled={isBuying || !canBuy5}
                        onClick={() => onBuyItem(item.id, 5)}
                        style={{
                          minHeight: '36px',
                          padding: '0 0.7rem',
                          borderRadius: '8px',
                          border: '1px solid var(--gold-primary)',
                          background: 'transparent',
                          color: canBuy5 ? 'var(--gold-primary)' : '#6b7280',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: canBuy5 ? 'pointer' : 'not-allowed',
                        }}
                      >
                        x5
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}