# claude-project-init 架构设计

## 概述

claude-project-init 是一个 AI 驱动的项目初始化工具，通过阅读产品文档，自动分析项目需求，推荐技术方案，并生成优化的 CLAUDE.md 配置文件。

## 架构决策

### 1. 管道式架构 (Pipeline Architecture)

整个工具采用管道式数据流架构，每个阶段的输出是下一阶段的输入：

```
产品文档 → [解析] → [AI分析] → [技术栈选择] → [MCP/Skills匹配] → [CLAUDE.md生成]
```

**选择理由**：
- 每个阶段职责单一，便于独立测试
- 数据流方向明确，易于理解和调试
- 可以在任意阶段插入缓存或用户交互

### 2. 接口优先设计

所有核心模块先定义接口（Interface），实现类与接口分离。

**选择理由**：
- 便于单元测试（mock 实现）
- 支持多种实现策略（如不同的文档解析器）
- 符合依赖倒置原则

### 3. 注册表驱动的匹配系统

MCP 服务器和 Skills 的推荐基于 JSON 注册表文件，通过标签匹配算法进行推荐。

**选择理由**：
- 注册表数据可独立更新，无需修改代码
- 匹配逻辑可配置、可扩展
- 易于社区贡献

## 数据流

```
┌──────────────┐
│  Product Doc │  用户输入：Markdown / PDF / HTML 文档
│  (.md/.pdf)  │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Document    │  Stage 1: 文档解析
│  Parser      │  - 检测文件格式
│              │  - 提取标题、章节、内容
│              │  输出: ProductDocument
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Architecture │  Stage 2: AI 智能分析
│ Analyzer     │  - 调用 Claude API
│              │  - 识别项目类型、功能列表
│              │  - 评估复杂度
│              │  - 推荐架构方案和技术栈
│              │  输出: ProjectAnalysis
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Tech Stack  │  Stage 3: 技术栈选择
│  Selector    │  - 展示推荐选项（含优缺点）
│              │  - 交互式用户选择
│              │  输出: UserSelections (部分)
└──────┬───────┘
       │
       ├──────────────────┐
       ▼                  ▼
┌──────────────┐  ┌──────────────┐
│  MCP         │  │  Skills      │  Stage 4: 匹配引擎
│  Matcher     │  │  Matcher     │  - 加载注册表
│              │  │              │  - 标签匹配
│              │  │              │  - 用户确认选择
└──────┬───────┘  └──────┬───────┘
       │                  │
       └────────┬─────────┘
                │
                ▼
┌──────────────────┐
│  CLAUDE.md       │  Stage 5: 生成
│  Generator       │  - 组装各章节
│                  │  - 写入 MCP 配置
│                  │  - 写入 Skills 配置
│                  │  - 输出 CLAUDE.md
└──────────────────┘
```

## 模块说明

### `src/core/document-parser.ts`
- 支持 Markdown (marked)、PDF (pdf-parse)、HTML (cheerio) 三种格式
- 统一输出 `ProductDocument` 结构
- 自动检测文件格式

### `src/core/architecture-analyzer.ts`
- 核心 AI 模块，调用 Anthropic SDK
- 通过精心设计的 prompt 引导 Claude 分析产品文档
- 输出结构化的 `ProjectAnalysis`

### `src/core/tech-stack-selector.ts`
- 根据项目类型过滤适用的技术栈类别
- 使用 inquirer 实现交互式选择界面
- 每个选项附带优缺点说明

### `src/matchers/mcp-matcher.ts`
- 从 `data/mcp-registry.json` 加载 MCP 服务器数据
- 基于项目类型 + 技术栈标签进行匹配和排序
- 支持用户多选确认

### `src/matchers/skills-matcher.ts`
- 从 `data/skills-registry.json` 加载 Skills 数据
- 匹配逻辑类似 MCP Matcher
- 生成 Skill 配置模板

### `src/generators/claude-md-generator.ts`
- 将所有分析结果和用户选择组装为 CLAUDE.md
- 章节包括：项目概述、架构说明、技术栈、编码规范、MCP 配置、Skills 配置
- 支持自定义指令注入

### `bin/claude-project-init.ts`
- CLI 入口，基于 commander
- 支持参数和选项
- 串联所有模块完成端到端流程

## 技术选型说明

| 依赖 | 用途 | 选择理由 |
|------|------|----------|
| @anthropic-ai/sdk | Claude API 调用 | 官方 SDK，类型安全 |
| pdf-parse | PDF 解析 | 轻量、纯 JS |
| cheerio | HTML 解析 | 服务端 jQuery，轻量高效 |
| marked | Markdown 解析 | 标准合规、速度快 |
| inquirer | 交互式终端 UI | 社区标准、丰富的组件 |
| commander | CLI 参数解析 | 行业标准 |
| ora | 终端加载动画 | 提升用户体验 |
| chalk | 终端颜色输出 | 提升可读性 |
