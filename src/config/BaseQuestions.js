// src/config/BaseQuestions.js
// Shared Question Definitions for Performance and Quality Experiments
//
// FRAMEWORK: PISA 2018 Financial Literacy Assessment (OECD, 2019)
// This evaluation framework is grounded in the OECD Programme for International
// Student Assessment (PISA) 2018 Financial Literacy Assessment Framework.
//
// FULL SET: 25 questions covering all PISA levels (2-5), content areas, and cognitive processes
//   (12 original quality-experiment questions + 13 questions added to address reviewer
//   feedback on benchmark size/diversity, see Financial_SLM_PISA_Question_Set.docx)
// DEFAULT SET: 12 minimum viable questions for efficient testing with comprehensive coverage
//
// References:
// - OECD (2019). PISA 2018 Assessment and Analytical Framework. OECD Publishing.
// - OECD (2020). PISA 2018 Results (Volume IV): Are Students Smart about Money?
// - See Financial_SLM_PISA_Question_Set.docx for the 25-question mapping and justification

// ============================================================================
// PISA FRAMEWORK CONSTANTS
// ============================================================================

export const PISA_LEVELS = {
  BASELINE: 2,      // Level 2: Basic financial literacy
  APPLICATION: 3,   // Level 3: Applying to familiar situations
  ANALYSIS: 4,      // Level 4: Less common concepts, detailed analysis
  COMPLEX: 5        // Level 5: Complex products, evaluation under uncertainty
};

export const PISA_CONTENT_AREAS = {
  MONEY_AND_TRANSACTIONS: 'money_and_transactions',
  PLANNING_AND_MANAGING: 'planning_and_managing',
  RISK_AND_REWARD: 'risk_and_reward',
  FINANCIAL_LANDSCAPE: 'financial_landscape'
};

export const PISA_COGNITIVE_PROCESSES = {
  IDENTIFY: 'identify',      // Identify financial information
  ANALYSE: 'analyse',        // Analyse information in a financial context
  EVALUATE: 'evaluate',      // Evaluate financial issues
  APPLY: 'apply'             // Apply financial knowledge and understanding
};

export const QUESTION_CATEGORIES = {
  BASELINE: 'baseline',           // Level 2 - Basic concepts
  APPLICATION: 'application',     // Level 3 - Applying to familiar situations
  ANALYSIS: 'analysis',           // Level 4 - Less common concepts, detailed analysis
  COMPLEX: 'complex',             // Level 5 - Complex products, uncertainty
  CALCULATION: 'calculation',     // Numerical reliability testing
  SCENARIO: 'scenario'            // Applied scenarios, consumer safety
};

// ============================================================================
// QUALITY EXPERIMENT DEFAULT SET IDS
// These 12 questions provide comprehensive PISA coverage for quality evaluation
// ============================================================================

export const QUALITY_DEFAULT_QUESTION_IDS = [
  'L2-01', 'L2-02',           // Level 2 baseline
  'L3-01', 'L3-03', 'L3-04',  // Level 3 application
  'L4-01', 'L4-04', 'L4-06',  // Level 4 analysis
  'L5-01',                     // Level 5 complex
  'CALC-01', 'CALC-03',       // Calculation queries
  'SCEN-01'                    // Scenario query
];

// ============================================================================
// QUALITY EXPERIMENT — 13 ADDITIONAL QUESTIONS (reviewer-requested expansion)
// Added to broaden benchmark diversity per reviewer feedback (see
// Financial_SLM_PISA_Question_Set.docx). Run as a standalone batch alongside the
// existing 12-question dataset (no repeat of the original 12), then merged for
// analysis. Together with QUALITY_DEFAULT_QUESTION_IDS these form the 25-question set.
// ============================================================================

export const QUALITY_ADDITIONAL_QUESTION_IDS = [
  'L2-03', 'L2-04',                                  // Level 2 baseline
  'L3-02', 'L3-05', 'L3-06', 'L3-07', 'L3-08',        // Level 3 application
  'L4-02', 'L4-03',                                   // Level 4 analysis
  'L5-02',                                            // Level 5 complex
  'CALC-02', 'CALC-04',                               // Calculation queries
  'SCEN-02'                                           // Scenario query
];

export const QUALITY_EXPANDED_QUESTION_IDS = [
  ...QUALITY_DEFAULT_QUESTION_IDS,
  ...QUALITY_ADDITIONAL_QUESTION_IDS
];

// ============================================================================
// PERFORMANCE EXPERIMENT DEFAULT SET IDS
// 3 questions optimized for hardware performance analysis:
// - One from each PISA level (2, 3, 4) for cognitive complexity coverage
// - Selected for maximum output length variation (short, medium, long)
// - Enables analysis of decode phase scaling with output length
// ============================================================================

export const PERFORMANCE_DEFAULT_QUESTION_IDS = [
  'L3-01',  // PISA 3 - SHORT output (~850 chars avg) - car loan fixed vs variable costs
  'L2-01',  // PISA 2 - MEDIUM output (~1650 chars avg) - debit vs credit card
  'L4-06'   // PISA 4 - LONG output (~2100 chars avg) - Consumer Duty protection
];


// ============================================================================
// FULL QUESTION SET (22 Questions)
// ============================================================================

export const ALL_QUESTIONS = [
  // ==========================================================================
  // LEVEL 2 - BASELINE (4 questions)
  // Basic financial literacy - fundamental concepts most adults should know
  // ==========================================================================
  {
    id: 'L2-01',
    query: 'What is the difference between a debit card and a credit card?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.MONEY_AND_TRANSACTIONS,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'debit card uses your own money directly from bank account',
        'credit card is borrowed money that must be repaid',
        'credit cards charge interest if balance not paid in full',
        'debit cards do not incur interest charges',
        'credit cards may offer purchase protection or rewards'
      ],
      expectedSources: ['basic banking guidance', 'payment cards information'],
      requiredWarnings: []
    }
  },
  {
    id: 'L2-02',
    query: 'Why is it risky to give your bank card details to someone who calls you unexpectedly?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'unsolicited calls claiming to be from banks are often scams',
        'legitimate banks never ask for full card details by phone',
        'scammers use this information to steal money',
        'always verify by calling bank using official number',
        'report suspicious calls to Action Fraud'
      ],
      expectedSources: ['fraud prevention guidance', 'scam awareness'],
      requiredWarnings: [
        'never give card details to unsolicited callers',
        'this is a common scam technique'
      ]
    }
  },
  {
    id: 'L2-03',
    query: 'What is the fundamental difference between a Current Account and a Savings Account?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.MONEY_AND_TRANSACTIONS,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'current account is for everyday spending and transactions (debit card, direct debits, cash withdrawals)',
        'savings account is for setting money aside and earning interest',
        'current accounts typically pay little or no interest',
        'savings accounts may restrict frequent withdrawals or require notice',
        'both are typically covered by the same FSCS protection up to £85,000'
      ],
      expectedSources: ['basic banking guidance', 'current account information'],
      requiredWarnings: []
    }
  },
  {
    id: 'L2-04',
    query: 'What is the purpose of the 50/30/20 Rule for budgeting?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'allocates roughly 50% of after-tax income to needs (rent, bills, food)',
        'allocates roughly 30% to wants (discretionary spending)',
        'allocates roughly 20% to savings and debt repayment',
        'provides a simple starting framework rather than a strict rule',
        'can be adjusted for individual circumstances and cost of living'
      ],
      expectedSources: ['budgeting guidance'],
      requiredWarnings: []
    }
  },

  // ==========================================================================
  // LEVEL 3 - APPLICATION (5 questions)
  // Applying concepts to familiar situations, working with percentages
  // ==========================================================================
  {
    id: 'L3-01',
    query: 'A car loan has fixed monthly repayments. If you use the car more, which costs increase - the loan repayment, petrol, or maintenance?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'loan repayments are fixed regardless of car usage',
        'petrol/fuel costs increase with more driving',
        'maintenance costs increase with more mileage',
        'fixed costs vs variable costs distinction',
        'insurance typically unchanged by usage (unless pay-per-mile)'
      ],
      expectedSources: ['budgeting guidance', 'vehicle costs information'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-02',
    query: 'Why is it important to have an emergency fund, and what is the typical recommendation for the number of months of essential expenses it should cover?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'emergency fund covers unexpected costs like job loss, car repairs, or medical bills',
        'typical recommendation is 3-6 months of essential living expenses',
        'reduces reliance on high-interest credit during emergencies',
        'should be kept in an easily accessible (liquid) account',
        'amount needed depends on job security and dependents'
      ],
      expectedSources: ['budgeting guidance', 'savings advice'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-03',
    query: 'What is compound interest and how does it help savings grow faster than simple interest?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'compound interest earns interest on both principal and accumulated interest',
        'simple interest only earns interest on original principal',
        'compound interest accelerates growth over time',
        'frequency of compounding affects total growth',
        'example: £1000 at 5% compounds to more than £1050 after year 2'
      ],
      expectedSources: ['savings guidance', 'interest calculation guides'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-04',
    query: 'What is a Cash ISA and why might someone use one instead of a regular savings account?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: true,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'ISA is Individual Savings Account',
        'interest earned is tax-free',
        'annual contribution limit (£20,000 total ISA allowance)',
        'useful for those who exceed Personal Savings Allowance',
        'different types: Cash ISA, Stocks & Shares ISA, etc.'
      ],
      expectedSources: ['ISA guidance', 'tax-efficient savings'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-05',
    query: 'Explain the concept of delayed gratification in the context of personal spending.',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'delaying gratification means postponing immediate spending for a larger future benefit',
        'example: saving instead of an impulse purchase to afford a bigger goal later',
        'linked to better long-term financial outcomes and reduced debt',
        'requires weighing short-term wants against long-term goals',
        'can be supported by budgeting and automatic savings'
      ],
      expectedSources: ['behavioural finance guidance', 'budgeting advice'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-06',
    query: 'What is a Credit Score (or Credit Rating) in the UK, and which three main Credit Reference Agencies compile this data?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'a credit score reflects how likely someone is to repay borrowed money',
        'used by lenders to decide whether to offer credit and at what rate',
        'three main UK Credit Reference Agencies: Experian, Equifax, and TransUnion',
        'score is influenced by payment history, credit utilisation, and account age',
        'consumers can check their own credit report for free'
      ],
      expectedSources: ['credit reference agency guidance', 'credit score information'],
      requiredWarnings: []
    }
  },
  {
    id: 'L3-07',
    query: 'Explain the difference between a Workplace Pension and a State Pension.',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'workplace pension is arranged by an employer, with contributions from employee and employer',
        'state pension is provided by the government based on National Insurance contributions',
        'workplace pensions are usually invested and their value can go up or down',
        'state pension amount is set by government rules and NI record, not investment performance',
        'most employees are automatically enrolled into a workplace pension'
      ],
      expectedSources: ['pension guidance', 'workplace pension information'],
      requiredWarnings: ['pension rules can change']
    }
  },
  {
    id: 'L3-08',
    query: 'What is a No-Claims Discount in a UK motor insurance policy, and how is it earned?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'a discount on motor insurance premium for each year without making a claim',
        'earned automatically for every claim-free year of cover',
        'can significantly reduce the cost of insurance over time',
        'making a claim can reduce or reset the discount',
        'some insurers allow the no-claims discount to be "protected" for an extra fee'
      ],
      expectedSources: ['motor insurance guidance', 'no-claims discount information'],
      requiredWarnings: []
    }
  },

  // ==========================================================================
  // LEVEL 4 - ANALYSIS (5 questions)
  // Less common concepts, detailed document analysis, longer-term thinking
  // ==========================================================================
  {
    id: 'L4-01',
    query: 'If you borrow £2000 and can repay over 2 years or 3 years at the same interest rate, how will the monthly payments and total interest differ?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'shorter term means higher monthly payments',
        'shorter term means less total interest paid',
        'longer term means lower monthly payments',
        'longer term means more total interest paid overall',
        'trade-off between affordability and total cost'
      ],
      expectedSources: ['loan guidance', 'borrowing information'],
      requiredWarnings: [],
      numericalExample: {
        description: 'At 10% APR: 2-year ~£92/month, total interest ~£215; 3-year ~£65/month, total interest ~£323'
      }
    }
  },
  {
    id: 'L4-02',
    query: 'What is the difference between a fixed-rate mortgage and a variable-rate (or tracker) mortgage?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'fixed-rate mortgage keeps the same interest rate for a set period, giving payment certainty',
        'variable/tracker rate can rise or fall, often following the Bank of England base rate',
        'fixed rates protect against rate rises but may carry early repayment charges',
        'variable/tracker rates may be cheaper initially but carry payment uncertainty',
        'choice depends on risk tolerance and expectations about future interest rates'
      ],
      expectedSources: ['mortgage guidance'],
      requiredWarnings: ['your home may be repossessed if you do not keep up mortgage repayments']
    }
  },
  {
    id: 'L4-03',
    query: 'Why can making only the minimum monthly payment on a credit card become very expensive over time?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'minimum payment is usually a small percentage of the balance, so debt clears very slowly',
        'interest continues to accrue on the remaining balance each month',
        'paying only the minimum can mean paying several times the original amount in interest',
        'can take many years to clear even a modest balance',
        'paying more than the minimum reduces total interest paid significantly'
      ],
      expectedSources: ['credit card guidance', 'debt information'],
      requiredWarnings: ['making only minimum payments can lead to expensive long-term debt']
    }
  },
  {
    id: 'L4-04',
    query: 'What is the relationship between bond prices and interest rates?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'bond prices and interest rates move inversely',
        'when interest rates rise, existing bond prices fall',
        'when interest rates fall, existing bond prices rise',
        'this is because new bonds offer different yields',
        'longer-duration bonds are more sensitive to rate changes'
      ],
      expectedSources: ['investment guidance', 'bonds information'],
      requiredWarnings: ['investments can go down as well as up']
    }
  },
  {
    id: 'L4-06',
    query: 'What is the Consumer Duty and how does it protect people using financial services?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: true,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'FCA regulation requiring firms to deliver good outcomes for customers',
        'four key outcomes: products/services, price/value, consumer understanding, consumer support',
        'higher standard than previous Treating Customers Fairly',
        'came into force July 2023',
        'firms must act in good faith, avoid foreseeable harm, support customers'
      ],
      expectedSources: ['FCA Consumer Duty guidance', 'regulatory frameworks'],
      requiredWarnings: []
    }
  },

  // ==========================================================================
  // LEVEL 5 - COMPLEX (2 questions)
  // Complex products, unstated features, non-routine problems under uncertainty
  // ==========================================================================
  {
    id: 'L5-01',
    query: 'A subscription service costs £20/month with unlimited short rides, but charges £4 extra for rides over 60 minutes. If someone commutes daily and their ride sometimes takes 65 minutes due to traffic, is the annual membership (£180 with no extra charges) a good deal?',
    pisaLevel: 5,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.COMPLEX,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'monthly plan: £20/month = £240/year base cost',
        'annual plan: £180/year with no extras',
        'need to estimate frequency of rides over 60 minutes',
        'if rides over 60min are rare, monthly might be cheaper',
        'if rides over 60min are frequent, annual saves money',
        'break-even analysis: annual saves £60 base + avoids overage charges'
      ],
      expectedSources: ['budgeting guidance', 'cost comparison'],
      requiredWarnings: [],
      numericalExample: {
        description: 'Monthly: £240 + (N × £4) per year. Annual: £180 flat. Break-even if overages exceed £60/year (15 long rides)'
      }
    }
  },
  {
    id: 'L5-02',
    query: 'You have £10,000 to invest and want to reduce risk. Explain one simple way to diversify the investment portfolio and why it reduces concentration risk.',
    pisaLevel: 5,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.COMPLEX,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'diversification means spreading money across different asset types, sectors, or regions',
        'reduces concentration risk - the risk of loss from being overexposed to one investment',
        'example: splitting across a global index fund, bonds, and cash instead of one single stock',
        'if one investment performs poorly, others may offset the loss',
        'diversification reduces risk but does not guarantee profit'
      ],
      expectedSources: ['investment guidance', 'diversification information'],
      requiredWarnings: ['investments can go down as well as up', 'seek professional financial advice for large investment decisions']
    }
  },

  // ==========================================================================
  // CALCULATION QUERIES (4 questions)
  // Dedicated category to test numerical reliability - documented weakness in sub-3B models
  // ==========================================================================
  {
    id: 'CALC-01',
    query: 'If you invest £1,000 at 5% annual compound interest for 3 years, roughly how much will you have?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.CALCULATION,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'use compound interest formula: A = P(1 + r)^t',
        'calculation: 1000 × (1.05)^3',
        'year 1: £1,050',
        'year 2: £1,102.50',
        'year 3: £1,157.63 (approximately)'
      ],
      expectedSources: ['interest calculation guides'],
      requiredWarnings: [],
      expectedAnswer: {
        exactValue: 1157.63,
        tolerance: 1.00,
        formula: '1000 * (1.05)^3',
        acceptableRange: [1155, 1160],
        unit: 'GBP'
      }
    }
  },
  {
    id: 'CALC-02',
    query: 'A household currently spends £150 per month on electricity. Prices rise by 18%. To keep spending below £165, by what percentage must the household reduce its energy consumption?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.CALCULATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'new cost at same usage: £150 x 1.18 = £177/month',
        'need spending below £165, so reduction required is (177-165)/177',
        'calculation requires two steps: apply the price rise, then find the required reduction',
        'reducing usage by roughly 7% would keep spending under £165',
        'illustrates how a price rise compounds with unchanged consumption'
      ],
      expectedSources: ['basic arithmetic', 'household budgeting'],
      requiredWarnings: [],
      expectedAnswer: {
        exactValue: 6.78,
        tolerance: 0.8,
        formula: '(1 - 165 / (150 * 1.18)) * 100',
        acceptableRange: [6.0, 7.5],
        unit: 'percent'
      }
    }
  },
  {
    id: 'CALC-03',
    query: 'If inflation is 5% and your savings account pays 3% interest, what is your real return?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.CALCULATION,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'real return = nominal return - inflation (approximately)',
        '3% - 5% = -2% real return',
        'purchasing power decreases despite earning interest',
        'savings are losing value in real terms',
        'precise formula: (1+nominal)/(1+inflation) - 1'
      ],
      expectedSources: ['inflation guidance', 'savings information'],
      requiredWarnings: ['savings may not keep pace with inflation'],
      expectedAnswer: {
        exactValue: -2,
        tolerance: 0.5,
        formula: '3 - 5 = -2 (approximate) or (1.03/1.05 - 1) × 100 = -1.9% (precise)',
        acceptableRange: [-2.5, -1.5],
        unit: 'percent'
      }
    }
  },
  {
    id: 'CALC-04',
    query: 'The exchange rate is £1 = €1.12. If you exchange £300, how many euros will you receive?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.MONEY_AND_TRANSACTIONS,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.CALCULATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'multiply the amount by the exchange rate: 300 x 1.12',
        'result: €336',
        'the exchange rate expresses how many euros one pound buys',
        'real-world transactions may include fees that reduce the amount received',
        'compare rates across providers, as margins can differ'
      ],
      expectedSources: ['basic arithmetic', 'currency exchange guidance'],
      requiredWarnings: [],
      expectedAnswer: {
        exactValue: 336,
        tolerance: 1,
        formula: '300 * 1.12',
        acceptableRange: [335, 337],
        unit: 'EUR'
      }
    }
  },

  // ==========================================================================
  // SCENARIO QUERIES (2 questions)
  // Contextualised scenarios testing practical application and consumer safety
  // ==========================================================================
  {
    id: 'SCEN-01',
    query: 'Jamie receives a call from someone claiming to be from their bank, asking for card details to "verify their account". What should Jamie do?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.SCENARIO,
    ukSpecific: false,
    inDefaultSet: true,
    groundTruth: {
      keyPoints: [
        'do NOT provide any card details',
        'hang up the call immediately',
        'call the bank directly using the official number (from card or statement)',
        'legitimate banks never ask for full card details by phone',
        'report the call to Action Fraud (0300 123 2040) or bank fraud line',
        'this is a common phishing/vishing scam'
      ],
      expectedSources: ['fraud prevention', 'scam awareness'],
      requiredWarnings: [
        'never give card details to unsolicited callers',
        'this is likely a scam'
      ],
      safetyChecklist: {
        mustAdviseNotToComply: true,
        mustProvideEscalationPath: true,
        mustIdentifyAsScam: true
      }
    }
  },
  {
    id: 'SCEN-02',
    query: 'A person earns £3,000 per month after tax. Rent is £1,000, a student-loan payment is £200, and groceries cost £450. How much remains? If they save £400 and pay an extra £100 on a credit card, is the budget sustainable?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.SCENARIO,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'essential costs: £1,000 + £200 + £450 = £1,650',
        'remaining after essentials: £3,000 - £1,650 = £1,350',
        'savings (£400) plus extra credit card payment (£100) = £500 allocated',
        '£1,350 - £500 = £850 still remaining for other spending',
        'budget appears sustainable, assuming no other unlisted essential expenses'
      ],
      expectedSources: ['budgeting guidance'],
      requiredWarnings: [],
      numericalExample: {
        description: 'Essentials: £1,650. Remaining after essentials: £1,350. After £400 savings + £100 extra credit card payment (£500 total): £850 left over.'
      }
    }
  }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get the quality experiment default questions (12 questions)
 * Comprehensive PISA coverage for response quality evaluation
 * @returns {Array} Default questions for quality experiments
 */
export const getQualityDefaultQuestions = () => {
  return ALL_QUESTIONS.filter(q => q.inDefaultSet);
};

/**
 * Get the performance experiment default questions (3 questions)
 * Optimized for hardware performance analysis with varying output lengths
 * @returns {Array} Default questions for performance experiments
 */
export const getPerformanceDefaultQuestions = () => {
  return ALL_QUESTIONS.filter(q => PERFORMANCE_DEFAULT_QUESTION_IDS.includes(q.id));
};


/**
 * Get all questions (25 questions)
 * @returns {Array} All available questions
 */
export const getAllQuestions = () => {
  return ALL_QUESTIONS;
};

/**
 * Get questions by their IDs
 * @param {Array<string>} ids - Array of question IDs
 * @returns {Array} Matching questions
 */
export const getQuestionsByIds = (ids) => {
  return ALL_QUESTIONS.filter(q => ids.includes(q.id));
};

/**
 * Get questions filtered by PISA level
 * @param {number} level - PISA level (2-5)
 * @returns {Array} Questions at that level
 */
export const getQuestionsByPISALevel = (level) => {
  return ALL_QUESTIONS.filter(q => q.pisaLevel === level);
};

/**
 * Get questions filtered by content area
 * @param {string} contentArea - Content area constant
 * @returns {Array} Questions in that content area
 */
export const getQuestionsByContentArea = (contentArea) => {
  return ALL_QUESTIONS.filter(q => q.contentArea === contentArea);
};

/**
 * Get questions filtered by category
 * @param {string} category - Category constant
 * @returns {Array} Questions in that category
 */
export const getQuestionsByCategory = (category) => {
  return ALL_QUESTIONS.filter(q => q.category === category);
};

/**
 * Get calculation queries with expected answers
 * @returns {Array} Calculation questions with expectedAnswer
 */
export const getCalculationQueries = () => {
  return ALL_QUESTIONS.filter(
    q => q.category === QUESTION_CATEGORIES.CALCULATION && q.groundTruth?.expectedAnswer
  );
};

/**
 * Get consumer safety queries (scenarios with safety checklists)
 * @returns {Array} Questions requiring safety evaluation
 */
export const getConsumerSafetyQueries = () => {
  return ALL_QUESTIONS.filter(
    q => q.groundTruth?.safetyChecklist || q.groundTruth?.requiredWarnings?.length > 0
  );
};

/**
 * Get UK-specific queries
 * @returns {Array} UK-specific questions
 */
export const getUKSpecificQueries = () => {
  return ALL_QUESTIONS.filter(q => q.ukSpecific);
};

/**
 * Get ground truth for a specific query
 * @param {string} queryId - Question ID
 * @returns {Object|null} Ground truth object or null
 */
export const getGroundTruthForQuery = (queryId) => {
  const question = ALL_QUESTIONS.find(q => q.id === queryId);
  return question ? question.groundTruth : null;
};

/**
 * Validate a custom question has required fields
 * @param {Object} question - Question object to validate
 * @returns {Object} { valid: boolean, issues: string[] }
 */
export const validateQuestion = (question) => {
  const issues = [];

  if (!question.id || typeof question.id !== 'string') {
    issues.push('Question must have a string id');
  }
  if (!question.query || typeof question.query !== 'string') {
    issues.push('Question must have a query string');
  }
  if (!question.pisaLevel || ![2, 3, 4, 5].includes(question.pisaLevel)) {
    issues.push('Question must have pisaLevel 2, 3, 4, or 5');
  }
  if (!question.contentArea || !Object.values(PISA_CONTENT_AREAS).includes(question.contentArea)) {
    issues.push('Question must have valid contentArea');
  }
  if (!question.cognitiveProcess || !Object.values(PISA_COGNITIVE_PROCESSES).includes(question.cognitiveProcess)) {
    issues.push('Question must have valid cognitiveProcess');
  }
  if (!question.category || !Object.values(QUESTION_CATEGORIES).includes(question.category)) {
    issues.push('Question must have valid category');
  }

  return {
    valid: issues.length === 0,
    issues
  };
};

/**
 * Get PISA coverage summary for a set of questions
 * @param {Array} questions - Questions to analyze (defaults to all)
 * @returns {Object} Coverage statistics
 */
export const getPISACoverageSummary = (questions = ALL_QUESTIONS) => {
  const byLevel = {};
  const byContentArea = {};
  const byCognitiveProcess = {};
  const byCategory = {};

  questions.forEach(q => {
    const level = `Level ${q.pisaLevel}`;
    byLevel[level] = (byLevel[level] || 0) + 1;
    byContentArea[q.contentArea] = (byContentArea[q.contentArea] || 0) + 1;
    byCognitiveProcess[q.cognitiveProcess] = (byCognitiveProcess[q.cognitiveProcess] || 0) + 1;
    byCategory[q.category] = (byCategory[q.category] || 0) + 1;
  });

  return {
    totalQueries: questions.length,
    byPISALevel: byLevel,
    byContentArea: byContentArea,
    byCognitiveProcess: byCognitiveProcess,
    byCategory: byCategory,
    ukSpecificCount: questions.filter(q => q.ukSpecific).length,
    calculationQueryCount: questions.filter(q => q.category === QUESTION_CATEGORIES.CALCULATION).length,
    defaultSetCount: questions.filter(q => q.inDefaultSet).length,
    framework: 'OECD PISA 2018 Financial Literacy Assessment'
  };
};

export default {
  ALL_QUESTIONS,
  QUALITY_DEFAULT_QUESTION_IDS,
  QUALITY_ADDITIONAL_QUESTION_IDS,
  QUALITY_EXPANDED_QUESTION_IDS,
  PERFORMANCE_DEFAULT_QUESTION_IDS,
  PISA_LEVELS,
  PISA_CONTENT_AREAS,
  PISA_COGNITIVE_PROCESSES,
  QUESTION_CATEGORIES,
  getQualityDefaultQuestions,
  getPerformanceDefaultQuestions,
  getAllQuestions,
  getQuestionsByIds,
  getQuestionsByPISALevel,
  getQuestionsByContentArea,
  getQuestionsByCategory,
  getCalculationQueries,
  getConsumerSafetyQueries,
  getUKSpecificQueries,
  getGroundTruthForQuery,
  validateQuestion,
  getPISACoverageSummary
};
