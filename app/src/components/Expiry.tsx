import { useEffect, useState } from "react";
import { site } from "../data/site";
import { overdueDays } from "../lib/time";

/** 有效期会自己说话：过期后自动变成朱色提示 */
export function Expiry({ className = "" }: { className?: string }) {
  const [late, set] = useState(0);
  useEffect(() => set(overdueDays()), []);
  return late ? <span className={`expiry late ${className}`}>本版已过期 {late} 天，正在重写</span> : <span className={`expiry ${className}`}>本版有效期至 {site.expiry}，过期重写</span>;
}
