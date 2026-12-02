import type { FloorId, Lang } from '../i18n'

// Operating contracts: the rules each floor adds to the binder in the lobby.
// L4's five are OpenClaw's own rules; the others come from the governance
// cases and the How I Work page. Ids are what the save file stores.

export const CONTRACTS: Record<FloorId, { id: string; text: Record<Lang, string> }[]> = {
  roof: [
    { id: 'audience', text: { en: 'First answer who will stop and look', 'zh-tw': '先回答一件事：誰會停下來看' } },
  ],
  l1: [
    { id: 'evidence', text: { en: 'No evidence attached, not done', 'zh-tw': '沒附證據，就不算做完' } },
    { id: 'logwins', text: { en: 'When evidence conflicts with an earlier conclusion, evidence wins', 'zh-tw': '新證據跟先前判斷衝突時，以證據為準' } },
  ],
  l2: [
    { id: 'decouple', text: { en: 'Keep the stateless persona apart from the stateful runtime', 'zh-tw': '無狀態的人格，跟有狀態的 runtime 分開' } },
    { id: 'boundary', text: { en: 'Define what the character does not do', 'zh-tw': '劃清楚角色「不做什麼」' } },
  ],
  l3: [
    { id: 'pipeline', text: { en: 'Turn "which sounds better" into a pipeline', 'zh-tw': '把「哪個比較好聽」變成一條評估管線' } },
    { id: 'apicontract', text: { en: 'Migrate inside the existing API contract', 'zh-tw': '在既有 API 合約的邊界內遷移' } },
  ],
  l4: [
    { id: 'merge', text: { en: 'No merges without approval', 'zh-tw': '沒核准不合併' } },
    { id: 'restart', text: { en: 'No gateway restarts without warning', 'zh-tw': '沒講就不重啟 gateway' } },
    { id: 'scope', text: { en: 'No unrelated edits', 'zh-tw': '不亂改不相關的東西' } },
    { id: 'debt', text: { en: 'No AI-created technical debt', 'zh-tw': '不留 AI 搞出來的技術債' } },
    { id: 'stale', text: { en: 'No stale memory usage', 'zh-tw': '不用過期的記憶' } },
  ],
  l5: [
    { id: 'diagnose', text: { en: 'Diagnose before rebuild', 'zh-tw': '先診斷，再決定要不要重做' } },
    { id: 'handoff', text: { en: 'Handoff is part of the deliverable', 'zh-tw': '交接是交付的一部分' } },
  ],
  ws: [
    { id: 'declare', text: { en: 'Declare viewport scope and language target before any change', 'zh-tw': '改前端之前，先宣告 viewport 範圍和目標語言' } },
    { id: 'taste', text: { en: 'The AI proposes options; a person decides', 'zh-tw': 'AI 負責提選項，拍板的是人' } },
  ],
}

/** The six floors on the lift panel, in the order the work happened. */
export const MAIN_FLOORS: FloorId[] = ['roof', 'l1', 'l2', 'l3', 'l4', 'l5']
export const allCleared = (cleared: FloorId[]) => MAIN_FLOORS.every((f) => cleared.includes(f))
/** First floor not cleared yet; the workshop once the six are done; null when everything is. */
export function nextFloor(cleared: FloorId[]): FloorId | null {
  return MAIN_FLOORS.find((f) => !cleared.includes(f)) ?? (cleared.includes('ws') ? null : 'ws')
}
