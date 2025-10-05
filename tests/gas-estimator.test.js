const GasEstimator = require('../src/lib/gas-estimator');
const path = require('path');

describe('GasEstimator', () => {
  let estimator;
  const testContractPath = path.join(__dirname, '../examples/SimpleStorage.sol');

  beforeEach(() => {
    estimator = new GasEstimator('testnet');
  });

  test('should initialize correctly', () => {
    expect(estimator).toBeDefined();
    expect(estimator.network).toBeDefined();
    expect(estimator.contractAnalyzer).toBeDefined();
  });

  test('should estimate deployment gas', async () => {
    const result = await estimator.estimateDeployment(testContractPath, [42]);
    
    expect(result).toBeDefined();
    expect(result.contractName).toBe('SimpleStorage');
    expect(result.deploymentGas).toBeDefined();
    expect(result.deploymentGas.estimated).toBeGreaterThan(21000);
    expect(result.gasPrice).toBeDefined();
    expect(result.totalCost).toBeDefined();
    expect(result.totalCost.wei).toBeDefined();
    expect(result.totalCost.rbtc).toBeDefined();
    expect(result.network).toBe('testnet');
  }, 20000);

  test('should estimate function call gas', async () => {
    const result = await estimator.estimateFunctionCall(testContractPath, 'set', [123]);
    
    expect(result).toBeDefined();
    expect(result.contractName).toBe('SimpleStorage');
    expect(result.functionName).toBe('set');
    expect(result.functionGas).toBeDefined();
    expect(result.functionGas.estimated).toBeGreaterThan(21000);
    expect(result.gasPrice).toBeDefined();
    expect(result.totalCost).toBeDefined();
    expect(result.network).toBe('testnet');
  }, 20000);

  test('should handle view function estimation', async () => {
    const result = await estimator.estimateFunctionCall(testContractPath, 'get', []);
    
    expect(result).toBeDefined();
    expect(result.functionName).toBe('get');
    expect(result.functionGas.estimated).toBeGreaterThan(21000);
  }, 20000);

  test('should provide comprehensive analysis', async () => {
    const result = await estimator.getComprehensiveAnalysis(testContractPath);
    
    expect(result).toBeDefined();
    expect(result.contract).toBeDefined();
    expect(result.optimizations).toBeDefined();
    expect(result.network).toBeDefined();
    expect(result.recommendations).toBeDefined();
    expect(Array.isArray(result.recommendations)).toBe(true);
  }, 20000);

  test('should generate recommendations', async () => {
    const contractInfo = await estimator.contractAnalyzer.compileContract(testContractPath);
    const optimizations = estimator.contractAnalyzer.analyzeGasOptimization(contractInfo);
    const recommendations = estimator.generateRecommendations(contractInfo, optimizations);
    
    expect(Array.isArray(recommendations)).toBe(true);
    
    const batchingRec = recommendations.find(r => r.type === 'batching');
    expect(batchingRec).toBeDefined();
  }, 15000);

  test('should format RBTC correctly', () => {
    const { ethers } = require('ethers');
    const weiAmount = ethers.parseEther('1.5');
    const formatted = estimator.formatRBTC(weiAmount);
    
    expect(formatted).toBe('1.5');
  });

  test('should switch networks', async () => {
    await estimator.switchNetwork('mainnet');
    expect(estimator.network.network).toBe('mainnet');
  }, 10000);

  test('should handle deployment gas breakdown', async () => {
    const result = await estimator.estimateDeployment(testContractPath, [42]);
    
    expect(result.deploymentGas.breakdown).toBeDefined();
    expect(result.deploymentGas.breakdown.baseGas).toBe(21000);
    expect(result.deploymentGas.breakdown.bytecodeGas).toBeGreaterThan(0);
    expect(result.deploymentGas.breakdown.constructorGas).toBeGreaterThan(0);
  }, 20000);

  test('should handle function gas breakdown', async () => {
    const result = await estimator.estimateFunctionCall(testContractPath, 'set', [123]);
    
    expect(result.functionGas.breakdown).toBeDefined();
    expect(result.functionGas.breakdown.baseGas).toBe(21000);
    expect(result.functionGas.breakdown.functionGas).toBeGreaterThan(0);
  }, 20000);
});
