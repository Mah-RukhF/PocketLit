// src/utils/DocumentProcessor.js - Document processing utilities for user uploads
import RNFS from 'react-native-fs';
import XLSX from 'xlsx';

class DocumentProcessor {
  constructor() {
    this.supportedTypes = [
      'text/plain',
      'application/json',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel' // .xls
      // 'application/pdf' - Not supported yet
    ];
  }

  // Check if file type is supported
  isSupportedType(mimeType) {
    return this.supportedTypes.includes(mimeType);
  }

  // Process document based on type
  async processDocument(documentUri, mimeType, fileName) {
    try {
      console.log(`📄 Processing document: ${fileName} (${mimeType})`);

      if (!this.isSupportedType(mimeType)) {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }

      let content = '';
      let title = fileName || 'Untitled Document';

      switch (mimeType) {
        case 'text/plain':
          content = await this.processTextFile(documentUri);
          break;
        case 'application/json':
          content = await this.processJsonFile(documentUri);
          break;
        case 'text/csv':
          content = await this.processCsvFile(documentUri);
          break;
        // PDF processing is not yet implemented
        // case 'application/pdf':
        //  content = await this.processPdfFile(documentUri);
        //  break;
        case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
        case 'application/vnd.ms-excel':
          content = await this.processExcelFile(documentUri);
          break;
        default:
          throw new Error(`Unsupported file type: ${mimeType}`);
      }

      // Basic content validation
      if (!content || content.trim().length === 0) {
        throw new Error('Document appears to be empty');
      }

      // Chunk content if it's too large (optional)
      const chunks = this.chunkContent(content);

      return {
        title,
        content,
        chunks,
        type: mimeType,
        source: fileName,
        processedAt: new Date().toISOString(),
        wordCount: content.split(/\s+/).length,
        characterCount: content.length
      };

    } catch (error) {
      console.error(`❌ Failed to process document ${fileName}:`, error);
      throw error;
    }
  }

  // Process PDF file
  async processPdfFile(uri) {
  try {
    console.log('📄 Processing PDF file with PDFLib...');
    
    // Better way to inspect PDFLib structure
    console.log('📋 PDFLib object:', PDFLib);
    console.log('📋 PDFLib type:', typeof PDFLib);
    
    // Check if PDFLib has the method we expect
    if (PDFLib && typeof PDFLib.getTextFromPDF === 'function') {
      console.log('✅ PDFLib.getTextFromPDF method found');
    } else {
      console.log('❌ PDFLib.getTextFromPDF method not found');
      console.log('📋 Available methods:', Object.getOwnPropertyNames(PDFLib));
    }
    
    // Try to extract text using react-native-pdf-lib
    let pdfText = null;
    
    try {
      pdfText = await PDFLib.getTextFromPDF(uri);
      console.log('📋 PDFLib response type:', typeof pdfText);
      console.log('📋 PDFLib response value:', pdfText);
    } catch (pdfLibError) {
      console.log('❌ PDFLib.getTextFromPDF error:', pdfLibError.message);
      throw pdfLibError;
    }
    
    if (pdfText && typeof pdfText === 'string' && pdfText.trim().length > 0) {
      console.log(`✅ Successfully extracted ${pdfText.length} characters from PDF`);
      return pdfText.trim();
    } else {
      throw new Error('No text content found in PDF or invalid response');
    }
    
  } catch (error) {
    console.warn('⚠️ PDFLib extraction failed, trying alternative approach:', error.message);
    
    // Alternative approach: Check if we can get file info first
    try {
      const fileInfo = await RNFS.stat(uri);
      console.log('📋 File info:', fileInfo);
      
      // Don't try to read PDF as UTF-8 - it's binary data
      // Instead, return a meaningful message
      const fileName = uri.split('/').pop() || 'Unknown';
      const fileSizeKB = Math.round(fileInfo.size / 1024);
      
      return `PDF Document: ${fileName} (${fileSizeKB}KB)

Note: Could not extract text from this PDF file. This may be due to:
- The PDF contains scanned images rather than selectable text
- The PDF uses unsupported text encoding
- The PDF is password protected
- The react-native-pdf-lib library configuration issue

Suggestions:
1. Try converting the PDF to text using an online converter
2. Use OCR software if it's a scanned document
3. Check if the PDF has selectable text in a PDF viewer

File processed at: ${new Date().toISOString()}`;
      
    } catch (fallbackError) {
      console.warn('⚠️ Could not get file info:', fallbackError.message);
      
      // Final fallback
      const fileName = uri.split('/').pop() || 'Unknown';
      return `PDF Document: ${fileName}

Note: Could not process this PDF file. Please ensure:
- The file exists and is accessible
- The file is a valid PDF format
- You have read permissions for the file

Error details: ${error.message}

Processed at: ${new Date().toISOString()}`;
    }
  }
}

// Alternative PDF processing method using different approach
async processPdfFileAlternative(uri) {
  try {
    console.log('📄 Processing PDF file - Alternative method...');
    
    // Check if react-native-pdf-lib is properly imported and configured
    if (!PDFLib) {
      throw new Error('PDFLib is not available - check import and installation');
    }
    
    // Try different PDFLib methods if available
    const availableMethods = Object.getOwnPropertyNames(PDFLib);
    console.log('📋 Available PDFLib methods:', availableMethods);
    
    // Check for common method names
    const possibleMethods = ['getTextFromPDF', 'extractText', 'getText', 'readPDF'];
    let workingMethod = null;
    
    for (const method of possibleMethods) {
      if (typeof PDFLib[method] === 'function') {
        console.log(`✅ Found working method: ${method}`);
        workingMethod = method;
        break;
      }
    }
    
    if (!workingMethod) {
      throw new Error('No suitable PDF text extraction method found');
    }
    
    // Use the found method
    const pdfText = await PDFLib[workingMethod](uri);
    
    if (pdfText && typeof pdfText === 'string' && pdfText.trim().length > 0) {
      console.log(`✅ Successfully extracted ${pdfText.length} characters from PDF`);
      return pdfText.trim();
    } else {
      throw new Error('No readable text content found in PDF');
    }
    
  } catch (error) {
    console.error('❌ Alternative PDF processing failed:', error.message);
    
    // Return informative placeholder
    const fileName = uri.split('/').pop() || 'Unknown PDF';
    return `PDF Document: ${fileName}

Status: Text extraction failed
Error: ${error.message}

This PDF may contain:
- Scanned images without OCR text layer
- Encrypted or protected content
- Unsupported text encoding
- Complex formatting that prevents text extraction

Processed at: ${new Date().toISOString()}`;
  }
}

// Debug helper method to inspect PDFLib
debugPDFLib() {
  console.log('=== PDFLib Debug Info ===');
  console.log('PDFLib exists:', !!PDFLib);
  console.log('PDFLib type:', typeof PDFLib);
  console.log('PDFLib constructor:', PDFLib.constructor.name);
  
  if (PDFLib) {
    console.log('PDFLib keys:', Object.keys(PDFLib));
    console.log('PDFLib own properties:', Object.getOwnPropertyNames(PDFLib));
    console.log('PDFLib prototype:', Object.getPrototypeOf(PDFLib));
  }
  
  // Check if it's a default export
  if (PDFLib.default) {
    console.log('PDFLib.default exists:', !!PDFLib.default);
    console.log('PDFLib.default type:', typeof PDFLib.default);
    console.log('PDFLib.default keys:', Object.keys(PDFLib.default));
  }
}

  // Process Excel file
  async processExcelFile(uri) {
    try {
      console.log('📊 Processing Excel file...');
      
      // Read the file as base64
      const fileData = await RNFS.readFile(uri, 'base64');
      
      // Parse with XLSX
      const workbook = XLSX.read(fileData, { type: 'base64' });
      
      let extractedText = '';
      
      // Process each worksheet
      workbook.SheetNames.forEach(sheetName => {
        console.log(`📋 Processing sheet: ${sheetName}`);
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert sheet to JSON for better text extraction
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        extractedText += `\n=== Sheet: ${sheetName} ===\n`;
        
        // Process each row
        jsonData.forEach((row, index) => {
          if (row.length > 0) {
            const rowData = row.filter(cell => cell !== null && cell !== undefined && cell !== '');
            if (rowData.length > 0) {
              extractedText += `Row ${index + 1}: ${rowData.join(' | ')}\n`;
            }
          }
        });
      });
      
      if (extractedText.trim().length === 0) {
        throw new Error('No readable content found in Excel file');
      }
      
      console.log(`✅ Extracted ${extractedText.length} characters from Excel file`);
      return extractedText.trim();
    } catch (error) {
      throw new Error(`Failed to process Excel file: ${error.message}`);
    }
  }

  // Process plain text file
  async processTextFile(uri) {
    try {
      const content = await RNFS.readFile(uri, 'utf8');
      return content;
    } catch (error) {
      throw new Error(`Failed to read text file: ${error.message}`);
    }
  }

  // Process JSON file
  async processJsonFile(uri) {
    try {
      const jsonContent = await RNFS.readFile(uri, 'utf8');
      const parsed = JSON.parse(jsonContent);
      
      // Convert JSON to readable text format
      return this.jsonToText(parsed);
    } catch (error) {
      throw new Error(`Failed to process JSON file: ${error.message}`);
    }
  }

  // Process CSV file
  async processCsvFile(uri) {
    try {
      const csvContent = await RNFS.readFile(uri, 'utf8');
      return this.csvToText(csvContent);
    } catch (error) {
      throw new Error(`Failed to process CSV file: ${error.message}`);
    }
  }

  // Convert JSON to readable text
  jsonToText(jsonObj, prefix = '') {
    let text = '';
    
    if (Array.isArray(jsonObj)) {
      jsonObj.forEach((item, index) => {
        text += `${prefix}Item ${index + 1}:\n`;
        text += this.jsonToText(item, prefix + '  ') + '\n';
      });
    } else if (typeof jsonObj === 'object' && jsonObj !== null) {
      Object.entries(jsonObj).forEach(([key, value]) => {
        if (typeof value === 'object') {
          text += `${prefix}${key}:\n`;
          text += this.jsonToText(value, prefix + '  ') + '\n';
        } else {
          text += `${prefix}${key}: ${value}\n`;
        }
      });
    } else {
      text += `${prefix}${jsonObj}\n`;
    }
    
    return text;
  }

  // Convert CSV to readable text
  csvToText(csvContent) {
    const lines = csvContent.split('\n').filter(line => line.trim());
    if (lines.length === 0) return '';

    let text = '';
    const headers = this.parseCsvLine(lines[0]);
    
    text += `CSV Data with ${headers.length} columns:\n`;
    text += `Headers: ${headers.join(', ')}\n\n`;

    // Process data rows
    for (let i = 1; i < Math.min(lines.length, 101); i++) { // Limit to first 100 rows
      const values = this.parseCsvLine(lines[i]);
      text += `Row ${i}:\n`;
      
      headers.forEach((header, index) => {
        const value = values[index] || '';
        text += `  ${header}: ${value}\n`;
      });
      text += '\n';
    }

    if (lines.length > 101) {
      text += `... and ${lines.length - 101} more rows\n`;
    }

    return text;
  }

  // Simple CSV line parser (handles basic cases)
  parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  // Chunk content into smaller pieces for better RAG performance
  chunkContent(content, maxChunkSize = 1000, overlap = 100) {
    if (content.length <= maxChunkSize) {
      return [content];
    }

    const chunks = [];
    let start = 0;

    while (start < content.length) {
      let end = Math.min(start + maxChunkSize, content.length);
      
      // Try to break at sentence boundaries
      if (end < content.length) {
        const lastSentence = content.lastIndexOf('.', end);
        const lastNewline = content.lastIndexOf('\n', end);
        const breakPoint = Math.max(lastSentence, lastNewline);
        
        if (breakPoint > start + maxChunkSize * 0.5) {
          end = breakPoint + 1;
        }
      }

      chunks.push(content.substring(start, end).trim());
      start = Math.max(start + maxChunkSize - overlap, end);
    }

    return chunks.filter(chunk => chunk.length > 0);
  }

  // Get supported file extensions
  getSupportedExtensions() {
    return {
      'text/plain': ['.txt', '.md', '.log'],
      'application/json': ['.json'],
      'text/csv': ['.csv'],
      //'application/pdf': ['.pdf'], // Not supported yet
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    };
  }

  // Validate file size (limit to reasonable sizes for mobile processing)
  validateFileSize(fileSize, maxSizeMB = 10) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (fileSize > maxSizeBytes) {
      throw new Error(`File size (${Math.round(fileSize / 1024 / 1024)}MB) exceeds limit of ${maxSizeMB}MB`);
    }
    return true;
  }
}

export default new DocumentProcessor();
