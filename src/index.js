#!/usr/bin/env node



const { program } = require('commander');
const { version } = require('../package.json');

const estimateCommand = require('./commands/estimate');
const simulateCommand = require('./commands/simulate');
const optimizeCommand = require('./commands/optimize');
const analyzeCommand = require('./commands/analyze');

program
  .name('rsk-gas')
  .description('CLI tool for estimating gas costs, running simulations, and optimizing Rootstock smart contracts')
  .version(version);

program.addCommand(estimateCommand);
program.addCommand(simulateCommand);
program.addCommand(optimizeCommand);
program.addCommand(analyzeCommand);

program.parse();

if (!process.argv.slice(2).length) {
  program.outputHelp();
  process.exit(0);
}
