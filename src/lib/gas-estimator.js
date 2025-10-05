const RootstockNetwork = require('./network');
const ContractAnalyzer = require('./contract-analyzer');

class GasEstimator {
  constructor(network = 'testnet') {
    this.network = new RootstockNetwork(network);
    this.contractAnalyzer = new ContractAnalyzer();
  }

  async estimateDeployment(contractPath, constructorArgs = [], options = {}) {
    try {
      const contractInfo = await this.contractAnalyzer.compileContract(contractPath, options);
      
      await this.network.connect();
      
      const gasPriceInfo = await this.network.getGasPrice();
      
      const deploymentGas = this.estimateDeploymentGas(contractInfo, constructorArgs);
      
      const gasPrice = BigInt(gasPriceInfo.gasPrice);
      const totalCost = BigInt(deploymentGas.estimated) * gasPrice;
      
      return {
        contractName: contractInfo.name,
        deploymentGas: deploymentGas,
        gasPrice: gasPriceInfo,
        totalCost: {
          wei: totalCost.toString(),
          rbtc: this.formatRBTC(totalCost)
        },
        contractSize: contractInfo.totalSize,
        network: this.network.network,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Deployment estimation failed:', error.message);
      throw error;
    }
  }

  async estimateFunctionCall(contractPath, functionName, functionArgs = [], options = {}) {
    try {
      const contractInfo = await this.contractAnalyzer.compileContract(contractPath, options);
      
      const functionInfo = contractInfo.functions.find(f => f.name === functionName);
      if (!functionInfo) {
        throw new Error(`Function ${functionName} not found in contract`);
      }
      
      await this.network.connect();
      
      const gasPriceInfo = await this.network.getGasPrice();
      
      const functionGas = this.estimateFunctionGas(functionInfo, functionArgs);
      
      const gasPrice = BigInt(gasPriceInfo.gasPrice);
      const totalCost = BigInt(functionGas.estimated) * gasPrice;
      
      return {
        contractName: contractInfo.name,
        functionName: functionName,
        functionGas: functionGas,
        gasPrice: gasPriceInfo,
        totalCost: {
          wei: totalCost.toString(),
          rbtc: this.formatRBTC(totalCost)
        },
        network: this.network.network,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Function estimation failed:', error.message);
      throw error;
    }
  }

  async estimateDeployedContract(contractAddress, abi, functionName, functionArgs = []) {
    try {
      await this.network.connect();
      
      const gasPriceInfo = await this.network.getGasPrice();
      
      const { ethers } = require('ethers');
      const contract = new ethers.Contract(contractAddress, abi, this.network.getProvider());
      
      let estimatedGas;
      try {
        estimatedGas = await contract.estimateGas[functionName](...functionArgs);
      } catch (error) {
        estimatedGas = BigInt(50000); 
      }
      
      const gasPrice = BigInt(gasPriceInfo.gasPrice);
      const totalCost = estimatedGas * gasPrice;
      
      return {
        contractAddress: contractAddress,
        functionName: functionName,
        estimatedGas: estimatedGas.toString(),
        gasPrice: gasPriceInfo,
        totalCost: {
          wei: totalCost.toString(),
          rbtc: this.formatRBTC(totalCost)
        },
        network: this.network.network,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Deployed contract estimation failed:', error.message);
      throw error;
    }
  }


  estimateDeploymentGas(contractInfo, constructorArgs) {
    const baseGas = 21000; 
    const bytecodeGas = contractInfo.totalSize * 200;
    const constructorGas = contractInfo.constructor ? 5000 : 0; 
    
    const argsGas = constructorArgs.length * 1000;
    
    const estimated = baseGas + bytecodeGas + constructorGas + argsGas;
    
    return {
      estimated: estimated,
      minimum: Math.floor(estimated * 0.8),
      maximum: Math.floor(estimated * 1.5),
      breakdown: {
        baseGas: baseGas,
        bytecodeGas: bytecodeGas,
        constructorGas: constructorGas,
        argsGas: argsGas
      }
    };
  }


  estimateFunctionGas(functionInfo, functionArgs) {
    const baseGas = 21000; 
    const functionGas = functionInfo.gasEstimate.estimated;
    const argsGas = functionArgs.length * 1000; 
    
    const estimated = baseGas + functionGas + argsGas;
    
    return {
      estimated: estimated,
      minimum: Math.floor(estimated * 0.8),
      maximum: Math.floor(estimated * 1.5),
      breakdown: {
        baseGas: baseGas,
        functionGas: functionGas,
        argsGas: argsGas
      }
    };
  }


  formatRBTC(weiAmount) {
    const { ethers } = require('ethers');
    return ethers.formatEther(weiAmount);
  }


  async getComprehensiveAnalysis(contractPath, options = {}) {
    try {
      const contractInfo = await this.contractAnalyzer.compileContract(contractPath, options);
      const optimizations = this.contractAnalyzer.analyzeGasOptimization(contractInfo);
      
      await this.network.connect();
      const networkInfo = await this.network.getNetworkInfo();
      
      return {
        contract: contractInfo,
        optimizations: optimizations,
        network: networkInfo,
        recommendations: this.generateRecommendations(contractInfo, optimizations)
      };
    } catch (error) {
      console.error('Comprehensive analysis failed:', error.message);
      throw error;
    }
  }


  generateRecommendations(contractInfo, optimizations) {
    const recommendations = [];
    
    if (contractInfo.totalSize > 20000) {
      recommendations.push({
        type: 'size',
        priority: 'high',
        title: 'Contract Size Optimization',
        description: 'Contract is approaching size limit',
        actions: [
          'Split contract into multiple smaller contracts',
          'Use libraries for common functionality',
          'Remove unused code and variables'
        ]
      });
    }
    
    const expensiveFunctions = contractInfo.functions.filter(
      f => f.gasEstimate.estimated > 100000
    );
    
    if (expensiveFunctions.length > 0) {
      recommendations.push({
        type: 'functions',
        priority: 'medium',
        title: 'Function Gas Optimization',
        description: `${expensiveFunctions.length} functions have high gas costs`,
        actions: [
          'Optimize loops and iterations',
          'Reduce storage operations',
          'Use events instead of storage for logging',
          'Consider batch operations'
        ]
      });
    }
    
    const stateChangingFunctions = contractInfo.functions.filter(
      f => f.stateMutability !== 'view' && f.stateMutability !== 'pure'
    );
    
    if (stateChangingFunctions.length > 2) {
      recommendations.push({
        type: 'batching',
        priority: 'low',
        title: 'Transaction Batching',
        description: 'Multiple state-changing functions can be batched',
        actions: [
          'Create batch functions for related operations',
          'Use multicall patterns',
          'Implement state update batching'
        ]
      });
    }
    
    return recommendations;
  }


  async switchNetwork(network) {
    await this.network.switchNetwork(network);
  }
}

module.exports = GasEstimator;
