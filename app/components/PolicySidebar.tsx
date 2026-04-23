'use client';

import { useMemo, useState } from 'react';
import type { Policy } from '@/lib/types';
import { categoryColorMap, categoryLabelMap } from '@/lib/constants';

type Props = {
  policies: Policy[];
  selectedPolicyId?: string;
  onSelectPolicy: (policy: Policy) => void;
};

export default function PolicySidebar({ policies, selectedPolicyId, onSelectPolicy }: Props) {
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    economy: true,
    balance: true,
    monetization: true,
    ua: true
  });

  const grouped = useMemo(() => {
    return policies.reduce<Record<string, Policy[]>>((acc, policy) => {
      acc[policy.category] ??= [];
      acc[policy.category].push(policy);
      return acc;
    }, {});
  }, [policies]);

  return (
    <aside className="h-screen w-[280px] shrink-0 overflow-y-auto border-r border-slate-800 bg-[#111C34] px-4 py-5 scrollbar-thin">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">PolicySync</p>
        <h1 className="mt-2 text-xl font-semibold text-white">기존 정책 목록</h1>
        <p className="mt-1 text-sm text-slate-400">카테고리별 정책을 열어 rules를 확인하세요.</p>
      </div>

      <div className="space-y-3">
        {Object.entries(grouped).map(([category, items]) => {
          const isOpen = openCategories[category];
          return (
            <div key={category} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40">
              <button
                className="flex w-full items-center justify-between px-4 py-3 text-left"
                onClick={() => setOpenCategories((prev) => ({ ...prev, [category]: !prev[category] }))}
                type="button"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: categoryColorMap[category as keyof typeof categoryColorMap] }}
                  />
                  <span className="font-medium text-white">{categoryLabelMap[category as keyof typeof categoryLabelMap]}</span>
                </div>
                <span className="text-slate-400">{isOpen ? '−' : '+'}</span>
              </button>

              {isOpen && (
                <ul className="space-y-2 px-3 pb-3">
                  {items.map((policy) => (
                    <li key={policy.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPolicy(policy)}
                        className={`group w-full rounded-xl border px-3 py-3 text-left transition ${
                          selectedPolicyId === policy.id
                            ? 'border-slate-500 bg-slate-800/90'
                            : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 hover:bg-slate-800/70'
                        }`}
                        title={policy.rules.map((rule) => `${rule.key}: ${rule.value} ${rule.unit}`).join('\n')}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-white">{policy.name}</p>
                            <p className="mt-1 text-xs text-slate-400">v{policy.version}</p>
                          </div>
                          <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                            {policy.rules.length} rules
                          </span>
                        </div>
                        <div className="mt-2 hidden rounded-lg border border-slate-800 bg-slate-950/70 p-2 group-hover:block">
                          {policy.rules.map((rule) => (
                            <p key={rule.key} className="text-xs text-slate-300">
                              {rule.key}: <span className="text-white">{String(rule.value)}</span> {rule.unit}
                            </p>
                          ))}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
