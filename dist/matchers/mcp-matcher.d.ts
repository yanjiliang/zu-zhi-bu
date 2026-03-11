import { MCPServer, ProjectAnalysis, UserSelections } from '../types';
/**
 * MCP 匹配器接口
 * 从 MCP 注册表中匹配适合项目的 MCP 服务器
 */
export interface IMCPMatcher {
    /**
     * 加载 MCP 注册表数据
     */
    loadRegistry(): Promise<void>;
    /**
     * 根据项目分析匹配推荐的 MCP 服务器
     * @param analysis 项目分析结果
     * @param selections 用户已选择的技术栈
     * @returns 推荐的 MCP 服务器列表（按相关度排序）
     */
    match(analysis: ProjectAnalysis, selections: Partial<UserSelections>): Promise<MCPServer[]>;
    /**
     * 交互式让用户选择要启用的 MCP 服务器
     * 当前为 pass-through 实现，直接返回推荐列表。
     * 未来可能实现交互式选择（CLI 层 UI）。
     * @param recommended 推荐的 MCP 服务器列表
     * @returns 用户选择的 MCP 服务器列表
     */
    promptSelection(recommended: MCPServer[]): Promise<MCPServer[]>;
}
//# sourceMappingURL=mcp-matcher.d.ts.map