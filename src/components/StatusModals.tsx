import React from 'react';
import {
  Award,
  ExternalLink,
  Map,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  MOROCCAN_REALMS,
  MOROCCAN_REGIONS,
  type MoroccanRealm,
} from '../game/destinations';
import {
  getExplorerRank,
  getRegionalProgressStats,
  type ExpeditionSnapshot,
  type ExplorerPassportState,
} from '../game/explorerLogic';
import { StampSocketIcon } from './BrandEmblem';

interface PauseModalProps {
  realm: MoroccanRealm;
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  realm,
  onResume,
  onRestart,
  onExitToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#F6F3ED] border border-[#D8D1C2] p-6 text-[#1E293B] shadow-2xl">
        <h2
          id="pause-modal-title"
          className="font-display text-2xl font-bold text-[#1E293B]"
        >
          Expedition Paused
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          {realm.name} · {realm.region}
        </p>

        {/* Authentic Darija of the Day Card matching moroccoaitour.com */}
        <div className="mt-4 mat-card-surface rounded-xl p-4">
          <div className="text-xs font-semibold text-[#0F4C3A]">
            Darija of the destination
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-display text-lg font-bold text-[#1E293B]">
              {realm.darija.latin}
            </span>
            <span className="text-base font-semibold text-[#8C6A1C]">
              {realm.darija.arabic}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Meaning: &ldquo;{realm.darija.meaning}&rdquo; · Say it: {realm.darija.phonetic}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="mat-btn-primary w-full min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            <span>Resume World</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="mat-card-surface w-full min-h-[48px] px-4 py-2.5 rounded-xl hover:bg-[#FAF7F0] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 text-[#8C6A1C]" />
            <span>Restart Expedition</span>
          </button>

          <button
            type="button"
            onClick={onExitToTitle}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-stone-200/60 text-[#475569] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Map className="w-4 h-4" />
            <span>Return to World Builder</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExpeditionCompleteModalProps {
  snapshot: ExpeditionSnapshot;
  passport: ExplorerPassportState;
  onExploreAgain: () => void;
  onReturnToBuilder: () => void;
}

export const ExpeditionCompleteModal: React.FC<ExpeditionCompleteModalProps> = ({
  snapshot,
  passport,
  onExploreAgain,
  onReturnToBuilder,
}) => {
  const rank = getExplorerRank(passport.xp);
  const progress = getRegionalProgressStats(passport);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-modal-title"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#F6F3ED] border border-[#D8D1C2] p-6 sm:p-7 text-[#1E293B] shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0F4C3A]">
              Expedition Complete · {snapshot.region}
            </div>
            <h2
              id="summary-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] mt-0.5"
            >
              {snapshot.realmName}
            </h2>
          </div>
          <StampSocketIcon
            state={snapshot.stampEarned ? 'unlocked' : 'empty'}
            size={38}
          />
        </div>

        {/* 3 Tabular-Nums Mastery Stat Tiles */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="mat-card-surface rounded-xl p-3 text-center">
            <div className="text-[11px] font-medium text-[#64748B]">XP Earned</div>
            <div className="font-mono-num text-xl font-bold text-[#8C6A1C] mt-0.5">
              +{Math.round(snapshot.xpEarned)}
            </div>
          </div>

          <div className="mat-card-surface rounded-xl p-3 text-center">
            <div className="text-[11px] font-medium text-[#64748B]">Landmarks</div>
            <div className="font-mono-num text-xl font-bold text-[#0F4C3A] mt-0.5">
              {snapshot.discoveriesUnlocked}/{snapshot.totalDiscoveries}
            </div>
          </div>

          <div className="mat-card-surface rounded-xl p-3 text-center">
            <div className="text-[11px] font-medium text-[#64748B]">Regions Visited</div>
            <div className="font-mono-num text-xl font-bold text-[#1E293B] mt-0.5">
              {progress.visitedRegionCount}/{progress.totalRegions}
            </div>
          </div>
        </div>

        <div className="mt-4 mat-card-surface rounded-xl p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1E293B]">
              {snapshot.stampEarned
                ? `Medallion Unlocked: ${snapshot.stampTitle}`
                : 'Walk further or press Space next time to earn the medallion'}
            </span>
            <span className="font-mono-num text-[#8C6A1C]">
              {rank.title} ({passport.xp} XP)
            </span>
          </div>
          <p className="text-xs text-[#64748B]">
            Darija practiced: <strong className="text-[#1E293B]">{snapshot.darijaPhrase}</strong> &mdash; &ldquo;{snapshot.darijaMeaning}&rdquo;
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onExploreAgain}
            className="mat-btn-primary w-full min-h-[48px] px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Explore World Again</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReturnToBuilder}
              className="mat-card-surface min-h-[48px] px-4 py-2.5 rounded-xl hover:bg-[#FAF7F0] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Map className="w-4 h-4 text-[#0F4C3A]" />
              <span>Choose Another Scene</span>
            </button>

            <a
              href={snapshot.itineraryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>Plan Real Trip</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PassportModalProps {
  passport: ExplorerPassportState;
  onClose: () => void;
  onSelectRealmFromPassport: (realmId: string) => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({
  passport,
  onClose,
  onSelectRealmFromPassport,
}) => {
  const rank = getExplorerRank(passport.xp);
  const progress = getRegionalProgressStats(passport);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#F6F3ED] border border-[#D8D1C2] text-[#1E293B] shadow-2xl max-h-[90dvh] overflow-hidden flex flex-col">
        <div className="mat-zellige-strip px-6 py-4 border-b border-[#E5DFD3] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[#8C6A1C]" />
            <div>
              <h2
                id="passport-modal-title"
                className="font-display text-xl sm:text-2xl font-bold"
              >
                Morocco Explorer Passport
              </h2>
              <p className="text-xs text-[#64748B]">
                {rank.title} · <span className="font-mono-num">{passport.xp} XP</span> ·{' '}
                <span className="font-mono-num">
                  {progress.visitedRegionCount}/{MOROCCAN_REGIONS.length}
                </span>{' '}
                Regions ·{' '}
                <span className="font-mono-num">
                  {passport.collectedStamps.length}/{MOROCCAN_REALMS.length}
                </span>{' '}
                Zellige Stamps
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Explorer Passport"
            className="mat-card-surface min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center hover:border-[#8C6A1C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Regional Mastery Badges */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3A] mb-2">
              Moroccan Regions ({progress.visitedRegionCount}/{progress.totalRegions} Visited)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MOROCCAN_REGIONS.map((reg) => {
                const visited = passport.visitedRegions.includes(reg.id);
                return (
                  <div
                    key={reg.id}
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      visited
                        ? 'bg-[#FAF7F0] border-[#0F4C3A] text-[#1E293B]'
                        : 'bg-white border-[#EAE5DA] text-[#64748B]'
                    }`}
                  >
                    <div className="font-semibold truncate">{reg.name}</div>
                    <div className="text-[10px] mt-0.5">
                      {visited ? 'Visited & Stamped' : 'Unvisited'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All 8 Digital Stamps */}
          <div className="space-y-2.5">
            {MOROCCAN_REALMS.map((realm) => {
              const unlocked = passport.collectedStamps.includes(realm.id);
              return (
                <div
                  key={realm.id}
                  className="mat-card-surface rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <StampSocketIcon
                      state={unlocked ? 'unlocked' : 'empty'}
                      size={28}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1E293B] truncate">
                        {realm.stampTitle}{' '}
                        <span className="font-mono-num text-[11px] text-[#8C6A1C]">
                          ({realm.stampBadgeCode})
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] truncate">
                        {realm.name} · {realm.region} · Darija: &ldquo;{realm.darija.latin}&rdquo;
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectRealmFromPassport(realm.id);
                      onClose();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#8C6A1C] hover:text-white border border-[#DED8CA] text-xs font-semibold text-[#1E293B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {unlocked ? 'Revisit' : 'Explore'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E5DFD3] bg-[#FAF7F0] flex items-center justify-between gap-3 text-xs text-[#64748B] shrink-0">
          <span>Saved locally on your device (Sahara Mode ready)</span>
          <a
            href="https://moroccoaitour.com/destinations"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Browse all 40 destinations</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
