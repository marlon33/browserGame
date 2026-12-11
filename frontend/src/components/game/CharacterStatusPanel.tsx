import { useTranslation } from 'react-i18next';
import type { StatKey } from '@/hooks/useGameplay';
import { tItemName, tRealmName } from '@/utils/translateDb';
import type { Character, InventoryItem } from '@/types/game';

interface CharacterStatusPanelProps {
  character: Character;
  numberLocale: string;
  healingPotionEntry?: InventoryItem;
  isUsingPotion: boolean;
  isAllocatingStat: boolean;
  onUseHealingPotion: (inventoryItemId: number) => void;
  onAllocateStat: (stat: StatKey, amount: number) => void;
}

export function CharacterStatusPanel({
  character,
  numberLocale,
  healingPotionEntry,
  isUsingPotion,
  isAllocatingStat,
  onUseHealingPotion,
  onAllocateStat,
}: CharacterStatusPanelProps) {
  const { t } = useTranslation();

  const eff = character.effective_stats;
  const combat = character.combat_summary;
  const displayMaxHp = eff?.max_hp ?? character.max_hp;
  const hpPercent = Math.min(100, Math.round((character.hp / Math.max(1, displayMaxHp)) * 100));
  const energyPercent = Math.min(
    100,
    Math.round((character.energy / Math.max(1, character.max_energy)) * 100)
  );
  const xpRequired = character.next_level_xp ?? Math.round(100 * Math.pow(character.level, 1.45));
  const xpPercent = Math.min(100, Math.round((character.experience / Math.max(1, xpRequired)) * 100));

  const currentRankBase = character.cultivation_rank?.required_xp ?? 0;
  const nextRankTarget = character.next_rank_info?.required_xp ?? null;
  const cultivationXp = character.cultivation_xp ?? 0;
  const rankProgressPct = nextRankTarget
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((cultivationXp - currentRankBase) / Math.max(1, nextRankTarget - currentRankBase)) * 100
          )
        )
      )
    : 100;

  const realmColor = character.realm?.primary_color || '#d4af37';

  const statList: { key: StatKey; label: string; total: number; bonus: number; desc: string }[] = [
    {
      key: 'strength',
      label: t('stats.strength'),
      total: eff?.strength ?? character.strength,
      bonus: eff?.bonus_strength ?? 0,
      desc: t('stats.strengthDesc'),
    },
    {
      key: 'agility',
      label: t('stats.agility'),
      total: eff?.agility ?? character.agility,
      bonus: eff?.bonus_agility ?? 0,
      desc: t('stats.agilityDesc'),
    },
    {
      key: 'constitution',
      label: t('stats.constitution'),
      total: eff?.constitution ?? character.constitution,
      bonus: eff?.bonus_constitution ?? 0,
      desc: t('stats.constitutionDesc'),
    },
    {
      key: 'spirit_power',
      label: t('stats.spirit_power'),
      total: eff?.spirit_power ?? character.spirit_power,
      bonus: eff?.bonus_spirit_power ?? 0,
      desc: t('stats.spirit_powerDesc'),
    },
  ];

  return (
    <section className="relic-panel">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.95rem',
          paddingBottom: '0.65rem',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <span
          className="rpg-display"
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            color: realmColor,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          {character.realm ? tRealmName(t, character.realm) : ''} • {character.server?.code}
        </span>
        <span className="rpg-nums" style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          {t('common.level')} <strong style={{ color: '#fde68a' }}>{character.level}</strong>
        </span>
      </div>

      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
          <span>{t('common.hp')}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <strong className="rpg-nums">
              {character.hp} / {displayMaxHp}
            </strong>
            {healingPotionEntry && character.hp < displayMaxHp && (
              <button
                type="button"
                disabled={isUsingPotion}
                onClick={() => onUseHealingPotion(healingPotionEntry.id)}
                title={t('hud.useItemTitle', {
                  name: tItemName(t, healingPotionEntry.item),
                })}
                style={{
                  padding: '0.14rem 0.55rem',
                  borderRadius: '6px',
                  border: '1px solid var(--jade-accent)',
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: '#6ee7b7',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t('hud.healQuick', { count: healingPotionEntry.quantity })}
              </button>
            )}
          </div>
        </div>
        <div className="meter-track">
          <div
            className="meter-fill"
            style={{
              width: `${hpPercent}%`,
              background: 'linear-gradient(90deg, #b91c1c, #ef4444)',
              boxShadow: '0 0 10px rgba(239, 68, 68, 0.35)',
            }}
          />
        </div>
      </div>

      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
          <span>{t('common.energy')}</span>
          <strong className="rpg-nums">
            {character.energy} / {character.max_energy}
          </strong>
        </div>
        <div className="meter-track">
          <div
            className="meter-fill"
            style={{
              width: `${energyPercent}%`,
              background: 'linear-gradient(90deg, #0369a1, #38bdf8)',
              boxShadow: '0 0 10px rgba(56, 189, 248, 0.3)',
            }}
          />
        </div>
      </div>

      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
          <span>{t('common.combatXp')}</span>
          <strong className="rpg-nums">
            {character.experience.toLocaleString(numberLocale)} /{' '}
            {xpRequired.toLocaleString(numberLocale)}
          </strong>
        </div>
        <div className="meter-track" style={{ height: '8px' }}>
          <div
            className="meter-fill"
            style={{
              width: `${xpPercent}%`,
              background: 'linear-gradient(90deg, #b45309, #eab308)',
              boxShadow: '0 0 10px rgba(234, 179, 8, 0.28)',
            }}
          />
        </div>
      </div>

      <div style={{ marginBottom: '1.05rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
          <span style={{ color: '#d8b4fe', fontWeight: 600 }}>
            {t('common.rankQi', { rank: character.cultivation_rank?.title ?? '' })}
          </span>
          <strong className="rpg-nums" style={{ color: '#e9d5ff' }}>
            {cultivationXp.toLocaleString(numberLocale)}
            {nextRankTarget
              ? ` / ${nextRankTarget.toLocaleString(numberLocale)}`
              : ` (${t('common.max')})`}
          </strong>
        </div>
        <div className="meter-track" style={{ height: '8px' }}>
          <div
            className="meter-fill"
            style={{
              width: `${rankProgressPct}%`,
              background: 'linear-gradient(90deg, #7e22ce, #c084fc)',
              boxShadow: '0 0 12px rgba(192, 132, 252, 0.4)',
            }}
          />
        </div>
      </div>

      {combat && (
        <div
          className="relic-slot rpg-nums"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.5rem',
            marginBottom: '0.9rem',
            padding: '0.65rem',
            textAlign: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('stats.attack')}</div>
            <strong style={{ fontSize: '0.95rem', color: '#f87171' }}>{combat.attack}</strong>
          </div>
          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.06)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('stats.defense')}</div>
            <strong style={{ fontSize: '0.95rem', color: '#60a5fa' }}>{combat.defense}</strong>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('stats.crit')}</div>
            <strong style={{ fontSize: '0.95rem', color: '#fbbf24' }}>{combat.crit_chance_pct}%</strong>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1.15rem' }}>
        <div className="relic-slot" style={{ padding: '0.7rem 0.8rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('common.spiritStones')}</div>
          <div className="rpg-nums" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--gold-primary)', marginTop: '0.1rem' }}>
            {character.spirit_stones.toLocaleString(numberLocale)}
          </div>
        </div>
        <div className="relic-slot" style={{ padding: '0.7rem 0.8rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('common.jadeTokens')}</div>
          <div className="rpg-nums" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--jade-accent)', marginTop: '0.1rem' }}>
            {character.jade_tokens.toLocaleString(numberLocale)}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
        <h3 className="rpg-display" style={{ fontSize: '0.96rem', color: '#f9fafb' }}>
          {t('stats.title')}
        </h3>
        {character.stat_points > 0 && (
          <span className="auth-badge rpg-nums" style={{ marginBottom: 0 }}>
            {t('stats.freePoints', { count: character.stat_points })}
          </span>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
        {statList.map((item) => (
          <div
            key={item.key}
            className="relic-slot"
            style={{
              padding: '0.7rem 0.8rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.label}</div>
              <div className="rpg-nums" style={{ fontSize: '1.12rem', fontWeight: 800 }}>
                {item.total}{' '}
                {item.bonus > 0 && (
                  <span style={{ fontSize: '0.74rem', color: 'var(--jade-accent)' }}>
                    (+{item.bonus})
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#6b7280' }}>{item.desc}</div>
            </div>

            {character.stat_points > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <button
                  type="button"
                  aria-label={`+1 ${item.label}`}
                  disabled={isAllocatingStat}
                  onClick={() => onAllocateStat(item.key, 1)}
                  style={{
                    minWidth: '34px',
                    height: '30px',
                    borderRadius: '6px',
                    border: '1px solid var(--gold-primary)',
                    background: 'rgba(212, 175, 55, 0.16)',
                    color: 'var(--gold-primary)',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  +1
                </button>
                {character.stat_points >= 5 && (
                  <button
                    type="button"
                    aria-label={`+5 ${item.label}`}
                    disabled={isAllocatingStat}
                    onClick={() => onAllocateStat(item.key, 5)}
                    style={{
                      minWidth: '34px',
                      height: '24px',
                      borderRadius: '6px',
                      border: '1px solid rgba(56, 189, 248, 0.5)',
                      background: 'rgba(56, 189, 248, 0.12)',
                      color: '#38bdf8',
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                    }}
                  >
                    +5
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}