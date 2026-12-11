import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tItemDesc, tItemName } from '@/utils/translateDb';
import type { InventoryItem, Item } from '@/types/game';

export type BagItemFilter = 'all' | 'weapon' | 'armor' | 'accessory' | 'consumable';

interface InventoryBagTabProps {
  inventory: InventoryItem[];
  isLoading: boolean;
  isBusy: boolean;
  rarityColors: Record<Item['rarity'], string>;
  formatItemStats: (item: Item) => string;
  onEquipToggle: (inventoryItemId: number) => void;
  onUseConsumable: (inventoryItemId: number) => void;
  onSellItem: (inventoryItemId: number) => void;
}

const SLOT_ICONS: Record<'weapon' | 'armor' | 'accessory', string> = {
  weapon: '⚔️',
  armor: '🛡️',
  accessory: '💍',
};

const ITEM_TYPE_ICONS: Record<Item['type'], string> = {
  weapon: '⚔️',
  armor: '🛡️',
  accessory: '💍',
  consumable: '🧪',
};

export function InventoryBagTab({
  inventory,
  isLoading,
  isBusy,
  rarityColors,
  formatItemStats,
  onEquipToggle,
  onUseConsumable,
  onSellItem,
}: InventoryBagTabProps) {
  const { t } = useTranslation();
  const [bagFilter, setBagFilter] = useState<BagItemFilter>('all');
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null);

  const equippedSlots = useMemo(() => {
    const weapon = inventory.find((i) => i.is_equipped && i.item.type === 'weapon');
    const armor = inventory.find((i) => i.is_equipped && i.item.type === 'armor');
    const accessory = inventory.find((i) => i.is_equipped && i.item.type === 'accessory');
    return [
      { slot: 'weapon' as const, label: t('bag.slotWeapon'), equipped: weapon },
      { slot: 'armor' as const, label: t('bag.slotArmor'), equipped: armor },
      { slot: 'accessory' as const, label: t('bag.slotAccessory'), equipped: accessory },
    ];
  }, [inventory, t]);

  const bagItems = useMemo(() => {
    return inventory.filter((entry) => {
      if (bagFilter === 'all') {
        return !entry.is_equipped;
      }
      return entry.item.type === bagFilter && !entry.is_equipped;
    });
  }, [inventory, bagFilter]);

  const selectedEntry = useMemo(
    () => inventory.find((entry) => entry.id === selectedEntryId) ?? null,
    [inventory, selectedEntryId]
  );

  useEffect(() => {
    if (!selectedEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEntryId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEntry]);

  const filterOptions: { key: BagItemFilter; label: string }[] = [
    { key: 'all', label: t('bag.filterAll') },
    { key: 'weapon', label: t('bag.filterWeapon') },
    { key: 'armor', label: t('bag.filterArmor') },
    { key: 'accessory', label: t('bag.filterAccessory') },
    { key: 'consumable', label: t('bag.filterConsumable') },
  ];

  const totalSlots = Math.max(18, Math.ceil(bagItems.length / 4) * 4);
  const emptySlotCount = Math.max(0, totalSlots - bagItems.length);

  return (
    <div className="form-stack" style={{ gap: '0.9rem', position: 'relative' }}>
      {/* Equipamentos ativos em slots compactos (clique abre o popup para remover/desequipar) */}
      <div
        className="relic-slot"
        style={{
          padding: '0.65rem 0.7rem',
          background: 'rgba(6, 8, 14, 0.72)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.5rem',
          }}
        >
          <span
            className="rpg-display"
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--gold-primary)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {t('bag.equippedTitle', { defaultValue: 'Equipamentos Ativos' })}
          </span>
          <span className="rpg-nums" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            {equippedSlots.filter((s) => Boolean(s.equipped)).length}/3
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
          {equippedSlots.map(({ slot, label, equipped }) => {
            const rColor = equipped ? rarityColors[equipped.item.rarity] : 'rgba(255,255,255,0.12)';
            const isSlotSelected = equipped && selectedEntry?.id === equipped.id;

            return (
              <button
                key={slot}
                type="button"
                disabled={!equipped}
                onClick={() => equipped && setSelectedEntryId(equipped.id)}
                style={{
                  position: 'relative',
                  minHeight: '78px',
                  borderRadius: '8px',
                  background: '#06080f',
                  border: equipped
                    ? `1.5px solid ${isSlotSelected ? '#fde68a' : rColor}`
                    : '1px dashed rgba(255,255,255,0.12)',
                  padding: '0.45rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  textAlign: 'left',
                  cursor: equipped ? 'pointer' : 'default',
                  overflow: 'hidden',
                }}
              >
                <span
                  style={{
                    fontSize: '0.66rem',
                    color: 'var(--text-muted)',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {SLOT_ICONS[slot]} {label}
                </span>

                {equipped ? (
                  <div style={{ width: '100%' }}>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: rColor,
                        lineHeight: 1.2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tItemName(t, equipped.item)}
                    </div>
                    <div
                      className="rpg-nums"
                      style={{
                        fontSize: '0.64rem',
                        color: '#e5e7eb',
                        marginTop: '0.2rem',
                      }}
                    >
                      {t('common.levelShort', { level: equipped.item.required_level })}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.68rem', color: '#4b5563' }}>
                    {t('bag.emptySlot')}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtros + contador de slots */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.45rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.32rem', flexWrap: 'wrap' }}>
          {filterOptions.map((f) => {
            const active = bagFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setBagFilter(f.key);
                  setSelectedEntryId(null);
                }}
                style={{
                  padding: '0.32rem 0.65rem',
                  borderRadius: '7px',
                  border: active
                    ? '1px solid rgba(255,236,179,0.4)'
                    : '1px solid rgba(255,255,255,0.09)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active
                    ? 'linear-gradient(180deg, rgba(212, 175, 55, 0.25), rgba(212, 175, 55, 0.08))'
                    : '#06080f',
                  color: active ? '#fde68a' : 'var(--text-muted)',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <span className="rpg-nums" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
          {t('bag.slotsLabel', { defaultValue: 'SLOTS' })} {bagItems.length}/{totalSlots}
        </span>
      </div>

      {isLoading ? (
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{t('bag.loading')}</p>
      ) : (
        <div
          style={{
            background: '#05070d',
            border: '1px solid rgba(212, 175, 55, 0.22)',
            borderRadius: '10px',
            padding: '0.6rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(78px, 1fr))',
            gap: '0.45rem',
          }}
        >
          {bagItems.map((entry) => {
            const { item } = entry;
            const rColor = rarityColors[item.rarity];
            const isSelected = selectedEntry?.id === entry.id;

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedEntryId(entry.id)}
                title={tItemName(t, item)}
                style={{
                  position: 'relative',
                  aspectRatio: '1 / 1',
                  borderRadius: '7px',
                  background: isSelected
                    ? `radial-gradient(circle at 50% 35%, ${rColor}28, #0b101b 80%)`
                    : 'linear-gradient(180deg, #101624 0%, #070a11 100%)',
                  border: isSelected
                    ? '2px solid #fde68a'
                    : `1.5px solid ${rColor}88`,
                  boxShadow: isSelected
                    ? '0 0 14px rgba(253, 230, 138, 0.28)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.06)',
                  padding: '0.32rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.62rem',
                  }}
                >
                  <span>{ITEM_TYPE_ICONS[item.type]}</span>
                  {entry.is_equipped && (
                    <span
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '999px',
                        background: 'var(--jade-accent)',
                        boxShadow: '0 0 6px var(--jade-accent)',
                      }}
                    />
                  )}
                </div>

                <div
                  style={{
                    fontSize: '0.64rem',
                    fontWeight: 700,
                    color: rColor,
                    textAlign: 'center',
                    lineHeight: 1.15,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    width: '100%',
                  }}
                >
                  {tItemName(t, item)}
                </div>

                <div
                  className="rpg-nums"
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    color: '#e5e7eb',
                  }}
                >
                  <span style={{ opacity: 0.75 }}>
                    {t('common.levelShort', { level: item.required_level })}
                  </span>
                  {entry.quantity > 1 && (
                    <span style={{ color: '#fde68a' }}>x{entry.quantity}</span>
                  )}
                </div>
              </button>
            );
          })}

          {Array.from({ length: emptySlotCount }).map((_, idx) => (
            <div
              key={`empty-slot-${idx}`}
              aria-hidden="true"
              style={{
                aspectRatio: '1 / 1',
                borderRadius: '7px',
                background: 'rgba(9, 13, 22, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
              }}
            />
          ))}
        </div>
      )}

      {/* Popup flutuante ao clicar no item (inclui Desequipar quando equipado) */}
      {selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedEntryId(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(3, 5, 10, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '360px',
              background: 'linear-gradient(180deg, #151b2b 0%, #0b0f19 100%)',
              border: `1.5px solid ${rarityColors[selectedEntry.item.rarity]}`,
              borderRadius: '12px',
              padding: '1rem',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '0.6rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span>{ITEM_TYPE_ICONS[selectedEntry.item.type]}</span>
                  <strong
                    className="rpg-display"
                    style={{
                      fontSize: '0.96rem',
                      color: rarityColors[selectedEntry.item.rarity],
                    }}
                  >
                    {tItemName(t, selectedEntry.item)}
                  </strong>
                </div>
                <div
                  className="rpg-nums"
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    marginTop: '0.2rem',
                  }}
                >
                  {selectedEntry.is_equipped
                    ? t('bag.equippedBadge')
                    : t(`bag.types.${selectedEntry.item.type}`)}{' '}
                  • {t('common.levelShort', { level: selectedEntry.item.required_level })}
                  {selectedEntry.quantity > 1 ? ` • x${selectedEntry.quantity}` : ''}
                </div>
              </div>

              <button
                type="button"
                aria-label={t('common.close', { defaultValue: 'Fechar' })}
                onClick={() => setSelectedEntryId(null)}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#e5e7eb',
                  fontWeight: 800,
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>

            {selectedEntry.item.description && (
              <p
                style={{
                  fontSize: '0.78rem',
                  color: '#cbd5e1',
                  marginTop: '0.65rem',
                  lineHeight: 1.45,
                }}
              >
                {tItemDesc(t, selectedEntry.item)}
              </p>
            )}

            <div
              className="rpg-nums"
              style={{
                marginTop: '0.65rem',
                padding: '0.55rem 0.65rem',
                borderRadius: '8px',
                background: '#06080f',
                border: '1px solid rgba(255,255,255,0.06)',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--jade-accent)',
              }}
            >
              {formatItemStats(selectedEntry.item)}
            </div>

            <div
              style={{
                display: 'flex',
                gap: '0.5rem',
                marginTop: '0.85rem',
                flexWrap: 'wrap',
              }}
            >
              {selectedEntry.item.type === 'consumable' ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    onUseConsumable(selectedEntry.id);
                    setSelectedEntryId(null);
                  }}
                  style={{
                    flex: 1,
                    minHeight: '38px',
                    padding: '0 0.85rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--jade-accent)',
                    color: '#090b10',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {t('bag.use')}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    onEquipToggle(selectedEntry.id);
                    setSelectedEntryId(null);
                  }}
                  style={{
                    flex: 1,
                    minHeight: '38px',
                    padding: '0 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid var(--gold-primary)',
                    background: selectedEntry.is_equipped ? 'transparent' : 'var(--gold-primary)',
                    color: selectedEntry.is_equipped ? 'var(--gold-primary)' : '#090b10',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {selectedEntry.is_equipped
                    ? t('bag.unequip')
                    : t('bag.equip', { level: selectedEntry.item.required_level })}
                </button>
              )}

              {!selectedEntry.is_equipped && (
                <button
                  type="button"
                  className="rpg-nums"
                  disabled={isBusy}
                  onClick={() => {
                    onSellItem(selectedEntry.id);
                    setSelectedEntryId(null);
                  }}
                  style={{
                    minHeight: '38px',
                    padding: '0 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.16)',
                    background: 'rgba(255,255,255,0.03)',
                    color: '#d1d5db',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t('bag.sell', { price: selectedEntry.item.sell_price })}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}