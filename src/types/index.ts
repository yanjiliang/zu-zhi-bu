// ============================================================
// claude-project-init - Core Type Definitions
// ============================================================

/**
 * 项目类型枚举
 */
export enum ProjectType {
  Web = 'web',
  Mobile = 'mobile',
  CLI = 'cli',
  API = 'api',
  Library = 'library',
  FullStack = 'fullstack',
  Other = 'other',
}

/**
 * 文档来源格式
 */
export enum DocumentFormat {
  Markdown = 'markdown',
  PDF = 'pdf',
  HTML = 'html',
  PlainText = 'plaintext',
}

/**
 * 复杂度等级
 */
export enum ComplexityLevel {
  Simple = 'simple',
  Medium = 'medium',
  Complex = 'complex',
  Enterprise = 'enterprise',
}

// ============================================================
// 文档解析相关
// ============================================================

/**
 * 解析后的产品文档
 */
export interface ProductDocument {
  /** 文档标题 */
  title: string;
  /** 原始内容 */
  rawContent: string;
  /** 文档来源格式 */
  format: DocumentFormat;
  /** 提取的章节 */
  sections: DocumentSection[];
  /** 文档元数据 */
  metadata: Record<string, string>;
}

/**
 * 文档章节
 */
export interface DocumentSection {
  /** 章节标题 */
  heading: string;
  /** 章节层级 (h1=1, h2=2, ...) */
  level: number;
  /** 章节内容 */
  content: string;
}

// ============================================================
// AI 分析相关
// ============================================================

/**
 * AI 分析结果
 */
export interface ProjectAnalysis {
  /** 项目名称 */
  projectName: string;
  /** 项目描述 */
  description: string;
  /** 项目类型 */
  projectType: ProjectType;
  /** 功能列表 */
  features: Feature[];
  /** 复杂度评估 */
  complexity: ComplexityLevel;
  /** 推荐的架构方案列表 */
  architectureOptions: ArchitectureOption[];
  /** 推荐的技术栈 */
  recommendedStack: TechStackRecommendation;
  /** 关键技术需求 */
  technicalRequirements: string[];
}

/**
 * 功能描述
 */
export interface Feature {
  /** 功能名称 */
  name: string;
  /** 功能描述 */
  description: string;
  /** 优先级 */
  priority: 'high' | 'medium' | 'low';
}

/**
 * 架构方案选项
 */
export interface ArchitectureOption {
  /** 架构名称 (e.g., "Monolithic", "Microservices", "Serverless") */
  name: string;
  /** 架构描述 */
  description: string;
  /** 优点 */
  pros: string[];
  /** 缺点 */
  cons: string[];
  /** 是否为推荐方案 */
  recommended: boolean;
  /** 适用场景 */
  bestFor: string;
}

// ============================================================
// 技术栈相关
// ============================================================

/**
 * 技术栈类别
 */
export enum TechStackCategory {
  Frontend = 'frontend',
  Backend = 'backend',
  Database = 'database',
  Deployment = 'deployment',
  Testing = 'testing',
}

/**
 * 单个技术选项
 */
export interface TechStackOption {
  /** 技术名称 (e.g., "React", "Express", "PostgreSQL") */
  name: string;
  /** 技术类别 */
  category: TechStackCategory;
  /** 描述 */
  description: string;
  /** 优点 */
  pros: string[];
  /** 缺点 */
  cons: string[];
  /** 是否推荐 */
  recommended: boolean;
  /** 相关 MCP 服务器 IDs */
  relatedMcpServers?: string[];
}

/**
 * 技术栈推荐（按类别分组）
 */
export interface TechStackRecommendation {
  [TechStackCategory.Frontend]?: TechStackOption[];
  [TechStackCategory.Backend]?: TechStackOption[];
  [TechStackCategory.Database]?: TechStackOption[];
  [TechStackCategory.Deployment]?: TechStackOption[];
  [TechStackCategory.Testing]?: TechStackOption[];
}

// ============================================================
// 用户选择
// ============================================================

/**
 * 用户选择结果
 */
export interface UserSelections {
  /** 选定的架构方案 */
  architecture: ArchitectureOption;
  /** 选定的技术栈（每个类别一个） */
  techStack: Partial<Record<TechStackCategory, TechStackOption>>;
  /** 选定的 MCP 服务器 */
  mcpServers: MCPServer[];
  /** 选定的 Skills */
  skills: Skill[];
  /** 用户自定义的额外配置 */
  customConfig: Record<string, string>;
}

// ============================================================
// MCP / Skills 相关
// ============================================================

/**
 * MCP 服务器定义
 * 与 data/mcp-registry.json 中的条目对应
 */
export interface MCPServer {
  /** 服务器名称（唯一标识） */
  name: string;
  /** npm 包名（stdio 模式时） */
  package?: string | null;
  /** 远程 URL（HTTP 模式时） */
  url?: string;
  /** 传输方式 */
  transport?: MCPTransport;
  /** 描述 */
  description: string;
  /** 分类标签 */
  tags: string[];
  /** 使用场景 */
  useCases?: string[];
  /** MCP 配置模板 */
  configTemplate: MCPServerConfigTemplate;
  /** 适用的项目类型 */
  projectTypes?: string[];
}

/**
 * MCP 传输方式
 */
export type MCPTransport = 'stdio' | 'http' | 'sse';

/**
 * MCP 服务器配置模板
 * 支持 stdio 和 HTTP 两种模式
 */
export interface MCPServerConfigTemplate {
  /** 传输类型（HTTP 模式时使用） */
  type?: 'http' | 'sse';
  /** 远程 URL（HTTP 模式时使用） */
  url?: string;
  /** 启动命令（stdio 模式时使用） */
  command?: string;
  /** 命令参数（stdio 模式时使用） */
  args?: string[];
  /** 环境变量（支持 ${VAR} 占位符） */
  env?: Record<string, string>;
}

/**
 * Skill 定义
 * 与 data/skills-registry.json 中的条目对应
 */
export interface Skill {
  /** Skill 名称（唯一标识） */
  name: string;
  /** 描述（Claude 用此判断何时使用） */
  description: string;
  /** 触发关键词（用于匹配项目需求） */
  triggerKeywords: string[];
  /** 来源：bundled（内置）| anthropic-official（官方仓库）| community */
  source: 'bundled' | 'anthropic-official' | 'community';
  /** Skill 类别 */
  category: string;
  /** 调用命令（内置 Skill 时，如 "/simplify"） */
  invocation?: string;
  /** GitHub 仓库路径（官方/社区 Skill 时） */
  repository?: string;
  /** 许可证类型 */
  license?: string;
}

// ============================================================
// CLAUDE.md 生成相关
// ============================================================

/**
 * CLAUDE.md 生成配置
 */
export interface ClaudeMdConfig {
  /** 项目分析结果 */
  analysis: ProjectAnalysis;
  /** 用户选择 */
  selections: UserSelections;
  /** 输出路径 */
  outputPath: string;
  /** 是否包含 MCP 配置 */
  includeMcpConfig: boolean;
  /** 是否包含 Skills 配置 */
  includeSkillsConfig: boolean;
  /** 额外的自定义指令 */
  customInstructions?: string[];
}

/**
 * CLAUDE.md 中的章节
 */
export interface ClaudeMdSection {
  /** 章节标题 */
  title: string;
  /** 章节内容 */
  content: string;
  /** 排序权重 */
  order: number;
}

// ============================================================
// CLI 相关
// ============================================================

/**
 * CLI 选项
 */
export interface CLIOptions {
  /** 输入文档路径 */
  input: string;
  /** 输出目录 */
  output: string;
  /** 是否跳过交互确认 */
  yes: boolean;
  /** 是否启用详细输出 */
  verbose: boolean;
  /** 是否匹配 MCP servers */
  mcp: boolean;
  /** 是否匹配 Skills */
  skills: boolean;
}
