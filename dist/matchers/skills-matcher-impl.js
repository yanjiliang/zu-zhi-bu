"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SkillsMatcher = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const types_1 = require("../types");
/**
 * SkillsMatcher 实现
 * 基于项目分析和关键词匹配推荐合适的 Skills
 */
class SkillsMatcher {
    skills = [];
    registryPath;
    loadingPromise = null;
    constructor(registryPath) {
        this.registryPath = registryPath ?? path.resolve(__dirname, '../../data/skills-registry.json');
    }
    /**
     * 从 JSON 文件加载 Skills 注册表
     */
    async loadRegistry() {
        if (this.loadingPromise) {
            return this.loadingPromise;
        }
        this.loadingPromise = this._doLoadRegistry();
        try {
            await this.loadingPromise;
        }
        catch (err) {
            this.loadingPromise = null;
            throw err;
        }
    }
    async _doLoadRegistry() {
        let raw;
        try {
            raw = await fs.readFile(this.registryPath, 'utf-8');
        }
        catch (err) {
            throw new Error(`无法读取 Skills 注册表文件 "${this.registryPath}": ${err.message}`);
        }
        let registry;
        try {
            registry = JSON.parse(raw);
        }
        catch (err) {
            throw new Error(`Skills 注册表 JSON 解析失败 "${this.registryPath}": ${err.message}`);
        }
        if (!registry.skills || !Array.isArray(registry.skills)) {
            throw new Error(`Skills 注册表格式无效: 缺少 "skills" 数组`);
        }
        this.skills = registry.skills;
    }
    /**
     * 根据项目分析和用户选择匹配推荐的 Skills
     */
    async match(analysis, selections) {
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
    async promptSelection(recommended) {
        return recommended;
    }
    /**
     * 为单个 Skill 计算匹配分数
     */
    scoreSkill(skill, analysis, selections) {
        let score = 0;
        const matchReasons = [];
        // 1. 内置 Skills 始终推荐 (+5)
        if (skill.source === 'bundled') {
            score += 5;
            matchReasons.push('内置技能');
        }
        // 2. 类别匹配项目类型 (+8)
        const categoryProjectTypeMap = {
            'development': [types_1.ProjectType.Web, types_1.ProjectType.Mobile, types_1.ProjectType.CLI, types_1.ProjectType.API, types_1.ProjectType.Library, types_1.ProjectType.FullStack],
            'creative-design': [types_1.ProjectType.Web, types_1.ProjectType.FullStack, types_1.ProjectType.Mobile],
            'document': [types_1.ProjectType.Web, types_1.ProjectType.Mobile, types_1.ProjectType.CLI, types_1.ProjectType.API, types_1.ProjectType.Library, types_1.ProjectType.FullStack, types_1.ProjectType.Other],
            'enterprise': [types_1.ProjectType.Web, types_1.ProjectType.FullStack, types_1.ProjectType.API],
            'automation': [types_1.ProjectType.Web, types_1.ProjectType.Mobile, types_1.ProjectType.CLI, types_1.ProjectType.API, types_1.ProjectType.Library, types_1.ProjectType.FullStack],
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
            for (const category of Object.values(types_1.TechStackCategory)) {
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
    buildProjectText(analysis) {
        const parts = [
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
    getSpecificBonus(skill, analysis) {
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
            const usesAI = analysis.technicalRequirements.some((r) => r.toLowerCase().includes('ai') || r.toLowerCase().includes('claude'));
            if (usesAI)
                return 5;
        }
        // mcp-builder 对 API/Library 项目加分
        if (skill.name === 'mcp-builder' && (type === 'api' || type === 'library')) {
            return 3;
        }
        return 0;
    }
}
exports.SkillsMatcher = SkillsMatcher;
//# sourceMappingURL=skills-matcher-impl.js.map