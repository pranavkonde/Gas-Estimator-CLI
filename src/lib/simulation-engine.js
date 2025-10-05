const { ethers } = require('ethers');
const ContractAnalyzer = require('./contract-analyzer');
const fs = require('fs').promises;
const path = require('path');

class SimulationEngine {
  constructor() {
    this.contractAnalyzer = new ContractAnalyzer();
    this.simulatedContracts = new Map();
    this.simulationResults = [];
    this.isInitialized = false;
  }


  async initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      this.provider = new ethers.JsonRpcProvider('http://localhost:8545');
      
      try {
        await this.provider.getBlockNumber();
        console.log('🔧 Connected to local simulation network');
      } catch (error) {
        console.log('⚠️  Local network not available, using mock simulation');
        this.provider = null;
      }

      this.isInitialized = true;
      console.log('✅ Simulation environment initialized');
    } catch (error) {
      console.error('❌ Failed to initialize simulation environment:', error.message);
      throw error;
    }
  }


  async deployContract(contractPath, constructorArgs = [], options = {}) {
    try {
      await this.initialize();

      const contractInfo = await this.contractAnalyzer.compileContract(contractPath, options);
      
      const contractName = Object.keys(contractInfo.contracts)[0];
      const contractData = contractInfo.contracts[contractName];

      const contractFactory = new ethers.ContractFactory(
        contractData.abi,
        contractData.bytecode,
        network.provider.getSigner()
      );

      console.log(`🚀 Deploying ${contractName} to simulation...`);
      const deploymentStart = Date.now();
      
      const contract = await contractFactory.deploy(...constructorArgs);
      await contract.waitForDeployment();
      
      const deploymentEnd = Date.now();
      const deploymentTime = deploymentEnd - deploymentStart;

      const deploymentTx = contract.deploymentTransaction();
      const receipt = await deploymentTx.wait();
      
      const simulationData = {
        contractName: contractName,
        contractAddress: await contract.getAddress(),
        contractInfo: contractInfo,
        deploymentTx: deploymentTx,
        deploymentReceipt: receipt,
        deploymentTime: deploymentTime,
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: deploymentTx.gasPrice.toString(),
        totalCost: (receipt.gasUsed * deploymentTx.gasPrice).toString(),
        constructorArgs: constructorArgs,
        timestamp: new Date().toISOString()
      };

      this.simulatedContracts.set(contractName, {
        contract: contract,
        simulationData: simulationData
      });

      console.log(`✅ Contract deployed successfully!`);
      console.log(`   Address: ${simulationData.contractAddress}`);
      console.log(`   Gas Used: ${simulationData.gasUsed}`);
      console.log(`   Deployment Time: ${deploymentTime}ms`);

      return simulationData;
    } catch (error) {
      console.error('❌ Contract deployment failed:', error.message);
      throw error;
    }
  }


  async executeFunction(contractName, functionName, functionArgs = [], options = {}) {
    try {
      const contractData = this.simulatedContracts.get(contractName);
      if (!contractData) {
        throw new Error(`Contract ${contractName} not found in simulation`);
      }

      const contract = contractData.contract;
      
      if (!contract[functionName]) {
        throw new Error(`Function ${functionName} not found in contract ${contractName}`);
      }

      console.log(`⚡ Executing ${functionName} on ${contractName}...`);
      
      let estimatedGas;
      try {
        estimatedGas = await contract[functionName].estimateGas(...functionArgs);
      } catch (error) {
        console.warn('⚠️  Gas estimation failed, using default:', error.message);
        estimatedGas = BigInt(100000); // Default fallback
      }

      const executionStart = Date.now();
      const tx = await contract[functionName](...functionArgs);
      const receipt = await tx.wait();
      const executionEnd = Date.now();
      const executionTime = executionEnd - executionStart;

      const executionResult = {
        contractName: contractName,
        functionName: functionName,
        functionArgs: functionArgs,
        estimatedGas: estimatedGas.toString(),
        actualGasUsed: receipt.gasUsed.toString(),
        gasPrice: tx.gasPrice.toString(),
        totalCost: (receipt.gasUsed * tx.gasPrice).toString(),
        executionTime: executionTime,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        status: receipt.status,
        events: receipt.logs.map(log => {
          try {
            return contract.interface.parseLog(log);
          } catch (error) {
            return { raw: log };
          }
        }),
        timestamp: new Date().toISOString()
      };

      this.simulationResults.push(executionResult);

      console.log(`✅ Function executed successfully!`);
      console.log(`   Gas Used: ${executionResult.actualGasUsed}`);
      console.log(`   Execution Time: ${executionTime}ms`);
      console.log(`   Status: ${executionResult.status === 1 ? 'Success' : 'Failed'}`);

      return executionResult;
    } catch (error) {
      console.error(`❌ Function execution failed:`, error.message);
      throw error;
    }
  }


  async runScenarios(contractPath, scenarios, options = {}) {
    try {
      console.log(`🎯 Running ${scenarios.length} scenarios...`);
      
      const deploymentResult = await this.deployContract(contractPath, options.constructorArgs || [], options);
      
      const scenarioResults = [];
      
      for (let i = 0; i < scenarios.length; i++) {
        const scenario = scenarios[i];
        console.log(`\n📋 Scenario ${i + 1}: ${scenario.name || `Scenario ${i + 1}`}`);
        
        const scenarioResult = {
          scenarioIndex: i,
          scenarioName: scenario.name || `Scenario ${i + 1}`,
          description: scenario.description || '',
          deploymentResult: deploymentResult,
          executions: [],
          totalGasUsed: 0,
          totalCost: 0,
          totalTime: 0
        };

        const scenarioStart = Date.now();

        for (const call of scenario.calls) {
          try {
            const executionResult = await this.executeFunction(
              deploymentResult.contractName,
              call.function,
              call.args || [],
              call.options || {}
            );
            
            scenarioResult.executions.push(executionResult);
            scenarioResult.totalGasUsed += parseInt(executionResult.actualGasUsed);
            scenarioResult.totalCost += parseInt(executionResult.totalCost);
          } catch (error) {
            console.error(`❌ Scenario ${i + 1} execution failed:`, error.message);
            scenarioResult.executions.push({
              error: error.message,
              function: call.function,
              args: call.args
            });
          }
        }

        const scenarioEnd = Date.now();
        scenarioResult.totalTime = scenarioEnd - scenarioStart;

        scenarioResults.push(scenarioResult);
        
        console.log(`✅ Scenario ${i + 1} completed in ${scenarioResult.totalTime}ms`);
      }

      return {
        contractPath: contractPath,
        deploymentResult: deploymentResult,
        scenarios: scenarioResults,
        summary: this.generateScenarioSummary(scenarioResults)
      };
    } catch (error) {
      console.error('❌ Scenario execution failed:', error.message);
      throw error;
    }
  }


  generateScenarioSummary(scenarioResults) {
    const totalScenarios = scenarioResults.length;
    const successfulScenarios = scenarioResults.filter(s => s.executions.every(e => !e.error)).length;
    const totalGasUsed = scenarioResults.reduce((sum, s) => sum + s.totalGasUsed, 0);
    const totalCost = scenarioResults.reduce((sum, s) => sum + s.totalCost, 0);
    const totalTime = scenarioResults.reduce((sum, s) => sum + s.totalTime, 0);

    return {
      totalScenarios: totalScenarios,
      successfulScenarios: successfulScenarios,
      failedScenarios: totalScenarios - successfulScenarios,
      successRate: (successfulScenarios / totalScenarios * 100).toFixed(2) + '%',
      totalGasUsed: totalGasUsed,
      averageGasPerScenario: Math.round(totalGasUsed / totalScenarios),
      totalCost: totalCost,
      totalTime: totalTime,
      averageTimePerScenario: Math.round(totalTime / totalScenarios)
    };
  }

 
  async getContractState(contractName) {
    const contractData = this.simulatedContracts.get(contractName);
    if (!contractData) {
      throw new Error(`Contract ${contractName} not found in simulation`);
    }

    const contract = contractData.contract;
    const state = {};

    const contractInfo = contractData.simulationData.contractInfo;
    const viewFunctions = contractInfo.functions.filter(f => 
      f.stateMutability === 'view' || f.stateMutability === 'pure'
    );

    for (const func of viewFunctions) {
      try {
        if (func.inputs.length === 0) {
          const result = await contract[func.name]();
          state[func.name] = result.toString();
        }
      } catch (error) {
        state[func.name] = `Error: ${error.message}`;
      }
    }

    return state;
  }


  async reset() {
    try {
      if (network.provider) {
        await network.provider.send('hardhat_reset');
      }
      this.simulatedContracts.clear();
      this.simulationResults = [];
      this.isInitialized = false;
      console.log('🔄 Simulation environment reset');
    } catch (error) {
      console.error('❌ Failed to reset simulation environment:', error.message);
      throw error;
    }
  }


  getSimulationResults() {
    return {
      contracts: Array.from(this.simulatedContracts.entries()).map(([name, data]) => ({
        name: name,
        address: data.simulationData.contractAddress,
        deploymentData: data.simulationData
      })),
      executions: this.simulationResults
    };
  }


  async saveResults(filename) {
    try {
      const results = this.getSimulationResults();
      const outputPath = path.resolve(filename);
      await fs.writeFile(outputPath, JSON.stringify(results, null, 2));
      console.log(`💾 Simulation results saved to ${outputPath}`);
    } catch (error) {
      console.error('❌ Failed to save results:', error.message);
      throw error;
    }
  }
}

module.exports = SimulationEngine;
