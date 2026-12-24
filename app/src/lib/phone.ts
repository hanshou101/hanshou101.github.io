// 手机号以打散的片段存放，只在点击时拼出来，源码与产物里都搜不到明文。
const parts = ["q1", "qq3", "1cjg"];
export const phone = () => parts.map((p) => String((parseInt(p, 36) - 13) / 7));
