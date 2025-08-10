Detailed Consolidation Plan

  Phase 1: Create Unified Controller

  perfetto_dvfs_controller.h/cpp - Merge ALL functionality:

  class PerfettoDVFSController {
  private:
      // From both controllers
      std::unique_ptr<perfetto::TracingSession> session_;
      std::atomic<bool> is_tracing{false};
      std::atomic<bool> continuous_monitoring{false};
      std::atomic<bool> is_academic_mode{false};
      std::string session_id_;

  public:
      // Singleton
      static PerfettoDVFSController& getInstance();

      // Core tracing (from PerfettoLLMTracer)
      bool initialize();
      bool startTrace(const std::string& categories);
      bool stopTrace();
      bool isTracing() const;

      // Academic session (from AcademicPerfettoController)
      bool startAcademicDVFSSession(const std::string& session_id);
      AcademicExportData exportAcademicDVFSData();
      void markInferencePhaseForDVFS(const std::string& phase, ...);

      // All metric collection (KEEP ALL - needed for correlation)
      EnhancedCpuMetrics getEnhancedCpuMetrics();
      EnhancedBatteryMetrics getEnhancedBatteryMetrics();
      EnhancedThermalMetrics getEnhancedThermalMetrics();
      EnhancedProcessMetrics getEnhancedProcessMetrics();

      // Real-time metrics
      double getCurrentCpuUsage();
      double getProcessCpuUsage();
      long getCurrentMemoryUsage();
      long getProcessMemoryUsage();

      // Inference tracking
      void traceInferenceStart(const std::string& model, int context);
      void traceInferenceEnd();
      void tracePrefillStart(int tokens);
      void tracePrefillEnd();
      void traceDecodeStart();
      void traceDecodeEnd();
      void traceTokenGenerated(const std::string& token, int id);

      // Continuous monitoring
      void startContinuousMonitoring();
      void stopContinuousMonitoring();
  };

  Phase 2: Update JSI Bridge

  jsi_bridge.cpp - Update to use unified controller:
  - Change all references from PerfettoLLMTracer::getInstance() to
  PerfettoDVFSController::getInstance()
  - Add academic-specific JSI methods for PerformanceMonitor.js
  - Keep all existing methods for PerfettoLLMTracer.js compatibility

  Phase 3: Update Build System

  CMakeLists.txt changes:
  # Replace multiple source files with unified controller
  add_library(
      perfetto_dvfs_native
      SHARED
      ${JSI_LIB_PATH}
      perfetto_dvfs_controller.cpp  # Single unified file
      jsi_bridge.cpp
      ${PERFETTO_SDK_PATH}/perfetto.cc
  )

  Phase 4: File Cleanup

  Remove:
  - perfetto_llm_integration.h/cpp
  - academic_perfetto_controller.h/cpp
  - perfetto_trace_parser.h/cpp
  - perfetto_config.h/cpp

  Keep:
  - perfetto/ - SDK unchanged
  - jsi_bridge.cpp - Updated to use unified controller
  - com_smartva_HNSWModule.h, hnsw_jni.cpp - Unrelated to Perfetto

  Critical Requirements:

  ✅ MUST preserve all JS functionality:
  - All 15+ methods expected by PerfettoLLMTracer.js
  - All 3 academic methods expected by PerformanceMonitor.js
  - All correlation metrics (CPU, memory, battery, thermal)
  - All data structures in export format

  ✅ Implementation approach:
  - Inline all configuration setup directly in unified controller
  - Inline all trace parsing logic
  - Maintain both real-time and academic export modes
  - Keep ALL metric collection for DVFS correlation analysis

  Result: ~60% code reduction while preserving 100% functionality.