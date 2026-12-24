// 公开联络。手机号不写明文，见 lib/phone.ts。
export const contact = {
  email: "yanchongwen101@163.com",
  github: { label: "hanshou101", url: "https://github.com/hanshou101" },
  /** 预留槽位：补一行就上屏，例如 { k: "公众号", v: "名称" } 或 { k: "X", v: "@id", url: "https://…" } */
  social: [] as { k: string; v: string; url?: string }[],
};
