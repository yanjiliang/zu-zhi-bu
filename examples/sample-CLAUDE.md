# CLAUDE.md - 在线书店系统

> 此文件由 `claude-project-init` 自动生成，基于产品需求文档分析结果。

## 项目概述

构建一个现代化的在线书店平台，支持用户浏览、搜索、购买图书，以及管理订单。面向图书消费者、书店管理员和出版商三类用户。

- **项目类型**: Full-Stack Web Application
- **复杂度**: Complex
- **目标用户**: 图书消费者、书店管理员、出版商

## 技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| 前端框架 | React 18 + TypeScript | 响应式 SPA，移动端适配 |
| 状态管理 | Zustand | 轻量级状态管理 |
| UI 组件库 | Ant Design | 企业级组件 |
| 后端框架 | Node.js + Fastify | 高性能 REST API |
| 全文搜索 | Elasticsearch | 图书全文搜索 |
| 数据库 | PostgreSQL | 主数据存储 |
| 缓存 | Redis | 会话、热数据缓存 |
| ORM | Prisma | 类型安全的数据库访问 |
| 认证 | OAuth 2.0 + JWT | 第三方登录 |
| 支付 | Stripe | 支付处理 |
| 部署 | Docker + Kubernetes | 容器化部署 |
| CDN | CloudFront | 静态资源加速 |

## 项目结构

```
bookstore/
├── apps/
│   ├── web/                  # React 前端应用
│   │   ├── src/
│   │   │   ├── components/   # UI 组件
│   │   │   ├── hooks/        # 自定义 Hooks
│   │   │   ├── pages/        # 页面路由
│   │   │   ├── stores/       # Zustand 状态
│   │   │   ├── services/     # API 调用层
│   │   │   └── utils/        # 工具函数
│   │   └── public/
│   └── api/                  # Fastify 后端服务
│       ├── src/
│       │   ├── routes/       # API 路由
│       │   ├── services/     # 业务逻辑
│       │   ├── models/       # 数据模型
│       │   ├── middleware/   # 中间件
│       │   └── utils/        # 工具函数
│       └── prisma/           # Prisma schema
├── packages/
│   ├── shared/               # 共享类型和工具
│   └── ui/                   # 共享 UI 组件
├── docker-compose.yml
└── turbo.json                # Turborepo 配置
```

## 开发规范

### 代码风格

- 使用 TypeScript strict 模式
- 遵循 ESLint + Prettier 配置
- 组件使用函数式组件 + Hooks
- API 路由使用 RESTful 命名规范
- 提交信息遵循 Conventional Commits

### 命名规范

- 组件文件: PascalCase (`BookCard.tsx`)
- 工具函数: camelCase (`formatPrice.ts`)
- 常量: UPPER_SNAKE_CASE (`MAX_CART_ITEMS`)
- 数据库表: snake_case (`book_categories`)
- API 路由: kebab-case (`/api/v1/book-reviews`)

### Git 工作流

- 主分支: `main` (受保护)
- 开发分支: `develop`
- 功能分支: `feature/xxx`
- 修复分支: `fix/xxx`
- PR 需至少 1 人 Review

## 核心功能模块

### 1. 用户系统

- 注册/登录（支持 OAuth）
- 用户资料管理
- 收货地址管理

### 2. 图书管理

- 图书目录浏览（分类、标签）
- 全文搜索（Elasticsearch）
- 图书详情页（描述、评价、推荐）
- 管理员图书 CRUD

### 3. 购物流程

- 购物车管理
- 订单创建和支付（Stripe）
- 订单状态追踪
- 退款处理

### 4. 推荐系统

- 基于浏览历史的个性化推荐
- 热门书单
- 同类图书推荐

## MCP Servers 配置

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "./"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "<your-token>"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost:5432/bookstore"
      }
    }
  }
}
```

## 推荐 Skills

- **commit**: 自动生成符合 Conventional Commits 规范的提交信息
- **review-pr**: 自动审查 PR 代码质量和潜在问题
- **simplify**: 审查代码复杂度并提出简化建议

## 非功能需求

- **性能**: 首页加载 < 2s，搜索响应 < 500ms
- **可用性**: 99.9% SLA
- **安全**: 支付数据 PCI DSS 合规
- **国际化**: 支持中英文

## 环境变量

```bash
# 应用配置
NODE_ENV=development
PORT=3000
API_URL=http://localhost:4000

# 数据库
DATABASE_URL=postgresql://user:pass@localhost:5432/bookstore
REDIS_URL=redis://localhost:6379

# 搜索
ELASTICSEARCH_URL=http://localhost:9200

# 认证
JWT_SECRET=your-jwt-secret
OAUTH_CLIENT_ID=your-oauth-client-id
OAUTH_CLIENT_SECRET=your-oauth-client-secret

# 支付
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-webhook-secret

# CDN / 存储
S3_BUCKET=bookstore-assets
CDN_URL=https://cdn.example.com

# Claude API
ANTHROPIC_API_KEY=your-anthropic-api-key
```
