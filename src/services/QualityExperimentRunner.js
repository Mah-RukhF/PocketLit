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
import RAGService from './RAGService';
import ExportPathManager from '../utils/ExportPathManager';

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

    // Session tracking (harmonized with PerformanceExperimentRunner)
    this.sessionId = `quality_experiment_${this.sessionTimestamp}`;
    this.sessionStartTime = null;  // Set when experiments start
    this.sessionEndTime = null;    // Set when experiments complete

    // Validate app context has required methods
    this.validateAppContext();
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

    try {
      // Iterate through all configurations
      for (const model of config.models) {
        for (const quantLevel of config.quantizationLevels) {
          await this.runModelExperiments(model, quantLevel);
        }
      }

      // Track session end time
      this.sessionEndTime = Date.now();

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
        console.log(`\n  📚 RAG Config: ${contextConfig.label} (${contextConfig.tokens} tokens)`);

        // Iterate through queries
        for (const testQuery of config.evaluationQueries) {
          console.log(`    ❓ Query: ${testQuery.id}`);

          // Run repetitions for this query
          for (let rep = 1; rep <= config.repetitionsPerConfig; rep++) {
            console.log(`      🔄 Rep ${rep}/${config.repetitionsPerConfig}`);

            try {
              // CRITICAL FIX: Reload context AND clear RAG cache for each repetition
              if (rep > 1) {
                // Release previous context
                await localContext.release();

                // Reload model for fresh cold start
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
              if (contextConfig.ragChunks > 0) {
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

            } catch (error) {
              console.error(`      ❌ Rep ${rep} failed:`, error.message);
              // Continue with next repetition
            }
          }
        }
      }

    } finally {
      // Cleanup context
      if (localContext) {
        try {
          await localContext.release();
        } catch (error) {
          console.error('Failed to release context:', error);
        }
      }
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

    if (contextConfig.ragChunks > 0) {
      const ragStart = Date.now();

      // Retrieve documents
      const ragResult = await RAGService.querySimilarDocuments(
        testQuery.query,
        contextConfig.ragChunks * 2,  // Get more candidates
        null  // No stats update needed
      );

      ragRetrievalTime = Date.now() - ragStart;

      // FIXED: querySimilarDocuments returns { documents, queryTime, cacheStats }
      // No 'success' field - if it succeeds, documents will be populated
      if (ragResult && ragResult.documents && ragResult.documents.length > 0) {
        const selectedDocs = ragResult.documents.slice(0, contextConfig.ragChunks);

        // Format documents for LLM
        ragContext = selectedDocs
          .map((doc, i) => `[Document ${i+1}]\n${doc.text || doc.content || ''}`)
          .join('\n\n');

        // FIXED: Save full document metadata with correct field names
        // Documents have: text, id, metadata, distance, relevanceScore, retrievalIndex
        retrievedDocuments = selectedDocs.map(doc => ({
          id: doc.id || 'unknown',
          text: doc.text || doc.content || '',
          similarity: doc.relevanceScore || (1 / (1 + parseFloat(doc.distance || 0))),
          distance: doc.distance,
          source: doc.metadata?.source || 'unknown',
          retrievalIndex: doc.retrievalIndex
        }));
      }
    }

    // 2. Build prompt
    const systemPrompt = "You are a helpful financial literacy assistant for UK consumers. Provide accurate, clear explanations based on UK financial regulations and consumer guidance.";

    let userPrompt;
    if (ragContext) {
      userPrompt = `Context information:\n${ragContext}\n\nQuestion: ${testQuery.query}\n\nPlease provide a comprehensive answer based on the context provided.`;
    } else {
      userPrompt = testQuery.query;
    }

    // 3. Generate response WITH TTFT AND TPS TRACKING
    const generationStart = Date.now();
    let ttft = 0; // Time to first token
    let firstTokenReceived = false;

    const completion = await context.completion({
      messages: [
        { role: 'system', content: systemPrompt },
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
    });

    const generationTime = Date.now() - generationStart;
    const totalTime = Date.now() - startTime;

    // 4. Get actual token counts
    let prefillTokenCount = 0;
    let responseTokenCount = 0;

    try {
      const formattedChat = await context.getFormattedChat([
        { role: 'system', content: systemPrompt },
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

      // Query information
      queryId: testQuery.id,
      query: testQuery.query,
      queryCategory: testQuery.category,
      repetition,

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
        ttftIncludesRAG: contextConfig.ragChunks > 0,
        effectiveTTFT: ttft,  // Total user-perceived latency
        ragOverhead: ragRetrievalTime
      },

      // Ground truth for evaluation
      groundTruth: getGroundTruthForQuery(testQuery.id)
    };
  }

  /**
   * Export results to JSON file in organized directory structure
   * Path: experiments/quality/<model>/<quantization>/quality_responses_*.json
   */
  async exportResults(suffix = '') {
    console.log('\n💾 Exporting quality evaluation results...');

    // Prepare session info for unified schema
    const sessionInfo = {
      sessionId: this.sessionId,
      sessionType: 'quality_evaluation',
      startTime: this.sessionStartTime || this.sessionTimestamp,
      endTime: this.sessionEndTime || Date.now()
    };

    // Format for Python evaluation pipeline (schema v2.0.0)
    const exportData = formatQualityExport(this.responses, sessionInfo);

    // Extract model and quantization from first response (all same in session)
    let modelName = 'unknown';
    let quantization = 'unknown';

    if (this.responses.length > 0) {
      const firstResponse = this.responses[0];
      modelName = firstResponse.model || 'unknown';
      quantization = firstResponse.quantization || 'unknown';
    }

    try {
      // Get organized export path
      const filepath = await ExportPathManager.getQualityFilePath(
        modelName,
        quantization,
        this.sessionTimestamp
      );

      // Write to file
      await RNFS.writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf8');

      console.log(`✅ Exported ${this.responses.length} responses to:`);
      console.log(`   ${filepath}`);
      console.log('\nOrganized export structure:');
      console.log(`   experiments/quality/${modelName}/${quantization.replace('.gguf', '')}/`);
      console.log('\nNext steps:');
      console.log('1. Transfer this file to your desktop: experiment_data/quality/');
      console.log('2. Run: cd analysis/quality && python evaluate_financial_quality.py --input <file>');

      return { success: true, filepath };

    } catch (error) {
      console.error('❌ Export failed:', error);
      throw error;
    }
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
