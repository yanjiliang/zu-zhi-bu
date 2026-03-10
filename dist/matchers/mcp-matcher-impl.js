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
exports.MCPMatcher = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const types_1 = require("../types");
/**
 * MCPMatcher 实现
 * 基于项目类型、技术栈标签和功能需求匹配 MCP 服务器
 */
class MCPMatcher {
    servers = [];
    registryPath;
    constructor(registryPath) {
        this.registryPath = registryPath ?? path.resolve(__dirname, '../../data/mcp-registry.json');
    }
    /**
     * 从 JSON 文件加载 MCP 注册表
     */
    async loadRegistry() {
        const raw = await fs.readFile(this.registryPath, 'utf-8');
        const registry = JSON.parse(raw);
        this.servers = registry.mcpServers ?? registry.servers ?? [];
    }
    /**
     * 根据项目分析和用户选择匹配推荐的 MCP 服务器
     */
    async match(analysis, selections) {
        if (this.servers.length === 0) {
            await this.loadRegistry();
        }
        const scored = this.servers
            .map((server) => this.scoreServer(server, analysis, selections))
            .filter((s) => s.score > 0)
            .sort((a, b) => b.score - a.score);
        return scored.map((s) => s.server);
    }
    /**
     * 直接返回推荐列表（交互式选择由 CLI 层处理）
     */
    async promptSelection(recommended) {
        return recommended;
    }
    /**
     * 为单个 MCP 服务器计算匹配分数
     */
    scoreServer(server, analysis, selections) {
        let score = 0;
        const matchReasons = [];
        // 1. 项目类型匹配 (+10)
        const projectType = analysis.projectType;
        const serverProjectTypes = (server.projectTypes ?? []).map((t) => t.toLowerCase());
        if (serverProjectTypes.includes(projectType)) {
            score += 10;
            matchReasons.push(`项目类型匹配: ${projectType}`);
        }
        // 2. 技术栈标签匹配 (+5 per match)
        const selectedTechNames = this.extractTechNames(selections);
        for (const techName of selectedTechNames) {
            const lowerTech = techName.toLowerCase();
            const tagMatch = server.tags.some((tag) => tag.toLowerCase().includes(lowerTech) || lowerTech.includes(tag.toLowerCase()));
            if (tagMatch) {
                score += 5;
                matchReasons.push(`技术栈匹配: ${techName}`);
            }
        }
        // 3. 功能需求关键词匹配 (+3 per match)
        const featureKeywords = this.extractFeatureKeywords(analysis);
        for (const keyword of featureKeywords) {
            const lowerKeyword = keyword.toLowerCase();
            const descMatch = server.description.toLowerCase().includes(lowerKeyword);
            const tagMatch = server.tags.some((tag) => tag.toLowerCase().includes(lowerKeyword));
            const useCaseMatch = (server.useCases ?? []).some((uc) => uc.toLowerCase().includes(lowerKeyword));
            if (descMatch || tagMatch || useCaseMatch) {
                score += 3;
                matchReasons.push(`功能关键词匹配: ${keyword}`);
            }
        }
        // 4. 技术需求匹配 (+4 per match)
        for (const req of analysis.technicalRequirements) {
            const lowerReq = req.toLowerCase();
            const matched = server.tags.some((tag) => lowerReq.includes(tag.toLowerCase())) ||
                (server.useCases ?? []).some((uc) => lowerReq.includes(uc.toLowerCase()));
            if (matched) {
                score += 4;
                matchReasons.push(`技术需求匹配: ${req}`);
            }
        }
        return { server, score, matchReasons };
    }
    /**
     * 从用户选择中提取技术名称
     */
    extractTechNames(selections) {
        const names = [];
        if (selections.techStack) {
            for (const category of Object.values(types_1.TechStackCategory)) {
                const option = selections.techStack[category];
                if (option) {
                    names.push(option.name);
                }
            }
        }
        return names;
    }
    /**
     * 从分析结果中提取功能关键词
     */
    extractFeatureKeywords(analysis) {
        const keywords = [];
        // 常见关键词映射
        const KEYWORD_MAP = {
            database: ['database', 'sql', 'postgresql', 'mysql', 'sqlite', '数据库'],
            search: ['search', '搜索', 'elasticsearch'],
            auth: ['auth', 'oauth', '认证', '登录', '注册'],
            payment: ['payment', '支付', 'stripe', '付款'],
            testing: ['test', 'e2e', '测试', 'automation'],
            monitoring: ['monitor', 'error', '监控', 'debug', '调试'],
            git: ['git', 'version', 'pr', 'code review', '版本控制'],
            api: ['api', 'rest', 'graphql', '接口'],
            browser: ['browser', 'web', '浏览器', 'dom'],
            file: ['file', 'filesystem', '文件', '上传'],
            docs: ['document', 'notion', 'confluence', '文档'],
            deploy: ['deploy', 'ci', 'cd', '部署', '发布'],
        };
        for (const feature of analysis.features) {
            const text = `${feature.name} ${feature.description}`.toLowerCase();
            for (const [, synonyms] of Object.entries(KEYWORD_MAP)) {
                for (const synonym of synonyms) {
                    if (text.includes(synonym) && !keywords.includes(synonym)) {
                        keywords.push(synonym);
                    }
                }
            }
        }
        return keywords;
    }
}
exports.MCPMatcher = MCPMatcher;
//# sourceMappingURL=mcp-matcher-impl.js.map