const MockSimulationEngine = require('../src/lib/mock-simulation-engine');
const path = require('path');

describe('SimulationEngine', () => {
  let simulationEngine;
  const testContractPath = path.join(__dirname, '../examples/SimpleStorage.sol');

  beforeEach(async () => {
    simulationEngine = new MockSimulationEngine();
  });

  afterEach(async () => {
    if (simulationEngine) {
      await simulationEngine.reset();
    }
  });

  test('should initialize correctly', async () => {
    await simulationEngine.initialize();
    expect(simulationEngine.isInitialized).toBe(true);
  }, 10000);

  test('should deploy a contract to simulation', async () => {
    await simulationEngine.initialize();
    
    const result = await simulationEngine.deployContract(testContractPath, [42]);
    
    expect(result).toBeDefined();
    expect(result.contractName).toBe('SimpleStorage');
    expect(result.contractAddress).toBeDefined();
    expect(result.gasUsed).toBeDefined();
    expect(result.deploymentTime).toBeGreaterThan(0);
    expect(result.constructorArgs).toEqual([42]);
  }, 15000);

  test('should execute functions on deployed contract', async () => {
    await simulationEngine.initialize();
    
    const deploymentResult = await simulationEngine.deployContract(testContractPath, [42]);
    
    const executionResult = await simulationEngine.executeFunction(
      deploymentResult.contractName,
      'set',
      [123]
    );
    
    expect(executionResult).toBeDefined();
    expect(executionResult.contractName).toBe('SimpleStorage');
    expect(executionResult.functionName).toBe('set');
    expect(executionResult.functionArgs).toEqual([123]);
    expect(executionResult.actualGasUsed).toBeDefined();
    expect(executionResult.executionTime).toBeGreaterThan(0);
    expect(executionResult.status).toBe(1); // Success
  }, 20000);

  test('should execute view functions', async () => {
    await simulationEngine.initialize();
    
    const deploymentResult = await simulationEngine.deployContract(testContractPath, [42]);
    
    const executionResult = await simulationEngine.executeFunction(
      deploymentResult.contractName,
      'get',
      []
    );
    
    expect(executionResult).toBeDefined();
    expect(executionResult.functionName).toBe('get');
    expect(executionResult.status).toBe(1);
  }, 20000);

  test('should run multiple scenarios', async () => {
    await simulationEngine.initialize();
    
    const scenarios = [
      {
        name: 'Basic Operations',
        description: 'Test basic set and get operations',
        calls: [
          { function: 'set', args: [100] },
          { function: 'get', args: [] },
          { function: 'set', args: [200] }
        ]
      },
      {
        name: 'Multiple Sets',
        description: 'Test multiple set operations',
        calls: [
          { function: 'set', args: [300] },
          { function: 'set', args: [400] },
          { function: 'set', args: [500] }
        ]
      }
    ];
    
    const results = await simulationEngine.runScenarios(testContractPath, scenarios, {
      constructorArgs: [42]
    });
    
    expect(results).toBeDefined();
    expect(results.scenarios).toHaveLength(2);
    expect(results.summary.totalScenarios).toBe(2);
    expect(results.summary.successfulScenarios).toBe(2);
    expect(results.summary.successRate).toBe('100.00%');
  }, 30000);

  test('should get contract state', async () => {
    await simulationEngine.initialize();
    
    const deploymentResult = await simulationEngine.deployContract(testContractPath, [42]);
    
    await simulationEngine.executeFunction(deploymentResult.contractName, 'set', [123]);
    
    const state = await simulationEngine.getContractState(deploymentResult.contractName);
    
    expect(state).toBeDefined();
    expect(state.storedData).toBe(123);
  }, 20000);

  test('should handle function execution errors', async () => {
    await simulationEngine.initialize();
    
    const deploymentResult = await simulationEngine.deployContract(testContractPath, [42]);
    
    await expect(
      simulationEngine.executeFunction(deploymentResult.contractName, 'nonexistent', [])
    ).rejects.toThrow('Function nonexistent not found in contract SimpleStorage');
  }, 20000);

  test('should reset simulation environment', async () => {
    await simulationEngine.initialize();
    
    await simulationEngine.deployContract(testContractPath, [42]);
    
    await simulationEngine.reset();
    
    expect(simulationEngine.isInitialized).toBe(false);
    expect(simulationEngine.simulatedContracts.size).toBe(0);
    expect(simulationEngine.simulationResults).toHaveLength(0);
  }, 15000);

  test('should get simulation results', async () => {
    await simulationEngine.initialize();
    
    const deploymentResult = await simulationEngine.deployContract(testContractPath, [42]);
    
    await simulationEngine.executeFunction(deploymentResult.contractName, 'set', [123]);
    
    const results = simulationEngine.getSimulationResults();
    
    expect(results).toBeDefined();
    expect(results.contracts).toHaveLength(1);
    expect(results.executions).toHaveLength(1);
    expect(results.contracts[0].name).toBe('SimpleStorage');
    expect(results.executions[0].functionName).toBe('set');
  }, 20000);
});
