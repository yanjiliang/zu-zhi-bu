import Anthropic from '@anthropic-ai/sdk';
import { ProductDocument, ProjectAnalysis } from '../types';
/**
 * 架构分析器接口
 */
export interface IArchitectureAnalyzer {
    analyze(document: ProductDocument): Promise<ProjectAnalysis>;
}
/**
 * 分析器配置
 */
export interface AnalyzerConfig {
    apiKey: string;
    model: string;
    maxTokens: number;
}
/**
 * 默认分析器配置
 */
export declare const DEFAULT_ANALYZER_CONFIG: Omit<AnalyzerConfig, 'apiKey'>;
/**
 * 架构分析器实现
 * 使用 Claude API 分析产品文档，生成项目分析结果
 */
export declare class ArchitectureAnalyzer implements IArchitectureAnalyzer {
    private client;
    private config;
    constructor(apiKeyOrClient?: string | Anthropic, config?: Partial<Omit<AnalyzerConfig, 'apiKey'>>);
    /**
     * 分析产品文档，生成项目分析结果
     */
    analyze(document: ProductDocument): Promise<ProjectAnalysis>;
    /**
     * 校验 API 返回的分析结果是否包含必需字段
     */
    private validateAnalysisResult;
    /**
     * 构建发送给 API 的文档摘要
     */
    private buildDocumentSummary;
    /**
     * 从响应文本中提取 JSON
     */
    private extractJSON;
}
//# sourceMappingURL=architecture-analyzer.d.ts.map