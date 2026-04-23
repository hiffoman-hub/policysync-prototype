'use client';

import type { AnalysisHistoryItem } from '@/lib/types';

type Props = {
  items: AnalysisHistoryItem[];
  selectedId?: string;
  onSelect: (item: AnalysisHistoryItem) => void;
};

export default function HistoryList({ items, selectedId, onSelect }: Props) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-card p-6 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-300">변경 이력</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">최근 분석 기록</h2>
        </div>
        <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
          {items.length}건
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-sm text-slate-500">
            아직 분석 이력이 없습니다.
          </div>
        ) : (
          items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selectedId === item.id
                  ? 'border-slate-500 bg-slate-800/90'
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-white">{new Date(item.timestamp).toLocaleString('ko-KR')}</p>
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">
                  충돌 {item.result.conflicts.length}건
                </span>
              </div>
              <p className="mt-2 max-h-[3rem] overflow-hidden text-sm leading-6 text-slate-400">{item.input}</p>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
