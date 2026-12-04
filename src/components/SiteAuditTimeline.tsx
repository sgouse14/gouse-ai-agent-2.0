import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  Layers,
  MapPin,
  UserCheck,
  Target,
  ArrowUpRight,
} from 'lucide-react';
import { ProjectMilestone, SiteAuditResult } from '../types';

interface SiteAuditTimelineProps {
  audits: SiteAuditResult[];
  milestones?: ProjectMilestone[];
  projectName: string;
  onOpenSiteCamera?: () => void;
}

function getDaysFromNow(dateStr: string): number | null {
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return null;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((parsed - startOfToday) / (1000 * 60 * 60 * 24));
}

export const SiteAuditTimeline: React.FC<SiteAuditTimelineProps> = ({
  audits,
  milestones = [],
  projectName,
  onOpenSiteCamera,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'high_quality' | 'boq_release'>('all');

  // Sort audits chronologically (oldest -> latest) for timeline progression
  const chronologicalAudits = useMemo(() => {
    const sorted = [...audits].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    if (filterMode === 'high_quality') {
      return sorted.filter((a) => a.qualityScore >= 8);
    }
    if (filterMode === 'boq_release') {
      return sorted.filter(
        (a) => Boolean(a.boqMilestoneRecommendations?.suggestedReleasePercentage)
      );
    }
    return sorted;
  }, [audits, filterMode]);

  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);

  // Default to the latest audit when audits change or selected id is filtered out
  useEffect(() => {
    if (chronologicalAudits.length === 0) {
      setSelectedAuditId(null);
      return;
    }
    const stillExists = chronologicalAudits.some((a) => a.auditId === selectedAuditId);
    if (!stillExists) {
      setSelectedAuditId(chronologicalAudits[chronologicalAudits.length - 1].auditId);
    }
  }, [chronologicalAudits, selectedAuditId]);

  const allSortedAsc = useMemo(
    () =>
      [...audits].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      ),
    [audits]
  );

  const latestAudit = allSortedAsc[allSortedAsc.length - 1] || null;
  const previousAudit =
    allSortedAsc.length > 1 ? allSortedAsc[allSortedAsc.length - 2] : null;

  const overallCompletion = latestAudit ? Math.min(100, Math.max(0, latestAudit.completionPercentage)) : 0;
  const latestDelta =
    latestAudit && previousAudit
      ? latestAudit.completionPercentage - previousAudit.completionPercentage
      : latestAudit
      ? latestAudit.completionPercentage
      : 0;

  const averageQualityScore = useMemo(() => {
    if (audits.length === 0) return 0;
    const sum = audits.reduce((acc, item) => acc + (item.qualityScore || 0), 0);
    return Number((sum / audits.length).toFixed(1));
  }, [audits]);

  // Sort upcoming / active milestones by target date ascending
  const upcomingMilestones = useMemo(() => {
    return [...milestones]
      .filter((m) => m.status !== 'completed')
      .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());
  }, [milestones]);

  const completedMilestoneCount = useMemo(
    () => milestones.filter((m) => m.status === 'completed').length,
    [milestones]
  );

  const nextDeadlineMilestone = upcomingMilestones[0] || null;
  const nextDeadlineDays = nextDeadlineMilestone
    ? getDaysFromNow(nextDeadlineMilestone.targetDate)
    : null;

  const selectedAudit =
    chronologicalAudits.find((a) => a.auditId === selectedAuditId) ||
    chronologicalAudits[chronologicalAudits.length - 1] ||
    null;

  const selectedAuditIndex = selectedAudit
    ? chronologicalAudits.findIndex((a) => a.auditId === selectedAudit.auditId)
    : -1;

  const prevOfSelected =
    selectedAuditIndex > 0 ? chronologicalAudits[selectedAuditIndex - 1] : null;

  return (
    <section
      id="site-audit-milestone-timeline"
      className="rounded-2xl bg-slate-950 border border-slate-800 p-5 space-y-5"
    >
      {/* Header + Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <TrendingUp className="w-4 h-4" />
            </span>
            <h4 className="text-sm sm:text-base font-bold text-white">
              Site Audit Milestone Progress &amp; Deadline Tracker
            </h4>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
              {audits.length} Verified {audits.length === 1 ? 'Inspection' : 'Inspections'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Chronological stage progression for <strong className="text-slate-200">{projectName}</strong> pulled from structural site audits and upcoming delivery deadlines.
          </p>
        </div>

        {audits.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all' as const, label: `All Logs (${audits.length})` },
              {
                id: 'boq_release' as const,
                label: 'BOQ Milestones',
              },
              {
                id: 'high_quality' as const,
                label: 'Quality 8+/10',
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  filterMode === tab.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top Executive KPI & Progress Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Completion Progress Bar Card */}
        <div className="md:col-span-6 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Captured Site Completion
              </span>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="text-2xl font-bold text-white font-mono tabular-nums">
                  {overallCompletion}%
                </span>
                {latestAudit && (
                  <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {latestDelta >= 0 ? `+${latestDelta}%` : `${latestDelta}%`}{' '}
                    {previousAudit ? 'since last audit' : 'baseline'}
                  </span>
                )}
              </div>
            </div>

            {latestAudit && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold truncate max-w-[190px]">
                {latestAudit.stageName}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400"
                initial={false}
                animate={{ width: `${overallCompletion}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.8 }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>0% Mobilization</span>
              <span>50% Superstructure</span>
              <span>100% Handover</span>
            </div>
          </div>
        </div>

        {/* Quality & Compliance Card */}
        <div className="md:col-span-3 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 flex flex-col justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Structural Quality Avg
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
              {audits.length > 0 ? `${averageQualityScore}/10` : '—'}
            </span>
            {latestAudit?.complianceGrade && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                {latestAudit.complianceGrade}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {milestones.length > 0
                ? `${completedMilestoneCount}/${milestones.length} Milestones Signed Off`
                : 'IS 456:2000 & IS 13920 Audits'}
            </span>
          </div>
        </div>

        {/* Next Upcoming Deadline Card */}
        <div className="md:col-span-3 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 flex flex-col justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Next Milestone Deadline
          </span>
          {nextDeadlineMilestone ? (
            <>
              <div>
                <div className="text-sm font-bold text-white line-clamp-1">
                  {nextDeadlineMilestone.title}
                </div>
                <div className="text-xs font-mono text-amber-300 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {new Date(nextDeadlineMilestone.targetDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
              <div className="text-[11px] flex items-center justify-between gap-2">
                <span
                  className={`font-semibold ${
                    nextDeadlineMilestone.status === 'delayed' ||
                    (nextDeadlineDays !== null && nextDeadlineDays < 0)
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}
                >
                  {nextDeadlineDays === null
                    ? nextDeadlineMilestone.status.replace('_', ' ')
                    : nextDeadlineDays < 0
                    ? `Overdue by ${Math.abs(nextDeadlineDays)}d`
                    : nextDeadlineDays === 0
                    ? 'Due Today'
                    : `Due in ${nextDeadlineDays} days`}
                </span>
                <span className="font-mono text-slate-400">
                  {nextDeadlineMilestone.progressPercent}%
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400 py-1">
              {milestones.length > 0
                ? 'All scheduled project milestones completed.'
                : 'No upcoming schedule deadlines attached yet.'}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Chronological Timeline Rail */}
      {chronologicalAudits.length > 0 ? (
        <div className="space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Chronological Audit Nodes (Click Any Stage to Inspect)</span>
            <span>Oldest → Latest</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="flex items-stretch gap-3 min-w-max">
              {chronologicalAudits.map((audit, idx) => {
                const isSelected = selectedAudit?.auditId === audit.auditId;
                const prevAudit = idx > 0 ? chronologicalAudits[idx - 1] : null;
                const stepDelta = prevAudit
                  ? audit.completionPercentage - prevAudit.completionPercentage
                  : audit.completionPercentage;
                const criticalCount =
                  audit.observations?.filter((o) => o.status === 'critical').length || 0;

                return (
                  <React.Fragment key={audit.auditId}>
                    <button
                      type="button"
                      id={`timeline-node-${audit.auditId}`}
                      onClick={() => setSelectedAuditId(audit.auditId)}
                      className={`w-60 text-left p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 shrink-0 ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-500/10'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold ${
                            isSelected ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSelected ? 'bg-amber-400' : 'bg-emerald-400'
                            }`}
                          />
                          Stage #{idx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {new Date(audit.timestamp).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>

                      <div>
                        <div className="text-xs font-bold text-white line-clamp-1">
                          {audit.stageName}
                        </div>
                        {audit.zoneFloor && (
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {audit.zoneFloor}
                          </div>
                        )}
                      </div>

                      {/* Mini node progress bar */}
                      <div className="space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full ${
                              isSelected ? 'bg-amber-400' : 'bg-emerald-500'
                            }`}
                            initial={false}
                            animate={{
                              width: `${Math.min(100, Math.max(0, audit.completionPercentage))}%`,
                            }}
                            transition={{ type: 'spring', stiffness: 140, damping: 22 }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-white">
                            {audit.completionPercentage}%
                          </span>
                          <span className="text-emerald-400">
                            {idx === 0 ? 'Start' : stepDelta >= 0 ? `+${stepDelta}%` : `${stepDelta}%`}
                          </span>
                          <span className="text-slate-400">{audit.qualityScore}/10</span>
                        </div>
                      </div>

                      {criticalCount > 0 && (
                        <div className="text-[10px] font-semibold text-rose-300 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{criticalCount} critical snag(s)</span>
                        </div>
                      )}
                    </button>

                    {idx < chronologicalAudits.length - 1 && (
                      <div className="flex items-center text-slate-600 shrink-0">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Append Upcoming Deadlines directly at end of track */}
              {upcomingMilestones.slice(0, 2).map((ms) => {
                const daysLeft = getDaysFromNow(ms.targetDate);
                const isDelayed = ms.status === 'delayed' || (daysLeft !== null && daysLeft < 0);
                return (
                  <React.Fragment key={ms.id}>
                    <div className="flex items-center text-slate-700 shrink-0">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div
                      className={`w-56 p-3.5 rounded-xl border border-dashed flex flex-col justify-between gap-2 shrink-0 ${
                        isDelayed
                          ? 'bg-rose-950/20 border-rose-500/40'
                          : 'bg-slate-900/60 border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isDelayed ? 'text-rose-300' : 'text-amber-300'
                          }`}
                        >
                          <Target className="w-3 h-3" />
                          <span>Upcoming Deadline</span>
                        </span>
                        <span className="text-slate-400">
                          {new Date(ms.targetDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white line-clamp-2">{ms.title}</div>
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className={isDelayed ? 'text-rose-400' : 'text-slate-300'}>
                          {daysLeft === null
                            ? ms.status
                            : daysLeft < 0
                            ? `${Math.abs(daysLeft)}d overdue`
                            : daysLeft === 0
                            ? 'Due today'
                            : `${daysLeft}d left`}
                        </span>
                        <span className="text-slate-400">{ms.progressPercent}% done</span>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Selected Audit Milestone Detail Inspector */}
          {selectedAudit && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800 pb-3.5">
                <div className="flex items-start gap-3">
                  {selectedAudit.imageUrl ? (
                    <img
                      src={selectedAudit.imageUrl}
                      alt={selectedAudit.stageName}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                      <Layers className="w-6 h-6" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="text-sm font-bold text-white">{selectedAudit.stageName}</h5>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">
                        {selectedAudit.completionPercentage}% Complete
                      </span>
                      {prevOfSelected && (
                        <span className="text-[11px] font-mono text-emerald-400">
                          (
                          {selectedAudit.completionPercentage - prevOfSelected.completionPercentage >= 0
                            ? `+${selectedAudit.completionPercentage - prevOfSelected.completionPercentage}%`
                            : `${selectedAudit.completionPercentage - prevOfSelected.completionPercentage}%`}{' '}
                          vs {prevOfSelected.stageName})
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {new Date(selectedAudit.timestamp).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {selectedAudit.zoneFloor && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-amber-400" />
                          {selectedAudit.zoneFloor}
                        </span>
                      )}
                      {selectedAudit.inspectorName && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-emerald-400" />
                          {selectedAudit.inspectorName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-semibold">
                    Quality: {selectedAudit.qualityScore}/10
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-200">
                    {selectedAudit.complianceGrade}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                <div className="lg:col-span-7 space-y-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Inspection Summary
                    </div>
                    <p className="text-slate-200 leading-relaxed">{selectedAudit.summary}</p>
                  </div>

                  {selectedAudit.observations && selectedAudit.observations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase text-slate-400">
                        Key Site Observations ({selectedAudit.observations.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedAudit.observations.slice(0, 4).map((obs, i) => (
                          <div
                            key={obs.id || `${selectedAudit.auditId}-obs-${i}`}
                            className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-200 truncate">
                                {obs.title || obs.category}
                              </span>
                              <span
                                className={`text-[10px] font-mono uppercase ${
                                  obs.status === 'critical'
                                    ? 'text-rose-400'
                                    : obs.status === 'warning'
                                    ? 'text-amber-300'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {obs.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 line-clamp-2">
                              {obs.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-3">
                  {selectedAudit.boqMilestoneRecommendations && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-emerald-400 font-semibold">
                          BOQ Milestone Alignment
                        </span>
                        {selectedAudit.boqMilestoneRecommendations.suggestedReleasePercentage !==
                          undefined && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                            Release {selectedAudit.boqMilestoneRecommendations.suggestedReleasePercentage}%
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-white">
                        {selectedAudit.boqMilestoneRecommendations.recommendedMilestone}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {selectedAudit.boqMilestoneRecommendations.action}
                      </p>
                    </div>
                  )}

                  {selectedAudit.nextSteps && selectedAudit.nextSteps.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div className="text-[11px] font-mono uppercase text-amber-300 font-semibold">
                        Immediate Site Next Steps
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-300">
                        {selectedAudit.nextSteps.slice(0, 3).map((step, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-slate-900 border border-dashed border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-white">
              {audits.length === 0
                ? 'Timeline Ready — Waiting for First Site Audit'
                : 'No audits match the selected filter'}
            </div>
            <p className="text-slate-400">
              {audits.length === 0
                ? 'Snap a site visit photo to plot stage completion, structural quality scores, and BOQ release milestones on this timeline.'
                : 'Switch back to All Logs to inspect the complete milestone progression.'}
            </p>
          </div>
          {audits.length === 0 && onOpenSiteCamera ? (
            <button
              type="button"
              onClick={onOpenSiteCamera}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Snap Site Audit</span>
            </button>
          ) : (
            audits.length > 0 && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium shrink-0"
              >
                Show All Audits
              </button>
            )
          )}
        </div>
      )}

      {/* Upcoming & Scheduled Deadlines Strip (from project milestones) */}
      {milestones.length > 0 && (
        <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>Schedule Deadlines &amp; Milestone Readiness ({milestones.length})</span>
            <span className="text-emerald-400">
              {completedMilestoneCount} Completed · {upcomingMilestones.length} Active / Upcoming
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {milestones.slice(0, 4).map((ms) => {
              const daysLeft = getDaysFromNow(ms.targetDate);
              const isCompleted = ms.status === 'completed';
              const isDelayed =
                !isCompleted && (ms.status === 'delayed' || (daysLeft !== null && daysLeft < 0));

              return (
                <div
                  key={ms.id}
                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    isCompleted
                      ? 'bg-emerald-950/20 border-emerald-500/30'
                      : isDelayed
                      ? 'bg-rose-950/20 border-rose-500/35'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-slate-400">
                      Stage {ms.stageNumber}/{ms.totalStages}
                    </span>
                    <span
                      className={`font-semibold ${
                        isCompleted
                          ? 'text-emerald-400'
                          : isDelayed
                          ? 'text-rose-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {isCompleted
                        ? 'Completed'
                        : daysLeft === null
                        ? ms.status.replace('_', ' ')
                        : daysLeft < 0
                        ? `Overdue ${Math.abs(daysLeft)}d`
                        : daysLeft === 0
                        ? 'Due Today'
                        : `Due ${daysLeft}d`}
                    </span>
                  </div>
                  <div className="font-semibold text-white line-clamp-1">{ms.title}</div>
                  <div className="h-1.5 w-full rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      initial={false}
                      animate={{
                        width: `${Math.min(100, Math.max(0, ms.progressPercent || 0))}%`,
                        backgroundColor: isCompleted
                          ? '#10b981'
                          : isDelayed
                          ? '#f43f5e'
                          : ms.status === 'in_progress'
                          ? '#fbbf24'
                          : '#475569',
                      }}
                      transition={{ type: 'spring', stiffness: 110, damping: 18 }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>
                      {new Date(ms.targetDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-slate-200 font-semibold tabular-nums">{ms.progressPercent}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
export default SiteAuditTimeline;
