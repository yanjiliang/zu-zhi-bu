import { ClaudeMdConfig, ClaudeMdSection } from '../types';
import { IClaudeMdGenerator } from './claude-md-generator';
/**
 * CLAUDE.md 生成器实现
 * 根据项目分析结果和用户选择生成结构完整的 CLAUDE.md 文件
 */
export declare class ClaudeMdGenerator implements IClaudeMdGenerator {
    /**
     * 生成 CLAUDE.md 文件内容，可选写入文件
     */
    generate(config: ClaudeMdConfig): Promise<string>;
    /**
     * 构建各个章节
     */
    buildSections(config: ClaudeMdConfig): Promise<ClaudeMdSection[]>;
    /**
     * 将章节组装为最终的 Markdown 内容
     */
    assembleSections(sections: ClaudeMdSection[]): string;
    /**
     * 写入 CLAUDE.md 到指定路径
     */
    writeToFile(content: string, outputPath: string): Promise<void>;
    private buildProjectOverview;
    private buildArchitectureSection;
    private buildTechStackSection;
    private buildFeaturesSection;
    private buildDevEnvironmentSection;
    private buildMcpSection;
    private buildSkillsSection;
    private buildCodingConventions;
    private buildCommandsSection;
    private buildNotesSection;
    private getProjectTypeLabel;
    private getProjectStructureHint;
}
//# sourceMappingURL=claude-md-generator-impl.d.ts.map