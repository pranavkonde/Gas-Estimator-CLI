# Rootstock Gas Estimator

A comprehensive CLI tool for estimating gas costs, running simulations, and optimizing Rootstock smart contracts. Built to help developers reduce cost surprises and design efficient contracts.

## 🚀 Features

- **⛽ Gas Estimation**: Accurate gas cost estimation for contract deployment and function calls
- **🎯 Contract Simulation**: Run contract interactions in a controlled environment with detailed reporting
- **🔧 Optimization Analysis**: Get intelligent suggestions for batching and optimization strategies
- **📊 Comprehensive Analysis**: Multi-depth analysis with risk assessment and recommendations
- **📈 Professional Reports**: Generate HTML, Markdown, JSON, and PDF reports with charts
- **🌐 Rootstock Integration**: Built specifically for Rootstock network compatibility
- **💻 CLI Interface**: Easy-to-use command-line interface with colored output and progress indicators

## 📦 Installation

```bash
# Clone the repository
git clone <repository-url>
cd gas_estimator

# Install dependencies
npm install

# Make CLI globally available (optional)
npm link
```

## 🎯 Quick Start

```bash
# Estimate gas for contract deployment
rsk-gas estimate --contract examples/SimpleStorage.sol

# Run comprehensive analysis
rsk-gas analyze --contract examples/SimpleStorage.sol --depth comprehensive

# Get optimization suggestions
rsk-gas optimize --contract examples/SimpleStorage.sol

# Run contract simulations
rsk-gas simulate --contract examples/SimpleStorage.sol --scenarios examples/scenarios/simple-storage-scenarios.json
```

## 📋 Commands

### Estimate Command
Estimate gas costs for contract deployment and function calls.

```bash
# Basic deployment estimation
rsk-gas estimate --contract ./contracts/MyContract.sol

# Function call estimation
rsk-gas estimate --contract ./contracts/MyContract.sol --function setValue --params '[100]'

# Network selection
rsk-gas estimate --contract ./contracts/MyContract.sol --network mainnet

# JSON output
rsk-gas estimate --contract ./contracts/MyContract.sol --output json
```

### Simulate Command
Run contract simulations in a controlled environment.

```bash
# Basic simulation
rsk-gas simulate --contract ./contracts/MyContract.sol --scenarios ./scenarios.json

# Multiple scenarios
rsk-gas simulate --contract ./contracts/MyContract.sol --scenarios ./scenarios.json --iterations 5

# Detailed output
rsk-gas simulate --contract ./contracts/MyContract.sol --scenarios ./scenarios.json --output detailed
```

### Optimize Command
Get optimization suggestions for gas efficiency.

```bash
# Full optimization analysis
rsk-gas optimize --contract ./contracts/MyContract.sol

# Specific optimization type
rsk-gas optimize --contract ./contracts/MyContract.sol --type batching
rsk-gas optimize --contract ./contracts/MyContract.sol --type code
rsk-gas optimize --contract ./contracts/MyContract.sol --type compiler

# JSON output
rsk-gas optimize --contract ./contracts/MyContract.sol --output json
```

### Analyze Command
Comprehensive analysis of contract gas usage patterns.

```bash
# Basic analysis
rsk-gas analyze --contract ./contracts/MyContract.sol

# Detailed analysis
rsk-gas analyze --contract ./contracts/MyContract.sol --depth detailed

# Comprehensive analysis with simulation
rsk-gas analyze --contract ./contracts/MyContract.sol --depth comprehensive

# JSON output with file saving
rsk-gas analyze --contract ./contracts/MyContract.sol --output json
```


## 📊 Output Formats

The tool supports multiple output formats:

- **Detailed**: Rich formatted output with emojis and colors (default)
- **Table**: Structured tabular display
- **JSON**: Machine-readable output with full data export

## 📈 Report Generation

Generate professional reports in multiple formats:

```bash
# HTML report with charts
rsk-gas analyze --contract ./contracts/MyContract.sol --output html

# Markdown report
rsk-gas analyze --contract ./contracts/MyContract.sol --output markdown

# JSON report
rsk-gas analyze --contract ./contracts/MyContract.sol --output json
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm test tests/network.test.js
npm test tests/integration.test.js
npm test tests/performance.test.js

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

## 📁 Examples

The `examples/` directory contains sample contracts and scenarios:

- **SimpleStorage.sol**: Basic storage contract for testing
- **ComplexContract.sol**: Advanced contract with multiple functions
- **TokenContract.sol**: ERC-20-like token contract
- **DeFiContract.sol**: DeFi contract with staking and governance

### Example Scenarios

- **simple-storage-scenarios.json**: Basic operations testing
- **complex-contract-scenarios.json**: Advanced functionality testing
- **token-contract-scenarios.json**: Token operations testing
- **defi-contract-scenarios.json**: DeFi operations testing

## 🚀 Development

```bash
# Development mode with auto-reload
npm run dev

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Build (if needed)
npm run build
```

## 📊 Performance

The tool is optimized for performance:

- **Gas Estimation**: Typically completes within 15 seconds
- **Simulation**: Fast mock simulation environment
- **Optimization Analysis**: Comprehensive analysis in under 5 seconds
- **Memory Usage**: Efficient memory management for large contracts

## 🔍 Analysis Depth Levels

### Basic Analysis
- Gas estimation for deployment and key functions
- Basic optimization recommendations
- Risk assessment

### Detailed Analysis
- Comprehensive gas estimation
- Full optimization analysis (batching, code, compiler)
- Detailed recommendations with priorities
- Educational content

### Comprehensive Analysis
- All detailed analysis features
- Contract simulation with multiple scenarios
- Advanced risk assessment
- Performance metrics
- Professional report generation

## 🎯 Optimization Types

### Batching Analysis
- Identifies opportunities to combine multiple operations
- Suggests batch functions for gas savings
- Estimates potential savings from batching

### Code Optimization
- Analyzes storage packing opportunities
- Identifies memory allocation optimizations
- Suggests mathematical operation improvements
- Recommends data type optimizations

### Compiler Optimization
- Recommends optimal Solidity compiler settings
- Suggests optimizer configurations
- Provides build configurations for various tools

## 📚 Educational Content

The tool provides educational content to help developers learn gas optimization:

- Best practices for gas efficiency
- Common anti-patterns to avoid
- Optimization techniques and examples
- Rootstock-specific considerations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request