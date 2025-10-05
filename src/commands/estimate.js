const { Command } = require('commander');

const estimateCommand = new Command('estimate');

estimateCommand
  .description('Estimate gas costs for contract interactions')
  .option('-c, --contract <path>', 'Path to Solidity contract file')
  .option('-a, --address <address>', 'Contract address (for deployed contracts)')
  .option('-f, --function <name>', 'Function name to estimate')
  .option('-p, --params <params>', 'Function parameters (JSON string)')
  .option('-n, --network <network>', 'Network to use (mainnet, testnet)', 'testnet')
  .option('-o, --output <format>', 'Output format (json, table, detailed)', 'table')
  .action(async (options) => {
    const GasEstimator = require('../lib/gas-estimator');
    const path = require('path');
    
    try {
      console.log(`\n🔗 Connecting to Rootstock ${options.network}...`);
      const estimator = new GasEstimator(options.network);
      
      if (options.contract) {
       
        const contractPath = path.resolve(options.contract);
        console.log(`📄 Analyzing contract: ${contractPath}`);
        
        if (options.function) {
          
          const functionArgs = options.params ? JSON.parse(options.params) : [];
          console.log(`⚡ Estimating gas for function: ${options.function}`);
          
          const result = await estimator.estimateFunctionCall(
            contractPath, 
            options.function, 
            functionArgs
          );
          
          console.log('\n📊 Function Gas Estimation:');
          console.log(`  Contract: ${result.contractName}`);
          console.log(`  Function: ${result.functionName}`);
          console.log(`  Estimated Gas: ${result.functionGas.estimated.toLocaleString()}`);
          console.log(`  Gas Range: ${result.functionGas.minimum.toLocaleString()} - ${result.functionGas.maximum.toLocaleString()}`);
          console.log(`  Gas Price: ${result.gasPrice.gasPriceGwei} Gwei`);
          console.log(`  Total Cost: ${result.totalCost.rbtc} RBTC`);
          console.log(`  Network: ${result.network}`);
          
        } else {
          
          console.log('🚀 Estimating deployment gas...');
          const result = await estimator.estimateDeployment(contractPath);
          
          console.log('\n📊 Deployment Gas Estimation:');
          console.log(`  Contract: ${result.contractName}`);
          console.log(`  Estimated Gas: ${result.deploymentGas.estimated.toLocaleString()}`);
          console.log(`  Gas Range: ${result.deploymentGas.minimum.toLocaleString()} - ${result.deploymentGas.maximum.toLocaleString()}`);
          console.log(`  Contract Size: ${result.contractSize} bytes`);
          console.log(`  Gas Price: ${result.gasPrice.gasPriceGwei} Gwei`);
          console.log(`  Total Cost: ${result.totalCost.rbtc} RBTC`);
          console.log(`  Network: ${result.network}`);
          
          
          console.log('\n🔍 Gas Breakdown:');
          console.log(`  Base Gas: ${result.deploymentGas.breakdown.baseGas.toLocaleString()}`);
          console.log(`  Bytecode Gas: ${result.deploymentGas.breakdown.bytecodeGas.toLocaleString()}`);
          console.log(`  Constructor Gas: ${result.deploymentGas.breakdown.constructorGas.toLocaleString()}`);
          console.log(`  Args Gas: ${result.deploymentGas.breakdown.argsGas.toLocaleString()}`);
        }
        
      } else if (options.address) {
        
        console.log(`📍 Analyzing deployed contract: ${options.address}`);
        console.log('⚠️  Deployed contract analysis requires ABI - feature coming soon');
        
      } else {
        
        console.log('📊 Getting network information...');
        const networkInfo = await estimator.network.getNetworkInfo();
        
        console.log('\n📈 Network Information:');
        console.log(`  Network: ${networkInfo.name || 'Rootstock'}`);
        console.log(`  Chain ID: ${networkInfo.chainId}`);
        console.log(`  Block Number: ${networkInfo.blockNumber}`);
        console.log(`  Gas Price: ${networkInfo.gasPrice.gasPriceGwei} Gwei`);
        console.log(`  RPC URL: ${networkInfo.rpcUrl}`);
        
        console.log('\n💡 Usage Examples:');
        console.log('  rsk-gas estimate --contract ./contracts/MyContract.sol');
        console.log('  rsk-gas estimate --contract ./contracts/MyContract.sol --function set --params "[123]"');
        console.log('  rsk-gas estimate --address 0x... --function get');
      }
      
    } catch (error) {
      console.error('❌ Gas estimation failed:', error.message);
      process.exit(1);
    }
  });

module.exports = estimateCommand;
