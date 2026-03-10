/**
 * DocumentParser 实现
 * TODO: Task #3 由 backend-dev 实现完整逻辑
 */
import { ProductDocument, DocumentFormat } from '../types';
import { IDocumentParser } from './document-parser';
export declare class DocumentParser implements IDocumentParser {
    parse(filePath: string): Promise<ProductDocument>;
    detectFormat(filePath: string): DocumentFormat;
    isSupported(filePath: string): boolean;
}
//# sourceMappingURL=document-parser-impl.d.ts.map