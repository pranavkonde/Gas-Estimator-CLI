class OutputFormatter {
  constructor() {
    this.colors = {
      reset: '\x1b[0m',
      bright: '\x1b[1m',
      dim: '\x1b[2m',
      red: '\x1b[31m',
      green: '\x1b[32m',
      yellow: '\x1b[33m',
      blue: '\x1b[34m',
      magenta: '\x1b[35m',
      cyan: '\x1b[36m',
      white: '\x1b[37m'
    };
  }

  color(text, color) {
    if (!this.colors[color]) return text;
    return `${this.colors[color]}${text}${this.colors.reset}`;
  }


  progressBar(current, total, width = 30) {
    const percentage = Math.round((current / total) * 100);
    const filled = Math.round((current / total) * width);
    const empty = width - filled;
    
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    return `[${bar}] ${percentage}%`;
  }


  table(headers, rows, options = {}) {
    const { 
      border = true, 
      padding = 1, 
      align = 'left',
      maxWidth = 80 
    } = options;

    if (rows.length === 0) {
      return this.color('No data available', 'yellow');
    }

    const colWidths = headers.map((header, index) => {
      const headerWidth = header.length;
      const maxDataWidth = Math.max(...rows.map(row => 
        String(row[index] || '').length
      ));
      return Math.min(Math.max(headerWidth, maxDataWidth) + padding * 2, maxWidth);
    });

    let result = '';

    if (border) {
      result += '┌' + colWidths.map(w => '─'.repeat(w)).join('┬') + '┐\n';
    }

    result += '│';
    headers.forEach((header, index) => {
      const paddedHeader = this.padText(header, colWidths[index], align);
      result += this.color(paddedHeader, 'bright') + '│';
    });
    result += '\n';

    if (border) {
      result += '├' + colWidths.map(w => '─'.repeat(w)).join('┼') + '┤\n';
    }

    rows.forEach(row => {
      result += '│';
      headers.forEach((_, index) => {
        const cellValue = String(row[index] || '');
        const paddedCell = this.padText(cellValue, colWidths[index], align);
        result += paddedCell + '│';
      });
      result += '\n';
    });

    if (border) {
      result += '└' + colWidths.map(w => '─'.repeat(w)).join('┴') + '┘\n';
    }

    return result;
  }


  padText(text, width, align = 'left') {
    const textLength = text.length;
    if (textLength >= width) {
      return text.substring(0, width);
    }

    const padding = width - textLength;
    switch (align) {
      case 'center':
        const leftPad = Math.floor(padding / 2);
        const rightPad = padding - leftPad;
        return ' '.repeat(leftPad) + text + ' '.repeat(rightPad);
      case 'right':
        return ' '.repeat(padding) + text;
      default: 
        return text + ' '.repeat(padding);
    }
  }


  sectionHeader(title, emoji = '') {
    const prefix = emoji ? `${emoji} ` : '';
    const header = `${prefix}${title}`;
    const line = '─'.repeat(Math.max(50, header.length + 2));
    return `\n${this.color(header, 'bright')}\n${line}`;
  }


  success(message) {
    return `${this.color('✅', 'green')} ${this.color(message, 'green')}`;
  }


  error(message) {
    return `${this.color('❌', 'red')} ${this.color(message, 'red')}`;
  }


  warning(message) {
    return `${this.color('⚠️', 'yellow')} ${this.color(message, 'yellow')}`;
  }


  info(message) {
    return `${this.color('ℹ️', 'blue')} ${this.color(message, 'blue')}`;
  }

 
  formatGas(gas) {
    const gasNum = typeof gas === 'bigint' ? Number(gas) : gas;
    
    if (gasNum >= 1000000) {
      return `${(gasNum / 1000000).toFixed(2)}M gas`;
    } else if (gasNum >= 1000) {
      return `${(gasNum / 1000).toFixed(2)}K gas`;
    } else {
      return `${gasNum.toLocaleString()} gas`;
    }
  }


  formatRBTC(rbtc) {
    const rbtcNum = typeof rbtc === 'bigint' ? Number(rbtc) : rbtc;
    const rbtcValue = rbtcNum / 1e18;
    
    if (rbtcValue >= 1) {
      return `${rbtcValue.toFixed(4)} RBTC`;
    } else if (rbtcValue >= 0.001) {
      return `${(rbtcValue * 1000).toFixed(2)} mRBTC`;
    } else {
      return `${(rbtcValue * 1e18).toFixed(0)} wei`;
    }
  }


  keyValue(key, value, options = {}) {
    const { 
      indent = 2, 
      keyColor = 'cyan', 
      valueColor = 'white',
      formatValue = null 
    } = options;

    const indentStr = ' '.repeat(indent);
    const formattedKey = this.color(`${key}:`, keyColor);
    
    let formattedValue = value;
    if (formatValue === 'gas') {
      formattedValue = this.formatGas(value);
    } else if (formatValue === 'rbtc') {
      formattedValue = this.formatRBTC(value);
    } else if (typeof value === 'number' && value > 1000) {
      formattedValue = value.toLocaleString();
    }
    
    const coloredValue = this.color(formattedValue, valueColor);
    return `${indentStr}${formattedKey} ${coloredValue}`;
  }


  list(items, options = {}) {
    const { 
      bullet = '•', 
      indent = 2, 
      color = 'white',
      numbered = false 
    } = options;

    const indentStr = ' '.repeat(indent);
    return items.map((item, index) => {
      const prefix = numbered ? `${index + 1}.` : bullet;
      const coloredPrefix = this.color(prefix, color);
      return `${indentStr}${coloredPrefix} ${item}`;
    }).join('\n');
  }


  summaryBox(data, title = 'Summary') {
    const width = 50;
    const line = '═'.repeat(width);
    const titleLine = ` ${title} `.padStart((width + title.length) / 2).padEnd(width);
    
    let result = `\n┌${line}┐\n`;
    result += `│${this.color(titleLine, 'bright')}│\n`;
    result += `├${line}┤\n`;
    
    Object.entries(data).forEach(([key, value]) => {
      const line = this.keyValue(key, value, { indent: 1 });
      result += `│${line.padEnd(width)}│\n`;
    });
    
    result += `└${line}┘\n`;
    return result;
  }


  async loadingSpinner(message, duration = 2000) {
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let frameIndex = 0;
    
    const interval = setInterval(() => {
      process.stdout.write(`\r${frames[frameIndex]} ${message}`);
      frameIndex = (frameIndex + 1) % frames.length;
    }, 100);
    
    return new Promise(resolve => {
      setTimeout(() => {
        clearInterval(interval);
        process.stdout.write(`\r${this.success(message)}\n`);
        resolve();
      }, duration);
    });
  }


  formatJSON(data, indent = 2) {
    return JSON.stringify(data, (key, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      return value;
    }, indent);
  }


  comparisonTable(comparisons) {
    const headers = ['Metric', 'Before', 'After', 'Improvement'];
    const rows = comparisons.map(comp => [
      comp.metric,
      comp.before,
      comp.after,
      this.color(comp.improvement, comp.improvement.includes('+') ? 'green' : 'red')
    ]);
    
    return this.table(headers, rows);
  }
}

module.exports = OutputFormatter;
