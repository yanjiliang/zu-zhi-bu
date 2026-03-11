import { Skill, ProjectAnalysis, UserSelections } from '../types';
import { ISkillsMatcher } from './skills-matcher';
/**
 * SkillsMatcher 实现
 * 基于项目分析和关键词匹配推荐合适的 Skills
 */
export declare class SkillsMatcher implements ISkillsMatcher {
    private skills;
    private registryPath;
    private loadingPromise;
    constructor(registryPath?: string);
    /**
     * 从 JSON 文件加载 Skills 注册表
     */
    loadRegistry(): Promise<void>;
    private _doLoadRegistry;
    /**
     * 根据项目分析和用户选择匹配推荐的 Skills
     */
    match(analysis: ProjectAnalysis, selections: Partial<UserSelections>): Promise<Skill[]>;
    /**
     * 直接返回推荐列表（交互式选择由 CLI 层处理）
     */
    promptSelection(recommended: Skill[]): Promise<Skill[]>;
    /**
     * 为单个 Skill 计算匹配分数
     */
    private scoreSkill;
    /**
     * 构建项目文本（用于关键词匹配）
     */
    private buildProjectText;
    /**
     * 特定技能对特定场景的额外加分
     */
    private getSpecificBonus;
}
//# sourceMappingURL=skills-matcher-impl.d.ts.map