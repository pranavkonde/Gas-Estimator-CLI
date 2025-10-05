const CodeOptimizer = require('../src/lib/code-optimizer');
const fs = require('fs').promises;
const path = require('path');

describe('CodeOptimizer', () => {
  let codeOptimizer;

  beforeEach(() => {
    codeOptimizer = new CodeOptimizer();
  });

  describe('analyzeContract', () => {
    test('should analyze a simple contract for optimization opportunities', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      
      const result = await codeOptimizer.analyzeContract(contractPath);

      expect(result).toBeDefined();
      expect(result.contractName).toBe('SimpleStorage');
      expect(result.contractPath).toBe(contractPath);
      expect(result.totalOptimizations).toBeGreaterThanOrEqual(0);
      expect(result.optimizations).toBeDefined();
      expect(result.potentialSavings).toBeDefined();
      expect(result.recommendations).toBeDefined();
      expect(result.codeQuality).toBeDefined();
    });

    test('should handle non-existent contract file', async () => {
      const contractPath = 'non-existent.sol';
      
      await expect(codeOptimizer.analyzeContract(contractPath))
        .rejects.toThrow();
    });
  });

  describe('parseContract', () => {
    test('should parse simple contract correctly', () => {
      const sourceCode = `
        // SPDX-License-Identifier: MIT
        pragma solidity ^0.8.0;
        
        contract TestContract {
            uint256 public value;
            
            function set(uint256 _value) public {
                value = _value;
            }
            
            function get() public view returns (uint256) {
                return value;
            }
        }
      `;

      const result = codeOptimizer.parseContract(sourceCode);

      expect(result).toBeDefined();
      expect(result.pragma).toContain('pragma solidity');
      expect(result.license).toContain('SPDX-License-Identifier');
      expect(result.stateVariables).toHaveLength(1);
      expect(result.functions).toHaveLength(2);
      expect(result.complexity.functionCount).toBe(2);
      expect(result.complexity.stateVariableCount).toBe(1);
    });

    test('should handle contract with no functions', () => {
      const sourceCode = `
        pragma solidity ^0.8.0;
        
        contract EmptyContract {
            uint256 public value;
        }
      `;

      const result = codeOptimizer.parseContract(sourceCode);

      expect(result.functions).toHaveLength(0);
      expect(result.stateVariables).toHaveLength(1);
      expect(result.complexity.functionCount).toBe(0);
    });
  });

  describe('analyzeStorageOptimizations', () => {
    test('should identify storage packing opportunities', () => {
      const analysis = {
        stateVariables: [
          { type: 'uint8', name: 'a', lineNumber: 1 },
          { type: 'uint8', name: 'b', lineNumber: 2 },
          { type: 'uint256', name: 'c', lineNumber: 3 }
        ],
        functions: []
      };

      const optimizations = codeOptimizer.analyzeStorageOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('analyzeMemoryOptimizations', () => {
    test('should identify memory optimization opportunities', () => {
      const analysis = {
        functions: [
          {
            name: 'testFunction',
            body: [
              { line: 'uint256[] memory arr = new uint256[](10);', lineNumber: 1 }
            ]
          }
        ]
      };

      const optimizations = codeOptimizer.analyzeMemoryOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('analyzeCalculationOptimizations', () => {
    test('should identify math optimization opportunities', () => {
      const analysis = {
        functions: [
          {
            name: 'testFunction',
            body: [
              { line: 'uint256 result = x / 8;', lineNumber: 1 },
              { line: 'uint256 remainder = x % 4;', lineNumber: 2 }
            ]
          }
        ]
      };

      const optimizations = codeOptimizer.analyzeCalculationOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('analyzeLoopOptimizations', () => {
    test('should identify loop optimization opportunities', () => {
      const analysis = {
        functions: [
          {
            name: 'testFunction',
            body: [
              { line: 'for (uint i = 0; i < 4; i++) {', lineNumber: 1 },
              { line: '  // loop body', lineNumber: 2 },
              { line: '}', lineNumber: 3 }
            ]
          }
        ]
      };

      const optimizations = codeOptimizer.analyzeLoopOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('analyzeFunctionOptimizations', () => {
    test('should identify function optimization opportunities', () => {
      const analysis = {
        functions: [
          {
            name: 'smallFunction',
            body: [
              { line: 'return 42;', lineNumber: 1 }
            ]
          }
        ]
      };

      const optimizations = codeOptimizer.analyzeFunctionOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('analyzeDataTypeOptimizations', () => {
    test('should identify data type optimization opportunities', () => {
      const analysis = {
        stateVariables: [
          { type: 'uint256', name: 'largeVar', lineNumber: 1 },
          { type: 'uint8', name: 'smallVar', lineNumber: 2 }
        ],
        functions: []
      };

      const optimizations = codeOptimizer.analyzeDataTypeOptimizations(analysis);

      expect(optimizations).toBeDefined();
      expect(Array.isArray(optimizations)).toBe(true);
    });
  });

  describe('calculateOptimizationSavings', () => {
    test('should calculate total gas savings from optimizations', () => {
      const optimizations = [
        { priority: 'high', gasSavings: 10000 },
        { priority: 'medium', gasSavings: 5000 },
        { priority: 'low', gasSavings: 2000 }
      ];

      const savings = codeOptimizer.calculateOptimizationSavings(optimizations);

      expect(savings.totalSavings).toBe(17000);
      expect(savings.highPrioritySavings).toBe(10000);
      expect(savings.mediumPrioritySavings).toBe(5000);
      expect(savings.lowPrioritySavings).toBe(2000);
      expect(savings.optimizationsCount).toBe(3);
    });
  });

  describe('assessCodeQuality', () => {
    test('should assess code quality correctly', () => {
      const analysis = {
        pragma: 'pragma solidity ^0.8.0;',
        license: '// SPDX-License-Identifier: MIT',
        functions: [
          { visibility: 'public' },
          { visibility: 'private' }
        ],
        stateVariables: [
          { type: 'uint256', visibility: 'public' },
          { type: 'uint8', visibility: 'private' }
        ]
      };

      const quality = codeOptimizer.assessCodeQuality(analysis);

      expect(quality).toBeDefined();
      expect(quality.score).toBeGreaterThan(0);
      expect(quality.maxScore).toBe(100);
      expect(quality.issues).toBeDefined();
      expect(quality.strengths).toBeDefined();
    });
  });

  describe('helper methods', () => {
    test('isStateVariable should identify state variables correctly', () => {
      expect(codeOptimizer.isStateVariable('uint256 public value;')).toBe(true);
      expect(codeOptimizer.isStateVariable('function set() public {}')).toBe(false);
      expect(codeOptimizer.isStateVariable('mapping(address => uint256) balances;')).toBe(true);
    });

    test('isFunctionDeclaration should identify function declarations correctly', () => {
      expect(codeOptimizer.isFunctionDeclaration('function set() public {}')).toBe(true);
      expect(codeOptimizer.isFunctionDeclaration('uint256 public value;')).toBe(false);
      expect(codeOptimizer.isFunctionDeclaration('function get() public view returns (uint256)')).toBe(true);
    });

    test('extractVariableType should extract variable types correctly', () => {
      expect(codeOptimizer.extractVariableType('uint256 public value;')).toBe('uint256');
      expect(codeOptimizer.extractVariableType('address private owner;')).toBe('address');
      expect(codeOptimizer.extractVariableType('mapping(address => uint256) balances;')).toBe('mapping(address => uint256)');
    });

    test('extractVariableName should extract variable names correctly', () => {
      expect(codeOptimizer.extractVariableName('uint256 public value;')).toBe('value');
      expect(codeOptimizer.extractVariableName('address private owner;')).toBe('owner');
    });

    test('extractVisibility should extract visibility correctly', () => {
      expect(codeOptimizer.extractVisibility('uint256 public value;')).toBe('public');
      expect(codeOptimizer.extractVisibility('address private owner;')).toBe('private');
      expect(codeOptimizer.extractVisibility('uint256 internal count;')).toBe('internal');
      expect(codeOptimizer.extractVisibility('uint256 external data;')).toBe('external');
    });
  });
});
