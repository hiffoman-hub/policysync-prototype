'use client';

import { useEffect, useMemo, useState } from 'react';
import policiesData from '@/data/policies.json';
import AnalyzeForm from '@/app/components/AnalyzeForm';
import ConflictReport from '@/app/components/ConflictReport';
import HistoryList from '@/app/components/HistoryList';
import PolicyGraph from '@/app/components/PolicyGraph';
import PolicySidebar from '@/app/components/PolicySidebar';
import type { AnalysisHistoryItem, AnalyzeResponse, Policy } from '@/lib/types';

const DEFAULT_PROMPT =
  '스테이지 클리어 보상을 골드 100에서 300으로 올리고, 광고 시청 보상을 50에서 30으로 낮추려고 합니다. 이유는 스테이지 15~20 구간에서 보상 부족 피드백이 많기 때문입니다.';

const policies = policiesData as Policy[];

type TabKey = 'analysis' | 'graph' | 'history';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('analysis');
  const [changeRequest, setChangeRequest] = useState(DEFAULT_PROMPT);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>();
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(policies[0] ?? null);

  useEffect(() => {
    const saved = window.localStorage.getItem('policy-sync-history');
    if (saved) {
      const parsed = JSON.parse(saved) as AnalysisHistoryItem[];
      setHistory(parsed);
      if (parsed[0]) {
        setResult(parsed[0].result);
        setSelectedHistoryId(parsed[0].id);
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('policy-sync-history', JSON.stringify(history));
  }, [history]);

  const conflictPolicyIds = useMemo(
    () => new Set(result?.conflicts.map((item) => item.affected_policy_id) ?? []),
    [result]
  );

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policies, change_request: changeRequest })
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? '분석 요청에 실패했습니다.');
      }

      const data = (await response.json()) as AnalyzeResponse;
      setResult(data);
      setActiveTab('analysis');

      const entry: AnalysisHistoryItem = {
        id: crypto.randomUUID(),
        input: changeRequest,
        timestamp: new Date().toISOString(),
        result: data
      };

      setHistory((prev) => [entry, ...prev].slice(0, 20));
      setSelectedHistoryId(entry.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistory = (item: AnalysisHistoryItem) => {
    setSelectedHistoryId(item.id);
    setChangeRequest(item.input);
    setResult(item.result);
    setActiveTab('analysis');
  };

  return (
    <main className="flex min-h-screen bg-background text-white">
      <PolicySidebar
        policies={policies}
        selectedPolicyId={selectedPolicy?.id}
        onSelectPolicy={(policy) => {
          setSelectedPolicy(policy);
          setActiveTab('graph');
        }}
      />

      <div className="flex-1 overflow-hidden">
        <div className="mx-auto max-w-[1600px] px-8 py-7">
          <header className="mb-7 flex items-end justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">AI 기반 정책 충돌 검증 데모</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">PolicySync Prototype</h1>
              <p className="mt-2 text-sm text-slate-400">
                게임 정책 변경이 경제, 밸런스, BM, UA에 미치는 영향을 한 번에 분석합니다.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-card px-4 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Current mode</p>
              <p className="mt-1 text-sm font-medium text-slate-200">Claude API / Mock fallback</p>
            </div>
          </header>

          <nav className="mb-6 inline-flex rounded-2xl border border-slate-800 bg-card p-1">
            <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')} label="충돌 분석" />
            <TabButton active={activeTab === 'graph'} onClick={() => setActiveTab('graph')} label="정책 관계 맵" />
            <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} label="변경 이력" />
          </nav>

          <div className="space-y-6">
            <AnalyzeForm
              policies={policies}
              value={changeRequest}
              loading={loading}
              onChange={setChangeRequest}
              onAnalyze={handleAnalyze}
            />

            {activeTab === 'analysis' && <ConflictReport result={result} error={error} />}

            {activeTab === 'graph' && (
              <PolicyGraph
                policies={policies}
                conflicts={result?.conflicts ?? []}
                selectedPolicy={selectedPolicy}
                onSelectPolicy={setSelectedPolicy}
              />
            )}

            {activeTab === 'history' && (
              <HistoryList items={history} selectedId={selectedHistoryId} onSelect={handleSelectHistory} />
            )}
          </div>

          <footer className="mt-6 flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="rounded-full border border-slate-800 px-3 py-1">정책 {policies.length}개</span>
            <span className="rounded-full border border-slate-800 px-3 py-1">충돌 강조 {conflictPolicyIds.size}개 정책</span>
            <span className="rounded-full border border-slate-800 px-3 py-1">데스크탑 전용 레이아웃</span>
          </footer>
        </div>
      </div>
    </main>
  );
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
        active ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-slate-800/80'
      }`}
    >
      {label}
    </button>
  );
}
