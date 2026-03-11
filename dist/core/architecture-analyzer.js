"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArchitectureAnalyzer = exports.DEFAULT_ANALYZER_CONFIG = void 0;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
/**
 * 默认分析器配置
 */
exports.DEFAULT_ANALYZER_CONFIG = {
    model: 'claude-sonnet-4-20250514',
    maxTokens: 4096,
};
const ANALYSIS_SYSTEM_PROMPT = `你是一个资深软件架构师。你的任务是分析产品需求文档，输出结构化的项目分析结果。

你必须严格输出 JSON 格式，不要包含任何额外的文字或 markdown 标记。

输出的 JSON 结构如下：
{
  "projectName": "项目名称",
  "description": "项目简短描述（1-2句话）",
  "projectType": "web|mobile|cli|api|library|fullstack|other",
  "features": [
    {
      "name": "功能名称",
      "description": "功能描述",
      "priority": "high|medium|low"
    }
  ],
  "complexity": "simple|medium|complex|enterprise",
  "architectureOptions": [
    {
      "name": "架构名称",
      "description": "架构描述",
      "pros": ["优点1", "优点2"],
      "cons": ["缺点1", "缺点2"],
      "recommended": true/false,
      "bestFor": "适用场景描述"
    }
  ],
  "recommendedStack": {
    "frontend": [
      {
        "name": "技术名称",
        "category": "frontend",
        "description": "描述",
        "pros": ["优点"],
        "cons": ["缺点"],
        "recommended": true/false
      }
    ],
    "backend": [...],
    "database": [...],
    "deployment": [...],
    "testing": [...]
  },
  "technicalRequirements": ["技术需求1", "技术需求2"]
}

规则：
1. architectureOptions 提供 2-3 个架构方案，其中一个标记为 recommended
2. 每个技术栈类别提供 2-3 个选项，其中一个标记为 recommended
3. features 按优先级排序，high 在前
4. 根据文档内容合理判断 complexity
5. technicalRequirements 列出关键的技术需求（如性能要求、安全需求等）
6. 只输出 JSON，不要包含其他内容`;
/**
 * 架构分析器实现
 * 使用 Claude API 分析产品文档，生成项目分析结果
 */
class ArchitectureAnalyzer {
    client;
    config;
    constructor(apiKeyOrClient, config) {
        if (apiKeyOrClient instanceof sdk_1.default) {
            this.client = apiKeyOrClient;
        }
        else {
            this.client = new sdk_1.default(apiKeyOrClient ? { apiKey: apiKeyOrClient } : undefined);
        }
        this.config = { ...exports.DEFAULT_ANALYZER_CONFIG, ...config };
    }
    /**
     * 分析产品文档，生成项目分析结果
     */
    async analyze(document) {
        const documentSummary = this.buildDocumentSummary(document);
        const response = await this.client.messages.create({
            model: this.config.model,
            max_tokens: this.config.maxTokens,
            system: ANALYSIS_SYSTEM_PROMPT,
            messages: [
                {
                    role: 'user',
                    content: `请分析以下产品需求文档，输出 JSON 格式的项目分析结果：\n\n---\n\n${documentSummary}`,
                },
            ],
        });
        const textContent = response.content.find((c) => c.type === 'text');
        if (!textContent || textContent.type !== 'text') {
            throw new Error('Failed to get text response from Claude API');
        }
        const jsonText = this.extractJSON(textContent.text);
        let parsed;
        try {
            parsed = JSON.parse(jsonText);
        }
        catch (e) {
            const preview = jsonText.slice(0, 200);
            throw new Error(`Failed to parse JSON from API response: ${e instanceof Error ? e.message : String(e)}\nResponse preview: ${preview}`);
        }
        this.validateAnalysisResult(parsed);
        return parsed;
    }
    /**
     * 校验 API 返回的分析结果是否包含必需字段
     */
    validateAnalysisResult(data) {
        if (typeof data !== 'object' || data === null) {
            throw new Error('Analysis result is not an object');
        }
        const obj = data;
        const requiredFields = ['projectType', 'features', 'architectureOptions', 'recommendedStack'];
        const missingFields = requiredFields.filter((field) => !(field in obj));
        if (missingFields.length > 0) {
            throw new Error(`Analysis result is missing required fields: ${missingFields.join(', ')}`);
        }
        if (!Array.isArray(obj.features)) {
            throw new Error('Analysis result "features" must be an array');
        }
        if (!Array.isArray(obj.architectureOptions)) {
            throw new Error('Analysis result "architectureOptions" must be an array');
        }
        if (typeof obj.recommendedStack !== 'object' || obj.recommendedStack === null) {
            throw new Error('Analysis result "recommendedStack" must be an object');
        }
    }
    /**
     * 构建发送给 API 的文档摘要
     */
    buildDocumentSummary(document) {
        const parts = [];
        const MAX_TOTAL_LENGTH = 30000;
        if (document.title) {
            parts.push(`# ${document.title}\n`);
        }
        if (document.sections.length > 0) {
            let totalLength = parts.join('\n').length;
            for (const section of document.sections) {
                const prefix = '#'.repeat(Math.min(section.level + 1, 6));
                const sectionParts = [];
                if (section.heading) {
                    sectionParts.push(`${prefix} ${section.heading}`);
                }
                if (section.content) {
                    sectionParts.push(section.content);
                }
                sectionParts.push('');
                const sectionText = sectionParts.join('\n');
                if (totalLength + sectionText.length > MAX_TOTAL_LENGTH) {
                    parts.push('\n[... 内容已截断 ...]');
                    break;
                }
                parts.push(sectionText);
                totalLength += sectionText.length;
            }
        }
        else {
            // 如果没有章节，直接使用原始内容（截断到合理长度）
            const maxLength = 8000;
            const content = document.rawContent.length > maxLength
                ? document.rawContent.slice(0, maxLength) + '\n\n[... 内容已截断 ...]'
                : document.rawContent;
            parts.push(content);
        }
        return parts.join('\n');
    }
    /**
     * 从响应文本中提取 JSON
     */
    extractJSON(text) {
        // 尝试直接解析
        const trimmed = text.trim();
        if (trimmed.startsWith('{')) {
            return trimmed;
        }
        // 尝试从 markdown code block 中提取
        const codeBlockMatch = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
        if (codeBlockMatch) {
            return codeBlockMatch[1].trim();
        }
        // 尝试找到第一个 { 和最后一个 }
        const firstBrace = trimmed.indexOf('{');
        const lastBrace = trimmed.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            return trimmed.slice(firstBrace, lastBrace + 1);
        }
        throw new Error('Failed to extract JSON from API response');
    }
}
exports.ArchitectureAnalyzer = ArchitectureAnalyzer;
//# sourceMappingURL=architecture-analyzer.js.map