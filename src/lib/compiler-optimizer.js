const solc = require('solc');
class CompilerOptimizer {
  constructor() {
    this.optimizationLevels = {
      NONE: 'none',
      LOW: 'low',
      MEDIUM: 'medium',
      HIGH: 'high',
      MAXIMUM: 'maximum'
    };

    this.optimizationStrategies = {
      RUNS: 'runs',
      DETAILED: 'detailed',
      YUL: 'yul',
      VIA_YUL: 'viaYul'
    };

    this.compilerVersions = {
      '0.8.0': '0.8.0',
      '0.8.1': '0.8.1',
      '0.8.2': '0.8.2',
      '0.8.3': '0.8.3',
      '0.8.4': '0.8.4',
      '0.8.5': '0.8.5',
      '0.8.6': '0.8.6',
      '0.8.7': '0.8.7',
      '0.8.8': '0.8.8',
      '0.8.9': '0.8.9',
      '0.8.10': '0.8.10',
      '0.8.11': '0.8.11',
      '0.8.12': '0.8.12',
      '0.8.13': '0.8.13',
      '0.8.14': '0.8.14',
      '0.8.15': '0.8.15',
      '0.8.16': '0.8.16',
      '0.8.17': '0.8.17',
      '0.8.18': '0.8.18',
      '0.8.19': '0.8.19',
      '0.8.20': '0.8.20',
      '0.8.21': '0.8.21',
      '0.8.22': '0.8.22',
      '0.8.23': '0.8.23',
      '0.8.24': '0.8.24',
      '0.8.25': '0.8.25',
      '0.8.26': '0.8.26',
      '0.8.27': '0.8.27',
      '0.8.28': '0.8.28',
      '0.8.29': '0.8.29',
      '0.8.30': '0.8.30'
    };
  }

  async analyzeContract(contractPath) {
    try {
      const fs = require('fs').promises;
      const sourceCode = await fs.readFile(contractPath, 'utf8');
      const contractName = require('path').basename(contractPath, '.sol');
      
      
      const contractAnalysis = this.parseContract(sourceCode);
      
      
      const currentSettings = this.extractCurrentSettings(sourceCode);
      
      
      const optimizationRecommendations = this.generateOptimizationRecommendations(
        contractAnalysis, 
        currentSettings
      );
      
      
      const potentialSavings = this.calculatePotentialSavings(optimizationRecommendations);
      
      
      const compilerConfig = this.generateCompilerConfiguration(optimizationRecommendations);
      
      return {
        contractName,
        contractPath,
        currentSettings,
        optimizationRecommendations,
        potentialSavings,
        compilerConfig,
        buildInstructions: this.generateBuildInstructions(compilerConfig),
        bestPractices: this.generateBestPractices(contractAnalysis)
      };
    } catch (error) {
      console.error('Compiler optimization analysis failed:', error.message);
      throw error;
    }
  }

  parseContract(sourceCode) {
    const lines = sourceCode.split('\n');
    const analysis = {
      pragma: null,
      imports: [],
      stateVariables: [],
      functions: [],
      structs: [],
      enums: [],
      events: [],
      modifiers: [],
      libraries: [],
      interfaces: [],
      contracts: [],
      complexity: {
        cyclomaticComplexity: 0,
        functionCount: 0,
        stateVariableCount: 0,
        lineCount: lines.length
      }
    };

    let currentFunction = null;
    let currentStruct = null;
    let currentEnum = null;
    let currentContract = null;
    let braceCount = 0;
    let inFunction = false;
    let inStruct = false;
    let inEnum = false;
    let inContract = false;

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      const lineNumber = index + 1;

      
      if (trimmedLine.startsWith('pragma solidity')) {
        analysis.pragma = trimmedLine;
      }


      if (trimmedLine.startsWith('import')) {
        analysis.imports.push({ line: trimmedLine, lineNumber });
      }

      
      if (trimmedLine.startsWith('contract ') || trimmedLine.startsWith('interface ') || trimmedLine.startsWith('library ')) {
        if (currentContract) {
          analysis.contracts.push(currentContract);
        }
        currentContract = {
          line: trimmedLine,
          lineNumber,
          type: trimmedLine.startsWith('contract ') ? 'contract' : 
                trimmedLine.startsWith('interface ') ? 'interface' : 'library',
          name: this.extractContractName(trimmedLine),
          functions: [],
          stateVariables: [],
          modifiers: [],
          events: []
        };
        inContract = true;
        braceCount = 0;
      }


      if (this.isStateVariable(trimmedLine)) {
        const stateVar = {
          line: trimmedLine,
          lineNumber,
          type: this.extractVariableType(trimmedLine),
          name: this.extractVariableName(trimmedLine),
          visibility: this.extractVisibility(trimmedLine),
          isConstant: trimmedLine.includes('constant'),
          isImmutable: trimmedLine.includes('immutable')
        };
        analysis.stateVariables.push(stateVar);
        if (currentContract) {
          currentContract.stateVariables.push(stateVar);
        }
      }

      
      if (this.isFunctionDeclaration(trimmedLine)) {
        if (currentFunction) {
          analysis.functions.push(currentFunction);
          if (currentContract) {
            currentContract.functions.push(currentFunction);
          }
        }
        currentFunction = {
          line: trimmedLine,
          lineNumber,
          name: this.extractFunctionName(trimmedLine),
          visibility: this.extractVisibility(trimmedLine),
          stateMutability: this.extractStateMutability(trimmedLine),
          parameters: this.extractFunctionParameters(trimmedLine),
          returnTypes: this.extractReturnTypes(trimmedLine),
          isView: trimmedLine.includes('view'),
          isPure: trimmedLine.includes('pure'),
          isPayable: trimmedLine.includes('payable'),
          body: [],
          complexity: 1
        };
        inFunction = true;
        braceCount = 0;
      }


      if (trimmedLine.startsWith('struct ')) {
        if (currentStruct) {
          analysis.structs.push(currentStruct);
        }
        currentStruct = {
          line: trimmedLine,
          lineNumber,
          name: this.extractStructName(trimmedLine),
          fields: []
        };
        inStruct = true;
        braceCount = 0;
      }

      if (trimmedLine.startsWith('enum ')) {
        if (currentEnum) {
          analysis.enums.push(currentEnum);
        }
        currentEnum = {
          line: trimmedLine,
          lineNumber,
          name: this.extractEnumName(trimmedLine),
          values: []
        };
        inEnum = true;
        braceCount = 0;
      }

      if (trimmedLine.startsWith('event ')) {
        const event = {
          line: trimmedLine,
          lineNumber,
          name: this.extractEventName(trimmedLine),
          parameters: this.extractEventParameters(trimmedLine)
        };
        analysis.events.push(event);
        if (currentContract) {
          currentContract.events.push(event);
        }
      }

      if (trimmedLine.startsWith('modifier ')) {
        const modifier = {
          line: trimmedLine,
          lineNumber,
          name: this.extractModifierName(trimmedLine),
          parameters: this.extractModifierParameters(trimmedLine)
        };
        analysis.modifiers.push(modifier);
        if (currentContract) {
          currentContract.modifiers.push(modifier);
        }
      }

      if (inFunction || inStruct || inEnum || inContract) {
        const openBraces = (line.match(/\{/g) || []).length;
        const closeBraces = (line.match(/\}/g) || []).length;
        braceCount += openBraces - closeBraces;

        if (inFunction && currentFunction) {
          currentFunction.body.push({ line: trimmedLine, lineNumber });
          if (trimmedLine.includes('if') || trimmedLine.includes('for') || 
              trimmedLine.includes('while') || trimmedLine.includes('case')) {
            currentFunction.complexity++;
          }
        } else if (inStruct && currentStruct) {
          currentStruct.fields.push({ line: trimmedLine, lineNumber });
        } else if (inEnum && currentEnum) {
          if (trimmedLine.includes(',')) {
            currentEnum.values.push(trimmedLine.replace(',', '').trim());
          }
        }

        if (braceCount === 0) {
          if (inFunction && currentFunction) {
            analysis.functions.push(currentFunction);
            if (currentContract) {
              currentContract.functions.push(currentFunction);
            }
            currentFunction = null;
            inFunction = false;
          } else if (inStruct && currentStruct) {
            analysis.structs.push(currentStruct);
            currentStruct = null;
            inStruct = false;
          } else if (inEnum && currentEnum) {
            analysis.enums.push(currentEnum);
            currentEnum = null;
            inEnum = false;
          } else if (inContract && currentContract) {
            analysis.contracts.push(currentContract);
            currentContract = null;
            inContract = false;
          }
        }
      }
    });

    
    analysis.complexity.functionCount = analysis.functions.length;
    analysis.complexity.stateVariableCount = analysis.stateVariables.length;
    analysis.complexity.cyclomaticComplexity = analysis.functions.reduce((sum, func) => sum + func.complexity, 0);

    return analysis;
  }


  extractCurrentSettings(sourceCode) {
    const settings = {
      pragma: null,
      optimizer: {
        enabled: false,
        runs: 200,
        details: {
          yul: false,
          yulDetails: {}
        }
      },
      evmVersion: 'default',
      viaIR: false,
      metadata: {
        bytecodeHash: 'none'
      }
    };

    const lines = sourceCode.split('\n');
    
    lines.forEach(line => {
      const trimmedLine = line.trim();
      
      if (trimmedLine.startsWith('pragma solidity')) {
        settings.pragma = trimmedLine;
      }
    });

    return settings;
  }


  generateOptimizationRecommendations(contractAnalysis, currentSettings) {
    const recommendations = [];

   
    const complexityRecommendations = this.analyzeComplexity(contractAnalysis);
    recommendations.push(...complexityRecommendations);

    
    const functionRecommendations = this.analyzeFunctionPatterns(contractAnalysis);
    recommendations.push(...functionRecommendations);

    
    const stateVariableRecommendations = this.analyzeStateVariables(contractAnalysis);
    recommendations.push(...stateVariableRecommendations);

    
    const versionRecommendations = this.analyzeCompilerVersion(currentSettings);
    recommendations.push(...versionRecommendations);

    
    const optimizerRecommendations = this.analyzeOptimizerSettings(contractAnalysis, currentSettings);
    recommendations.push(...optimizerRecommendations);

    
    const evmRecommendations = this.analyzeEVMVersion(contractAnalysis);
    recommendations.push(...evmRecommendations);

    
    const metadataRecommendations = this.analyzeMetadataSettings(contractAnalysis);
    recommendations.push(...metadataRecommendations);

    return recommendations;
  }


  analyzeComplexity(contractAnalysis) {
    const recommendations = [];


    if (contractAnalysis.complexity.cyclomaticComplexity > 50) {
      recommendations.push({
        type: 'complexity',
        priority: 'high',
        title: 'High Complexity Contract',
        description: `Contract has high cyclomatic complexity (${contractAnalysis.complexity.cyclomaticComplexity})`,
        currentValue: contractAnalysis.complexity.cyclomaticComplexity,
        recommendation: 'Consider breaking down complex functions into smaller, more manageable pieces',
        gasImpact: 'high',
        implementation: 'Refactor complex functions and use libraries for common operations'
      });
    }


    if (contractAnalysis.complexity.functionCount > 20) {
      recommendations.push({
        type: 'complexity',
        priority: 'medium',
        title: 'Large Function Count',
        description: `Contract has many functions (${contractAnalysis.complexity.functionCount})`,
        currentValue: contractAnalysis.complexity.functionCount,
        recommendation: 'Consider using libraries or splitting into multiple contracts',
        gasImpact: 'medium',
        implementation: 'Move utility functions to libraries and use inheritance'
      });
    }


    if (contractAnalysis.complexity.stateVariableCount > 15) {
      recommendations.push({
        type: 'complexity',
        priority: 'medium',
        title: 'Many State Variables',
        description: `Contract has many state variables (${contractAnalysis.complexity.stateVariableCount})`,
        currentValue: contractAnalysis.complexity.stateVariableCount,
        recommendation: 'Consider using structs to group related variables',
        gasImpact: 'medium',
        implementation: 'Group related state variables into structs for better organization'
      });
    }

    return recommendations;
  }

  analyzeFunctionPatterns(contractAnalysis) {
    const recommendations = [];

    
    const publicFunctions = contractAnalysis.functions.filter(f => f.visibility === 'public');
    const externalFunctions = contractAnalysis.functions.filter(f => f.visibility === 'external');
    
    if (publicFunctions.length > externalFunctions.length) {
      recommendations.push({
        type: 'function_visibility',
        priority: 'medium',
        title: 'Function Visibility Optimization',
        description: 'Many functions are public instead of external',
        currentValue: publicFunctions.length,
        recommendation: 'Use external functions for functions that are only called externally',
        gasImpact: 'low',
        implementation: 'Change public functions to external where appropriate'
      });
    }


    const complexFunctions = contractAnalysis.functions.filter(f => f.complexity > 10);
    if (complexFunctions.length > 0) {
      recommendations.push({
        type: 'function_complexity',
        priority: 'high',
        title: 'Complex Functions',
        description: `${complexFunctions.length} functions have high complexity`,
        currentValue: complexFunctions.length,
        recommendation: 'Break down complex functions into smaller, more manageable pieces',
        gasImpact: 'high',
        implementation: 'Refactor complex functions and use internal helper functions'
      });
    }


    const viewFunctions = contractAnalysis.functions.filter(f => f.isView);
    const pureFunctions = contractAnalysis.functions.filter(f => f.isPure);
    
    if (viewFunctions.length > 0 || pureFunctions.length > 0) {
      recommendations.push({
        type: 'function_state_mutability',
        priority: 'low',
        title: 'State Mutability Optimization',
        description: 'Functions are properly marked as view/pure',
        currentValue: viewFunctions.length + pureFunctions.length,
        recommendation: 'Good use of view/pure functions for gas efficiency',
        gasImpact: 'positive',
        implementation: 'Continue using view/pure functions where appropriate'
      });
    }

    return recommendations;
  }

  analyzeStateVariables(contractAnalysis) {
    const recommendations = [];

   
    const constantVariables = contractAnalysis.stateVariables.filter(v => v.isConstant);
    if (constantVariables.length > 0) {
      recommendations.push({
        type: 'state_variables',
        priority: 'low',
        title: 'Constant Variables',
        description: `${constantVariables.length} variables are marked as constant`,
        currentValue: constantVariables.length,
        recommendation: 'Good use of constant variables for gas efficiency',
        gasImpact: 'positive',
        implementation: 'Continue using constant variables where appropriate'
      });
    }


    const immutableVariables = contractAnalysis.stateVariables.filter(v => v.isImmutable);
    if (immutableVariables.length > 0) {
      recommendations.push({
        type: 'state_variables',
        priority: 'low',
        title: 'Immutable Variables',
        description: `${immutableVariables.length} variables are marked as immutable`,
        currentValue: immutableVariables.length,
        recommendation: 'Good use of immutable variables for gas efficiency',
        gasImpact: 'positive',
        implementation: 'Continue using immutable variables where appropriate'
      });
    }


    const largeTypeVariables = contractAnalysis.stateVariables.filter(v => 
      v.type.includes('uint256') || v.type.includes('int256')
    );
    
    if (largeTypeVariables.length > 0) {
      recommendations.push({
        type: 'state_variables',
        priority: 'medium',
        title: 'Variable Type Optimization',
        description: `${largeTypeVariables.length} variables use large types`,
        currentValue: largeTypeVariables.length,
        recommendation: 'Consider using smaller types where possible',
        gasImpact: 'medium',
        implementation: 'Use uint128, uint64, etc. where the full range is not needed'
      });
    }

    return recommendations;
  }


  analyzeCompilerVersion(currentSettings) {
    const recommendations = [];

    if (currentSettings.pragma) {
      const versionMatch = currentSettings.pragma.match(/solidity\s+([^;]+)/);
      if (versionMatch) {
        const version = versionMatch[1];
        
       
        const latestVersion = '0.8.30';
        if (version !== latestVersion) {
          recommendations.push({
            type: 'compiler_version',
            priority: 'medium',
            title: 'Compiler Version Update',
            description: `Using Solidity version ${version}`,
            currentValue: version,
            recommendation: `Consider updating to Solidity ${latestVersion} for latest optimizations`,
            gasImpact: 'medium',
            implementation: `Update pragma to: pragma solidity ^${latestVersion};`
          });
        }
      }
    }

    return recommendations;
  }

  analyzeOptimizerSettings(contractAnalysis, currentSettings) {
    const recommendations = [];

    
    if (!currentSettings.optimizer.enabled) {
      recommendations.push({
        type: 'optimizer',
        priority: 'high',
        title: 'Enable Solidity Optimizer',
        description: 'Solidity optimizer is not enabled',
        currentValue: false,
        recommendation: 'Enable the Solidity optimizer for gas efficiency',
        gasImpact: 'high',
        implementation: 'Set optimizer.enabled to true in compiler settings'
      });
    }


    if (currentSettings.optimizer.enabled) {
      const currentRuns = currentSettings.optimizer.runs;
      const recommendedRuns = this.calculateOptimalRuns(contractAnalysis);
      
      if (currentRuns !== recommendedRuns) {
        recommendations.push({
          type: 'optimizer_runs',
          priority: 'medium',
          title: 'Optimizer Runs Optimization',
          description: `Current optimizer runs: ${currentRuns}`,
          currentValue: currentRuns,
          recommendation: `Set optimizer runs to ${recommendedRuns} for optimal gas efficiency`,
          gasImpact: 'medium',
          implementation: `Set optimizer.runs to ${recommendedRuns}`
        });
      }
    }


    if (currentSettings.optimizer.enabled && !currentSettings.optimizer.details.yul) {
      recommendations.push({
        type: 'yul_optimizer',
        priority: 'medium',
        title: 'Enable Yul Optimizer',
        description: 'Yul optimizer is not enabled',
        currentValue: false,
        recommendation: 'Enable Yul optimizer for additional gas savings',
        gasImpact: 'medium',
        implementation: 'Set optimizer.details.yul to true'
      });
    }

    return recommendations;
  }


  analyzeEVMVersion(contractAnalysis) {
    const recommendations = [];

    
    recommendations.push({
      type: 'evm_version',
      priority: 'medium',
      title: 'EVM Version Optimization',
      description: 'Consider using latest EVM version',
      currentValue: 'default',
      recommendation: 'Use latest EVM version for gas optimizations',
      gasImpact: 'medium',
      implementation: 'Set evmVersion to "london" or "berlin" for gas optimizations'
    });

    return recommendations;
  }


  analyzeMetadataSettings(contractAnalysis) {
    const recommendations = [];


    recommendations.push({
      type: 'metadata',
      priority: 'low',
      title: 'Metadata Optimization',
      description: 'Optimize metadata settings for gas efficiency',
      currentValue: 'none',
      recommendation: 'Use appropriate metadata settings for gas optimization',
      gasImpact: 'low',
      implementation: 'Set metadata.bytecodeHash to "none" for gas savings'
    });

    return recommendations;
  }


  calculateOptimalRuns(contractAnalysis) {
    const functionCount = contractAnalysis.complexity.functionCount;
    const stateVariableCount = contractAnalysis.complexity.stateVariableCount;
    const complexity = contractAnalysis.complexity.cyclomaticComplexity;

    if (functionCount > 20 || complexity > 50) {
      return 1000;
    } else if (functionCount > 10 || stateVariableCount > 10) {
      return 500;
    } else {
      return 200;
    }
  }

  calculatePotentialSavings(recommendations) {
    let totalSavings = 0;
    let highPrioritySavings = 0;
    let mediumPrioritySavings = 0;
    let lowPrioritySavings = 0;

    recommendations.forEach(rec => {
      let savings = 0;
      
      switch (rec.type) {
        case 'optimizer':
          savings = 15000;
          break;
        case 'optimizer_runs':
          savings = 5000;
          break;
        case 'yul_optimizer':
          savings = 3000;
          break;
        case 'evm_version':
          savings = 2000;
          break;
        case 'complexity':
          savings = 10000;
          break;
        case 'function_visibility':
          savings = 1000;
          break;
        case 'state_variables':
          savings = 2000;
          break;
        case 'compiler_version':
          savings = 3000;
          break;
        case 'metadata':
          savings = 500;
          break;
      }

      totalSavings += savings;

      switch (rec.priority) {
        case 'high':
          highPrioritySavings += savings;
          break;
        case 'medium':
          mediumPrioritySavings += savings;
          break;
        case 'low':
          lowPrioritySavings += savings;
          break;
      }
    });

    return {
      totalSavings,
      highPrioritySavings,
      mediumPrioritySavings,
      lowPrioritySavings,
      recommendationsCount: recommendations.length
    };
  }


  generateCompilerConfiguration(recommendations) {
    const config = {
      version: '0.8.30',
      settings: {
        optimizer: {
          enabled: true,
          runs: 200,
          details: {
            yul: true,
            yulDetails: {
              optimizerSteps: 'u'
            }
          }
        },
        evmVersion: 'london',
        metadata: {
          bytecodeHash: 'none'
        },
        outputSelection: {
          '*': {
            '*': ['abi', 'evm.bytecode.object', 'evm.gasEstimates']
          }
        }
      }
    };


    recommendations.forEach(rec => {
      switch (rec.type) {
        case 'optimizer_runs':
          config.settings.optimizer.runs = rec.recommendation.match(/\d+/)[0];
          break;
        case 'evm_version':
          config.settings.evmVersion = 'london';
          break;
        case 'yul_optimizer':
          config.settings.optimizer.details.yul = true;
          break;
        case 'metadata':
          config.settings.metadata.bytecodeHash = 'none';
          break;
      }
    });

    return config;
  }

  generateBuildInstructions(compilerConfig) {
    return [
      {
        tool: 'Hardhat',
        config: `module.exports = {
  solidity: {
    version: "${compilerConfig.version}",
    settings: {
      optimizer: {
        enabled: ${compilerConfig.settings.optimizer.enabled},
        runs: ${compilerConfig.settings.optimizer.runs}
      },
      evmVersion: "${compilerConfig.settings.evmVersion}"
    }
  }
};`
      },
      {
        tool: 'Truffle',
        config: `module.exports = {
  compilers: {
    solc: {
      version: "${compilerConfig.version}",
      settings: {
        optimizer: {
          enabled: ${compilerConfig.settings.optimizer.enabled},
          runs: ${compilerConfig.settings.optimizer.runs}
        },
        evmVersion: "${compilerConfig.settings.evmVersion}"
      }
    }
  }
};`
      },
      {
        tool: 'Foundry',
        config: `[profile.default]
solc = "${compilerConfig.version}"
optimizer = true
optimizer_runs = ${compilerConfig.settings.optimizer.runs}
evm_version = "${compilerConfig.settings.evmVersion}"`
      }
    ];
  }


  generateBestPractices(contractAnalysis) {
    return [
      {
        category: 'Compiler Settings',
        practices: [
          'Always enable the Solidity optimizer',
          'Use appropriate optimizer runs based on contract complexity',
          'Enable Yul optimizer for additional gas savings',
          'Use latest EVM version for gas optimizations',
          'Set metadata.bytecodeHash to "none" for gas savings'
        ]
      },
      {
        category: 'Code Structure',
        practices: [
          'Keep functions small and focused',
          'Use libraries for common operations',
          'Minimize state variable count',
          'Use appropriate data types',
          'Implement proper access control'
        ]
      },
      {
        category: 'Gas Optimization',
        practices: [
          'Use view/pure functions where possible',
          'Cache storage variables in memory',
          'Pack structs efficiently',
          'Use events instead of storage for non-critical data',
          'Implement efficient data structures'
        ]
      },
      {
        category: 'Testing',
        practices: [
          'Test with different optimizer settings',
          'Measure gas usage before and after optimizations',
          'Use gas estimation tools',
          'Test on testnet before mainnet deployment',
          'Monitor gas usage in production'
        ]
      }
    ];
  }


  isStateVariable(line) {
    return line.includes('uint') || line.includes('int') || line.includes('bool') || 
           line.includes('address') || line.includes('string') || line.includes('bytes') ||
           line.includes('mapping') || line.includes('struct') || line.includes('enum');
  }

  isFunctionDeclaration(line) {
    return line.includes('function ') && line.includes('(');
  }

  extractContractName(line) {
    const match = line.match(/(?:contract|interface|library)\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractVariableType(line) {
    const match = line.match(/(\w+(?:\[\])?)\s+\w+/);
    return match ? match[1] : 'unknown';
  }

  extractVariableName(line) {
    const match = line.match(/\w+\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractVisibility(line) {
    if (line.includes('public')) return 'public';
    if (line.includes('private')) return 'private';
    if (line.includes('internal')) return 'internal';
    if (line.includes('external')) return 'external';
    return 'default';
  }

  extractFunctionName(line) {
    const match = line.match(/function\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractStateMutability(line) {
    if (line.includes('pure')) return 'pure';
    if (line.includes('view')) return 'view';
    if (line.includes('payable')) return 'payable';
    return 'nonpayable';
  }

  extractFunctionParameters(line) {
    const match = line.match(/\(([^)]*)\)/);
    return match ? match[1].split(',').map(p => p.trim()) : [];
  }

  extractReturnTypes(line) {
    const match = line.match(/returns\s*\(([^)]*)\)/);
    return match ? match[1].split(',').map(r => r.trim()) : [];
  }

  extractStructName(line) {
    const match = line.match(/struct\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractEnumName(line) {
    const match = line.match(/enum\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractEventName(line) {
    const match = line.match(/event\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractEventParameters(line) {
    const match = line.match(/\(([^)]*)\)/);
    return match ? match[1].split(',').map(p => p.trim()) : [];
  }

  extractModifierName(line) {
    const match = line.match(/modifier\s+(\w+)/);
    return match ? match[1] : 'unknown';
  }

  extractModifierParameters(line) {
    const match = line.match(/\(([^)]*)\)/);
    return match ? match[1].split(',').map(p => p.trim()) : [];
  }
}

module.exports = CompilerOptimizer;
