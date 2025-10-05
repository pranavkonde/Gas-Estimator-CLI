// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;


contract ComplexContract {
    struct User {
        uint256 id;
        string name;
        uint256 balance;
        bool active;
    }
    
    mapping(address => User) public users;
    mapping(uint256 => address) public userIdToAddress;
    address[] public allUsers;
    
    uint256 public totalUsers;
    uint256 public totalBalance;
    
    event UserRegistered(address indexed user, uint256 id, string name);
    event BalanceUpdated(address indexed user, uint256 oldBalance, uint256 newBalance);
    event BatchProcessed(uint256 count, uint256 totalGas);
    
    constructor(uint256 _initialBalance) {
        totalBalance = _initialBalance;
    }
    
    function registerUser(string memory _name, uint256 _balance) public {
        require(users[msg.sender].id == 0, "User already registered");
        
        totalUsers++;
        users[msg.sender] = User({
            id: totalUsers,
            name: _name,
            balance: _balance,
            active: true
        });
        
        userIdToAddress[totalUsers] = msg.sender;
        allUsers.push(msg.sender);
        totalBalance += _balance;
        
        emit UserRegistered(msg.sender, totalUsers, _name);
    }
    
    function updateBalance(uint256 _newBalance) public {
        require(users[msg.sender].active, "User not active");
        
        uint256 oldBalance = users[msg.sender].balance;
        users[msg.sender].balance = _newBalance;
        totalBalance = totalBalance - oldBalance + _newBalance;
        
        emit BalanceUpdated(msg.sender, oldBalance, _newBalance);
    }
    
    function batchUpdateBalances(address[] memory _users, uint256[] memory _balances) public {
        require(_users.length == _balances.length, "Arrays length mismatch");
        
        uint256 gasStart = gasleft();
        
        for (uint256 i = 0; i < _users.length; i++) {
            if (users[_users[i]].active) {
                uint256 oldBalance = users[_users[i]].balance;
                users[_users[i]].balance = _balances[i];
                totalBalance = totalBalance - oldBalance + _balances[i];
            }
        }
        
        uint256 gasUsed = gasStart - gasleft();
        emit BatchProcessed(_users.length, gasUsed);
    }
    
    function getUserInfo(address _user) public view returns (User memory) {
        return users[_user];
    }
    
    function getAllUsers() public view returns (address[] memory) {
        return allUsers;
    }
    
    function getTotalStats() public view returns (uint256, uint256) {
        return (totalUsers, totalBalance);
    }
    
    function expensiveLoop(uint256 _iterations) public {
        uint256 sum = 0;
        for (uint256 i = 0; i < _iterations; i++) {
            sum += i;
            if (i % 100 == 0) {
                totalBalance = totalBalance + 1;
            }
        }
    }
    
    function deactivateUser(address _user) public {
        require(users[_user].active, "User already inactive");
        users[_user].active = false;
        totalBalance -= users[_user].balance;
    }
}
