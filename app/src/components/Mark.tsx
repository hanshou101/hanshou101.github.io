import glyphs from "../assets/heroGlyphs.json";

type Line = keyof typeof glyphs;
/** 刻好的字：内联路径，不等字体 */
export const Carved = ({ line, className }: { line: Line; className?: string }) => (
  <svg className={className} viewBox={`0 0 ${glyphs[line].w} 1000`} fill="currentColor" aria-hidden="true"><path d={glyphs[line].d} /></svg>
);
/** 个人符号：一个「山」字，三根柱子，顶上一盏灯 */
export const Mark = () => (
  <svg className="mark" viewBox="0 0 64 60" aria-hidden="true">
    <path d="M7 56V34l9-6v18h10V21l6-8 6 8v25h10V28l9 6v22z" fill="currentColor" /><circle cx="32" cy="6" r="5" fill="#FFD27A" />
  </svg>
);
