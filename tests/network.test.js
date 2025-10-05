const RootstockNetwork = require('../src/lib/network');

describe('RootstockNetwork', () => {
  let network;

  beforeEach(() => {
    network = new RootstockNetwork('testnet');
  });

  test('should initialize with correct network', () => {
    expect(network.network).toBe('testnet');
    expect(network.rpcUrls.testnet).toBe('https://public-node.testnet.rsk.co');
  });

  test('should connect to testnet', async () => {
    const provider = await network.connect();
    expect(provider).toBeDefined();
    expect(network.provider).toBe(provider);
  }, 10000);

  test('should get network info', async () => {
    await network.connect();
    const info = await network.getNetworkInfo();
    
    expect(info).toBeDefined();
    expect(info.name).toBeDefined();
    expect(info.chainId).toBeDefined();
    expect(info.blockNumber).toBeDefined();
    expect(info.gasPrice).toBeDefined();
  }, 10000);

  test('should get gas price', async () => {
    await network.connect();
    const gasPrice = await network.getGasPrice();
    
    expect(gasPrice).toBeDefined();
    expect(gasPrice.gasPrice).toBeDefined();
    expect(gasPrice.gasPriceGwei).toBeDefined();
    expect(gasPrice.network).toBe('testnet');
  }, 10000);

  test('should switch networks', async () => {
    await network.connect();
    await network.switchNetwork('mainnet');
    
    expect(network.network).toBe('mainnet');
    expect(network.provider).toBeDefined();
  }, 15000);
});
