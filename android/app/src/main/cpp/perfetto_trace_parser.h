#ifndef PERFETTO_TRACE_PARSER_H
#define PERFETTO_TRACE_PARSER_H

#include "academic_perfetto_controller.h"
#include <perfetto.h>
#include <vector>
#include <string>

/**
 * PERFETTO ONLY trace parser for academic DVFS analysis
 * NO SNAPSHOT DATA - PURE PERFETTO PARSING
 */
class PerfettoTraceParser {
public:
    /**
     * Parse PERFETTO trace data for academic DVFS analysis
     * @param trace_data Raw PERFETTO trace data
     * @return Parsed academic export data with DVFS correlations
     */
    AcademicExportData parseAcademicDVFSTrace(const std::vector<char>& trace_data);
    
    /**
     * Export parsed data to JSON format
     * @param export_data Parsed academic data
     * @return JSON string representation
     */
    std::string exportToJSON(const AcademicExportData& export_data);

private:
    /**
     * Parse DVFS correlation data from PERFETTO ftrace events
     */
    void parseDVFSCorrelationData(const perfetto::protos::pbzero::Trace& trace, 
                                  AcademicExportData& export_data);
    
    /**
     * Parse inference phase data from PERFETTO track events
     */
    void parseInferencePhaseData(const perfetto::protos::pbzero::Trace& trace,
                                 AcademicExportData& export_data);
    
    /**
     * Correlate DVFS data with specific inference phases
     */
    void correlateDVFSWithInference(InferenceData& inference,
                                    const AcademicExportData& export_data,
                                    uint64_t start_timestamp,
                                    uint64_t end_timestamp);
    
    /**
     * Parse and analyze system-wide DVFS patterns
     */
    void parseSystemAnalysis(const perfetto::protos::pbzero::Trace& trace,
                            AcademicExportData& export_data);
};

#endif // PERFETTO_TRACE_PARSER_H