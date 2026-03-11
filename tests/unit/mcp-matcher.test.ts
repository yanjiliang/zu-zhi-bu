import {
  MCPServer,
  ProjectAnalysis,
  ProjectType,
  ComplexityLevel,
  UserSelections,
} from '../../src/types';
import { IMCPMatcher } from '../../src/matchers/mcp-matcher';

// ============================================================
// 测试用 MCP 注册表数据
// ============================================================

const MOCK_MCP_SERVERS: MCPServer[] = [
  {
    name: 'filesystem',
    package: '@modelcontextprotocol/server-filesystem',
    description: 'Read and write files on the local filesystem',
    tags: ['files', 'local', 'development'],
    useCases: ['File management', 'Code editing'],
    configTemplate: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', './'],
    },
    projectTypes: ['web', 'api', 'cli', 'library', 'fullstack'],
  },
  {
    name: 'github',
    package: '@modelcontextprotocol/server-github',
    description: 'Interact with GitHub repositories, issues, and PRs',
    tags: ['git', 'github', 'collaboration', 'vcs'],
    useCases: ['Version control', 'PR management'],
    configTemplate: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${GITHUB_TOKEN}' },
    },
    projectTypes: ['web', 'api', 'cli', 'library', 'fullstack'],
  },
  {
    name: 'postgres',
    package: '@modelcontextprotocol/server-postgres',
    description: 'Query and manage PostgreSQL databases',
    tags: ['database', 'postgresql', 'sql'],
    useCases: ['Database management', 'SQL queries'],
    configTemplate: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-postgres'],
      env: { DATABASE_URL: '${DATABASE_URL}' },
    },
    projectTypes: ['api', 'fullstack'],
  },
  {
    name: 'sqlite',
    package: '@modelcontextprotocol/server-sqlite',
    description: 'Query and manage SQLite databases',
    tags: ['database', 'sqlite', 'sql', 'lightweight'],
    useCases: ['Local database', 'Embedded storage'],
    configTemplate: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-sqlite'],
    },
    projectTypes: ['cli', 'api', 'mobile'],
  },
  {
    name: 'puppeteer',
    package: '@modelcontextprotocol/server-puppeteer',
    description: 'Browser automation and web scraping',
    tags: ['browser', 'testing', 'web', 'automation'],
    useCases: ['E2E testing', 'Web scraping'],
    configTemplate: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-puppeteer'],
    },
    projectTypes: ['web', 'fullstack'],
  },
];

// ============================================================
// Mock MCPMatcher 实现
// ============================================================

class MockMCPMatcher implements IMCPMatcher {
  private registry: MCPServer[] = [];

  async loadRegistry(): Promise<void> {
    this.registry = MOCK_MCP_SERVERS;
  }

  async match(
    analysis: ProjectAnalysis,
    _selections: Partial<UserSelections>
  ): Promise<MCPServer[]> {
    if (this.registry.length === 0) {
      throw new Error('Registry not loaded. Call loadRegistry() first.');
    }

    const matched = this.registry.filter((server) =>
      server.projectTypes?.includes(analysis.projectType)
    );

    const keywords = [
      ...analysis.technicalRequirements,
      analysis.projectType,
    ].map((k) => k.toLowerCase());

    return matched.sort((a, b) => {
      const aScore = a.tags.filter((t) =>
        keywords.some((k) => k.includes(t) || t.includes(k))
      ).length;
      const bScore = b.tags.filter((t) =>
        keywords.some((k) => k.includes(t) || t.includes(k))
      ).length;
      return bScore - aScore;
    });
  }

  async promptSelection(recommended: MCPServer[]): Promise<MCPServer[]> {
    return recommended;
  }
}

// ============================================================
// 测试辅助函数
// ============================================================

function createMockAnalysis(
  overrides: Partial<ProjectAnalysis> = {}
): ProjectAnalysis {
  return {
    projectName: 'Test Project',
    description: 'A test project',
    projectType: ProjectType.Web,
    features: [],
    complexity: ComplexityLevel.Medium,
    architectureOptions: [],
    recommendedStack: {},
    technicalRequirements: [],
    ...overrides,
  };
}

// ============================================================
// Tests
// ============================================================

describe('MCPMatcher', () => {
  let matcher: IMCPMatcher;

  beforeEach(async () => {
    matcher = new MockMCPMatcher();
    await matcher.loadRegistry();
  });

  describe('loadRegistry', () => {
    it('should load registry without error', async () => {
      const newMatcher = new MockMCPMatcher();
      await expect(newMatcher.loadRegistry()).resolves.not.toThrow();
    });

    it('should fail to match before loading registry', async () => {
      const newMatcher = new MockMCPMatcher();
      const analysis = createMockAnalysis();
      await expect(newMatcher.match(analysis, {})).rejects.toThrow(
        'Registry not loaded'
      );
    });
  });

  describe('match - Web project', () => {
    it('should recommend filesystem and github for Web projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        technicalRequirements: ['React', 'TypeScript'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('filesystem');
      expect(names).toContain('github');
    });

    it('should recommend puppeteer for Web projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        technicalRequirements: ['browser testing', 'automation'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('puppeteer');
    });

    it('should NOT recommend postgres for pure Web projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).not.toContain('postgres');
    });
  });

  describe('match - API project', () => {
    it('should recommend postgres for API projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['PostgreSQL', 'REST API'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('postgres');
    });

    it('should recommend sqlite for API projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['SQLite', 'lightweight'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('sqlite');
    });

    it('should recommend filesystem and github for API projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('filesystem');
      expect(names).toContain('github');
    });
  });

  describe('match - FullStack project', () => {
    it('should recommend both frontend and backend MCPs', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
        technicalRequirements: ['React', 'Node.js', 'PostgreSQL'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('filesystem');
      expect(names).toContain('github');
      expect(names).toContain('postgres');
      expect(names).toContain('puppeteer');
    });
  });

  describe('match - CLI project', () => {
    it('should recommend filesystem for CLI projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.CLI,
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('filesystem');
    });

    it('should recommend sqlite (not postgres) for CLI projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.CLI,
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('sqlite');
      expect(names).not.toContain('postgres');
    });
  });

  describe('match - relevance sorting', () => {
    it('should sort by tag relevance to technical requirements', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['database', 'sql', 'postgresql'],
      });

      const results = await matcher.match(analysis, {});

      const postgresIndex = results.findIndex((r) => r.name === 'postgres');
      const filesystemIndex = results.findIndex((r) => r.name === 'filesystem');

      expect(postgresIndex).toBeLessThan(filesystemIndex);
    });
  });

  describe('MCP server config format', () => {
    it('should have valid configTemplate for each server', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
      });

      const results = await matcher.match(analysis, {});

      for (const server of results) {
        expect(server.configTemplate).toBeDefined();
        // stdio servers have command, http servers have url
        const hasCommand = !!server.configTemplate.command;
        const hasUrl = !!server.configTemplate.url;
        expect(hasCommand || hasUrl).toBe(true);
      }
    });

    it('should include env vars for servers that need them', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
      });

      const results = await matcher.match(analysis, {});
      const github = results.find((r) => r.name === 'github');
      const postgres = results.find((r) => r.name === 'postgres');

      expect(github?.configTemplate.env).toHaveProperty(
        'GITHUB_PERSONAL_ACCESS_TOKEN'
      );
      expect(postgres?.configTemplate.env).toHaveProperty('DATABASE_URL');
    });
  });

  describe('promptSelection', () => {
    it('should return selected servers', async () => {
      const selected = await matcher.promptSelection(
        MOCK_MCP_SERVERS.slice(0, 2)
      );
      expect(selected).toHaveLength(2);
    });
  });
});

// ============================================================
// 真实实现测试（MCPMatcher from mcp-matcher-impl.ts）
// ============================================================

import { MCPMatcher } from '../../src/matchers/mcp-matcher-impl';
import * as path from 'path';

describe('MCPMatcher (real implementation)', () => {
  const registryPath = path.resolve(__dirname, '../../data/mcp-registry.json');
  let matcher: MCPMatcher;

  beforeEach(() => {
    matcher = new MCPMatcher(registryPath);
  });

  describe('loadRegistry', () => {
    it('should load the real mcp-registry.json', async () => {
      await matcher.loadRegistry();
      // Should not throw and should load servers
    });
  });

  describe('match - real registry', () => {
    beforeEach(async () => {
      await matcher.loadRegistry();
    });

    it('should return filesystem and git for Web projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('filesystem');
      expect(names).toContain('git');
    });

    it('should return database servers for API projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['PostgreSQL', 'database'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('postgres');
    });

    it('should return browser testing tools for FullStack projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
        technicalRequirements: ['React', 'E2E testing'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      // Should include at least one browser automation tool
      const hasBrowserTool = names.includes('playwright') || names.includes('puppeteer');
      expect(hasBrowserTool).toBe(true);
    });

    it('should rank database-related servers higher when requirements mention database', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['database', 'sql', 'postgresql'],
        features: [
          { name: '数据库管理', description: '查询和管理 PostgreSQL 数据库', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      // postgres should be in top results
      const top5 = results.slice(0, 5).map((r) => r.name);
      expect(top5).toContain('postgres');
    });

    it('should include github for projects with collaboration needs', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
        features: [
          { name: 'Code review', description: 'PR 管理和代码审查', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);
      expect(names).toContain('github');
    });

    it('should handle case-insensitive project type matching', async () => {
      // Registry uses "Web", "API" etc. but enum values are "web", "api"
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
      });

      const results = await matcher.match(analysis, {});
      expect(results.length).toBeGreaterThan(0);
    });

    it('should not return empty for any valid project type', async () => {
      for (const projectType of [ProjectType.Web, ProjectType.API, ProjectType.CLI, ProjectType.FullStack]) {
        const analysis = createMockAnalysis({ projectType });
        const results = await matcher.match(analysis, {});
        expect(results.length).toBeGreaterThan(0);
      }
    });
  });
});
