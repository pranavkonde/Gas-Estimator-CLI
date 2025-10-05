const CompilerOptimizer = require('../src/lib/compiler-optimizer');
const fs = require('fs').promises;
const path = require('path');

describe('CompilerOptimizer', () => {
  let compilerOptimizer;

  beforeEach(() => {
    compilerOptimizer = new CompilerOptimizer();
  });

  describe('analyzeContract', () => {
    test('should analyze a simple contract for compiler optimization opportunities', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      
      const result = await compilerOptimizer.analyzeContract(contractPath);

      expect(result).toBeDefined();
      expect(result.contractName).toBe('SimpleStorage');
      expect(result.contractPath).toBe(contractPath);
      expect(result.currentSettings).toBeDefined();
      expect(result.optimizationRecommendations).toBeDefined();
      expect(result.potentialSavings).toBeDefined();
      expect(result.compilerConfig).toBeDefined();
      expect(result.buildInstructions).toBeDefined();
      expect(result.bestPractices).toBeDefined();
    });

    test('should handle non-existent contract file', async () => {
      const contractPath = 'non-existent.sol';
      
      await expect(compilerOptimizer.analyzeContract(contractPath))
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

      const result = compilerOptimizer.parseContract(sourceCode);

      expect(result).toBeDefined();
      expect(result.pragma).toContain('pragma solidity');
      expect(result.license).toContain('SPDX-License-Identifier');
      expect(result.stateVariables).toHaveLength(1);
      expect(result.functions).toHaveLength(2);
      expect(result.complexity.functionCount).toBe(2);
      expect(result.complexity.stateVariableCount).toBe(1);
      expect(result.complexity.cyclomaticComplexity).toBeGreaterThan(0);
    });

    test('should handle contract with imports', () => {
      const sourceCode = `
        pragma solidity ^0.8.0;
        import "./SafeMath.sol";
        
        contract TestContract {
            uint256 public value;
        }
      `;

      const result = compilerOptimizer.parseContract(sourceCode);

      expect(result.imports).toHaveLength(1);
      expect(result.imports[0].line).toContain('import');
    });
  });

  describe('extractCurrentSettings', () => {
    test('should extract current compiler settings from source code', () => {
      const sourceCode = `
        pragma solidity ^0.8.30;
        
        contract TestContract {
            uint256 public value;
        }
      `;

      const settings = compilerOptimizer.extractCurrentSettings(sourceCode);

      expect(settings).toBeDefined();
      expect(settings.pragma).toContain('pragma solidity');
      expect(settings.optimizer).toBeDefined();
      expect(settings.optimizer.enabled).toBe(false);
      expect(settings.optimizer.runs).toBe(200);
    });
  });

  describe('generateOptimizationRecommendations', () => {
    test('should generate recommendations based on contract analysis', () => {
      const contractAnalysis = {
        complexity: {
          cyclomaticComplexity: 60,
          functionCount: 25,
          stateVariableCount: 20
        },
        functions: [
          { visibility: 'public', name: 'func1' },
          { visibility: 'external', name: 'func2' }
        ],
        stateVariables: [
          { type: 'uint256', name: 'var1' },
          { type: 'uint8', name: 'var2' }
        ]
      };

      const currentSettings = {
        pragma: 'pragma solidity ^0.8.0;',
        optimizer: { enabled: false, runs: 200 }
      };

      const recommendations = compilerOptimizer.generateOptimizationRecommendations(
        contractAnalysis, 
        currentSettings
      );

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
      expect(recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('analyzeComplexity', () => {
    test('should analyze contract complexity for optimization recommendations', () => {
      const contractAnalysis = {
        complexity: {
          cyclomaticComplexity: 60,
          functionCount: 25,
          stateVariableCount: 20
        }
      };

      const recommendations = compilerOptimizer.analyzeComplexity(contractAnalysis);

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
      
      const highComplexityRec = recommendations.find(rec => rec.title.includes('High Complexity'));
      expect(highComplexityRec).toBeDefined();
      expect(highComplexityRec.priority).toBe('high');
    });
  });

  describe('analyzeFunctionPatterns', () => {
    test('should analyze function patterns for optimization recommendations', () => {
      const contractAnalysis = {
        functions: [
          { visibility: 'public', name: 'func1', complexity: 15 },
          { visibility: 'external', name: 'func2', complexity: 5 },
          { visibility: 'view', name: 'func3', isView: true }
        ]
      };

      const recommendations = compilerOptimizer.analyzeFunctionPatterns(contractAnalysis);

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
    });
  });

  describe('analyzeStateVariables', () => {
    test('should analyze state variables for optimization recommendations', () => {
      const contractAnalysis = {
        stateVariables: [
          { type: 'uint256', name: 'var1', isConstant: true },
          { type: 'uint8', name: 'var2', isImmutable: true },
          { type: 'uint256', name: 'var3' }
        ]
      };

      const recommendations = compilerOptimizer.analyzeStateVariables(contractAnalysis);

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
    });
  });

  describe('analyzeCompilerVersion', () => {
    test('should analyze compiler version for optimization recommendations', () => {
      const currentSettings = {
        pragma: 'pragma solidity ^0.8.0;'
      };

      const recommendations = compilerOptimizer.analyzeCompilerVersion(currentSettings);

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
    });
  });

  describe('analyzeOptimizerSettings', () => {
    test('should analyze optimizer settings for optimization recommendations', () => {
      const contractAnalysis = {
        complexity: {
          functionCount: 10,
          stateVariableCount: 5
        }
      };

      const currentSettings = {
        optimizer: { enabled: false, runs: 200 }
      };

      const recommendations = compilerOptimizer.analyzeOptimizerSettings(contractAnalysis, currentSettings);

      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
      
      const optimizerRec = recommendations.find(rec => rec.title.includes('Enable Solidity Optimizer'));
      expect(optimizerRec).toBeDefined();
      expect(optimizerRec.priority).toBe('high');
    });
  });

  describe('calculateOptimalRuns', () => {
    test('should calculate optimal optimizer runs based on contract complexity', () => {
      const highComplexity = {
        functionCount: 25,
        stateVariableCount: 20,
        cyclomaticComplexity: 60
      };

      const mediumComplexity = {
        functionCount: 15,
        stateVariableCount: 10,
        cyclomaticComplexity: 30
      };

      const lowComplexity = {
        functionCount: 5,
        stateVariableCount: 3,
        cyclomaticComplexity: 10
      };

      expect(compilerOptimizer.calculateOptimalRuns(highComplexity)).toBe(1000);
      expect(compilerOptimizer.calculateOptimalRuns(mediumComplexity)).toBe(500);
      expect(compilerOptimizer.calculateOptimalRuns(lowComplexity)).toBe(200);
    });
  });

  describe('calculatePotentialSavings', () => {
    test('should calculate potential gas savings from recommendations', () => {
      const recommendations = [
        { type: 'optimizer', priority: 'high' },
        { type: 'optimizer_runs', priority: 'medium' },
        { type: 'yul_optimizer', priority: 'medium' },
        { type: 'evm_version', priority: 'medium' },
        { type: 'complexity', priority: 'high' }
      ];

      const savings = compilerOptimizer.calculatePotentialSavings(recommendations);

      expect(savings).toBeDefined();
      expect(savings.totalSavings).toBeGreaterThan(0);
      expect(savings.highPrioritySavings).toBeGreaterThan(0);
      expect(savings.mediumPrioritySavings).toBeGreaterThan(0);
      expect(savings.recommendationsCount).toBe(5);
    });
  });

  describe('generateCompilerConfiguration', () => {
    test('should generate compiler configuration based on recommendations', () => {
      const recommendations = [
        { type: 'optimizer_runs', recommendation: 'Set optimizer runs to 500' },
        { type: 'evm_version', recommendation: 'Use latest EVM version' }
      ];

      const config = compilerOptimizer.generateCompilerConfiguration(recommendations);

      expect(config).toBeDefined();
      expect(config.version).toBeDefined();
      expect(config.settings).toBeDefined();
      expect(config.settings.optimizer).toBeDefined();
      expect(config.settings.optimizer.enabled).toBe(true);
      expect(config.settings.evmVersion).toBeDefined();
    });
  });

  describe('generateBuildInstructions', () => {
    test('should generate build instructions for different tools', () => {
      const compilerConfig = {
        version: '0.8.30',
        settings: {
          optimizer: { enabled: true, runs: 500 },
          evmVersion: 'london'
        }
      };

      const instructions = compilerOptimizer.generateBuildInstructions(compilerConfig);

      expect(instructions).toBeDefined();
      expect(Array.isArray(instructions)).toBe(true);
      expect(instructions.length).toBeGreaterThan(0);
      
      const hardhatConfig = instructions.find(inst => inst.tool === 'Hardhat');
      expect(hardhatConfig).toBeDefined();
      expect(hardhatConfig.config).toContain('solidity');
    });
  });

  describe('generateBestPractices', () => {
    test('should generate best practices for compiler optimization', () => {
      const contractAnalysis = {
        functions: [],
        stateVariables: []
      };

      const practices = compilerOptimizer.generateBestPractices(contractAnalysis);

      expect(practices).toBeDefined();
      expect(Array.isArray(practices)).toBe(true);
      expect(practices.length).toBeGreaterThan(0);
      
      const compilerPractices = practices.find(p => p.category === 'Compiler Settings');
      expect(compilerPractices).toBeDefined();
      expect(compilerPractices.practices).toBeDefined();
      expect(compilerPractices.practices.length).toBeGreaterThan(0);
    });
  });

  describe('helper methods', () => {
    test('extractContractName should extract contract names correctly', () => {
      expect(compilerOptimizer.extractContractName('contract TestContract {')).toBe('TestContract');
      expect(compilerOptimizer.extractContractName('interface ITest {')).toBe('ITest');
      expect(compilerOptimizer.extractContractName('library TestLib {')).toBe('TestLib');
    });

    test('extractFunctionName should extract function names correctly', () => {
      expect(compilerOptimizer.extractFunctionName('function set() public {}')).toBe('set');
      expect(compilerOptimizer.extractFunctionName('function get() public view returns (uint256)')).toBe('get');
    });

    test('extractStateMutability should extract state mutability correctly', () => {
      expect(compilerOptimizer.extractStateMutability('function set() public {}')).toBe('nonpayable');
      expect(compilerOptimizer.extractStateMutability('function get() public view returns (uint256)')).toBe('view');
      expect(compilerOptimizer.extractStateMutability('function calculate() public pure returns (uint256)')).toBe('pure');
      expect(compilerOptimizer.extractStateMutability('function deposit() public payable {}')).toBe('payable');
    });
  });
});
