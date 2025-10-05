const { Command } = require('commander');
const path = require('path');

const optimizeCommand = new Command('optimize')
  .description('Suggest batching and optimization strategies for gas efficiency')
  .option('-c, --contract <path>', 'Path to Solidity contract file')
  .option('-a, --address <address>', 'Contract address (for deployed contracts)')
  .option('-t, --type <type>', 'Optimization type (batching, code, compiler, all)', 'all')
  .option('-o, --output <format>', 'Output format (json, table, detailed)', 'table')
  .action(async (options) => {
    try {
      console.log(`\n🔍 Analyzing contract for optimization opportunities...`);

      if (options.contract) {
        const contractPath = path.resolve(options.contract);
        console.log(`📄 Analyzing contract: ${contractPath}`);

        const results = await performOptimizationAnalysis(contractPath, options.type);
        displayOptimizationResults(results, options.type);

      } else if (options.address) {
        console.log(`📍 Analyzing deployed contract: ${options.address}`);
        console.log('⚠️  Deployed contract analysis requires ABI - feature coming soon');

      } else {
        console.log('❌ Contract path is required for optimization analysis');
        console.log('\n💡 Usage Examples:');
        console.log('  rsk-gas optimize --contract ./contracts/MyContract.sol');
        console.log('  rsk-gas optimize --contract ./contracts/MyContract.sol --type batching');
      }

    } catch (error) {
      console.error('❌ Optimization analysis failed:', error.message);
      process.exit(1);
    }
  });

async function performOptimizationAnalysis(contractPath, analysisType) {
  const results = {
    contractPath,
    analysisType,
    batchingAnalysis: null,
    codeOptimization: null,
    compilerOptimization: null
  };

  if (analysisType === 'all' || analysisType === 'batching') {
    console.log('🔄 Analyzing batching opportunities...');
    const BatchingAnalyzer = require('../lib/batching-analyzer');
    const ContractAnalyzer = require('../lib/contract-analyzer');
    
    const contractAnalyzer = new ContractAnalyzer();
    const batchingAnalyzer = new BatchingAnalyzer();
    
    const contractInfo = await contractAnalyzer.compileContract(contractPath);
    
    const contractName = Object.keys(contractInfo.contracts)[0];
    const abi = contractInfo.contracts[contractName].abi;
    results.batchingAnalysis = batchingAnalyzer.analyzeBatchingOpportunities(
      abi, 
      contractName
    );
  }

  if (analysisType === 'all' || analysisType === 'code') {
    console.log('🔄 Analyzing code optimization opportunities...');
    const CodeOptimizer = require('../lib/code-optimizer');
    const codeOptimizer = new CodeOptimizer();
    results.codeOptimization = await codeOptimizer.analyzeContract(contractPath);
  }

  if (analysisType === 'all' || analysisType === 'compiler') {
    console.log('🔄 Analyzing compiler optimization opportunities...');
    const CompilerOptimizer = require('../lib/compiler-optimizer');
    const compilerOptimizer = new CompilerOptimizer();
    results.compilerOptimization = await compilerOptimizer.analyzeContract(contractPath);
  }

  return results;
}

function displayOptimizationResults(results, analysisType) {
  console.log('\n📊 Optimization Analysis Summary:');
  console.log(`  Contract: ${path.basename(results.contractPath)}`);
  console.log(`  Analysis Type: ${analysisType}`);

  if (results.batchingAnalysis) {
    console.log('\n🔄 Batching Analysis:');
    console.log(`  Contract: ${results.batchingAnalysis.contractName}`);
    console.log(`  Total Functions: ${results.batchingAnalysis.totalFunctions}`);
    console.log(`  Batching Opportunities: ${results.batchingAnalysis.batchingOpportunities.length}`);
    console.log(`  Potential Gas Savings: ${results.batchingAnalysis.potentialGasSavings.totalSavings.toLocaleString()} gas`);
  }

  if (results.codeOptimization) {
    console.log('\n🔧 Code Optimization Analysis:');
    console.log(`  Contract: ${results.codeOptimization.contractName}`);
    console.log(`  Total Optimizations: ${results.codeOptimization.totalOptimizations}`);
    console.log(`  Potential Gas Savings: ${results.codeOptimization.potentialSavings.totalSavings.toLocaleString()} gas`);
  }

  if (results.compilerOptimization) {
    console.log('\n⚙️  Compiler Optimization Analysis:');
    console.log(`  Contract: ${results.compilerOptimization.contractName}`);
    console.log(`  Total Recommendations: ${results.compilerOptimization.optimizationRecommendations.length}`);
    console.log(`  Potential Gas Savings: ${results.compilerOptimization.potentialSavings.totalSavings.toLocaleString()} gas`);
  }
}

module.exports = optimizeCommand;
