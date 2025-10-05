// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;


contract SimpleStorage {
    uint256 private storedData;
    mapping(address => uint256) public balances;
    address[] public users;
    
    event DataStored(uint256 value, address indexed user);
    event BalanceUpdated(address indexed user, uint256 newBalance);
    
    constructor(uint256 initialValue) {
        storedData = initialValue;
    }
    
    function set(uint256 x) public {
        storedData = x;
        emit DataStored(x, msg.sender);
    }
    
    function get() public view returns (uint256) {
        return storedData;
    }
    
    function setBalance(uint256 amount) public {
        balances[msg.sender] = amount;
        users.push(msg.sender);
        emit BalanceUpdated(msg.sender, amount);
    }
    
    function getBalance(address user) public view returns (uint256) {
        return balances[user];
    }
    
    function getAllUsers() public view returns (address[] memory) {
        return users;
    }
    
    function batchSet(uint256[] memory values) public {
        for (uint256 i = 0; i < values.length; i++) {
            storedData = values[i];
        }
    }
    
    function expensiveOperation() public {
        for (uint256 i = 0; i < 100; i++) {
            storedData = i;
        }
    }
}
