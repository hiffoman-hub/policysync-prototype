'use client';

import { useEffect, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Edge,
  MarkerType,
  MiniMap,
  Node,
  NodeMouseHandler,
  Position
} from 'reactflow';
import dagre from 'dagre';
import 'reactflow/dist/style.css';
import type { ConflictItem, Policy } from '@/lib/types';
import { categoryColorMap, categoryLabelMap } from '@/lib/constants';

const NODE_WIDTH = 240;
const NODE_HEIGHT = 84;

function getLayoutedElements(nodes: Node[], edges: Edge[]) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: 'LR', nodesep: 40, ranksep: 110, marginx: 20, marginy: 20 });

  nodes.forEach((node) => graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
  edges.forEach((edge) => graph.setEdge(edge.source, edge.target));

  dagre.layout(graph);

  return {
    nodes: nodes.map((node) => {
      const position = graph.node(node.id);
      return {
        ...node,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        position: {
          x: position.x - NODE_WIDTH / 2,
          y: position.y - NODE_HEIGHT / 2
        }
      };
    }),
    edges
  };
}

type Props = {
  policies: Policy[];
  conflicts: ConflictItem[];
  selectedPolicy?: Policy | null;
  onSelectPolicy: (policy: Policy) => void;
};

export default function PolicyGraph({ policies, conflicts, selectedPolicy, onSelectPolicy }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const conflictIds = useMemo(() => new Set(conflicts.map((item) => item.affected_policy_id)), [conflicts]);

  const { nodes, edges } = useMemo(() => {
    const baseNodes: Node[] = policies.map((policy) => {
      const isConflict = conflictIds.has(policy.id);
      const isSelected = selectedPolicy?.id === policy.id;

      return {
        id: policy.id,
        data: {
          label: (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: '100%' }}>
              <span
                style={{
                  display: 'inline-block',
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  backgroundColor: categoryColorMap[policy.category],
                  flexShrink: 0
                }}
              />
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#94A3B8',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.12em'
                  }}
                >
                  {categoryLabelMap[policy.category]}
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF', lineHeight: 1.3 }}>{policy.name}</div>
              </div>
            </div>
          )
        },
        position: { x: 0, y: 0 },
        draggable: false,
        style: {
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          borderRadius: 20,
          border: `2px solid ${isConflict ? '#EF4444' : isSelected ? '#E2E8F0' : '#334155'}`,
          background: 'rgba(15, 23, 42, 0.92)',
          color: '#fff',
          boxShadow: isConflict ? '0 0 0 3px rgba(239,68,68,0.18)' : 'none',
          padding: 16
        }
      };
    });

    const edgeSet = new Set<string>();
    const baseEdges: Edge[] = [];

    policies.forEach((policy) => {
      policy.related_policies.forEach((targetId) => {
        const key = `${policy.id}-${targetId}`;
        if (edgeSet.has(key)) return;
        edgeSet.add(key);
        baseEdges.push({
          id: key,
          source: policy.id,
          target: targetId,
          animated: conflictIds.has(policy.id) || conflictIds.has(targetId),
          markerEnd: { type: MarkerType.ArrowClosed, color: '#64748B' },
          style: {
            stroke: conflictIds.has(policy.id) || conflictIds.has(targetId) ? '#F87171' : '#64748B',
            strokeWidth: 1.5,
            strokeDasharray: conflictIds.has(policy.id) || conflictIds.has(targetId) ? '6 4' : '0'
          }
        });
      });
    });

    return getLayoutedElements(baseNodes, baseEdges);
  }, [policies, conflictIds, selectedPolicy]);

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    const next = policies.find((policy) => policy.id === node.id);
    if (next) onSelectPolicy(next);
  };

  if (!mounted) {
    return <div className="h-[700px] rounded-3xl border border-slate-800 bg-card" />;
  }

  return (
    <div className="grid grid-cols-[1fr_320px] gap-5">
      <div className="h-[700px] overflow-hidden rounded-3xl border border-slate-800 bg-card shadow-soft">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-white">정책 관계 맵</h3>
            <p className="mt-1 text-sm text-slate-400">충돌 정책은 빨간 테두리, 영향 경로는 점선 엣지로 강조됩니다.</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <Legend color="#EF4444" label="충돌" />
            <Legend color="#64748B" label="일반" />
          </div>
        </div>

        <ReactFlow nodes={nodes} edges={edges} fitView onNodeClick={handleNodeClick}>
          <Background color="#1E293B" gap={24} />
          <Controls />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) => {
              const policy = policies.find((item) => item.id === node.id);
              return policy ? categoryColorMap[policy.category] : '#334155';
            }}
            maskColor="rgba(15, 23, 42, 0.6)"
          />
        </ReactFlow>
      </div>

      <aside className="h-[700px] overflow-y-auto rounded-3xl border border-slate-800 bg-card p-5 scrollbar-thin shadow-soft">
        <p className="text-sm font-medium text-slate-300">정책 상세</p>
        {selectedPolicy ? (
          <div className="mt-4 space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ backgroundColor: categoryColorMap[selectedPolicy.category] }}
                />
                <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
                  {categoryLabelMap[selectedPolicy.category]}
                </span>
              </div>
              <h4 className="mt-2 text-xl font-semibold text-white">{selectedPolicy.name}</h4>
              <p className="mt-2 text-sm text-slate-400">정책 ID: {selectedPolicy.id}</p>
            </div>

            <DetailRow label="마지막 수정" value={selectedPolicy.last_modified} />
            <DetailRow label="담당자" value={selectedPolicy.owner} />
            <DetailRow label="버전" value={selectedPolicy.version} />

            <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
              <p className="text-sm font-semibold text-white">Rules</p>
              <div className="mt-3 space-y-2">
                {selectedPolicy.rules.map((rule) => (
                  <div key={rule.key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{rule.key}</p>
                    <p className="mt-2 text-sm text-slate-200">
                      {String(rule.value)} {rule.unit}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
              <p className="text-sm font-semibold text-white">연결 정책</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedPolicy.related_policies.map((policyId) => {
                  const related = policies.find((item) => item.id === policyId);
                  return (
                    <span key={policyId} className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                      {related?.name ?? policyId}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-700 p-5 text-sm leading-6 text-slate-500">
            사이드바 또는 그래프의 노드를 클릭하면 정책 상세가 표시됩니다.
          </div>
        )}
      </aside>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm text-slate-200">{value}</p>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      <span>{label}</span>
    </span>
  );
}
