const { ethers } = require('ethers');
class BatchingAnalyzer {
  constructor() {
    this.batchingStrategies = {
      MULTI_CALL: 'multi_call',
      BATCH_WRITE: 'batch_write',
      BATCH_READ: 'batch_read',
      STATE_UPDATE: 'state_update',
      EVENT_BATCHING: 'event_batching'
    };
  }

  analyzeBatchingOpportunities(abi, contractName) {
    if (!abi || !Array.isArray(abi)) {
      throw new Error('Invalid ABI provided to batching analyzer');
    }
    
    const functions = abi.filter(item => item.type === 'function');
    const batchingOpportunities = [];

    const functionGroups = this.groupFunctionsByPurpose(functions);

    for (const [groupType, groupFunctions] of Object.entries(functionGroups)) {
      const opportunities = this.analyzeGroupForBatching(groupType, groupFunctions);
      batchingOpportunities.push(...opportunities);
    }

    const gasSavings = this.calculateGasSavings(batchingOpportunities);

    return {
      contractName,
      totalFunctions: functions.length,
      batchingOpportunities,
      potentialGasSavings: gasSavings,
      recommendations: this.generateBatchingRecommendations(batchingOpportunities, gasSavings)
    };
  }

  groupFunctionsByPurpose(functions) {
    const groups = {
      stateWriters: [],
      stateReaders: [],
      batchOperations: [],
      events: [],
      utilities: []
    };

    functions.forEach(func => {
      if (this.isStateWriter(func)) {
        groups.stateWriters.push(func);
      } else if (this.isStateReader(func)) {
        groups.stateReaders.push(func);
      } else if (this.isBatchOperation(func)) {
        groups.batchOperations.push(func);
      } else if (this.isEventFunction(func)) {
        groups.events.push(func);
      } else {
        groups.utilities.push(func);
      }
    });

    return groups;
  }

  isStateWriter(func) {
    return func.stateMutability === 'nonpayable' || 
           func.stateMutability === 'payable' ||
           (func.outputs && func.outputs.length === 0 && !func.constant) ||
           false;
  }

  isStateReader(func) {
    return func.stateMutability === 'view' || 
           func.stateMutability === 'pure' ||
           func.constant === true;
  }

  isBatchOperation(func) {
    const batchKeywords = ['batch', 'multi', 'bulk', 'array', 'list'];
    const funcName = func.name.toLowerCase();
    return batchKeywords.some(keyword => funcName.includes(keyword));
  }

  isEventFunction(func) {
    const eventKeywords = ['event', 'emit', 'log'];
    const funcName = func.name.toLowerCase();
    return eventKeywords.some(keyword => funcName.includes(keyword));
  }

  analyzeGroupForBatching(groupType, functions) {
    const opportunities = [];

    switch (groupType) {
      case 'stateWriters':
        opportunities.push(...this.analyzeStateWriterBatching(functions));
        break;
      case 'stateReaders':
        opportunities.push(...this.analyzeStateReaderBatching(functions));
        break;
      case 'batchOperations':
        opportunities.push(...this.analyzeExistingBatchOperations(functions));
        break;
      case 'events':
        opportunities.push(...this.analyzeEventBatching(functions));
        break;
    }

    return opportunities;
  }

  analyzeStateWriterBatching(functions) {
    const opportunities = [];

    if (functions.length >= 2) {
      const similarFunctions = this.findSimilarFunctions(functions);
      
      similarFunctions.forEach(group => {
        if (group.length >= 2) {
          opportunities.push({
            type: this.batchingStrategies.BATCH_WRITE,
            strategy: 'Batch similar state updates',
            functions: group.map(f => f.name),
            description: `Combine ${group.length} similar state update functions into a single batch function`,
            estimatedGasSavings: this.estimateBatchWriteSavings(group),
            implementation: this.generateBatchWriteImplementation(group),
            priority: 'high'
          });
        }
      });

      const sequentialOps = this.findSequentialOperations(functions);
      sequentialOps.forEach(sequence => {
        opportunities.push({
          type: this.batchingStrategies.MULTI_CALL,
          strategy: 'Multi-call pattern',
          functions: sequence.map(f => f.name),
          description: `Execute ${sequence.length} operations in a single transaction`,
          estimatedGasSavings: this.estimateMultiCallSavings(sequence),
          implementation: this.generateMultiCallImplementation(sequence),
          priority: 'medium'
        });
      });
    }

    return opportunities;
  }

  analyzeStateReaderBatching(functions) {
    const opportunities = [];

    if (functions.length >= 2) {
      opportunities.push({
        type: this.batchingStrategies.BATCH_READ,
        strategy: 'Batch read operations',
        functions: functions.map(f => f.name),
        description: `Combine ${functions.length} read operations into a single call`,
        estimatedGasSavings: this.estimateBatchReadSavings(functions),
        implementation: this.generateBatchReadImplementation(functions),
        priority: 'low'
      });
    }

    return opportunities;
  }

  analyzeExistingBatchOperations(functions) {
    const opportunities = [];

    functions.forEach(func => {
      opportunities.push({
        type: this.batchingStrategies.STATE_UPDATE,
        strategy: 'Optimize existing batch function',
        functions: [func.name],
        description: `Review and optimize the existing batch function: ${func.name}`,
        estimatedGasSavings: this.estimateBatchOptimizationSavings(func),
        implementation: this.generateBatchOptimizationSuggestions(func),
        priority: 'medium'
      });
    });

    return opportunities;
  }

  analyzeEventBatching(functions) {
    const opportunities = [];

    if (functions.length >= 2) {
      opportunities.push({
        type: this.batchingStrategies.EVENT_BATCHING,
        strategy: 'Batch event emissions',
        functions: functions.map(f => f.name),
        description: `Combine ${functions.length} event emissions into a single transaction`,
        estimatedGasSavings: this.estimateEventBatchingSavings(functions),
        implementation: this.generateEventBatchingImplementation(functions),
        priority: 'low'
      });
    }

    return opportunities;
  }

  findSimilarFunctions(functions) {
    const groups = [];
    const processed = new Set();

    functions.forEach((func, index) => {
      if (processed.has(index)) return;

      const similarGroup = [func];
      processed.add(index);

      for (let i = index + 1; i < functions.length; i++) {
        if (processed.has(i)) continue;

        if (this.areFunctionsSimilar(func, functions[i])) {
          similarGroup.push(functions[i]);
          processed.add(i);
        }
      }

      if (similarGroup.length > 1) {
        groups.push(similarGroup);
      }
    });

    return groups;
  }

  areFunctionsSimilar(func1, func2) {
    if (func1.inputs.length !== func2.inputs.length) return false;
    if (func1.outputs.length !== func2.outputs.length) return false;

    for (let i = 0; i < func1.inputs.length; i++) {
      if (func1.inputs[i].type !== func2.inputs[i].type) return false;
    }

    const name1 = func1.name.toLowerCase();
    const name2 = func2.name.toLowerCase();
    
    const commonPrefix = this.getCommonPrefix(name1, name2);
    const commonSuffix = this.getCommonSuffix(name1, name2);
    
    return commonPrefix.length > 3 || commonSuffix.length > 3;
  }

  getCommonPrefix(str1, str2) {
    let prefix = '';
    const minLength = Math.min(str1.length, str2.length);
    
    for (let i = 0; i < minLength; i++) {
      if (str1[i] === str2[i]) {
        prefix += str1[i];
      } else {
        break;
      }
    }
    
    return prefix;
  }

  getCommonSuffix(str1, str2) {
    let suffix = '';
    const minLength = Math.min(str1.length, str2.length);
    
    for (let i = 1; i <= minLength; i++) {
      if (str1[str1.length - i] === str2[str2.length - i]) {
        suffix = str1[str1.length - i] + suffix;
      } else {
        break;
      }
    }
    
    return suffix;
  }

  findSequentialOperations(functions) {
    const sequences = [];
    
    const potentialSequences = this.identifyPotentialSequences(functions);
    
    potentialSequences.forEach(sequence => {
      if (sequence.length >= 2) {
        sequences.push(sequence);
      }
    });

    return sequences;
  }

  identifyPotentialSequences(functions) {
    const sequences = [];
    
    const patterns = [
      ['create', 'add', 'register'],
      ['update', 'modify', 'change'],
      ['delete', 'remove', 'destroy'],
      ['approve', 'confirm', 'validate'],
      ['transfer', 'send', 'move']
    ];

    patterns.forEach(pattern => {
      const matchingFunctions = functions.filter(func => 
        pattern.some(keyword => func.name.toLowerCase().includes(keyword))
      );
      
      if (matchingFunctions.length >= 2) {
        sequences.push(matchingFunctions);
      }
    });

    return sequences;
  }

  estimateBatchWriteSavings(functions) {
    const baseGasPerFunction = 21000;
    const functionExecutionGas = 30000;
    const batchOverhead = 10000;

    const individualCost = functions.length * (baseGasPerFunction + functionExecutionGas);
    const batchCost = baseGasPerFunction + (functions.length * functionExecutionGas) + batchOverhead;
    
    const savings = individualCost - batchCost;
    const savingsPercentage = (savings / individualCost) * 100;

    return {
      individualCost,
      batchCost,
      savings,
      savingsPercentage: Math.round(savingsPercentage * 100) / 100
    };
  }


  estimateMultiCallSavings(functions) {
    const baseGasPerFunction = 21000;
    const functionExecutionGas = 25000;
    const multiCallOverhead = 15000;

    const individualCost = functions.length * (baseGasPerFunction + functionExecutionGas);
    const multiCallCost = baseGasPerFunction + (functions.length * functionExecutionGas) + multiCallOverhead;
    
    const savings = individualCost - multiCallCost;
    const savingsPercentage = (savings / individualCost) * 100;

    return {
      individualCost,
      multiCallCost,
      savings,
      savingsPercentage: Math.round(savingsPercentage * 100) / 100
    };
  }

  estimateBatchReadSavings(functions) {
    const baseGasPerFunction = 21000;
    const functionExecutionGas = 15000;
    const batchOverhead = 5000;

    const individualCost = functions.length * (baseGasPerFunction + functionExecutionGas);
    const batchCost = baseGasPerFunction + (functions.length * functionExecutionGas) + batchOverhead;
    
    const savings = individualCost - batchCost;
    const savingsPercentage = (savings / individualCost) * 100;

    return {
      individualCost,
      batchCost,
      savings,
      savingsPercentage: Math.round(savingsPercentage * 100) / 100
    };
  }

  estimateBatchOptimizationSavings(func) {
    const estimatedCurrentGas = 100000;
    const estimatedOptimizedGas = 75000;
    const savings = estimatedCurrentGas - estimatedOptimizedGas;
    const savingsPercentage = (savings / estimatedCurrentGas) * 100;

    return {
      currentGas: estimatedCurrentGas,
      optimizedGas: estimatedOptimizedGas,
      savings,
      savingsPercentage: Math.round(savingsPercentage * 100) / 100
    };
  }

  estimateEventBatchingSavings(functions) {
    const baseGasPerFunction = 21000;
    const eventGas = 8000;
    const batchOverhead = 3000;

    const individualCost = functions.length * (baseGasPerFunction + eventGas);
    const batchCost = baseGasPerFunction + (functions.length * eventGas) + batchOverhead;
    
    const savings = individualCost - batchCost;
    const savingsPercentage = (savings / individualCost) * 100;

    return {
      individualCost,
      batchCost,
      savings,
      savingsPercentage: Math.round(savingsPercentage * 100) / 100
    };
  }

  generateBatchWriteImplementation(functions) {
    const functionNames = functions.map(f => f.name);
    const params = this.generateBatchParameters(functions);
    
    return `
function batch${this.capitalize(functionNames[0])}(${params}) public {
    ${functionNames.map((name, index) => 
      `    ${name}(${this.generateFunctionCallParams(functions[index], index)});`
    ).join('\n')}
}`;
  }

  generateMultiCallImplementation(functions) {
    const functionNames = functions.map(f => f.name);
    
    return `
function executeMultiCall(
    ${functions.map((f, i) => `bytes memory call${i}`).join(',\n    ')}
) public {
    ${functions.map((_, i) => 
      `    (bool success${i}, ) = address(this).call(call${i});
    require(success${i}, "Call ${i} failed");`
    ).join('\n')}
}`;
  }


  generateBatchReadImplementation(functions) {
    const returnTypes = functions.map(f => f.outputs.map(o => o.type).join(', '));
    
    return `
function batchRead() public view returns (
    ${returnTypes.map((type, i) => `${type} result${i}`).join(',\n    ')}
) {
    ${functions.map((f, i) => 
      `    result${i} = ${f.name}();`
    ).join('\n')}
}`;
  }


  generateBatchOptimizationSuggestions(func) {
    return `
Optimization suggestions for ${func.name}:
1. Use assembly for gas-critical operations
2. Pack structs to reduce storage slots
3. Use events instead of storage for non-critical data
4. Implement access control efficiently
5. Consider using libraries for common operations`;
  }


  generateEventBatchingImplementation(functions) {
    const eventNames = functions.map(f => f.name.replace('emit', '').replace('log', ''));
    
    return `
function batchEmitEvents(
    ${functions.map((f, i) => `uint256 param${i}`).join(',\n    ')}
) public {
    ${eventNames.map((name, i) => 
      `    emit ${this.capitalize(name)}Event(param${i});`
    ).join('\n')}
}`;
  }


  generateBatchParameters(functions) {
    const allParams = [];
    
    functions.forEach((func, funcIndex) => {
      func.inputs.forEach((input, paramIndex) => {
        allParams.push(`${input.type} ${input.name || `param${funcIndex}_${paramIndex}`}`);
      });
    });
    
    return allParams.join(', ');
  }


  generateFunctionCallParams(func, funcIndex) {
    return func.inputs.map((input, paramIndex) => 
      input.name || `param${funcIndex}_${paramIndex}`
    ).join(', ');
  }


  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }


  calculateGasSavings(opportunities) {
    let totalSavings = 0;
    let totalIndividualCost = 0;
    let highPrioritySavings = 0;
    let mediumPrioritySavings = 0;
    let lowPrioritySavings = 0;

    opportunities.forEach(opportunity => {
      const savings = opportunity.estimatedGasSavings.savings;
      totalSavings += savings;
      totalIndividualCost += opportunity.estimatedGasSavings.individualCost || 
                           opportunity.estimatedGasSavings.currentGas || 0;

      switch (opportunity.priority) {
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

    const totalSavingsPercentage = totalIndividualCost > 0 ? 
      (totalSavings / totalIndividualCost) * 100 : 0;

    return {
      totalSavings,
      totalIndividualCost,
      totalSavingsPercentage: Math.round(totalSavingsPercentage * 100) / 100,
      highPrioritySavings,
      mediumPrioritySavings,
      lowPrioritySavings,
      opportunitiesCount: opportunities.length
    };
  }


  generateBatchingRecommendations(opportunities, gasSavings) {
    const recommendations = [];

    if (gasSavings.highPrioritySavings > 0) {
      recommendations.push({
        priority: 'high',
        title: 'High Priority Batching Opportunities',
        description: `Implement high-priority batching strategies to save ${gasSavings.highPrioritySavings.toLocaleString()} gas`,
        actions: opportunities.filter(o => o.priority === 'high').map(o => o.strategy)
      });
    }

    if (gasSavings.mediumPrioritySavings > 0) {
      recommendations.push({
        priority: 'medium',
        title: 'Medium Priority Optimizations',
        description: `Consider medium-priority optimizations for additional ${gasSavings.mediumPrioritySavings.toLocaleString()} gas savings`,
        actions: opportunities.filter(o => o.priority === 'medium').map(o => o.strategy)
      });
    }

    if (gasSavings.lowPrioritySavings > 0) {
      recommendations.push({
        priority: 'low',
        title: 'Low Priority Improvements',
        description: `Low-priority improvements could save ${gasSavings.lowPrioritySavings.toLocaleString()} gas`,
        actions: opportunities.filter(o => o.priority === 'low').map(o => o.strategy)
      });
    }


    recommendations.push({
      priority: 'info',
      title: 'General Batching Best Practices',
      description: 'Follow these best practices for optimal gas efficiency',
      actions: [
        'Batch related operations into single transactions',
        'Use multi-call patterns for complex workflows',
        'Implement efficient data structures for batch operations',
        'Consider using libraries for common batch patterns',
        'Test batch operations thoroughly for gas optimization'
      ]
    });

    return recommendations;
  }
}

module.exports = BatchingAnalyzer;
