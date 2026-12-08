export function explain(e: unknown): string {
  const err = e as { code?: string; message?: string } | null;
  const msg = err?.message ?? String(e);
  const code = err?.code;
  if (code === "23505" || /duplicate key/i.test(msg)) {
    return msg.includes("已被使用") ? msg : "資料重複（例如身份編碼已被使用）";
  }
  if (code === "23503") return "操作失敗：資料不存在或仍被其他資料使用";
  if (code === "42501" || /permission denied|row-level security|insufficient/i.test(msg)) {
    return "權限不足：您沒有執行此操作的權限";
  }
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return "網路錯誤，請稍後再試";
  if (/Invalid login credentials/i.test(msg)) return "Email 或密碼錯誤";
  if (/already registered/i.test(msg)) return "此 Email 已被註冊";
  if (/Database error saving new user/i.test(msg)) {
    return "註冊失敗：Email 或身份編碼可能已被使用，或資料格式不正確";
  }
  return msg;
}

/** UPDATE/DELETE 被 RLS 擋下時不報錯、只影響 0 列，必須檢查回傳列數。 */
export function requireRows<T>(rows: T[] | null | undefined): T[] {
  if (!rows || rows.length === 0) {
    throw new Error("權限不足或資料不存在：沒有任何資料被變更");
  }
  return rows;
}

export function fmt(ts: string): string {
  return new Date(ts).toLocaleString("zh-TW");
}
