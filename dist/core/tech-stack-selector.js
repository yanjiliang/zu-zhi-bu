"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TechStackSelector = exports.REQUIRED_CATEGORIES = void 0;
const types_1 = require("../types");
/**
 * 每个项目类型需要的技术栈类别
 */
exports.REQUIRED_CATEGORIES = {
    web: [
        types_1.TechStackCategory.Frontend,
        types_1.TechStackCategory.Backend,
        types_1.TechStackCategory.Database,
        types_1.TechStackCategory.Deployment,
        types_1.TechStackCategory.Testing,
    ],
    mobile: [
        types_1.TechStackCategory.Frontend,
        types_1.TechStackCategory.Backend,
        types_1.TechStackCategory.Database,
        types_1.TechStackCategory.Testing,
    ],
    cli: [types_1.TechStackCategory.Testing, types_1.TechStackCategory.Deployment],
    api: [
        types_1.TechStackCategory.Backend,
        types_1.TechStackCategory.Database,
        types_1.TechStackCategory.Deployment,
        types_1.TechStackCategory.Testing,
    ],
    library: [types_1.TechStackCategory.Testing, types_1.TechStackCategory.Deployment],
    fullstack: [
        types_1.TechStackCategory.Frontend,
        types_1.TechStackCategory.Backend,
        types_1.TechStackCategory.Database,
        types_1.TechStackCategory.Deployment,
        types_1.TechStackCategory.Testing,
    ],
};
/**
 * 技术栈选择器实现
 * 基于项目分析结果，提供技术栈格式化和选择功能
 */
class TechStackSelector {
    static CATEGORY_LABELS = {
        [types_1.TechStackCategory.Frontend]: '前端框架',
        [types_1.TechStackCategory.Backend]: '后端框架',
        [types_1.TechStackCategory.Database]: '数据库',
        [types_1.TechStackCategory.Deployment]: '部署方案',
        [types_1.TechStackCategory.Testing]: '测试框架',
    };
    /**
     * 从分析结果中获取推荐的技术栈
     */
    async recommend(analysis) {
        return analysis.recommendedStack;
    }
    /**
     * 交互式引导用户选择技术栈（程序化接口，UI 由 frontend-dev 负责）
     * 默认返回每个类别中 recommended 为 true 的选项
     */
    async promptUserSelection(recommendations) {
        const selections = {};
        for (const category of Object.values(types_1.TechStackCategory)) {
            const options = recommendations[category];
            if (options && options.length > 0) {
                const recommended = options.find((o) => o.recommended) || options[0];
                selections[category] = recommended;
            }
        }
        return selections;
    }
    /**
     * 格式化选项供 UI 展示
     */
    formatOptions(categories) {
        const formatted = [];
        for (const category of Object.values(types_1.TechStackCategory)) {
            const options = categories[category];
            if (!options || options.length === 0)
                continue;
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
    applySelections(categories, selections) {
        const result = {};
        for (const category of Object.values(types_1.TechStackCategory)) {
            const options = categories[category];
            if (!options || options.length === 0)
                continue;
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
        return result;
    }
    /**
     * 获取项目类型所需的技术栈类别
     */
    getRequiredCategories(projectType) {
        return exports.REQUIRED_CATEGORIES[projectType] || Object.values(types_1.TechStackCategory);
    }
    /**
     * 格式化架构选项供 UI 展示
     */
    formatArchitectureOptions(options) {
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
exports.TechStackSelector = TechStackSelector;
//# sourceMappingURL=tech-stack-selector.js.map