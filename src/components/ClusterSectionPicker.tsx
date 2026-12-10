import { useEffect, useMemo, useState } from 'react';
import { Check, Layers, RotateCcw, Sparkles } from 'lucide-react';
import {
  buildClusterGroups,
  deriveClusterFromSection,
  getEligibleSectionsForStudent,
  getSectionTimetableSlots,
  hasSectionTimetable,
  type KluDatabase,
} from '../services/kluDatabase';
import type { SectionOffering, UserProfile } from '../types/klu';

interface ClusterSectionPickerProps {
  kluDb: KluDatabase;
  profile: UserProfile;
  compact?: boolean;
  hasPersonalTimetable?: boolean;
  onSelectSection: (section: SectionOffering) => void;
  onResetPersonalTimetable?: () => void;
}

export function ClusterSectionPicker({
  kluDb,
  profile,
  compact = false,
  hasPersonalTimetable = false,
  onSelectSection,
  onResetPersonalTimetable,
}: ClusterSectionPickerProps) {
  const [scope, setScope] = useState<'eligible' | 'all'>('eligible');

  const eligibleSections = useMemo(
    () => getEligibleSectionsForStudent(kluDb, profile.branch, profile.program),
    [kluDb, profile.branch, profile.program],
  );

  const activeSections =
    scope === 'eligible' && eligibleSections.length > 0
      ? eligibleSections
      : kluDb.sections;

  const clusters = useMemo(
    () => buildClusterGroups(activeSections, kluDb),
    [activeSections, kluDb],
  );

  const [selectedClusterId, setSelectedClusterId] = useState<string>(() => {
    if (profile.selectedSectionId) {
      const matched = clusters.find((c) =>
        c.sections.some((s) => s.id === profile.selectedSectionId),
      );
      if (matched) return matched.id;
    }
    const derivedRange = deriveClusterFromSection(profile.section);
    if (derivedRange) {
      const byRange = clusters.find(
        (c) => c.rangeLabel === derivedRange && c.timetableCount > 0,
      ) ?? clusters.find((c) => c.rangeLabel === derivedRange);
      if (byRange) return byRange.id;
    }
    return (clusters.find((c) => c.timetableCount > 0) ?? clusters[0])?.id ?? '';
  });

  useEffect(() => {
    if (clusters.some((c) => c.id === selectedClusterId)) return;
    if (profile.selectedSectionId) {
      const matched = clusters.find((c) =>
        c.sections.some((s) => s.id === profile.selectedSectionId),
      );
      if (matched) {
        setSelectedClusterId(matched.id);
        return;
      }
    }
    setSelectedClusterId((clusters.find((c) => c.timetableCount > 0) ?? clusters[0])?.id ?? '');
  }, [clusters, selectedClusterId, profile.selectedSectionId]);

  const currentCluster = useMemo(
    () => clusters.find((c) => c.id === selectedClusterId) ?? clusters[0] ?? null,
    [clusters, selectedClusterId],
  );

  const visibleSections = currentCluster?.sections ?? [];

  return (
    <div className="space-y-3">
      {/* Scope Switcher + Personal Schedule Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full bg-[#FAF9FA] p-1 border border-black/[0.06]">
          <button
            type="button"
            onClick={() => setScope('eligible')}
            className={`h-7 px-3 rounded-full text-[11px] font-bold transition-colors ${
              scope === 'eligible'
                ? 'bg-[#C40D1B] text-white'
                : 'text-[#4B5563] hover:text-[#1A1A1E]'
            }`}
          >
            {profile.branch} ({profile.program})
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`h-7 px-3 rounded-full text-[11px] font-bold transition-colors ${
              scope === 'all'
                ? 'bg-[#C40D1B] text-white'
                : 'text-[#4B5563] hover:text-[#1A1A1E]'
            }`}
          >
            All Clusters ({kluDb.sections.length})
          </button>
        </div>

        {hasPersonalTimetable && profile.selectedSectionId && onResetPersonalTimetable && (
          <button
            type="button"
            onClick={onResetPersonalTimetable}
            className="h-7 px-3 rounded-full bg-[#FFF0F2] hover:bg-[#FADCE1] text-[#C40D1B] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>My Multi-Section Schedule</span>
          </button>
        )}
      </div>

      {/* Step 1: Select Cluster */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[11.5px] font-extrabold uppercase tracking-wide text-[#C40D1B] inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>1. Select Cluster</span>
          </p>
          <span className="text-[11px] text-[#6B7280] font-medium tabular-nums">
            {clusters.length} cluster{clusters.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {clusters.map((cluster) => {
            const active = cluster.id === currentCluster?.id;
            return (
              <button
                key={cluster.id}
                type="button"
                onClick={() => setSelectedClusterId(cluster.id)}
                className={`px-3.5 py-2 rounded-2xl text-left border shrink-0 transition-all ${
                  active
                    ? 'bg-[#C40D1B] text-white border-[#C40D1B] shadow-[0_3px_10px_rgba(196,13,27,0.22)]'
                    : 'bg-white text-[#1A1A1E] border-black/[0.07] hover:border-[#C40D1B]/35'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-[12.5px] font-extrabold whitespace-nowrap">
                    {cluster.rangeLabel}
                  </span>
                  {cluster.timetableCount > 0 && (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        active ? 'bg-[#DCFCE7]' : 'bg-[#16A34A]'
                      }`}
                      title="Has uploaded hourly timetable data"
                    />
                  )}
                </div>
                <p
                  className={`text-[10px] font-semibold whitespace-nowrap mt-0.5 ${
                    active ? 'text-white/85' : 'text-[#6B7280]'
                  }`}
                >
                  {cluster.program} · {cluster.studentType === 'All' ? cluster.sections[0]?.branchLabel : cluster.studentType} ({cluster.sections.length})
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Select Section (Strictly Filtered to Active Cluster) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[11.5px] font-extrabold uppercase tracking-wide text-[#1A1A1E]">
            2. Select Section in{' '}
            <span className="text-[#C40D1B]">{currentCluster?.rangeLabel || 'Cluster'}</span>
          </p>
          <span className="text-[11px] text-[#6B7280] font-medium tabular-nums">
            {visibleSections.length} section{visibleSections.length === 1 ? '' : 's'}
          </span>
        </div>

        {compact ? (
          <div className="flex flex-wrap gap-1.5">
            {visibleSections.map((sec) => {
              const isSelected = profile.selectedSectionId === sec.id;
              const hasTt = hasSectionTimetable(kluDb, sec.section);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec)}
                  className={`h-9 px-3.5 rounded-xl font-display text-[12.5px] font-extrabold inline-flex items-center gap-1.5 border transition-all ${
                    isSelected
                      ? 'bg-[#1A1A1E] text-white border-[#1A1A1E] shadow-xs'
                      : 'bg-white text-[#1A1A1E] border-black/[0.08] hover:border-[#C40D1B]'
                  }`}
                >
                  <span>{sec.section}</span>
                  {hasTt && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[#4ADE80]' : 'bg-[#16A34A]'
                      }`}
                    />
                  )}
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#4ADE80]" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 lg:gap-3.5">
            {visibleSections.map((sec) => {
              const isSelected = profile.selectedSectionId === sec.id;
              const slots = getSectionTimetableSlots(kluDb, sec, profile.branch);
              const hasTt = slots.length > 0;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec)}
                  className={`text-left rounded-2xl p-3.5 border transition-all ${
                    isSelected
                      ? 'bg-[#FFF5F6] border-[#C40D1B] shadow-sm'
                      : 'bg-white border-black/[0.05] hover:border-[#C40D1B]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-display text-[16px] font-extrabold text-[#C40D1B]">
                        {sec.section}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF9FA] border border-black/[0.06] text-[10.5px] font-bold text-[#374151]">
                        {sec.studentType}
                      </span>
                    </div>
                    {isSelected ? (
                      <span className="w-6 h-6 rounded-full bg-[#C40D1B] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : hasTt ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                        <Sparkles className="w-2.5 h-2.5" />
                        {slots.length} slots
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[10px] font-semibold shrink-0">
                        Courses Only
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-[#6B7280] mb-1.5">
                    Cluster {currentCluster?.rangeLabel} · {sec.branchLabel} ({sec.program})
                  </p>
                  <div className="space-y-1">
                    {sec.courses.slice(0, 3).map((c) => (
                      <p key={c.courseName} className="text-[11.5px] text-[#1A1A1E] truncate">
                        <span className="font-semibold">{c.shortName}:</span>{' '}
                        {c.faculty?.name || 'Not Available'}
                      </p>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
