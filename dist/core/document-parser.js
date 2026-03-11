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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentParser = exports.FORMAT_MAP = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const cheerio = __importStar(require("cheerio"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const types_1 = require("../types");
/**
 * 支持的文件扩展名到格式的映射
 */
exports.FORMAT_MAP = {
    '.md': types_1.DocumentFormat.Markdown,
    '.markdown': types_1.DocumentFormat.Markdown,
    '.pdf': types_1.DocumentFormat.PDF,
    '.html': types_1.DocumentFormat.HTML,
    '.htm': types_1.DocumentFormat.HTML,
    '.txt': types_1.DocumentFormat.PlainText,
};
/**
 * 文档解析器实现
 * 支持 Markdown、PDF、HTML、纯文本格式的解析
 */
class DocumentParser {
    /**
     * 自动检测格式并解析文档
     */
    async parse(input) {
        // 检测是否为 URL
        if (input.startsWith('http://') || input.startsWith('https://')) {
            return this.parseURL(input);
        }
        const format = this.detectFormat(input);
        switch (format) {
            case types_1.DocumentFormat.Markdown:
                return this.parseMarkdown(input);
            case types_1.DocumentFormat.PDF:
                return this.parsePDF(input);
            case types_1.DocumentFormat.HTML:
                return this.parseHTML(input);
            case types_1.DocumentFormat.PlainText:
                return this.parseText(input);
            default:
                throw new Error(`Unsupported format for file: ${input}`);
        }
    }
    /**
     * 检测文档格式
     */
    detectFormat(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const format = exports.FORMAT_MAP[ext];
        if (!format) {
            throw new Error(`Unsupported file extension: ${ext}`);
        }
        return format;
    }
    /**
     * 检查是否支持该文件格式
     */
    isSupported(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext in exports.FORMAT_MAP;
    }
    /**
     * 解析 Markdown 文件
     */
    async parseMarkdown(filePath) {
        const rawContent = await fs.readFile(filePath, 'utf-8');
        const sections = this.extractMarkdownSections(rawContent);
        const title = this.extractTitle(sections, rawContent);
        return {
            title,
            rawContent,
            format: types_1.DocumentFormat.Markdown,
            sections,
            metadata: {
                filePath,
                fileSize: String(Buffer.byteLength(rawContent, 'utf-8')),
            },
        };
    }
    /**
     * 解析 PDF 文件
     */
    async parsePDF(filePath) {
        const buffer = await fs.readFile(filePath);
        const data = await (0, pdf_parse_1.default)(buffer);
        const rawContent = data.text;
        const sections = this.extractPlainTextSections(rawContent);
        const title = this.extractTitle(sections, rawContent);
        return {
            title,
            rawContent,
            format: types_1.DocumentFormat.PDF,
            sections,
            metadata: {
                filePath,
                pageCount: String(data.numpages),
            },
        };
    }
    /**
     * 解析 URL（HTML 页面）
     */
    async parseURL(url) {
        // URL 安全校验
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error(`Unsupported URL scheme: ${parsed.protocol} (only http/https allowed)`);
        }
        const hostname = parsed.hostname.toLowerCase();
        if (this.isPrivateHost(hostname)) {
            throw new Error(`Access to private/internal addresses is not allowed: ${hostname}`);
        }
        // 使用 AbortController 设置 30 秒超时
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) {
                throw new Error(`Failed to fetch URL: ${url} (${response.status})`);
            }
            // 检查响应大小（10MB 限制）
            const contentLength = response.headers.get('content-length');
            const MAX_SIZE = 10 * 1024 * 1024;
            if (contentLength && parseInt(contentLength, 10) > MAX_SIZE) {
                throw new Error(`Response too large: ${contentLength} bytes (limit: ${MAX_SIZE} bytes)`);
            }
            const html = await response.text();
            return this.parseHTMLContent(html, { sourceUrl: url });
        }
        finally {
            clearTimeout(timeout);
        }
    }
    /**
     * 检查是否为内网/私有地址
     */
    isPrivateHost(hostname) {
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
            return true;
        }
        // 检查私有 IP 段
        const parts = hostname.split('.').map(Number);
        if (parts.length === 4 && parts.every((p) => !isNaN(p))) {
            // 10.x.x.x
            if (parts[0] === 10)
                return true;
            // 172.16.0.0 - 172.31.255.255
            if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
                return true;
            // 192.168.x.x
            if (parts[0] === 192 && parts[1] === 168)
                return true;
            // 169.254.x.x (link-local)
            if (parts[0] === 169 && parts[1] === 254)
                return true;
        }
        return false;
    }
    /**
     * 解析 HTML 文件
     */
    async parseHTML(filePath) {
        const html = await fs.readFile(filePath, 'utf-8');
        return this.parseHTMLContent(html, { filePath });
    }
    /**
     * 解析纯文本文件
     */
    async parseText(filePath) {
        const rawContent = await fs.readFile(filePath, 'utf-8');
        const sections = this.extractPlainTextSections(rawContent);
        const title = this.extractTitle(sections, rawContent);
        return {
            title,
            rawContent,
            format: types_1.DocumentFormat.PlainText,
            sections,
            metadata: { filePath },
        };
    }
    /**
     * 解析 HTML 内容
     */
    parseHTMLContent(html, metadata) {
        const $ = cheerio.load(html);
        // 移除 script 和 style 标签
        $('script, style').remove();
        const sections = [];
        $('h1, h2, h3, h4, h5, h6').each((_, el) => {
            const $el = $(el);
            const tagName = el.tagName.toLowerCase();
            const level = parseInt(tagName.charAt(1), 10);
            const heading = $el.text().trim();
            // 收集该标题后到下一个同级或更高级标题之间的内容
            let content = '';
            let next = $el.next();
            while (next.length > 0) {
                const nextTag = next[0].tagName?.toLowerCase();
                if (nextTag && /^h[1-6]$/.test(nextTag)) {
                    const nextLevel = parseInt(nextTag.charAt(1), 10);
                    if (nextLevel <= level)
                        break;
                }
                content += next.text().trim() + '\n';
                next = next.next();
            }
            sections.push({ heading, level, content: content.trim() });
        });
        const title = $('title').text().trim() ||
            $('h1').first().text().trim() ||
            'Untitled Document';
        const rawContent = $('body').text().trim();
        return {
            title,
            rawContent,
            format: types_1.DocumentFormat.HTML,
            sections,
            metadata,
        };
    }
    /**
     * 从 Markdown 内容提取章节
     */
    extractMarkdownSections(content) {
        const sections = [];
        const lines = content.split('\n');
        let currentHeading = '';
        let currentLevel = 0;
        let currentContent = [];
        for (const line of lines) {
            const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (headingMatch) {
                // 保存前一个章节
                if (currentHeading || currentContent.length > 0) {
                    sections.push({
                        heading: currentHeading,
                        level: currentLevel,
                        content: currentContent.join('\n').trim(),
                    });
                }
                currentLevel = headingMatch[1].length;
                currentHeading = headingMatch[2].trim();
                currentContent = [];
            }
            else {
                currentContent.push(line);
            }
        }
        // 保存最后一个章节
        if (currentHeading || currentContent.length > 0) {
            sections.push({
                heading: currentHeading,
                level: currentLevel,
                content: currentContent.join('\n').trim(),
            });
        }
        return sections;
    }
    /**
     * 从纯文本提取章节（基于空行分段）
     */
    extractPlainTextSections(content) {
        const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim());
        return paragraphs.map((paragraph, index) => {
            const lines = paragraph.trim().split('\n');
            const firstLine = lines[0].trim();
            const rest = lines.slice(1).join('\n').trim();
            return {
                heading: firstLine.length < 100 ? firstLine : `Section ${index + 1}`,
                level: 1,
                content: firstLine.length < 100 ? rest : paragraph.trim(),
            };
        });
    }
    /**
     * 从章节中提取文档标题
     */
    extractTitle(sections, rawContent) {
        // 优先使用 h1 标题
        const h1 = sections.find((s) => s.level === 1);
        if (h1?.heading)
            return h1.heading;
        // 使用第一个有标题的章节
        const firstWithHeading = sections.find((s) => s.heading);
        if (firstWithHeading?.heading)
            return firstWithHeading.heading;
        // 使用第一行非空文本
        const firstLine = rawContent.split('\n').find((l) => l.trim());
        if (firstLine)
            return firstLine.trim().slice(0, 100);
        return 'Untitled Document';
    }
}
exports.DocumentParser = DocumentParser;
//# sourceMappingURL=document-parser.js.map