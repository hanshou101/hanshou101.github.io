/** 实拍图：WebP 优先，JPG 兜底。full 用来给缩略图指定兜底原图 */
export const Shot = ({ name, full, alt, w, h }: { name: string; full?: string; alt: string; w: number; h: number }) => (
  <picture><source srcSet={`/shots/${name}.webp`} type="image/webp" /><img src={`/shots/${full ?? name}.jpg`} alt={alt} width={w} height={h} loading="lazy" decoding="async" /></picture>
);
