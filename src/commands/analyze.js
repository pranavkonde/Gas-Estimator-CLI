const { Command } = require('commander');
const path = require('path');

const analyzeCommand = new Command('analyze')
  .description('Comprehensive analysis of contract gas usage patterns and recommendations')
  .option('-c, --contract <path>', 'Path to Solidity contract file')
  .option('-a, --address <address>', 'Contract address (for deployed contracts)')
  .option('-d, --depth <level>', 'Analysis depth (basic, detailed, comprehensive)', 'detailed')
  .option('-o, --output <format>', 'Output format (json, table, detailed)', 'detailed')
  .action(async (options) => {
    try {
      console.log(`\n🔍 Performing comprehensive contract analysis...`);

      if (options.contract) {
        const contractPath = path.resolve(options.contract);
        console.log(`📄 Analyzing contract: ${contractPath}`);

        const results = await performComprehensiveAnalysis(contractPath, options.depth);

        if (options.output === 'json') {
          console.log('\n📊 Comprehensive Analysis Results (JSON):');
          console.log(JSON.stringify(results, null, 2));
        } else {
          displayAnalysisResults(results, options.depth, options.output);
        }

        if (options.output === 'json') {
          const fs = require('fs').promises;
          const outputFile = `analysis-results-${Date.now()}.json`;
          await fs.writeFile(outputFile, JSON.stringify(results, null, 2), 'utf8');
          console.log(`\n💾 Results saved to ${outputFile}`);
        }

      } else if (options.address) {
        console.log(`📍 Analyzing deployed contract: ${options.address}`);
        console.log('⚠️  Deployed contract analysis requires ABI - feature coming soon');

      } else {
        console.log('❌ Contract path is required for analysis');
        console.log('\n💡 Usage Examples:');
        console.log('  rsk-gas analyze --contract ./contracts/MyContract.sol');
        console.log('  rsk-gas analyze --contract ./contracts/MyContract.sol --depth comprehensive');
        console.log('  rsk-gas analyze --contract ./contracts/MyContract.sol --output json');
      }

    } catch (error) {
      console.error('❌ Analysis failed:', error.message);
      process.exit(1);
    }
  });

async function performComprehensiveAnalysis(contractPath, depth) {
  const results = {
    contractPath,
    depth,
    timestamp: new Date().toISOString(),
    gasEstimation: null,
    optimizationAnalysis: null,
    simulationResults: null,
    recommendations: null,
    summary: {
      totalGasSavings: 0,
      criticalIssues: 0,
      optimizationOpportunities: 0,
      riskLevel: 'low'
    }
  };

  console.log('🔄 Performing gas estimation analysis...');
  const GasEstimator = require('../lib/gas-estimator');
  const gasEstimator = new GasEstimator('testnet');
  
  const deploymentEstimate = await gasEstimator.estimateDeployment(contractPath);
  results.gasEstimation = {
    deployment: deploymentEstimate,
    functions: []
  };

  const ContractAnalyzer = require('../lib/contract-analyzer');
  const contractAnalyzer = new ContractAnalyzer();
  const contractInfo = await contractAnalyzer.compileContract(contractPath);
  const contractName = Object.keys(contractInfo.contracts)[0];
  const abi = contractInfo.contracts[contractName].abi;

  const functions = abi.filter(item => item.type === 'function' && item.name);
  for (const func of functions.slice(0, 5)) {
    try {
      const functionEstimate = await gasEstimator.estimateFunctionCall(
        contractPath, 
        func.name, 
        generateSampleArgs(func.inputs)
      );
      results.gasEstimation.functions.push(functionEstimate);
    } catch (error) {
      console.log(`⚠️  Could not estimate function ${func.name}: ${error.message}`);
    }
  }

  console.log('🔄 Performing optimization analysis...');
  const BatchingAnalyzer = require('../lib/batching-analyzer');
  const CodeOptimizer = require('../lib/code-optimizer');
  const CompilerOptimizer = require('../lib/compiler-optimizer');
  
  const batchingAnalyzer = new BatchingAnalyzer();
  const codeOptimizer = new CodeOptimizer();
  const compilerOptimizer = new CompilerOptimizer();

  results.optimizationAnalysis = {
    batching: batchingAnalyzer.analyzeBatchingOpportunities(abi, contractName),
    code: await codeOptimizer.analyzeContract(contractPath),
    compiler: await compilerOptimizer.analyzeContract(contractPath)
  };

  if (depth === 'comprehensive') {
    console.log('🔄 Running simulation analysis...');
    const MockSimulationEngine = require('../lib/mock-simulation-engine');
    const simulationEngine = new MockSimulationEngine();
    
    try {
      const deploymentResult = await simulationEngine.deployContract(contractPath);
      results.simulationResults = {
        deployment: deploymentResult,
        functionTests: []
      };

      for (const func of functions.slice(0, 3)) {
        try {
          const testResult = await simulationEngine.executeFunction(
            contractName,
            func.name,
            generateSampleArgs(func.inputs)
          );
          results.simulationResults.functionTests.push({
            functionName: func.name,
            result: testResult
          });
        } catch (error) {
          console.log(`⚠️  Could not test function ${func.name}: ${error.message}`);
        }
      }
    } catch (error) {
      console.log(`⚠️  Simulation failed: ${error.message}`);
    }
  }

  results.recommendations = generateComprehensiveRecommendations(results);

  calculateAnalysisSummary(results);

  return results;
}


function generateSampleArgs(inputs) {
  return inputs.map(input => {
    switch (input.type) {
      case 'uint256':
      case 'uint128':
      case 'uint64':
      case 'uint32':
      case 'uint8':
        return 100;
      case 'int256':
      case 'int128':
      case 'int64':
      case 'int32':
      case 'int8':
        return 50;
      case 'bool':
        return true;
      case 'address':
        return '0x1234567890123456789012345678901234567890';
      case 'string':
        return 'test';
      case 'bytes32':
        return '0x1234567890123456789012345678901234567890123456789012345678901234';
      default:
        if (input.type.includes('[]')) {
          return [1, 2, 3];
        }
        return null;
    }
  }).filter(arg => arg !== null);
}

function generateComprehensiveRecommendations(results) {
  const recommendations = {
    critical: [],
    high: [],
    medium: [],
    low: [],
    educational: []
  };

  if (results.gasEstimation) {
    const deploymentGas = results.gasEstimation.deployment.deploymentGas.estimated;
    if (deploymentGas > BigInt(1000000)) {
      recommendations.critical.push({
        category: 'Deployment Cost',
        issue: 'High deployment gas cost',
        description: `Deployment costs ${deploymentGas.toLocaleString()} gas, which is very high`,
        impact: 'High deployment costs may prevent contract deployment',
        solution: 'Consider splitting contract into smaller contracts or using libraries'
      });
    }

    results.gasEstimation.functions.forEach(func => {
      const gasCost = func.functionGas.estimated;
      if (gasCost > BigInt(100000)) {
        recommendations.high.push({
          category: 'Function Cost',
          issue: `High gas cost for ${func.functionName}`,
          description: `Function ${func.functionName} costs ${gasCost.toLocaleString()} gas`,
          impact: 'High function costs may make contract unusable',
          solution: 'Optimize function logic, reduce storage operations, or split into smaller functions'
        });
      }
    });
  }

  if (results.optimizationAnalysis) {
    const batching = results.optimizationAnalysis.batching;
    if (batching.potentialGasSavings.totalSavings > 50000) {
      recommendations.high.push({
        category: 'Batching',
        issue: 'Significant batching opportunities',
        description: `Batching could save ${batching.potentialGasSavings.totalSavings.toLocaleString()} gas`,
        impact: 'Substantial gas savings possible',
        solution: 'Implement batch functions to combine multiple operations'
      });
    }

    const code = results.optimizationAnalysis.code;
    if (code.totalOptimizations > 5) {
      recommendations.medium.push({
        category: 'Code Optimization',
        issue: 'Multiple code optimization opportunities',
        description: `${code.totalOptimizations} optimization opportunities identified`,
        impact: 'Moderate gas savings possible',
        solution: 'Implement suggested code optimizations'
      });
    }

    const compiler = results.optimizationAnalysis.compiler;
    if (!compiler.currentSettings.optimizer.enabled) {
      recommendations.medium.push({
        category: 'Compiler',
        issue: 'Optimizer not enabled',
        description: 'Solidity optimizer is disabled',
        impact: 'Missing gas optimizations from compiler',
        solution: 'Enable Solidity optimizer in compiler settings'
      });
    }
  }


  recommendations.educational.push({
    category: 'Best Practices',
    title: 'Gas Optimization Best Practices',
    content: [
      'Use appropriate data types (uint8 vs uint256)',
      'Minimize storage operations (SSTORE is expensive)',
      'Use events instead of storage for non-critical data',
      'Implement efficient data structures',
      'Consider using libraries for common operations',
      'Test gas usage on testnet before mainnet deployment'
    ]
  });

  return recommendations;
}


function calculateAnalysisSummary(results) {
  let totalGasSavings = 0;
  let criticalIssues = 0;
  let optimizationOpportunities = 0;


  if (results.optimizationAnalysis) {
    if (results.optimizationAnalysis.batching) {
      totalGasSavings += results.optimizationAnalysis.batching.potentialGasSavings.totalSavings;
    }
    if (results.optimizationAnalysis.code) {
      totalGasSavings += results.optimizationAnalysis.code.potentialSavings.totalSavings;
    }
    if (results.optimizationAnalysis.compiler) {
      totalGasSavings += results.optimizationAnalysis.compiler.potentialSavings.totalSavings;
    }
  }


  if (results.recommendations) {
    criticalIssues = results.recommendations.critical.length;
    optimizationOpportunities = 
      results.recommendations.high.length + 
      results.recommendations.medium.length + 
      results.recommendations.low.length;
  }


  let riskLevel = 'low';
  if (criticalIssues > 0) {
    riskLevel = 'critical';
  } else if (results.recommendations && results.recommendations.high.length > 2) {
    riskLevel = 'high';
  } else if (results.recommendations && results.recommendations.high.length > 0) {
    riskLevel = 'medium';
  }

  results.summary = {
    totalGasSavings,
    criticalIssues,
    optimizationOpportunities,
    riskLevel
  };
}


function displayAnalysisResults(results, depth, outputFormat) {
  console.log('\n📊 Comprehensive Analysis Summary:');
  console.log(`  Contract: ${path.basename(results.contractPath)}`);
  console.log(`  Analysis Depth: ${depth}`);
  console.log(`  Risk Level: ${getRiskLevelEmoji(results.summary.riskLevel)} ${results.summary.riskLevel.toUpperCase()}`);
  console.log(`  Total Gas Savings Potential: ${results.summary.totalGasSavings.toLocaleString()} gas`);
  console.log(`  Critical Issues: ${results.summary.criticalIssues}`);
  console.log(`  Optimization Opportunities: ${results.summary.optimizationOpportunities}`);

  if (results.gasEstimation) {
    console.log('\n⛽ Gas Estimation Analysis:');
    console.log(`  Deployment Cost: ${results.gasEstimation.deployment.deploymentGas.estimated.toLocaleString()} gas`);
    console.log(`  Contract Size: ${results.gasEstimation.deployment.contractSize} bytes`);
    console.log(`  Functions Analyzed: ${results.gasEstimation.functions.length}`);
    
    if (results.gasEstimation.functions.length > 0) {
      console.log('\n  📋 Function Gas Costs:');
      results.gasEstimation.functions.forEach(func => {
        console.log(`    ${func.functionName}: ${func.functionGas.estimated.toLocaleString()} gas`);
      });
    }
  }

  if (results.optimizationAnalysis) {
    console.log('\n🔧 Optimization Analysis:');
    
    const batching = results.optimizationAnalysis.batching;
    console.log(`  Batching Opportunities: ${batching.batchingOpportunities.length}`);
    console.log(`  Batching Savings: ${batching.potentialGasSavings.totalSavings.toLocaleString()} gas`);
    
    const code = results.optimizationAnalysis.code;
    console.log(`  Code Optimizations: ${code.totalOptimizations}`);
    console.log(`  Code Savings: ${code.potentialSavings.totalSavings.toLocaleString()} gas`);
    
    const compiler = results.optimizationAnalysis.compiler;
    console.log(`  Compiler Recommendations: ${compiler.optimizationRecommendations.length}`);
    console.log(`  Compiler Savings: ${compiler.potentialSavings.totalSavings.toLocaleString()} gas`);
  }
  
  if (results.simulationResults) {
    console.log('\n🎯 Simulation Results:');
    console.log(`  Deployment Gas: ${results.simulationResults.deployment.gasUsed.toLocaleString()} gas`);
    console.log(`  Deployment Time: ${results.simulationResults.deployment.deploymentTime}ms`);
    console.log(`  Functions Tested: ${results.simulationResults.functionTests.length}`);
  }

  if (results.recommendations) {
    console.log('\n💡 Recommendations:');
    
    if (results.recommendations.critical.length > 0) {
      console.log('\n  🚨 Critical Issues:');
      results.recommendations.critical.forEach((rec, index) => {
        console.log(`    ${index + 1}. ${rec.issue}`);
        console.log(`       ${rec.description}`);
        console.log(`       Solution: ${rec.solution}`);
      });
    }

    if (results.recommendations.high.length > 0) {
      console.log('\n  🔴 High Priority:');
      results.recommendations.high.forEach((rec, index) => {
        console.log(`    ${index + 1}. ${rec.issue}`);
        console.log(`       ${rec.description}`);
        console.log(`       Solution: ${rec.solution}`);
      });
    }

    if (results.recommendations.medium.length > 0) {
      console.log('\n  🟡 Medium Priority:');
      results.recommendations.medium.forEach((rec, index) => {
        console.log(`    ${index + 1}. ${rec.issue}`);
        console.log(`       ${rec.description}`);
        console.log(`       Solution: ${rec.solution}`);
      });
    }

    if (results.recommendations.educational.length > 0) {
      console.log('\n  📚 Educational Content:');
      results.recommendations.educational.forEach((rec, index) => {
        console.log(`    ${index + 1}. ${rec.title}`);
        rec.content.forEach(item => {
          console.log(`       • ${item}`);
        });
      });
    }
  }

  console.log('\n🎯 Next Steps:');
  if (results.summary.criticalIssues > 0) {
    console.log('  1. 🚨 Address critical issues immediately');
  }
  if (results.summary.optimizationOpportunities > 0) {
    console.log('  2. 🔧 Implement high-priority optimizations');
  }
  console.log('  3. 🧪 Test optimizations on testnet');
  console.log('  4. 📊 Monitor gas usage after deployment');
  console.log('  5. 📚 Review educational content for best practices');
}

function getRiskLevelEmoji(riskLevel) {
  switch (riskLevel) {
    case 'critical': return '🚨';
    case 'high': return '🔴';
    case 'medium': return '🟡';
    case 'low': return '🟢';
    default: return '⚪';
  }
}

module.exports = analyzeCommand;
