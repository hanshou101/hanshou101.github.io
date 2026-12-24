import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";

const root = document.getElementById("root")!;
const app = <StrictMode><App /></StrictMode>;
// 预渲染过的页面直接接管；开发时从空白创建
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
