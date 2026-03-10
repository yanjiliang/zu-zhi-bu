/**
 * claude-project-init
 *
 * AI-powered project initializer that reads product documents
 * and generates optimized CLAUDE.md configuration files.
 *
 * 主要流程:
 * 1. 解析产品文档 (Markdown/PDF/HTML)
 * 2. 使用 Claude API 分析项目需求
 * 3. 推荐架构方案和技术栈
 * 4. 匹配适合的 MCP 服务器和 Skills
 * 5. 生成 CLAUDE.md 文件
 */
export * from './types';
export type { IDocumentParser } from './core/document-parser';
export type { IArchitectureAnalyzer } from './core/architecture-analyzer';
export type { ITechStackSelector } from './core/tech-stack-selector';
export type { IMCPMatcher } from './matchers/mcp-matcher';
export type { ISkillsMatcher } from './matchers/skills-matcher';
export type { IClaudeMdGenerator } from './generators/claude-md-generator';
import { CLIOptions } from './types';
/**
 * 编程式调用入口
 *
 * @example
 * ```typescript
 * import { initProject } from 'claude-project-init';
 *
 * const result = await initProject({
 *   input: './docs/prd.md',
 *   output: './CLAUDE.md',
 *   yes: true,
 *   verbose: false,
 *   mcp: true,
 *   skills: true,
 * });
 * ```
 */
export declare function initProject(options: CLIOptions): Promise<string>;
//# sourceMappingURL=index.d.ts.map