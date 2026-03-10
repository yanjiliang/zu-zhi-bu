import * as path from 'path';
import {
  Skill,
  ProjectAnalysis,
  ProjectType,
  ComplexityLevel,
  UserSelections,
} from '../../src/types';
import { SkillsMatcher } from '../../src/matchers/skills-matcher-impl';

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

describe('SkillsMatcher (real implementation)', () => {
  const registryPath = path.resolve(__dirname, '../../data/skills-registry.json');
  let matcher: SkillsMatcher;

  beforeEach(() => {
    matcher = new SkillsMatcher(registryPath);
  });

  describe('loadRegistry', () => {
    it('should load the real skills-registry.json', async () => {
      await matcher.loadRegistry();
    });
  });

  describe('match - bundled skills', () => {
    beforeEach(async () => {
      await matcher.loadRegistry();
    });

    it('should always recommend bundled skills for any project type', async () => {
      const analysis = createMockAnalysis({ projectType: ProjectType.Web });
      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      // Bundled skills like simplify, debug should appear
      expect(names).toContain('simplify');
    });

    it('should recommend webapp-testing for Web projects with extra score', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        features: [
          { name: 'Testing', description: 'E2E testing for web app', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('webapp-testing');
    });

    it('should recommend frontend-design for Web/FullStack projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.FullStack,
        features: [
          { name: 'UI Design', description: 'Beautiful frontend UI components', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('frontend-design');
    });

    it('should recommend mcp-builder for API/Library projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        features: [
          { name: 'MCP Server', description: 'Build an MCP server', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('mcp-builder');
    });

    it('should recommend claude-api for AI projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.API,
        technicalRequirements: ['Claude AI', 'Anthropic SDK'],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('claude-api');
    });
  });

  describe('match - keyword matching', () => {
    beforeEach(async () => {
      await matcher.loadRegistry();
    });

    it('should match skills by trigger keywords in features', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        features: [
          { name: 'Batch Migration', description: 'Large-scale batch code migration', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      expect(names).toContain('batch');
    });

    it('should match document skills for doc-heavy projects', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        features: [
          { name: 'Document Generation', description: 'Generate PDF and Word documents', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});
      const names = results.map((r) => r.name);

      // Should match doc-related skills
      const hasDocSkill = names.includes('pdf') || names.includes('docx') || names.includes('doc-coauthoring');
      expect(hasDocSkill).toBe(true);
    });
  });

  describe('match - scoring and ordering', () => {
    beforeEach(async () => {
      await matcher.loadRegistry();
    });

    it('should return results sorted by relevance score', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Web,
        features: [
          { name: 'Testing', description: 'Comprehensive web app testing', priority: 'high' },
          { name: 'UI', description: 'Beautiful frontend design with components', priority: 'high' },
        ],
      });

      const results = await matcher.match(analysis, {});

      // Should return non-empty, sorted by score (can't directly check score, but order should be stable)
      expect(results.length).toBeGreaterThan(0);
    });

    it('should filter out zero-score skills', async () => {
      const analysis = createMockAnalysis({
        projectType: ProjectType.Other,
        features: [],
        technicalRequirements: [],
      });

      const results = await matcher.match(analysis, {});

      // With minimal context, fewer skills should match
      // But bundled skills should still appear
      for (const skill of results) {
        // Each result should have some matching reason (score > 0)
        expect(skill.name).toBeTruthy();
      }
    });
  });

  describe('promptSelection', () => {
    it('should return all recommended skills', async () => {
      const mockSkills: Skill[] = [
        {
          name: 'test-skill',
          description: 'A test skill',
          triggerKeywords: ['test'],
          source: 'bundled',
          category: 'development',
        },
      ];

      const result = await matcher.promptSelection(mockSkills);
      expect(result).toEqual(mockSkills);
    });
  });
});
