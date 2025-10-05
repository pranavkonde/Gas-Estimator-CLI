const fs = require('fs').promises;
const path = require('path');
const solc = require('solc');

class ContractAnalyzer {
  constructor() {
    this.compiledContracts = new Map();
    this.contractCache = new Map();
  }


  async compileContract(contractPath, options = {}) {
    try {

      const cacheKey = `${contractPath}_${JSON.stringify(options)}`;
      if (this.contractCache.has(cacheKey)) {
        return this.contractCache.get(cacheKey);
      }

      const sourceCode = await fs.readFile(contractPath, 'utf8');
      const contractName = path.basename(contractPath, '.sol');

      const input = {
        language: 'Solidity',
        sources: {
          [contractName]: {
            content: sourceCode
          }
        },
        settings: {
          outputSelection: {
            '*': {
              '*': ['*']
            }
          },
          optimizer: {
            enabled: options.optimizer || false,
            runs: options.optimizerRuns || 200
          }
        }
      };

      const output = JSON.parse(solc.compile(JSON.stringify(input)));

      if (output.errors) {
        const errors = output.errors.filter(error => error.severity === 'error');
        if (errors.length > 0) {
          throw new Error(`Compilation errors: ${errors.map(e => e.message).join(', ')}`);
        }
      }

      const contracts = output.contracts[contractName];
      const contractInfo = this.extractContractInfo(contracts, contractName);

      this.contractCache.set(cacheKey, contractInfo);
      this.compiledContracts.set(contractName, contractInfo);

      return contractInfo;
    } catch (error) {
      console.error('Contract compilation failed:', error.message);
      throw error;
    }
  }

  extractContractInfo(contracts, contractName) {
    const contractInfo = {
      name: contractName,
      contracts: {},
      totalSize: 0,
      functions: [],
      events: [],
      constructor: null,
      gasEstimates: {}
    };

    for (const [name, contract] of Object.entries(contracts)) {
      const info = {
        name: name,
        bytecode: contract.evm.bytecode.object,
        deployedBytecode: contract.evm.deployedBytecode.object,
        abi: contract.abi,
        gasEstimates: contract.evm.gasEstimates,
        metadata: contract.metadata
      };

      info.size = Math.ceil(info.bytecode.length / 2);
      contractInfo.totalSize += info.size;

      if (contract.abi) {
        const functions = contract.abi.filter(item => item.type === 'function');
        const events = contract.abi.filter(item => item.type === 'event');
        const constructor = contract.abi.find(item => item.type === 'constructor');

        info.functions = functions.map(func => ({
          name: func.name,
          inputs: func.inputs,
          outputs: func.outputs,
          stateMutability: func.stateMutability,
          gasEstimate: this.estimateFunctionGas(func, contract.evm.gasEstimates)
        }));

        info.events = events.map(event => ({
          name: event.name,
          inputs: event.inputs
        }));

        info.constructor = constructor ? {
          inputs: constructor.inputs,
          gasEstimate: contract.evm.gasEstimates.creation
        } : null;

        contractInfo.functions.push(...info.functions);
        contractInfo.events.push(...info.events);
        if (info.constructor) {
          contractInfo.constructor = info.constructor;
        }
      }

      contractInfo.contracts[name] = info;
    }

    return contractInfo;
  }

  estimateFunctionGas(func, gasEstimates) {
    const baseGas = 21000; 
    
    let estimatedGas = baseGas;
    
    if (func.stateMutability === 'view' || func.stateMutability === 'pure') {
      estimatedGas = 21000; 
    } else if (func.stateMutability === 'payable') {
      estimatedGas = 21000 + 9000; 
    } else {
      estimatedGas = 21000 + 5000; 
    }

    estimatedGas += func.inputs.length * 100;

    if (func.inputs.some(input => input.type.includes('[]'))) {
      estimatedGas += 2000; 
    }

    if (func.inputs.some(input => input.type.includes('mapping'))) {
      estimatedGas += 1000;
    }

    return {
      estimated: estimatedGas,
      minimum: Math.floor(estimatedGas * 0.8),
      maximum: Math.floor(estimatedGas * 1.5)
    };
  }

  analyzeGasOptimization(contractInfo) {
    const optimizations = [];

    if (contractInfo.totalSize > 24576) {
      optimizations.push({
        type: 'size',
        severity: 'high',
        message: 'Contract size exceeds 24KB limit',
        suggestion: 'Consider splitting into multiple contracts or using libraries'
      });
    }

    contractInfo.functions.forEach(func => {
      if (func.gasEstimate.estimated > 100000) {
        optimizations.push({
          type: 'function',
          severity: 'medium',
          function: func.name,
          message: `Function ${func.name} has high gas cost (${func.gasEstimate.estimated})`,
          suggestion: 'Consider optimizing loops, storage operations, or external calls'
        });
      }
    });

    const stateChangingFunctions = contractInfo.functions.filter(
      func => func.stateMutability !== 'view' && func.stateMutability !== 'pure'
    );

    if (stateChangingFunctions.length > 1) {
      optimizations.push({
        type: 'batching',
        severity: 'low',
        message: 'Multiple state-changing functions detected',
        suggestion: 'Consider batching multiple operations in a single transaction'
      });
    }

    return optimizations;
  }

  getContract(contractName) {
    return this.compiledContracts.get(contractName);
  }


  getAllContracts() {
    return Array.from(this.compiledContracts.values());
  }


  clearCache() {
    this.contractCache.clear();
    this.compiledContracts.clear();
  }
}

module.exports = ContractAnalyzer;
