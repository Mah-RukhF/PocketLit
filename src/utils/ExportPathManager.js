// src/utils/ExportPathManager.js
// Manages organized export paths for experiment data

import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

/**
 * ExportPathManager - Auto-organizes experiment exports into subdirectories
 *
 * Structure (Android - Downloads folder for easy access):
 * /storage/emulated/0/Download/PocketLit/experiments/
 *   ├── performance/<model>/<quantization>/   (organized by model)
 *   └── quality/                              (flat, filenames are explicit)
 *
 * Structure (iOS - Documents folder):
 * /var/mobile/.../Documents/PocketLit/experiments/
 *   ├── performance/<model>/<quantization>/
 *   └── quality/
 */
class ExportPathManager {
  constructor() {
    // Use Downloads folder on Android for easy user access
    // Use Documents folder on iOS (can be accessed via Files app if app enables file sharing)
    const basePath = Platform.OS === 'android'
      ? RNFS.DownloadDirectoryPath
      : RNFS.DocumentDirectoryPath;

    this.baseExportPath = `${basePath}/PocketLit/experiments`;
  }

  /**
   * Get organized export path for performance experiments
   *
   * @param {string} modelName - e.g., "Qwen2.5-0.5B-Instruct"
   * @param {string} quantization - e.g., "Q8_0.gguf"
   * @returns {Promise<string>} - Full directory path
   */
  async getSystemLevelPath(modelName, quantization) {
    // Clean model name (remove spaces, special chars)
    const cleanModel = modelName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-_.]/g, '');

    // Clean quantization (remove .gguf extension)
    const cleanQuant = quantization.replace('.gguf', '');

    const dirPath = `${this.baseExportPath}/performance/${cleanModel}/${cleanQuant}`;

    // Create directory if it doesn't exist
    await this.ensureDirectoryExists(dirPath);

    return dirPath;
  }

  /**
   * Get export path for quality experiments
   * All quality exports go to a single flat directory since filenames are explicit
   *
   * @returns {Promise<string>} - Full directory path
   */
  async getQualityPath() {
    const dirPath = `${this.baseExportPath}/quality`;

    // Create directory if it doesn't exist
    await this.ensureDirectoryExists(dirPath);

    return dirPath;
  }

  /**
   * Ensure directory exists, create if needed (including parent directories)
   *
   * @param {string} dirPath - Directory path to create
   */
  async ensureDirectoryExists(dirPath) {
    try {
      const exists = await RNFS.exists(dirPath);
      if (!exists) {
        // Create parent directories recursively
        await RNFS.mkdir(dirPath, {
          NSURLIsExcludedFromBackupKey: true // iOS: exclude from iCloud backup
        });
        console.log(`📁 Created export directory: ${dirPath}`);
      }
    } catch (error) {
      console.error(`❌ Failed to create directory ${dirPath}:`, error);
      throw error;
    }
  }

  /**
   * Generate full file path for system-level experiment export
   *
   * @param {string} modelName
   * @param {string} quantization
   * @param {string} ragConfig - e.g., "no_rag", "light_rag"
   * @param {number} timestamp
   * @returns {Promise<string>} - Full file path
   */
  async getSystemLevelFilePath(modelName, quantization, ragConfig, timestamp) {
    const dirPath = await this.getSystemLevelPath(modelName, quantization);

    const cleanModel = modelName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-_.]/g, '');
    const cleanQuant = quantization.replace('.gguf', '');

    const filename = `performance_experiment_${cleanModel}_${cleanQuant}_${ragConfig}_${timestamp}.json`;

    return `${dirPath}/${filename}`;
  }

  /**
   * Generate full file path for quality experiment export
   * All files go to /PocketLit/experiments/quality/ with explicit filenames
   *
   * @param {string} modelName
   * @param {string} quantization
   * @param {number} timestamp
   * @returns {Promise<string>} - Full file path
   */
  async getQualityFilePath(modelName, quantization, timestamp) {
    const dirPath = await this.getQualityPath();

    const cleanModel = modelName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-_.]/g, '');
    const cleanQuant = quantization.replace('.gguf', '');

    const filename = `quality_responses_${cleanModel}_${cleanQuant}_${timestamp}.json`;

    return `${dirPath}/${filename}`;
  }

  /**
   * List all export files for a specific experiment type
   *
   * @param {string} experimentType - "performance" or "quality"
   * @returns {Promise<Array>} - Array of file paths
   */
  async listExports(experimentType) {
    try {
      const typePath = `${this.baseExportPath}/${experimentType}`;

      const exists = await RNFS.exists(typePath);
      if (!exists) {
        return [];
      }

      // Recursively find all JSON files
      const files = await this.findJSONFilesRecursive(typePath);
      return files;
    } catch (error) {
      console.error(`❌ Failed to list exports for ${experimentType}:`, error);
      return [];
    }
  }

  /**
   * Recursively find all JSON files in a directory
   *
   * @param {string} dirPath
   * @returns {Promise<Array>} - Array of file paths
   */
  async findJSONFilesRecursive(dirPath) {
    try {
      const items = await RNFS.readDir(dirPath);
      let jsonFiles = [];

      for (const item of items) {
        if (item.isDirectory()) {
          // Recurse into subdirectory
          const subFiles = await this.findJSONFilesRecursive(item.path);
          jsonFiles = jsonFiles.concat(subFiles);
        } else if (item.name.endsWith('.json')) {
          jsonFiles.push(item.path);
        }
      }

      return jsonFiles;
    } catch (error) {
      console.warn(`⚠️ Failed to read directory ${dirPath}:`, error);
      return [];
    }
  }

  /**
   * Get statistics about exported files
   *
   * @returns {Promise<Object>} - Export statistics
   */
  async getExportStats() {
    try {
      const performanceFiles = await this.listExports('performance');
      const qualityFiles = await this.listExports('quality');

      // Calculate total size
      let performanceSize = 0;
      let qualitySize = 0;

      for (const file of performanceFiles) {
        const stat = await RNFS.stat(file);
        performanceSize += stat.size;
      }

      for (const file of qualityFiles) {
        const stat = await RNFS.stat(file);
        qualitySize += stat.size;
      }

      return {
        performance: {
          count: performanceFiles.length,
          sizeBytes: performanceSize,
          sizeMB: Math.round(performanceSize / (1024 * 1024) * 10) / 10
        },
        quality: {
          count: qualityFiles.length,
          sizeBytes: qualitySize,
          sizeMB: Math.round(qualitySize / (1024 * 1024) * 10) / 10
        },
        total: {
          count: performanceFiles.length + qualityFiles.length,
          sizeBytes: performanceSize + qualitySize,
          sizeMB: Math.round((performanceSize + qualitySize) / (1024 * 1024) * 10) / 10
        }
      };
    } catch (error) {
      console.error('❌ Failed to get export stats:', error);
      return null;
    }
  }
}

// Export singleton instance
export default new ExportPathManager();
