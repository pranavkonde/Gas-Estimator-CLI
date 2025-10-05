const path = require('path');

describe('Performance Tests', () => {
  const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
  const complexContractPath = path.join(__dirname, '../examples/ComplexContract.sol');

  describe('Gas Estimation Performance', () => {
    test('should estimate deployment gas within acceptable time', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const startTime = Date.now();
      const result = await gasEstimator.estimateDeployment(contractPath);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(15000);
      expect(result.deploymentGas.estimated).toBeGreaterThan(0);
    });

    test('should estimate function call gas within acceptable time', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const startTime = Date.now();
      const result = await gasEstimator.estimateFunctionCall(contractPath, 'set', [100]);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(10000);
      expect(result.functionGas.estimated).toBeGreaterThan(0);
    });

    test('should handle multiple concurrent estimations efficiently', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const startTime = Date.now();
      
      const promises = [
        gasEstimator.estimateDeployment(contractPath),
        gasEstimator.estimateFunctionCall(contractPath, 'set', [100]),
        gasEstimator.estimateFunctionCall(contractPath, 'get', []),
        gasEstimator.estimateFunctionCall(contractPath, 'expensiveOperation', [])
      ];

      const results = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(results).toHaveLength(4);
      expect(duration).toBeLessThan(20000);
      
      results.forEach(result => {
        expect(result).toBeDefined();
      });
    });

    test('should handle large contract estimation efficiently', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const startTime = Date.now();
      const result = await gasEstimator.estimateDeployment(complexContractPath);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(25000);
      expect(result.deploymentGas.estimated).toBeGreaterThan(0);
    });
  });

  describe('Simulation Performance', () => {
    test('should deploy contract within acceptable time', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const startTime = Date.now();
      const result = await simulationEngine.deployContract(contractPath);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(5000);
      expect(result.contractAddress).toBeDefined();
      expect(result.gasUsed).toBeGreaterThan(0);
    });

    test('should execute functions within acceptable time', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      await simulationEngine.deployContract(contractPath);

      const startTime = Date.now();
      const result = await simulationEngine.executeFunction('SimpleStorage', 'set', [123]);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(2000);
      expect(result.success).toBe(true);
      expect(result.gasUsed).toBeGreaterThan(0);
    });

    test('should run scenarios within acceptable time', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();
      const fs = require('fs').promises;

      const scenariosPath = path.join(__dirname, '../examples/scenarios/simple-storage-scenarios.json');
      const scenariosData = JSON.parse(await fs.readFile(scenariosPath, 'utf8'));

      const startTime = Date.now();
      const result = await simulationEngine.runScenarios(contractPath, scenariosData);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(10000);
      expect(result.scenarios).toHaveLength(scenariosData.scenarios.length);
    });

    test('should handle multiple concurrent simulations efficiently', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const startTime = Date.now();
      
      const promises = [
        simulationEngine.deployContract(contractPath),
        simulationEngine.deployContract(complexContractPath)
      ];

      const results = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(results).toHaveLength(2);
      expect(duration).toBeLessThan(8000);
      
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.contractAddress).toBeDefined();
      });
    });
  });

  describe('Optimization Analysis Performance', () => {
    test('should complete batching analysis within acceptable time', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');

      const contractAnalyzer = new ContractAnalyzer();
      const batchingAnalyzer = new BatchingAnalyzer();

      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const startTime = Date.now();
      const result = batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(1000);
      expect(result.batchingOpportunities).toBeDefined();
    });

    test('should complete code optimization analysis within acceptable time', async () => {
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const codeOptimizer = new CodeOptimizer();

      const startTime = Date.now();
      const result = await codeOptimizer.analyzeContract(contractPath);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(3000);
      expect(result.optimizations).toBeDefined();
    });

    test('should complete compiler optimization analysis within acceptable time', async () => {
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');
      const compilerOptimizer = new CompilerOptimizer();

      const startTime = Date.now();
      const result = await compilerOptimizer.analyzeContract(contractPath);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(2000);
      expect(result.optimizationRecommendations).toBeDefined();
    });

    test('should complete all optimization analyses within acceptable time', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const contractAnalyzer = new ContractAnalyzer();
      const batchingAnalyzer = new BatchingAnalyzer();
      const codeOptimizer = new CodeOptimizer();
      const compilerOptimizer = new CompilerOptimizer();

      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const startTime = Date.now();
      
      const [batchingResult, codeResult, compilerResult] = await Promise.all([
        Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName)),
        codeOptimizer.analyzeContract(contractPath),
        compilerOptimizer.analyzeContract(contractPath)
      ]);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(batchingResult).toBeDefined();
      expect(codeResult).toBeDefined();
      expect(compilerResult).toBeDefined();
      expect(duration).toBeLessThan(5000);
    });
  });

  describe('Memory Usage Performance', () => {
    test('should not exceed memory limits during gas estimation', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const initialMemory = process.memoryUsage();
      
      for (let i = 0; i < 5; i++) {
        await gasEstimator.estimateDeployment(contractPath);
        await gasEstimator.estimateFunctionCall(contractPath, 'set', [i]);
      }

      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });

    test('should not exceed memory limits during simulation', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const initialMemory = process.memoryUsage();
      
      for (let i = 0; i < 3; i++) {
        await simulationEngine.deployContract(contractPath);
        await simulationEngine.executeFunction('SimpleStorage', 'set', [i]);
      }

      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

      expect(memoryIncrease).toBeLessThan(30 * 1024 * 1024);
    });

    test('should not exceed memory limits during optimization analysis', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const contractAnalyzer = new ContractAnalyzer();
      const batchingAnalyzer = new BatchingAnalyzer();
      const codeOptimizer = new CodeOptimizer();
      const compilerOptimizer = new CompilerOptimizer();

      const initialMemory = process.memoryUsage();
      
      for (let i = 0; i < 3; i++) {
        const contractInfo = await contractAnalyzer.compileContract(contractPath);
        const contractName = Object.keys(contractInfo.contracts)[0];
        const abi = contractInfo.contracts[contractName].abi;

        await Promise.all([
          Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName)),
          codeOptimizer.analyzeContract(contractPath),
          compilerOptimizer.analyzeContract(contractPath)
        ]);
      }

      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

      expect(memoryIncrease).toBeLessThan(40 * 1024 * 1024);
    });
  });

  describe('Concurrent Operations Performance', () => {
    test('should handle concurrent gas estimations efficiently', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const startTime = Date.now();
      
      const operations = Array.from({ length: 10 }, (_, i) => 
        gasEstimator.estimateFunctionCall(contractPath, 'set', [i])
      );

      const results = await Promise.allSettled(operations);
      const endTime = Date.now();
      const duration = endTime - startTime;

      const successfulResults = results.filter(r => r.status === 'fulfilled');
      
      expect(successfulResults.length).toBeGreaterThan(5);
      expect(duration).toBeLessThan(30000);
    });

    test('should handle concurrent simulations efficiently', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const startTime = Date.now();
      
      const operations = Array.from({ length: 5 }, () => 
        simulationEngine.deployContract(contractPath)
      );

      const results = await Promise.allSettled(operations);
      const endTime = Date.now();
      const duration = endTime - startTime;

      const successfulResults = results.filter(r => r.status === 'fulfilled');
      
      expect(successfulResults.length).toBeGreaterThan(2);
      expect(duration).toBeLessThan(15000);
    });

    test('should handle mixed concurrent operations efficiently', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');

      const gasEstimator = new GasEstimator('testnet');
      const simulationEngine = new MockSimulationEngine();
      const batchingAnalyzer = new BatchingAnalyzer();

      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const contractAnalyzer = new ContractAnalyzer();
      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const startTime = Date.now();
      
      const operations = [
        gasEstimator.estimateDeployment(contractPath),
        gasEstimator.estimateFunctionCall(contractPath, 'set', [100]),
        simulationEngine.deployContract(contractPath),
        Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName))
      ];

      const results = await Promise.allSettled(operations);
      const endTime = Date.now();
      const duration = endTime - startTime;

      const successfulResults = results.filter(r => r.status === 'fulfilled');
      
      expect(successfulResults.length).toBeGreaterThan(2);
      expect(duration).toBeLessThan(25000);
    });
  });

  describe('Scalability Performance', () => {
    test('should handle large number of function estimations', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const functions = ['set', 'get', 'expensiveOperation', 'batchSet'];
      const startTime = Date.now();

      const results = [];
      for (const funcName of functions) {
        try {
          const result = await gasEstimator.estimateFunctionCall(contractPath, funcName, [100]);
          results.push(result);
        } catch (error) {
        }
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(results.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(20000);
    });

    test('should handle complex contract analysis efficiently', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const contractAnalyzer = new ContractAnalyzer();
      const batchingAnalyzer = new BatchingAnalyzer();
      const codeOptimizer = new CodeOptimizer();
      const compilerOptimizer = new CompilerOptimizer();

      const startTime = Date.now();
      
      const contractInfo = await contractAnalyzer.compileContract(complexContractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const [batchingResult, codeResult, compilerResult] = await Promise.all([
        Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName)),
        codeOptimizer.analyzeContract(complexContractPath),
        compilerOptimizer.analyzeContract(complexContractPath)
      ]);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(batchingResult).toBeDefined();
      expect(codeResult).toBeDefined();
      expect(compilerResult).toBeDefined();
      expect(duration).toBeLessThan(10000);
    });
  });
});

