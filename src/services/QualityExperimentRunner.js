// src/services/QualityExperimentRunner.js
// Quality experiment runner for output quality evaluation
//
// KEY DIFFERENCES from performance experiments (PerformanceExperimentRunner):
// - NO hardware metrics collection (CPU, memory, battery, thermal)
// - NO token limit (allow full 500 token responses)
// - Fewer repetitions (3 vs 10)
// - Save full RAG context for hallucination detection
// - Export format optimized for Python evaluation pipeline
// - RAG cache cleared before each query for academic rigor
// - Model reloaded between repetitions for cold-start measurements
// - TTFT and TPS metrics collected for UX analysis

import RNFS from 'react-native-fs';
import { activateKeepAwake, deactivateKeepAwake } from '@sayem314/react-native-keep-awake';
import {
  QUALITY_EXPERIMENT_CONFIG,
  formatQualityExport,
  generateQualityExperimentId,
  getGroundTruthForQuery
} from '../config/QualityExperimentConfig';
import { SYSTEM_PROMPT, formatUserPrompt } from '../config/ExperimentPrompts';
import RAGService from './RAGService';
import ExportPathManager from '../utils/ExportPathManager';
import { BM25_LIGHT_RAG_CONTEXTS } from '../config/BM25PrecomputedContexts';

/**
 * Quality Experiment Runner
 *
 * Manages collection of LLM responses for offline quality evaluation.
 * Works alongside (but separately from) PerformanceExperimentRunner.
 */
export class QualityExperimentRunner {
  constructor(appContext) {
    this.appContext = appContext;
    this.responses = [];
    this.sessionTimestamp = Date.now();
    this.cancelled = false;

    // Session tracking (harmonized with PerformanceExperimentRunner)
    this.sessionId = `quality_experiment_${this.sessionTimestamp}`;
    this.sessionStartTime = null;  // Set when experiments start
    this.sessionEndTime = null;    // Set when experiments complete

    // Progress tracking
    this.totalExperiments = 0;
    this.completedExperiments = 0;
    this.currentModel = '';
    this.currentConfig = '';
    this.currentQuery = '';

    // Validate app context has required methods
    this.validateAppContext();
  }

  /**
   * Check if experiment has been cancelled
   * Uses appContext.checkCancelled() if available, otherwise internal flag
   */
  isCancelled() {
    if (this.appContext.checkCancelled) {
      return this.appContext.checkCancelled();
    }
    return this.cancelled;
  }

  /**
   * Cancel the experiment
   */
  cancel() {
    this.cancelled = true;
  }

  /**
   * Update progress and notify the UI
   */
  updateProgress() {
    if (!this.appContext.updateProgress) return;

    const percentage = this.totalExperiments > 0
      ? (this.completedExperiments / this.totalExperiments) * 100
      : 0;

    this.appContext.updateProgress({
      current: this.completedExperiments,
      total: this.totalExperiments,
      percentage: Math.round(percentage * 10) / 10,
      currentModel: this.currentModel,
      currentConfig: this.currentConfig,
      currentQuery: this.currentQuery,
    });
  }

  /**
   * Validate that app context provides necessary functionality
   */
  validateAppContext() {
    const required = ['loadModel'];
    const missing = required.filter(method => !this.appContext[method]);

    if (missing.length > 0) {
      throw new Error(
        `QualityExperimentRunner requires appContext methods: ${missing.join(', ')}`
      );
    }
  }

  /**
   * Wrapper for model loading - adapts to App.tsx interface
   */
  async loadModelForExperiment(modelFile) {
    // Check if appContext has dedicated experiment loading method
    if (this.appContext.loadModelForExperiment) {
      return await this.appContext.loadModelForExperiment(modelFile);
    }

    // Fallback: Use standard model loading (silent mode)
    const result = await this.appContext.loadModel(modelFile, true);

    // Adapt result format
    return {
      success: result.success,
      context: result.context || this.appContext.context,
      modelFile
    };
  }

  /**
   * Main entry point for quality experiments
   * Called from ModelSelectionPage or App.tsx
   */
  async runQualityExperiments() {
    console.log('🔬 Starting Quality Evaluation Experiments');

    // Keep device awake during experiments
    activateKeepAwake();

    const config = QUALITY_EXPERIMENT_CONFIG;

    // Validate configuration
    const validation = this.validateConfig();
    if (!validation.valid) {
      deactivateKeepAwake();
      throw new Error(`Configuration invalid: ${validation.issues.join(', ')}`);
    }

    // Display experiment summary
    const summary = this.getExperimentSummary();
    console.log('📊 Experiment Summary:', summary);

    // Track session start time
    this.sessionStartTime = Date.now();

    // Calculate total experiments for progress tracking
    this.totalExperiments = summary.totalExperiments;
    this.completedExperiments = 0;

    // Send initial progress update
    this.updateProgress();

    try {
      // Iterate through all configurations
      for (const model of config.models) {
        // Check for cancellation before each model
        if (this.isCancelled()) {
          console.log('🛑 Quality experiment cancelled before model:', model);
          break;
        }

        for (const quantLevel of config.quantizationLevels) {
          // Check for cancellation before each quantization level
          if (this.isCancelled()) {
            console.log('🛑 Quality experiment cancelled before quantization:', quantLevel);
            break;
          }

          await this.runModelExperiments(model, quantLevel);
        }

        // Break outer loop if cancelled
        if (this.isCancelled()) {
          break;
        }
      }

      // Track session end time
      this.sessionEndTime = Date.now();

      // Check if cancelled
      if (this.isCancelled()) {
        console.log('🛑 Quality experiment was cancelled');

        // Export partial results if any
        let exportPath = null;
        if (this.responses.length > 0) {
          console.log('📦 Exporting partial results...');
          const exportResult = await this.exportResults('cancelled');
          exportPath = exportResult.filepath;
        }

        // Deactivate keep awake
        deactivateKeepAwake();

        return {
          success: false,
          cancelled: true,
          responsesCollected: this.responses.length,
          exportPath
        };
      }

      // Export all responses
      const exportResult = await this.exportResults();

      console.log('✅ Quality experiments complete!');

      // Deactivate keep awake
      deactivateKeepAwake();

      return {
        success: true,
        responsesCollected: this.responses.length,
        exportPath: exportResult.filepath
      };

    } catch (error) {
      console.error('❌ Quality experiments failed:', error);

      // Try to export partial results
      try {
        if (this.responses.length > 0) {
          console.log('📦 Attempting to save partial results...');
          await this.exportResults('partial');
        }
      } catch (exportError) {
        console.error('Failed to save partial results:', exportError);
      }

      // Deactivate keep awake
      deactivateKeepAwake();

      return { success: false, error: error.message };
    }
  }

  /**
   * Run all experiments for a single model × quantization combination
   */
  async runModelExperiments(model, quantLevel) {
    const config = QUALITY_EXPERIMENT_CONFIG;
    const modelFile = `${model}-${quantLevel}`;

    console.log(`\n🤖 Testing model: ${modelFile}`);

    // Update progress with current model
    this.currentModel = model;
    this.updateProgress();

    // Load model ONCE for this model/quant combination
    const loadResult = await this.loadModelForExperiment(modelFile);
    if (!loadResult.success) {
      console.warn(`⚠️  Skipping ${modelFile} - not found`);
      return;
    }

    let localContext = loadResult.context;

    try {
      // Iterate through RAG configurations
      for (const contextConfig of config.contextLengths) {
        // Check for cancellation before each RAG config
        if (this.isCancelled()) {
          console.log('🛑 Quality experiment cancelled before RAG config:', contextConfig.label);
          return;
        }

        console.log(`\n  📚 RAG Config: ${contextConfig.label} (${contextConfig.tokens} tokens)`);

        // Update progress with current RAG config
        this.currentConfig = contextConfig.label;
        this.updateProgress();

        // Iterate through queries
        for (const testQuery of config.evaluationQueries) {
          // Check for cancellation before each query
          if (this.isCancelled()) {
            console.log('🛑 Quality experiment cancelled before query:', testQuery.id);
            return;
          }

          console.log(`    ❓ Query: ${testQuery.id}`);

          // Update progress with current query
          this.currentQuery = testQuery.query;
          this.updateProgress();

          // Run repetitions for this query
          for (let rep = 1; rep <= config.repetitionsPerConfig; rep++) {
            // Check for cancellation before each repetition
            if (this.isCancelled()) {
              console.log('🛑 Quality experiment cancelled before rep:', rep);
              return;
            }

            console.log(`      🔄 Rep ${rep}/${config.repetitionsPerConfig}`);

            try {
              // CRITICAL: Reload model for EVERY inference to ensure true cold-start TTFT
              // Without this, llama.cpp's prompt caching could reuse KV cache from previous
              // inference (same system prompt prefix), making TTFT artificially faster.
              // Skip only for the very first inference (rep=1, first query, first RAG config)
              const isVeryFirstInference = (rep === 1 &&
                testQuery === config.evaluationQueries[0] &&
                contextConfig === config.contextLengths[0]);

              if (!isVeryFirstInference) {
                // NOTE: Don't manually release localContext here!
                // loadModelForExperiment -> loadModel -> forceMemoryCleanup handles cleanup.
                // Manual release causes "Context not found" errors on double-release.

                // Reload model for fresh cold start (no KV cache carryover)
                const reloadResult = await this.loadModelForExperiment(modelFile);
                if (!reloadResult.success) {
                  throw new Error(`Model reload failed: ${modelFile}`);
                }
                localContext = reloadResult.context;

                // Minimal cooldown (5s vs 10-60s for performance)
                if (config.cooldownBetweenReps > 0) {
                  await new Promise(resolve =>
                    setTimeout(resolve, config.cooldownBetweenReps)
                  );
                }
              }

              // CRITICAL FIX: Clear RAG cache before EACH query to ensure fresh retrieval
              // This ensures we're measuring actual RAG performance, not cache hits
              if (contextConfig.tokens > 35) {
                RAGService.clearCaches();
                console.log('      🗑️  Cleared RAG cache for fresh retrieval');
              }

              // Run single quality inference
              const response = await this.runQualityInference(
                localContext,
                model,
                quantLevel,
                contextConfig,
                testQuery,
                rep
              );

              this.responses.push(response);

              // Update progress after successful inference
              this.completedExperiments++;
              this.updateProgress();

            } catch (error) {
              // If cancelled, exit immediately instead of continuing
              if (error.message === 'CANCELLED' || this.isCancelled()) {
                console.log('🛑 Exiting experiment loops due to cancellation');
                return; // Exit runModelExperiments entirely
              }
              console.error(`      ❌ Rep ${rep} failed:`, error.message);
              // Continue with next repetition for other errors
            }
          }
        }
      }

    } finally {
      // NOTE: Don't manually release localContext here!
      // The context will be cleaned up by:
      // 1. loadModel -> forceMemoryCleanup when the next model loads
      // 2. Or by normal app lifecycle when experiments complete
      // Manual release causes "Context not found" errors because localContext
      // and App.tsx's context state point to the same native object.
      localContext = null; // Just clear the reference
    }
  }

  /**
   * Run a single quality inference
   *
   * KEY DIFFERENCES from performance inference:
   * - No metrics collection
   * - Higher token limit (500)
   * - Save full RAG context
   * - Include ground truth
   * - Collect TTFT and TPS for UX analysis
   */
  async runQualityInference(context, model, quantLevel, contextConfig, testQuery, repetition) {
    const startTime = Date.now();

    // Generate experiment ID
    const experimentId = generateQualityExperimentId(
      model,
      quantLevel,
      contextConfig,
      testQuery.id,
      repetition
    );

    // 1. Retrieve documents (if not no_rag)
    let retrievedDocuments = [];
    let ragContext = null;
    let ragRetrievalTime = 0;
    let actualContextTokens = 0;

    if (contextConfig.tokens > 35) {
      // Check for cancellation before RAG retrieval
      if (this.isCancelled()) {
        throw new Error('CANCELLED');
      }

      const ragStart = Date.now();

      // bm25_light_rag (H1 reviewer non-semantic retrieval baseline): documents are
      // ranked offline by BM25 (scripts/bm25_baseline/bm25_retrieval.py) rather than
      // live HNSW similarity. Only the ranking differs — content is loaded on-device
      // via the same RAGService.loadDocument() used by the live retrieval path, and
      // the resulting shape below is identical either way.
      let ragResult;
      if (contextConfig.label === 'bm25_light_rag') {
        console.log(`      📚 Using precomputed BM25 context for ${testQuery.id}`);
        const precomputed = BM25_LIGHT_RAG_CONTEXTS[testQuery.id];
        if (!precomputed) {
          console.warn(`      ⚠️ No precomputed BM25 context for query ${testQuery.id}`);
          ragResult = { documents: [], actualTokens: 0 };
        } else {
          const documents = [];
          for (let i = 0; i < precomputed.docIds.length; i++) {
            const docId = precomputed.docIds[i];
            const docIndex = parseInt(docId.split('_')[1], 10);
            try {
              const doc = await RAGService.loadDocument(docIndex);
              // BM25 score (not a 0-1 cosine similarity — scale differs from HNSW docs,
              // but preserves relative ranking for inspection/debugging)
              documents.push({ ...doc, relevanceScore: precomputed.bm25Scores?.[i], retrievalIndex: i });
            } catch (error) {
              console.warn(`      ⚠️ Failed to load BM25 document ${docId}:`, error);
            }
          }
          ragResult = { documents, actualTokens: precomputed.actualTokens };
        }
      } else {
        console.log(`      📚 Attempting token-based RAG retrieval: target ${contextConfig.tokens} tokens`);

        // Use token-based retrieval to fill the token budget (not fixed chunk count)
        // This ensures consistent context sizes regardless of individual document lengths
        ragResult = await RAGService.querySimilarDocumentsByTokens(
          testQuery.query,
          contextConfig.tokens,  // Target token budget
          20  // Max chunks to consider
        );
      }

      ragRetrievalTime = Date.now() - ragStart;

      console.log(`      📚 RAG result: ${ragResult?.documents?.length || 0} documents, ${ragResult?.actualTokens || 0}/${contextConfig.tokens} tokens in ${ragRetrievalTime}ms`);

      // Check for cancellation after RAG retrieval
      if (this.isCancelled()) {
        throw new Error('CANCELLED');
      }

      // querySimilarDocumentsByTokens returns { documents, actualTokens, targetTokens, queryTime, cacheStats }
      if (ragResult && ragResult.documents && ragResult.documents.length > 0) {
        const selectedDocs = ragResult.documents;
        actualContextTokens = ragResult.actualTokens || 0;

        console.log(`      📚 Selected ${selectedDocs.length} documents (${actualContextTokens} tokens) for context`);

        // Format documents for LLM
        ragContext = selectedDocs
          .map((doc, i) => `[Document ${i+1}]\n${doc.text || doc.content || ''}`)
          .join('\n\n');

        // Save full document metadata with correct field names
        // Documents have: text, id, metadata, distance, relevanceScore, retrievalIndex
        retrievedDocuments = selectedDocs.map(doc => ({
          id: doc.id || 'unknown',
          text: doc.text || doc.content || '',
          similarity: doc.relevanceScore || (1 / (1 + parseFloat(doc.distance || 0))),
          distance: doc.distance,
          source: doc.metadata?.source || 'unknown',
          tokenCount: doc.metadata?.token_count || 0,
          retrievalIndex: doc.retrievalIndex
        }));

        console.log(`      📚 retrievedDocuments array has ${retrievedDocuments.length} items`);
      } else {
        console.warn(`      ⚠️ RAG retrieval returned no documents!`);
      }
    } else {
      console.log(`      📚 No RAG for this config (tokens=${contextConfig.tokens})`);
    }

    // 2. Build prompt (from shared ExperimentPrompts.js)
    const userPrompt = formatUserPrompt(testQuery.query, ragContext);

    // 3. Generate response WITH TTFT AND TPS TRACKING
    const generationStart = Date.now();
    let ttft = 0; // Time to first token
    let firstTokenReceived = false;
    let wasCancelled = false;
    let stopRequested = false;

    const completion = await context.completion({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: QUALITY_EXPERIMENT_CONFIG.generationSettings.maxTokens,
      temperature: QUALITY_EXPERIMENT_CONFIG.generationSettings.temperature,
      top_p: QUALITY_EXPERIMENT_CONFIG.generationSettings.topP,
    }, (token) => {
      // Streaming callback - capture TTFT on first token
      if (!firstTokenReceived) {
        ttft = Date.now() - generationStart;
        firstTokenReceived = true;
      }

      // Check for cancellation during generation - call stopCompletion to abort
      if (!stopRequested && this.isCancelled()) {
        stopRequested = true;
        wasCancelled = true;
        console.log('🛑 Calling stopCompletion to abort inference');
        // Call stopCompletion on the context - this actually stops llama.rn
        context.stopCompletion().catch(err => {
          console.warn('stopCompletion error:', err);
        });
      }
    });

    // If cancelled during inference, throw to trigger early exit
    if (wasCancelled) {
      throw new Error('CANCELLED');
    }

    const generationTime = Date.now() - generationStart;
    const totalTime = Date.now() - startTime;

    // 4. Get actual token counts
    let prefillTokenCount = 0;
    let responseTokenCount = 0;

    try {
      const formattedChat = await context.getFormattedChat([
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ]);
      const prefillTokens = await context.tokenize(formattedChat.prompt);
      prefillTokenCount = prefillTokens.tokens.length;

      const responseTokens = await context.tokenize(completion.text);
      responseTokenCount = responseTokens.tokens.length;
    } catch (error) {
      console.warn('Token counting failed:', error.message);
      // Continue without token counts
    }

    // Calculate TPS (tokens per second)
    const tps = responseTokenCount > 0 && generationTime > 0
      ? (responseTokenCount / (generationTime / 1000))
      : 0;

    // 5. Build response object for export
    return {
      experimentId,
      timestamp: new Date().toISOString(),

      // Model configuration
      model,
      quantization: quantLevel,
      ragConfig: contextConfig.label,

      // RAG token tracking (top-level for analysis)
      targetTokenBudget: contextConfig.tokens,
      actualContextTokens: actualContextTokens,

      // Query information
      queryId: testQuery.id,
      query: testQuery.query,
      queryCategory: testQuery.category,
      repetition,

      // PISA metadata (for PISA-based analysis)
      pisaLevel: testQuery.pisaLevel || null,
      contentArea: testQuery.contentArea || null,
      cognitiveProcess: testQuery.cognitiveProcess || null,
      ukSpecific: testQuery.ukSpecific || false,

      // Generated response
      response: completion.text,

      // RAG information (CRITICAL for evaluation)
      retrievedDocuments,  // Full documents for RAGAS
      ragContext,          // Full context for hallucination detection

      // Performance metadata (for UX analysis)
      performance: {
        totalInferenceTime: totalTime,
        generationTime,
        ragRetrievalTime,
        tokensGenerated: responseTokenCount,
        prefillTokens: prefillTokenCount,
        // NEW: UX metrics
        ttft: ttft,  // Time to first token (includes RAG + prefill)
        tps: tps,    // Tokens per second during generation
        // Breakdown for analysis
        ttftIncludesRAG: contextConfig.tokens > 35,
        effectiveTTFT: ttft,  // Total user-perceived latency
        ragOverhead: ragRetrievalTime,
        // Token-based context tracking
        targetContextTokens: contextConfig.tokens,
        actualContextTokens: actualContextTokens,
        documentsRetrieved: retrievedDocuments.length
      },

      // Ground truth for evaluation
      groundTruth: getGroundTruthForQuery(testQuery.id)
    };
  }

  /**
   * Export results to JSON files in organized directory structure
   * Path: experiments/quality/<model>/<quantization>/quality_responses_*.json
   * Creates separate files for each model to keep data organized
   */
  async exportResults(suffix = '') {
    console.log('\n💾 Exporting quality evaluation results...');

    if (this.responses.length === 0) {
      console.log('⚠️ No responses to export');
      return { success: false, filepaths: [] };
    }

    // Group responses by model and quantization
    const responsesByModel = {};
    for (const response of this.responses) {
      const key = `${response.model}|${response.quantization}`;
      if (!responsesByModel[key]) {
        responsesByModel[key] = [];
      }
      responsesByModel[key].push(response);
    }

    // Prepare session info for unified schema
    const sessionInfo = {
      sessionId: this.sessionId,
      sessionType: 'quality_evaluation',
      startTime: this.sessionStartTime || this.sessionTimestamp,
      endTime: this.sessionEndTime || Date.now()
    };

    const exportedFiles = [];

    // Export separate file for each model/quantization combination
    for (const [key, modelResponses] of Object.entries(responsesByModel)) {
      const [modelName, quantization] = key.split('|');

      try {
        // Format responses for this model
        const exportData = formatQualityExport(modelResponses, sessionInfo);

        // Get organized export path
        const filepath = await ExportPathManager.getQualityFilePath(
          modelName,
          quantization,
          this.sessionTimestamp
        );

        // Write to file
        await RNFS.writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf8');

        console.log(`✅ Exported ${modelResponses.length} responses for ${modelName}:`);
        console.log(`   ${filepath}`);
        exportedFiles.push(filepath);

      } catch (error) {
        console.error(`❌ Export failed for ${modelName}:`, error);
      }
    }

    console.log(`\n📂 ${exportedFiles.length} file(s) saved to Downloads/PocketLit/experiments/quality/`);
    console.log('💡 Access via: Files app → Downloads → PocketLit → experiments → quality');

    // Return both singular filepath (for display) and plural filepaths (for completeness)
    // filepath uses the first exported file, or extracts just filename for cleaner display
    const firstFile = exportedFiles[0] || '';
    const displayFilename = firstFile.split('/').pop() || firstFile;

    return {
      success: true,
      filepath: displayFilename,  // Just filename for cleaner Alert display
      filepaths: exportedFiles    // Full paths for programmatic access
    };
  }

  /**
   * Validate experiment configuration
   */
  validateConfig() {
    const config = QUALITY_EXPERIMENT_CONFIG;
    const issues = [];

    if (config.models.length === 0) {
      issues.push('No models configured');
    }

    if (config.evaluationQueries.length === 0) {
      issues.push('No evaluation queries configured');
    }

    if (config.generationSettings.maxTokens < 100) {
      issues.push('maxTokens too low for quality evaluation');
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  /**
   * Get experiment summary for display
   */
  getExperimentSummary() {
    const config = QUALITY_EXPERIMENT_CONFIG;

    const totalExperiments =
      config.models.length *
      config.quantizationLevels.length *
      config.contextLengths.length *
      config.evaluationQueries.length *
      config.repetitionsPerConfig;

    return {
      models: config.models.length,
      ragConfigs: config.contextLengths.length,
      queries: config.evaluationQueries.length,
      repetitions: config.repetitionsPerConfig,
      totalExperiments,
      estimatedDuration: `${Math.ceil(totalExperiments * 35 / 60)} minutes`
    };
  }
}

/**
 * Convenience function for App.tsx integration
 *
 * USAGE in App.tsx:
 *
 * import { runQualityExperiments } from './src/services/QualityExperimentRunner';
 *
 * const startQualityExperiments = async () => {
 *   const runner = new QualityExperimentRunner(this);
 *   const result = await runner.runQualityExperiments();
 *
 *   if (result.success) {
 *     Alert.alert(
 *       'Quality Experiments Complete',
 *       `Collected ${result.responsesCollected} responses.`
 *     );
 *   }
 * };
 */
export const runQualityExperiments = async (appContext) => {
  const runner = new QualityExperimentRunner(appContext);
  return await runner.runQualityExperiments();
};

export default QualityExperimentRunner;
