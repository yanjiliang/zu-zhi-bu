import * as fs from 'fs/promises';
import * as path from 'path';
import { Skill, ProjectAnalysis, UserSelections, ProjectType, TechStackCategory } from '../types';
import { ISkillsMatcher } from './skills-matcher';

/**
 * Skills 注册表 JSON 文件结构
 */
interface SkillsRegistry {
  version: string;
  lastUpdated: string;
  skills: Skill[];
}

/**
 * 匹配结果（带分数）
 */
interface ScoredSkill {
  skill: Skill;
  score: number;
  matchReasons: string[];
}

/**
 * SkillsMatcher 实现
 * 基于项目分析和关键词匹配推荐合适的 Skills
 */
export class SkillsMatcher implements ISkillsMatcher {
  private skills: Skill[] = [];
  private registryPath: string;
  private loadingPromise: Promise<void> | null = null;

  constructor(registryPath?: string) {
    this.registryPath = registryPath ?? path.resolve(
      __dirname, '../../data/skills-registry.json'
    );
  }

  /**
   * 从 JSON 文件加载 Skills 注册表
   */
  async loadRegistry(): Promise<void> {
    if (this.loadingPromise) {
      return this.loadingPromise;
    }
    this.loadingPromise = this._doLoadRegistry();
    try {
      await this.loadingPromise;
    } catch (err) {
      this.loadingPromise = null;
      throw err;
    }
  }

  private async _doLoadRegistry(): Promise<void> {
    let raw: string;
    try {
      raw = await fs.readFile(this.registryPath, 'utf-8');
    } catch (err) {
      throw new Error(`无法读取 Skills 注册表文件 "${this.registryPath}": ${(err as Error).message}`);
    }

    let registry: SkillsRegistry;
    try {
      registry = JSON.parse(raw);
    } catch (err) {
      throw new Error(`Skills 注册表 JSON 解析失败 "${this.registryPath}": ${(err as Error).message}`);
    }

    if (!registry.skills || !Array.isArray(registry.skills)) {
      throw new Error(`Skills 注册表格式无效: 缺少 "skills" 数组`);
    }

    this.skills = registry.skills;
  }

  /**
   * 根据项目分析和用户选择匹配推荐的 Skills
   */
  async match(
    analysis: ProjectAnalysis,
    selections: Partial<UserSelections>,
  ): Promise<Skill[]> {
    if (this.skills.length === 0) {
      await this.loadRegistry();
    }

    const scored = this.skills
      .map((skill) => this.scoreSkill(skill, analysis, selections))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.map((s) => s.skill);
  }

  /**
   * 直接返回推荐列表（交互式选择由 CLI 层处理）
   */
  async promptSelection(recommended: Skill[]): Promise<Skill[]> {
    return recommended;
  }

  /**
   * 为单个 Skill 计算匹配分数
   */
  private scoreSkill(
    skill: Skill,
    analysis: ProjectAnalysis,
    selections: Partial<UserSelections>,
  ): ScoredSkill {
    let score = 0;
    const matchReasons: string[] = [];

    // 1. 内置 Skills 始终推荐 (+5)
    if (skill.source === 'bundled') {
      score += 5;
      matchReasons.push('内置技能');
    }

    // 2. 类别匹配项目类型 (+8)
    const categoryProjectTypeMap: Record<string, ProjectType[]> = {
      'development': [ProjectType.Web, ProjectType.Mobile, ProjectType.CLI, ProjectType.API, ProjectType.Library, ProjectType.FullStack],
      'creative-design': [ProjectType.Web, ProjectType.FullStack, ProjectType.Mobile],
      'document': [ProjectType.Web, ProjectType.Mobile, ProjectType.CLI, ProjectType.API, ProjectType.Library, ProjectType.FullStack, ProjectType.Other],
      'enterprise': [ProjectType.Web, ProjectType.FullStack, ProjectType.API],
      'automation': [ProjectType.Web, ProjectType.Mobile, ProjectType.CLI, ProjectType.API, ProjectType.Library, ProjectType.FullStack],
    };
    const applicableTypes = categoryProjectTypeMap[skill.category] ?? [];
    if (applicableTypes.includes(analysis.projectType)) {
      score += 8;
      matchReasons.push(`类别适用: ${skill.category}`);
    }

    // 3. 触发关键词匹配功能描述 (+6 per match, max 18)
    const projectText = this.buildProjectText(analysis);
    let keywordMatchCount = 0;
    for (const keyword of skill.triggerKeywords ?? []) {
      if (projectText.includes(keyword.toLowerCase()) && keywordMatchCount < 3) {
        score += 6;
        keywordMatchCount++;
        matchReasons.push(`关键词匹配: ${keyword}`);
      }
    }

    // 4. 用户选定的技术栈匹配触发关键词 (+4 per match)
    if (selections.techStack) {
      for (const category of Object.values(TechStackCategory)) {
        const option = selections.techStack[category];
        if (option) {
          const techName = option.name.toLowerCase();
          for (const keyword of skill.triggerKeywords ?? []) {
            if (techName.includes(keyword.toLowerCase()) || keyword.toLowerCase().includes(techName)) {
              score += 4;
              matchReasons.push(`技术栈匹配: ${option.name} → ${keyword}`);
              break;
            }
          }
        }
      }
    }

    // 5. 特定技能对特定项目类型的加分
    score += this.getSpecificBonus(skill, analysis);

    return { skill, score, matchReasons };
  }

  /**
   * 构建项目文本（用于关键词匹配）
   */
  private buildProjectText(analysis: ProjectAnalysis): string {
    const parts: string[] = [
      analysis.projectName,
      analysis.description,
      analysis.projectType,
      ...analysis.features.map((f) => `${f.name} ${f.description}`),
      ...analysis.technicalRequirements,
    ];

    // 包含技术栈名称
    for (const options of Object.values(analysis.recommendedStack)) {
      if (options) {
        for (const opt of options) {
          parts.push(opt.name);
        }
      }
    }

    return parts.join(' ').toLowerCase();
  }

  /**
   * 特定技能对特定场景的额外加分
   */
  private getSpecificBonus(skill: Skill, analysis: ProjectAnalysis): number {
    const type = analysis.projectType;

    // webapp-testing 对 web 项目加分
    if (skill.name === 'webapp-testing' && (type === 'web' || type === 'fullstack')) {
      return 5;
    }

    // frontend-design 对有前端的项目加分
    if (skill.name === 'frontend-design' && (type === 'web' || type === 'fullstack' || type === 'mobile')) {
      return 5;
    }

    // claude-api 对使用 Claude API 的项目加分
    if (skill.name === 'claude-api') {
      const usesAI = analysis.technicalRequirements.some(
        (r) => r.toLowerCase().includes('ai') || r.toLowerCase().includes('claude')
      );
      if (usesAI) return 5;
    }

    // mcp-builder 对 API/Library 项目加分
    if (skill.name === 'mcp-builder' && (type === 'api' || type === 'library')) {
      return 3;
    }

    return 0;
  }
}
