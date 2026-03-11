import { ProductDocument, DocumentFormat } from '../types';
/**
 * 文档解析器接口
 */
export interface IDocumentParser {
    parse(input: string): Promise<ProductDocument>;
    detectFormat(filePath: string): DocumentFormat;
    isSupported(filePath: string): boolean;
}
/**
 * 支持的文件扩展名到格式的映射
 */
export declare const FORMAT_MAP: Record<string, DocumentFormat>;
/**
 * 文档解析器实现
 * 支持 Markdown、PDF、HTML、纯文本格式的解析
 */
export declare class DocumentParser implements IDocumentParser {
    /**
     * 自动检测格式并解析文档
     */
    parse(input: string): Promise<ProductDocument>;
    /**
     * 检测文档格式
     */
    detectFormat(filePath: string): DocumentFormat;
    /**
     * 检查是否支持该文件格式
     */
    isSupported(filePath: string): boolean;
    /**
     * 解析 Markdown 文件
     */
    parseMarkdown(filePath: string): Promise<ProductDocument>;
    /**
     * 解析 PDF 文件
     */
    parsePDF(filePath: string): Promise<ProductDocument>;
    /**
     * 解析 URL（HTML 页面）
     */
    parseURL(url: string): Promise<ProductDocument>;
    /**
     * 检查是否为内网/私有地址
     */
    private isPrivateHost;
    /**
     * 解析 HTML 文件
     */
    parseHTML(filePath: string): Promise<ProductDocument>;
    /**
     * 解析纯文本文件
     */
    parseText(filePath: string): Promise<ProductDocument>;
    /**
     * 解析 HTML 内容
     */
    private parseHTMLContent;
    /**
     * 从 Markdown 内容提取章节
     */
    private extractMarkdownSections;
    /**
     * 从纯文本提取章节（基于空行分段）
     */
    private extractPlainTextSections;
    /**
     * 从章节中提取文档标题
     */
    private extractTitle;
}
//# sourceMappingURL=document-parser.d.ts.map