import * as path from 'path';
import * as fs from 'fs';
import {
  ProductDocument,
  DocumentFormat,
  ProjectAnalysis,
  ProjectType,
  ComplexityLevel,
  TechStackCategory,
  TechStackOption,
  UserSelections,
  MCPServer,
  Skill,
  ClaudeMdConfig,
  ClaudeMdSection,
} from '../../src/types';
import { IDocumentParser, FORMAT_MAP } from '../../src/core/document-parser';
import { IMCPMatcher } from '../../src/matchers/mcp-matcher';
import { IClaudeMdGenerator } from '../../src/generators/claude-md-generator';

// ============================================================
// 集成测试：完整流程
// ============================================================

class TestDocumentParser implements IDocumentParser {
  async parse(filePath: string): Promise<ProductDocument> {
    const content = fs.readFileSync(filePath, 'utf-8');
    const sections = this.extractSections(content);
    const title = sections.length > 0 && sections[0].level === 1
      ? sections[0].heading
      : path.basename(filePath);

    return {
      title,
      rawContent: content,
      format: this.detectFormat(filePath),
      sections,
      metadata: { source: filePath },
    };
  }

  detectFormat(filePath: string): DocumentFormat {
    const ext = path.extname(filePath).toLowerCase();
    return FORMAT_MAP[ext] || DocumentFormat.PlainText;
  }

  isSupported(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    return ext in FORMAT_MAP;
  }

  private extractSections(content: string): { heading: string; level: number; content: string }[] {
    const sections: { heading: string; level: number; content: string }[] = [];
    const lines = content.split('\n');
    let current: { heading: string; level: number; content: string } | null = null;

    for (const line of lines) {
      const match = line.match(/^(#{1,6})\s+(.+)/);
      if (match) {
        if (current) sections.push(current);
        current = { heading: match[2].trim(), level: match[1].length, content: '' };
      } else if (current) {
        current.content += line + '\n';
      }
    }
    if (current) sections.push(current);
    return sections;
  }
}

function mockAnalyze(doc: ProductDocument): ProjectAnalysis {
  const content = doc.rawContent.toLowerCase();

  let projectType = ProjectType.Web;
  if (content.includes('api') && content.includes('web')) {
    projectType = ProjectType.FullStack;
  } else if (content.includes('api') && !content.includes('web')) {
    projectType = ProjectType.API;
  } else if (content.includes('cli') || content.includes('command line')) {
    projectType = ProjectType.CLI;
  }

  let complexity = ComplexityLevel.Medium;
  if (content.includes('microservice') || content.includes('kubernetes')) {
    complexity = ComplexityLevel.Complex;
  }

  return {
    projectName: doc.title.replace(/^#\s*/, ''),
    description: doc.sections[0]?.content?.substring(0, 200) || doc.title,
    projectType,
    features: doc.sections
      .filter((s) => s.level >= 3)
      .slice(0, 5)
      .map((s) => ({
        name: s.heading,
        description: s.content.trim().substring(0, 100),
        priority: 'high' as const,
      })),
    complexity,
    architectureOptions: [
      {
        name: 'Monorepo',
        description: 'Single repository with multiple packages',
        pros: ['Code sharing', 'Unified tooling'],
        cons: ['Build complexity'],
        recommended: true,
        bestFor: 'Full-stack applications',
      },
    ],
    recommendedStack: {},
    technicalRequirements: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
  };
}

class TestMCPMatcher implements IMCPMatcher {
  private servers: MCPServer[] = [
    {
      name: 'filesystem',
      package: '@modelcontextprotocol/server-filesystem',
      description: 'Local file access',
      tags: ['files'],
      useCases: ['File management'],
      configTemplate: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', './'] },
      projectTypes: ['web', 'api', 'fullstack', 'cli'],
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
      projectTypes: ['web', 'api', 'fullstack'],
    },
    {
      name: 'postgres',
      package: '@modelcontextprotocol/server-postgres',
      description: 'PostgreSQL database access',
      tags: ['database', 'sql'],
      useCases: ['Database management'],
      configTemplate: {
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-postgres'],
        env: { DATABASE_URL: '${DATABASE_URL}' },
      },
      projectTypes: ['api', 'fullstack'],
    },
  ];

  async loadRegistry(): Promise<void> {}

  async match(analysis: ProjectAnalysis): Promise<MCPServer[]> {
    return this.servers.filter((s) =>
      s.projectTypes?.includes(analysis.projectType)
    );
  }

  async promptSelection(recommended: MCPServer[]): Promise<MCPServer[]> {
    return recommended;
  }
}

class TestClaudeMdGenerator implements IClaudeMdGenerator {
  async generate(config: ClaudeMdConfig): Promise<string> {
    const sections = await this.buildSections(config);
    return this.assembleSections(sections);
  }

  async buildSections(config: ClaudeMdConfig): Promise<ClaudeMdSection[]> {
    const { analysis, selections } = config;
    const sections: ClaudeMdSection[] = [];

    sections.push({
      title: '项目概述',
      content: `# CLAUDE.md - ${analysis.projectName}\n\n## 项目概述\n\n${analysis.description}\n\n- **项目类型**: ${analysis.projectType}\n- **复杂度**: ${analysis.complexity}`,
      order: 0,
    });

    const techLines = ['## 技术栈', '', '| 类别 | 技术 |', '|------|------|'];
    for (const [cat, opt] of Object.entries(selections.techStack)) {
      if (opt) techLines.push(`| ${cat} | ${opt.name} |`);
    }
    sections.push({ title: '技术栈', content: techLines.join('\n'), order: 1 });

    if (analysis.features.length > 0) {
      const lines = ['## 核心功能', ''];
      for (const f of analysis.features) {
        lines.push(`- **${f.name}**: ${f.description}`);
      }
      sections.push({ title: '核心功能', content: lines.join('\n'), order: 2 });
    }

    sections.push({
      title: '开发规范',
      content: '## 开发规范\n\n- TypeScript strict mode\n- ESLint + Prettier\n- Conventional Commits',
      order: 3,
    });

    if (config.includeMcpConfig && selections.mcpServers.length > 0) {
      const mcpObj: Record<string, unknown> = {};
      for (const s of selections.mcpServers) {
        mcpObj[s.name] = s.configTemplate;
      }
      sections.push({
        title: 'MCP Servers 配置',
        content: `## MCP Servers 配置\n\n\`\`\`json\n${JSON.stringify({ mcpServers: mcpObj }, null, 2)}\n\`\`\``,
        order: 4,
      });
    }

    if (config.includeSkillsConfig && selections.skills.length > 0) {
      const lines = ['## 推荐 Skills', ''];
      for (const s of selections.skills) {
        lines.push(`- **${s.name}**: ${s.description}`);
      }
      sections.push({ title: '推荐 Skills', content: lines.join('\n'), order: 5 });
    }

    return sections.sort((a, b) => a.order - b.order);
  }

  assembleSections(sections: ClaudeMdSection[]): string {
    return sections.map((s) => s.content).join('\n\n') + '\n';
  }

  async writeToFile(content: string, outputPath: string): Promise<void> {
    fs.writeFileSync(outputPath, content, 'utf-8');
  }
}

// ============================================================
// Integration Tests
// ============================================================

describe('Full Flow Integration', () => {
  const samplePrdPath = path.resolve(__dirname, '../../examples/sample-prd.md');
  const tmpOutputDir = path.resolve(__dirname, '../../.tmp-integration');
  const tmpOutputPath = path.join(tmpOutputDir, 'CLAUDE.md');

  let parser: TestDocumentParser;
  let mcpMatcher: TestMCPMatcher;
  let generator: TestClaudeMdGenerator;

  beforeAll(() => {
    if (!fs.existsSync(tmpOutputDir)) {
      fs.mkdirSync(tmpOutputDir, { recursive: true });
    }
  });

  afterAll(() => {
    if (fs.existsSync(tmpOutputDir)) {
      fs.rmSync(tmpOutputDir, { recursive: true });
    }
  });

  beforeEach(async () => {
    parser = new TestDocumentParser();
    mcpMatcher = new TestMCPMatcher();
    generator = new TestClaudeMdGenerator();
    await mcpMatcher.loadRegistry();
  });

  describe('end-to-end flow', () => {
    it('should complete the full pipeline from PRD to CLAUDE.md', async () => {
      // Step 1: 解析文档
      const doc = await parser.parse(samplePrdPath);
      expect(doc.title).toContain('在线书店');
      expect(doc.sections.length).toBeGreaterThan(5);

      // Step 2: AI 分析（mock）
      const analysis = mockAnalyze(doc);
      expect(analysis.features.length).toBeGreaterThan(0);

      // Step 3: 匹配 MCP
      const mcpServers = await mcpMatcher.match(analysis);
      expect(mcpServers.length).toBeGreaterThan(0);

      // Step 4: 模拟用户选择
      const selections: UserSelections = {
        architecture: analysis.architectureOptions[0],
        techStack: {
          [TechStackCategory.Frontend]: {
            name: 'React', category: TechStackCategory.Frontend,
            description: 'UI library', pros: [], cons: [], recommended: true,
          },
          [TechStackCategory.Backend]: {
            name: 'Fastify', category: TechStackCategory.Backend,
            description: 'Web framework', pros: [], cons: [], recommended: true,
          },
          [TechStackCategory.Database]: {
            name: 'PostgreSQL', category: TechStackCategory.Database,
            description: 'Relational DB', pros: [], cons: [], recommended: true,
          },
          [TechStackCategory.Deployment]: {
            name: 'Docker', category: TechStackCategory.Deployment,
            description: 'Containers', pros: [], cons: [], recommended: true,
          },
          [TechStackCategory.Testing]: {
            name: 'Jest', category: TechStackCategory.Testing,
            description: 'Testing', pros: [], cons: [], recommended: true,
          },
        },
        mcpServers,
        skills: [
          {
            name: 'commit',
            description: 'Auto commit messages',
            triggerKeywords: ['git'],
            source: 'bundled',
            category: 'git',
            invocation: '/commit',
          },
        ],
        customConfig: {},
      };

      // Step 5: 生成 CLAUDE.md
      const config: ClaudeMdConfig = {
        analysis,
        selections,
        outputPath: tmpOutputPath,
        includeMcpConfig: true,
        includeSkillsConfig: true,
      };

      const content = await generator.generate(config);

      // Step 6: 写入文件
      await generator.writeToFile(content, tmpOutputPath);

      // 验证
      expect(fs.existsSync(tmpOutputPath)).toBe(true);
      const written = fs.readFileSync(tmpOutputPath, 'utf-8');
      expect(written).toBe(content);
    });
  });

  describe('output completeness', () => {
    let generatedContent: string;

    beforeAll(async () => {
      const localParser = new TestDocumentParser();
      const localMcpMatcher = new TestMCPMatcher();
      const localGenerator = new TestClaudeMdGenerator();
      await localMcpMatcher.loadRegistry();

      const doc = await localParser.parse(samplePrdPath);
      const analysis = mockAnalyze(doc);
      const mcpServers = await localMcpMatcher.match(analysis);

      const config: ClaudeMdConfig = {
        analysis,
        selections: {
          architecture: analysis.architectureOptions[0],
          techStack: {
            [TechStackCategory.Frontend]: {
              name: 'React', category: TechStackCategory.Frontend,
              description: 'UI', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Backend]: {
              name: 'Node.js', category: TechStackCategory.Backend,
              description: 'Runtime', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Database]: {
              name: 'PostgreSQL', category: TechStackCategory.Database,
              description: 'DB', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Deployment]: {
              name: 'Docker', category: TechStackCategory.Deployment,
              description: 'Containers', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Testing]: {
              name: 'Jest', category: TechStackCategory.Testing,
              description: 'Tests', pros: [], cons: [], recommended: true,
            },
          },
          mcpServers,
          skills: [
            {
              name: 'commit',
              description: 'Auto commit',
              triggerKeywords: ['git'],
              source: 'bundled',
              category: 'git',
              invocation: '/commit',
            },
          ],
          customConfig: {},
        },
        outputPath: tmpOutputPath,
        includeMcpConfig: true,
        includeSkillsConfig: true,
      };

      generatedContent = await localGenerator.generate(config);
    });

    it('should contain CLAUDE.md header', () => {
      expect(generatedContent).toMatch(/^# CLAUDE\.md/);
    });

    it('should contain project overview section', () => {
      expect(generatedContent).toContain('## 项目概述');
    });

    it('should contain tech stack section', () => {
      expect(generatedContent).toContain('## 技术栈');
      expect(generatedContent).toContain('React');
      expect(generatedContent).toContain('PostgreSQL');
    });

    it('should contain core features section', () => {
      expect(generatedContent).toContain('## 核心功能');
    });

    it('should contain development standards section', () => {
      expect(generatedContent).toContain('## 开发规范');
    });

    it('should contain valid MCP JSON config', () => {
      expect(generatedContent).toContain('## MCP Servers 配置');

      const jsonMatch = generatedContent.match(/```json\n([\s\S]*?)\n```/);
      expect(jsonMatch).toBeTruthy();

      const mcpConfig = JSON.parse(jsonMatch![1]);
      expect(mcpConfig).toHaveProperty('mcpServers');
      expect(mcpConfig.mcpServers).toHaveProperty('filesystem');
      expect(mcpConfig.mcpServers).toHaveProperty('github');
      // postgres is only included for api/fullstack project types
      expect(Object.keys(mcpConfig.mcpServers).length).toBeGreaterThanOrEqual(2);
    });

    it('should contain skills recommendations', () => {
      expect(generatedContent).toContain('## 推荐 Skills');
      expect(generatedContent).toContain('commit');
    });

    it('should be valid Markdown (no broken formatting)', () => {
      const codeBlockOpens = (generatedContent.match(/```/g) || []).length;
      expect(codeBlockOpens % 2).toBe(0);

      const tableLines = generatedContent.split('\n').filter((l) => l.startsWith('|'));
      for (const line of tableLines) {
        expect(line.endsWith('|')).toBe(true);
      }
    });
  });

  describe('different project types produce different outputs', () => {
    async function generateForContent(mdContent: string): Promise<string> {
      const tmpFile = path.join(tmpOutputDir, 'test-input.md');
      fs.writeFileSync(tmpFile, mdContent);

      const localParser = new TestDocumentParser();
      const localMcpMatcher = new TestMCPMatcher();
      const localGenerator = new TestClaudeMdGenerator();
      await localMcpMatcher.loadRegistry();

      const doc = await localParser.parse(tmpFile);
      const analysis = mockAnalyze(doc);
      const mcpServers = await localMcpMatcher.match(analysis);

      const config: ClaudeMdConfig = {
        analysis,
        selections: {
          architecture: analysis.architectureOptions[0],
          techStack: {
            [TechStackCategory.Frontend]: {
              name: 'React', category: TechStackCategory.Frontend,
              description: '', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Backend]: {
              name: 'Express', category: TechStackCategory.Backend,
              description: '', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Database]: {
              name: 'SQLite', category: TechStackCategory.Database,
              description: '', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Deployment]: {
              name: 'Vercel', category: TechStackCategory.Deployment,
              description: '', pros: [], cons: [], recommended: true,
            },
            [TechStackCategory.Testing]: {
              name: 'Vitest', category: TechStackCategory.Testing,
              description: '', pros: [], cons: [], recommended: true,
            },
          },
          mcpServers,
          skills: [],
          customConfig: {},
        },
        outputPath: tmpOutputPath,
        includeMcpConfig: true,
        includeSkillsConfig: true,
      };

      return localGenerator.generate(config);
    }

    it('should detect FullStack type for web+api projects', async () => {
      const content = await generateForContent(
        '# My App\n\n## Overview\nA web and API application\n\n### Features\n- Dashboard\n- REST API'
      );
      expect(content).toContain('fullstack');
    });

    it('should detect API type for pure API projects', async () => {
      const content = await generateForContent(
        '# My API\n\n## Overview\nA pure REST API service\n\n### Features\n- Endpoints'
      );
      expect(content).toContain('api');
    });

    it('should detect CLI type for command line projects', async () => {
      const content = await generateForContent(
        '# My CLI\n\n## Overview\nA command line tool\n\n### Features\n- CLI commands'
      );
      expect(content).toContain('cli');
    });
  });
});
