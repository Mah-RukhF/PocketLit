#include "perfetto_config.h"

// Define trace categories for LLM academic research
PERFETTO_DEFINE_CATEGORIES(
    perfetto::Category("llm_inference")
        .SetDescription("LLM inference events"),
    perfetto::Category("llm_dvfs")
        .SetDescription("DVFS correlation events"),
    perfetto::Category("llm_memory")
        .SetDescription("Memory allocation events"),
    perfetto::Category("llm_system")
        .SetDescription("System resource metrics"),
    perfetto::Category("llm_performance")
        .SetDescription("Performance counters and timing"),
    perfetto::Category("llm_academic")
        .SetDescription("Academic research specific events")
);

// Static storage for track events
PERFETTO_TRACK_EVENT_STATIC_STORAGE();