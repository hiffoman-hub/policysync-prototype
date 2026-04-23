import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { AnalyzeResponse, Policy } from '@/lib/types';

const SYSTEM_PROMPT = `너는 게임 정책 충돌 분석 전문가야. 기존 정책 세트와 변경 요청이 주어지면,
정책 간 충돌을 분석하고 반드시 아래 JSON 스키마로만 응답해야 한다.
JSON 외 어떤 텍스트도 포함하지 마라. 마크다운 코드블록도 사용하지 마라.

출력 스키마:
{
  "conflicts": [
    {
      "severity": "Critical | Warning | Info",
      "affected_policy_id": string,
      "affected_policy_name": string,
      "conflict_description": string,
      "recommended_action": string,
      "impact_area": string[]
    }
  ],
  "checklist": {
    "planning": string[],
    "dev": string[],
    "qa": string[]
  },
  "summary": string
}

분석 시 고려할 충돌 유형:
- 경제 인플레이션/디플레이션: 보상 변화가 상점 가격, IAP 가치, 광고 보상과 불균형을 일으키는 경우
- UA 지표 영향: 보상 변화가 리텐션, ROAS, CPI 목표에 미치는 영향
- 밸런스 붕괴: 난이도 곡선 대비 보상 곡선이 역전되는 경우
- 광고 수익 훼손: 리워드 광고 상대 가치 하락으로 광고 시청 유인 감소`;

type RequestBody = {
  policies: Policy[];
  change_request: string;
};

function sanitizeClaudeJson(raw: string) {
  return raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractTextBlock(content: unknown) {
  if (!Array.isArray(content)) return '';

  return content
    .filter((block): block is { type: string; text: string } => Boolean(block) && typeof block === 'object' && 'type' in block && 'text' in block && (block as { type: string }).type === 'text')
    .map((block) => block.text)
    .join('\n');
}

function ensureAnalyzeResponse(payload: unknown): AnalyzeResponse {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Claude 응답이 유효한 객체가 아닙니다.');
  }

  const data = payload as Partial<AnalyzeResponse>;

  return {
    conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
    checklist: {
      planning: Array.isArray(data.checklist?.planning) ? data.checklist!.planning : [],
      dev: Array.isArray(data.checklist?.dev) ? data.checklist!.dev : [],
      qa: Array.isArray(data.checklist?.qa) ? data.checklist!.qa : []
    },
    summary: typeof data.summary === 'string' ? data.summary : '분석 요약이 생성되지 않았습니다.'
  };
}

function buildMockAnalysis(policies: Policy[], changeRequest: string): AnalyzeResponse {
  const stageReward = policies.find((policy) => policy.id === 'policy_economy_001');
  const adReward = policies.find((policy) => policy.id === 'policy_economy_002');
  const shopPrice = policies.find((policy) => policy.id === 'policy_monetization_004');
  const difficulty = policies.find((policy) => policy.id === 'policy_balance_001');
  const roas = policies.find((policy) => policy.id === 'policy_ua_003');

  const loweredAdReward = /(광고|리워드 광고).*(낮추|감소|줄이)/.test(changeRequest);
  const raisedStageReward = /(스테이지|클리어 보상).*(올리|증가|상향|300)/.test(changeRequest);
  const mentionsRetention = /(이탈|리텐션|잔존)/.test(changeRequest);

  const conflicts = [
    raisedStageReward && shopPrice
      ? {
          severity: 'Critical' as const,
          affected_policy_id: shopPrice.id,
          affected_policy_name: shopPrice.name,
          conflict_description:
            '스테이지 클리어 보상이 크게 증가하면 상점 최저가 아이템 도달 속도가 빨라져 골드 싱크가 무너질 수 있습니다.',
          recommended_action: '상점 가격 테이블과 골드 소모처를 함께 재조정해 경제 인플레이션을 완화하세요.',
          impact_area: ['기획', '개발', 'QA']
        }
      : null,
    loweredAdReward && adReward
      ? {
          severity: 'Warning' as const,
          affected_policy_id: adReward.id,
          affected_policy_name: adReward.name,
          conflict_description:
            '광고 시청 보상이 낮아지면 리워드 광고의 상대 가치가 떨어져 광고 시청 유인이 감소할 수 있습니다.',
          recommended_action: '보상 단가 또는 쿨타임을 재검토해 광고 시청 유인을 유지하세요.',
          impact_area: ['기획', 'UA', '마케팅']
        }
      : null,
    raisedStageReward && difficulty
      ? {
          severity: 'Warning' as const,
          affected_policy_id: difficulty.id,
          affected_policy_name: difficulty.name,
          conflict_description:
            '중반 난이도 구간의 보상 체감이 급격히 높아지면 난이도 곡선 대비 보상 곡선이 역전될 수 있습니다.',
          recommended_action: '스테이지 11~30 구간 난이도와 보상 곡선을 함께 검토하세요.',
          impact_area: ['기획', 'QA']
        }
      : null,
    (raisedStageReward || loweredAdReward || mentionsRetention) && roas
      ? {
          severity: 'Info' as const,
          affected_policy_id: roas.id,
          affected_policy_name: roas.name,
          conflict_description:
            '보상 구조가 변경되면 ROAS와 리텐션 지표의 기대값도 함께 변동될 가능성이 있습니다.',
          recommended_action: '변경 후 D1 리텐션, 광고 ARPDAU, D7 ROAS 추이를 추적하세요.',
          impact_area: ['UA', '마케팅']
        }
      : null,
    mentionsRetention && stageReward
      ? {
          severity: 'Info' as const,
          affected_policy_id: stageReward.id,
          affected_policy_name: stageReward.name,
          conflict_description:
            '이탈 구간 개선 목적의 보상 상향은 체감 플레이 시간과 세션 길이에 영향을 줄 수 있습니다.',
          recommended_action: '변경 구간의 세션 길이와 재도전율을 함께 관측하세요.',
          impact_area: ['기획', 'UA', 'QA']
        }
      : null
  ].filter(Boolean) as AnalyzeResponse['conflicts'];

  return {
    conflicts,
    checklist: {
      planning: [
        '상점 가격 및 광고 보상의 상대 가치를 함께 검토',
        '스테이지 15~20 구간 리텐션 개선 목적이 실제 정책과 일치하는지 확인'
      ],
      dev: [
        '보상 지급 및 광고 보상 config 수정',
        '정책 변경값이 서버/클라이언트 양쪽 설정에 반영되는지 확인'
      ],
      qa: [
        '스테이지 11~30 구간 골드 획득량과 소비량 테스트',
        '광고 시청 보상 수령 루프와 쿨타임 동작 검증'
      ]
    },
    summary:
      conflicts.length > 0
        ? '데모 분석 결과, 보상 구조 조정이 경제 밸런스와 광고 가치, UA 지표에 연쇄 영향을 줄 가능성이 확인되었습니다.'
        : '데모 분석 결과, 명확한 충돌이 크지 않지만 관련 지표 모니터링은 필요합니다.'
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as RequestBody;

    if (!body?.change_request?.trim()) {
      return NextResponse.json({ error: 'change_request는 필수입니다.' }, { status: 400 });
    }

    if (!Array.isArray(body.policies)) {
      return NextResponse.json({ error: 'policies는 배열이어야 합니다.' }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return NextResponse.json(buildMockAnalysis(body.policies, body.change_request));
    }

    const anthropic = new Anthropic({ apiKey });

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1600,
      temperature: 0.2,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `기존 정책 전체:\n${JSON.stringify(body.policies, null, 2)}\n\n변경 요청:\n${body.change_request}`
        }
      ]
    });

    const rawText = extractTextBlock(response.content);
    const parsed = JSON.parse(sanitizeClaudeJson(rawText));
    const normalized = ensureAnalyzeResponse(parsed);

    return NextResponse.json(normalized);
  } catch (error) {
    console.error('Analyze route error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '정책 분석 중 알 수 없는 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}
