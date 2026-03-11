import { MCPServer, ProjectAnalysis, UserSelections } from '../types';
import { IMCPMatcher } from './mcp-matcher';
/**
 * MCPMatcher 实现
 * 基于项目类型、技术栈标签和功能需求匹配 MCP 服务器
 */
export declare class MCPMatcher implements IMCPMatcher {
    private servers;
    private registryPath;
    private loadingPromise;
    constructor(registryPath?: string);
    /**
     * 从 JSON 文件加载 MCP 注册表
     */
    loadRegistry(): Promise<void>;
    private _doLoadRegistry;
    /**
     * 根据项目分析和用户选择匹配推荐的 MCP 服务器
     */
    match(analysis: ProjectAnalysis, selections: Partial<UserSelections>): Promise<MCPServer[]>;
    /**
     * 直接返回推荐列表（交互式选择由 CLI 层处理）
     */
    promptSelection(recommended: MCPServer[]): Promise<MCPServer[]>;
    /**
     * 为单个 MCP 服务器计算匹配分数
     */
    private scoreServer;
    /**
     * 从用户选择中提取技术名称
     */
    private extractTechNames;
    /**
     * 从分析结果中提取功能关键词
     */
    private extractFeatureKeywords;
}
//# sourceMappingURL=mcp-matcher-impl.d.ts.map