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
exports.DocumentParser = void 0;
/**
 * DocumentParser 实现
 * TODO: Task #3 由 backend-dev 实现完整逻辑
 */
const types_1 = require("../types");
class DocumentParser {
    async parse(filePath) {
        const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
        const path = await Promise.resolve().then(() => __importStar(require('path')));
        const isUrl = filePath.startsWith('http://') || filePath.startsWith('https://');
        const format = this.detectFormat(filePath);
        let rawContent;
        if (isUrl) {
            const response = await fetch(filePath);
            rawContent = await response.text();
        }
        else {
            rawContent = await fs.readFile(path.resolve(filePath), 'utf-8');
        }
        return {
            title: isUrl ? filePath : path.basename(filePath),
            rawContent,
            format,
            sections: [{ heading: 'Content', level: 1, content: rawContent }],
            metadata: { charCount: String(rawContent.length) },
        };
    }
    detectFormat(filePath) {
        if (filePath.startsWith('http'))
            return types_1.DocumentFormat.HTML;
        if (filePath.endsWith('.md') || filePath.endsWith('.markdown'))
            return types_1.DocumentFormat.Markdown;
        if (filePath.endsWith('.pdf'))
            return types_1.DocumentFormat.PDF;
        if (filePath.endsWith('.html') || filePath.endsWith('.htm'))
            return types_1.DocumentFormat.HTML;
        return types_1.DocumentFormat.PlainText;
    }
    isSupported(filePath) {
        const supportedExts = ['.md', '.markdown', '.pdf', '.html', '.htm', '.txt'];
        const isUrl = filePath.startsWith('http://') || filePath.startsWith('https://');
        return isUrl || supportedExts.some(ext => filePath.endsWith(ext));
    }
}
exports.DocumentParser = DocumentParser;
//# sourceMappingURL=document-parser-impl.js.map