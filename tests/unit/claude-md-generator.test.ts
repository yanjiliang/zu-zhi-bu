import {
  ClaudeMdConfig,
  ClaudeMdSection,
  ProjectAnalysis,
  ProjectType,
  ComplexityLevel,
  TechStackCategory,
  TechStackOption,
  UserSelections,
  ArchitectureOption,
  MCPServer,
  Skill,
} from '../../src/types';
import { IClaudeMdGenerator } from '../../src/generators/claude-md-generator';

// ============================================================
// Mock ClaudeMdGenerator 实现
// ============================================================

class MockClaudeMdGenerator implements IClaudeMdGenerator {
  async generate(config: ClaudeMdConfig): Promise<string> {
    const sections = await this.buildSections(config);
    return this.assembleSections(sections);
  }

  async buildSections(config: ClaudeMdConfig): Promise<ClaudeMdSection[]> {
    const sections: ClaudeMdSection[] = [];
    const { analysis, selections } = config;

    // 项目概述
    sections.push({
      title: '项目概述',
      content: [
        `# CLAUDE.md - ${analysis.projectName}`,
        '',
        `> 此文件由 \`claude-project-init\` 自动生成。`,
        '',
        `## 项目概述`,
        '',
        analysis.description,
        '',
        `- **项目类型**: ${analysis.projectType}`,
        `- **复杂度**: ${analysis.complexity}`,
      ].join('\n'),
      order: 0,
    });

    // 技术栈
    const stackLines = ['## 技术栈', '', '| 类别 | 技术 | 说明 |', '|------|------|------|'];
    for (const [category, option] of Object.entries(selections.techStack)) {
      if (option) {
        stackLines.push(`| ${category} | ${option.name} | ${option.description} |`);
      }
    }
    sections.push({
      title: '技术栈',
      content: stackLines.join('\n'),
      order: 1,
    });

    // 核心功能
    if (analysis.features.length > 0) {
      const featureLines = ['## 核心功能模块', ''];
      for (const feature of analysis.features) {
        featureLines.push(`### ${feature.name}`);
        featureLines.push('');
        featureLines.push(feature.description);
        featureLines.push('');
      }
      sections.push({
        title: '核心功能模块',
        content: featureLines.join('\n'),
        order: 2,
      });
    }

    // 开发规范
    sections.push({
      title: '开发规范',
      content: [
        '## 开发规范',
        '',
        '### 代码风格',
        '',
        '- 使用 TypeScript strict 模式',
        '- 遵循 ESLint + Prettier 配置',
        '- 提交信息遵循 Conventional Commits',
      ].join('\n'),
      order: 3,
    });

    // MCP 配置
    if (config.includeMcpConfig && selections.mcpServers.length > 0) {
      const mcpConfig: Record<string, unknown> = {};
      for (const server of selections.mcpServers) {
        mcpConfig[server.name] = server.configTemplate;
      }
      sections.push({
        title: 'MCP Servers 配置',
        content: [
          '## MCP Servers 配置',
          '',
          '```json',
          JSON.stringify({ mcpServers: mcpConfig }, null, 2),
          '```',
        ].join('\n'),
        order: 4,
      });
    }

    // Skills 推荐
    if (config.includeSkillsConfig && selections.skills.length > 0) {
      const skillLines = ['## 推荐 Skills', ''];
      for (const skill of selections.skills) {
        skillLines.push(`- **${skill.name}**: ${skill.description}`);
      }
      sections.push({
        title: '推荐 Skills',
        content: skillLines.join('\n'),
        order: 5,
      });
    }

    // 自定义指令
    if (config.customInstructions && config.customInstructions.length > 0) {
      sections.push({
        title: '自定义指令',
        content: [
          '## 自定义指令',
          '',
          ...config.customInstructions.map((i) => `- ${i}`),
        ].join('\n'),
        order: 6,
      });
    }

    return sections.sort((a, b) => a.order - b.order);
  }

  assembleSections(sections: ClaudeMdSection[]): string {
    return sections.map((s) => s.content).join('\n\n') + '\n';
  }

  async writeToFile(content: string, outputPath: string): Promise<void> {
    const fs = await import('fs');
    fs.writeFileSync(outputPath, content, 'utf-8');
  }
}

// ============================================================
// 测试数据工厂
// ============================================================

function createMockArchitecture(): ArchitectureOption {
  return {
    name: 'Monolithic',
    description: 'Single deployable unit',
    pros: ['Simple deployment', 'Easy to develop'],
    cons: ['Scaling limitations'],
    recommended: true,
    bestFor: 'Small to medium projects',
  };
}

function createMockTechStack(): Record<TechStackCategory, TechStackOption> {
  const createOption = (
    name: string,
    category: TechStackCategory,
    desc: string
  ): TechStackOption => ({
    name,
    category,
    description: desc,
    pros: [],
    cons: [],
    recommended: true,
  });

  return {
    [TechStackCategory.Frontend]: createOption('React', TechStackCategory.Frontend, 'UI library'),
    [TechStackCategory.Backend]: createOption('Express', TechStackCategory.Backend, 'Web framework'),
    [TechStackCategory.Database]: createOption('PostgreSQL', TechStackCategory.Database, 'Relational DB'),
    [TechStackCategory.Deployment]: createOption('Docker', TechStackCategory.Deployment, 'Containerization'),
    [TechStackCategory.Testing]: createOption('Jest', TechStackCategory.Testing, 'Test framework'),
  };
}

function createMockMCPServers(): MCPServer[] {
  return [
    {
      name: 'filesystem',
      package: '@modelcontextprotocol/server-filesystem',
      description: 'Local file access',
      tags: ['files'],
      useCases: ['File management'],
      configTemplate: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', './'] },
      projectTypes: ['web'],
    },
    {
      name: 'github',
      package: '@modelcontextprotocol/server-github',
      description: 'GitHub integration',
      tags: ['git'],
      useCases: ['Version control'],
      configTemplate: {
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-github'],
        env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${GITHUB_TOKEN}' },
      },
      projectTypes: ['web'],
    },
  ];
}

function createMockSkills(): Skill[] {
  return [
    {
      name: 'commit',
      description: 'Auto-generate commit messages',
      triggerKeywords: ['git', 'commit'],
      source: 'bundled',
      category: 'git',
      invocation: '/commit',
    },
    {
      name: 'review-pr',
      description: 'Review pull requests',
      triggerKeywords: ['git', 'review', 'pr'],
      source: 'bundled',
      category: 'git',
      invocation: '/review-pr',
    },
  ];
}

function createMockConfig(
  overrides: Partial<ClaudeMdConfig> = {}
): ClaudeMdConfig {
  const analysis: ProjectAnalysis = {
    projectName: 'TaskFlow',
    description: 'A task management SaaS application',
    projectType: ProjectType.FullStack,
    features: [
      { name: '任务管理', description: 'CRUD operations for tasks', priority: 'high' },
      { name: '团队协作', description: 'Team collaboration features', priority: 'high' },
      { name: '数据报表', description: 'Analytics and reporting', priority: 'medium' },
    ],
    complexity: ComplexityLevel.Complex,
    architectureOptions: [createMockArchitecture()],
    recommendedStack: {},
    technicalRequirements: ['React', 'Node.js', 'PostgreSQL'],
  };

  const selections: UserSelections = {
    architecture: createMockArchitecture(),
    techStack: createMockTechStack(),
    mcpServers: createMockMCPServers(),
    skills: createMockSkills(),
    customConfig: {},
  };

  return {
    analysis,
    selections,
    outputPath: './CLAUDE.md',
    includeMcpConfig: true,
    includeSkillsConfig: true,
    ...overrides,
  };
}

// ============================================================
// Tests
// ============================================================

describe('ClaudeMdGenerator', () => {
  let generator: IClaudeMdGenerator;

  beforeEach(() => {
    generator = new MockClaudeMdGenerator();
  });

  describe('generate', () => {
    it('should generate non-empty content', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toBeTruthy();
      expect(content.length).toBeGreaterThan(100);
    });

    it('should include project name in output', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('TaskFlow');
    });
  });

  describe('required sections', () => {
    it('should include 项目概述 section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## 项目概述');
      expect(content).toContain(config.analysis.description);
    });

    it('should include 技术栈 section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## 技术栈');
      expect(content).toContain('React');
      expect(content).toContain('Express');
      expect(content).toContain('PostgreSQL');
    });

    it('should include 核心功能模块 section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## 核心功能模块');
      expect(content).toContain('任务管理');
      expect(content).toContain('团队协作');
    });

    it('should include 开发规范 section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## 开发规范');
    });

    it('should include MCP Servers 配置 section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## MCP Servers 配置');
    });

    it('should include 推荐 Skills section', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('## 推荐 Skills');
      expect(content).toContain('commit');
      expect(content).toContain('review-pr');
    });
  });

  describe('MCP config format', () => {
    it('should render MCP config as JSON code block', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('```json');
      expect(content).toContain('"mcpServers"');
      expect(content).toContain('```');
    });

    it('should include all selected MCP servers in config', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('"filesystem"');
      expect(content).toContain('"github"');
    });

    it('should include env vars in MCP config', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      expect(content).toContain('GITHUB_PERSONAL_ACCESS_TOKEN');
    });

    it('should omit MCP section when includeMcpConfig is false', async () => {
      const config = createMockConfig({ includeMcpConfig: false });
      const content = await generator.generate(config);

      expect(content).not.toContain('## MCP Servers 配置');
    });
  });

  describe('Skills config', () => {
    it('should omit Skills section when includeSkillsConfig is false', async () => {
      const config = createMockConfig({ includeSkillsConfig: false });
      const content = await generator.generate(config);

      expect(content).not.toContain('## 推荐 Skills');
    });

    it('should list all selected skills', async () => {
      const config = createMockConfig();
      const content = await generator.generate(config);

      for (const skill of config.selections.skills) {
        expect(content).toContain(skill.name);
        expect(content).toContain(skill.description);
      }
    });
  });

  describe('different project types', () => {
    it('should include project type in output for Web project', async () => {
      const config = createMockConfig();
      config.analysis.projectType = ProjectType.Web;
      const content = await generator.generate(config);

      expect(content).toContain(ProjectType.Web);
    });

    it('should include project type in output for API project', async () => {
      const config = createMockConfig();
      config.analysis.projectType = ProjectType.API;
      const content = await generator.generate(config);

      expect(content).toContain(ProjectType.API);
    });

    it('should include project type in output for CLI project', async () => {
      const config = createMockConfig();
      config.analysis.projectType = ProjectType.CLI;
      const content = await generator.generate(config);

      expect(content).toContain(ProjectType.CLI);
    });

    it('should reflect complexity level', async () => {
      const config = createMockConfig();
      config.analysis.complexity = ComplexityLevel.Enterprise;
      const content = await generator.generate(config);

      expect(content).toContain(ComplexityLevel.Enterprise);
    });
  });

  describe('buildSections', () => {
    it('should return sections in correct order', async () => {
      const config = createMockConfig();
      const sections = await generator.buildSections(config);

      for (let i = 1; i < sections.length; i++) {
        expect(sections[i].order).toBeGreaterThanOrEqual(sections[i - 1].order);
      }
    });

    it('should have unique section titles', async () => {
      const config = createMockConfig();
      const sections = await generator.buildSections(config);
      const titles = sections.map((s) => s.title);

      expect(new Set(titles).size).toBe(titles.length);
    });

    it('should include custom instructions section when provided', async () => {
      const config = createMockConfig({
        customInstructions: ['Always use strict mode', 'Prefer functional patterns'],
      });
      const sections = await generator.buildSections(config);
      const customSection = sections.find((s) => s.title === '自定义指令');

      expect(customSection).toBeDefined();
      expect(customSection!.content).toContain('Always use strict mode');
      expect(customSection!.content).toContain('Prefer functional patterns');
    });
  });

  describe('assembleSections', () => {
    it('should join sections with double newlines', () => {
      const sections: ClaudeMdSection[] = [
        { title: 'A', content: 'Content A', order: 0 },
        { title: 'B', content: 'Content B', order: 1 },
      ];

      const result = generator.assembleSections(sections);
      expect(result).toBe('Content A\n\nContent B\n');
    });

    it('should handle empty sections array', () => {
      const result = generator.assembleSections([]);
      expect(result).toBe('\n');
    });

    it('should handle single section', () => {
      const sections: ClaudeMdSection[] = [
        { title: 'Only', content: '# Hello', order: 0 },
      ];

      const result = generator.assembleSections(sections);
      expect(result).toBe('# Hello\n');
    });
  });

  describe('writeToFile', () => {
    const fs = require('fs');
    const path = require('path');
    const tmpFile = path.resolve(__dirname, '../../.tmp-test-claude.md');

    afterEach(() => {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    });

    it('should write content to file', async () => {
      const content = '# Test CLAUDE.md\n\nHello world\n';
      await generator.writeToFile(content, tmpFile);

      expect(fs.existsSync(tmpFile)).toBe(true);
      expect(fs.readFileSync(tmpFile, 'utf-8')).toBe(content);
    });
  });
});

// ============================================================
// 真实实现测试（ClaudeMdGenerator from claude-md-generator-impl.ts）
// ============================================================

import { ClaudeMdGenerator as RealClaudeMdGenerator } from '../../src/generators/claude-md-generator-impl';

describe('ClaudeMdGenerator (real implementation)', () => {
  let realGenerator: RealClaudeMdGenerator;

  beforeEach(() => {
    realGenerator = new RealClaudeMdGenerator();
  });

  describe('generate', () => {
    it('should generate complete CLAUDE.md content', async () => {
      const config = createMockConfig();
      // Don't write to file during test
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      expect(content).toBeTruthy();
      expect(content.length).toBeGreaterThan(200);
    });

    it('should include project overview with type label', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      expect(content).toContain('项目概述');
      expect(content).toContain('TaskFlow');
      // Real implementation uses Chinese labels
      expect(content).toContain('全栈应用');
    });
  });

  describe('buildSections', () => {
    it('should produce more sections than mock (includes dev environment, commands, notes)', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);

      // Real impl has: overview, architecture, tech stack, features, dev env, mcp, skills, conventions, commands, notes
      expect(sections.length).toBeGreaterThanOrEqual(8);
    });

    it('should include 技术架构 section', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);
      const titles = sections.map((s) => s.title);

      expect(titles).toContain('技术架构');
    });

    it('should include 开发环境配置 section', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);
      const titles = sections.map((s) => s.title);

      expect(titles).toContain('开发环境配置');
    });

    it('should include 代码规范和约定 section', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);
      const titles = sections.map((s) => s.title);

      expect(titles).toContain('代码规范和约定');
    });

    it('should include 常用命令 section', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);
      const titles = sections.map((s) => s.title);

      expect(titles).toContain('常用命令');
    });

    it('should include 注意事项 section with security notes', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);
      const notes = sections.find((s) => s.title === '注意事项');

      expect(notes).toBeDefined();
      expect(notes!.content).toContain('安全注意事项');
      expect(notes!.content).toContain('API 密钥');
    });

    it('should sort sections by order', async () => {
      const config = createMockConfig();
      const sections = await realGenerator.buildSections(config);

      for (let i = 1; i < sections.length; i++) {
        expect(sections[i].order).toBeGreaterThanOrEqual(sections[i - 1].order);
      }
    });
  });

  describe('assembleSections', () => {
    it('should prepend ## title to each section', () => {
      const sections: ClaudeMdSection[] = [
        { title: 'Test', content: 'Hello', order: 0 },
      ];

      const result = realGenerator.assembleSections(sections);
      expect(result).toContain('## Test');
      expect(result).toContain('Hello');
    });
  });

  describe('MCP section in real generator', () => {
    it('should generate valid JSON MCP config block', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/);
      expect(jsonMatch).toBeTruthy();

      const parsed = JSON.parse(jsonMatch![1]);
      expect(parsed).toHaveProperty('mcpServers');
      expect(parsed.mcpServers).toHaveProperty('filesystem');
    });

    it('should include server descriptions after JSON block', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      expect(content).toContain('各服务器说明');
      expect(content).toContain('**filesystem**');
    });
  });

  describe('Skills section in real generator', () => {
    it('should include invocation commands for bundled skills', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      expect(content).toContain('/commit');
    });
  });

  describe('coding conventions are project-type aware', () => {
    it('should include React-specific conventions for React projects', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      // Frontend is already React in mock config
      const content = await realGenerator.generate(config);

      expect(content).toContain('函数式组件');
      expect(content).toContain('PascalCase');
    });

    it('should include REST conventions for Express/Fastify backends', async () => {
      const config = createMockConfig();
      config.outputPath = '';
      const content = await realGenerator.generate(config);

      expect(content).toContain('RESTful');
    });
  });

  describe('writeToFile', () => {
    const fs = require('fs');
    const tmpDir = require('path').resolve(__dirname, '../../.tmp-real-gen');
    const tmpFile = require('path').join(tmpDir, 'CLAUDE.md');

    afterEach(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true });
      }
    });

    it('should create directories and write file', async () => {
      await realGenerator.writeToFile('# Test\n', tmpFile);

      expect(fs.existsSync(tmpFile)).toBe(true);
      expect(fs.readFileSync(tmpFile, 'utf-8')).toBe('# Test\n');
    });
  });
});
