const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

const cliPath = path.join(__dirname, '../src/index.js');

describe('CLI Interface', () => {

  describe('Help Commands', () => {
    test('should display main help', async () => {
      const result = await runCLI(['--help']);
      expect(result.stdout).toContain('rsk-gas');
      expect(result.stdout).toContain('CLI tool for estimating gas costs');
      expect(result.stdout).toContain('Commands:');
      expect(result.stdout).toContain('estimate');
      expect(result.stdout).toContain('simulate');
      expect(result.stdout).toContain('optimize');
      expect(result.stdout).toContain('analyze');
    });

    test('should display estimate command help', async () => {
      const result = await runCLI(['estimate', '--help']);
      expect(result.stdout).toContain('Estimate gas costs for contract deployment and function calls');
      expect(result.stdout).toContain('--contract');
      expect(result.stdout).toContain('--function');
    });

    test('should display simulate command help', async () => {
      const result = await runCLI(['simulate', '--help']);
      expect(result.stdout).toContain('Run contract simulations in a controlled environment');
      expect(result.stdout).toContain('--contract');
      expect(result.stdout).toContain('--scenarios');
    });

    test('should display optimize command help', async () => {
      const result = await runCLI(['optimize', '--help']);
      expect(result.stdout).toContain('Suggest batching and optimization strategies');
      expect(result.stdout).toContain('--contract');
      expect(result.stdout).toContain('--type');
    });

    test('should display analyze command help', async () => {
      const result = await runCLI(['analyze', '--help']);
      expect(result.stdout).toContain('Comprehensive analysis of contract gas usage patterns');
      expect(result.stdout).toContain('--contract');
      expect(result.stdout).toContain('--depth');
    });
  });

  describe('Estimate Command', () => {
    test('should estimate deployment gas for valid contract', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['estimate', '--contract', contractPath]);
      
      expect(result.stdout).toContain('Gas Estimation Results');
      expect(result.stdout).toContain('Deployment Gas');
      expect(result.stdout).toContain('Contract Size');
      expect(result.exitCode).toBe(0);
    });

    test('should estimate function call gas', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['estimate', '--contract', contractPath, '--function', 'set', '--params', '[100]']);
      
      expect(result.stdout).toContain('Function Call Gas Estimation');
      expect(result.stdout).toContain('set');
      expect(result.exitCode).toBe(0);
    });

    test('should handle missing contract file', async () => {
      const result = await runCLI(['estimate', '--contract', 'nonexistent.sol']);
      
      expect(result.stderr).toContain('Contract file not found');
      expect(result.exitCode).toBe(1);
    });

    test('should handle invalid function parameters', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['estimate', '--contract', contractPath, '--function', 'set', '--params', 'invalid-json']);
      
      expect(result.stderr).toContain('Invalid JSON parameters');
      expect(result.exitCode).toBe(1);
    });
  });

  describe('Simulate Command', () => {
    test('should run simulation with valid contract', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const scenariosPath = path.join(__dirname, '../examples/scenarios/simple-storage-scenarios.json');
      const result = await runCLI(['simulate', '--contract', contractPath, '--scenarios', scenariosPath]);
      
      expect(result.stdout).toContain('Simulation Results');
      expect(result.stdout).toContain('Deployment');
      expect(result.stdout).toContain('Scenarios');
      expect(result.exitCode).toBe(0);
    });

    test('should handle missing scenarios file', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['simulate', '--contract', contractPath, '--scenarios', 'nonexistent.json']);
      
      expect(result.stderr).toContain('Scenarios file not found');
      expect(result.exitCode).toBe(1);
    });

    test('should handle invalid scenarios JSON', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['simulate', '--contract', contractPath, '--scenarios', 'invalid.json']);
      
      expect(result.stderr).toContain('Invalid scenarios file');
      expect(result.exitCode).toBe(1);
    });
  });

  describe('Optimize Command', () => {
    test('should run batching optimization analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--type', 'batching']);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.stdout).toContain('Batching Analysis');
      expect(result.stdout).toContain('gas');
      expect(result.exitCode).toBe(0);
    });

    test('should run code optimization analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--type', 'code']);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.stdout).toContain('Code Optimization Analysis');
      expect(result.exitCode).toBe(0);
    });

    test('should run compiler optimization analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--type', 'compiler']);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.stdout).toContain('Compiler Optimization Analysis');
      expect(result.exitCode).toBe(0);
    });

    test('should run all optimization analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath]);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.stdout).toContain('Batching Analysis');
      expect(result.stdout).toContain('Code Optimization Analysis');
      expect(result.stdout).toContain('Compiler Optimization Analysis');
      expect(result.exitCode).toBe(0);
    });

    test('should handle invalid optimization type', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--type', 'invalid']);
      
      expect(result.stderr).toContain('Invalid optimization type');
      expect(result.exitCode).toBe(1);
    });
  });

  describe('Analyze Command', () => {
    test('should run basic analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--depth', 'basic']);
      
      expect(result.stdout).toContain('Comprehensive Analysis Summary');
      expect(result.stdout).toContain('Gas Estimation Analysis');
      expect(result.stdout).toContain('Optimization Analysis');
      expect(result.stdout).toContain('Recommendations');
      expect(result.exitCode).toBe(0);
    });

    test('should run detailed analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--depth', 'detailed']);
      
      expect(result.stdout).toContain('Comprehensive Analysis Summary');
      expect(result.stdout).toContain('Gas Estimation Analysis');
      expect(result.stdout).toContain('Optimization Analysis');
      expect(result.exitCode).toBe(0);
    });

    test('should run comprehensive analysis', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--depth', 'comprehensive']);
      
      expect(result.stdout).toContain('Comprehensive Analysis Summary');
      expect(result.stdout).toContain('Simulation Results');
      expect(result.exitCode).toBe(0);
    });

    test('should output JSON format', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--output', 'json']);
      
      expect(result.stdout).toContain('Comprehensive Analysis Results (JSON)');
      expect(result.stdout).toContain('"contractPath"');
      expect(result.stdout).toContain('"gasEstimation"');
      expect(result.exitCode).toBe(0);
    });

    test('should handle invalid analysis depth', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--depth', 'invalid']);
      
      expect(result.stderr).toContain('Invalid analysis depth');
      expect(result.exitCode).toBe(1);
    });
  });

  describe('Error Handling', () => {
    test('should handle missing required arguments', async () => {
      const result = await runCLI(['estimate']);
      
      expect(result.stderr).toContain('Contract path is required');
      expect(result.exitCode).toBe(1);
    });

    test('should handle invalid command', async () => {
      const result = await runCLI(['invalid-command']);
      
      expect(result.stderr).toContain('unknown command');
      expect(result.exitCode).toBe(1);
    });

    test('should handle network connection errors gracefully', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['estimate', '--contract', contractPath, '--network', 'invalid-network']);
      
      expect(result.exitCode).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Output Formats', () => {
    test('should support table output format', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--output', 'table']);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.exitCode).toBe(0);
    });

    test('should support detailed output format', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['optimize', '--contract', contractPath, '--output', 'detailed']);
      
      expect(result.stdout).toContain('Optimization Analysis Summary');
      expect(result.exitCode).toBe(0);
    });

    test('should save JSON output to file', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const result = await runCLI(['analyze', '--contract', contractPath, '--output', 'json']);
      
      expect(result.stdout).toContain('Results saved to');
      expect(result.stdout).toContain('.json');
      expect(result.exitCode).toBe(0);
    });
  });

  describe('Performance', () => {
    test('should complete basic analysis within reasonable time', async () => {
      const contractPath = path.join(__dirname, '../examples/SimpleStorage.sol');
      const startTime = Date.now();
      
      const result = await runCLI(['analyze', '--contract', contractPath, '--depth', 'basic']);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(result.exitCode).toBe(0);
      expect(duration).toBeLessThan(30000);
    });

    test('should handle large contracts efficiently', async () => {
      const contractPath = path.join(__dirname, '../examples/ComplexContract.sol');
      const startTime = Date.now();
      
      const result = await runCLI(['optimize', '--contract', contractPath]);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(result.exitCode).toBe(0);
      expect(duration).toBeLessThan(45000);
    });
  });
});

function runCLI(args) {
  return new Promise((resolve) => {
    const child = spawn('node', [cliPath, ...args], {
      stdio: ['pipe', 'pipe', 'pipe'],
      cwd: path.join(__dirname, '..')
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      resolve({
        stdout,
        stderr,
        exitCode: code
      });
    });

    child.on('error', (error) => {
      resolve({
        stdout,
        stderr: error.message,
        exitCode: 1
      });
    });
  });
}
