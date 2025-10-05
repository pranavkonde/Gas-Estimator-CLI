// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;


contract TokenContract {
    string public name;
    string public symbol;
    uint8 public decimals;
    uint256 public totalSupply;
    
    mapping(address => uint256) public balances;
    mapping(address => mapping(address => uint256)) public allowances;
    
    address public owner;
    bool public paused;
    
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Mint(address indexed to, uint256 value);
    event Burn(address indexed from, uint256 value);
    event Pause();
    event Unpause();
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }
    
    constructor(
        string memory _name,
        string memory _symbol,
        uint8 _decimals,
        uint256 _initialSupply
    ) {
        name = _name;
        symbol = _symbol;
        decimals = _decimals;
        owner = msg.sender;
        totalSupply = _initialSupply * 10**_decimals;
        balances[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }
    
 
    function transfer(address _to, uint256 _value) public whenNotPaused returns (bool) {
        require(_to != address(0), "Transfer to zero address");
        require(balances[msg.sender] >= _value, "Insufficient balance");
        
        balances[msg.sender] -= _value;
        balances[_to] += _value;
        
        emit Transfer(msg.sender, _to, _value);
        return true;
    }
    

    function transferFrom(address _from, address _to, uint256 _value) public whenNotPaused returns (bool) {
        require(_to != address(0), "Transfer to zero address");
        require(balances[_from] >= _value, "Insufficient balance");
        require(allowances[_from][msg.sender] >= _value, "Insufficient allowance");
        
        balances[_from] -= _value;
        balances[_to] += _value;
        allowances[_from][msg.sender] -= _value;
        
        emit Transfer(_from, _to, _value);
        return true;
    }
    

    function approve(address _spender, uint256 _value) public whenNotPaused returns (bool) {
        allowances[msg.sender][_spender] = _value;
        emit Approval(msg.sender, _spender, _value);
        return true;
    }
    
   
    function balanceOf(address _owner) public view returns (uint256) {
        return balances[_owner];
    }
    
  
    function allowance(address _owner, address _spender) public view returns (uint256) {
        return allowances[_owner][_spender];
    }
    

    function mint(address _to, uint256 _value) public onlyOwner whenNotPaused {
        require(_to != address(0), "Mint to zero address");
        
        totalSupply += _value;
        balances[_to] += _value;
        
        emit Mint(_to, _value);
        emit Transfer(address(0), _to, _value);
    }
    

    function burn(uint256 _value) public whenNotPaused {
        require(balances[msg.sender] >= _value, "Insufficient balance to burn");
        
        balances[msg.sender] -= _value;
        totalSupply -= _value;
        
        emit Burn(msg.sender, _value);
        emit Transfer(msg.sender, address(0), _value);
    }
    

    function batchTransfer(address[] memory _recipients, uint256[] memory _values) public whenNotPaused {
        require(_recipients.length == _values.length, "Arrays length mismatch");
        require(_recipients.length > 0, "Empty arrays");
        require(_recipients.length <= 100, "Too many recipients");
        
        uint256 totalValue = 0;
        for (uint256 i = 0; i < _values.length; i++) {
            totalValue += _values[i];
        }
        
        require(balances[msg.sender] >= totalValue, "Insufficient balance for batch transfer");
        
        balances[msg.sender] -= totalValue;
        
        for (uint256 i = 0; i < _recipients.length; i++) {
            require(_recipients[i] != address(0), "Transfer to zero address");
            balances[_recipients[i]] += _values[i];
            emit Transfer(msg.sender, _recipients[i], _values[i]);
        }
    }
    
 
    function pause() public onlyOwner {
        require(!paused, "Contract is already paused");
        paused = true;
        emit Pause();
    }
    
  
    function unpause() public onlyOwner {
        require(paused, "Contract is not paused");
        paused = false;
        emit Unpause();
    }
    

    function transferOwnership(address _newOwner) public onlyOwner {
        require(_newOwner != address(0), "New owner is zero address");
        owner = _newOwner;
    }
    

    function getContractInfo() public view returns (
        string memory,
        string memory,
        uint8,
        uint256,
        address,
        bool
    ) {
        return (name, symbol, decimals, totalSupply, owner, paused);
    }
    

    function emergencyRecover(address _token, uint256 _amount) public onlyOwner {
        // This is a placeholder for emergency recovery
        // In a real implementation, this would transfer tokens back to owner
        require(_token != address(0), "Invalid token address");
        require(_amount > 0, "Amount must be greater than zero");
    }
}

