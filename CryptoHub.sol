// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/*
  CryptoHub.sol - Simple contract demo (ETH only)
  - deposit()
  - withdraw(uint256 amount)
  - invest(uint256 amount) // moves from balance to investment mapping
  - P2P escrow create/fund/release/refund
*/

contract CryptoHub {
    mapping(address => uint256) public balances;
    mapping(address => uint256) public investment;

    struct Escrow {
        address buyer;
        address seller;
        uint256 amount;
        bool funded;
        bool released;
    }

    mapping(uint256 => Escrow) public escrows;
    uint256 public nextEscrowId;

    // deposit to your internal balance
    function deposit() external payable {
        require(msg.value > 0, "send ETH");
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "insufficient");
        balances[msg.sender] -= amount;
        payable(msg.sender).transfer(amount);
    }

    function invest(uint256 amount) external {
        require(balances[msg.sender] >= amount, "insufficient");
        balances[msg.sender] -= amount;
        investment[msg.sender] += amount;
    }

    // P2P escrow - buyer creates and funds
    function createEscrow(address seller, uint256 amount) external returns(uint256) {
        uint256 id = nextEscrowId++;
        escrows[id] = Escrow(msg.sender, seller, amount, false, false);
        return id;
    }

    // fund with native ETH equal to amount
    function fundEscrow(uint256 escrowId) external payable {
        Escrow storage e = escrows[escrowId];
        require(msg.sender == e.buyer, "only buyer");
        require(msg.value == e.amount, "wrong amount");
        require(!e.funded, "already funded");
        e.funded = true;
    }

    function releaseEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.funded, "not funded");
        require(!e.released, "already released");
        require(msg.sender == e.buyer || msg.sender == e.seller, "not authorized");
        e.released = true;
        payable(e.seller).transfer(e.amount);
    }

    function refundEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.funded, "not funded");
        require(!e.released, "already released");
        require(msg.sender == e.buyer || msg.sender == e.seller, "not authorized");
        e.released = true;
        payable(e.buyer).transfer(e.amount);
    }
}
