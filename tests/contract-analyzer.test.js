const ContractAnalyzer = require('../src/lib/contract-analyzer');
const path = require('path');

describe('ContractAnalyzer', () => {
  let analyzer;
  const testContractPath = path.join(__dirname, '../examples/SimpleStorage.sol');

  beforeEach(() => {
    analyzer = new ContractAnalyzer();
  });

  afterEach(() => {
    analyzer.clearCache();
  });

  test('should initialize correctly', () => {
    expect(analyzer).toBeDefined();
    expect(analyzer.compiledContracts).toBeDefined();
    expect(analyzer.contractCache).toBeDefined();
  });

  test('should compile a simple contract', async () => {
    const contractInfo = await analyzer.compileContract(testContractPath);
    
    expect(contractInfo).toBeDefined();
    expect(contractInfo.name).toBe('SimpleStorage');
    expect(contractInfo.contracts).toBeDefined();
    expect(contractInfo.functions).toBeDefined();
    expect(contractInfo.events).toBeDefined();
  }, 15000);

  test('should extract contract information correctly', async () => {
    const contractInfo = await analyzer.compileContract(testContractPath);
    
    expect(contractInfo.name).toBe('SimpleStorage');
    expect(contractInfo.totalSize).toBeGreaterThan(0);
    
    expect(contractInfo.functions.length).toBeGreaterThan(0);
    const setFunction = contractInfo.functions.find(f => f.name === 'set');
    expect(setFunction).toBeDefined();
    expect(setFunction.inputs).toBeDefined();
    expect(setFunction.gasEstimate).toBeDefined();
    
    expect(contractInfo.events.length).toBeGreaterThan(0);
    const dataStoredEvent = contractInfo.events.find(e => e.name === 'DataStored');
    expect(dataStoredEvent).toBeDefined();
    
    expect(contractInfo.constructor).toBeDefined();
    expect(contractInfo.constructor.inputs).toBeDefined();
  }, 15000);

  test('should estimate gas for functions', async () => {
    const contractInfo = await analyzer.compileContract(testContractPath);
    
    const setFunction = contractInfo.functions.find(f => f.name === 'set');
    expect(setFunction.gasEstimate).toBeDefined();
    expect(setFunction.gasEstimate.estimated).toBeGreaterThan(21000);
    expect(setFunction.gasEstimate.minimum).toBeLessThan(setFunction.gasEstimate.estimated);
    expect(setFunction.gasEstimate.maximum).toBeGreaterThan(setFunction.gasEstimate.estimated);
  }, 15000);

  test('should analyze gas optimizations', async () => {
    const contractInfo = await analyzer.compileContract(testContractPath);
    const optimizations = analyzer.analyzeGasOptimization(contractInfo);
    
    expect(Array.isArray(optimizations)).toBe(true);
    
    const batchingOpt = optimizations.find(opt => opt.type === 'batching');
    expect(batchingOpt).toBeDefined();
  }, 15000);

  test('should cache compiled contracts', async () => {
    const start1 = Date.now();
    const contractInfo1 = await analyzer.compileContract(testContractPath);
    const time1 = Date.now() - start1;
    
    const start2 = Date.now();
    const contractInfo2 = await analyzer.compileContract(testContractPath);
    const time2 = Date.now() - start2;
    
    expect(contractInfo1).toEqual(contractInfo2);
    expect(time2).toBeLessThan(time1);
  }, 20000);

  test('should handle compilation with optimizer', async () => {
    const contractInfo = await analyzer.compileContract(testContractPath, {
      optimizer: true,
      optimizerRuns: 200
    });
    
    expect(contractInfo).toBeDefined();
    expect(contractInfo.name).toBe('SimpleStorage');
  }, 15000);

  test('should get contract by name', async () => {
    await analyzer.compileContract(testContractPath);
    const contract = analyzer.getContract('SimpleStorage');
    
    expect(contract).toBeDefined();
    expect(contract.name).toBe('SimpleStorage');
  }, 15000);
});
