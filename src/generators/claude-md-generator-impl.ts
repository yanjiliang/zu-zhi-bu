import * as fs from 'fs/promises';
import * as path from 'path';
import {
  ClaudeMdConfig,
  ClaudeMdSection,
  Feature,
  MCPServer,
  Skill,
  TechStackCategory,
  TechStackOption,
  ProjectType,
} from '../types';
import { IClaudeMdGenerator } from './claude-md-generator';

/**
 * CLAUDE.md 生成器实现
 * 根据项目分析结果和用户选择生成结构完整的 CLAUDE.md 文件
 */
export class ClaudeMdGenerator implements IClaudeMdGenerator {
  /**
   * 生成 CLAUDE.md 文件内容，可选写入文件
   */
  async generate(config: ClaudeMdConfig): Promise<string> {
    const sections = await this.buildSections(config);
    const content = this.assembleSections(sections);

    if (config.outputPath) {
      await this.writeToFile(content, config.outputPath);
    }

    return content;
  }

  /**
   * 构建各个章节
   */
  async buildSections(config: ClaudeMdConfig): Promise<ClaudeMdSection[]> {
    const sections: ClaudeMdSection[] = [];
    const { analysis, selections } = config;

    // 1. 项目概述
    sections.push({
      title: '项目概述',
      content: this.buildProjectOverview(analysis.projectName, analysis.description, analysis.projectType),
      order: 10,
    });

    // 2. 技术架构
    sections.push({
      title: '技术架构',
      content: this.buildArchitectureSection(selections.architecture.name, selections.architecture.description),
      order: 20,
    });

    // 3. 技术栈
    sections.push({
      title: '技术栈',
      content: this.buildTechStackSection(selections.techStack),
      order: 30,
    });

    // 4. 功能需求
    sections.push({
      title: '功能需求',
      content: this.buildFeaturesSection(analysis.features),
      order: 40,
    });

    // 5. 开发环境配置
    sections.push({
      title: '开发环境配置',
      content: this.buildDevEnvironmentSection(selections.techStack, analysis.projectType),
      order: 50,
    });

    // 6. MCP 服务器配置
    if (config.includeMcpConfig && selections.mcpServers.length > 0) {
      sections.push({
        title: 'MCP 服务器配置',
        content: this.buildMcpSection(selections.mcpServers),
        order: 60,
      });
    }

    // 7. 推荐 Skills
    if (config.includeSkillsConfig && selections.skills.length > 0) {
      sections.push({
        title: '推荐 Skills',
        content: this.buildSkillsSection(selections.skills),
        order: 70,
      });
    }

    // 8. 代码规范和约定
    sections.push({
      title: '代码规范和约定',
      content: this.buildCodingConventions(selections.techStack, analysis.projectType),
      order: 80,
    });

    // 9. 常用命令速查
    sections.push({
      title: '常用命令',
      content: this.buildCommandsSection(selections.techStack, analysis.projectType),
      order: 90,
    });

    // 10. 注意事项
    sections.push({
      title: '注意事项',
      content: this.buildNotesSection(analysis.technicalRequirements),
      order: 100,
    });

    // 11. 自定义指令
    if (config.customInstructions && config.customInstructions.length > 0) {
      sections.push({
        title: '自定义指令',
        content: config.customInstructions.map((i) => `- ${i}`).join('\n'),
        order: 110,
      });
    }

    return sections.sort((a, b) => a.order - b.order);
  }

  /**
   * 将章节组装为最终的 Markdown 内容
   */
  assembleSections(sections: ClaudeMdSection[]): string {
    const parts: string[] = [];

    for (const section of sections) {
      parts.push(`## ${section.title}\n`);
      parts.push(section.content);
      parts.push(''); // blank line between sections
    }

    return parts.join('\n').trim() + '\n';
  }

  /**
   * 写入 CLAUDE.md 到指定路径
   */
  async writeToFile(content: string, outputPath: string): Promise<void> {
    const resolvedPath = path.resolve(outputPath);
    const cwd = process.cwd();
    if (!resolvedPath.startsWith(cwd + path.sep) && resolvedPath !== cwd) {
      throw new Error(`输出路径 "${resolvedPath}" 不在当前工作目录 "${cwd}" 内，拒绝写入`);
    }
    const dir = path.dirname(resolvedPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(resolvedPath, content, 'utf-8');
  }

  // ============================================================
  // 各章节构建方法
  // ============================================================

  private buildProjectOverview(name: string, description: string, projectType: ProjectType): string {
    const typeLabel = this.getProjectTypeLabel(projectType);
    return [
      `**项目名称**: ${name}`,
      `**项目类型**: ${typeLabel}`,
      '',
      description,
    ].join('\n');
  }

  private buildArchitectureSection(archName: string, archDescription: string): string {
    return [
      `**架构方案**: ${archName}`,
      '',
      archDescription,
    ].join('\n');
  }

  private buildTechStackSection(techStack: Partial<Record<TechStackCategory, TechStackOption>>): string {
    const lines: string[] = [];
    const categoryLabels: Record<TechStackCategory, string> = {
      [TechStackCategory.Frontend]: '前端',
      [TechStackCategory.Backend]: '后端',
      [TechStackCategory.Database]: '数据库',
      [TechStackCategory.Deployment]: '部署',
      [TechStackCategory.Testing]: '测试',
    };

    for (const category of Object.values(TechStackCategory)) {
      const option = techStack[category];
      if (option) {
        lines.push(`- **${categoryLabels[category]}**: ${option.name} — ${option.description}`);
      }
    }

    return lines.join('\n');
  }

  private buildFeaturesSection(features: Feature[]): string {
    const grouped: Record<string, typeof features> = { high: [], medium: [], low: [] };
    for (const f of features) {
      (grouped[f.priority] ?? grouped['medium']).push(f);
    }

    const lines: string[] = [];
    const priorityLabels: Record<string, string> = { high: '高优先级', medium: '中优先级', low: '低优先级' };

    for (const [priority, label] of Object.entries(priorityLabels)) {
      const items = grouped[priority];
      if (items && items.length > 0) {
        lines.push(`### ${label}`);
        for (const f of items) {
          lines.push(`- **${f.name}**: ${f.description}`);
        }
        lines.push('');
      }
    }

    return lines.join('\n').trim();
  }

  private buildDevEnvironmentSection(
    techStack: Partial<Record<TechStackCategory, TechStackOption>>,
    projectType: ProjectType,
  ): string {
    const lines: string[] = [];
    const frontend = techStack[TechStackCategory.Frontend];
    const backend = techStack[TechStackCategory.Backend];

    // 推断包管理器和运行时
    const isNode = frontend || backend?.name.toLowerCase().match(/express|nest|fastify|koa|next/);
    const isPython = backend?.name.toLowerCase().match(/django|flask|fastapi/);

    if (isNode) {
      lines.push('```bash');
      lines.push('# 安装依赖');
      lines.push('npm install');
      lines.push('');
      lines.push('# 启动开发服务器');
      lines.push('npm run dev');
      lines.push('```');
    }

    if (isPython) {
      lines.push('```bash');
      lines.push('# 创建虚拟环境');
      lines.push('python -m venv venv');
      lines.push('source venv/bin/activate');
      lines.push('');
      lines.push('# 安装依赖');
      lines.push('pip install -r requirements.txt');
      lines.push('```');
    }

    // 项目结构提示
    lines.push('');
    lines.push('### 项目结构');
    lines.push('');
    lines.push(this.getProjectStructureHint(projectType, techStack));

    return lines.join('\n');
  }

  private buildMcpSection(mcpServers: MCPServer[]): string {
    const lines: string[] = [];

    lines.push('以下 MCP 服务器已配置，可在 Claude 中直接使用：');
    lines.push('');

    // 生成 JSON 配置片段
    const configObj: Record<string, unknown> = {};
    for (const server of mcpServers) {
      configObj[server.name] = server.configTemplate;
    }

    lines.push('```json');
    lines.push(JSON.stringify({ mcpServers: configObj }, null, 2));
    lines.push('```');

    lines.push('');
    lines.push('### 各服务器说明');
    lines.push('');
    for (const server of mcpServers) {
      lines.push(`- **${server.name}**: ${server.description}`);
    }

    return lines.join('\n');
  }

  private buildSkillsSection(skills: Skill[]): string {
    const lines: string[] = [];

    lines.push('以下 Skills 可用于增强 Claude 的能力：');
    lines.push('');

    for (const skill of skills) {
      const invocation = skill.invocation ? ` (调用: \`${skill.invocation}\`)` : '';
      const repo = skill.repository ? ` — [仓库](${skill.repository})` : '';
      lines.push(`- **${skill.name}**${invocation}: ${skill.description}${repo}`);
    }

    return lines.join('\n');
  }

  private buildCodingConventions(
    techStack: Partial<Record<TechStackCategory, TechStackOption>>,
    projectType: ProjectType,
  ): string {
    const lines: string[] = [];
    const frontend = techStack[TechStackCategory.Frontend];
    const backend = techStack[TechStackCategory.Backend];

    lines.push('- 使用一致的代码风格，推荐配置 ESLint/Prettier 或相应的 linter');
    lines.push('- 函数和变量使用有意义的命名');
    lines.push('- 添加必要的错误处理');
    lines.push('- 编写单元测试覆盖核心逻辑');

    if (frontend?.name.toLowerCase().includes('react')) {
      lines.push('- React 组件使用函数式组件和 Hooks');
      lines.push('- 组件文件名使用 PascalCase');
    }

    if (frontend?.name.toLowerCase().includes('vue')) {
      lines.push('- Vue 组件使用 Composition API');
      lines.push('- 使用 `<script setup>` 语法糖');
    }

    if (backend?.name.toLowerCase().match(/express|nest|fastify/)) {
      lines.push('- API 路由遵循 RESTful 规范');
      lines.push('- 使用中间件处理认证和错误');
    }

    if (projectType === ProjectType.Library) {
      lines.push('- 导出的 API 保持向后兼容');
      lines.push('- 每个公开方法/函数编写 JSDoc/docstring');
    }

    return lines.join('\n');
  }

  private buildCommandsSection(
    techStack: Partial<Record<TechStackCategory, TechStackOption>>,
    projectType: ProjectType,
  ): string {
    const lines: string[] = [];
    const testing = techStack[TechStackCategory.Testing];
    const backend = techStack[TechStackCategory.Backend];
    const isPython = backend?.name.toLowerCase().match(/django|flask|fastapi/);

    lines.push('```bash');

    if (isPython) {
      lines.push('# 运行项目');
      lines.push('python main.py');
      lines.push('');
      if (testing) {
        lines.push('# 运行测试');
        lines.push('pytest');
      }
    } else {
      lines.push('# 开发模式');
      lines.push('npm run dev');
      lines.push('');
      lines.push('# 构建');
      lines.push('npm run build');
      lines.push('');
      if (testing) {
        lines.push('# 运行测试');
        lines.push('npm test');
      }
    }

    if (projectType === ProjectType.Library) {
      lines.push('');
      lines.push('# 发布');
      lines.push(isPython ? 'python -m build && twine upload dist/*' : 'npm publish');
    }

    lines.push('```');

    return lines.join('\n');
  }

  private buildNotesSection(technicalRequirements: string[]): string {
    const lines: string[] = [];

    if (technicalRequirements.length > 0) {
      lines.push('### 关键技术需求');
      for (const req of technicalRequirements) {
        lines.push(`- ${req}`);
      }
      lines.push('');
    }

    lines.push('### 安全注意事项');
    lines.push('- 不要将 API 密钥或敏感信息硬编码到代码中');
    lines.push('- 使用环境变量管理配置');
    lines.push('- 注意输入验证，防止注入攻击');

    return lines.join('\n');
  }

  // ============================================================
  // 辅助方法
  // ============================================================

  private getProjectTypeLabel(projectType: ProjectType): string {
    const labels: Record<ProjectType, string> = {
      [ProjectType.Web]: 'Web 应用',
      [ProjectType.Mobile]: '移动应用',
      [ProjectType.CLI]: '命令行工具',
      [ProjectType.API]: 'API 服务',
      [ProjectType.Library]: '库/SDK',
      [ProjectType.FullStack]: '全栈应用',
      [ProjectType.Other]: '其他',
    };
    return labels[projectType] ?? projectType;
  }

  private getProjectStructureHint(
    projectType: ProjectType,
    techStack: Partial<Record<TechStackCategory, TechStackOption>>,
  ): string {
    const frontend = techStack[TechStackCategory.Frontend];

    if (projectType === ProjectType.FullStack) {
      return [
        '```',
        '├── src/',
        '│   ├── client/          # 前端代码',
        '│   ├── server/          # 后端代码',
        '│   └── shared/          # 共享类型和工具',
        '├── tests/',
        '├── public/',
        '└── package.json',
        '```',
      ].join('\n');
    }

    if (projectType === ProjectType.API) {
      return [
        '```',
        '├── src/',
        '│   ├── routes/          # API 路由',
        '│   ├── controllers/     # 业务逻辑',
        '│   ├── models/          # 数据模型',
        '│   ├── middleware/      # 中间件',
        '│   └── utils/           # 工具函数',
        '├── tests/',
        '└── package.json',
        '```',
      ].join('\n');
    }

    if (projectType === ProjectType.Web && frontend) {
      return [
        '```',
        '├── src/',
        '│   ├── components/      # UI 组件',
        '│   ├── pages/           # 页面',
        '│   ├── hooks/           # 自定义 Hooks',
        '│   ├── utils/           # 工具函数',
        '│   └── styles/          # 样式文件',
        '├── public/',
        '├── tests/',
        '└── package.json',
        '```',
      ].join('\n');
    }

    if (projectType === ProjectType.CLI) {
      return [
        '```',
        '├── src/',
        '│   ├── commands/        # 命令定义',
        '│   ├── utils/           # 工具函数',
        '│   └── index.ts         # 入口',
        '├── bin/',
        '├── tests/',
        '└── package.json',
        '```',
      ].join('\n');
    }

    if (projectType === ProjectType.Library) {
      return [
        '```',
        '├── src/',
        '│   ├── index.ts         # 公开 API',
        '│   └── ...              # 内部实现',
        '├── tests/',
        '├── examples/',
        '└── package.json',
        '```',
      ].join('\n');
    }

    return [
      '```',
      '├── src/',
      '├── tests/',
      '└── package.json',
      '```',
    ].join('\n');
  }
}
