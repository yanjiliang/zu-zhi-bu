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

import {
  CLIOptions,
  TechStackCategory,
  TechStackOption,
  MCPServer,
  Skill,
  UserSelections,
} from './types';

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
export async function initProject(options: CLIOptions): Promise<string> {
  // 动态导入实现模块
  const { DocumentParser } = await import('./core/document-parser-impl');
  const { ArchitectureAnalyzer } = await import('./core/architecture-analyzer-impl');
  const { MCPMatcher } = await import('./matchers/mcp-matcher-impl');
  const { SkillsMatcher } = await import('./matchers/skills-matcher-impl');
  const { ClaudeMdGenerator } = await import('./generators/claude-md-generator-impl');

  // 1. 解析文档
  const parser = new DocumentParser();
  const doc = await parser.parse(options.input);

  // 2. AI 分析
  const analyzer = new ArchitectureAnalyzer();
  const analysis = await analyzer.analyze(doc);

  // 3. 自动选择推荐方案
  const architecture = analysis.architectureOptions.find(o => o.recommended)
    || analysis.architectureOptions[0];

  const techStack = {} as Record<TechStackCategory, TechStackOption>;
  const categories = Object.values(TechStackCategory);
  for (const category of categories) {
    const opts = analysis.recommendedStack[category];
    if (opts && opts.length > 0) {
      techStack[category] = opts.find(o => o.recommended) || opts[0];
    }
  }

  // 4. 匹配 MCP & Skills
  const partialSelections: Partial<UserSelections> = {
    architecture,
    techStack,
  };

  let mcpServers: MCPServer[] = [];
  if (options.mcp) {
    const mcpMatcher = new MCPMatcher();
    await mcpMatcher.loadRegistry();
    mcpServers = await mcpMatcher.match(analysis, partialSelections);
  }

  let skills: Skill[] = [];
  if (options.skills) {
    const skillsMatcher = new SkillsMatcher();
    await skillsMatcher.loadRegistry();
    skills = await skillsMatcher.match(analysis, partialSelections);
  }

  // 5. 生成 CLAUDE.md
  const generator = new ClaudeMdGenerator();
  const content = await generator.generate({
    analysis,
    selections: {
      architecture,
      techStack,
      mcpServers,
      skills,
      customConfig: {},
    },
    outputPath: options.output,
    includeMcpConfig: options.mcp,
    includeSkillsConfig: options.skills,
  });

  // 6. 写入文件
  const fs = await import('fs/promises');
  const path = await import('path');
  const resolvedPath = path.resolve(options.output);
  await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
  await fs.writeFile(resolvedPath, content, 'utf-8');

  return resolvedPath;
}
