const BatchingAnalyzer = require('../src/lib/batching-analyzer');

describe('BatchingAnalyzer', () => {
  let batchingAnalyzer;

  beforeEach(() => {
    batchingAnalyzer = new BatchingAnalyzer();
  });

  describe('analyzeBatchingOpportunities', () => {
    test('should analyze simple contract ABI for batching opportunities', () => {
      const abi = [
        {
          type: 'function',
          name: 'set',
          inputs: [{ name: 'x', type: 'uint256' }],
          outputs: [],
          stateMutability: 'nonpayable'
        },
        {
          type: 'function',
          name: 'get',
          inputs: [],
          outputs: [{ name: '', type: 'uint256' }],
          stateMutability: 'view'
        }
      ];

      const result = batchingAnalyzer.analyzeBatchingOpportunities(abi, 'SimpleContract');

      expect(result).toBeDefined();
      expect(result.contractName).toBe('SimpleContract');
      expect(result.totalFunctions).toBe(2);
      expect(result.batchingOpportunities).toBeDefined();
      expect(result.potentialGasSavings).toBeDefined();
      expect(result.recommendations).toBeDefined();
    });

    test('should handle empty ABI', () => {
      const abi = [];
      const result = batchingAnalyzer.analyzeBatchingOpportunities(abi, 'EmptyContract');

      expect(result.contractName).toBe('EmptyContract');
      expect(result.totalFunctions).toBe(0);
      expect(result.batchingOpportunities).toHaveLength(0);
    });

    test('should throw error for invalid ABI', () => {
      expect(() => {
        batchingAnalyzer.analyzeBatchingOpportunities(null, 'TestContract');
      }).toThrow('Invalid ABI provided to batching analyzer');

      expect(() => {
        batchingAnalyzer.analyzeBatchingOpportunities('not an array', 'TestContract');
      }).toThrow('Invalid ABI provided to batching analyzer');
    });

    test('should identify similar functions for batching', () => {
      const abi = [
        {
          type: 'function',
          name: 'setValue1',
          inputs: [{ name: 'x', type: 'uint256' }],
          outputs: [],
          stateMutability: 'nonpayable'
        },
        {
          type: 'function',
          name: 'setValue2',
          inputs: [{ name: 'y', type: 'uint256' }],
          outputs: [],
          stateMutability: 'nonpayable'
        },
        {
          type: 'function',
          name: 'getValue',
          inputs: [],
          outputs: [{ name: '', type: 'uint256' }],
          stateMutability: 'view'
        }
      ];

      const result = batchingAnalyzer.analyzeBatchingOpportunities(abi, 'TestContract');
      
      expect(result.batchingOpportunities.length).toBeGreaterThan(0);
      const batchOpportunity = result.batchingOpportunities.find(opp => 
        opp.strategy.includes('similar')
      );
      expect(batchOpportunity).toBeDefined();
    });
  });

  describe('groupFunctionsByPurpose', () => {
    test('should group functions by purpose correctly', () => {
      const functions = [
        {
          type: 'function',
          name: 'set',
          stateMutability: 'nonpayable'
        },
        {
          type: 'function',
          name: 'get',
          stateMutability: 'view'
        },
        {
          type: 'function',
          name: 'calculate',
          stateMutability: 'pure'
        }
      ];

      const groups = batchingAnalyzer.groupFunctionsByPurpose(functions);

      expect(groups.stateWriters).toHaveLength(1);
      expect(groups.stateReaders).toHaveLength(2);
      expect(groups.stateWriters[0].name).toBe('set');
      expect(groups.stateReaders[0].name).toBe('get');
      expect(groups.stateReaders[1].name).toBe('calculate');
    });
  });

  describe('isStateWriter', () => {
    test('should identify state writers correctly', () => {
      const nonpayable = { stateMutability: 'nonpayable' };
      const payable = { stateMutability: 'payable' };
      const view = { stateMutability: 'view', constant: true };
      const pure = { stateMutability: 'pure', constant: true };

      expect(batchingAnalyzer.isStateWriter(nonpayable)).toBe(true);
      expect(batchingAnalyzer.isStateWriter(payable)).toBe(true);
      expect(batchingAnalyzer.isStateWriter(view)).toBe(false);
      expect(batchingAnalyzer.isStateWriter(pure)).toBe(false);
    });
  });

  describe('isStateReader', () => {
    test('should identify state readers correctly', () => {
      const view = { stateMutability: 'view' };
      const pure = { stateMutability: 'pure' };
      const nonpayable = { stateMutability: 'nonpayable' };

      expect(batchingAnalyzer.isStateReader(view)).toBe(true);
      expect(batchingAnalyzer.isStateReader(pure)).toBe(true);
      expect(batchingAnalyzer.isStateReader(nonpayable)).toBe(false);
    });
  });

  describe('estimateBatchWriteSavings', () => {
    test('should calculate gas savings for batch write operations', () => {
      const functions = [
        { name: 'set1' },
        { name: 'set2' },
        { name: 'set3' }
      ];

      const savings = batchingAnalyzer.estimateBatchWriteSavings(functions);

      expect(savings).toBeDefined();
      expect(savings.individualCost).toBeGreaterThan(savings.batchCost);
      expect(savings.savings).toBeGreaterThan(0);
      expect(savings.savingsPercentage).toBeGreaterThan(0);
    });
  });

  describe('calculateGasSavings', () => {
    test('should calculate total gas savings from opportunities', () => {
      const opportunities = [
        {
          priority: 'high',
          estimatedGasSavings: { savings: 10000 }
        },
        {
          priority: 'medium',
          estimatedGasSavings: { savings: 5000 }
        },
        {
          priority: 'low',
          estimatedGasSavings: { savings: 2000 }
        }
      ];

      const savings = batchingAnalyzer.calculateGasSavings(opportunities);

      expect(savings.totalSavings).toBe(17000);
      expect(savings.highPrioritySavings).toBe(10000);
      expect(savings.mediumPrioritySavings).toBe(5000);
      expect(savings.lowPrioritySavings).toBe(2000);
      expect(savings.opportunitiesCount).toBe(3);
    });
  });

  describe('generateBatchingRecommendations', () => {
    test('should generate recommendations based on opportunities', () => {
      const opportunities = [
        {
          priority: 'high',
          strategy: 'Batch similar operations'
        },
        {
          priority: 'medium',
          strategy: 'Multi-call pattern'
        }
      ];

      const gasSavings = {
        highPrioritySavings: 10000,
        mediumPrioritySavings: 5000,
        lowPrioritySavings: 0
      };

      const recommendations = batchingAnalyzer.generateBatchingRecommendations(opportunities, gasSavings);

      expect(recommendations).toBeDefined();
      expect(recommendations.length).toBeGreaterThan(0);
      
      const highPriorityRec = recommendations.find(rec => rec.priority === 'high');
      expect(highPriorityRec).toBeDefined();
      expect(highPriorityRec.title).toContain('High Priority');
    });
  });
});
