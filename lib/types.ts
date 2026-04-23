export type PolicyCategory = 'economy' | 'balance' | 'monetization' | 'ua';

export type PolicyRule = {
  key: string;
  value: number | string;
  unit: string;
};

export type Policy = {
  id: string;
  category: PolicyCategory;
  name: string;
  version: string;
  rules: PolicyRule[];
  related_policies: string[];
  last_modified: string;
  owner: string;
};

export type ConflictSeverity = 'Critical' | 'Warning' | 'Info';

export type ConflictItem = {
  severity: ConflictSeverity;
  affected_policy_id: string;
  affected_policy_name: string;
  conflict_description: string;
  recommended_action: string;
  impact_area: string[];
};

export type AnalyzeResponse = {
  conflicts: ConflictItem[];
  checklist: {
    planning: string[];
    dev: string[];
    qa: string[];
  };
  summary: string;
};

export type AnalysisHistoryItem = {
  id: string;
  timestamp: string;
  input: string;
  result: AnalyzeResponse;
};
