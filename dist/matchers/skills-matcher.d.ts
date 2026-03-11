import { Skill, ProjectAnalysis, UserSelections } from '../types';
/**
 * Skills 匹配器接口
 * 从 Skills 注册表中匹配适合项目的 Skills
 */
export interface ISkillsMatcher {
    /**
     * 加载 Skills 注册表数据
     */
    loadRegistry(): Promise<void>;
    /**
     * 根据项目分析匹配推荐的 Skills
     * @param analysis 项目分析结果
     * @param selections 用户已选择的技术栈
     * @returns 推荐的 Skills 列表（按相关度排序）
     */
    match(analysis: ProjectAnalysis, selections: Partial<UserSelections>): Promise<Skill[]>;
    /**
     * 交互式让用户选择要启用的 Skills
     * 当前为 pass-through 实现，直接返回推荐列表。
     * 未来可能实现交互式选择（CLI 层 UI）。
     * @param recommended 推荐的 Skills 列表
     * @returns 用户选择的 Skills 列表
     */
    promptSelection(recommended: Skill[]): Promise<Skill[]>;
}
//# sourceMappingURL=skills-matcher.d.ts.map