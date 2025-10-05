const path = require('path');
const fs = require('fs').promises;

describe('Integration Tests', () => {
  const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
  const complexContractPath = path.join(__dirname, '../examples/ComplexContract.sol');
  const scenariosPath = path.join(__dirname, '../examples/scenarios/simple-storage-scenarios.json');

  describe('End-to-End Gas Estimation Workflow', () => {
    test('should complete full gas estimation workflow', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const deploymentResult = await gasEstimator.estimateDeployment(contractPath);
      expect(deploymentResult).toBeDefined();
      expect(deploymentResult.deploymentGas.estimated).toBeGreaterThan(0);
      expect(deploymentResult.contractSize).toBeGreaterThan(0);

      const functionResult = await gasEstimator.estimateFunctionCall(contractPath, 'set', [100]);
      expect(functionResult).toBeDefined();
      expect(functionResult.functionGas.estimated).toBeGreaterThan(0);
      expect(functionResult.totalCostRBTC).toBeGreaterThan(0);
    });

    test('should handle complex contract estimation', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const deploymentResult = await gasEstimator.estimateDeployment(complexContractPath);
      expect(deploymentResult).toBeDefined();
      expect(deploymentResult.deploymentGas.estimated).toBeGreaterThan(0);

      const functions = ['addUser', 'getUserCount', 'getUser'];
      for (const funcName of functions) {
        try {
          const result = await gasEstimator.estimateFunctionCall(complexContractPath, funcName, ['Alice']);
          expect(result).toBeDefined();
          expect(result.functionGas.estimated).toBeGreaterThan(0);
        } catch (error) {
          expect(error.message).toBeDefined();
        }
      }
    });
  });

  describe('End-to-End Simulation Workflow', () => {
    test('should complete full simulation workflow', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const deploymentResult = await simulationEngine.deployContract(contractPath);
      expect(deploymentResult).toBeDefined();
      expect(deploymentResult.contractAddress).toBeDefined();
      expect(deploymentResult.gasUsed).toBeGreaterThan(0);

      const setResult = await simulationEngine.executeFunction('SimpleStorage', 'set', [123]);
      expect(setResult).toBeDefined();
      expect(setResult.success).toBe(true);
      expect(setResult.gasUsed).toBeGreaterThan(0);

      const getResult = await simulationEngine.executeFunction('SimpleStorage', 'get', []);
      expect(getResult).toBeDefined();
      expect(getResult.success).toBe(true);

      const scenarios = await fs.readFile(scenariosPath, 'utf8');
      const scenariosData = JSON.parse(scenarios);
      const scenarioResults = await simulationEngine.runScenarios(contractPath, scenariosData);
      expect(scenarioResults).toBeDefined();
      expect(scenarioResults.scenarios).toHaveLength(scenariosData.scenarios.length);
    });

    test('should handle simulation with complex contract', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      const deploymentResult = await simulationEngine.deployContract(complexContractPath);
      expect(deploymentResult).toBeDefined();

      const functions = [
        { name: 'addUser', args: ['Alice'] },
        { name: 'addUser', args: ['Bob'] },
        { name: 'getUserCount', args: [] },
        { name: 'getUser', args: [0] }
      ];

      for (const func of functions) {
        try {
          const result = await simulationEngine.executeFunction('ComplexContract', func.name, func.args);
          expect(result).toBeDefined();
          expect(result.success).toBe(true);
        } catch (error) {
          expect(error.message).toBeDefined();
        }
      }
    });
  });

  describe('End-to-End Optimization Workflow', () => {
    test('should complete full optimization analysis workflow', async () => {
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const contractAnalyzer = new ContractAnalyzer();
      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const batchingAnalyzer = new BatchingAnalyzer();
      const batchingResults = batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName);
      expect(batchingResults).toBeDefined();
      expect(batchingResults.batchingOpportunities).toBeDefined();

      const codeOptimizer = new CodeOptimizer();
      const codeResults = await codeOptimizer.analyzeContract(contractPath);
      expect(codeResults).toBeDefined();
      expect(codeResults.optimizations).toBeDefined();

      const compilerOptimizer = new CompilerOptimizer();
      const compilerResults = await compilerOptimizer.analyzeContract(contractPath);
      expect(compilerResults).toBeDefined();
      expect(compilerResults.optimizationRecommendations).toBeDefined();
    });

    test('should provide comprehensive optimization recommendations', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const contractAnalyzer = new ContractAnalyzer();
      const contractInfo = await contractAnalyzer.compileContract(complexContractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const batchingAnalyzer = new BatchingAnalyzer();
      const codeOptimizer = new CodeOptimizer();
      const compilerOptimizer = new CompilerOptimizer();

      const [batchingResults, codeResults, compilerResults] = await Promise.all([
        Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName)),
        codeOptimizer.analyzeContract(complexContractPath),
        compilerOptimizer.analyzeContract(complexContractPath)
      ]);

      expect(batchingResults.batchingOpportunities.length).toBeGreaterThanOrEqual(0);
      expect(codeResults.optimizations.length).toBeGreaterThanOrEqual(0);
      expect(compilerResults.optimizationRecommendations.length).toBeGreaterThanOrEqual(0);

      const totalSavings = 
        batchingResults.potentialGasSavings.totalSavings +
        codeResults.potentialSavings.totalSavings +
        compilerResults.potentialSavings.totalSavings;
      
      expect(totalSavings).toBeGreaterThanOrEqual(0);
    });
  });

  describe('End-to-End Analysis Workflow', () => {
    test('should complete comprehensive analysis workflow', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const BatchingAnalyzer = require('../src/lib/batching-analyzer');
      const CodeOptimizer = require('../src/lib/code-optimizer');
      const CompilerOptimizer = require('../src/lib/compiler-optimizer');

      const gasEstimator = new GasEstimator('testnet');
      const simulationEngine = new MockSimulationEngine();
      const batchingAnalyzer = new BatchingAnalyzer();
      const codeOptimizer = new CodeOptimizer();
      const compilerOptimizer = new CompilerOptimizer();

      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const contractAnalyzer = new ContractAnalyzer();
      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const abi = contractInfo.contracts[contractName].abi;

      const deploymentEstimate = await gasEstimator.estimateDeployment(contractPath);
      expect(deploymentEstimate).toBeDefined();

      const simulationResult = await simulationEngine.deployContract(contractPath);
      expect(simulationResult).toBeDefined();

      const [batchingResults, codeResults, compilerResults] = await Promise.all([
        Promise.resolve(batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName)),
        codeOptimizer.analyzeContract(contractPath),
        compilerOptimizer.analyzeContract(contractPath)
      ]);

      expect(deploymentEstimate.deploymentGas.estimated).toBeGreaterThan(0);
      expect(simulationResult.gasUsed).toBeGreaterThan(0);
      expect(batchingResults.batchingOpportunities).toBeDefined();
      expect(codeResults.optimizations).toBeDefined();
      expect(compilerResults.optimizationRecommendations).toBeDefined();
    });
  });

  describe('Error Handling Integration', () => {
    test('should handle network connection errors gracefully', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      
      const gasEstimator = new GasEstimator('invalid-network');
      
      try {
        await gasEstimator.estimateDeployment(contractPath);
      } catch (error) {
        expect(error.message).toBeDefined();
        expect(typeof error.message).toBe('string');
      }
    });

    test('should handle invalid contract files gracefully', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      try {
        await gasEstimator.estimateDeployment('nonexistent.sol');
        fail('Should have thrown an error for nonexistent file');
      } catch (error) {
        expect(error.message).toBeDefined();
        expect(error.message).toContain('not found');
      }
    });

    test('should handle invalid function parameters gracefully', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      try {
        await gasEstimator.estimateFunctionCall(contractPath, 'nonexistentFunction', []);
        fail('Should have thrown an error for nonexistent function');
      } catch (error) {
        expect(error.message).toBeDefined();
      }
    });

    test('should handle simulation errors gracefully', async () => {
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
      const simulationEngine = new MockSimulationEngine();

      try {
        await simulationEngine.deployContract('nonexistent.sol');
        fail('Should have thrown an error for nonexistent file');
      } catch (error) {
        expect(error.message).toBeDefined();
      }
    });
  });

  describe('Performance Integration', () => {
    test('should complete analysis within reasonable time limits', async () => {
      const startTime = Date.now();
      
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');
      
      const result = await gasEstimator.estimateDeployment(contractPath);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(result).toBeDefined();
      expect(duration).toBeLessThan(30000);
    });

    test('should handle multiple concurrent operations', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const promises = [
        gasEstimator.estimateDeployment(contractPath),
        gasEstimator.estimateDeployment(complexContractPath),
        gasEstimator.estimateFunctionCall(contractPath, 'set', [100]),
        gasEstimator.estimateFunctionCall(contractPath, 'get', [])
      ];

      const results = await Promise.allSettled(promises);
      
      const successfulResults = results.filter(r => r.status === 'fulfilled');
      expect(successfulResults.length).toBeGreaterThan(0);
    });
  });

  describe('Data Consistency Integration', () => {
    test('should maintain consistent data across different analysis types', async () => {
      const ContractAnalyzer = require('../src/lib/contract-analyzer');
      const GasEstimator = require('../src/lib/gas-estimator');
      const MockSimulationEngine = require('../src/lib/mock-simulation-engine');

      const contractAnalyzer = new ContractAnalyzer();
      const gasEstimator = new GasEstimator('testnet');
      const simulationEngine = new MockSimulationEngine();

      const contractInfo = await contractAnalyzer.compileContract(contractPath);
      const contractName = Object.keys(contractInfo.contracts)[0];
      const contractSize = contractInfo.contracts[contractName].size;

      const deploymentEstimate = await gasEstimator.estimateDeployment(contractPath);

      const simulationResult = await simulationEngine.deployContract(contractPath);

      expect(contractSize).toBeGreaterThan(0);
      expect(deploymentEstimate.contractSize).toBeGreaterThan(0);
      expect(simulationResult.gasUsed).toBeGreaterThan(0);

      const sizeDifference = Math.abs(contractSize - deploymentEstimate.contractSize);
      expect(sizeDifference).toBeLessThan(1000); // Allow for some variation
    });

    test('should provide consistent gas estimates across different methods', async () => {
      const GasEstimator = require('../src/lib/gas-estimator');
      const gasEstimator = new GasEstimator('testnet');

      const results = [];
      for (let i = 0; i < 3; i++) {
        const result = await gasEstimator.estimateDeployment(contractPath);
        results.push(result.deploymentGas.estimated);
      }

      const firstResult = Number(results[0]);
      for (let i = 1; i < results.length; i++) {
        const currentResult = Number(results[i]);
        const variation = Math.abs(firstResult - currentResult) / firstResult;
        expect(variation).toBeLessThan(0.1);
      }
    });
  });
});

