# GitHub Space

一个仿 **GitHub Codespaces** 的在线代码编辑器 Demo，使用 **Vite + React 18 + TypeScript** 构建，界面复刻 GitHub 官方风格。

## 功能

- **仓库列表页**（`/`）：GitHub 风格仓库卡片，支持按名称/描述/所有者搜索过滤
- **在线代码编辑工作区**（`/repo/:repoId`）：
  - 文件树浏览（目录展开/折叠，与 GitHub 一致的排序：目录在前）
  - 多标签页编辑（打开/关闭/切换，未保存内容有圆点标记）
  - CodeMirror 6 编辑器，按扩展名自动启用语法高亮（JS/TS/JSX/HTML/CSS/JSON/Markdown/Python/C/C++）
  - 路径面包屑 + 状态栏（分支、文件数、光标行列、保存状态）
  - `Ctrl+S` 或「保存」按钮保存修改
  - 新建文件（在侧边栏内联输入）
  - 分支选择、Star/Fork 按钮（本地状态）

## 快速开始

```bash
npm install
npm run dev       # 开发模式（默认 http://localhost:5173）
npm run build     # 类型检查 + 生产构建
npm run test      # 单元测试（Vitest）
npm run lint      # 静态检查（Oxlint）
```

## 架构

```
src/
├── types/                # Repository、FileNode、OpenFile 等类型
├── data/mockRepos.ts     # 内置 4 个示例仓库（文件树 + 文件内容）
├── services/
│   ├── workspace.ts      # WorkspaceService 接口（预留的 API 抽象层）
│   ├── mockService.ts    # Mock 实现：localStorage 持久化，刷新不丢数据
│   ├── githubService.ts  # 预留的 GitHub API 实现骨架（标注 TODO）
│   └── index.ts          # getWorkspaceService() 工厂
├── utils/language.ts     # 文件扩展名 → CodeMirror 语言映射
├── hooks/                # 工作区状态管理（WorkspaceContext）
└── components/
    ├── Header.tsx        # GitHub 风格顶栏（含搜索）
    ├── RepoListPage.tsx  # 仓库列表页
    └── workspace/        # 工作区：RepoHeader / FileTree / EditorTabs /
                          #         CodeEditor / Breadcrumb / StatusBar
```

## 数据与「预留 API 接口层」

所有数据访问都通过 `WorkspaceService` 接口（`listRepositories` / `getFileTree` / `readFile` / `writeFile` / `createFile`），默认使用 `MockWorkspaceService`：

- 内置示例数据 + **localStorage 持久化**——编辑保存后刷新页面内容依然保留
- 切换到真实 GitHub API：设置环境变量 `VITE_USE_GITHUB_API=true` 后重新构建即可（`githubService.ts` 已提供同名骨架，需补全实现并配置 `GITHUB_TOKEN`）

## 技术栈

| 领域 | 选型 |
| --- | --- |
| 脚手架 / 构建 | Vite 8 + TypeScript |
| UI | React 18 + React Router 7 |
| 代码编辑器 | CodeMirror 6（@uiw/react-codemirror + 语言包） |
| 样式 | 纯 CSS，GitHub 官方调色板变量 |
| 测试 | Vitest + Testing Library + happy-dom |
