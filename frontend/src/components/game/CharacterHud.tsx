import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useGameplay, type StatKey } from '@/hooks/useGameplay';
import { useInventory } from '@/hooks/useInventory';
import { useQuests } from '@/hooks/useQuests';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { Toast, type ToastData } from '@/components/ui/Toast';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { CharacterStatusPanel } from '@/components/game/CharacterStatusPanel';
import { CultivationTab } from '@/components/game/CultivationTab';
import { HuntArena } from '@/components/game/HuntArena';
import { QuestsPanel } from '@/components/game/QuestsPanel';
import { InventoryBagTab } from '@/components/game/InventoryBagTab';
import { TreasureShopTab } from '@/components/game/TreasureShopTab';
import type { Character, HuntResult, Item, TacticalActionType } from '@/types/game';

interface CharacterHudProps {
  character: Character;
  onSwitchCharacter: () => void;
  onLogout: () => void;
}

type GameTab = 'cultivate' | 'hunt' | 'quests' | 'bag' | 'shop';

const RARITY_COLORS: Record<Item['rarity'], string> = {
  common: '#9ca3af',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f59e0b',
};

export function CharacterHud({
  character,
  onSwitchCharacter,
  onLogout,
}: CharacterHudProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<GameTab>('cultivate');
  const [targetRegionSlug, setTargetRegionSlug] = useState<string | null>(null);
  const [stonesBatch, setStonesBatch] = useState<number>(1);
  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [lastBattle, setLastBattle] = useState<HuntResult | null>(null);

  const numberLocale = i18n.language === 'en' ? 'en-US' : 'pt-BR';

  const formatItemStats = (item: Item): string => {
    const parts: string[] = [];
    if (item.bonus_strength) parts.push(`+${item.bonus_strength} ${t('stats.shortStr')}`);
    if (item.bonus_agility) parts.push(`+${item.bonus_agility} ${t('stats.shortAgi')}`);
    if (item.bonus_constitution) parts.push(`+${item.bonus_constitution} ${t('stats.shortCon')}`);
    if (item.bonus_spirit_power) parts.push(`+${item.bonus_spirit_power} ${t('stats.shortSpi')}`);
    if (item.bonus_max_hp) parts.push(`+${item.bonus_max_hp} HP`);
    if (item.heal_hp) parts.push(t('stats.healHp', { amount: item.heal_hp }));
    if (item.restore_energy) parts.push(t('stats.restoreEnergy', { amount: item.restore_energy }));
    return parts.join(' • ');
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  const {
    monsters,
    isLoadingMonsters,
    battleHistory,
    activeBattle,
    meditateMutation,
    allocateStatMutation,
    huntMutation,
    startBattleMutation,
    tacticalActionMutation,
    tacticalMonsterTurnMutation,
  } = useGameplay(character.id);

  const {
    quests,
    claimableCount,
    isLoadingQuests,
    visitRegionMutation,
    claimRewardMutation,
  } = useQuests(character.id);

  const {
    shopItems,
    inventory,
    isLoadingInventory,
    buyMutation,
    equipMutation,
    useItemMutation,
    sellMutation,
  } = useInventory(character.id);

  useEffect(() => {
    if (activeBattle && activeBattle.status === 'active') {
      setActiveTab('hunt');
    }
  }, [activeBattle]);

  useEffect(() => {
    const until = character.meditation_status?.cooldown_until;
    if (!until) {
      setCooldownLeft(0);
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 1000));
      setCooldownLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [character.meditation_status?.cooldown_until]);

  const healingPotionEntry = useMemo(
    () => inventory.find((i) => i.item.type === 'consumable' && i.item.heal_hp > 0 && i.quantity > 0),
    [inventory]
  );

  const combat = character.combat_summary;
  const rankColor = character.cultivation_rank?.badge_color || '#cd7f32';

  const refreshQuests = () => {
    queryClient.invalidateQueries({ queryKey: ['quests', String(character.id)] });
  };

  const handleMeditate = () => {
    meditateMutation.mutate(stonesBatch, {
      onSuccess: (data) => {
        let msg = data.message;
        if (data.rank_up_title) {
          msg = t('hud.rankUpToast', { title: data.rank_up_title });
        }
        showToast('success', msg);
      },
      onError: (err) => showToast('error', getErrorMessage(err)),
    });
  };

  const handleAllocateStat = (stat: StatKey, amount: number) => {
    allocateStatMutation.mutate(
      { stat, amount },
      {
        onSuccess: (data) => showToast('success', data.message),
        onError: (err) => showToast('error', getErrorMessage(err)),
      }
    );
  };

  const handleSweepHunt = (monsterId: number, times: number = 1) => {
    huntMutation.mutate(
      { monsterId, times },
      {
        onSuccess: (result) => {
          setLastBattle(result);
          refreshQuests();
          if (result.levels_gained > 0) {
            showToast('success', t('hud.levelUpToast', { level: result.character.level }));
          } else if (result.outcome === 'victory') {
            showToast(
              'success',
              t('hud.sweepWinToast', {
                count: result.fights_completed,
                xp: result.xp_gained,
                stones: result.spirit_stones_gained,
              })
            );
          } else {
            showToast('error', t('hud.defeatToast'));
          }
        },
        onError: (err) => showToast('error', getErrorMessage(err)),
      }
    );
  };

  const handleStartTacticalBattle = (monsterId: number) => {
    startBattleMutation.mutate(monsterId, {
      onSuccess: () => refreshQuests(),
      onError: (err) => showToast('error', getErrorMessage(err)),
    });
  };

  const handleTacticalAction = (battleId: number, action: TacticalActionType) => {
    tacticalActionMutation.mutate(
      { battleId, action },
      {
        onSuccess: ({ battle, character: updatedChar }) => {
          if (battle.status === 'victory' && battle.rewards_summary) {
            const rw = battle.rewards_summary;
            refreshQuests();
            setLastBattle({
              outcome: 'victory',
              fights_completed: 1,
              rounds: battle.round,
              xp_gained: rw.xp_gained,
              spirit_stones_gained: rw.spirit_stones_gained,
              qi_gained: rw.qi_gained,
              items_dropped: rw.items_dropped,
              levels_gained: rw.levels_gained,
              rank_up_title: null,
              combat_log: battle.combat_log,
              battle_id: battle.id,
              character: updatedChar,
            });
            showToast(
              'success',
              rw.levels_gained > 0
                ? t('hud.tacticalWinLevelUp', { level: updatedChar.level })
                : t('hud.tacticalWin', {
                    xp: rw.xp_gained,
                    stones: rw.spirit_stones_gained,
                  })
            );
          }
        },
        onError: (err) => showToast('error', getErrorMessage(err)),
      }
    );
  };

  const handleTacticalMonsterTurn = (battleId: number) => {
    tacticalMonsterTurnMutation.mutate(battleId, {
      onSuccess: ({ battle, character: updatedChar }) => {
        if (battle.status === 'defeat') {
          setLastBattle({
            outcome: 'defeat',
            fights_completed: 1,
            rounds: battle.round,
            xp_gained: 0,
            spirit_stones_gained: 0,
            qi_gained: 0,
            levels_gained: 0,
            rank_up_title: null,
            combat_log: battle.combat_log,
            battle_id: battle.id,
            character: updatedChar,
          });
          showToast('error', t('hud.tacticalDefeat'));
        }
      },
      onError: (err) => showToast('error', getErrorMessage(err)),
    });
  };

  const isBagBusy = equipMutation.isPending || useItemMutation.isPending || sellMutation.isPending;

  return (
    <div className="cultivation-shell">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <header className="cultivation-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <span className="topbar-brand rpg-display" style={{ fontSize: '1.05rem' }}>
            {character.name}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.05)',
              color: rankColor,
              border: `1px solid ${rankColor}66`,
              boxShadow: `0 0 12px ${rankColor}22`,
            }}
          >
            {character.cultivation_rank?.title ?? 'Bronze 1'}
          </span>
          {combat && (
            <span
              className="rpg-nums"
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.2rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#7dd3fc',
              }}
            >
              CP {combat.combat_power.toLocaleString(numberLocale)}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <LanguageSwitcher />
          <button
            type="button"
            className="btn-ghost"
            style={{
              padding: '0 0.8rem',
              minHeight: '38px',
              border: '1px solid var(--border-ornate)',
              background: 'rgba(212, 175, 55, 0.06)',
              borderRadius: '8px',
              textDecoration: 'none',
            }}
            onClick={onSwitchCharacter}
          >
            {t('common.servers')}
          </button>
          <button type="button" className="btn-outline-danger" onClick={onLogout}>
            {t('common.logout')}
          </button>
        </div>
      </header>

      <main className="cultivation-stage">
        <CharacterStatusPanel
          character={character}
          numberLocale={numberLocale}
          healingPotionEntry={healingPotionEntry}
          isUsingPotion={useItemMutation.isPending}
          isAllocatingStat={allocateStatMutation.isPending}
          onUseHealingPotion={(inventoryItemId) => {
            useItemMutation.mutate(inventoryItemId, {
              onSuccess: (d) => showToast('success', d.message),
              onError: (err) => showToast('error', getErrorMessage(err)),
            });
          }}
          onAllocateStat={handleAllocateStat}
        />

        <section className="relic-panel">
          <div className="cultivation-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cultivate'}
              title={t('tabs.cultivate')}
              className={`cultivation-tab ${activeTab === 'cultivate' ? 'active' : ''}`}
              onClick={() => setActiveTab('cultivate')}
            >
              <span className="tab-icon" aria-hidden="true">🧘</span>
              <span className="tab-label">{t('tabs.cultivate')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hunt'}
              title={t('tabs.hunt')}
              className={`cultivation-tab ${activeTab === 'hunt' ? 'active' : ''}`}
              onClick={() => setActiveTab('hunt')}
            >
              <span className="tab-icon" aria-hidden="true">⚔️</span>
              <span className="tab-label">{t('tabs.hunt')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quests'}
              title={t('tabs.quests')}
              className={`cultivation-tab ${activeTab === 'quests' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('quests');
                refreshQuests();
              }}
            >
              <span className="tab-icon" aria-hidden="true">📜</span>
              <span className="tab-label">
                {t('tabs.quests')} {claimableCount > 0 ? `(${claimableCount})` : ''}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bag'}
              title={t('tabs.bag')}
              className={`cultivation-tab ${activeTab === 'bag' ? 'active' : ''}`}
              onClick={() => setActiveTab('bag')}
            >
              <span className="tab-icon" aria-hidden="true">🎒</span>
              <span className="tab-label">
                {t('tabs.bag')} ({inventory.length})
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shop'}
              title={t('tabs.shop')}
              className={`cultivation-tab ${activeTab === 'shop' ? 'active' : ''}`}
              onClick={() => setActiveTab('shop')}
            >
              <span className="tab-icon" aria-hidden="true">🏛️</span>
              <span className="tab-label">{t('tabs.shop')}</span>
            </button>
          </div>

          {activeTab === 'cultivate' && (
            <CultivationTab
              character={character}
              stonesBatch={stonesBatch}
              cooldownLeft={cooldownLeft}
              isMeditating={meditateMutation.isPending}
              battleHistory={battleHistory}
              onSelectBatch={setStonesBatch}
              onMeditate={handleMeditate}
            />
          )}

          {activeTab === 'hunt' && (
            <HuntArena
              character={character}
              monsters={monsters}
              isLoadingMonsters={isLoadingMonsters}
              isHunting={huntMutation.isPending}
              lastBattle={lastBattle}
              activeBattle={activeBattle}
              isStartingBattle={startBattleMutation.isPending}
              isExecutingAction={
                tacticalActionMutation.isPending || tacticalMonsterTurnMutation.isPending
              }
              initialRegionSlug={targetRegionSlug}
              onSelectRegion={(slug) => visitRegionMutation.mutate(slug)}
              onStartTacticalBattle={handleStartTacticalBattle}
              onTacticalAction={handleTacticalAction}
              onTacticalMonsterTurn={handleTacticalMonsterTurn}
              onSweepHunt={handleSweepHunt}
            />
          )}

          {activeTab === 'quests' && (
            <QuestsPanel
              quests={quests}
              isLoading={isLoadingQuests}
              isClaiming={claimRewardMutation.isPending}
              onClaim={(characterQuestId) => {
                claimRewardMutation.mutate(characterQuestId, {
                  onSuccess: (data) => showToast('success', data.message),
                  onError: (err) => showToast('error', getErrorMessage(err)),
                });
              }}
              onGoToHuntRegion={(regionSlug) => {
                setTargetRegionSlug(regionSlug);
                setActiveTab('hunt');
              }}
            />
          )}

          {activeTab === 'bag' && (
            <InventoryBagTab
              inventory={inventory}
              isLoading={isLoadingInventory}
              isBusy={isBagBusy}
              rarityColors={RARITY_COLORS}
              formatItemStats={formatItemStats}
              onEquipToggle={(inventoryItemId) => {
                equipMutation.mutate(inventoryItemId, {
                  onSuccess: (d) => showToast('success', d.message),
                  onError: (err) => showToast('error', getErrorMessage(err)),
                });
              }}
              onUseConsumable={(inventoryItemId) => {
                useItemMutation.mutate(inventoryItemId, {
                  onSuccess: (d) => showToast('success', d.message),
                  onError: (err) => showToast('error', getErrorMessage(err)),
                });
              }}
              onSellItem={(inventoryItemId) => {
                sellMutation.mutate(inventoryItemId, {
                  onSuccess: (d) => showToast('success', d.message),
                  onError: (err) => showToast('error', getErrorMessage(err)),
                });
              }}
            />
          )}

          {activeTab === 'shop' && (
            <TreasureShopTab
              shopItems={shopItems}
              spiritStones={character.spirit_stones}
              isLoading={isLoadingInventory}
              isBuying={buyMutation.isPending}
              rarityColors={RARITY_COLORS}
              formatItemStats={formatItemStats}
              onBuyItem={(itemId, quantity) => {
                buyMutation.mutate(
                  { item_id: itemId, quantity },
                  {
                    onSuccess: (d) => {
                      showToast('success', d.message);
                      refreshQuests();
                    },
                    onError: (err) => showToast('error', getErrorMessage(err)),
                  }
                );
              }}
            />
          )}
        </section>
      </main>
    </div>
  );
}