import { ClaudeMdConfig, ClaudeMdSection } from '../types';
/**
 * CLAUDE.md 生成器接口
 * 根据分析结果和用户选择生成最终的 CLAUDE.md 文件
 */
export interface IClaudeMdGenerator {
    /**
     * 生成 CLAUDE.md 文件内容
     * @param config 生成配置
     * @returns 生成的 CLAUDE.md 内容
     */
    generate(config: ClaudeMdConfig): Promise<string>;
    /**
     * 构建各个章节
     * @param config 生成配置
     * @returns 有序的章节列表
     */
    buildSections(config: ClaudeMdConfig): Promise<ClaudeMdSection[]>;
    /**
     * 将章节组装为最终的 Markdown 内容
     * @param sections 章节列表
     * @returns Markdown 字符串
     */
    assembleSections(sections: ClaudeMdSection[]): string;
    /**
     * 写入 CLAUDE.md 到指定路径
     * @param content CLAUDE.md 内容
     * @param outputPath 输出路径
     */
    writeToFile(content: string, outputPath: string): Promise<void>;
}
//# sourceMappingURL=claude-md-generator.d.ts.map