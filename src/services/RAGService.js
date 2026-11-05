// src/services/RAGService.js - Enhanced RAG service with dynamic index building
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import { NativeModules } from 'react-native';
import * as ort from 'onnxruntime-react-native';
import LocalTokenizer from '../utils/LocalTokenizer';
import BundledTokenizer from '../utils/BundledTokenizer';

const { HnswSearchModule } = NativeModules;

class RAGService {
  constructor() {
    // Base RAG properties
    this.embeddingSession = null;
    this.tokenizer = null;
    this.metadataIndex = null;
    this.metadataCache = new Map();
    this.cacheStats = { hits: 0, misses: 0 };
    this.isInitialized = false;
    this.isLoading = false;

    // Enhanced properties for unified index with user documents
    this.unifiedIndexPath = `${RNFS.DocumentDirectoryPath}/documents_hnsw_rs`;
    this.userMetadataPath = `${RNFS.DocumentDirectoryPath}/user_metadata.json`;
    this.userDocuments = new Map();
    this.nextDocumentId = 0;
    this.hasUserDocuments = false;

    // Pre-computed embeddings for similarity calculation
    this.documentEmbeddings = null; // Map<docIndex, Float32Array>
  }

  // Initialize the RAG system
  async initialize() {
    if (this.isInitialized || this.isLoading) {
      return this.isInitialized;
    }

    this.isLoading = true;
    console.log("🚀 Initializing RAG Service...");

    try {
      await this._copyAssetsIfNeeded();
      await this._initializeEmbeddingModel();
      await this._initializeTokenizer();
      await this._loadMetadataIndex();
      await this._loadEmbeddings();
      await this._verifyAndRepairIndexConsistency();

      // Load existing user documents if any
      await this.loadUserDocuments();

      // Get the next available document ID
      await this.initializeDocumentId();

      // Restore user documents to unified index if needed
      await this.restoreUserDocumentsToIndex();

      this.isInitialized = true;
      console.log("✅ RAG Service initialized successfully");

      // Preload popular chunks in background
      this.preloadingPromise = new Promise((resolve, reject) => {
        setTimeout(async () => {
          try {
            await this._preloadPopularChunks();
            console.log("🎯 RAG preloading promise resolved");
            resolve();
          } catch (error) {
            console.error("❌ RAG preloading promise rejected:", error);
            reject(error);
          }
        }, 2000);
      });

      return true;
    } catch (error) {
      console.error("❌ RAG Service initialization failed:", error);
      this.isInitialized = false;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  // Load existing user documents from metadata file
  async loadUserDocuments() {
    try {
      const exists = await RNFS.exists(this.userMetadataPath);
      if (exists) {
        const metadataContent = await RNFS.readFile(this.userMetadataPath, 'utf8');
        const metadata = JSON.parse(metadataContent);

        // Restore user documents map
        this.userDocuments.clear();
        metadata.documents.forEach(doc => {
          // Handle migration from old format to new format
          if (!doc.id || typeof doc.id !== 'string') {
            console.warn('⚠️ Skipping document with invalid ID:', doc);
            return;
          }
          
          // Migrate old format to new format if needed
          if (!doc.content || !doc.metadata) {
            console.log('🔄 Migrating document from old format to new format:', doc.id);
            const migratedDoc = {
              id: doc.id.toString().startsWith('doc_') ? doc.id : `doc_${doc.id}`,
              content: doc.content || '',
              metadata: {
                source: doc.source || 'user_upload',
                type: doc.type || 'text',
                title: doc.title || 'User Document',
                timestamp: doc.timestamp || new Date().toISOString(),
                chunk_index: 0,
                total_chunks: 1,
                isUserDocument: true
              }
            };
            doc = migratedDoc;
          }
          
          // Extract numeric ID from doc.id (e.g., "doc_1000" -> 1000)
          const numericId = doc.id.startsWith('doc_') ? parseInt(doc.id.substring(4)) : parseInt(doc.id);
          this.userDocuments.set(numericId, doc);
        });

        this.hasUserDocuments = this.userDocuments.size > 0;
        console.log(`📄 Loaded ${this.userDocuments.size} user documents`);
        
        // Save migrated documents back to disk
        if (this.userDocuments.size > 0) {
          await this.saveUserDocuments();
        }
      }
    } catch (error) {
      console.warn('⚠️ Failed to load user documents:', error);
      this.userDocuments.clear();
      this.hasUserDocuments = false;
    }
  }

  // Save user documents metadata to file
  async saveUserDocuments() {
    try {
      const metadata = {
        documents: Array.from(this.userDocuments.values()),
        hasUserDocuments: this.hasUserDocuments,
        lastUpdated: new Date().toISOString()
      };

      await RNFS.writeFile(this.userMetadataPath, JSON.stringify(metadata, null, 2), 'utf8');
      console.log(`💾 Saved ${this.userDocuments.size} user documents to metadata`);
    } catch (error) {
      console.error('❌ Failed to save user documents:', error);
      throw error;
    }
  }

  // Initialize the next document ID based on the unified index
  async initializeDocumentId() {
    try {
      // Get count from unified index
      let totalCount = 0;
      try {
        const result = await HnswSearchModule.getDocumentCount(
          RNFS.DocumentDirectoryPath,
          'documents_hnsw_rs'
        );
        totalCount = result.count || 0;
      } catch (error) {
        // If index doesn't exist yet, use metadata count
        totalCount = this.metadataIndex?.total_documents || 0;
        console.warn('⚠️ Failed to get unified index count, using metadata count:', totalCount);
      }

      // Set next ID to be after the current index
      this.nextDocumentId = totalCount + 1000; // Add buffer for safety
      console.log(`🔢 Next document ID set to: ${this.nextDocumentId} (current index has ${totalCount} docs)`);
    } catch (error) {
      console.warn('⚠️ Failed to initialize document ID:', error);
      this.nextDocumentId = 100000; // Fallback to high number
    }
  }

  // Add a new document to the unified index
  async addDocument(documentData, callback) {
    try {
      console.log(`📄 Adding document to unified index: ${documentData.title || 'Untitled'}`);

      // Generate embedding using the base service
      const embedding = await this.embedText(documentData.content);

      // Create document metadata in the same format as prebuilt RAG documents
      const docId = this.nextDocumentId++;
      const docMetadata = {
        id: `doc_${docId}`,
        content: documentData.content,
        metadata: {
          source: documentData.source || 'user_upload',
          type: documentData.type || 'text',
          title: documentData.title || 'User Document',
          timestamp: new Date().toISOString(),
          chunk_index: 0,
          total_chunks: 1,
          isUserDocument: true
        },
        embedding: Array.from(embedding)
      };

      // Store in user documents map for metadata tracking
      this.userDocuments.set(docId, docMetadata);

      // Add to the unified HNSW index
      await this.addToUnifiedIndex([docMetadata]);

      // Save metadata to disk
      await this.saveUserDocuments();

      console.log(`✅ Document added to unified index: ${docId}`);

      // Notify caller if callback provided
      if (callback) {
        callback();
      }

      return {
        success: true,
        documentId: docId,
        message: "Document added to unified RAG index"
      };

    } catch (error) {
      console.error(`❌ Failed to add document to unified index:`, error);
      throw error;
    }
  }

  // Add documents to the unified HNSW index
  async addToUnifiedIndex(newDocuments) {
    try {
      if (!newDocuments || newDocuments.length === 0) {
        return;
      }

      const embeddings = [];
      newDocuments.forEach(doc => {
        embeddings.push(...doc.embedding);
      });

      const dimension = newDocuments[0].embedding.length;
      // Extract numeric ID from doc.id (e.g., "doc_1000" -> 1000)
      const firstDocId = newDocuments[0].id;
      const startId = firstDocId.startsWith('doc_') ? parseInt(firstDocId.substring(4)) : firstDocId;

      // Always add to the existing unified index
      console.log(`➕ Adding ${newDocuments.length} documents to unified index starting at ID ${startId}`);

      await HnswSearchModule.addToIndex(
        embeddings,
        newDocuments.length,
        dimension,
        RNFS.DocumentDirectoryPath,
        'documents_hnsw_rs',
        startId
      );
      
      // Clear caches to ensure new index files are loaded
      this.clearCaches();
      console.log(`🧹 Cleared caches after index update`);
      
      const files = await RNFS.readDir(RNFS.DocumentDirectoryPath);
      let files_list = files.map(f => f.name);
      console.log(`Directory contents:`);
      files_list.forEach(file => console.log(file))
      this.hasUserDocuments = true;
      console.log(`✅ Documents added to unified index successfully`);
    } catch (error) {
      console.error('❌ Failed to add to unified index:', error);
      throw error;
    }
  }

  // Restore user documents to the unified index on app startup
  async restoreUserDocumentsToIndex() {
    if (!this.hasUserDocuments || this.userDocuments.size === 0) {
      return;
    }

    try {
      console.log(`🔄 Restoring ${this.userDocuments.size} user documents to unified index...`);

      // Check if user documents are already in the index by comparing counts
      const currentIndexCount = await this.getCurrentIndexCount();
      const expectedCount = (this.metadataIndex?.total_documents || 0) + this.userDocuments.size;

      if (currentIndexCount >= expectedCount) {
        console.log(`✅ User documents already in unified index (${currentIndexCount}/${expectedCount})`);
        return;
      }

      // Re-add user documents to the index
      const userDocsArray = Array.from(this.userDocuments.values());
      await this.addToUnifiedIndex(userDocsArray);

      console.log(`✅ Restored ${userDocsArray.length} user documents to unified index`);
    } catch (error) {
      console.warn('⚠️ Failed to restore user documents to index:', error);
      // Don't throw - app can still function without user documents in index
    }
  }

  // Get current document count from the unified index
  async getCurrentIndexCount() {
    try {
      const result = await HnswSearchModule.getDocumentCount(
        RNFS.DocumentDirectoryPath,
        'documents_hnsw_rs'
      );
      return result.count || 0;
    } catch (error) {
      console.warn('⚠️ Failed to get current index count:', error);
      return 0;
    }
  }

  // Remove user document (metadata only - unified index keeps the document)
  async removeUserDocument(documentId) {
    documentId = documentId.toString().startsWith('doc_') ? parseInt(documentId.substring(4)) : parseInt(documentId);
    console.log(`🗑️ Removing user document: ${documentId}`);
    console.log(`Current user documents: ${Array.from(this.userDocuments.keys())}`);
    if (!this.userDocuments.has(documentId)) {
      throw new Error(`Document ${documentId} not found`);
    }

    this.userDocuments.delete(documentId);

    // Update hasUserDocuments flag
    this.hasUserDocuments = this.userDocuments.size > 0;

    // Save updated metadata
    await this.saveUserDocuments();

    console.log(`🗑️ Removed user document metadata: ${documentId}`);

    // Delete index files
    await RNFS.unlink(`${RNFS.DocumentDirectoryPath}/documents_hnsw_rs.hnsw.data`);
    await RNFS.unlink(`${RNFS.DocumentDirectoryPath}/documents_hnsw_rs.hnsw.graph`);

    // Replace index files with original ones
    await RNFS.copyFile(
      `${RNFS.DocumentDirectoryPath}/orginal_documents_hnsw_rs.hnsw.data`,
      `${RNFS.DocumentDirectoryPath}/documents_hnsw_rs.hnsw.data`
    );
    await RNFS.copyFile(
      `${RNFS.DocumentDirectoryPath}/orginal_documents_hnsw_rs.hnsw.graph`,
      `${RNFS.DocumentDirectoryPath}/documents_hnsw_rs.hnsw.graph`
    );

    // Insert remaining user documents
    const remainingDocs = Array.from(this.userDocuments.values());
    await this.addToUnifiedIndex(remainingDocs);

    // Clear caches to ensure new index files are loaded
    this.clearCaches();

    return {
      success: true,
      message: "Document removed from metadata (remains in search index)"
    };
  }

  // Get user documents list
  getUserDocuments() {
    return Array.from(this.userDocuments.values()).map(doc => ({
      id: doc.id,
      title: doc.metadata.title,
      source: doc.metadata.source,
      type: doc.metadata.type,
      timestamp: doc.metadata.timestamp,
      contentLength: doc.content.length,
      contentPreview: doc.content.substring(0, 100) + (doc.content.length > 100 ? '...' : '')
    }));
  }

  // Get enhanced statistics for unified index
  getStats() {
    const userDocsCount = this.userDocuments ? this.userDocuments.size : 0;
    const userDocsSize = this.userDocuments ?
      Array.from(this.userDocuments.values()).reduce((sum, doc) => sum + doc.content.length, 0) : 0;

    // For unified index, we show the original count plus user documents
    const originalDocCount = this.metadataIndex?.total_documents || 0;

    return {
      isInitialized: this.isInitialized,
      totalDocuments: originalDocCount + userDocsCount, // Unified count
      originalDocuments: originalDocCount,
      totalChunks: this.metadataIndex?.chunk_files?.length || 0,
      cachedChunks: this.metadataCache.size,
      cacheHitRate: this.cacheStats.hits + this.cacheStats.misses > 0
        ? Math.round(this.cacheStats.hits / (this.cacheStats.hits + this.cacheStats.misses) * 100)
        : 0,
      memoryEstimate: `${Math.round(this.metadataCache.size * 5)}MB`,
      userDocuments: userDocsCount,
      userDocumentsSize: `${Math.round(userDocsSize / 1024)}KB`,
      hasUserDocuments: this.hasUserDocuments,
      nextDocumentId: this.nextDocumentId,
      indexType: 'unified'
    };
  }

  // Clear all caches
  clearCaches(callback) {
    this.metadataCache.clear();
    this.cacheStats = { hits: 0, misses: 0 };
    console.log("🧹 RAG caches cleared");

    // Clear native cache
    if (HnswSearchModule.clearCache) {
      HnswSearchModule.clearCache().catch(error => {
        console.warn('⚠️ Failed to clear native cache:', error);
      });
    }

    // Notify caller if callback provided
    if (callback) {
      callback();
    }
  }

  // Placeholder methods that need to be implemented with the original RAG functionality
  async _copyAssetsIfNeeded() {
    const modelAssetPath = "all-MiniLM-L6-v2.quant.onnx";
    const modelPath = `${RNFS.DocumentDirectoryPath}/${modelAssetPath}`;
    const indexAssetPathData = "documents_hnsw_rs.hnsw.data";
    const indexPathData = `${RNFS.DocumentDirectoryPath}/${indexAssetPathData}`;
    const originalIndexPathData = `${RNFS.DocumentDirectoryPath}/orginal_documents_hnsw_rs.hnsw.data`;
    const indexAssetPathGraph = "documents_hnsw_rs.hnsw.graph";
    const originalIndexPathGraph = `${RNFS.DocumentDirectoryPath}/orginal_documents_hnsw_rs.hnsw.graph`;
    const indexPathGraph = `${RNFS.DocumentDirectoryPath}/${indexAssetPathGraph}`;
    const metadataAssetPath = "metadata_index.json";
    const metadataPath = `${RNFS.DocumentDirectoryPath}/${metadataAssetPath}`;

    // Create metadata chunks directory
    const metadataChunksDir = `${RNFS.DocumentDirectoryPath}/metadata_chunks`;
    await RNFS.mkdir(metadataChunksDir);

    const copyAssetIfNeeded = async (assetPath, destPath) => {
      const exists = await RNFS.exists(destPath);
      if (!exists) {
        if (Platform.OS === 'ios') {
          const mainBundlePath = `${RNFS.MainBundlePath}/${assetPath}`;
          const fileExists = await RNFS.exists(mainBundlePath);
          if (fileExists) {
            await RNFS.copyFile(mainBundlePath, destPath);
            console.log(`📱 Copied from iOS bundle: ${assetPath}`);
          } else {
            throw new Error(`Asset not found: ${assetPath}`);
          }
        } else {
          await RNFS.copyFileAssets(assetPath, destPath);
          console.log(`🤖 Copied from Android assets: ${assetPath}`);
        }
      }
    };

    // Copy core files
    await copyAssetIfNeeded(modelAssetPath, modelPath);
    await copyAssetIfNeeded(indexAssetPathData, indexPathData);
    await copyAssetIfNeeded(indexAssetPathData, originalIndexPathData);
    await copyAssetIfNeeded(indexAssetPathGraph, indexPathGraph);
    await copyAssetIfNeeded(indexAssetPathGraph, originalIndexPathGraph);
    await copyAssetIfNeeded(metadataAssetPath, metadataPath);

    // Copy embeddings file for similarity calculation
    const embeddingsAssetPath = "embeddings.json";
    const embeddingsPath = `${RNFS.DocumentDirectoryPath}/${embeddingsAssetPath}`;
    await copyAssetIfNeeded(embeddingsAssetPath, embeddingsPath);

    // Copy all metadata chunk files
    await this._copyMetadataChunks();
  }

  // Copy all metadata chunk files from assets
  async _copyMetadataChunks() {
    console.log("📦 Copying metadata chunks...");

    try {
      // First, load the metadata index to know how many chunks to copy
      const metadataIndexPath = `${RNFS.DocumentDirectoryPath}/metadata_index.json`;

      // Check if metadata index exists in assets and copy if needed
      let indexContent;
      try {
        indexContent = await RNFS.readFile(metadataIndexPath, 'utf8');
      } catch (error) {
        console.log("📄 Metadata index not found in documents directory, checking assets...");

        // Try to read from assets first
        let assetIndexPath;
        if (Platform.OS === 'ios') {
          assetIndexPath = `${RNFS.MainBundlePath}/metadata_index.json`;
        } else {
          // For Android, we need to copy it first
          await RNFS.copyFileAssets('metadata_index.json', metadataIndexPath);
          indexContent = await RNFS.readFile(metadataIndexPath, 'utf8');
        }

        if (Platform.OS === 'ios' && assetIndexPath) {
          indexContent = await RNFS.readFile(assetIndexPath, 'utf8');
        }
      }

      if (!indexContent) {
        throw new Error("Could not load metadata index");
      }

      const metadataIndex = JSON.parse(indexContent);
      const chunkFiles = metadataIndex.chunk_files || [];
      const totalFiles = chunkFiles.length;

      console.log(`📦 Found ${totalFiles} metadata chunk files to copy`);

      // Copy each metadata chunk file
      const metadataChunksDir = `${RNFS.DocumentDirectoryPath}/metadata_chunks`;
      let copiedCount = 0;
      let skippedCount = 0;

      for (let i = 0; i < totalFiles; i++) {
        const chunkInfo = chunkFiles[i];
        const filename = chunkInfo.filename;
        const destPath = `${metadataChunksDir}/${filename}`;

        // Check if file already exists
        const exists = await RNFS.exists(destPath);
        if (!exists) {
          try {
            if (Platform.OS === 'ios') {
              // Try nested path first (folder reference), then flat path (synchronized group)
              const nestedPath = `${RNFS.MainBundlePath}/metadata_chunks/${filename}`;
              const flatPath = `${RNFS.MainBundlePath}/${filename}`;
              let sourcePath = null;

              if (await RNFS.exists(nestedPath)) {
                sourcePath = nestedPath;
              } else if (await RNFS.exists(flatPath)) {
                sourcePath = flatPath;
              }

              if (sourcePath) {
                await RNFS.copyFile(sourcePath, destPath);
                copiedCount++;
              } else {
                console.warn(`⚠️ iOS asset not found: ${filename} (tried metadata_chunks/ and bundle root)`);
              }
            } else {
              await RNFS.copyFileAssets(`metadata_chunks/${filename}`, destPath);
              copiedCount++;
            }
          } catch (error) {
            console.warn(`⚠️ Failed to copy ${filename}:`, error.message);
          }
        } else {
          skippedCount++;
        }
      }

      console.log(`✅ Metadata chunks copy complete: ${copiedCount} copied, ${skippedCount} already existed`);

      // Verify a few files were copied successfully
      if (copiedCount === 0 && skippedCount === 0) {
        throw new Error("No metadata chunk files were found or copied");
      }

    } catch (error) {
      console.error("❌ Failed to copy metadata chunks:", error);
      throw error;
    }
  }

  async _initializeEmbeddingModel() {
    try {
      console.log('🧠 Initializing embedding model...');

      const modelPath = `${RNFS.DocumentDirectoryPath}/all-MiniLM-L6-v2.quant.onnx`;
      const modelExists = await RNFS.exists(modelPath);

      if (!modelExists) {
        throw new Error('Embedding model not found. Please run asset copying first.');
      }

      const loadStart = Date.now();

      // Initialize ONNX Runtime session
      this.embeddingSession = await ort.InferenceSession.create(modelPath);

      const loadTime = Date.now() - loadStart;
      console.log(`📦 Embedding model loaded (${loadTime}ms), running warmup...`);

      // ONNX Runtime performs JIT compilation on first inference
      // Run a warmup inference now so subsequent queries have accurate timing
      const warmupStart = Date.now();
      const dummyInputIds = new BigInt64Array([101n, 7953n, 2039n, 23032n, 102n]);
      const dummyAttentionMask = new BigInt64Array([1n, 1n, 1n, 1n, 1n]);

      await this.embeddingSession.run({
        'input_ids': new ort.Tensor('int64', dummyInputIds, [1, 5]),
        'attention_mask': new ort.Tensor('int64', dummyAttentionMask, [1, 5])
      });

      const warmupTime = Date.now() - warmupStart;
      console.log(`✅ Embedding model ready (load: ${loadTime}ms, warmup: ${warmupTime}ms)`);
    } catch (error) {
      console.error('❌ Failed to initialize embedding model:', error);
      throw error;
    }
  }

  async _initializeTokenizer() {
    try {
      console.log('🔤 Initializing tokenizer...');
      
      // Try LocalTokenizer first, fallback to BundledTokenizer
      try {
        this.tokenizer = new LocalTokenizer();
        await this.tokenizer.loadFromAssets();
        console.log('✅ LocalTokenizer initialized successfully');
      } catch (error) {
        console.warn('⚠️ LocalTokenizer failed, using BundledTokenizer:', error);
        this.tokenizer = new BundledTokenizer();
        await this.tokenizer.initialize();
        console.log('✅ BundledTokenizer initialized successfully');
      }
    } catch (error) {
      console.error('❌ Failed to initialize tokenizer:', error);
      throw error;
    }
  }

  async _loadMetadataIndex() {
    try {
      console.log('📂 Loading metadata index...');
      
      const metadataPath = `${RNFS.DocumentDirectoryPath}/metadata_index.json`;
      const metadataExists = await RNFS.exists(metadataPath);
      
      if (!metadataExists) {
        throw new Error('Metadata index not found. Please run asset copying first.');
      }
      
      const metadataContent = await RNFS.readFile(metadataPath, 'utf8');
      this.metadataIndex = JSON.parse(metadataContent);
      
      console.log(`✅ Metadata index loaded: ${this.metadataIndex.total_documents} documents, ${(this.metadataIndex.chunk_files || []).length} chunk files`);
    } catch (error) {
      console.error('❌ Failed to load metadata index:', error);
      throw error;
    }
  }

  // Self-healing consistency check: the native HNSW index and embeddings.json are
  // built together, but if the corpus is later pruned (metadata_chunks reduced)
  // without regenerating the index/embeddings to match, HNSW keeps ranking
  // candidates that point at documents which no longer exist. loadDocument() then
  // silently skips them, quietly degrading retrieval instead of failing loudly.
  // Detected 2026-09: index reported 1565 entries against a 568-document corpus
  // (997 orphaned, 63.7%). This check rebuilds the index from the in-memory
  // embeddings whenever the counts diverge, so it also self-heals future corpus
  // changes. Cheap to run every launch: a no-op once counts match.
  async _verifyAndRepairIndexConsistency() {
    if (!this.metadataIndex || !this.documentEmbeddings || this.documentEmbeddings.size === 0) {
      console.warn('⚠️ Skipping index consistency check - metadata or embeddings not loaded');
      return;
    }

    const expectedCount = this.metadataIndex.total_documents;

    try {
      const countResult = await HnswSearchModule.getDocumentCount(RNFS.DocumentDirectoryPath, 'documents_hnsw_rs');
      const actualCount = countResult?.count;

      console.log(`🔍 Index consistency check: HNSW index has ${actualCount} entries, metadata has ${expectedCount} documents`);

      if (actualCount === expectedCount) {
        console.log('✅ Index consistency check passed');
        return;
      }

      console.warn(`⚠️ Index/corpus mismatch detected (${actualCount} vs ${expectedCount}) - rebuilding index from current embeddings...`);

      // Build a flat embeddings array covering exactly doc_0..doc_{expectedCount-1},
      // in ascending order. Native buildIndex() assigns doc_id = array position, so
      // this must exactly match metadata's document ID numbering.
      const dim = this.documentEmbeddings.get(0)?.length;
      if (!dim) {
        console.error('❌ Cannot rebuild index - no embedding found for doc_0');
        return;
      }

      const flatEmbeddings = [];
      for (let i = 0; i < expectedCount; i++) {
        const embedding = this.documentEmbeddings.get(i);
        if (!embedding) {
          console.error(`❌ Cannot rebuild index - missing embedding for doc_${i} (embeddings.json may not cover the current corpus)`);
          return;
        }
        flatEmbeddings.push(...embedding);
      }

      const buildResult = await HnswSearchModule.buildIndex(
        flatEmbeddings,
        expectedCount,
        dim,
        RNFS.DocumentDirectoryPath,
        'documents_hnsw_rs',
        16,   // M (matches corpus build parameters documented in the paper)
        200   // ef_construction (matches corpus build parameters documented in the paper)
      );

      console.log('✅ Index rebuilt:', JSON.stringify(buildResult));

      const verifyResult = await HnswSearchModule.getDocumentCount(RNFS.DocumentDirectoryPath, 'documents_hnsw_rs');
      console.log(`✅ Post-rebuild verification: index now has ${verifyResult?.count} documents (expected ${expectedCount})`);
    } catch (error) {
      console.error('❌ Index consistency check/repair failed:', error);
      // Non-fatal - existing (possibly inconsistent) index remains in place
    }
  }

  async _loadEmbeddings() {
    try {
      console.log('📊 Loading pre-computed embeddings...');

      const embeddingsPath = `${RNFS.DocumentDirectoryPath}/embeddings.json`;
      const exists = await RNFS.exists(embeddingsPath);

      if (!exists) {
        console.warn('⚠️ Embeddings file not found - similarity scores will be estimated');
        return;
      }

      const content = await RNFS.readFile(embeddingsPath, 'utf8');
      const data = JSON.parse(content);

      // Build map from document index to embedding
      // The ids array contains "doc_0", "doc_1", etc. - extract the numeric index
      this.documentEmbeddings = new Map();

      for (let i = 0; i < data.ids.length; i++) {
        const docId = data.ids[i];
        const embedding = data.embeddings[i];

        // Extract numeric index from "doc_X" format
        const indexMatch = docId.match(/doc_(\d+)/);
        if (indexMatch) {
          const docIndex = parseInt(indexMatch[1], 10);
          this.documentEmbeddings.set(docIndex, new Float32Array(embedding));
        }
      }

      console.log(`✅ Loaded ${this.documentEmbeddings.size} document embeddings (dim=${data.embedding_dim})`);
    } catch (error) {
      console.error('❌ Failed to load embeddings:', error);
      // Non-fatal - similarity will fall back to estimated values
      this.documentEmbeddings = null;
    }
  }

  /**
   * Compute cosine similarity between two embedding vectors.
   */
  _cosineSimilarity(embeddingA, embeddingB) {
    if (!embeddingA || !embeddingB || embeddingA.length !== embeddingB.length) {
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < embeddingA.length; i++) {
      dotProduct += embeddingA[i] * embeddingB[i];
      normA += embeddingA[i] * embeddingA[i];
      normB += embeddingB[i] * embeddingB[i];
    }

    const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
    if (magnitude === 0) return 0;

    return dotProduct / magnitude;
  }

  async _preloadPopularChunks() {
    try {
      console.log('🚀 Preloading popular chunks...');
      
      if (!this.metadataIndex) {
        console.warn('⚠️ No metadata index available for preloading');
        return;
      }
      
      // Load the first few metadata files for popular chunks
      const chunkFiles = this.metadataIndex.chunk_files || [];
      const preloadCount = Math.min(3, chunkFiles.length);

      for (let i = 0; i < preloadCount; i++) {
        const file = chunkFiles[i];
        const metadataPath = `${RNFS.DocumentDirectoryPath}/metadata_chunks/${file.filename}`;
        
        try {
          const metadataContent = await RNFS.readFile(metadataPath, 'utf8');
          const metadata = JSON.parse(metadataContent);
          
          // Cache the first few chunks from each file
          const chunkLimit = Math.min(50, metadata.length);
          for (let j = 0; j < chunkLimit; j++) {
            const chunk = metadata[j];
            this.metadataCache.set(chunk.id, chunk);
          }
          
          console.log(`✅ Preloaded ${chunkLimit} chunks from ${file.filename}`);
        } catch (error) {
          console.warn(`⚠️ Failed to preload chunks from ${file.filename}:`, error);
        }
      }
      
      console.log(`✅ Preloading complete: ${this.metadataCache.size} chunks cached`);
    } catch (error) {
      console.error('❌ Failed to preload popular chunks:', error);
    }
  }

  async waitForPreloadingComplete() {
    console.log("🔍 waitForPreloadingComplete called, promise exists:", !!this.preloadingPromise);
    if (this.preloadingPromise) {
      console.log("⏳ Waiting for preloading promise to resolve...");
      try {
        await this.preloadingPromise;
        console.log("✅ Preloading promise resolved successfully");
      } catch (error) {
        console.error("❌ Preloading promise rejected:", error);
        throw error;
      }
    } else {
      console.warn("⚠️ No preloading promise found, skipping wait");
    }
  }

  // Load metadata chunk with caching (from original)
  async _loadMetadataChunk(chunkIndex) {
    // Check cache first
    if (this.metadataCache.has(chunkIndex)) {
      this.cacheStats.hits++;
      return this.metadataCache.get(chunkIndex);
    }

    this.cacheStats.misses++;

    const chunkFiles = this.metadataIndex?.chunk_files || [];
    if (!this.metadataIndex || chunkIndex >= chunkFiles.length) {
      throw new Error(`Invalid chunk index ${chunkIndex}`);
    }

    const chunkInfo = chunkFiles[chunkIndex];
    const filename = chunkInfo.filename;
    const chunkPath = `${RNFS.DocumentDirectoryPath}/metadata_chunks/${filename}`;

    const exists = await RNFS.exists(chunkPath);
    if (!exists) {
      throw new Error(`Metadata chunk not found: ${chunkPath}`);
    }

    const chunkContent = await RNFS.readFile(chunkPath, 'utf8');
    const chunkData = JSON.parse(chunkContent);

    // LRU cache management
    const MAX_CACHE_SIZE = 8;
    if (this.metadataCache.size >= MAX_CACHE_SIZE) {
      const firstKey = this.metadataCache.keys().next().value;
      this.metadataCache.delete(firstKey);
    }

    this.metadataCache.set(chunkIndex, chunkData);
    return chunkData;
  }

  // Load document by index (from original)
  async loadDocument(docIndex) {
    if (!this.metadataIndex) {
      throw new Error('RAG service not initialized');
    }

    if (docIndex < 0 || docIndex >= this.metadataIndex.total_documents) {
      throw new Error(`Document index ${docIndex} out of range`);
    }

    const chunkIndex = Math.floor(docIndex / this.metadataIndex.docs_per_chunk);
    const positionInChunk = docIndex % this.metadataIndex.docs_per_chunk;

    const chunkData = await this._loadMetadataChunk(chunkIndex);

    if (positionInChunk >= chunkData.length) {
      throw new Error(`Position ${positionInChunk} out of range in chunk ${chunkIndex}`);
    }

    return chunkData[positionInChunk];
  }

  // Tokenize text (from original RAGService)
  async _tokenizeText(text, maxLength = 512) {
    if (this.tokenizer && this.tokenizer.isLoaded) {
      try {
        const encoded = await this.tokenizer.tokenize(text, maxLength);
        return {
          input_ids: encoded.input_ids,
          attention_mask: encoded.attention_mask
        };
      } catch (error) {
        console.warn('Tokenizer error, using fallback:', error);
      }
    }

    // Fallback tokenizer (same as original)
    const cleanText = text.toLowerCase().trim();
    const processedText = cleanText
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = processedText.split(' ').filter(word => word.length > 0);
    const tokens = [101]; // [CLS] token

    for (const word of words.slice(0, maxLength - 2)) {
      let hash = 0;
      for (let i = 0; i < word.length; i++) {
        const char = word.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      const tokenId = 1000 + Math.abs(hash % 28000);
      tokens.push(tokenId);
    }

    tokens.push(102); // [SEP] token

    while (tokens.length < maxLength) {
      tokens.push(0); // [PAD] token
    }

    const finalTokens = tokens.slice(0, maxLength);
    const attentionMask = finalTokens.map(id => id === 0 ? 0 : 1);

    return {
      input_ids: finalTokens,
      attention_mask: attentionMask
    };
  }

  async embedText(text) {
    try {
      if (!this.embeddingSession) {
        throw new Error('Embedding model not initialized');
      }
      
      // Use the same tokenization approach as the original
      const tokenized = await this._tokenizeText(text, 512);
      
      const feeds = {
        'input_ids': new ort.Tensor('int64', tokenized.input_ids, [1, tokenized.input_ids.length]),
        'attention_mask': new ort.Tensor('int64', tokenized.attention_mask, [1, tokenized.attention_mask.length])
      };
      
      const results = await this.embeddingSession.run(feeds);
      
      // Try common output keys (same as original)
      const possibleKeys = ['last_hidden_state', '1001', 'output', 'pooler_output'];
      let embedding = null;
      let usedKey = '';
      
      for (const key of possibleKeys) {
        if (results[key] && results[key].data && results[key].data.length > 0) {
          embedding = results[key].data;
          usedKey = key;
          break;
        }
      }
      
      if (!embedding) {
        const availableKeys = Object.keys(results).filter(key =>
          results[key] && results[key].data && results[key].data.length > 0);
        if (availableKeys.length > 0) {
          usedKey = availableKeys[0];
          embedding = results[usedKey].data;
        }
      }
      
      if (!embedding) {
        throw new Error('No suitable embedding output found');
      }
      
      // Apply mean pooling if 3D output (same as original)
      let finalEmbedding = embedding;
      const outputShape = results[usedKey].dims;
      
      if (outputShape.length === 3) {
        const [batch, seqLen, hiddenSize] = outputShape;
        const pooled = new Float32Array(hiddenSize);
        
        for (let i = 0; i < hiddenSize; i++) {
          let sum = 0;
          let count = 0;
          for (let j = 0; j < seqLen; j++) {
            const idx = j * hiddenSize + i;
            if (tokenized.attention_mask[j] === 1) {
              sum += embedding[idx];
              count++;
            }
          }
          pooled[i] = count > 0 ? sum / count : 0;
        }
        finalEmbedding = pooled;
      }
      
      // Normalize (same as original)
      const norm = Math.sqrt(Array.from(finalEmbedding).reduce((sum, val) => sum + val * val, 0));
      if (norm === 0) {
        throw new Error('Embedding norm is zero');
      }
      
      return new Float32Array(Array.from(finalEmbedding).map(val => val / norm));
    } catch (error) {
      console.error('❌ Failed to embed text:', error);
      throw error;
    }
  }

  async querySimilarDocuments(query, k = 5, callback) {
    try {
      const startTime = Date.now();
      console.log(`🔍 Querying unified index for: "${query}" (k=${k})`);

      if (!this.isInitialized) {
        throw new Error('RAG Service not initialized');
      }

      // Generate query embedding
      const queryEmbedding = await this.embedText(query);

      // Search the unified HNSW index (using original method name)
      const results = await HnswSearchModule.searchKnn(
        Array.from(queryEmbedding),
        queryEmbedding.length,
        k,
        RNFS.DocumentDirectoryPath,
        'documents_hnsw_rs'
      );

      const queryTime = Date.now() - startTime;

      // Load documents (adapted from original)
      const retrievedDocs = [];
      for (let i = 0; i < results.neighbors.length; i++) {
        const idx = results.neighbors[i];

        // Compute actual cosine similarity using pre-computed embeddings
        let similarity = 0;
        let distance = 1;

        if (this.documentEmbeddings && this.documentEmbeddings.has(idx)) {
          const docEmbedding = this.documentEmbeddings.get(idx);
          similarity = this._cosineSimilarity(queryEmbedding, docEmbedding);
          distance = 1 - similarity;
        } else {
          // Fallback: use HNSW distance if available, otherwise estimate
          const hnswDistance = results.distances ? results.distances[i] : 0;
          similarity = 1 / (1 + parseFloat(hnswDistance || 0));
          distance = hnswDistance || 0;
        }

        try {
          // Check if this is a user document first
          if (this.userDocuments.has(idx)) {
            const userDoc = this.userDocuments.get(idx);
            retrievedDocs.push({
              ...userDoc,
              distance,
              retrievalIndex: i,
              relevanceScore: similarity
            });
          } else {
            // Load from original documents using the loadDocument method
            const doc = await this.loadDocument(idx);
            if (doc) {
              retrievedDocs.push({
                ...doc,
                distance,
                retrievalIndex: i,
                relevanceScore: similarity
              });
            }
          }
        } catch (error) {
          console.warn(`Failed to load document ${idx}:`, error);
        }
      }

      console.log(`✅ Found ${retrievedDocs.length} documents in ${queryTime}ms`);

      // Notify caller if callback provided (for cache stats updates)
      if (callback) {
        callback();
      }

      return {
        documents: retrievedDocs,
        queryTime,
        cacheStats: { ...this.cacheStats }
      };
    } catch (error) {
      console.error('❌ Failed to query similar documents:', error);
      throw error;
    }
  }

  // Token-based document retrieval for precise experiment control
  async querySimilarDocumentsByTokens(query, targetTokens = 1000, maxChunks = 20, callback) {
    try {
      const startTime = Date.now();
      console.log(`🎯 Token-based query: "${query}" (target: ${targetTokens} tokens, max: ${maxChunks} chunks)`);

      if (!this.isInitialized) {
        throw new Error('RAG Service not initialized');
      }

      // Start with more chunks than we need, then filter by tokens
      const initialResults = await this.querySimilarDocuments(query, maxChunks);

      const selectedDocs = [];
      let totalTokens = 0;

      // Add documents until we reach target token count
      for (const doc of initialResults.documents) {
        const docTokens = doc.metadata?.token_count || 0;

        // Skip if we don't have token count (shouldn't happen with updated metadata)
        if (!docTokens) {
          console.warn(`⚠️ Document ${doc.id} missing token_count, skipping`);
          continue;
        }

        // Check if adding this document would exceed target
        if (totalTokens + docTokens > targetTokens && selectedDocs.length > 0) {
          console.log(`🛑 Stopping at ${totalTokens} tokens (adding ${docTokens} would exceed ${targetTokens})`);
          break;
        }

        selectedDocs.push(doc);
        totalTokens += docTokens;

        console.log(`➕ Added doc ${doc.id}: ${docTokens} tokens (total: ${totalTokens}/${targetTokens})`);

        // Stop if we've reached or exceeded target
        if (totalTokens >= targetTokens) {
          console.log(`✅ Reached target: ${totalTokens} tokens with ${selectedDocs.length} chunks`);
          break;
        }
      }

      const queryTime = Date.now() - startTime;

      console.log(`🎯 Token-based retrieval: ${selectedDocs.length} docs, ${totalTokens} tokens in ${queryTime}ms`);

      // Notify caller if callback provided (for cache stats updates)
      if (callback) {
        callback();
      }

      return {
        documents: selectedDocs,
        actualTokens: totalTokens,
        targetTokens: targetTokens,
        queryTime,
        cacheStats: { ...this.cacheStats }
      };

    } catch (error) {
      console.error('❌ Failed to query documents by tokens:', error);
      throw error;
    }
  }

  async testTermEmbedding(term) {
    try {
      console.log(`🧪 Testing embedding for term: "${term}"`);
      
      if (!this.isInitialized) {
        throw new Error('RAG Service not initialized');
      }
      
      const startTime = Date.now();
      const embedding = await this.embedText(term);
      const embeddingTime = Date.now() - startTime;
      
      // Test similarity search with this embedding
      const searchResults = await HnswSearchModule.searchKnn(
        Array.from(embedding),
        embedding.length,
        3,
        RNFS.DocumentDirectoryPath,
        'documents_hnsw_rs'
      );
      
      const searchTime = Date.now() - startTime - embeddingTime;
      
      return {
        term,
        embedding: embedding.slice(0, 10), // First 10 dimensions for inspection
        embeddingDimensions: embedding.length,
        embeddingTime,
        searchTime,
        totalTime: Date.now() - startTime,
        searchResults: searchResults.neighbors ? searchResults.neighbors.slice(0, 3) : [],
        success: true
      };
    } catch (error) {
      console.error('❌ Failed to test term embedding:', error);
      return {
        term,
        error: error.message,
        success: false
      };
    }
  }

  async runDiagnostics() {
    try {
      console.log('🔧 Running RAG Service diagnostics...');
      
      const diagnostics = {
        timestamp: new Date().toISOString(),
        initialization: {
          isInitialized: this.isInitialized,
          isLoading: this.isLoading,
          hasEmbeddingModel: !!this.embeddingSession,
          hasTokenizer: !!this.tokenizer,
          hasMetadataIndex: !!this.metadataIndex
        },
        cache: {
          metadataCacheSize: this.metadataCache.size,
          cacheHits: this.cacheStats.hits,
          cacheMisses: this.cacheStats.misses,
          cacheHitRate: this.cacheStats.hits + this.cacheStats.misses > 0
            ? Math.round(this.cacheStats.hits / (this.cacheStats.hits + this.cacheStats.misses) * 100)
            : 0
        },
        userDocuments: {
          count: this.userDocuments.size,
          hasUserDocuments: this.hasUserDocuments,
          nextDocumentId: this.nextDocumentId
        },
        index: {
          unifiedIndexPath: this.unifiedIndexPath,
          totalDocuments: this.metadataIndex?.total_documents || 0,
          totalFiles: this.metadataIndex?.chunk_files?.length || 0
        }
      };
      
      // Test basic functionality
      const tests = {
        embeddingTest: null,
        searchTest: null,
        indexCountTest: null
      };
      
      try {
        const testEmbedding = await this.embedText('test query');
        tests.embeddingTest = {
          success: true,
          dimensions: testEmbedding.length,
          sample: testEmbedding.slice(0, 5)
        };
      } catch (error) {
        tests.embeddingTest = {
          success: false,
          error: error.message
        };
      }
      
      try {
        const searchResult = await this.querySimilarDocuments('test query', 1);
        tests.searchTest = {
          success: true,
          resultCount: searchResult.documents.length,
          queryTime: searchResult.queryTime
        };
      } catch (error) {
        tests.searchTest = {
          success: false,
          error: error.message
        };
      }
      
      try {
        const indexCount = await this.getCurrentIndexCount();
        tests.indexCountTest = {
          success: true,
          count: indexCount
        };
      } catch (error) {
        tests.indexCountTest = {
          success: false,
          error: error.message
        };
      }
      
      console.log('✅ Diagnostics complete');
      
      return {
        ...diagnostics,
        tests,
        overallHealth: this.isInitialized && tests.embeddingTest?.success && tests.searchTest?.success
      };
    } catch (error) {
      console.error('❌ Failed to run diagnostics:', error);
      return {
        error: error.message,
        timestamp: new Date().toISOString(),
        overallHealth: false
      };
    }
  }
}

// Export singleton instance
export default new RAGService();