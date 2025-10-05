const { ethers } = require('ethers');
const solc = require('solc');

describe('Dependencies Test', () => {
  test('ethers.js should be available', () => {
    expect(ethers).toBeDefined();
    expect(ethers.JsonRpcProvider).toBeDefined();
  });

  test('solc should be available', () => {
    expect(solc).toBeDefined();
    expect(solc.compile).toBeDefined();
  });

  test('basic ethers functionality', () => {
    const provider = new ethers.JsonRpcProvider('https://public-node.testnet.rsk.co');
    expect(provider).toBeDefined();
  });
});
