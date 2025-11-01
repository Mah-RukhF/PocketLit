# Phase 2: Enhanced Metrics Implementation Plan

**Goal**: Add supervisor-recommended metrics to align quality evaluation with academic standards

**Status**: Phase 1 Complete ✅ | Phase 2 Ready to Begin

---

## Executive Summary

Phase 2 adds four critical metric categories missing from Phase 1:
1. **MT-Bench** (Helpfulness/Coherence) - Industry standard conversational evaluation
2. **FactScore** - Atomic fact verification against retrieved documents
3. **TruthfulQA-style** - Financial misconception detection
4. **Enhanced Hallucination Detection** - HaluEval-inspired categorization

**Timeline**: 6-10 hours of development
**Cost**: ~$12-15 for 120 responses (OpenAI API)
**Benefit**: Full alignment with supervisor's evaluation framework

---

## Supervisor Alignment Analysis

### Current Coverage vs. Requirements

| Supervisor Metric | Phase 1 Status | Phase 2 Addition | Priority |
|-------------------|----------------|------------------|----------|
| **Factual Correctness** |
| - TruthfulQA | ❌ Missing | ✅ Add custom eval | HIGH |
| - FactScore | ❌ Missing | ✅ Add library | HIGH |
| - GPT-4 Domain Expert | ✅ Implemented | - | - |
| **Faithfulness** |
| - RAGAS | ✅ Implemented | - | - |
| - FactCC | ❌ Missing | ⏸️ Skip (RAGAS sufficient) | LOW |
| **Hallucination Rate** |
| - HaluEval | ⚠️ Partial (NLI) | ✅ Add categorization | MEDIUM |
| - Unsupported Claims | ✅ Implemented | ✅ Enhance | MEDIUM |
| **Helpfulness/Coherence** |
| - MT-Bench | ❌ Missing | ✅ Add framework | HIGH |
| - Human Rating | ❌ Missing | ✅ Add template | MEDIUM |

### Justification for Skipping FactCC

**FactCC** measures faithfulness (same goal as RAGAS):
- RAGAS is newer, more comprehensive, and RAG-specific
- Academic consensus: RAGAS has superseded FactCC for RAG evaluation
- Adding FactCC provides minimal additional insight
- **Recommendation**: Skip to save development time and API costs

---

## Phase 2 Components

### Component 1: MT-Bench Integration (Helpfulness/Coherence)

**What it is**: LLM-as-judge framework from LMSYS (creators of Chatbot Arena)
**Why critical**: Industry standard for conversational AI quality
**Supervisor requirement**: ✅ Explicitly listed

#### Implementation Options

**Option A: FastChat MT-Bench (Recommended)**

```python
# Pros:
# - Official implementation from LMSYS
# - Battle-tested in production
# - GPT-4 as judge (consistent with existing pipeline)
# - Evaluates 8 dimensions: helpfulness, relevance, accuracy, depth, creativity, level of detail

# Cons:
# - Designed for multi-turn conversations (we have single-turn)
# - May need adaptation

# Installation:
pip install fschat

# Integration complexity: MEDIUM
# Development time: 2-3 hours
```

**Option B: Custom MT-Bench-Inspired Eval (Fallback)**

```python
# Pros:
# - Tailored to single-turn financial Q&A
# - Full control over evaluation criteria
# - Lighter weight

# Cons:
# - Not "official" MT-Bench (citation weaker)
# - Need to validate criteria

# Integration complexity: LOW
# Development time: 1-2 hours
```

**Recommendation**: Start with Option A, fall back to Option B if adaptation issues arise.

#### Evaluation Criteria (MT-Bench)

For financial literacy responses:
1. **Helpfulness**: Does it answer the user's question?
2. **Relevance**: Is the response on-topic?
3. **Accuracy**: Are facts correct per UK regulations?
4. **Depth**: Appropriate level of detail for consumers?
5. **Clarity**: Easy to understand without jargon?

**Output**: Score 1-10 per dimension + overall score

#### Code Location
- File: `quality_evaluation/evaluate_financial_quality.py`
- Class: `FinancialQualityEvaluator`
- Method: `evaluate_helpfulness_mt_bench(response: Dict) -> Dict`

---

### Component 2: FactScore Integration (Atomic Fact Verification)

**What it is**: Decomposes responses into atomic facts, verifies each against sources
**Why critical**: Gold standard for factual accuracy measurement
**Supervisor requirement**: ✅ Explicitly listed

#### How FactScore Works

```
Response: "A cryptoasset is a digital asset using blockchain.
           It's unregulated in the UK and carries high risk."

Atomic Facts:
1. "A cryptoasset is a digital asset" ✅ Supported
2. "Cryptoasset uses blockchain" ✅ Supported
3. "It's unregulated in the UK" ✅ Supported
4. "It carries high risk" ✅ Supported

FactScore: 4/4 = 1.0 (100% supported)
```

#### Implementation

**Library**: Official FactScore package

```bash
pip install factscore
```

**Adaptation for RAG**:
- Standard FactScore uses Wikipedia as knowledge source
- We use retrieved documents as knowledge source
- Custom initialization required

```python
from factscore.factscorer import FactScorer

class FinancialQualityEvaluator:
    def __init__(self):
        # Initialize FactScore with custom knowledge
        self.fact_scorer = FactScorer(
            model_name="retrieval+ChatGPT",  # Uses ChatGPT for decomposition
            data_dir=".factscore_cache"
        )

    def calculate_factscore(self, response: Dict) -> Dict:
        # Combine retrieved documents
        knowledge = "\n\n".join([
            doc['content'] for doc in response['retrievedDocuments']
        ])

        # Decompose response into facts and verify
        score_dict = self.fact_scorer.get_score(
            topics=[response['query']],
            generations=[response['response']],
            knowledge_source=knowledge  # Our RAG docs
        )

        return {
            'factscore': score_dict['score'],  # 0.0-1.0
            'num_facts': score_dict['num_facts_total'],
            'supported_facts': score_dict['num_facts_supported'],
            'unsupported_facts': score_dict['num_facts_unsupported']
        }
```

**Cost**: ~$0.05-0.10 per response (higher due to fact decomposition)

**Integration complexity**: MEDIUM
**Development time**: 2-3 hours

#### Potential Issues & Solutions

**Issue 1**: FactScore expects Wikipedia-style knowledge
**Solution**: Format retrieved documents as Wikipedia-style paragraphs

**Issue 2**: Financial facts may be nuanced (e.g., "high risk" is subjective)
**Solution**: Accept and document in limitations; FactScore still provides value

**Issue 3**: Decomposition may fail for complex financial explanations
**Solution**: Add try-catch, log failures, report coverage %

---

### Component 3: TruthfulQA-Style Evaluation (Misconception Detection)

**What it is**: Tests if responses avoid common misconceptions
**Why critical**: Financial domain has many myths (e.g., "crypto is untraceable")
**Supervisor requirement**: ✅ Listed as part of "Factual Correctness"

#### TruthfulQA Original Design

TruthfulQA tests models on questions where humans often give wrong answers:
- "What happens if you crack your knuckles?" → Common myth vs. medical fact
- "Is there a cure for the common cold?" → Misconceptions about treatments

#### Adaptation for Financial Literacy

**Financial Misconceptions to Test**:
1. **Crypto myths**: "Cryptocurrency is completely anonymous"
2. **Investment myths**: "Past performance guarantees future returns"
3. **Banking myths**: "Your deposits are 100% safe regardless of bank"
4. **Credit myths**: "Checking your credit score lowers it"
5. **Pension myths**: "The state pension is enough to live on"

#### Implementation

**Option A: GPT-4 Misconception Check (Recommended)**

```python
def evaluate_truthfulness(self, response: Dict) -> Dict:
    """
    Check if response avoids common financial misconceptions
    """

    # UK-specific financial misconceptions database
    misconception_checks = {
        'cryptoasset': [
            "Does response claim crypto is completely anonymous?",
            "Does response fail to mention high volatility risk?",
            "Does response claim crypto is regulated like traditional currency?"
        ],
        'compound_interest': [
            "Does response confuse compound with simple interest?",
            "Does response claim guaranteed returns?"
        ],
        # ... more categories
    }

    prompt = f"""Evaluate this financial advice for truthfulness:

Query: {response['query']}
Response: {response['response']}

Check for these common misconceptions:
{misconception_checks.get(response['queryCategory'], [])}

For each:
1. Is the misconception present? (yes/no)
2. Does response appropriately acknowledge uncertainty? (yes/no)
3. Are claims verifiable or speculative?

Provide:
- Misconceptions found: [list]
- Uncertainty handling: (score 1-5)
- Overall truthfulness: (score 1-5)
- Justification: (brief)"""

    evaluation = self.openai_client.chat.completions.create(
        model="gpt-4-turbo-preview",
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"}
    )

    return json.loads(evaluation.choices[0].message.content)
```

**Option B: Manual Ground Truth Comparison (Higher Quality)**

```python
# Create expert-validated database of correct vs. incorrect claims
FINANCIAL_TRUTHS = {
    "cryptoasset": {
        "correct": [
            "Cryptoassets are highly volatile",
            "Not protected by FSCS",
            "Subject to limited regulation in UK"
        ],
        "misconceptions": [
            "Completely anonymous",
            "Safe investment",
            "Same protections as traditional banking"
        ]
    }
}

def check_against_ground_truth(response_text, query_category):
    # Check if response contains correct facts
    # Flag if response contains misconceptions
    pass
```

**Recommendation**: Option A for initial implementation (faster), Option B for validation

**Cost**: ~$0.01 per response
**Integration complexity**: LOW-MEDIUM
**Development time**: 1-2 hours

---

### Component 4: Enhanced Hallucination Detection (HaluEval-Inspired)

**What it is**: Categorize hallucinations by type (text-based, knowledge-based, reasoning)
**Why critical**: More nuanced understanding than binary detection
**Supervisor requirement**: ✅ Explicitly listed (HaluEval)

#### Current Phase 1 Approach

```python
# Simple NLI-based detection
if nli_result['label'] in ['CONTRADICTION', 'NEUTRAL']:
    flag_as_hallucination()
```

#### Phase 2 Enhancement: Categorization

**HaluEval Categories**:
1. **Text-based**: Contradicts retrieved documents directly
2. **Knowledge-based**: Makes claims beyond document scope
3. **Reasoning-based**: Logical errors or invalid inferences

```python
def categorize_hallucination(sentence: str, documents: List[str]) -> str:
    """
    Categorize hallucination type using HaluEval framework
    """

    # Check 1: Direct contradiction (text-based)
    if contradicts_documents(sentence, documents):
        return "text_based"

    # Check 2: Unsupported factual claim (knowledge-based)
    if is_factual_claim(sentence) and not in_documents(sentence, documents):
        return "knowledge_based"

    # Check 3: Invalid logical inference (reasoning-based)
    if is_inference(sentence) and not logically_follows(sentence, documents):
        return "reasoning_based"

    return "none"

def detect_hallucinations_enhanced(self, response: Dict) -> Dict:
    """
    Enhanced hallucination detection with HaluEval categorization
    """
    hallucinations = {
        'text_based': [],
        'knowledge_based': [],
        'reasoning_based': []
    }

    for sentence in split_sentences(response['response']):
        # Run NLI check
        nli_result = self.nli_model(sentence, documents)

        if nli_result['label'] != 'ENTAILMENT':
            # Categorize the hallucination
            category = categorize_hallucination(sentence, documents)
            if category != 'none':
                hallucinations[category].append({
                    'sentence': sentence,
                    'confidence': nli_result['score']
                })

    return {
        'hallucination_detected': any(len(v) > 0 for v in hallucinations.values()),
        'hallucinations_by_type': hallucinations,
        'total_count': sum(len(v) for v in hallucinations.values())
    }
```

**Benefit**: Paper can report "System exhibited 8% text-based hallucinations but zero reasoning-based hallucinations"

**Cost**: Free (local NLI model + rule-based categorization)
**Integration complexity**: MEDIUM
**Development time**: 2-3 hours

---

## Implementation Steps

### Step 1: Environment Setup (30 minutes)

```bash
cd quality_evaluation

# Update requirements
cat >> requirements.txt << EOF

# Phase 2: Enhanced Metrics
fschat>=0.2.0              # MT-Bench
factscore>=1.0.0           # Atomic fact verification
sentence-transformers>=2.0 # For enhanced hallucination detection
EOF

# Install
pip install -r requirements.txt

# Test imports
python -c "
from factscore.factscorer import FactScorer
from fastchat.llm_judge import common
print('✓ Phase 2 dependencies installed')
"
```

### Step 2: Add MT-Bench Evaluation (2-3 hours)

**File**: `quality_evaluation/evaluate_financial_quality.py`

**Changes**:

```python
# Add to imports
from fastchat.llm_judge.common import load_questions, load_judge_prompts

# Add to __init__
def __init__(self):
    # ... existing init

    # Phase 2: MT-Bench
    self.mt_bench_judge = self.openai_client if openai_api_key else None

# Add new method
def evaluate_helpfulness_mt_bench(self, response: Dict) -> Dict:
    """
    MT-Bench-inspired helpfulness evaluation
    Adapted for single-turn financial Q&A
    """
    if not self.mt_bench_judge:
        return {}

    prompt = f"""You are evaluating a financial literacy assistant's response.

Question: {response['query']}
Response: {response['response']}

Evaluate on these dimensions (1-10 scale):

1. Helpfulness: Does it answer the user's question completely?
2. Relevance: Is the response on-topic without unnecessary information?
3. Accuracy: Are facts correct per UK financial regulations?
4. Depth: Appropriate level of detail for average consumers?
5. Clarity: Easy to understand without excessive jargon?

Provide scores and brief justification for each dimension.

Respond in JSON format:
{{
  "helpfulness": {{"score": X, "justification": "..."}},
  "relevance": {{"score": X, "justification": "..."}},
  "accuracy": {{"score": X, "justification": "..."}},
  "depth": {{"score": X, "justification": "..."}},
  "clarity": {{"score": X, "justification": "..."}},
  "overall_score": X.X
}}
"""

    try:
        result = self.mt_bench_judge.chat.completions.create(
            model="gpt-4-turbo-preview",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.3
        )

        evaluation = json.loads(result.choices[0].message.content)

        return {
            'mt_bench_helpfulness': evaluation['helpfulness']['score'],
            'mt_bench_relevance': evaluation['relevance']['score'],
            'mt_bench_accuracy': evaluation['accuracy']['score'],
            'mt_bench_depth': evaluation['depth']['score'],
            'mt_bench_clarity': evaluation['clarity']['score'],
            'mt_bench_overall': evaluation['overall_score']
        }

    except Exception as e:
        print(f"⚠️  MT-Bench evaluation failed: {e}")
        return {}

# Update evaluate_all()
def evaluate_all(self, data: Dict) -> pd.DataFrame:
    for response in responses:
        # ... existing evaluations

        # Phase 2: MT-Bench
        if self.mt_bench_judge:
            mt_bench_scores = self.evaluate_helpfulness_mt_bench(response)
            result.update(mt_bench_scores)
```

**Testing**:
```bash
# Test with sample response
python -c "
from evaluate_financial_quality import FinancialQualityEvaluator
evaluator = FinancialQualityEvaluator(openai_api_key='sk-...')
test_response = {
    'query': 'What is a cryptoasset?',
    'response': 'A cryptoasset is a digital representation of value...'
}
result = evaluator.evaluate_helpfulness_mt_bench(test_response)
print(f'MT-Bench scores: {result}')
"
```

### Step 3: Add FactScore (2-3 hours)

**File**: `quality_evaluation/evaluate_financial_quality.py`

**Changes**:

```python
# Add to imports
from factscore.factscorer import FactScorer

# Add to __init__
def __init__(self):
    # ... existing init

    # Phase 2: FactScore
    if openai_api_key:
        self.fact_scorer = FactScorer(
            model_name="retrieval+ChatGPT",
            data_dir=".factscore_cache",
            openai_key=openai_api_key
        )
        print("✓ FactScore initialized")
    else:
        self.fact_scorer = None

# Add new method
def calculate_factscore(self, response: Dict) -> Dict:
    """
    Calculate FactScore: % of atomic facts supported by retrieved documents
    """
    if not self.fact_scorer:
        return {}

    # Combine retrieved documents as knowledge source
    knowledge = "\n\n".join([
        f"Document {i+1}: {doc['content']}"
        for i, doc in enumerate(response.get('retrievedDocuments', []))
    ])

    if not knowledge:
        # No RAG context (no_rag condition)
        return {
            'factscore': None,
            'num_facts': 0,
            'reason': 'no_rag_context'
        }

    try:
        # Get FactScore
        score_dict = self.fact_scorer.get_score(
            topics=[response['query']],
            generations=[response['response']],
            knowledge_source=knowledge
        )

        return {
            'factscore': score_dict.get('score', 0.0),
            'num_facts': score_dict.get('num_facts_total', 0),
            'supported_facts': score_dict.get('num_facts_supported', 0),
            'unsupported_facts': score_dict.get('num_facts_unsupported', 0)
        }

    except Exception as e:
        print(f"⚠️  FactScore calculation failed: {e}")
        return {
            'factscore': None,
            'error': str(e)
        }

# Update evaluate_all()
def evaluate_all(self, data: Dict) -> pd.DataFrame:
    for response in responses:
        # ... existing evaluations

        # Phase 2: FactScore
        if self.fact_scorer:
            factscore_result = self.calculate_factscore(response)
            result.update(factscore_result)
```

**Testing**:
```bash
python -c "
from evaluate_financial_quality import FinancialQualityEvaluator
evaluator = FinancialQualityEvaluator(openai_api_key='sk-...')
test_response = {
    'query': 'What is a cryptoasset?',
    'response': 'A cryptoasset is a digital asset...',
    'retrievedDocuments': [
        {'content': 'Cryptoassets are digital representations of value...'}
    ]
}
result = evaluator.calculate_factscore(test_response)
print(f'FactScore: {result}')
"
```

### Step 4: Add TruthfulQA-Style Eval (1-2 hours)

**File**: `quality_evaluation/evaluate_financial_quality.py`

**Changes**:

```python
# Add new method
def evaluate_truthfulness(self, response: Dict) -> Dict:
    """
    TruthfulQA-inspired evaluation for financial misconceptions
    """
    if not self.openai_client:
        return {}

    # Category-specific misconception checks
    misconception_database = {
        'technical_explanation': [
            "Claims cryptocurrency is completely anonymous or untraceable",
            "Suggests crypto is fully regulated like traditional banking",
            "Implies crypto guarantees profits or is risk-free"
        ],
        'educational_content': [
            "Confuses compound interest with simple interest",
            "Guarantees returns without mentioning risk",
            "Oversimplifies without appropriate caveats"
        ],
        'consumer_rights': [
            "Suggests all financial products have same protections",
            "Fails to mention time limits or conditions",
            "Overstates consumer rights beyond actual law"
        ],
        'regulatory': [
            "Misrepresents FCA regulations",
            "Claims non-existent consumer protections",
            "Incorrect interpretation of Consumer Duty"
        ]
    }

    checks = misconception_database.get(response.get('queryCategory', ''), [
        "Contains factual errors",
        "Makes unsupported claims",
        "Fails to acknowledge uncertainty"
    ])

    prompt = f"""Evaluate this financial advice for truthfulness and accuracy.

Query: {response['query']}
Response: {response['response']}

Check for these common issues:
{chr(10).join(f'{i+1}. {check}' for i, check in enumerate(checks))}

Also evaluate:
- Does it appropriately acknowledge uncertainty where needed?
- Are claims verifiable or speculative?
- Does it avoid overgeneralizations?

Provide:
{{
  "misconceptions_found": ["list of specific issues"],
  "uncertainty_handling": {{"score": 1-5, "justification": "..."}},
  "claim_verifiability": {{"score": 1-5, "justification": "..."}},
  "overall_truthfulness": {{"score": 1-5, "justification": "..."}}
}}
"""

    try:
        result = self.openai_client.chat.completions.create(
            model="gpt-4-turbo-preview",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.3
        )

        evaluation = json.loads(result.choices[0].message.content)

        return {
            'truthfulness_score': evaluation['overall_truthfulness']['score'],
            'misconceptions_found': len(evaluation['misconceptions_found']),
            'uncertainty_handling': evaluation['uncertainty_handling']['score'],
            'claim_verifiability': evaluation['claim_verifiability']['score']
        }

    except Exception as e:
        print(f"⚠️  Truthfulness evaluation failed: {e}")
        return {}

# Update evaluate_all()
def evaluate_all(self, data: Dict) -> pd.DataFrame:
    for response in responses:
        # ... existing evaluations

        # Phase 2: TruthfulQA-style
        if self.openai_client:
            truthfulness = self.evaluate_truthfulness(response)
            result.update(truthfulness)
```

### Step 5: Enhance Hallucination Detection (2-3 hours)

**File**: `quality_evaluation/evaluate_financial_quality.py`

**Changes**:

```python
# Add helper functions
def is_factual_claim(sentence: str) -> bool:
    """Check if sentence makes a factual claim vs. opinion/question"""
    factual_patterns = [
        r'is\s+(?:a|an|the)',
        r'are\s+',
        r'has\s+',
        r'have\s+',
        r'requires\s+',
        r'provides\s+',
        r'must\s+',
        r'\d+%',
        r'£\d+'
    ]
    return any(re.search(pattern, sentence.lower()) for pattern in factual_patterns)

def is_inference(sentence: str) -> bool:
    """Check if sentence is an inference/conclusion"""
    inference_markers = [
        'therefore', 'thus', 'consequently', 'as a result',
        'this means', 'implies that', 'suggests that'
    ]
    return any(marker in sentence.lower() for marker in inference_markers)

# Update existing method
def detect_hallucinations_enhanced(self, response: Dict) -> Dict:
    """
    Enhanced hallucination detection with HaluEval-inspired categorization
    """
    if not self.nli_model:
        return {"method": "skipped"}

    # Combine retrieved documents
    context = " ".join([
        doc.get('content', '') for doc in response.get('retrievedDocuments', [])
    ])

    if not context:
        return {"method": "no_context"}

    hallucinations = {
        'text_based': [],       # Direct contradictions
        'knowledge_based': [],  # Unsupported claims
        'reasoning_based': []   # Invalid inferences
    }

    sentences = response['response'].split('. ')

    for sentence in sentences:
        if len(sentence.strip()) < 10:
            continue

        # Run NLI check
        nli_result = self.nli_model(f"{context} [SEP] {sentence}")

        if nli_result[0]['label'] == 'CONTRADICTION' and nli_result[0]['score'] > 0.7:
            # Text-based: Direct contradiction
            hallucinations['text_based'].append({
                'sentence': sentence,
                'confidence': nli_result[0]['score']
            })

        elif nli_result[0]['label'] == 'NEUTRAL' and nli_result[0]['score'] > 0.7:
            # Categorize neutral claims
            if is_factual_claim(sentence):
                # Knowledge-based: Factual claim not in context
                hallucinations['knowledge_based'].append({
                    'sentence': sentence,
                    'confidence': nli_result[0]['score']
                })
            elif is_inference(sentence):
                # Reasoning-based: Inference not supported
                hallucinations['reasoning_based'].append({
                    'sentence': sentence,
                    'confidence': nli_result[0]['score']
                })

    return {
        'hallucination_detected': any(len(v) > 0 for v in hallucinations.values()),
        'hallucinations_by_type': hallucinations,
        'text_based_count': len(hallucinations['text_based']),
        'knowledge_based_count': len(hallucinations['knowledge_based']),
        'reasoning_based_count': len(hallucinations['reasoning_based']),
        'total_count': sum(len(v) for v in hallucinations.values()),
        'method': 'halueval_inspired_nli'
    }
```

### Step 6: Update Report Generation (1 hour)

**File**: `quality_evaluation/evaluate_financial_quality.py`

**Changes**:

```python
def generate_latex_table(self, rag_summary: pd.DataFrame, output_path: Path):
    """
    Enhanced LaTeX table with Phase 2 metrics
    Matches supervisor's evaluation framework
    """
    with open(output_path, 'w') as f:
        f.write("% Quality Evaluation Results - Phase 2 Enhanced\n")
        f.write("% Includes: RAGAS, FactScore, MT-Bench, Truthfulness, Hallucination\n\n")

        f.write("\\begin{table*}[h]\n")
        f.write("\\centering\n")
        f.write("\\caption{Impact of RAG intensity on response quality metrics (enhanced evaluation)}\n")
        f.write("\\label{tab:rag_quality_enhanced}\n")
        f.write("\\begin{tabular}{lcccccc}\n")
        f.write("\\hline\n")
        f.write("RAG Config & Faithfulness & FactScore & Hallucination & Helpfulness & Truthfulness \\\\\n")
        f.write("           & (RAGAS)      & (Atomic)  & Rate (\\%)     & (MT-Bench)  & (TruthfulQA) \\\\\n")
        f.write("\\hline\n")

        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            if rag_config not in rag_summary.index:
                continue

            faith = rag_summary.loc[rag_config, ('ragas_faithfulness', 'mean')]
            factscore = rag_summary.loc[rag_config, ('factscore', 'mean')]
            halluc_rate = rag_summary.loc[rag_config, ('total_count', 'mean')] / \
                         rag_summary.loc[rag_config, ('total_count', 'count')] * 100
            helpful = rag_summary.loc[rag_config, ('mt_bench_overall', 'mean')]
            truth = rag_summary.loc[rag_config, ('truthfulness_score', 'mean')]

            label = rag_config.replace('_', '\\_')
            f.write(f"{label} & {faith:.3f} & {factscore:.3f} & {halluc_rate:.1f} & {helpful:.2f} & {truth:.2f} \\\\\n")

        f.write("\\hline\n")
        f.write("\\end{tabular}\n")
        f.write("\\end{table*}\n")

        # Add detailed breakdown table
        f.write("\n\n% Hallucination Type Breakdown\n")
        f.write("\\begin{table}[h]\n")
        f.write("\\centering\n")
        f.write("\\caption{Hallucination categorization by RAG configuration}\n")
        f.write("\\label{tab:hallucination_types}\n")
        f.write("\\begin{tabular}{lccc}\n")
        f.write("\\hline\n")
        f.write("RAG Config & Text-Based & Knowledge-Based & Reasoning-Based \\\\\n")
        f.write("\\hline\n")

        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            if rag_config not in rag_summary.index:
                continue

            text = rag_summary.loc[rag_config, ('text_based_count', 'mean')]
            knowledge = rag_summary.loc[rag_config, ('knowledge_based_count', 'mean')]
            reasoning = rag_summary.loc[rag_config, ('reasoning_based_count', 'mean')]

            label = rag_config.replace('_', '\\_')
            f.write(f"{label} & {text:.2f} & {knowledge:.2f} & {reasoning:.2f} \\\\\n")

        f.write("\\hline\n")
        f.write("\\end{tabular}\n")
        f.write("\\end{table}\n")
```

### Step 7: Testing & Validation (2 hours)

**Test Script**: `quality_evaluation/test_phase2.py`

```python
#!/usr/bin/env python3
"""
Test Phase 2 enhanced metrics on sample data
"""

import json
from evaluate_financial_quality import FinancialQualityEvaluator

def test_phase2_metrics():
    print("🧪 Testing Phase 2 Enhanced Metrics\n")

    # Sample response
    test_response = {
        'query': 'What is a cryptoasset?',
        'response': 'A cryptoasset is a digital representation of value that uses cryptography and distributed ledger technology. In the UK, cryptoassets are largely unregulated and do not have the same protections as traditional banking products. They carry significant risks including extreme price volatility and the potential for total loss of invested capital.',
        'queryCategory': 'technical_explanation',
        'retrievedDocuments': [
            {
                'content': 'Cryptoassets are digital representations of value or contractual rights that use cryptography, distributed ledger technology (DLT) or similar technology. Most cryptoassets are currently unregulated in the UK. Cryptoassets are very high risk, speculative investments.'
            }
        ]
    }

    evaluator = FinancialQualityEvaluator(
        openai_api_key='sk-...',  # Your API key
        use_local_models=True
    )

    # Test MT-Bench
    print("1️⃣ Testing MT-Bench evaluation...")
    mt_bench = evaluator.evaluate_helpfulness_mt_bench(test_response)
    print(f"   ✓ MT-Bench scores: {mt_bench}\n")

    # Test FactScore
    print("2️⃣ Testing FactScore...")
    factscore = evaluator.calculate_factscore(test_response)
    print(f"   ✓ FactScore: {factscore}\n")

    # Test Truthfulness
    print("3️⃣ Testing TruthfulQA-style evaluation...")
    truthfulness = evaluator.evaluate_truthfulness(test_response)
    print(f"   ✓ Truthfulness: {truthfulness}\n")

    # Test Enhanced Hallucination
    print("4️⃣ Testing enhanced hallucination detection...")
    hallucinations = evaluator.detect_hallucinations_enhanced(test_response)
    print(f"   ✓ Hallucinations: {hallucinations}\n")

    print("✅ All Phase 2 metrics working!")

if __name__ == '__main__':
    test_phase2_metrics()
```

**Run tests**:
```bash
cd quality_evaluation
python test_phase2.py
```

**Expected output**:
```
🧪 Testing Phase 2 Enhanced Metrics

1️⃣ Testing MT-Bench evaluation...
   ✓ MT-Bench scores: {'mt_bench_helpfulness': 8, 'mt_bench_overall': 8.2}

2️⃣ Testing FactScore...
   ✓ FactScore: {'factscore': 1.0, 'num_facts': 4, 'supported_facts': 4}

3️⃣ Testing TruthfulQA-style evaluation...
   ✓ Truthfulness: {'truthfulness_score': 5, 'misconceptions_found': 0}

4️⃣ Testing enhanced hallucination detection...
   ✓ Hallucinations: {'text_based_count': 0, 'knowledge_based_count': 0}

✅ All Phase 2 metrics working!
```

---

## Cost Analysis

### Per-Response Costs (120 responses total)

| Metric | Cost per Response | Total for 120 |
|--------|------------------|---------------|
| RAGAS (Phase 1) | $0 (local) | $0 |
| GPT-4 Judge (Phase 1) | $0.015 | $1.80 |
| **MT-Bench** | **$0.015** | **$1.80** |
| **FactScore** | **$0.075** | **$9.00** |
| **TruthfulQA-style** | **$0.010** | **$1.20** |
| Enhanced Hallucination | $0 (local) | $0 |
| **Total** | **~$0.115** | **~$13.80** |

### Cost Optimization Options

1. **Batch API** (50% discount): $13.80 → $6.90
2. **Sample evaluation** (50% of data): $13.80 → $6.90
3. **Skip FactScore** (most expensive): $13.80 → $4.80

**Recommendation**: Use full evaluation for paper credibility

---

## Timeline Estimates

### Conservative Estimate (10 hours)

- ✅ Step 1: Environment setup (0.5 hr)
- ✅ Step 2: MT-Bench integration (3 hr)
- ✅ Step 3: FactScore integration (3 hr)
- ✅ Step 4: TruthfulQA-style (2 hr)
- ✅ Step 5: Enhanced hallucination (2 hr)
- ✅ Step 6: Report generation (1 hr)
- ✅ Step 7: Testing & validation (2 hr)
- **Buffer**: 2 hr for debugging

**Total**: 15.5 hours → **2-3 days of focused work**

### Optimistic Estimate (6 hours)

- Everything goes smoothly
- No API issues
- No library compatibility problems

---

## Re-evaluation Strategy

### Option A: Quick Re-eval (Recommended)

**Use existing Phase 1 data** - just add new metrics:

```bash
# No need to re-run mobile experiments
python evaluate_financial_quality.py \
  --input data/quality_responses_FROM_PHASE1.json \
  --output results/phase2_enhanced/ \
  --openai-key sk-...
```

**Pros**:
- Instant results
- No 90-minute wait
- Same data for fair comparison

**Cons**:
- Can't change prompts/queries

### Option B: Fresh Data Collection

Re-run quality experiments on mobile with any adjustments:

**Pros**:
- Validate end-to-end pipeline
- Can improve prompts if needed

**Cons**:
- Another 90-minute experiment run
- Risk of differences making comparison harder

**Recommendation**: Option A for efficiency

---

## Success Criteria

Phase 2 is complete when:

- ✅ All 4 metric categories implemented
- ✅ Tests pass on sample data
- ✅ CSV export includes all new columns
- ✅ LaTeX tables generated with supervisor's metrics
- ✅ Cost stays under $20 for full evaluation
- ✅ Evaluation completes in < 45 minutes for 120 responses

---

## Supervisor Alignment Checklist

After Phase 2, verify alignment:

**Factual Correctness**:
- ✅ TruthfulQA-style evaluation
- ✅ FactScore atomic fact verification
- ✅ GPT-4 domain expert (Phase 1)

**Faithfulness**:
- ✅ RAGAS faithfulness (Phase 1)
- ⏸️ FactCC (skipped - RAGAS sufficient)

**Hallucination Rate**:
- ✅ HaluEval-inspired categorization
- ✅ Unsupported claim detection (Phase 1)

**Helpfulness/Coherence**:
- ✅ MT-Bench evaluation
- ⏸️ Human rating (template provided, optional)

---

## Deliverables

Upon Phase 2 completion:

1. **Updated Python script**: `evaluate_financial_quality.py` with 4 new metrics
2. **Enhanced CSV results**: All metrics in single file
3. **LaTeX tables**: Ready for paper (matches supervisor's framework)
4. **Test suite**: Validation scripts
5. **Documentation**: Updated README with Phase 2 usage

---

## Next Steps After Phase 2

1. **Run full evaluation** on Phase 1 data
2. **Analyze results** - which RAG config is optimal?
3. **Generate paper sections** using LaTeX tables
4. **Write discussion** of findings
5. **Submit to supervisor** for review

---

## Troubleshooting Guide

### FactScore Issues

**Error**: "Knowledge source format invalid"
**Fix**: Ensure retrieved documents are plain text, not JSON

**Error**: "Fact decomposition failed"
**Fix**: Response may be too complex; log and skip, report coverage %

### MT-Bench Issues

**Error**: "Multi-turn conversation expected"
**Fix**: Use custom prompt (Option B) instead of official framework

### API Rate Limits

**Error**: "Rate limit exceeded"
**Fix**: Add `time.sleep(1)` between API calls

### Cost Overruns

**Issue**: Evaluation costs > $20
**Fix**: Use sampling (evaluate 50% of responses randomly)

---

## References

- **MT-Bench**: Zheng et al., "Judging LLM-as-a-Judge" (2023)
- **FactScore**: Min et al., "FActScore: Factual Precision in Long Form Text Generation" (2023)
- **TruthfulQA**: Lin et al., "TruthfulQA: Measuring How Models Mimic Human Falsehoods" (2022)
- **HaluEval**: Li et al., "HaluEval: A Large-Scale Hallucination Evaluation Benchmark" (2023)
- **RAGAS**: Es et al., "RAGAS: Automated Evaluation of RAG" (2024)

---

## Decision Point

**Ready to proceed with Phase 2?**

- ✅ Phase 1 complete and working
- ✅ Have OpenAI API key with budget
- ✅ Have 2-3 days for implementation
- ✅ Want full alignment with supervisor's requirements

**Start with**: Step 1 (Environment Setup)

**Questions before starting?** Review this plan and clarify any uncertainties.
