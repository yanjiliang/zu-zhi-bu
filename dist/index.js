"use strict";
/**
 * claude-project-init
 *
 * AI-powered project initializer that reads product documents
 * and generates optimized CLAUDE.md configuration files.
 *
 * 主要流程:
 * 1. 解析产品文档 (Markdown/PDF/HTML)
 * 2. 使用 Claude API 分析项目需求
 * 3. 推荐架构方案和技术栈
 * 4. 匹配适合的 MCP 服务器和 Skills
 * 5. 生成 CLAUDE.md 文件
 */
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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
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
exports.initProject = initProject;
__exportStar(require("./types"), exports);
const types_1 = require("./types");
/**
 * 编程式调用入口
 *
 * @example
 * ```typescript
 * import { initProject } from 'claude-project-init';
 *
 * const result = await initProject({
 *   input: './docs/prd.md',
 *   output: './CLAUDE.md',
 *   yes: true,
 *   verbose: false,
 *   mcp: true,
 *   skills: true,
 * });
 * ```
 */
async function initProject(options) {
    // 动态导入实现模块
    const { DocumentParser } = await Promise.resolve().then(() => __importStar(require('./core/document-parser-impl')));
    const { ArchitectureAnalyzer } = await Promise.resolve().then(() => __importStar(require('./core/architecture-analyzer-impl')));
    const { MCPMatcher } = await Promise.resolve().then(() => __importStar(require('./matchers/mcp-matcher-impl')));
    const { SkillsMatcher } = await Promise.resolve().then(() => __importStar(require('./matchers/skills-matcher-impl')));
    const { ClaudeMdGenerator } = await Promise.resolve().then(() => __importStar(require('./generators/claude-md-generator-impl')));
    // 1. 解析文档
    let doc;
    try {
        const parser = new DocumentParser();
        doc = await parser.parse(options.input);
    }
    catch (e) {
        throw new Error(`Failed to parse document "${options.input}": ${e instanceof Error ? e.message : String(e)}`);
    }
    // 2. AI 分析
    let analysis;
    try {
        const analyzer = new ArchitectureAnalyzer();
        analysis = await analyzer.analyze(doc);
    }
    catch (e) {
        throw new Error(`Failed to analyze document: ${e instanceof Error ? e.message : String(e)}`);
    }
    // 3. 自动选择推荐方案
    if (!analysis.architectureOptions || analysis.architectureOptions.length === 0) {
        throw new Error('AI analysis returned no architecture options');
    }
    const architecture = analysis.architectureOptions.find(o => o.recommended)
        || analysis.architectureOptions[0];
    const techStack = {};
    const categories = Object.values(types_1.TechStackCategory);
    for (const category of categories) {
        const opts = analysis.recommendedStack[category];
        if (opts && opts.length > 0) {
            techStack[category] = opts.find(o => o.recommended) || opts[0];
        }
    }
    // 4. 匹配 MCP & Skills
    const partialSelections = {
        architecture,
        techStack,
    };
    let mcpServers = [];
    if (options.mcp) {
        try {
            const mcpMatcher = new MCPMatcher();
            await mcpMatcher.loadRegistry();
            mcpServers = await mcpMatcher.match(analysis, partialSelections);
        }
        catch (e) {
            throw new Error(`Failed to match MCP servers: ${e instanceof Error ? e.message : String(e)}`);
        }
    }
    let skills = [];
    if (options.skills) {
        try {
            const skillsMatcher = new SkillsMatcher();
            await skillsMatcher.loadRegistry();
            skills = await skillsMatcher.match(analysis, partialSelections);
        }
        catch (e) {
            throw new Error(`Failed to match Skills: ${e instanceof Error ? e.message : String(e)}`);
        }
    }
    // 5. 生成 CLAUDE.md
    let content;
    try {
        const generator = new ClaudeMdGenerator();
        content = await generator.generate({
            analysis,
            selections: {
                architecture,
                techStack,
                mcpServers,
                skills,
                customConfig: {},
            },
            outputPath: options.output,
            includeMcpConfig: options.mcp,
            includeSkillsConfig: options.skills,
        });
    }
    catch (e) {
        throw new Error(`Failed to generate CLAUDE.md: ${e instanceof Error ? e.message : String(e)}`);
    }
    // 6. 写入文件
    const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
    const path = await Promise.resolve().then(() => __importStar(require('path')));
    const resolvedPath = path.resolve(options.output);
    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
    await fs.writeFile(resolvedPath, content, 'utf-8');
    return resolvedPath;
}
//# sourceMappingURL=index.js.map