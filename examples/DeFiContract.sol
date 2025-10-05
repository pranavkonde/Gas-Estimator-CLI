// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;


contract DeFiContract {
    struct User {
        uint256 stakedAmount;
        uint256 rewardDebt;
        uint256 lastStakeTime;
        bool isActive;
    }
    
    struct Pool {
        uint256 totalStaked;
        uint256 rewardPerBlock;
        uint256 lastRewardBlock;
        uint256 accRewardPerShare;
        bool isActive;
    }
    
    struct Proposal {
        string description;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 startBlock;
        uint256 endBlock;
        bool executed;
        address proposer;
    }
    
    mapping(address => User) public users;
    mapping(uint256 => Pool) public pools;
    mapping(uint256 => Proposal) public proposals;
    mapping(address => mapping(uint256 => bool)) public hasVoted;
    
    uint256 public totalPools;
    uint256 public totalProposals;
    uint256 public constant VOTING_PERIOD = 1000; 
    uint256 public constant MIN_STAKE = 1000;
    uint256 public constant REWARD_MULTIPLIER = 100; 
    
    address public owner;
    address public rewardToken;
    bool public emergencyStop;
    
    event Staked(address indexed user, uint256 amount, uint256 poolId);
    event Unstaked(address indexed user, uint256 amount, uint256 poolId);
    event RewardClaimed(address indexed user, uint256 amount);
    event PoolCreated(uint256 indexed poolId, uint256 rewardPerBlock);
    event ProposalCreated(uint256 indexed proposalId, address indexed proposer);
    event VoteCast(address indexed voter, uint256 indexed proposalId, bool support);
    event ProposalExecuted(uint256 indexed proposalId);
    event EmergencyStop(bool stopped);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier notEmergencyStopped() {
        require(!emergencyStop, "Contract is emergency stopped");
        _;
    }
    
    modifier validPool(uint256 _poolId) {
        require(_poolId < totalPools, "Invalid pool ID");
        require(pools[_poolId].isActive, "Pool is not active");
        _;
    }
    
    modifier validProposal(uint256 _proposalId) {
        require(_proposalId < totalProposals, "Invalid proposal ID");
        require(!proposals[_proposalId].executed, "Proposal already executed");
        _;
    }
    
    constructor(address _rewardToken) {
        owner = msg.sender;
        rewardToken = _rewardToken;
        emergencyStop = false;
    }
    
 
    function createPool(uint256 _rewardPerBlock) public onlyOwner notEmergencyStopped {
        require(_rewardPerBlock > 0, "Reward per block must be greater than zero");
        
        pools[totalPools] = Pool({
            totalStaked: 0,
            rewardPerBlock: _rewardPerBlock,
            lastRewardBlock: block.number,
            accRewardPerShare: 0,
            isActive: true
        });
        
        emit PoolCreated(totalPools, _rewardPerBlock);
        totalPools++;
    }
    

    function stake(uint256 _poolId, uint256 _amount) public validPool(_poolId) notEmergencyStopped {
        require(_amount >= MIN_STAKE, "Stake amount below minimum");
        require(_amount > 0, "Stake amount must be greater than zero");
        
        User storage user = users[msg.sender];
        Pool storage pool = pools[_poolId];
        
        updatePool(_poolId);
        
        if (user.stakedAmount > 0) {
            uint256 pending = calculatePendingReward(msg.sender, _poolId);
            if (pending > 0) {
                user.rewardDebt += pending;
            }
        }
        
        user.stakedAmount += _amount;
        user.lastStakeTime = block.timestamp;
        user.isActive = true;
        
        pool.totalStaked += _amount;
        
        user.rewardDebt += (_amount * pool.accRewardPerShare) / 1e12;
        
        emit Staked(msg.sender, _amount, _poolId);
    }
    
 
    function unstake(uint256 _poolId, uint256 _amount) public validPool(_poolId) notEmergencyStopped {
        require(_amount > 0, "Unstake amount must be greater than zero");
        
        User storage user = users[msg.sender];
        Pool storage pool = pools[_poolId];
        
        require(user.stakedAmount >= _amount, "Insufficient staked amount");
        
        updatePool(_poolId);
        
        uint256 pending = calculatePendingReward(msg.sender, _poolId);
        if (pending > 0) {
            user.rewardDebt += pending;
        }
        
        user.stakedAmount -= _amount;
        if (user.stakedAmount == 0) {
            user.isActive = false;
        }
        
        pool.totalStaked -= _amount;
        
        user.rewardDebt -= (_amount * pool.accRewardPerShare) / 1e12;
        
        emit Unstaked(msg.sender, _amount, _poolId);
    }
    
 
    function claimReward(uint256 _poolId) public validPool(_poolId) notEmergencyStopped {
        User storage user = users[msg.sender];
        require(user.stakedAmount > 0, "No staked amount");
        
        updatePool(_poolId);
        
        uint256 pending = calculatePendingReward(msg.sender, _poolId);
        require(pending > 0, "No pending rewards");
        
        user.rewardDebt += pending;
        
        emit RewardClaimed(msg.sender, pending);
    }
    
  
    function createProposal(string memory _description) public notEmergencyStopped {
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(users[msg.sender].stakedAmount >= MIN_STAKE, "Insufficient stake to create proposal");
        
        proposals[totalProposals] = Proposal({
            description: _description,
            votesFor: 0,
            votesAgainst: 0,
            startBlock: block.number,
            endBlock: block.number + VOTING_PERIOD,
            executed: false,
            proposer: msg.sender
        });
        
        emit ProposalCreated(totalProposals, msg.sender);
        totalProposals++;
    }
    
 
    function vote(uint256 _proposalId, bool _support) public validProposal(_proposalId) notEmergencyStopped {
        Proposal storage proposal = proposals[_proposalId];
        require(block.number >= proposal.startBlock, "Voting not started");
        require(block.number <= proposal.endBlock, "Voting period ended");
        require(!hasVoted[msg.sender][_proposalId], "Already voted");
        require(users[msg.sender].stakedAmount >= MIN_STAKE, "Insufficient stake to vote");
        
        hasVoted[msg.sender][_proposalId] = true;
        
        uint256 votingPower = users[msg.sender].stakedAmount;
        
        if (_support) {
            proposal.votesFor += votingPower;
        } else {
            proposal.votesAgainst += votingPower;
        }
        
        emit VoteCast(msg.sender, _proposalId, _support);
    }
    

    function executeProposal(uint256 _proposalId) public validProposal(_proposalId) notEmergencyStopped {
        Proposal storage proposal = proposals[_proposalId];
        require(block.number > proposal.endBlock, "Voting period not ended");
        require(proposal.votesFor > proposal.votesAgainst, "Proposal not passed");
        
        proposal.executed = true;
        
        emit ProposalExecuted(_proposalId);
    }
    
  
    function updatePool(uint256 _poolId) internal validPool(_poolId) {
        Pool storage pool = pools[_poolId];
        
        if (block.number <= pool.lastRewardBlock) {
            return;
        }
        
        if (pool.totalStaked == 0) {
            pool.lastRewardBlock = block.number;
            return;
        }
        
        uint256 blocksPassed = block.number - pool.lastRewardBlock;
        uint256 reward = blocksPassed * pool.rewardPerBlock;
        
        pool.accRewardPerShare += (reward * 1e12) / pool.totalStaked;
        pool.lastRewardBlock = block.number;
    }
    
 
    function calculatePendingReward(address _user, uint256 _poolId) public view validPool(_poolId) returns (uint256) {
        User memory user = users[_user];
        Pool memory pool = pools[_poolId];
        
        if (user.stakedAmount == 0) {
            return 0;
        }
        
        uint256 accRewardPerShare = pool.accRewardPerShare;
        
        if (block.number > pool.lastRewardBlock && pool.totalStaked > 0) {
            uint256 blocksPassed = block.number - pool.lastRewardBlock;
            uint256 reward = blocksPassed * pool.rewardPerBlock;
            accRewardPerShare += (reward * 1e12) / pool.totalStaked;
        }
        
        return (user.stakedAmount * accRewardPerShare) / 1e12 - user.rewardDebt;
    }
    

    function getUserInfo(address _user) public view returns (
        uint256 stakedAmount,
        uint256 rewardDebt,
        uint256 lastStakeTime,
        bool isActive
    ) {
        User memory user = users[_user];
        return (user.stakedAmount, user.rewardDebt, user.lastStakeTime, user.isActive);
    }
    
  
    function getPoolInfo(uint256 _poolId) public view validPool(_poolId) returns (
        uint256 totalStaked,
        uint256 rewardPerBlock,
        uint256 lastRewardBlock,
        uint256 accRewardPerShare,
        bool isActive
    ) {
        Pool memory pool = pools[_poolId];
        return (pool.totalStaked, pool.rewardPerBlock, pool.lastRewardBlock, pool.accRewardPerShare, pool.isActive);
    }
    

    function getProposalInfo(uint256 _proposalId) public view validProposal(_proposalId) returns (
        string memory description,
        uint256 votesFor,
        uint256 votesAgainst,
        uint256 startBlock,
        uint256 endBlock,
        bool executed,
        address proposer
    ) {
        Proposal memory proposal = proposals[_proposalId];
        return (
            proposal.description,
            proposal.votesFor,
            proposal.votesAgainst,
            proposal.startBlock,
            proposal.endBlock,
            proposal.executed,
            proposal.proposer
        );
    }
    
   
    function emergencyStop() public onlyOwner {
        emergencyStop = true;
        emit EmergencyStop(true);
    }
    
 
    function resume() public onlyOwner {
        emergencyStop = false;
        emit EmergencyStop(false);
    }
    
    function batchStake(uint256[] memory _poolIds, uint256[] memory _amounts) public notEmergencyStopped {
        require(_poolIds.length == _amounts.length, "Arrays length mismatch");
        require(_poolIds.length > 0, "Empty arrays");
        require(_poolIds.length <= 10, "Too many pools");
        
        for (uint256 i = 0; i < _poolIds.length; i++) {
            stake(_poolIds[i], _amounts[i]);
        }
    }
    
  
    function batchUnstake(uint256[] memory _poolIds, uint256[] memory _amounts) public notEmergencyStopped {
        require(_poolIds.length == _amounts.length, "Arrays length mismatch");
        require(_poolIds.length > 0, "Empty arrays");
        require(_poolIds.length <= 10, "Too many pools");
        
        for (uint256 i = 0; i < _poolIds.length; i++) {
            unstake(_poolIds[i], _amounts[i]);
        }
    }
}

