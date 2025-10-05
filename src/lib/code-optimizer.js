const solc = require('solc');
const fs = require('fs').promises;
const path = require('path');


class CodeOptimizer {
  constructor() {
    this.optimizationCategories = {
      STORAGE: 'storage',
      MEMORY: 'memory',
      CALCULATIONS: 'calculations',
      LOOPS: 'loops',
      CONDITIONALS: 'conditionals',
      FUNCTIONS: 'functions',
      DATA_TYPES: 'data_types',
      ASSEMBLY: 'assembly'
    };

    this.optimizationPatterns = {
      STORAGE_PACKING: 'storage_packing',
      STORAGE_CACHING: 'storage_caching',
      STORAGE_LAYOUT: 'storage_layout',
      
      MEMORY_ALLOCATION: 'memory_allocation',
      MEMORY_REUSE: 'memory_reuse',
      
      MATH_OPTIMIZATION: 'math_optimization',
      BITWISE_OPERATIONS: 'bitwise_operations',
      
      LOOP_UNROLLING: 'loop_unrolling',
      LOOP_OPTIMIZATION: 'loop_optimization',
        
      FUNCTION_INLINING: 'function_inlining',
      FUNCTION_OPTIMIZATION: 'function_optimization',
      
      TYPE_OPTIMIZATION: 'type_optimization',
      ENUM_OPTIMIZATION: 'enum_optimization'
    };
  }

  async analyzeContract(contractPath) {
    try {
      const sourceCode = await fs.readFile(contractPath, 'utf8');
      const contractName = path.basename(contractPath, '.sol');
      
     
      const analysis = this.parseContract(sourceCode);
      
     
      const storageOptimizations = this.analyzeStorageOptimizations(analysis);
      const memoryOptimizations = this.analyzeMemoryOptimizations(analysis);
      const calculationOptimizations = this.analyzeCalculationOptimizations(analysis);
      const loopOptimizations = this.analyzeLoopOptimizations(analysis);
      const functionOptimizations = this.analyzeFunctionOptimizations(analysis);
      const dataTypeOptimizations = this.analyzeDataTypeOptimizations(analysis);

      
      const allOptimizations = [
        ...storageOptimizations,
        ...memoryOptimizations,
        ...calculationOptimizations,
        ...loopOptimizations,
        ...functionOptimizations,
        ...dataTypeOptimizations
      ];

      
      const potentialSavings = this.calculateOptimizationSavings(allOptimizations);

      return {
        contractName,
        contractPath,
        totalOptimizations: allOptimizations.length,
        optimizations: allOptimizations,
        potentialSavings,
        recommendations: this.generateOptimizationRecommendations(allOptimizations, potentialSavings),
        codeQuality: this.assessCodeQuality(analysis)
      };
    } catch (error) {
      console.error('Code optimization analysis failed:', error.message);
      throw error;
    }
  }


  parseContract(sourceCode) {
    const lines = sourceCode.split('\n');
    const analysis = {
      stateVariables: [],
      functions: [],
      structs: [],
      enums: [],
      events: [],
      modifiers: [],
      imports: [],
      pragma: null,
      license: null
    };

    let currentFunction = null;
    let currentStruct = null;
    let currentEnum = null;
    let braceCount = 0;
    let inFunction = false;
    let inStruct = false;
    let inEnum = false;

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      const lineNumber = index + 1;

      if (trimmedLine.startsWith('pragma solidity')) {
        analysis.pragma = trimmedLine;
      }


      if (trimmedLine.startsWith('// SPDX-License-Identifier:')) {
        analysis.license = trimmedLine;
      }


      if (trimmedLine.startsWith('import')) {
        analysis.imports.push({ line: trimmedLine, lineNumber });
      }


      if (this.isStateVariable(trimmedLine)) {
        analysis.stateVariables.push({
          line: trimmedLine,
          lineNumber,
          type: this.extractVariableType(trimmedLine),
          name: this.extractVariableName(trimmedLine),
          visibility: this.extractVisibility(trimmedLine),
          isConstant: trimmedLine.includes('constant'),
          isImmutable: trimmedLine.includes('immutable')
        });
      }

     
      if (this.isFunctionDeclaration(trimmedLine)) {
        if (currentFunction) {
          analysis.functions.push(currentFunction);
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
          body: []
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
        analysis.events.push({
          line: trimmedLine,
          lineNumber,
          name: this.extractEventName(trimmedLine),
          parameters: this.extractEventParameters(trimmedLine)
        });
      }

      
      if (trimmedLine.startsWith('modifier ')) {
        analysis.modifiers.push({
          line: trimmedLine,
          lineNumber,
          name: this.extractModifierName(trimmedLine),
          parameters: this.extractModifierParameters(trimmedLine)
        });
      }

      
      if (inFunction || inStruct || inEnum) {
        const openBraces = (line.match(/\{/g) || []).length;
        const closeBraces = (line.match(/\}/g) || []).length;
        braceCount += openBraces - closeBraces;

        if (inFunction && currentFunction) {
          currentFunction.body.push({ line: trimmedLine, lineNumber });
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
          }
        }
      }
    });

    return analysis;
  }


  analyzeStorageOptimizations(analysis) {
    const optimizations = [];

    const packingOpportunities = this.analyzeStoragePacking(analysis.stateVariables);
    optimizations.push(...packingOpportunities);

    const accessOptimizations = this.analyzeStorageAccess(analysis.functions, analysis.stateVariables);
    optimizations.push(...accessOptimizations);


    const layoutOptimizations = this.analyzeStorageLayout(analysis.stateVariables);
    optimizations.push(...layoutOptimizations);

    return optimizations;
  }


  analyzeMemoryOptimizations(analysis) {
    const optimizations = [];


    const allocationOptimizations = this.analyzeMemoryAllocation(analysis.functions);
    optimizations.push(...allocationOptimizations);


    const reuseOptimizations = this.analyzeMemoryReuse(analysis.functions);
    optimizations.push(...reuseOptimizations);

    return optimizations;
  }


  analyzeCalculationOptimizations(analysis) {
    const optimizations = [];


    const mathOptimizations = this.analyzeMathOperations(analysis.functions);
    optimizations.push(...mathOptimizations);


    const bitwiseOptimizations = this.analyzeBitwiseOperations(analysis.functions);
    optimizations.push(...bitwiseOptimizations);

    return optimizations;
  }


  analyzeLoopOptimizations(analysis) {
    const optimizations = [];

    // Analyze loop patterns
    const loopOptimizations = this.analyzeLoopPatterns(analysis.functions);
    optimizations.push(...loopOptimizations);

    return optimizations;
  }


  analyzeFunctionOptimizations(analysis) {
    const optimizations = [];


    const functionOptimizations = this.analyzeFunctionPatterns(analysis.functions);
    optimizations.push(...functionOptimizations);

    return optimizations;
  }


  analyzeDataTypeOptimizations(analysis) {
    const optimizations = [];


    const typeOptimizations = this.analyzeDataTypeUsage(analysis.stateVariables, analysis.functions);
    optimizations.push(...typeOptimizations);


    const enumOptimizations = this.analyzeEnumUsage(analysis.enums, analysis.functions);
    optimizations.push(...enumOptimizations);

    return optimizations;
  }


  analyzeStoragePacking(stateVariables) {
    const optimizations = [];
    const variablesBySlot = this.groupVariablesByStorageSlot(stateVariables);

    Object.entries(variablesBySlot).forEach(([slot, variables]) => {
      if (variables.length > 1) {
        const totalSize = variables.reduce((sum, v) => sum + this.getTypeSize(v.type), 0);
        if (totalSize <= 32) {
          optimizations.push({
            type: this.optimizationPatterns.STORAGE_PACKING,
            category: this.optimizationCategories.STORAGE,
            priority: 'high',
            title: 'Storage Packing Opportunity',
            description: `Variables in slot ${slot} can be packed together`,
            lineNumber: variables[0].lineNumber,
            currentGasCost: variables.length * 20000, // SSTORE cost
            optimizedGasCost: 20000, // Single SSTORE
            gasSavings: (variables.length - 1) * 20000,
            variables: variables.map(v => v.name),
            recommendation: `Pack ${variables.map(v => v.name).join(', ')} into a single storage slot`,
            implementation: this.generateStoragePackingImplementation(variables)
          });
        }
      }
    });

    return optimizations;
  }


  analyzeStorageAccess(functions, stateVariables) {
    const optimizations = [];

    functions.forEach(func => {
      const storageAccesses = this.findStorageAccesses(func.body);
      
      const accessCounts = {};
      storageAccesses.forEach(access => {
        accessCounts[access.variable] = (accessCounts[access.variable] || 0) + 1;
      });

      Object.entries(accessCounts).forEach(([variable, count]) => {
        if (count > 1) {
          optimizations.push({
            type: this.optimizationPatterns.STORAGE_CACHING,
            category: this.optimizationCategories.STORAGE,
            priority: 'medium',
            title: 'Storage Caching Opportunity',
            description: `Variable ${variable} is accessed ${count} times in function ${func.name}`,
            lineNumber: func.lineNumber,
            functionName: func.name,
            variableName: variable,
            accessCount: count,
            currentGasCost: count * 800, // SLOAD cost
            optimizedGasCost: 800 + (count - 1) * 3, // SLOAD + memory operations
            gasSavings: (count - 1) * 797,
            recommendation: `Cache ${variable} in a local variable to reduce storage reads`,
            implementation: this.generateStorageCachingImplementation(variable, func.name)
          });
        }
      });
    });

    return optimizations;
  }


  analyzeStorageLayout(stateVariables) {
    const optimizations = [];

    const orderedVariables = this.optimizeVariableOrder(stateVariables);
    if (JSON.stringify(orderedVariables) !== JSON.stringify(stateVariables)) {
      optimizations.push({
        type: this.optimizationPatterns.STORAGE_LAYOUT,
        category: this.optimizationCategories.STORAGE,
        priority: 'medium',
        title: 'Storage Layout Optimization',
        description: 'Reordering state variables can improve gas efficiency',
        currentGasCost: stateVariables.length * 20000,
        optimizedGasCost: orderedVariables.length * 20000,
        gasSavings: 0,
        recommendation: 'Reorder state variables by size (largest first) for optimal packing',
        implementation: this.generateStorageLayoutImplementation(orderedVariables)
      });
    }

    return optimizations;
  }


  analyzeMemoryAllocation(functions) {
    const optimizations = [];

    functions.forEach(func => {
      const memoryAllocations = this.findMemoryAllocations(func.body);
      
      if (memoryAllocations.length > 0) {
        optimizations.push({
          type: this.optimizationPatterns.MEMORY_ALLOCATION,
          category: this.optimizationCategories.MEMORY,
          priority: 'low',
          title: 'Memory Allocation Optimization',
          description: `Function ${func.name} has ${memoryAllocations.length} memory allocations`,
          lineNumber: func.lineNumber,
          functionName: func.name,
          allocationCount: memoryAllocations.length,
          recommendation: 'Consider reusing memory variables or using calldata where possible',
          implementation: this.generateMemoryAllocationOptimization(func.name, memoryAllocations)
        });
      }
    });

    return optimizations;
  }


  analyzeMemoryReuse(functions) {
    const optimizations = [];

    functions.forEach(func => {
      const memoryVariables = this.findMemoryVariables(func.body);
      const reuseOpportunities = this.findMemoryReuseOpportunities(memoryVariables);
      
      if (reuseOpportunities.length > 0) {
        optimizations.push({
          type: this.optimizationPatterns.MEMORY_REUSE,
          category: this.optimizationCategories.MEMORY,
          priority: 'low',
          title: 'Memory Reuse Opportunity',
          description: `Function ${func.name} can reuse memory variables`,
          lineNumber: func.lineNumber,
          functionName: func.name,
          reuseOpportunities: reuseOpportunities,
          recommendation: 'Reuse memory variables to reduce allocation overhead',
          implementation: this.generateMemoryReuseImplementation(func.name, reuseOpportunities)
        });
      }
    });

    return optimizations;
  }


  analyzeMathOperations(functions) {
    const optimizations = [];

    functions.forEach(func => {
      const mathOperations = this.findMathOperations(func.body);
      
      mathOperations.forEach(operation => {
        if (operation.type === 'division' && operation.isPowerOfTwo) {
          optimizations.push({
            type: this.optimizationPatterns.MATH_OPTIMIZATION,
            category: this.optimizationCategories.CALCULATIONS,
            priority: 'medium',
            title: 'Division by Power of Two Optimization',
            description: `Division by ${operation.value} can be replaced with bit shift`,
            lineNumber: operation.lineNumber,
            functionName: func.name,
            operation: operation,
            currentGasCost: 5,
            optimizedGasCost: 3,
            gasSavings: 2,
            recommendation: `Replace division by ${operation.value} with right shift by ${Math.log2(operation.value)}`,
            implementation: this.generateBitShiftOptimization(operation)
          });
        }
      });
    });

    return optimizations;
  }


  analyzeBitwiseOperations(functions) {
    const optimizations = [];

    functions.forEach(func => {
      const bitwiseOperations = this.findBitwiseOperations(func.body);
      
      bitwiseOperations.forEach(operation => {
        if (operation.type === 'modulo' && operation.isPowerOfTwo) {
          optimizations.push({
            type: this.optimizationPatterns.BITWISE_OPERATIONS,
            category: this.optimizationCategories.CALCULATIONS,
            priority: 'medium',
            title: 'Modulo by Power of Two Optimization',
            description: `Modulo by ${operation.value} can be replaced with bitwise AND`,
            lineNumber: operation.lineNumber,
            functionName: func.name,
            operation: operation,
            currentGasCost: 5,
            optimizedGasCost: 3,
            gasSavings: 2,
            recommendation: `Replace modulo by ${operation.value} with bitwise AND with ${operation.value - 1}`,
            implementation: this.generateBitwiseModuloOptimization(operation)
          });
        }
      });
    });

    return optimizations;
  }


  analyzeLoopPatterns(functions) {
    const optimizations = [];

    functions.forEach(func => {
      const loops = this.findLoops(func.body);
      
      loops.forEach(loop => {
        if (loop.type === 'for' && loop.isUnrollable) {
          optimizations.push({
            type: this.optimizationPatterns.LOOP_UNROLLING,
            category: this.optimizationCategories.LOOPS,
            priority: 'medium',
            title: 'Loop Unrolling Opportunity',
            description: `Loop in function ${func.name} can be unrolled for gas efficiency`,
            lineNumber: loop.lineNumber,
            functionName: func.name,
            loop: loop,
            recommendation: 'Unroll small loops to reduce gas costs',
            implementation: this.generateLoopUnrollingImplementation(loop, func.name)
          });
        }
      });
    });

    return optimizations;
  }


  analyzeFunctionPatterns(functions) {
    const optimizations = [];

    functions.forEach(func => {

      if (func.body.length <= 3 && !func.name.startsWith('_')) {
        optimizations.push({
          type: this.optimizationPatterns.FUNCTION_INLINING,
          category: this.optimizationCategories.FUNCTIONS,
          priority: 'low',
          title: 'Function Inlining Opportunity',
          description: `Function ${func.name} is small and could be inlined`,
          lineNumber: func.lineNumber,
          functionName: func.name,
          bodyLength: func.body.length,
          recommendation: 'Consider inlining small functions to reduce call overhead',
          implementation: this.generateFunctionInliningImplementation(func)
        });
      }
    });

    return optimizations;
  }


  analyzeDataTypeUsage(stateVariables, functions) {
    const optimizations = [];

    stateVariables.forEach(variable => {
      if (this.canOptimizeDataType(variable.type)) {
        const optimizedType = this.getOptimizedDataType(variable.type);
        optimizations.push({
          type: this.optimizationPatterns.TYPE_OPTIMIZATION,
          category: this.optimizationCategories.DATA_TYPES,
          priority: 'medium',
          title: 'Data Type Optimization',
          description: `Variable ${variable.name} can use a more gas-efficient type`,
          lineNumber: variable.lineNumber,
          variableName: variable.name,
          currentType: variable.type,
          optimizedType: optimizedType,
          currentGasCost: this.getTypeGasCost(variable.type),
          optimizedGasCost: this.getTypeGasCost(optimizedType),
          gasSavings: this.getTypeGasCost(variable.type) - this.getTypeGasCost(optimizedType),
          recommendation: `Change ${variable.name} from ${variable.type} to ${optimizedType}`,
          implementation: this.generateDataTypeOptimizationImplementation(variable, optimizedType)
        });
      }
    });

    return optimizations;
  }


  analyzeEnumUsage(enums, functions) {
    const optimizations = [];

    enums.forEach(enumDef => {
      if (enumDef.values.length > 0) {
        optimizations.push({
          type: this.optimizationPatterns.ENUM_OPTIMIZATION,
          category: this.optimizationCategories.DATA_TYPES,
          priority: 'low',
          title: 'Enum Optimization',
          description: `Enum ${enumDef.name} can be optimized for gas efficiency`,
          lineNumber: enumDef.lineNumber,
          enumName: enumDef.name,
          values: enumDef.values,
          recommendation: 'Use uint8 for small enums to save storage space',
          implementation: this.generateEnumOptimizationImplementation(enumDef)
        });
      }
    });

    return optimizations;
  }


  isStateVariable(line) {
    return line.includes('uint') || line.includes('int') || line.includes('bool') || 
           line.includes('address') || line.includes('string') || line.includes('bytes') ||
           line.includes('mapping') || line.includes('struct') || line.includes('enum');
  }

  isFunctionDeclaration(line) {
    return line.includes('function ') && line.includes('(');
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

  groupVariablesByStorageSlot(stateVariables) {
    const slots = {};
    stateVariables.forEach((variable, index) => {
      const slot = Math.floor(index / 2);
      if (!slots[slot]) slots[slot] = [];
      slots[slot].push(variable);
    });
    return slots;
  }

  getTypeSize(type) {
    const sizes = {
      'uint8': 1, 'uint16': 2, 'uint32': 4, 'uint64': 8, 'uint128': 16, 'uint256': 32,
      'int8': 1, 'int16': 2, 'int32': 4, 'int64': 8, 'int128': 16, 'int256': 32,
      'bool': 1, 'address': 20, 'bytes32': 32
    };
    return sizes[type] || 32;
  }

  findStorageAccesses(functionBody) {
    const accesses = [];
    functionBody.forEach(line => {
      if (line.line.includes('this.')) {
        const match = line.line.match(/this\.(\w+)/);
        if (match) {
          accesses.push({ variable: match[1], lineNumber: line.lineNumber });
        }
      }
    });
    return accesses;
  }

  findMemoryAllocations(functionBody) {
    const allocations = [];
    functionBody.forEach(line => {
      if (line.line.includes('memory') || line.line.includes('new ')) {
        allocations.push({ line: line.line, lineNumber: line.lineNumber });
      }
    });
    return allocations;
  }

  findMemoryVariables(functionBody) {
    const variables = [];
    functionBody.forEach(line => {
      if (line.line.includes('memory ')) {
        const match = line.line.match(/memory\s+(\w+)/);
        if (match) {
          variables.push({ name: match[1], lineNumber: line.lineNumber });
        }
      }
    });
    return variables;
  }

  findMemoryReuseOpportunities(memoryVariables) {
    return memoryVariables.filter((v, index) => 
      memoryVariables.some((other, otherIndex) => 
        otherIndex > index && other.name === v.name
      )
    );
  }

  findMathOperations(functionBody) {
    const operations = [];
    functionBody.forEach(line => {
      if (line.line.includes('/')) {
        const match = line.line.match(/(\w+)\s*\/\s*(\d+)/);
        if (match) {
          const value = parseInt(match[2]);
          operations.push({
            type: 'division',
            value: value,
            isPowerOfTwo: (value & (value - 1)) === 0,
            lineNumber: line.lineNumber
          });
        }
      }
      if (line.line.includes('%')) {
        const match = line.line.match(/(\w+)\s*%\s*(\d+)/);
        if (match) {
          const value = parseInt(match[2]);
          operations.push({
            type: 'modulo',
            value: value,
            isPowerOfTwo: (value & (value - 1)) === 0,
            lineNumber: line.lineNumber
          });
        }
      }
    });
    return operations;
  }

  findBitwiseOperations(functionBody) {
    const operations = [];
    functionBody.forEach(line => {
      if (line.line.includes('&') || line.line.includes('|') || line.line.includes('^') || line.line.includes('<<') || line.line.includes('>>')) {
        operations.push({ line: line.line, lineNumber: line.lineNumber });
      }
    });
    return operations;
  }

  findLoops(functionBody) {
    const loops = [];
    functionBody.forEach(line => {
      if (line.line.includes('for(') || line.line.includes('while(')) {
        loops.push({
          type: line.line.includes('for(') ? 'for' : 'while',
          line: line.line,
          lineNumber: line.lineNumber,
          isUnrollable: line.line.includes('for(') && line.line.includes('i++')
        });
      }
    });
    return loops;
  }

  canOptimizeDataType(type) {
    return type.includes('uint256') || type.includes('int256');
  }

  getOptimizedDataType(type) {
    if (type.includes('uint256')) return type.replace('uint256', 'uint128');
    if (type.includes('int256')) return type.replace('int256', 'int128');
    return type;
  }

  getTypeGasCost(type) {
    const costs = {
      'uint8': 1, 'uint16': 2, 'uint32': 4, 'uint64': 8, 'uint128': 16, 'uint256': 32,
      'int8': 1, 'int16': 2, 'int32': 4, 'int64': 8, 'int128': 16, 'int256': 32,
      'bool': 1, 'address': 20, 'bytes32': 32
    };
    return costs[type] || 32;
  }

  optimizeVariableOrder(stateVariables) {
    return [...stateVariables].sort((a, b) => 
      this.getTypeSize(b.type) - this.getTypeSize(a.type)
    );
  }


  generateStoragePackingImplementation(variables) {
    return `// Pack variables into a single storage slot
struct PackedData {
    ${variables.map(v => `${v.type} ${v.name};`).join('\n    ')}
}`;
  }

  generateStorageCachingImplementation(variable, functionName) {
    return `function ${functionName}() public {
    ${variable} cached = ${variable}; // Cache storage variable
    // Use cached variable instead of direct storage access
}`;
  }

  generateStorageLayoutImplementation(orderedVariables) {
    return `// Optimized storage layout
${orderedVariables.map(v => `${v.type} ${v.visibility} ${v.name};`).join('\n')}`;
  }

  generateMemoryAllocationOptimization(functionName, allocations) {
    return `function ${functionName}() public {
    // Reuse memory variables where possible
    // Consider using calldata for read-only parameters
}`;
  }

  generateMemoryReuseImplementation(functionName, opportunities) {
    return `function ${functionName}() public {
    // Reuse memory variables: ${opportunities.map(o => o.name).join(', ')}
}`;
  }

  generateBitShiftOptimization(operation) {
    const shiftAmount = Math.log2(operation.value);
    return `// Replace: x / ${operation.value}
// With: x >> ${shiftAmount}`;
  }

  generateBitwiseModuloOptimization(operation) {
    return `// Replace: x % ${operation.value}
// With: x & ${operation.value - 1}`;
  }

  generateLoopUnrollingImplementation(loop, functionName) {
    return `function ${functionName}() public {
    // Unroll small loops for gas efficiency
    // Original: for (uint i = 0; i < 4; i++) { ... }
    // Unrolled: ... (4 iterations manually)
}`;
  }

  generateFunctionInliningImplementation(func) {
    return `// Inline function ${func.name} to reduce call overhead
// Move function body directly to calling locations`;
  }

  generateDataTypeOptimizationImplementation(variable, optimizedType) {
    return `// Change from: ${variable.type} ${variable.name}
// To: ${optimizedType} ${variable.name}`;
  }

  generateEnumOptimizationImplementation(enumDef) {
    return `enum ${enumDef.name} {
    ${enumDef.values.join(',\n    ')}
}`;
  }


  calculateOptimizationSavings(optimizations) {
    let totalSavings = 0;
    let highPrioritySavings = 0;
    let mediumPrioritySavings = 0;
    let lowPrioritySavings = 0;

    optimizations.forEach(optimization => {
      const savings = optimization.gasSavings || 0;
      totalSavings += savings;

      switch (optimization.priority) {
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
      optimizationsCount: optimizations.length
    };
  }


  generateOptimizationRecommendations(optimizations, savings) {
    const recommendations = [];

    if (savings.highPrioritySavings > 0) {
      recommendations.push({
        priority: 'high',
        title: 'High Priority Code Optimizations',
        description: `Implement high-priority optimizations to save ${savings.highPrioritySavings.toLocaleString()} gas`,
        optimizations: optimizations.filter(o => o.priority === 'high').map(o => o.title)
      });
    }

    if (savings.mediumPrioritySavings > 0) {
      recommendations.push({
        priority: 'medium',
        title: 'Medium Priority Optimizations',
        description: `Consider medium-priority optimizations for additional ${savings.mediumPrioritySavings.toLocaleString()} gas savings`,
        optimizations: optimizations.filter(o => o.priority === 'medium').map(o => o.title)
      });
    }

    if (savings.lowPrioritySavings > 0) {
      recommendations.push({
        priority: 'low',
        title: 'Low Priority Improvements',
        description: `Low-priority improvements could save ${savings.lowPrioritySavings.toLocaleString()} gas`,
        optimizations: optimizations.filter(o => o.priority === 'low').map(o => o.title)
      });
    }

    return recommendations;
  }


  assessCodeQuality(analysis) {
    const quality = {
      score: 0,
      maxScore: 100,
      issues: [],
      strengths: []
    };

    if (analysis.pragma) {
      quality.strengths.push('Has pragma directive');
      quality.score += 10;
    }

    if (analysis.license) {
      quality.strengths.push('Has license identifier');
      quality.score += 5;
    }


    if (analysis.functions.some(f => !f.visibility)) {
      quality.issues.push('Some functions lack explicit visibility');
      quality.score -= 5;
    }

    if (analysis.stateVariables.some(v => !v.visibility)) {
      quality.issues.push('Some state variables lack explicit visibility');
      quality.score -= 5;
    }


    const hasOptimizations = analysis.stateVariables.some(v => 
      v.type.includes('uint256') || v.type.includes('int256')
    );
    
    if (hasOptimizations) {
      quality.issues.push('Some variables could use more efficient data types');
      quality.score -= 10;
    }

    return quality;
  }
}

module.exports = CodeOptimizer;
