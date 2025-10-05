

const { ethers } = require('ethers');

class RootstockNetwork {
  constructor(network = 'testnet') {
    this.network = network;
    this.provider = null;
    this.rpcUrls = {
      mainnet: 'https://public-node.rsk.co',
      testnet: 'https://public-node.testnet.rsk.co'
    };
  }

 
  async connect() {
    try {
      const rpcUrl = this.rpcUrls[this.network];
      if (!rpcUrl) {
        throw new Error(`Unsupported network: ${this.network}`);
      }

      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      
      const network = await this.provider.getNetwork();
      
      
      const networkNames = {
        'testnet': 'Rootstock Testnet',
        'mainnet': 'Rootstock Mainnet'
      };
      
      const networkName = networkNames[this.network] || `Rootstock ${this.network}`;
      
      console.log(`Connected to ${networkName}:`, {
        name: networkName,
        chainId: network.chainId.toString(),
        rpcUrl: rpcUrl
      });

      return this.provider;
    } catch (error) {
      console.error('Failed to connect to Rootstock network:', error.message);
      throw error;
    }
  }

 
  async getGasPrice() {
    if (!this.provider) {
      await this.connect();
    }

    try {
      const feeData = await this.provider.getFeeData();
      const gasPrice = feeData.gasPrice || feeData.maxFeePerGas;
      
      return {
        gasPrice: gasPrice.toString(),
        gasPriceGwei: ethers.formatUnits(gasPrice, 'gwei'),
        network: this.network
      };
    } catch (error) {
      console.error('Failed to get gas price:', error.message);
      throw error;
    }
  }

 
  async getNetworkInfo() {
    if (!this.provider) {
      await this.connect();
    }

    try {
      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();
      const gasPrice = await this.getGasPrice();

      const networkNames = {
        'testnet': 'Rootstock Testnet',
        'mainnet': 'Rootstock Mainnet'
      };
      
      const networkName = networkNames[this.network] || `Rootstock ${this.network}`;

      return {
        name: networkName,
        chainId: network.chainId.toString(),
        blockNumber: blockNumber,
        gasPrice: gasPrice,
        rpcUrl: this.rpcUrls[this.network]
      };
    } catch (error) {
      console.error('Failed to get network info:', error.message);
      throw error;
    }
  }


  async estimateGas(transaction) {
    if (!this.provider) {
      await this.connect();
    }

    try {
      const gasEstimate = await this.provider.estimateGas(transaction);
      return gasEstimate.toString();
    } catch (error) {
      console.error('Failed to estimate gas:', error.message);
      throw error;
    }
  }


  getProvider() {
    return this.provider;
  }


  async switchNetwork(network) {
    this.network = network;
    this.provider = null; 
    return await this.connect();
  }
}

module.exports = RootstockNetwork;
