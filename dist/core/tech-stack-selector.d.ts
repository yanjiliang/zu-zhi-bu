import { ProjectAnalysis, TechStackCategory, TechStackOption, TechStackRecommendation, ArchitectureOption } from '../types';
/**
 * 技术栈选择器接口
 */
export interface ITechStackSelector {
    recommend(analysis: ProjectAnalysis): Promise<TechStackRecommendation>;
    promptUserSelection(recommendations: TechStackRecommendation): Promise<Partial<Record<TechStackCategory, TechStackOption>>>;
}
/**
 * 每个项目类型需要的技术栈类别
 */
export declare const REQUIRED_CATEGORIES: Record<string, TechStackCategory[]>;
/**
 * 格式化后的选项（供 UI 展示使用）
 */
export interface FormattedOption {
    category: TechStackCategory;
    categoryLabel: string;
    options: Array<{
        name: string;
        description: string;
        pros: string[];
        cons: string[];
        recommended: boolean;
    }>;
}
/**
 * 技术栈选择器实现
 * 基于项目分析结果，提供技术栈格式化和选择功能
 */
export declare class TechStackSelector implements ITechStackSelector {
    private static readonly CATEGORY_LABELS;
    /**
     * 从分析结果中获取推荐的技术栈
     */
    recommend(analysis: ProjectAnalysis): Promise<TechStackRecommendation>;
    /**
     * 交互式引导用户选择技术栈（程序化接口，UI 由 frontend-dev 负责）
     * 默认返回每个类别中 recommended 为 true 的选项
     */
    promptUserSelection(recommendations: TechStackRecommendation): Promise<Partial<Record<TechStackCategory, TechStackOption>>>;
    /**
     * 格式化选项供 UI 展示
     */
    formatOptions(categories: TechStackRecommendation): FormattedOption[];
    /**
     * 应用用户选择
     */
    applySelections(categories: TechStackRecommendation, selections: Record<string, string>): Partial<Record<TechStackCategory, TechStackOption>>;
    /**
     * 获取项目类型所需的技术栈类别
     */
    getRequiredCategories(projectType: string): TechStackCategory[];
    /**
     * 格式化架构选项供 UI 展示
     */
    formatArchitectureOptions(options: ArchitectureOption[]): Array<{
        name: string;
        description: string;
        pros: string[];
        cons: string[];
        recommended: boolean;
        bestFor: string;
    }>;
}
//# sourceMappingURL=tech-stack-selector.d.ts.map