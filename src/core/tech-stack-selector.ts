import {
  ProjectAnalysis,
  TechStackCategory,
  TechStackOption,
  TechStackRecommendation,
  ArchitectureOption,
} from '../types';

/**
 * 技术栈选择器接口
 */
export interface ITechStackSelector {
  recommend(analysis: ProjectAnalysis): Promise<TechStackRecommendation>;
  promptUserSelection(
    recommendations: TechStackRecommendation
  ): Promise<Record<TechStackCategory, TechStackOption>>;
}

/**
 * 每个项目类型需要的技术栈类别
 */
export const REQUIRED_CATEGORIES: Record<string, TechStackCategory[]> = {
  web: [
    TechStackCategory.Frontend,
    TechStackCategory.Backend,
    TechStackCategory.Database,
    TechStackCategory.Deployment,
    TechStackCategory.Testing,
  ],
  mobile: [
    TechStackCategory.Frontend,
    TechStackCategory.Backend,
    TechStackCategory.Database,
    TechStackCategory.Testing,
  ],
  cli: [TechStackCategory.Testing, TechStackCategory.Deployment],
  api: [
    TechStackCategory.Backend,
    TechStackCategory.Database,
    TechStackCategory.Deployment,
    TechStackCategory.Testing,
  ],
  library: [TechStackCategory.Testing, TechStackCategory.Deployment],
  fullstack: [
    TechStackCategory.Frontend,
    TechStackCategory.Backend,
    TechStackCategory.Database,
    TechStackCategory.Deployment,
    TechStackCategory.Testing,
  ],
};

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
export class TechStackSelector implements ITechStackSelector {
  private static readonly CATEGORY_LABELS: Record<TechStackCategory, string> = {
    [TechStackCategory.Frontend]: '前端框架',
    [TechStackCategory.Backend]: '后端框架',
    [TechStackCategory.Database]: '数据库',
    [TechStackCategory.Deployment]: '部署方案',
    [TechStackCategory.Testing]: '测试框架',
  };

  /**
   * 从分析结果中获取推荐的技术栈
   */
  async recommend(analysis: ProjectAnalysis): Promise<TechStackRecommendation> {
    return analysis.recommendedStack;
  }

  /**
   * 交互式引导用户选择技术栈（程序化接口，UI 由 frontend-dev 负责）
   * 默认返回每个类别中 recommended 为 true 的选项
   */
  async promptUserSelection(
    recommendations: TechStackRecommendation
  ): Promise<Record<TechStackCategory, TechStackOption>> {
    const selections: Partial<Record<TechStackCategory, TechStackOption>> = {};

    for (const category of Object.values(TechStackCategory)) {
      const options = recommendations[category];
      if (options && options.length > 0) {
        const recommended = options.find((o) => o.recommended) || options[0];
        selections[category] = recommended;
      }
    }

    return selections as Record<TechStackCategory, TechStackOption>;
  }

  /**
   * 格式化选项供 UI 展示
   */
  formatOptions(categories: TechStackRecommendation): FormattedOption[] {
    const formatted: FormattedOption[] = [];

    for (const category of Object.values(TechStackCategory)) {
      const options = categories[category];
      if (!options || options.length === 0) continue;

      formatted.push({
        category,
        categoryLabel: TechStackSelector.CATEGORY_LABELS[category],
        options: options.map((opt) => ({
          name: opt.name,
          description: opt.description,
          pros: opt.pros,
          cons: opt.cons,
          recommended: opt.recommended,
        })),
      });
    }

    return formatted;
  }

  /**
   * 应用用户选择
   */
  applySelections(
    categories: TechStackRecommendation,
    selections: Record<string, string>
  ): Record<TechStackCategory, TechStackOption> {
    const result: Partial<Record<TechStackCategory, TechStackOption>> = {};

    for (const category of Object.values(TechStackCategory)) {
      const options = categories[category];
      if (!options || options.length === 0) continue;

      const selectedName = selections[category];
      if (selectedName) {
        const selected = options.find((o) => o.name === selectedName);
        if (selected) {
          result[category] = selected;
          continue;
        }
      }
      // 默认选择推荐项
      result[category] = options.find((o) => o.recommended) || options[0];
    }

    return result as Record<TechStackCategory, TechStackOption>;
  }

  /**
   * 获取项目类型所需的技术栈类别
   */
  getRequiredCategories(projectType: string): TechStackCategory[] {
    return REQUIRED_CATEGORIES[projectType] || Object.values(TechStackCategory);
  }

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
  }> {
    return options.map((opt) => ({
      name: opt.name,
      description: opt.description,
      pros: opt.pros,
      cons: opt.cons,
      recommended: opt.recommended,
      bestFor: opt.bestFor,
    }));
  }
}
