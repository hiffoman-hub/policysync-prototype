'use client';

import type { Policy } from '@/lib/types';

type Props = {
  policies: Policy[];
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onAnalyze: () => void;
};

export default function AnalyzeForm({ policies, value, loading, onChange, onAnalyze }: Props) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-card p-6 shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-300">정책 변경 입력</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">자연어 변경 요청</h2>
          <p className="mt-2 text-sm text-slate-400">
            기존 정책 {policies.length}개와 함께 Claude API로 충돌을 분석합니다.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || !value.trim()}
          onClick={onAnalyze}
          className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
        >
          {loading ? '분석 중...' : '분석 시작'}
        </button>
      </div>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="예: 스테이지 클리어 보상을 골드 100에서 300으로 올리고, 광고 시청 보상을 50에서 30으로 낮추려고 합니다. 이유는 스테이지 15~20 구간 이탈률 개선입니다."
        className="mt-5 min-h-[170px] w-full rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm leading-6 text-white outline-none ring-0 placeholder:text-slate-500 focus:border-slate-500"
      />
    </section>
  );
}
