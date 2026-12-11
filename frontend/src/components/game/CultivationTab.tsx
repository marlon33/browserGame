import { useTranslation } from 'react-i18next';
import { tMonsterName } from '@/utils/translateDb';
import type { BattleHistoryEntry, Character } from '@/types/game';

interface CultivationTabProps {
  character: Character;
  stonesBatch: number;
  cooldownLeft: number;
  isMeditating: boolean;
  battleHistory: BattleHistoryEntry[];
  onSelectBatch: (qty: number) => void;
  onMeditate: () => void;
}

export function CultivationTab({
  character,
  stonesBatch,
  cooldownLeft,
  isMeditating,
  battleHistory,
  onSelectBatch,
  onMeditate,
}: CultivationTabProps) {
  const { t } = useTranslation();

  const fatiguePct = character.meditation_status?.fatigue_pct ?? 0;
  const efficiencyPct = character.meditation_status?.efficiency_pct ?? 100;
  const isSaturated = character.meditation_status?.is_saturated ?? false;

  const previewEnergyCost = 4 + stonesBatch * 2 + Math.floor(character.level * 0.5);
  const previewCooldownSec = stonesBatch * 5 + character.level * 2;
  const xpMult = character.server?.xp_multiplier ?? 1.0;
  const previewQiGain = Math.max(
    5,
    Math.round(stonesBatch * (32 + character.level * 4) * (efficiencyPct / 100) * xpMult)
  );

  const canMeditate =
    cooldownLeft === 0 &&
    !isSaturated &&
    character.spirit_stones >= stonesBatch &&
    character.energy >= previewEnergyCost;

  return (
    <div className="form-stack">
      <h3 className="rpg-display" style={{ fontSize: '1.15rem', color: '#fde68a' }}>
        {t('cultivate.title')}
      </h3>
      <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        {t('cultivate.description')}
      </p>

      <div
        className="relic-slot"
        style={{
          padding: '0.85rem',
          borderColor: isSaturated
            ? 'rgba(239, 68, 68, 0.55)'
            : 'rgba(168, 85, 247, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
          <span>{t('cultivate.fatigue')}</span>
          <strong className="rpg-nums" style={{ color: fatiguePct >= 70 ? '#f87171' : '#d8b4fe' }}>
            {fatiguePct}% ({t('cultivate.efficiency', { pct: efficiencyPct })})
          </strong>
        </div>
        <div className="meter-track" style={{ height: '7px' }}>
          <div
            className="meter-fill"
            style={{
              width: `${fatiguePct}%`,
              background:
                fatiguePct >= 85
                  ? '#ef4444'
                  : fatiguePct >= 50
                  ? '#f59e0b'
                  : '#a855f7',
            }}
          />
        </div>
      </div>

      <div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
          {t('cultivate.stonesAmountLabel')}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem' }}>
          {[1, 3, 5, 10].map((qty) => {
            const selected = stonesBatch === qty;
            return (
              <button
                key={qty}
                type="button"
                onClick={() => onSelectBatch(qty)}
                style={{
                  minHeight: '40px',
                  padding: '0.45rem 0.25rem',
                  borderRadius: '9px',
                  border: selected
                    ? '1px solid var(--gold-primary)'
                    : '1px solid rgba(255,255,255,0.1)',
                  background: selected
                    ? 'linear-gradient(180deg, rgba(212, 175, 55, 0.22), rgba(212, 175, 55, 0.07))'
                    : 'var(--bg-slot)',
                  color: selected ? '#fde68a' : 'var(--text-main)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {t('cultivate.stoneUnit', { count: qty })}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="relic-slot rpg-nums"
        style={{
          padding: '0.9rem',
          fontSize: '0.82rem',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.55rem',
        }}
      >
        <div>
          <span style={{ color: 'var(--text-muted)' }}>{t('cultivate.costStones')} </span>
          <strong style={{ color: 'var(--gold-primary)' }}>{stonesBatch}</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)' }}>{t('cultivate.costEnergy')} </span>
          <strong style={{ color: '#38bdf8' }}>{previewEnergyCost}⚡</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)' }}>{t('cultivate.cooldown')} </span>
          <strong>{previewCooldownSec}s</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)' }}>{t('cultivate.qiGain')} </span>
          <strong style={{ color: '#d8b4fe' }}>+{previewQiGain} Qi</strong>
        </div>
      </div>

      <button
        type="button"
        className="btn-primary rpg-nums"
        disabled={isMeditating || !canMeditate}
        onClick={onMeditate}
      >
        {isMeditating
          ? t('cultivate.btnMeditating')
          : cooldownLeft > 0
          ? t('cultivate.btnCooldown', { seconds: cooldownLeft })
          : isSaturated
          ? t('cultivate.btnSaturated')
          : character.spirit_stones < stonesBatch
          ? t('cultivate.btnNoStones', { stones: stonesBatch })
          : character.energy < previewEnergyCost
          ? t('cultivate.btnNoEnergy', { energy: previewEnergyCost })
          : t('cultivate.btnMeditate', {
              stones: stonesBatch,
              energy: previewEnergyCost,
            })}
      </button>

      {battleHistory.length > 0 && (
        <div style={{ marginTop: '0.5rem' }}>
          <h4 className="rpg-display" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.55rem' }}>
            {t('cultivate.recentHistory')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {battleHistory.slice(0, 5).map((h) => (
              <div
                key={h.id}
                className="relic-slot rpg-nums"
                style={{
                  padding: '0.6rem 0.8rem',
                  fontSize: '0.78rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  {h.outcome === 'victory' ? '🏆' : '💀'}{' '}
                  {h.monster ? tMonsterName(t, h.monster) : t('cultivate.beastFallback')}
                </span>
                <span style={{ fontWeight: 700, color: h.outcome === 'victory' ? 'var(--jade-accent)' : '#fca5a5' }}>
                  {h.outcome === 'victory' ? `+${h.xp_gained} XP` : t('cultivate.defeat')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}