require("@nomicfoundation/hardhat-network-helpers");

module.exports = {
  solidity: {
    version: "0.8.30",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 1337,
      gas: 12000000,
      gasPrice: 20000000000,
      blockGasLimit: 12000000,
      accounts: {
        count: 20,
        initialIndex: 0,
        mnemonic: "test test test test test test test test test test test junk",
        path: "m/44'/60'/0'/0",
        accountsBalance: "10000000000000000000000"
      }
    }
  },
  paths: {
    sources: "./examples",
    tests: "./tests",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};
