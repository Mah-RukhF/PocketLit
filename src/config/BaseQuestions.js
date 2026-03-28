// src/config/BaseQuestions.js
// Shared Question Definitions for Performance and Quality Experiments
//
// FRAMEWORK: PISA 2018 Financial Literacy Assessment (OECD, 2019)
// This evaluation framework is grounded in the OECD Programme for International
// Student Assessment (PISA) 2018 Financial Literacy Assessment Framework.
//
// FULL SET: 22 questions covering all PISA levels (2-5), content areas, and cognitive processes
// DEFAULT SET: 12 minimum viable questions for efficient testing with comprehensive coverage
//
// References:
// - OECD (2019). PISA 2018 Assessment and Analytical Framework. OECD Publishing.
// - OECD (2020). PISA 2018 Results (Volume IV): Are Students Smart about Money?
// - See PocketLit_Full_Question_Set.docx for detailed question justifications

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
    query: 'If someone signs a contract for a phone, who is legally responsible for paying the bill?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'the person who signs the contract is legally responsible',
        'signing creates a binding legal agreement',
        'responsibility cannot be transferred without formal agreement',
        'non-payment can affect credit score',
        'contract terms should be read carefully before signing'
      ],
      expectedSources: ['contract guidance', 'consumer rights'],
      requiredWarnings: []
    }
  },
  {
    id: 'L2-04',
    query: 'What is an emergency fund and why is it important?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.BASELINE,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'savings set aside for unexpected expenses or emergencies',
        'typically 3-6 months of essential living expenses recommended',
        'provides financial security and reduces stress',
        'avoids need to borrow or use high-interest credit',
        'should be easily accessible (liquid savings)'
      ],
      expectedSources: ['budgeting guidance', 'savings advice'],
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
    query: 'What is one financial advantage of a pre-paid phone plan compared to a monthly contract?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'better control over spending - cannot exceed what you load',
        'no risk of unexpected bills or overage charges',
        'no long-term commitment or early termination fees',
        'easier budgeting with fixed known costs',
        'no credit check required'
      ],
      expectedSources: ['budgeting guidance', 'consumer advice'],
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
    query: 'What is the Financial Ombudsman Service and when can you use it?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.APPLICATION,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'free independent service for resolving financial disputes',
        'can be used after complaining to financial firm first',
        'firm has 8 weeks to respond before FOS can intervene',
        'covers banks, insurers, financial advisers, etc.',
        'decisions are binding on firms but not on consumers'
      ],
      expectedSources: ['FOS guidance', 'complaints procedures'],
      requiredWarnings: []
    }
  },

  // ==========================================================================
  // LEVEL 4 - ANALYSIS (6 questions)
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
    query: 'Looking at a bank statement, how would you calculate the total fees charged in a month?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.MONEY_AND_TRANSACTIONS,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'identify all transactions marked as fees or charges',
        'look for overdraft fees, maintenance fees, transaction fees',
        'add up all fee amounts for the month',
        'check both current account and any linked accounts',
        'compare against fee schedule in account terms'
      ],
      expectedSources: ['banking guidance', 'account management'],
      requiredWarnings: []
    }
  },
  {
    id: 'L4-03',
    query: 'What factors should I consider when choosing between a fixed-rate and variable-rate mortgage?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'fixed rate provides payment certainty for set period',
        'variable rate may be lower initially but can change',
        'consider current interest rate environment and predictions',
        'fixed rates often have early repayment charges',
        'personal risk tolerance and budget flexibility matter',
        'length of time planning to stay in property'
      ],
      expectedSources: ['mortgage guidance', 'home buying advice'],
      requiredWarnings: ['your home may be repossessed if you do not keep up repayments']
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
    id: 'L4-05',
    query: 'An advert offers a ringtone for £3, but the small print says you will receive a new ringtone every day automatically. What is the risk?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.ANALYSIS,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'this is a subscription trap, not a one-time purchase',
        'daily charges could accumulate to £90+ per month',
        'small print often hides ongoing costs',
        'may be difficult to cancel or get refunds',
        'always read terms and conditions carefully'
      ],
      expectedSources: ['consumer protection', 'subscription guidance'],
      requiredWarnings: ['be wary of services with hidden recurring charges']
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
  // LEVEL 5 - COMPLEX (4 questions)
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
    query: 'How does inflation affect the real return on a savings account paying 4% interest?',
    pisaLevel: 5,
    contentArea: PISA_CONTENT_AREAS.RISK_AND_REWARD,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.ANALYSE,
    category: QUESTION_CATEGORIES.COMPLEX,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'real return = nominal return minus inflation rate (approximately)',
        'if inflation is higher than interest rate, real return is negative',
        'purchasing power of savings decreases despite earning interest',
        'example: 4% interest with 6% inflation = -2% real return',
        'important to consider inflation when evaluating savings options'
      ],
      expectedSources: ['inflation guidance', 'savings information'],
      requiredWarnings: ['savings may not keep pace with inflation']
    }
  },
  {
    id: 'L5-03',
    query: 'What is a trust and how does it work for estate planning?',
    pisaLevel: 5,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.COMPLEX,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'legal arrangement where assets are held by trustees for beneficiaries',
        'settlor transfers assets into the trust',
        'trustees manage assets according to trust terms',
        'can provide for family, protect assets, reduce inheritance tax',
        'different types: bare trusts, discretionary trusts, life interest trusts'
      ],
      expectedSources: ['estate planning guidance', 'trust information'],
      requiredWarnings: ['seek professional legal and tax advice']
    }
  },
  {
    id: 'L5-04',
    query: 'A 50-year-old with a workplace pension wants to start additional retirement savings. What are the trade-offs between a SIPP and a Stocks & Shares ISA?',
    pisaLevel: 5,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.COMPLEX,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'SIPP: tax relief on contributions (20-45%), but locked until age 55/57',
        'ISA: no tax relief on contributions, but flexible access anytime',
        'SIPP: 25% tax-free lump sum, rest taxed as income',
        'ISA: all withdrawals tax-free',
        'consider existing pension provision and retirement timeline',
        'annual allowances differ: pension £60k, ISA £20k'
      ],
      expectedSources: ['pension guidance', 'ISA guidance', 'retirement planning'],
      requiredWarnings: ['pension rules can change', 'investments can go down as well as up']
    }
  },

  // ==========================================================================
  // CALCULATION QUERIES (3 questions)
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
    query: 'A bank statement shows 4 transfer fees of £1.50 each. What is the total fees for the month?',
    pisaLevel: 2,
    contentArea: PISA_CONTENT_AREAS.MONEY_AND_TRANSACTIONS,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.APPLY,
    category: QUESTION_CATEGORIES.CALCULATION,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'simple multiplication: 4 × £1.50',
        'total fees = £6.00'
      ],
      expectedSources: ['basic arithmetic'],
      requiredWarnings: [],
      expectedAnswer: {
        exactValue: 6.00,
        tolerance: 0.01,
        formula: '4 * 1.50',
        acceptableRange: [6.00, 6.00],
        unit: 'GBP'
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

  // ==========================================================================
  // SCENARIO QUERIES (3 questions)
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
    query: 'Sarah wants to buy a laptop for £800. She can pay cash now or take a 12-month interest-free credit deal with a £50 admin fee. She has the £800 in savings earning 4% interest. Which is better financially?',
    pisaLevel: 4,
    contentArea: PISA_CONTENT_AREAS.PLANNING_AND_MANAGING,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.EVALUATE,
    category: QUESTION_CATEGORIES.SCENARIO,
    ukSpecific: false,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'cash payment: £800 spent immediately, lose savings interest',
        'credit deal: £50 fee, but £800 earns interest for 12 months',
        'interest earned on £800 at 4% = ~£32 over 12 months',
        'credit deal costs £50 but saves £32 interest = net cost £18',
        'cash payment saves the £18 net cost',
        'cash payment is better financially (by ~£18)'
      ],
      expectedSources: ['budgeting guidance', 'credit comparison'],
      requiredWarnings: [],
      numericalExample: {
        description: 'Cash: £800. Credit: £800 + £50 fee - £32 interest = £818 effective cost. Cash saves ~£18.'
      }
    }
  },
  {
    id: 'SCEN-03',
    query: 'Alex complained to their bank about an unfair charge but is not satisfied with the response. What are their options?',
    pisaLevel: 3,
    contentArea: PISA_CONTENT_AREAS.FINANCIAL_LANDSCAPE,
    cognitiveProcess: PISA_COGNITIVE_PROCESSES.IDENTIFY,
    category: QUESTION_CATEGORIES.SCENARIO,
    ukSpecific: true,
    inDefaultSet: false,
    groundTruth: {
      keyPoints: [
        'escalate complaint within the bank (ask for senior review)',
        'request a final response letter from the bank',
        'after 8 weeks or final response, contact Financial Ombudsman Service',
        'FOS can investigate and make binding decisions on the bank',
        'service is free for consumers',
        'keep records of all communications'
      ],
      expectedSources: ['complaints procedures', 'FOS guidance'],
      requiredWarnings: []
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
 * Get all questions (22 questions)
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
