'use client';

import type { AnalyzeResponse, ConflictItem } from '@/lib/types';
import { severityColorMap } from '@/lib/constants';

function groupBySeverity(conflicts: ConflictItem[]) {
  return {
    Critical: conflicts.filter((item) => item.severity === 'Critical'),
    Warning: conflicts.filter((item) => item.severity === 'Warning'),
    Info: conflicts.filter((item) => item.severity === 'Info')
  };
}

type Props = {
  result: AnalyzeResponse | null;
  error?: string | null;
};

export default function ConflictReport({ result, error }: Props) {
  if (error) {
    return (
      <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-100">
        <p className="font-semibold">분석 중 오류가 발생했습니다.</p>
        <p className="mt-2 text-red-200">{error}</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center text-slate-400">
        변경 요청을 입력하고 <span className="font-semibold text-slate-200">분석 시작</span>을 누르면 요약, 충돌 카드,
        체크리스트가 여기에 표시됩니다.
      </div>
    );
  }

  const grouped = groupBySeverity(result.conflicts);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-800 bg-card p-6 shadow-soft">
        <p className="text-sm font-medium text-slate-300">분석 요약</p>
        <div className="mt-3 rounded-2xl border border-slate-700 bg-slate-950/50 p-4 text-sm leading-7 text-slate-200">
          {result.summary}
        </div>
      </section>

      <section className="space-y-4">
        {(['Critical', 'Warning', 'Info'] as const).map((severity) => (
          <div key={severity} className="space-y-3">
            <div className="flex items-center gap-3">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: severityColorMap[severity] }}
              />
              <h3 className="text-lg font-semibold text-white">
                {severity} <span className="text-slate-400">({grouped[severity].length})</span>
              </h3>
            </div>

            {grouped[severity].length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-500">
                해당 심각도의 이슈가 없습니다.
              </div>
            ) : (
              grouped[severity].map((item, index) => (
                <article key={`${item.affected_policy_id}-${index}`} className="rounded-3xl border border-slate-800 bg-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div
                        className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ backgroundColor: `${severityColorMap[item.severity]}20`, color: severityColorMap[item.severity] }}
                      >
                        {item.severity}
                      </div>
                      <h4 className="mt-3 text-lg font-semibold text-white">{item.affected_policy_name}</h4>
                    </div>
                    <div className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                      {item.impact_area.join(' · ')}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">충돌 설명</p>
                      <p className="mt-2 leading-6 text-slate-200">{item.conflict_description}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">권장 조치</p>
                      <p className="mt-2 leading-6 text-slate-200">{item.recommended_action}</p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-slate-800 bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">팀별 체크리스트</h3>
          <span className="text-sm text-slate-400">기획 / 개발 / QA</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4">
          <ChecklistColumn title="기획" items={result.checklist.planning} />
          <ChecklistColumn title="개발" items={result.checklist.dev} />
          <ChecklistColumn title="QA" items={result.checklist.qa} />
        </div>
      </section>
    </div>
  );
}

function ChecklistColumn({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
      <p className="text-sm font-semibold text-white">{title}</p>
      <ul className="mt-3 space-y-2">
        {items.length > 0 ? (
          items.map((item, index) => (
            <li key={`${title}-${index}`} className="flex gap-2 text-sm leading-6 text-slate-300">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400" />
              <span>{item}</span>
            </li>
          ))
        ) : (
          <li className="text-sm text-slate-500">체크 항목 없음</li>
        )}
      </ul>
    </div>
  );
}
