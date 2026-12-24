/** 复制文字；拿不到权限时返回 false，由界面给出可手选的原文 */
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
